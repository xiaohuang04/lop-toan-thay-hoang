#!/usr/bin/env python3
"""
Zero-cost Web Push (W3C VAPID) service using `pywebpush`.
- Auto-generates & persists EC P-256 VAPID keys in db["settings"]["webpush"] (synced to Supabase / local).
- Uses a valid HTTPS VAPID subject (Apple APNs strictly rejects `.local` mailto domains!).
- Sends lock-screen / status-bar push notifications with `Urgency: high` and returns exact delivery reports.
- Automatically prunes expired (HTTP 404 / 410) browser push subscriptions.
"""

from __future__ import annotations

import base64
import concurrent.futures
import json
import os
import sys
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


DEFAULT_VAPID_SUBJECT = os.environ.get("VAPID_SUBJECT", "https://toan-thay-hoang.onrender.com").strip()


def _normalize_subject(raw_sub: str | None) -> str:
    sub = str(raw_sub or "").strip()
    # Apple APNs rejects `.local` / non-public TLD mailto subjects with HTTP 400 BadJwtToken!
    if not sub or ".local" in sub.lower() or not (sub.startswith("https://") or sub.startswith("mailto:")):
        return DEFAULT_VAPID_SUBJECT
    return sub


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
    Automatically upgrades legacy `.local` subjects so Apple APNs / FCM accept the VAPID JWT.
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
            "subject": _normalize_subject(DEFAULT_VAPID_SUBJECT),
        }

    settings = db.get("settings")
    if not isinstance(settings, dict):
        settings = {}
        db["settings"] = settings

    wp = settings.get("webpush")
    if isinstance(wp, dict) and wp.get("publicKey") and wp.get("privateKey"):
        fixed_sub = _normalize_subject(wp.get("subject"))
        if wp.get("subject") != fixed_sub:
            wp["subject"] = fixed_sub
            if callable(save_settings_cb):
                save_settings_cb()
        return {
            "enabled": True,
            "publicKey": str(wp["publicKey"]),
            "privateKey": str(wp["privateKey"]),
            "subject": fixed_sub,
        }

    pub_b64, priv_b64 = generate_vapid_keypair()
    fixed_sub = _normalize_subject(DEFAULT_VAPID_SUBJECT)
    settings["webpush"] = {
        "publicKey": pub_b64,
        "privateKey": priv_b64,
        "subject": fixed_sub,
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    if callable(save_settings_cb):
        save_settings_cb()
    return {
        "enabled": True,
        "publicKey": pub_b64,
        "privateKey": priv_b64,
        "subject": fixed_sub,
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


def _send_single_push(sub: dict, payload_str: str, priv_key: str, subject: str) -> tuple[bool, bool, str]:
    """
    Send one push notification.
    Returns (ok, is_stale_404_410, error_msg).
    """
    ep = sub.get("endpoint")
    keys = sub.get("keys")
    if not ep or not isinstance(keys, dict):
        return False, False, "Thiếu endpoint/keys"
    try:
        resp = webpush(
            subscription_info={"endpoint": ep, "keys": keys},
            data=payload_str,
            vapid_private_key=priv_key,
            vapid_claims={"sub": subject},
            headers={"Urgency": "high"},
            ttl=86400,
            timeout=10,
        )
        code = getattr(resp, "status_code", 201)
        if 200 <= int(code) < 300:
            return True, False, ""
        return False, int(code) in (404, 410), f"HTTP {code}"
    except WebPushException as exc:
        resp = getattr(exc, "response", None)
        status = getattr(resp, "status_code", None)
        body = ""
        try:
            body = (resp.text or "")[:160].strip() if resp is not None else ""
        except Exception:
            pass
        msg = f"HTTP {status}: {body}" if status else str(exc)[:160]
        sys.stdout.write(f"[EduLab WebPush] Error sending to {ep[:48]}...: {msg}\n")
        sys.stdout.flush()
        return False, status in (404, 410), msg
    except Exception as exc:
        msg = str(exc)[:160]
        sys.stdout.write(f"[EduLab WebPush] Exception sending to {ep[:48]}...: {msg}\n")
        sys.stdout.flush()
        return False, False, msg


def dispatch_webpush(
    *,
    notification: dict,
    target_subs: list[dict],
    unread_by_student: dict[str, int],
    vapid_cfg: dict,
    on_prune_endpoints=None,
    sync: bool = False,
) -> dict:
    """
    Send Web Push notifications to all `target_subs` in parallel.
    - When `sync=True`, waits for delivery and returns `{queued, delivered, failed, pruned, errors}`.
    - When `sync=False`, dispatches in a background thread and returns `{queued, delivered: 0, failed: 0, pruned: 0, errors: []}`.
    """
    if not WEBPUSH_AVAILABLE or not vapid_cfg.get("enabled") or not target_subs:
        return {"queued": 0, "delivered": 0, "failed": 0, "pruned": 0, "errors": []}

    priv_key = vapid_cfg["privateKey"]
    subject = _normalize_subject(vapid_cfg.get("subject"))
    ntf_copy = dict(notification)
    subs_copy = [dict(s) for s in target_subs]
    unread_copy = dict(unread_by_student)

    def _run_all() -> dict:
        stale_endpoints: list[str] = []
        delivered = 0
        failed = 0
        errors: list[str] = []

        def _job(sub: dict):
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
            return sub.get("endpoint", ""), _send_single_push(
                sub, json.dumps(payload, ensure_ascii=False), priv_key, subject
            )

        with concurrent.futures.ThreadPoolExecutor(max_workers=min(6, len(subs_copy))) as pool:
            for ep, (ok, is_stale, err) in pool.map(_job, subs_copy):
                if ok:
                    delivered += 1
                else:
                    failed += 1
                    if is_stale and ep:
                        stale_endpoints.append(ep)
                    if err and len(errors) < 3:
                        errors.append(err)

        if stale_endpoints and callable(on_prune_endpoints):
            try:
                on_prune_endpoints(stale_endpoints)
            except Exception:
                pass

        return {
            "queued": len(subs_copy),
            "delivered": delivered,
            "failed": failed,
            "pruned": len(stale_endpoints),
            "errors": errors,
        }

    if sync:
        return _run_all()

    threading.Thread(target=_run_all, daemon=True).start()
    return {"queued": len(subs_copy), "delivered": 0, "failed": 0, "pruned": 0, "errors": []}
