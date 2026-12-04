#!/usr/bin/env python3
"""
Zero-cost Web Push (W3C VAPID) service using `pywebpush`.
- Auto-generates & persists EC P-256 VAPID keys in db["settings"]["webpush"] (synced to Supabase / local).
- Sends lock-screen / status-bar push notifications asynchronously in a background thread.
- Automatically prunes expired (HTTP 404 / 410) browser push subscriptions.
"""

from __future__ import annotations

import base64
import json
import os
import threading
from datetime import datetime, timezone

try:
    from cryptography.hazmat.primitives import serialization
    from cryptography.hazmat.primitives.asymmetric import ec
    from pywebpush import WebPushException, webpush

    WEBPUSH_AVAILABLE = True
except Exception:
    WEBPUSH_AVAILABLE = False
    WebPushException = Exception  # type: ignore
    webpush = None  # type: ignore


DEFAULT_VAPID_SUBJECT = os.environ.get("VAPID_SUBJECT", "mailto:toan-thay-hoang@edulab.local")


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def generate_vapid_keypair() -> tuple[str, str]:
    """Generate a fresh EC P-256 VAPID keypair: (public_key_b64url, private_key_b64url)."""
    if not WEBPUSH_AVAILABLE:
        raise RuntimeError("pywebpush chưa được cài đặt.")
    priv = ec.generate_private_key(ec.SECP256R1())
    pub = priv.public_key()
    pub_bytes = pub.public_bytes(
        encoding=serialization.Encoding.X962,
        format=serialization.PublicFormat.UncompressedPoint,
    )
    priv_bytes = priv.private_numbers().private_value.to_bytes(32, "big")
    return _b64url_encode(pub_bytes), _b64url_encode(priv_bytes)


