#!/usr/bin/env python3
"""
Hybrid Storage Layer for Lớp toán thầy Hoàng:
- Cloud Mode (when SUPABASE_URL + SUPABASE_SERVICE_KEY env vars are set):
  Persists all users, exams, assignments, submissions, sessions, and HTML models
  permanently to Supabase PostgreSQL via HTTPS PostgREST (zero external pip deps!).
- Local Fallback Mode (default on local machine without Supabase env vars):
  Persists to data/db.json, data/sessions.json, and data/models/*.html.
"""

from __future__ import annotations

import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

SHARDED_LIST_KEYS: dict[str, tuple[str, str, int]] = {
    # db_key: (index_key, row_prefix, read_batch_size)
    "exams": ("exams_index", "exam:", 4),
    "submissions": ("submissions_index", "sub:", 10),
    "omr_exams": ("omr_exams_index", "omr:", 4),
    "study_games": ("study_games_index", "sgame:", 4),
}

LIGHTWEIGHT_BOOT_KEYS: tuple[str, ...] = (
    "users",
    "assignments",
    "assignment_drafts",
    "posts",
    "files",
    "notifications",
    "push_subscriptions",
    "sessions",
    "teaching_log",
    "settings",
    "tuition",
    "tutoring",
    "k12_progress",
    "omr_presets",
    "analytics",
    "gradebook",
    "review_curriculum",
    "study_game_progress",
    "sky_garden",
    "exams_index",
    "submissions_index",
    "omr_exams_index",
    "study_games_index",
    "latex_bank_q_index",
)