def ensure_vapid_config(db: dict, save_settings_cb=None) -> dict:
    """
    Return {enabled, publicKey, privateKey, subject}.
    Reuses env vars if provided; otherwise persists auto-generated keys into db["settings"]["webpush"].
    """
    if not WEBPUSH_AVAILABLE:
        return {"enabled": False, "publicKey": "", "privateKey": "", "subject": DEFAULT_VAPID_SUBJECT}

    env_pub = os.environ.get("VAPID_PUBLIC_KEY", "").strip()
    env_priv = os.environ.get("VAPID_PRIVATE_KEY", "").strip()
    if env_pub and env_priv:
        return {
            "enabled": True,
            "publicKey": env_pub,
            "privateKey": env_priv,
            "subject": DEFAULT_VAPID_SUBJECT,
        }

    settings = db.get("settings")
    if not isinstance(settings, dict):
        settings = {}
        db["settings"] = settings

    wp = settings.get("webpush")
    if isinstance(wp, dict) and wp.get("publicKey") and wp.get("privateKey"):
        return {
            "enabled": True,
            "publicKey": str(wp["publicKey"]),
            "privateKey": str(wp["privateKey"]),
            "subject": str(wp.get("subject") or DEFAULT_VAPID_SUBJECT),
        }

    pub_b64, priv_b64 = generate_vapid_keypair()
    settings["webpush"] = {
        "publicKey": pub_b64,
        "privateKey": priv_b64,
        "subject": DEFAULT_VAPID_SUBJECT,
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    if callable(save_settings_cb):
        save_settings_cb()
    return {
        "enabled": True,
        "publicKey": pub_b64,
        "privateKey": priv_b64,
        "subject": DEFAULT_VAPID_SUBJECT,
    }


def ensure_push_subscriptions(db: dict) -> list[dict]:
    subs = db.get("push_subscriptions")
    if not isinstance(subs, list):
        subs = []
        db["push_subscriptions"] = subs
    return subs


def upsert_push_subscription(db: dict, student_id: str, sub_obj: dict, user_agent: str = "") -> dict | None:
    if not isinstance(sub_obj, dict):
        return None
    endpoint = str(sub_obj.get("endpoint") or "").strip()
    keys = sub_obj.get("keys")
    if not endpoint or not isinstance(keys, dict) or not keys.get("p256dh") or not keys.get("auth"):
        return None

    subs = ensure_push_subscriptions(db)
    now_s = datetime.now(timezone.utc).isoformat()
    rec = {
        "endpoint": endpoint,
        "keys": {
            "p256dh": str(keys["p256dh"]).strip(),
            "auth": str(keys["auth"]).strip(),
        },
        "studentId": student_id,
        "userAgent": str(user_agent or "")[:180],
        "updatedAt": now_s,
    }
    for i, existing in enumerate(subs):
        if isinstance(existing, dict) and existing.get("endpoint") == endpoint:
            subs[i] = rec
            return rec
    subs.append(rec)
    return rec


def remove_push_subscription(db: dict, endpoint: str, student_id: str | None = None) -> bool:
    ep = str(endpoint or "").strip()
    if not ep:
        return False
    subs = ensure_push_subscriptions(db)
    orig = len(subs)
    db["push_subscriptions"] = [
        s
        for s in subs
        if not (
            isinstance(s, dict)
            and s.get("endpoint") == ep
            and (student_id is None or s.get("studentId") == student_id)
        )
    ]
    return len(db["push_subscriptions"]) != orig


def dispatch_webpush_async(
    *,
    notification: dict,
    target_subs: list[dict],
    unread_by_student: dict[str, int],
    vapid_cfg: dict,
    on_prune_endpoints=None,
) -> int:
    """
    Send Web Push notifications to all `target_subs` in a background daemon thread.
    Returns number of subscriptions queued.
    """
    if not WEBPUSH_AVAILABLE or not vapid_cfg.get("enabled") or not target_subs:
        return 0

    priv_key = vapid_cfg["privateKey"]
    subject = vapid_cfg.get("subject") or DEFAULT_VAPID_SUBJECT
    ntf_copy = dict(notification)
    subs_copy = [dict(s) for s in target_subs]
    unread_copy = dict(unread_by_student)

    def _worker():
        stale_endpoints: list[str] = []
        for sub in subs_copy:
            ep = sub.get("endpoint")
            keys = sub.get("keys")
            if not ep or not isinstance(keys, dict):
                continue
            sid = sub.get("studentId", "")
            payload = {
                "title": ntf_copy.get("title") or "Lớp toán thầy Hoàng",
                "body": ntf_copy.get("body") or "Bạn có thông báo mới từ thầy Hoàng.",
                "icon": "/assets/icons/icon-192.png",
                "badge": "/assets/icons/badge-96.png",
                "tag": f"{ntf_copy.get('id', 'ntf')}-{ntf_copy.get('pushCount', 1)}",
                "unreadCount": max(1, int(unread_copy.get(sid, 1))),
                "data": {
                    "url": "/lop-hoc",
                    "id": ntf_copy.get("id", ""),
                    "type": ntf_copy.get("type", "manual"),
                    "linkedPostId": ntf_copy.get("linkedPostId", ""),
                    "linkedAssignmentId": ntf_copy.get("linkedAssignmentId", ""),
                },
            }
            try:
                webpush(
                    subscription_info={"endpoint": ep, "keys": keys},
                    data=json.dumps(payload, ensure_ascii=False),
                    vapid_private_key=priv_key,
                    vapid_claims={"sub": subject},
                    ttl=86400,
                    timeout=12,
                )
            except WebPushException as exc:
                status = getattr(getattr(exc, "response", None), "status_code", None)
                if status in (404, 410):
                    stale_endpoints.append(ep)
            except Exception:
                pass

        if stale_endpoints and callable(on_prune_endpoints):
            try:
                on_prune_endpoints(stale_endpoints)
            except Exception:
                pass

    threading.Thread(target=_worker, daemon=True).start()
    return len(subs_copy)