class StorageBackend:
    def __init__(self, base_dir: Path, seed_factory):
        self.base_dir = base_dir
        self.data_dir = base_dir / "data"
        self.models_dir = self.data_dir / "models"
        self.uploads_dir = self.data_dir / "uploads"
        self.db_file = self.data_dir / "db.json"
        self.sessions_file = self.data_dir / "sessions.json"
        self.seed_factory = seed_factory

        raw_url = os.environ.get("SUPABASE_URL", "").strip().strip('"').strip("'").rstrip("/")
        # Normalize if user pasted full Data API URL ending in /rest/v1
        if raw_url.lower().endswith("/rest/v1"):
            raw_url = raw_url[:-8].rstrip("/")
        self.supabase_url = raw_url
        self.supabase_key = (
            os.environ.get("SUPABASE_SERVICE_KEY", "").strip()
            or os.environ.get("SUPABASE_SECRET_KEY", "").strip()
            or os.environ.get("SUPABASE_KEY", "").strip()
        ).strip('"').strip("'")
        self.use_supabase = bool(self.supabase_url and self.supabase_key)
        self.supabase_error: str | None = None

        # Write-through memory cache so reads are instant on single-instance Render
        self._db_cache: dict | None = None
        self._db_mtime: float | None = None
        self._sessions_cache: dict | None = None
        self._models_cache: list[dict] | None = None
        self._models_meta_cache: list[dict] | None = None
        # Bounded in-memory LRU cache for hot uploaded files (PDFs/images) so /file/<id> doesn't re-hit Supabase
        self._file_bytes_cache: dict[str, bytes] = {}
        self._file_cache_bytes_total: int = 0
        self._file_cache_max_bytes: int = 16 * 1024 * 1024
        self._booted_supabase: bool = False
        # Per-item sharding trackers (keeps Supabase JSONB rows small and immune to statement_timeout)
        self._shard_hashes: dict[str, dict[str, str]] = {}
        self._shard_index_cache: dict[str, list[str]] = {}
        self._shard_migrated: set[str] = set()
        self._shard_meta_hashes: dict[str, str] = {}

    @property
    def mode(self) -> str:
        return "supabase" if self.use_supabase else "local"

    # =========================================================
    # SUPABASE REST HELPERS (urllib stdlib only)
    # =========================================================
    def _sb_headers(self, extra: dict | None = None) -> dict:
        headers = {
            "apikey": self.supabase_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        # Classic JWT service_role keys require Authorization: Bearer;
        # New sb_secret_* keys work via apikey directly.
        if self.supabase_key.startswith("eyJ"):
            headers["Authorization"] = f"Bearer {self.supabase_key}"
        if extra:
            headers.update(extra)
        return headers

    def _sb_request(self, method: str, endpoint: str, body=None, extra_headers: dict | None = None):
        url = f"{self.supabase_url}/rest/v1/{endpoint.lstrip('/')}"
        data = (
            json.dumps(body, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
            if body is not None
            else None
        )
        if data is not None and len(data) > 5 * 1024 * 1024:
            sys.stderr.write(
                f"[EduLab] Warning: large Supabase payload ({len(data) / (1024 * 1024):.2f} MB) for {method} {endpoint}\n"
            )
            sys.stderr.flush()
        headers = self._sb_headers(extra_headers)
        is_small_payload = data is None or len(data) <= 450 * 1024
        max_attempts = 3 if is_small_payload else 2
        for attempt in range(1, max_attempts + 1):
            req = urllib.request.Request(url, data=data, headers=headers, method=method)
            try:
                with urllib.request.urlopen(req, timeout=60) as resp:
                    raw = resp.read().decode("utf-8")
                    return json.loads(raw) if raw.strip() else None
            except urllib.error.HTTPError as e:
                detail = e.read().decode("utf-8", errors="replace")
                is_stmt_timeout = "57014" in detail or "statement timeout" in detail.lower()
                if e.code in (500, 502, 503, 504) and attempt < max_attempts:
                    if not is_stmt_timeout or is_small_payload:
                        time.sleep(0.8 * attempt)
                        continue
                raise RuntimeError(f"Supabase HTTP {e.code}: {detail}") from e
            except Exception as e:
                if attempt < max_attempts:
                    time.sleep(0.8 * attempt)
                    continue
                raise RuntimeError(f"Supabase connection error: {e}") from e

    def _sb_get_kv(self, key: str):
        rows = self._sb_request("GET", f"app_store?key=eq.{urllib.parse.quote(key, safe='')}&select=value")
        if isinstance(rows, list) and rows:
            return rows[0].get("value")
        return None

    def _sb_get_many_kv(self, keys: list[str]) -> dict[str, object]:
        if not keys:
            return {}
        quoted = ",".join('"' + k.replace("\\", "\\\\").replace('"', '\\"') + '"' for k in keys)
        encoded = urllib.parse.quote(f"in.({quoted})", safe="().,")
        rows = self._sb_request("GET", f"app_store?key={encoded}&select=key,value")
        return {r["key"]: r["value"] for r in (rows or []) if isinstance(r, dict) and "key" in r}

    def _sb_set_kv(self, key: str, value) -> None:
        self._sb_request(
            "POST",
            "app_store?on_conflict=key",
            body=[{"key": key, "value": value}],
            extra_headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
        )

    def _sb_delete_kv(self, key: str) -> None:
        self._sb_request("DELETE", f"app_store?key=eq.{urllib.parse.quote(key, safe='')}")

    def _sb_delete_kv_prefix(self, key_prefix: str) -> None:
        encoded = urllib.parse.quote(f"like.{key_prefix}*", safe=".*")
        self._sb_request("DELETE", f"app_store?key={encoded}")

    _CHUNK_THRESHOLD_BYTES: int = 300 * 1024
    _CHUNK_SLICE_CHARS: int = 240 * 1024

    def _sb_set_item_safe(self, full_key: str, item: dict) -> None:
        """
        Upsert a single sharded dict item safely into Supabase app_store.
        If serialized JSON exceeds 300 KB (e.g., exams with many PNG/SVG figures),
        automatically splits it into <= 240 KB chunk rows so no single PostgREST
        statement ever approaches PostgreSQL's 8s statement_timeout (57014).
        """
        raw_str = json.dumps(item, ensure_ascii=False, separators=(",", ":"))
        raw_bytes_len = len(raw_str.encode("utf-8"))
        if raw_bytes_len <= self._CHUNK_THRESHOLD_BYTES:
            self._sb_set_kv(full_key, item)
            return

        step = self._CHUNK_SLICE_CHARS
        chunks = [raw_str[i : i + step] for i in range(0, len(raw_str), step)]
        for c_idx, chunk_txt in enumerate(chunks):
            self._sb_set_kv(f"{full_key}:chunk:{c_idx}", {"__chunk__": chunk_txt})
        manifest = {"__chunked__": True, "chunks": len(chunks), "id": item.get("id", "")}
        self._sb_set_kv(full_key, manifest)

    def _sb_hydrate_item_if_chunked(self, full_key: str, val: object) -> dict | None:
        if not isinstance(val, dict):
            return None
        if not val.get("__chunked__"):
            return val
        num_chunks = int(val.get("chunks") or 0)
        if num_chunks <= 0:
            return None
        chunk_keys = [f"{full_key}:chunk:{c_idx}" for c_idx in range(num_chunks)]
        fetched_chunks: dict[str, object] = {}
        for i in range(0, len(chunk_keys), 4):
            sub_keys = chunk_keys[i : i + 4]
            try:
                fetched_chunks.update(self._sb_get_many_kv(sub_keys))
            except Exception:
                for ck in sub_keys:
                    cv = self._sb_get_kv(ck)
                    if cv is not None:
                        fetched_chunks[ck] = cv
        parts: list[str] = []
        for ck in chunk_keys:
            cv = fetched_chunks.get(ck)
            if isinstance(cv, dict) and isinstance(cv.get("__chunk__"), str):
                parts.append(cv["__chunk__"])
            elif isinstance(cv, str):
                parts.append(cv)
            else:
                return None
        try:
            parsed = json.loads("".join(parts))
            return parsed if isinstance(parsed, dict) else None
        except Exception as exc:
            sys.stderr.write(f"[EduLab] Chunk reassembly error for {full_key}: {exc}\n")
            sys.stderr.flush()
            return None

    @staticmethod
    def _item_hash(item: object) -> str:
        raw = json.dumps(item, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
        return hashlib.sha1(raw).hexdigest()

    @staticmethod
    def _ensure_item_id(item: dict, fallback_prefix: str, idx: int) -> str:
        iid = str(item.get("id") or "").strip()
        if not iid:
            iid = f"{fallback_prefix}_{idx}"
            item["id"] = iid
        return iid

    def _load_sharded_items(
        self,
        tracker_name: str,
        index_ids: list,
        prefix: str,
        batch_size: int,
    ) -> list[dict]:
        clean_ids: list[str] = []
        seen: set[str] = set()
        for raw_id in index_ids:
            sid = str(raw_id or "").strip()
            if sid and sid not in seen:
                seen.add(sid)
                clean_ids.append(sid)

        fetched: dict[str, object] = {}
        for i in range(0, len(clean_ids), max(1, batch_size)):
            chunk = clean_ids[i : i + max(1, batch_size)]
            full_keys = [f"{prefix}{sid}" for sid in chunk]
            try:
                rows_map = self._sb_get_many_kv(full_keys)
                fetched.update(rows_map)
            except Exception as batch_err:
                # Fallback to 1-by-1 fetch if a batch hits statement timeout
                sys.stderr.write(f"[EduLab] Batch load fallback for {tracker_name} ({batch_err})\n")
                sys.stderr.flush()
                for fk in full_keys:
                    val = self._sb_get_kv(fk)
                    if val is not None:
                        fetched[fk] = val

        items: list[dict] = []
        hashes: dict[str, str] = {}
        actual_ids: list[str] = []
        for sid in clean_ids:
            fk = f"{prefix}{sid}"
            val = self._sb_hydrate_item_if_chunked(fk, fetched.get(fk))
            if isinstance(val, dict):
                items.append(val)
                hashes[sid] = self._item_hash(val)
                actual_ids.append(sid)

        self._shard_hashes[tracker_name] = hashes
        self._shard_index_cache[tracker_name] = actual_ids
        self._shard_migrated.add(tracker_name)
        return items

    def _save_sharded_items(
        self,
        tracker_name: str,
        items: list,
        index_key: str,
        prefix: str,
        legacy_key: str | None = None,
    ) -> None:
        clean_items: list[tuple[str, dict]] = []
        seen_ids: set[str] = set()
        for idx, raw_item in enumerate(items if isinstance(items, list) else []):
            if not isinstance(raw_item, dict):
                continue
            iid = self._ensure_item_id(raw_item, tracker_name, idx)
            if iid in seen_ids:
                continue
            seen_ids.add(iid)
            clean_items.append((iid, raw_item))

        already_migrated = tracker_name in self._shard_migrated
        prev_hashes = self._shard_hashes.setdefault(tracker_name, {})
        prev_index = self._shard_index_cache.get(tracker_name)

        new_ids = [iid for iid, _ in clean_items]
        new_id_set = set(new_ids)

        # 1. Upsert only new or modified items (auto-chunked <= 240 KB per row -> immune to 57014 timeout)
        for iid, item in clean_items:
            h = self._item_hash(item)
            if not already_migrated or prev_hashes.get(iid) != h:
                self._sb_set_item_safe(f"{prefix}{iid}", item)
                prev_hashes[iid] = h

        # 2. Delete removed item rows (and any sub-chunk rows)
        removed_ids = [old_id for old_id in list(prev_hashes.keys()) if old_id not in new_id_set]
        for old_id in removed_ids:
            self._sb_delete_kv(f"{prefix}{old_id}")
            try:
                self._sb_delete_kv_prefix(f"{prefix}{old_id}:chunk:")
            except Exception:
                pass
            prev_hashes.pop(old_id, None)

        # 3. Update compact index key only when needed
        if not already_migrated or prev_index != new_ids:
            self._sb_set_kv(index_key, new_ids)
            self._shard_index_cache[tracker_name] = list(new_ids)

        # 4. Mark migrated and shrink legacy monolithic row (best-effort) to reclaim PostgreSQL TOAST space
        if not already_migrated:
            self._shard_migrated.add(tracker_name)
            if legacy_key:
                try:
                    self._sb_set_kv(legacy_key, {"__sharded__": True})
                except Exception as shrink_err:
                    sys.stderr.write(f"[EduLab] Non-fatal legacy shrink warning for {legacy_key}: {shrink_err}\n")
                    sys.stderr.flush()

    def _load_sharded_list_on_boot(self, coll_key: str, index_val) -> list[dict]:
        index_key, prefix, batch_size = SHARDED_LIST_KEYS[coll_key]
        if isinstance(index_val, list):
            return self._load_sharded_items(coll_key, index_val, prefix, batch_size)
        legacy = self._sb_get_kv(coll_key)
        if isinstance(legacy, list):
            return legacy
        return []

    def _load_latex_bank_on_boot(self, q_index_val) -> dict | None:
        meta = self._sb_get_kv("latex_bank")
        if not isinstance(meta, dict):
            return None
        if isinstance(q_index_val, list):
            questions = self._load_sharded_items("latex_bank_questions", q_index_val, "lbq:", 25)
            bank = {k: v for k, v in meta.items() if k != "__questionsSharded__"}
            bank["questions"] = questions
            meta_only = {k: v for k, v in bank.items() if k != "questions"}
            meta_only["questions"] = []
            meta_only["__questionsSharded__"] = True
            self._shard_meta_hashes["latex_bank"] = self._item_hash(meta_only)
            return bank
        return meta

    def _save_latex_bank_sharded(self, bank) -> None:
        if not isinstance(bank, dict):
            self._sb_set_kv("latex_bank", {})
            return
        questions = bank.get("questions") if isinstance(bank.get("questions"), list) else []
        already_migrated = "latex_bank_questions" in self._shard_migrated
        self._save_sharded_items(
            "latex_bank_questions",
            questions,
            index_key="latex_bank_q_index",
            prefix="lbq:",
            legacy_key=None,
        )
        meta_only = {k: v for k, v in bank.items() if k != "questions"}
        meta_only["questions"] = []
        meta_only["__questionsSharded__"] = True
        mh = self._item_hash(meta_only)
        if not already_migrated or self._shard_meta_hashes.get("latex_bank") != mh:
            self._sb_set_kv("latex_bank", meta_only)
            self._shard_meta_hashes["latex_bank"] = mh

    # =========================================================
    # LOCAL FILE HELPERS
    # =========================================================
    def _atomic_write_json(self, path: Path, data: object) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(path.suffix + ".tmp")
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        os.replace(tmp, path)

    def _read_json(self, path: Path, default):
        if not path.exists():
            return default
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return default

    # =========================================================
    # PUBLIC STORAGE API
    # =========================================================
    def init(self) -> dict:
        if self.use_supabase:
            try:
                db = self._init_supabase()
                self._booted_supabase = True
                return db
            except Exception as e:
                self.supabase_error = str(e)
                sys.stderr.write(f"[EduLab] Supabase init warning: {e}\n")
                sys.stderr.flush()
                # Never downgrade to empty local disk after Supabase already booted cleanly once!
                if self._booted_supabase:
                    raise
                # Fall back cleanly on initial boot so server still starts and reports error
                self.use_supabase = False
        return self._init_local()

    def _init_supabase(self) -> dict:
        # Reset shard trackers cleanly on (re)init
        self._shard_hashes = {}
        self._shard_index_cache = {}
        self._shard_migrated = set()
        self._shard_meta_hashes = {}

        # Fetch lightweight keys first — heavy collections (exams, submissions, omr_exams, study_games, latex_bank)
        # are loaded individually or via per-item shards so boot never hits PostgREST statement_timeout.
        kv = self._sb_get_many_kv(list(LIGHTWEIGHT_BOOT_KEYS))

        if "users" in kv:
            db = {
                "users": kv.get("users", []),
                "exams": self._load_sharded_list_on_boot("exams", kv.get("exams_index")),
                "assignments": kv.get("assignments", []),
                "submissions": self._load_sharded_list_on_boot("submissions", kv.get("submissions_index")),
                "assignment_drafts": kv.get("assignment_drafts", {}) if isinstance(kv.get("assignment_drafts"), dict) else {},
                "posts": kv.get("posts", []),
                "files": kv.get("files", []),
                "notifications": kv.get("notifications", []) if isinstance(kv.get("notifications"), list) else [],
                "push_subscriptions": kv.get("push_subscriptions", []) if isinstance(kv.get("push_subscriptions"), list) else [],
                "teaching_log": kv.get("teaching_log"),
                "settings": kv.get("settings") if isinstance(kv.get("settings"), dict) else {},
                "tuition": kv.get("tuition") if isinstance(kv.get("tuition"), dict) else None,
                "tutoring": kv.get("tutoring") if isinstance(kv.get("tutoring"), dict) else None,
                "k12_progress": kv.get("k12_progress") if isinstance(kv.get("k12_progress"), dict) else None,
                "latex_bank": self._load_latex_bank_on_boot(kv.get("latex_bank_q_index")),
                "omr_exams": self._load_sharded_list_on_boot("omr_exams", kv.get("omr_exams_index")),
                "omr_presets": kv.get("omr_presets") if isinstance(kv.get("omr_presets"), list) else None,
                "analytics": kv.get("analytics") if isinstance(kv.get("analytics"), dict) else None,
                "gradebook": kv.get("gradebook") if isinstance(kv.get("gradebook"), dict) else None,
                "review_curriculum": kv.get("review_curriculum") if isinstance(kv.get("review_curriculum"), dict) else None,
                "study_games": self._load_sharded_list_on_boot("study_games", kv.get("study_games_index")),
                "study_game_progress": kv.get("study_game_progress", {}) if isinstance(kv.get("study_game_progress"), dict) else {},
                "sky_garden": kv.get("sky_garden", {"gardens": {}}) if isinstance(kv.get("sky_garden"), dict) else {"gardens": {}},
            }
            # One-time non-destructive cloud seed when study_games is not yet populated in Supabase
            if not db["study_games"]:
                seed_games_file = self.data_dir / "seed_study_games.json"
                seeded_games = self._read_json(seed_games_file, [])
                if isinstance(seeded_games, list) and seeded_games:
                    db["study_games"] = seeded_games
                    try:
                        idx_key, prefix, _ = SHARDED_LIST_KEYS["study_games"]
                        self._save_sharded_items("study_games", seeded_games, idx_key, prefix, legacy_key="study_games")
                        print(f"[EduLab] Seeded {len(seeded_games)} study games into Supabase Cloud!")
                        sys.stdout.flush()
                    except Exception as se:
                        sys.stderr.write(f"[EduLab] Study games cloud seed warning: {se}\n")
                        sys.stderr.flush()
            self._sessions_cache = kv.get("sessions", {}) if isinstance(kv.get("sessions"), dict) else {}
        else:
            # First-time cloud bootstrap: seed default admin, demo students, exams & assignments
            seeded = self.seed_factory()
            db = {
                "users": seeded["users"],
                "exams": seeded["exams"],
                "assignments": seeded["assignments"],
                "submissions": seeded["submissions"],
                "assignment_drafts": seeded.get("assignment_drafts", {}),
                "posts": seeded.get("posts", []),
                "files": seeded.get("files", []),
                "notifications": seeded.get("notifications", []),
                "push_subscriptions": seeded.get("push_subscriptions", []),
                "teaching_log": seeded.get("teaching_log"),
                "settings": seeded.get("settings", {}),
                "tuition": seeded.get("tuition"),
                "tutoring": seeded.get("tutoring"),
                "k12_progress": seeded.get("k12_progress"),
                "latex_bank": seeded.get("latex_bank"),
                "omr_exams": seeded.get("omr_exams", []),
                "omr_presets": seeded.get("omr_presets"),
                "analytics": seeded.get("analytics"),
                "gradebook": seeded.get("gradebook"),
                "review_curriculum": seeded.get("review_curriculum"),
                "study_games": seeded.get("study_games", []),
                "study_game_progress": seeded.get("study_game_progress", {}),
                "sky_garden": seeded.get("sky_garden", {"gardens": {}}),
            }
            self._sessions_cache = {}
            plain_seed_items = [
                ("users", db["users"]),
                ("assignments", db["assignments"]),
                ("assignment_drafts", db["assignment_drafts"]),
                ("posts", db["posts"]),
                ("files", db["files"]),
                ("notifications", db["notifications"]),
                ("push_subscriptions", db["push_subscriptions"]),
                ("teaching_log", db["teaching_log"] or {}),
                ("settings", db["settings"] or {}),
                ("tuition", db["tuition"] or {}),
                ("tutoring", db["tutoring"] or {}),
                ("k12_progress", db["k12_progress"] or {}),
                ("omr_presets", db["omr_presets"] or []),
                ("analytics", db["analytics"] or {}),
                ("gradebook", db["gradebook"] or {}),
                ("review_curriculum", db["review_curriculum"] or {}),
                ("study_game_progress", db["study_game_progress"]),
                ("sky_garden", db["sky_garden"]),
                ("sessions", {}),
            ]
            for sk, sv in plain_seed_items:
                self._sb_set_kv(sk, sv)
            for coll_key, (idx_key, prefix, _) in SHARDED_LIST_KEYS.items():
                self._save_sharded_items(coll_key, db[coll_key], idx_key, prefix, legacy_key=coll_key)
            self._save_latex_bank_sharded(db["latex_bank"] or {})
            print("[EduLab] Seeded initial data into Supabase Cloud successfully!")
            sys.stdout.flush()

        self._db_cache = db
        return db

    def _init_local(self) -> dict:
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.models_dir.mkdir(parents=True, exist_ok=True)
        self.uploads_dir.mkdir(parents=True, exist_ok=True)
        if self.db_file.exists():
            db = self._read_json(self.db_file, {})
            if db and "users" in db and "exams" in db:
                db.setdefault("assignments", [])
                db.setdefault("submissions", [])
                if not isinstance(db.get("assignment_drafts"), dict):
                    db["assignment_drafts"] = {}
                db.setdefault("models", [])
                db.setdefault("posts", [])
                db.setdefault("files", [])
                db.setdefault("notifications", [])
                db.setdefault("push_subscriptions", [])
                db.setdefault("teaching_log", None)
                db.setdefault("study_games", [])
                db.setdefault("study_game_progress", {})
                if not isinstance(db.get("sky_garden"), dict):
                    db["sky_garden"] = {"gardens": {}}
                if not isinstance(db.get("settings"), dict):
                    db["settings"] = {}
                if not isinstance(db.get("tuition"), dict):
                    db["tuition"] = None
                if not isinstance(db.get("tutoring"), dict):
                    db["tutoring"] = None
                if not isinstance(db.get("k12_progress"), dict):
                    db["k12_progress"] = None
                if not isinstance(db.get("latex_bank"), dict):
                    db["latex_bank"] = None
                if not isinstance(db.get("omr_exams"), list):
                    db["omr_exams"] = []
                if not isinstance(db.get("omr_presets"), list):
                    db["omr_presets"] = None
                if not isinstance(db.get("analytics"), dict):
                    db["analytics"] = None
                if not isinstance(db.get("gradebook"), dict):
                    db["gradebook"] = None
                if not isinstance(db.get("review_curriculum"), dict):
                    db["review_curriculum"] = None
                self._db_cache = db
                try:
                    self._db_mtime = self.db_file.stat().st_mtime
                except OSError:
                    self._db_mtime = None
                return db
        db = self.seed_factory()
        db.setdefault("posts", [])
        db.setdefault("files", [])
        db.setdefault("notifications", [])
        db.setdefault("push_subscriptions", [])
        db.setdefault("teaching_log", None)
        db.setdefault("settings", {})
        db.setdefault("tuition", None)
        db.setdefault("tutoring", None)
        db.setdefault("k12_progress", None)
        db.setdefault("latex_bank", None)
        db.setdefault("omr_exams", [])
        db.setdefault("omr_presets", None)
        db.setdefault("analytics", None)
        db.setdefault("gradebook", None)
        db.setdefault("review_curriculum", None)
        db.setdefault("study_games", [])
        db.setdefault("study_game_progress", {})
        db.setdefault("sky_garden", {"gardens": {}})
        db.setdefault("assignment_drafts", {})
        self._atomic_write_json(self.db_file, db)
        self._db_cache = db
        try:
            self._db_mtime = self.db_file.stat().st_mtime
        except OSError:
            self._db_mtime = None
        return db

    def load_db(self) -> dict:
        if self._db_cache is not None:
            if not self.use_supabase and self.db_file.exists():
                try:
                    cur_mtime = self.db_file.stat().st_mtime
                    if self._db_mtime is None or cur_mtime != self._db_mtime:
                        return self._init_local()
                except OSError:
                    pass
            return self._db_cache
        return self.init()

    def save_db(self, db: dict, keys: list[str] | None = None) -> None:
        self._db_cache = db
        if self.use_supabase:
            raw_keys = keys or ["users", "exams", "assignments", "submissions", "posts", "files"]
            target_keys = list(dict.fromkeys(raw_keys))
            dict_keys = (
                "teaching_log",
                "settings",
                "tuition",
                "tutoring",
                "k12_progress",
                "latex_bank",
                "analytics",
                "gradebook",
                "review_curriculum",
                "study_game_progress",
                "assignment_drafts",
                "sky_garden",
            )
            try:
                # Upsert one key per request; heavy collections are sharded per-item so
                # no single PostgREST statement ever approaches PostgreSQL statement_timeout.
                for k in target_keys:
                    if k in SHARDED_LIST_KEYS:
                        idx_key, prefix, _ = SHARDED_LIST_KEYS[k]
                        self._save_sharded_items(k, db.get(k) or [], idx_key, prefix, legacy_key=k)
                    elif k == "latex_bank":
                        self._save_latex_bank_sharded(db.get("latex_bank"))
                    else:
                        val = db.get(k)
                        if val is None:
                            val = {} if k in dict_keys else []
                        self._sb_set_kv(k, val)
            except Exception:
                # Invalidate in-memory cache so RAM never drifts out of sync with cloud DB on failed write
                self._db_cache = None
                raise
        else:
            self._atomic_write_json(self.db_file, db)
            try:
                self._db_mtime = self.db_file.stat().st_mtime
            except OSError:
                self._db_mtime = None

    def load_sessions(self) -> dict:
        if self._sessions_cache is not None:
            return self._sessions_cache
        if self.use_supabase:
            val = self._sb_get_kv("sessions")
            self._sessions_cache = val if isinstance(val, dict) else {}
        else:
            self._sessions_cache = self._read_json(self.sessions_file, {})
        return self._sessions_cache

    def save_sessions(self, sessions: dict) -> None:
        self._sessions_cache = sessions
        if self.use_supabase:
            self._sb_set_kv("sessions", sessions)
        else:
            self._atomic_write_json(self.sessions_file, sessions)

    # =========================================================
    # HTML INTERACTIVE MODELS STORAGE
    # =========================================================
    def _normalize_model(self, m: dict, html_content: str = "") -> dict:
        return {
            "id": m["id"],
            "name": m.get("name", "Mô hình tương tác"),
            "fileName": m.get("fileName", m.get("file_name", "model.html")),
            "grade": str(m.get("grade", "12")),
            "chapterId": str(m.get("chapterId", "12-c1")),
            "lessonId": str(m.get("lessonId", "12-b4")),
            "visible": bool(m.get("visible", True)),
            "thumbnail": str(m.get("thumbnail", "")),
            "addedAt": m.get("addedAt", m.get("added_at", "")),
            "isBuiltin": False,
            "html": html_content,
        }

    def list_models_meta(self) -> list[dict]:
        """Lightweight metadata list without loading multi-MB HTML payloads from Supabase/disk."""
        if self._models_cache is not None:
            return [{k: v for k, v in m.items() if k != "html"} for m in self._models_cache]
        if self.use_supabase:
            if self._models_meta_cache is None:
                rows = self._sb_request(
                    "GET",
                    "html_models?select=id,name,file_name,added_at&order=created_at.desc",
                )
                meta_map = self._sb_get_kv("models_meta")
                if not isinstance(meta_map, dict):
                    meta_map = {}
                self._models_meta_cache = []
                for r in (rows or []):
                    extra = meta_map.get(r["id"], {}) if isinstance(meta_map.get(r["id"]), dict) else {}
                    merged = {**r, **extra}
                    norm = self._normalize_model(merged, "")
                    norm.pop("html", None)
                    self._models_meta_cache.append(norm)
            return list(self._models_meta_cache)

        db = self.load_db()
        out = []
        for m in db.get("models", []):
            norm = self._normalize_model(m, "")
            norm.pop("html", None)
            out.append(norm)
        return out

    def list_models(self) -> list[dict]:
        if self.use_supabase:
            if self._models_cache is None:
                rows = self._sb_request(
                    "GET",
                    "html_models?select=id,name,file_name,added_at,html&order=created_at.desc",
                )
                meta_map = self._sb_get_kv("models_meta")
                if not isinstance(meta_map, dict):
                    meta_map = {}
                self._models_cache = []
                for r in (rows or []):
                    extra = meta_map.get(r["id"], {}) if isinstance(meta_map.get(r["id"]), dict) else {}
                    merged = {**r, **extra}
                    self._models_cache.append(self._normalize_model(merged, r.get("html", "")))
                self._models_meta_cache = [{k: v for k, v in m.items() if k != "html"} for m in self._models_cache]
            return list(self._models_cache)

        db = self.load_db()
        models_out = []
        for m in db.get("models", []):
            html_file = self.models_dir / f"{m['id']}.html"
            html_content = html_file.read_text(encoding="utf-8") if html_file.exists() else ""
            models_out.append(self._normalize_model(m, html_content))
        return models_out

    def get_model_by_id(self, model_id: str) -> dict | None:
        for m in self.list_models():
            if m["id"] == model_id:
                return m
        return None

    def _save_supabase_models_meta(self) -> None:
        if not self.use_supabase or self._models_cache is None:
            return
        meta_map = {
            m["id"]: {
                "name": m["name"],
                "fileName": m["fileName"],
                "grade": m["grade"],
                "chapterId": m["chapterId"],
                "lessonId": m["lessonId"],
                "visible": m["visible"],
                "thumbnail": m["thumbnail"],
                "addedAt": m["addedAt"],
            }
            for m in self._models_cache
        }
        self._sb_set_kv("models_meta", meta_map)

    def add_model(self, model_meta: dict, html_content: str) -> dict:
        full_model = self._normalize_model(model_meta, html_content)
        if self.use_supabase:
            self._sb_request(
                "POST",
                "html_models?on_conflict=id",
                body=[
                    {
                        "id": full_model["id"],
                        "name": full_model["name"],
                        "file_name": full_model["fileName"],
                        "added_at": full_model["addedAt"],
                        "html": html_content,
                    }
                ],
                extra_headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
            )
            if self._models_cache is None:
                self.list_models()
            self._models_cache = [m for m in (self._models_cache or []) if m["id"] != full_model["id"]]
            self._models_cache.insert(0, full_model)
            self._models_meta_cache = None
            self._save_supabase_models_meta()
            return full_model

        self.models_dir.mkdir(parents=True, exist_ok=True)
        (self.models_dir / f"{full_model['id']}.html").write_text(html_content, encoding="utf-8")
        db = self.load_db()
        stored_meta = {k: v for k, v in full_model.items() if k != "html"}
        db.setdefault("models", []).insert(0, stored_meta)
        self.save_db(db)
        return full_model

    def update_model(self, model_id: str, patch: dict) -> dict | None:
        if self.use_supabase:
            models = self.list_models()
            target = next((m for m in models if m["id"] == model_id), None)
            if not target:
                return None
            for field in ("name", "grade", "chapterId", "lessonId", "thumbnail"):
                if field in patch and patch[field] is not None:
                    target[field] = str(patch[field]).strip() if field != "thumbnail" else str(patch[field])
            if "visible" in patch:
                target["visible"] = bool(patch["visible"])
            if "html" in patch and str(patch["html"]).strip():
                target["html"] = str(patch["html"])
                if patch.get("fileName"):
                    target["fileName"] = str(patch["fileName"])
                self._sb_request(
                    "POST",
                    "html_models?on_conflict=id",
                    body=[
                        {
                            "id": target["id"],
                            "name": target["name"],
                            "file_name": target["fileName"],
                            "added_at": target["addedAt"],
                            "html": target["html"],
                        }
                    ],
                    extra_headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
                )
            elif "name" in patch:
                self._sb_request(
                    "PATCH",
                    f"html_models?id=eq.{urllib.parse.quote(model_id)}",
                    body={"name": target["name"]},
                    extra_headers={"Prefer": "return=minimal"},
                )
            self._models_cache = models
            self._models_meta_cache = None
            self._save_supabase_models_meta()
            return target

        db = self.load_db()
        target = next((m for m in db.get("models", []) if m["id"] == model_id), None)
        if not target:
            return None
        for field in ("name", "grade", "chapterId", "lessonId", "thumbnail"):
            if field in patch and patch[field] is not None:
                target[field] = str(patch[field]).strip() if field != "thumbnail" else str(patch[field])
        if "visible" in patch:
            target["visible"] = bool(patch["visible"])
        html_file = self.models_dir / f"{model_id}.html"
        if "html" in patch and str(patch["html"]).strip():
            html_file.write_text(str(patch["html"]), encoding="utf-8")
            if patch.get("fileName"):
                target["fileName"] = str(patch["fileName"])
        self.save_db(db)
        html_content = html_file.read_text(encoding="utf-8") if html_file.exists() else ""
        return self._normalize_model(target, html_content)

    def delete_model(self, model_id: str) -> None:
        if self.use_supabase:
            self._sb_request("DELETE", f"html_models?id=eq.{urllib.parse.quote(model_id)}")
            if self._models_cache is None:
                self.list_models()
            self._models_cache = [m for m in (self._models_cache or []) if m["id"] != model_id]
            self._models_meta_cache = None
            self._save_supabase_models_meta()
            return

        db = self.load_db()
        db["models"] = [m for m in db.get("models", []) if m["id"] != model_id]
        html_file = self.models_dir / f"{model_id}.html"
        if html_file.exists():
            html_file.unlink()
        self.save_db(db)

    # =========================================================
    # CLASSROOM UPLOADED FILES STORAGE (PDF HANDOUTS, IMAGES, DOCS)
    # =========================================================
    def _cache_file_bytes(self, file_id: str, raw_bytes: bytes) -> None:
        sz = len(raw_bytes)
        if sz <= 0 or sz > 6 * 1024 * 1024:
            return
        if file_id in self._file_bytes_cache:
            self._file_cache_bytes_total -= len(self._file_bytes_cache.pop(file_id))
        while self._file_bytes_cache and self._file_cache_bytes_total + sz > self._file_cache_max_bytes:
            oldest_k = next(iter(self._file_bytes_cache))
            self._file_cache_bytes_total -= len(self._file_bytes_cache.pop(oldest_k))
        self._file_bytes_cache[file_id] = raw_bytes
        self._file_cache_bytes_total += sz

    def _evict_file_cache(self, file_id: str) -> None:
        old = self._file_bytes_cache.pop(file_id, None)
        if old is not None:
            self._file_cache_bytes_total = max(0, self._file_cache_bytes_total - len(old))

    def add_file(self, file_meta: dict, raw_bytes: bytes) -> dict:
        import base64 as _b64

        file_id = file_meta["id"]
        db = self.load_db()
        db.setdefault("files", [])
        if self.use_supabase:
            self._sb_set_kv(
                f"file:{file_id}",
                {
                    "mimeType": file_meta["mimeType"],
                    "fileName": file_meta["fileName"],
                    "base64Data": _b64.b64encode(raw_bytes).decode("ascii"),
                },
            )
        else:
            self.uploads_dir.mkdir(parents=True, exist_ok=True)
            (self.uploads_dir / file_id).write_bytes(raw_bytes)

        self._cache_file_bytes(file_id, raw_bytes)
        db["files"] = [f for f in db["files"] if f["id"] != file_id]
        db["files"].insert(0, file_meta)
        self.save_db(db, keys=["files"])
        return file_meta

    def get_file_meta(self, file_id: str) -> dict | None:
        db = self.load_db()
        meta = next((f for f in db.get("files", []) if f["id"] == file_id), None)
        return dict(meta) if isinstance(meta, dict) else None

    def read_file_bytes(self, file_id: str, meta: dict | None = None) -> tuple[dict | None, bytes | None]:
        """Reads raw file bytes (safe to call OUTSIDE global LOCK to avoid blocking concurrent requests)."""
        import base64 as _b64

        cached = self._file_bytes_cache.get(file_id)
        if cached is not None and meta is not None:
            # Refresh LRU position
            self._file_bytes_cache.pop(file_id, None)
            self._file_bytes_cache[file_id] = cached
            return meta, cached

        if self.use_supabase:
            row = self._sb_get_kv(f"file:{file_id}")
            if not isinstance(row, dict) or not row.get("base64Data"):
                return None, None
            if not meta:
                meta = {
                    "id": file_id,
                    "fileName": row.get("fileName", "document"),
                    "mimeType": row.get("mimeType", "application/octet-stream"),
                }
            raw_bytes = _b64.b64decode(row["base64Data"])
            self._cache_file_bytes(file_id, raw_bytes)
            return meta, raw_bytes

        if not meta:
            return None, None
        fpath = self.uploads_dir / file_id
        if not fpath.exists():
            return None, None
        raw_bytes = fpath.read_bytes()
        self._cache_file_bytes(file_id, raw_bytes)
        return meta, raw_bytes

    def get_file(self, file_id: str) -> tuple[dict | None, bytes | None]:
        meta = self.get_file_meta(file_id)
        return self.read_file_bytes(file_id, meta)

    def delete_file(self, file_id: str) -> None:
        db = self.load_db()
        db["files"] = [f for f in db.get("files", []) if f["id"] != file_id]
        self._evict_file_cache(file_id)
        if self.use_supabase:
            try:
                self._sb_request("DELETE", f"app_store?key=eq.{urllib.parse.quote(f'file:{file_id}')}")
            except Exception:
                pass
        else:
            fpath = self.uploads_dir / file_id
            if fpath.exists():
                fpath.unlink()
        self.save_db(db, keys=["files"])

    # =========================================================
    # STORAGE USAGE ANALYTICS (SUPABASE / LOCAL QUOTA MONITOR)
    # =========================================================
    def get_storage_stats(self, db: dict) -> dict:
        def json_bytes(obj) -> int:
            return len(json.dumps(obj, ensure_ascii=False).encode("utf-8"))

        posts = db.get("posts", [])
        files = db.get("files", [])
        exams = db.get("exams", [])
        models = self.list_models()

        # Map fileId -> list of post titles referencing it
        file_refs: dict[str, list[str]] = {}
        for p in posts:
            ptitle = p.get("title") or "Bài viết không tiêu đề"
            for att in p.get("attachments", []):
                fid = att.get("fileId")
                if fid:
                    file_refs.setdefault(fid, []).append(ptitle)

        # Calculate files storage (on Supabase, base64 in JSONB takes ~1.34x raw size)
        factor = 1.34 if self.use_supabase else 1.0
        files_raw_bytes = 0
        files_stored_bytes = 0
        file_items = []
        orphan_count = 0
        orphan_bytes = 0

        for f in files:
            raw_sz = int(f.get("size") or 0)
            est_sz = int(raw_sz * factor) + 256
            files_raw_bytes += raw_sz
            files_stored_bytes += est_sz
            refs = file_refs.get(f["id"], [])
            is_orphan = len(refs) == 0
            if is_orphan:
                orphan_count += 1
                orphan_bytes += est_sz
            file_items.append({
                "kind": "file",
                "id": f["id"],
                "name": f.get("fileName", "document"),
                "mimeType": f.get("mimeType", ""),
                "rawBytes": raw_sz,
                "storedBytes": est_sz,
                "uploadedAt": f.get("uploadedAt", ""),
                "usedIn": refs,
                "isOrphan": is_orphan,
                "url": f.get("url", f"/file/{f['id']}"),
            })

        models_bytes = 0
        model_items = []
        for m in models:
            html_b = len((m.get("html") or "").encode("utf-8"))
            thumb_b = len((m.get("thumbnail") or "").encode("utf-8"))
            total_m = html_b + thumb_b + 300
            models_bytes += total_m
            model_items.append({
                "kind": "model",
                "id": m["id"],
                "name": m.get("name", "Mô hình HTML"),
                "fileName": m.get("fileName", "model.html"),
                "grade": m.get("grade", ""),
                "rawBytes": html_b + thumb_b,
                "storedBytes": total_m,
                "uploadedAt": m.get("addedAt", ""),
                "visible": bool(m.get("visible", True)),
            })

        exams_bytes = json_bytes(exams)
        other_bytes = (
            json_bytes(db.get("users", []))
            + json_bytes(db.get("assignments", []))
            + json_bytes(db.get("submissions", []))
            + json_bytes(posts)
            + json_bytes(files)
        )
        total_bytes = files_stored_bytes + models_bytes + exams_bytes + other_bytes
        quota_bytes = 500 * 1024 * 1024  # 500 MB Supabase Free Tier database limit

        items = sorted(file_items + model_items, key=lambda x: x["storedBytes"], reverse=True)

        return {
            "mode": self.mode,
            "supabaseError": self.supabase_error,
            "quotaBytes": quota_bytes,
            "totalBytes": total_bytes,
            "percentUsed": round((total_bytes / quota_bytes) * 100, 2) if quota_bytes else 0,
            "breakdown": {
                "files": {"count": len(files), "bytes": files_stored_bytes, "rawBytes": files_raw_bytes},
                "models": {"count": len(models), "bytes": models_bytes},
                "exams": {"count": len(exams), "bytes": exams_bytes},
                "other": {
                    "count": len(posts) + len(db.get("users", [])) + len(db.get("submissions", [])),
                    "postsCount": len(posts),
                    "bytes": other_bytes,
                },
            },
            "orphans": {"count": orphan_count, "bytes": orphan_bytes},
            "items": items,
        }
