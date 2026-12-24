#!/usr/bin/env python3
"""
EduLab 2025 — Zero-Dependency Python Backend + Static File Server
Supports:
- Admin (Teacher) & Student accounts with PBKDF2-SHA256 password hashing
- Exam Bank CRUD + JSON import
- Assignments with Deadlines (dueAt) and Student Selection
- Student Submissions & Grading History
- Shared Interactive HTML Models Lab
"""

import base64
import gzip
import hashlib
import json
import mimetypes
import os
import re
import secrets
import sys
import threading
import time
import traceback
import urllib.parse
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, unquote, urlparse

from curriculum_data import build_builtin_curriculum_plans
from gemini_pdf import (
    DEFAULT_GEMINI_MODEL,
    GeminiPdfError,
    classify_bank_questions_with_gemini,
    grade_part4_essay_with_gemini,
    parse_pdf_with_gemini,
    resolve_gemini_config,
    test_gemini_connection,
)
from latex_bank_engine import (
    build_web_exam_from_bank,
    ensure_latex_bank,
    export_latex_exam_document,
    parse_latex_bank_blocks,
    sanitize_bank_question,
)
from live_game_engine import LiveGameEngine
from parsers import (
    compile_exam_latex_fields,
    compile_exam_tex_to_pdf,
    parse_docx_bytes,
    parse_extest_latex,
    parse_presentation_source,
    parse_structured_exam_text,
)
from review_xlsx import (
    build_review_template_xlsx,
    compile_tikz_in_review_obj,
    parse_review_lesson_xlsx,
)
import sky_garden
from storage import StorageBackend
from webpush_service import (
    WEBPUSH_AVAILABLE,
    dispatch_webpush,
    ensure_push_subscriptions,
    ensure_vapid_config,
    remove_push_subscription,
    upsert_push_subscription,
)

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
SEED_EXAMS_FILE = DATA_DIR / "seed_exams.json"
SEED_STUDY_GAMES_FILE = DATA_DIR / "seed_study_games.json"

LOCK = threading.Lock()
LIVE_GAME = LiveGameEngine(
    data_dir=DATA_DIR,
    static_dir=BASE_DIR / "live-game",
    standalone=False,
)


VN_TZ = timezone(timedelta(hours=7))


def now_vn() -> datetime:
    return datetime.now(VN_TZ)


def now_iso() -> str:
    return now_vn().isoformat(timespec="seconds")


def parse_vn_datetime(dt_str: str | None) -> datetime | None:
    """Parse an ISO / datetime-local timestamp into an aware Vietnam (UTC+7) datetime.
    Naive strings (e.g. '2026-11-27T19:30' from teacher inputs) are always interpreted
    as Vietnam local time (UTC+7), regardless of the server's OS timezone (e.g. UTC on Render)."""
    raw = str(dt_str or "").strip()
    if not raw:
        return None
    normalized = re.sub(r"Z$", "+00:00", raw, flags=re.IGNORECASE)
    try:
        dt = datetime.fromisoformat(normalized)
    except Exception:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=VN_TZ)
    return dt.astimezone(VN_TZ)


def hash_password(password: str, salt: str | None = None) -> str:
    if salt is None:
        salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt, hex_hash = stored.split("$", 1)
        return secrets.compare_digest(hash_password(password, salt), f"{salt}${hex_hash}")
    except Exception:
        return False


def atomic_write_json(path: Path, data: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


def read_json(path: Path, default):
    if not path.exists():
        return default
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def build_seed_db() -> dict:
    seed_exams = read_json(SEED_EXAMS_FILE, [])
    due_7d = (now_vn() + timedelta(days=7)).replace(hour=23, minute=59, second=0, microsecond=0).strftime("%Y-%m-%dT%H:%M")
    due_2d = (now_vn() + timedelta(days=2)).replace(hour=22, minute=0, second=0, microsecond=0).strftime("%Y-%m-%dT%H:%M")

    users = [
        {
            "id": "u-admin",
            "username": "admin",
            "passwordHash": hash_password("admin123"),
            "role": "admin",
            "fullName": "Lê Viết Hoàng",
            "className": "Tổ Toán - Tin",
            "studentCode": "GV001",
            "email": "hoang.toan@edulab.vn",
            "phone": "0901234567",
            "dob": "",
            "createdAt": now_iso(),
        },
        {
            "id": "u-hs01",
            "username": "hs01",
            "passwordHash": hash_password("123456"),
            "role": "student",
            "fullName": "Nguyễn Minh Anh",
            "className": "12A1",
            "studentCode": "250101",
            "email": "minhanh.12a1@school.vn",
            "phone": "0912345601",
            "dob": "2008-05-14",
            "createdAt": now_iso(),
        },
        {
            "id": "u-hs02",
            "username": "hs02",
            "passwordHash": hash_password("123456"),
            "role": "student",
            "fullName": "Trần Gia Huy",
            "className": "12A1",
            "studentCode": "250102",
            "email": "giahuy.12a1@school.vn",
            "phone": "0912345602",
            "dob": "2008-09-20",
            "createdAt": now_iso(),
        },
        {
            "id": "u-hs03",
            "username": "hs03",
            "passwordHash": hash_password("123456"),
            "role": "student",
            "fullName": "Lê Thảo Vy",
            "className": "12A2",
            "studentCode": "250201",
            "email": "thaovy.12a2@school.vn",
            "phone": "0912345603",
            "dob": "2008-02-08",
            "createdAt": now_iso(),
        },
    ]

    assignments = []
    if len(seed_exams) >= 1:
        assignments.append({
            "id": "asg-demo-01",
            "examId": seed_exams[0]["id"],
            "assignmentType": "homework",
            "title": "Bài tập tuần — Đề thi thử THPT 2025 (Đề số 01)",
            "note": "Hoàn thành đầy đủ 3 phần trước hạn nộp. Được phép xem lời giải chi tiết ngay sau khi nộp bài.",
            "openAt": "",
            "dueAt": due_7d,
            "studentIds": ["u-hs01", "u-hs02", "u-hs03"],
            "assignAll": True,
            "shuffle": False,
            "timedMode": False,
            "durationMinutes": seed_exams[0].get("durationMinutes", 90),
            "allowRetake": False,
            "createdAt": now_iso(),
        })
    if len(seed_exams) >= 2:
        open_now = now_vn().replace(second=0, microsecond=0).strftime("%Y-%m-%dT%H:%M")
        assignments.append({
            "id": "asg-demo-02",
            "examId": seed_exams[1]["id"],
            "assignmentType": "test",
            "title": "Kiểm tra nhanh 15 phút — Làm quen dạng đề 2025",
            "note": "Bài kiểm tra tính giờ 15 phút gồm cả 3 dạng câu hỏi chuẩn BGD 2025.",
            "openAt": open_now,
            "dueAt": due_2d,
            "studentIds": ["u-hs01", "u-hs02"],
            "assignAll": False,
            "shuffle": True,
            "timedMode": True,
            "durationMinutes": 15,
            "allowRetake": False,
            "createdAt": now_iso(),
        })

    seed_study_games = read_json(SEED_STUDY_GAMES_FILE, [])
    if not isinstance(seed_study_games, list):
        seed_study_games = []

    return {
        "users": users,
        "exams": seed_exams,
        "assignments": assignments,
        "submissions": [],
        "models": [],
        "teaching_log": build_default_teaching_log(),
        "study_games": seed_study_games,
        "study_game_progress": {},
    }


def build_default_teaching_log() -> dict:
    """Seed teaching log with the built-in official annual curriculum plans for Grades 10, 11, 12
    (105 regular periods + 35 Chuyên đề periods per grade) and a ready-to-use HK I semester."""
    return {
        "demoVersion": 3,
        "curriculumVersion": 1,
        "activeSemesterId": "sem-demo-hk1",
        "semesters": [
            {
                "id": "sem-demo-hk1",
                "name": "Học kì I — Năm học 2026–2027",
                "termNumber": 1,
                "session": "sang",
                "startWeek": 1,
                "startDate": "2026-09-07",
                "totalWeeks": 18,
                "classes": [
                    {"id": "cls-10a1", "name": "10A1", "grade": "10"},
                    {"id": "cls-10a2", "name": "10A2", "grade": "10"},
                ],
                "timetables": [
                    {
                        "id": "tkb-1",
                        "name": "TKB 1",
                        "fromWeek": 1,
                        "slots": [
                            # 10A1 (Buổi Sáng): 4 tiết/tuần (tự động 3 Chính khóa + 1 CĐ)
                            {"dayOfWeek": 1, "session": "sang", "period": 1, "classId": "cls-10a1"},
                            {"dayOfWeek": 1, "session": "sang", "period": 2, "classId": "cls-10a1"},
                            {"dayOfWeek": 3, "session": "sang", "period": 3, "classId": "cls-10a1"},
                            {"dayOfWeek": 5, "session": "sang", "period": 1, "classId": "cls-10a1"},
                            # 10A2 (Buổi Sáng): 4 tiết/tuần (tự động 3 Chính khóa + 1 CĐ)
                            {"dayOfWeek": 1, "session": "sang", "period": 3, "classId": "cls-10a2"},
                            {"dayOfWeek": 1, "session": "sang", "period": 4, "classId": "cls-10a2"},
                            {"dayOfWeek": 3, "session": "sang", "period": 1, "classId": "cls-10a2"},
                            {"dayOfWeek": 3, "session": "sang", "period": 2, "classId": "cls-10a2"},
                        ],
                    }
                ],
                "timetable": [
                    {"dayOfWeek": 1, "session": "sang", "period": 1, "classId": "cls-10a1"},
                    {"dayOfWeek": 1, "session": "sang", "period": 2, "classId": "cls-10a1"},
                    {"dayOfWeek": 3, "session": "sang", "period": 3, "classId": "cls-10a1"},
                    {"dayOfWeek": 5, "session": "sang", "period": 1, "classId": "cls-10a1"},
                    {"dayOfWeek": 1, "session": "sang", "period": 3, "classId": "cls-10a2"},
                    {"dayOfWeek": 1, "session": "sang", "period": 4, "classId": "cls-10a2"},
                    {"dayOfWeek": 3, "session": "sang", "period": 1, "classId": "cls-10a2"},
                    {"dayOfWeek": 3, "session": "sang", "period": 2, "classId": "cls-10a2"},
                ],
                "holidays": [],
                "swaps": [],
                "saturdayMidterms": [],
                "actualPlans": {
                    "grade:10": {
                        "regularPerWeek": 3,
                        "extraPerWeek": 1,
                        "cells": {},
                    }
                },
            }
        ],
        "curriculumPlans": build_builtin_curriculum_plans(),
    }


def ensure_teaching_log(db: dict) -> dict:
    tl = db.get("teaching_log")
    if not isinstance(tl, dict) or not tl.get("semesters"):
        tl = build_default_teaching_log()
        db["teaching_log"] = tl
        save_db(db, keys=["teaching_log"])
        return tl
    changed = False
    # Seed/upgrade official built-in Grade 10-12 curriculum plans into program state
    if tl.get("curriculumVersion", 0) < 1:
        if (
            tl.get("demoVersion", 1) < 3
            and len(tl.get("semesters", [])) == 1
            and tl["semesters"][0].get("id") == "sem-demo-hk1"
        ):
            tl = build_default_teaching_log()
            db["teaching_log"] = tl
        else:
            tl["curriculumPlans"] = build_builtin_curriculum_plans()
            tl["curriculumVersion"] = 1
        changed = True
    if changed:
        save_db(db, keys=["teaching_log"])
    return tl


STORE = StorageBackend(BASE_DIR, build_seed_db)


def init_db() -> dict:
    return STORE.init()


def load_db() -> dict:
    return STORE.load_db()


def save_db(db: dict, keys: list[str] | None = None) -> None:
    STORE.save_db(db, keys=keys)


def load_sessions() -> dict:
    return STORE.load_sessions()


def save_sessions(sessions: dict) -> None:
    STORE.save_sessions(sessions)


VALID_MODEL_VISIBILITY_MODES = ("admin_only", "own_grade", "all_grades")


def get_models_visibility_mode(db: dict) -> str:
    settings = db.get("settings")
    if isinstance(settings, dict):
        mode = str(settings.get("modelsVisibilityMode", "")).strip()
        if mode in VALID_MODEL_VISIBILITY_MODES:
            return mode
    return "all_grades"


def extract_student_grade(user: dict | None) -> str | None:
    if not user:
        return None
    cls_name = str(user.get("className", "")).strip()
    m = re.search(r"(10|11|12)", cls_name)
    return m.group(1) if m else None


def collect_known_classes(db: dict) -> list[str]:
    cls_set = set()
    for u in db.get("users", []) if isinstance(db.get("users"), list) else []:
        if isinstance(u, dict) and u.get("role") == "student":
            cn = str(u.get("className") or "").strip()
            if cn:
                cls_set.add(cn)
    gb = db.get("gradebook")
    if isinstance(gb, dict) and isinstance(gb.get("classes"), dict):
        for cn in gb["classes"].keys():
            c = str(cn or "").strip()
            if c:
                cls_set.add(c)
    return sorted(cls_set)


def normalize_game_visibility(game: dict, raw_vis: dict | None = None) -> dict:
    """Normalize per-grade / per-class visibility matrix with legacy fallback."""
    vis = raw_vis if isinstance(raw_vis, dict) else game.get("visibility")
    if isinstance(vis, dict):
        grades = sorted({str(x).strip() for x in (vis.get("grades") or []) if str(x).strip() in ("10", "11", "12")})
        classes = sorted({str(x).strip() for x in (vis.get("classes") or []) if str(x).strip()})
        excluded = sorted({str(x).strip() for x in (vis.get("excludedClasses") or []) if str(x).strip()})
        return {"grades": grades, "classes": classes, "excludedClasses": excluded}
    # Legacy migration from visible + targetGrade + targetClass
    if not game.get("visible", True):
        return {"grades": [], "classes": [], "excludedClasses": []}
    tg = str(game.get("targetGrade") or "all").strip()
    tc = str(game.get("targetClass") or "all").strip()
    if tc != "all" and tc:
        return {"grades": [], "classes": [tc], "excludedClasses": []}
    if tg in ("10", "11", "12"):
        return {"grades": [tg], "classes": [], "excludedClasses": []}
    return {"grades": ["10", "11", "12"], "classes": [], "excludedClasses": []}


def is_game_visible_to_student(game: dict, stu_grade: str | None, stu_class: str) -> bool:
    vis = normalize_game_visibility(game)
    if not vis["grades"] and not vis["classes"]:
        return False
    if stu_class and stu_class in vis["excludedClasses"]:
        return False
    if stu_class and stu_class in vis["classes"]:
        return True
    if stu_grade and stu_grade in vis["grades"]:
        return True
    return False


def _study_game_q_points(q: dict) -> float:
    t = q.get("type")
    default_p = 0.25 if t == "mcq" else (1.0 if t == "true_false" else 0.5)
    try:
        v = float(q.get("points"))
        return v if v > 0 else default_p
    except (TypeError, ValueError):
        return default_p


def compute_student_game_metrics(game: dict, rec: dict | None) -> dict:
    """Compute per-part progress, immutable first-attempt accuracy, and monotonic Honor Score (0..100).

    Qualification for Bảng Vàng (Top 3):
      - Must finish 100% of Part I (ABCD) AND Part II (Đúng/Sai) present in the game.
    Balanced Honor Score (0..100):
      - Base (70 pts): 70 * (firstEarned_P12 / maxPoints_P12)
      - TLN Conquest Bonus (30 pts): 30 * (0.30 * (solved_P3 / total_P3) + 0.70 * (firstEarned_P3 / maxPoints_P3))
      - Monotonic in TLN: attempting harder TLN questions never reduces score; 91% of max score comes from first-attempt accuracy.
    """
    qs_list = game.get("questions") if isinstance(game.get("questions"), list) else []
    p1_qs = [q for q in qs_list if isinstance(q, dict) and q.get("type") == "mcq"]
    p2_qs = [q for q in qs_list if isinstance(q, dict) and q.get("type") == "true_false"]
    p3_qs = [q for q in qs_list if isinstance(q, dict) and q.get("type") == "short_answer"]
    all_qs = p1_qs + p2_qs + p3_qs

    rec = rec if isinstance(rec, dict) else {}
    valid_ids = {str(q.get("id") or "") for q in all_qs}
    solved_now = {str(x) for x in (rec.get("solvedIds") or []) if str(x) in valid_ids}
    unlocked_ever = {str(x) for x in (rec.get("unlockedIds") or []) if str(x) in valid_ids}
    pm = rec.get("progressMap") if isinstance(rec.get("progressMap"), dict) else {}
    saved_first = rec.get("firstScores") if isinstance(rec.get("firstScores"), dict) else {}

    first_scores = {}
    for qid in valid_ids:
        if qid in saved_first and saved_first[qid] is not None:
            try:
                first_scores[qid] = float(saved_first[qid])
                continue
            except (TypeError, ValueError):
                pass
        entry = pm.get(qid)
        if isinstance(entry, dict):
            if entry.get("firstScore") is not None:
                try:
                    first_scores[qid] = float(entry.get("firstScore"))
                except (TypeError, ValueError):
                    pass
            if entry.get("solved"):
                solved_now.add(qid)

    ever_solved = solved_now | unlocked_ever

    def part_stats(part_qs: list) -> dict:
        total = len(part_qs)
        max_pts = sum(_study_game_q_points(q) for q in part_qs)
        solved = 0
        attempted = 0
        first_earned = 0.0
        attempted_max = 0.0
        first_perfect = 0
        for q in part_qs:
            qid = str(q.get("id") or "")
            pts = _study_game_q_points(q)
            if qid in ever_solved:
                solved += 1
            if qid in first_scores:
                attempted += 1
                fs = max(0.0, min(pts, first_scores[qid]))
                first_earned += fs
                attempted_max += pts
                if abs(fs - pts) < 1e-6:
                    first_perfect += 1
            elif qid in ever_solved:
                attempted += 1
                attempted_max += pts
        acc = (first_earned / attempted_max * 100.0) if attempted_max > 0 else None
        return {
            "total": total,
            "solved": solved,
            "attempted": attempted,
            "maxPoints": round(max_pts, 2),
            "firstEarned": round(first_earned, 2),
            "attemptedMax": round(attempted_max, 2),
            "firstPerfect": first_perfect,
            "accuracyPct": round(acc, 1) if acc is not None else None,
        }

    s1 = part_stats(p1_qs)
    s2 = part_stats(p2_qs)
    s3 = part_stats(p3_qs)

    total_q = len(all_qs)
    solved_total = s1["solved"] + s2["solved"] + s3["solved"]
    attempted_total = s1["attempted"] + s2["attempted"] + s3["attempted"]
    first_earned_total = round(s1["firstEarned"] + s2["firstEarned"] + s3["firstEarned"], 2)
    attempted_max_total = round(s1["attemptedMax"] + s2["attemptedMax"] + s3["attemptedMax"], 2)
    max_pts_total = round(s1["maxPoints"] + s2["maxPoints"] + s3["maxPoints"], 2)

    accuracy_pct = round((first_earned_total / attempted_max_total) * 100.0, 1) if attempted_max_total > 0 else None
    progress_pct = round((solved_total / total_q) * 100.0, 1) if total_q > 0 else 0.0

    p12_total = s1["total"] + s2["total"]
    p12_solved = s1["solved"] + s2["solved"]
    p12_completed = (p12_total > 0 and p12_solved >= p12_total) or (p12_total == 0 and total_q > 0 and solved_total >= total_q)
    qualified = bool(p12_completed and attempted_total > 0)

    honor_score = None
    p12_base_pts = 0.0
    p3_bonus_pts = 0.0
    if qualified:
        p12_max = s1["maxPoints"] + s2["maxPoints"]
        p12_earned = s1["firstEarned"] + s2["firstEarned"]
        acc_p12 = (p12_earned / p12_max) if p12_max > 0 else 0.0
        if s3["total"] > 0 and p12_max > 0:
            c_p3 = s3["solved"] / s3["total"]
            acc_p3_full = (s3["firstEarned"] / s3["maxPoints"]) if s3["maxPoints"] > 0 else 0.0
            p12_base_pts = round(70.0 * acc_p12, 1)
            p3_bonus_pts = round(30.0 * (0.30 * c_p3 + 0.70 * acc_p3_full), 1)
            honor_score = round(min(100.0, p12_base_pts + p3_bonus_pts), 1)
        elif p12_max > 0:
            p12_base_pts = round(100.0 * acc_p12, 1)
            honor_score = p12_base_pts
        elif s3["total"] > 0:
            c_p3 = s3["solved"] / s3["total"]
            acc_p3_full = (s3["firstEarned"] / s3["maxPoints"]) if s3["maxPoints"] > 0 else 0.0
            p3_bonus_pts = round(100.0 * (0.30 * c_p3 + 0.70 * acc_p3_full), 1)
            honor_score = p3_bonus_pts
        else:
            honor_score = 0.0

    return {
        "totalQuestions": total_q,
        "solvedCount": solved_total,
        "attemptedCount": attempted_total,
        "progressPct": progress_pct,
        "firstEarned": first_earned_total,
        "attemptedMax": attempted_max_total,
        "maxPoints": max_pts_total,
        "accuracyPct": accuracy_pct,
        "p1": s1,
        "p2": s2,
        "p3": s3,
        "p12Completed": p12_completed,
        "qualified": qualified,
        "honorScore": honor_score,
        "p12BasePts": p12_base_pts,
        "p3BonusPts": p3_bonus_pts,
        "completed": bool(total_q > 0 and solved_total >= total_q),
        "elapsedSec": int(rec.get("elapsedSec") or 0),
        "updatedAt": str(rec.get("updatedAt") or ""),
    }


def build_study_game_analytics(db: dict, game: dict) -> dict:
    """Build student-only progress stats & Top 3 Bảng Vàng for a study game."""
    game_id = str(game.get("id") or "")
    prog_store = db.get("study_game_progress") if isinstance(db.get("study_game_progress"), dict) else {}
    users_list = db.get("users") if isinstance(db.get("users"), list) else []

    students_out = []
    classes_set = set()
    for u in users_list:
        if not isinstance(u, dict) or u.get("role") != "student":
            continue
        uid = str(u.get("id") or "")
        stu_grade = extract_student_grade(u)
        stu_class = str(u.get("className") or "").strip()
        rec = prog_store.get(f"{uid}::{game_id}") if isinstance(prog_store.get(f"{uid}::{game_id}"), dict) else None
        in_audience = is_game_visible_to_student(game, stu_grade, stu_class)
        if not in_audience and rec is None:
            continue
        m = compute_student_game_metrics(game, rec)
        has_started = bool(m["attemptedCount"] > 0 or m["solvedCount"] > 0)
        if stu_class:
            classes_set.add(stu_class)
        students_out.append({
            "userId": uid,
            "fullName": str(u.get("fullName") or u.get("username") or "Học sinh"),
            "username": str(u.get("username") or ""),
            "className": stu_class,
            "avatar": str(u.get("avatarUrl") or u.get("avatar") or "").strip(),
            "inAudience": in_audience,
            "started": has_started,
            "rank": None,
            **m,
        })

    # Rank qualified students (completed P1 + P2)
    qualified_rows = [s for s in students_out if s["qualified"]]
    qualified_rows.sort(
        key=lambda s: (
            -(s["honorScore"] if s["honorScore"] is not None else -1.0),
            -(s["accuracyPct"] if s["accuracyPct"] is not None else -1.0),
            -s["solvedCount"],
            s["elapsedSec"] if s["elapsedSec"] > 0 else 999999,
            s["fullName"].lower(),
        )
    )
    leaderboard = []
    for idx, s in enumerate(qualified_rows, start=1):
        s["rank"] = idx
        leaderboard.append({
            "rank": idx,
            "userId": s["userId"],
            "fullName": s["fullName"],
            "className": s["className"],
            "avatar": s["avatar"],
            "honorScore": s["honorScore"],
            "p12BasePts": s["p12BasePts"],
            "p3BonusPts": s["p3BonusPts"],
            "accuracyPct": s["accuracyPct"],
            "progressPct": s["progressPct"],
            "solvedCount": s["solvedCount"],
            "totalQuestions": s["totalQuestions"],
            "firstEarned": s["firstEarned"],
            "attemptedMax": s["attemptedMax"],
            "p1": s["p1"],
            "p2": s["p2"],
            "p3": s["p3"],
            "elapsedSec": s["elapsedSec"],
        })

    # Sort full student list: Ranked first, then active by progress/accuracy, then not started alphabetically
    students_out.sort(
        key=lambda s: (
            0 if s["qualified"] else (1 if s["started"] else 2),
            s["rank"] if s["rank"] is not None else 999999,
            -s["progressPct"],
            -(s["accuracyPct"] if s["accuracyPct"] is not None else -1.0),
            s["fullName"].lower(),
        )
    )

    started_rows = [s for s in students_out if s["started"]]
    acc_vals = [s["accuracyPct"] for s in started_rows if s["accuracyPct"] is not None]
    avg_acc = round(sum(acc_vals) / len(acc_vals), 1) if acc_vals else None
    avg_prog = round(sum(s["progressPct"] for s in started_rows) / len(started_rows), 1) if started_rows else 0.0
    summary = {
        "audienceCount": len(students_out),
        "participantCount": len(started_rows),
        "qualifiedCount": len(qualified_rows),
        "completedCount": sum(1 for s in students_out if s["completed"]),
        "avgAccuracyPct": avg_acc,
        "avgProgressPct": avg_prog,
    }
    return {
        "summary": summary,
        "top3": leaderboard[:3],
        "leaderboard": leaderboard,
        "classes": sorted(classes_set),
        "students": students_out,
    }


def build_default_gradebook() -> dict:
    """School Gradebook (Sổ điểm — Admin only, synced with school classes from Sổ báo giảng)."""
    return {
        "classes": {},
    }


def ensure_gradebook(db: dict) -> dict:
    gb = db.get("gradebook")
    if not isinstance(gb, dict):
        gb = build_default_gradebook()
        db["gradebook"] = gb
        return gb
    if not isinstance(gb.get("classes"), dict):
        gb["classes"] = {}
    return gb


def get_school_classes_from_teaching_log(db: dict) -> tuple[list[dict], str, int]:
    tl = ensure_teaching_log(db)
    sems = tl.get("semesters") if isinstance(tl.get("semesters"), list) else []
    active_id = tl.get("activeSemesterId")
    active_sem = next((s for s in sems if s.get("id") == active_id), None) or (sems[0] if sems else None)
    seen = set()
    classes_out: list[dict] = []
    if active_sem and isinstance(active_sem.get("classes"), list):
        for c in active_sem["classes"]:
            name = str(c.get("name", "")).strip()
            if name and name not in seen:
                seen.add(name)
                classes_out.append({"id": c.get("id", name), "name": name, "grade": str(c.get("grade", ""))})
    # Also include any other semester's classes if not already present
    for s in sems:
        if s is active_sem:
            continue
        for c in s.get("classes") or []:
            name = str(c.get("name", "")).strip()
            if name and name not in seen:
                seen.add(name)
                classes_out.append({"id": c.get("id", name), "name": name, "grade": str(c.get("grade", ""))})
    sem_name = str(active_sem.get("name", "")) if active_sem else ""
    sem_term = 2 if (active_sem and int(active_sem.get("termNumber", 1) or 1) == 2) else 1
    return classes_out, sem_name, sem_term


def build_default_analytics() -> dict:
    """Student engagement analytics: logins and interactive HTML model clicks."""
    return {
        "studentTotals": {},
        "modelTotals": {},
        "events": [],
    }


def ensure_analytics(db: dict) -> dict:
    an = db.get("analytics")
    if not isinstance(an, dict):
        an = build_default_analytics()
        db["analytics"] = an
        return an
    if not isinstance(an.get("studentTotals"), dict):
        an["studentTotals"] = {}
    if not isinstance(an.get("modelTotals"), dict):
        an["modelTotals"] = {}
    if not isinstance(an.get("events"), list):
        an["events"] = []
    return an


def record_student_login(db: dict, user: dict) -> None:
    if not user or user.get("role") != "student":
        return
    an = ensure_analytics(db)
    uid = str(user.get("id", ""))
    if not uid:
        return
    ts = now_iso()
    st = an["studentTotals"].setdefault(
        uid,
        {"logins": 0, "modelClicks": 0, "lastLoginAt": "", "lastModelClickAt": "", "models": {}},
    )
    st["logins"] = int(st.get("logins", 0) or 0) + 1
    st["lastLoginAt"] = ts
    an["events"].append({"type": "login", "studentId": uid, "at": ts})
    if len(an["events"]) > 2500:
        an["events"] = an["events"][-2500:]
    save_db(db, keys=["analytics"])


def record_student_model_click(db: dict, user: dict, model: dict) -> None:
    if not user or user.get("role") != "student" or not model:
        return
    an = ensure_analytics(db)
    uid = str(user.get("id", ""))
    mid = str(model.get("id", ""))
    if not uid or not mid:
        return
    ts = now_iso()
    m_name = str(model.get("name", "")).strip()
    m_grade = str(model.get("grade", "")).strip()

    st = an["studentTotals"].setdefault(
        uid,
        {"logins": 0, "modelClicks": 0, "lastLoginAt": "", "lastModelClickAt": "", "models": {}},
    )
    if not isinstance(st.get("models"), dict):
        st["models"] = {}
    st["modelClicks"] = int(st.get("modelClicks", 0) or 0) + 1
    st["lastModelClickAt"] = ts
    st["models"][mid] = int(st["models"].get(mid, 0) or 0) + 1

    mt = an["modelTotals"].setdefault(
        mid,
        {"clicks": 0, "lastClickAt": "", "students": {}, "name": m_name, "grade": m_grade},
    )
    if not isinstance(mt.get("students"), dict):
        mt["students"] = {}
    mt["clicks"] = int(mt.get("clicks", 0) or 0) + 1
    mt["lastClickAt"] = ts
    mt["name"] = m_name or mt.get("name", "")
    mt["grade"] = m_grade or mt.get("grade", "")
    mt["students"][uid] = int(mt["students"].get(uid, 0) or 0) + 1

    an["events"].append({
        "type": "model_click",
        "studentId": uid,
        "modelId": mid,
        "modelName": m_name,
        "grade": m_grade,
        "at": ts,
    })
    if len(an["events"]) > 2500:
        an["events"] = an["events"][-2500:]
    save_db(db, keys=["analytics"])


def build_default_tuition() -> dict:
    """Default tuition structure supporting class-level effective rate history,
    one-click monthly adjustments, per-student prorated overrides, and payment logs."""
    return {
        "defaultRates": [
            {"id": "rate-default-1", "fromMonth": "2026-09", "amount": 300000, "note": "Mức định mức chung"},
        ],
        "classRateHistory": {},
        "monthAdjustments": {},
        "studentOverrides": {},
        "payments": {},
    }


def ensure_tuition(db: dict) -> dict:
    t = db.get("tuition")
    if not isinstance(t, dict) or "payments" not in t:
        t = build_default_tuition()
        db["tuition"] = t
        save_db(db, keys=["tuition"])
        return t
    changed = False
    if not isinstance(t.get("defaultRates"), list) or len(t["defaultRates"]) == 0:
        t["defaultRates"] = build_default_tuition()["defaultRates"]
        changed = True
    for k in ("classRateHistory", "monthAdjustments", "studentOverrides", "payments"):
        if not isinstance(t.get(k), dict):
            t[k] = {}
            changed = True
    if "bankQr" in t:
        t.pop("bankQr", None)
        changed = True
    if changed:
        save_db(db, keys=["tuition"])
    return t


def build_default_tutoring() -> dict:
    return {
        "students": [],
    }


def sanitize_tutoring_payload(raw: dict) -> dict:
    students_in = raw.get("students") if isinstance(raw, dict) else []
    if not isinstance(students_in, list):
        students_in = []
    clean_students = []
    seen_ids = set()
    for idx, st in enumerate(students_in):
        if not isinstance(st, dict):
            continue
        sid = str(st.get("id") or f"tut-{idx + 1}").strip()[:80]
        if not sid or sid in seen_ids:
            sid = f"tut-{uuid.uuid4().hex[:8]}"
        seen_ids.add(sid)
        name = str(st.get("name") or "").strip()[:120]
        if not name:
            continue
        grade = str(st.get("grade") or "").strip()[:30]
        sched_in = st.get("weeklySchedule") if isinstance(st.get("weeklySchedule"), list) else []
        clean_sched = []
        seen_dows = set()
        for item in sched_in:
            if not isinstance(item, dict):
                continue
            try:
                dow = int(item.get("dow"))
            except (TypeError, ValueError):
                continue
            if dow < 0 or dow > 6 or dow in seen_dows:
                continue
            time_str = str(item.get("time") or "19:30").strip()[:5]
            if not re.match(r"^\d{2}:\d{2}$", time_str):
                time_str = "19:30"
            seen_dows.add(dow)
            clean_sched.append({"dow": dow, "time": time_str})
        clean_sched.sort(key=lambda x: (7 if x["dow"] == 0 else x["dow"]))

        abs_in = st.get("absences") if isinstance(st.get("absences"), list) else []
        clean_abs = sorted({
            str(d).strip()[:10]
            for d in abs_in
            if isinstance(d, str) and re.match(r"^\d{4}-\d{2}-\d{2}$", d.strip())
        })

        mk_in = st.get("makeups") if isinstance(st.get("makeups"), list) else []
        clean_mk = []
        seen_mk_ids = set()
        for m_idx, mk in enumerate(mk_in):
            if not isinstance(mk, dict):
                continue
            m_date = str(mk.get("date") or "").strip()[:10]
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", m_date):
                continue
            m_time = str(mk.get("time") or "18:30").strip()[:5]
            if not re.match(r"^\d{2}:\d{2}$", m_time):
                m_time = "18:30"
            m_id = str(mk.get("id") or f"mk-{m_idx + 1}").strip()[:80]
            if not m_id or m_id in seen_mk_ids:
                m_id = f"mk-{uuid.uuid4().hex[:8]}"
            seen_mk_ids.add(m_id)
            for_date = str(mk.get("forDate") or "").strip()[:10]
            if for_date and not re.match(r"^\d{4}-\d{2}-\d{2}$", for_date):
                for_date = ""
            entry = {"id": m_id, "date": m_date, "time": m_time}
            if for_date:
                entry["forDate"] = for_date
            clean_mk.append(entry)
        clean_mk.sort(key=lambda x: (x["date"], x["time"]))

        clean_students.append({
            "id": sid,
            "name": name,
            "grade": grade,
            "weeklySchedule": clean_sched,
            "absences": clean_abs,
            "makeups": clean_mk,
            "createdAt": str(st.get("createdAt") or now_iso()),
        })
    return {"students": clean_students}


def ensure_tutoring(db: dict) -> dict:
    tut = db.get("tutoring")
    if not isinstance(tut, dict) or not isinstance(tut.get("students"), list):
        tut = build_default_tutoring()
        db["tutoring"] = tut
        save_db(db, keys=["tutoring"])
    return tut


K12_PRESET_COLORS = {"blue", "emerald", "violet", "amber", "rose", "slate"}
K12_LEGACY_SEED_IDS = {f"k12s-{i:02d}" for i in range(1, 23)}


def build_default_k12_progress() -> dict:
    """Clean empty K12 teaching schedule for teacher to populate."""
    return {
        "defaultColor": "blue",
        "fixedSchedule": [],
        "months": {},
        "seedCleared": True,
    }


def _norm_k12_color(val, allow_default: bool = True, legacy_type: str = "") -> str:
    c = str(val or "").strip().lower()
    if allow_default and c == "default":
        return "default"
    if c in K12_PRESET_COLORS:
        return c
    if legacy_type == "boost":
        return "emerald"
    if legacy_type == "vdc":
        return "violet"
    return "default" if allow_default else "blue"


def sanitize_k12_progress_payload(raw: dict) -> dict:
    default_color = _norm_k12_color(raw.get("defaultColor"), allow_default=False)
    sched_in = raw.get("fixedSchedule") if isinstance(raw.get("fixedSchedule"), list) else []
    clean_sched = []
    seen_dows = set()
    for item in sched_in:
        if not isinstance(item, dict):
            continue
        try:
            dow = int(item.get("dow"))
        except (TypeError, ValueError):
            continue
        if dow < 0 or dow > 6 or dow in seen_dows:
            continue
        seen_dows.add(dow)
        clean_sched.append({
            "dow": dow,
            "time": str(item.get("time") or "").strip()[:40],
        })
    clean_sched.sort(key=lambda x: (7 if x["dow"] == 0 else x["dow"]))

    months_in = raw.get("months") if isinstance(raw.get("months"), dict) else {}
    clean_months = {}
    for mk, mdata in months_in.items():
        mkey = str(mk or "").strip()[:7]
        if not re.match(r"^\d{4}-\d{2}$", mkey) or not isinstance(mdata, dict):
            continue
        sess_in = mdata.get("sessions") if isinstance(mdata.get("sessions"), list) else []
        clean_sess = []
        seen_sids = set()
        for s_idx, s in enumerate(sess_in):
            if not isinstance(s, dict):
                continue
            s_date = str(s.get("date") or "").strip()[:10]
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", s_date):
                continue
            title = str(s.get("title") or "").strip()[:160]
            sid = str(s.get("id") or f"k12s-{s_idx + 1}").strip()[:60]
            if not sid or sid in seen_sids:
                sid = f"k12s-{uuid.uuid4().hex[:8]}"
            seen_sids.add(sid)
            color_val = _norm_k12_color(s.get("color"), allow_default=True, legacy_type=str(s.get("type") or ""))
            clean_sess.append({
                "id": sid,
                "date": s_date,
                "title": title,
                "time": str(s.get("time") or "").strip()[:48],
                "color": color_val,
                "note": str(s.get("note") or "").strip()[:300],
            })
        clean_sess.sort(key=lambda x: (x["date"], 0 if x["time"] else 1, x["time"]))

        if clean_sess:
            clean_months[mkey] = {
                "sessions": clean_sess,
            }

    return {
        "defaultColor": default_color,
        "fixedSchedule": clean_sched,
        "months": clean_months,
        "seedCleared": True,
    }


def ensure_k12_progress(db: dict) -> dict:
    kp = db.get("k12_progress")
    if not isinstance(kp, dict) or not isinstance(kp.get("months"), dict):
        kp = build_default_k12_progress()
        db["k12_progress"] = kp
        save_db(db, keys=["k12_progress"])
        return kp
    # One-time cleanup of initial Jan 2026 demo seed so production & local start completely blank
    if not kp.get("seedCleared"):
        months = kp.get("months") if isinstance(kp.get("months"), dict) else {}
        cleaned_months = {}
        had_non_seed = False
        for mk, mdata in months.items():
            if not isinstance(mdata, dict):
                continue
            sess_list = mdata.get("sessions") if isinstance(mdata.get("sessions"), list) else []
            kept = [s for s in sess_list if isinstance(s, dict) and str(s.get("id") or "") not in K12_LEGACY_SEED_IDS]
            if kept:
                had_non_seed = True
                cleaned_months[mk] = {"sessions": kept}
        kp = sanitize_k12_progress_payload({
            "defaultColor": kp.get("defaultColor") or "blue",
            "fixedSchedule": kp.get("fixedSchedule") if had_non_seed else [],
            "months": cleaned_months,
        })
        db["k12_progress"] = kp
        save_db(db, keys=["k12_progress"])
    return kp


def build_default_omr_presets() -> list:
    return [
        {
            "id": "ktdk",
            "name": "KTĐK (7 điểm)",
            "builtin": True,
            "structure": {
                "part1": {"enabled": True, "count": 12, "totalPoints": 3},
                "part2": {"enabled": True, "count": 2, "scores": [0.1, 0.25, 0.5, 1.0]},
                "part3": {"enabled": True, "count": 4, "totalPoints": 2},
            },
        },
        {
            "id": "tn",
            "name": "TN — Tốt nghiệp (10 điểm)",
            "builtin": True,
            "structure": {
                "part1": {"enabled": True, "count": 12, "totalPoints": 3},
                "part2": {"enabled": True, "count": 4, "scores": [0.1, 0.25, 0.5, 1.0]},
                "part3": {"enabled": True, "count": 6, "totalPoints": 3},
            },
        },
    ]


def sanitize_omr_presets(raw_list) -> list:
    if not isinstance(raw_list, list):
        return build_default_omr_presets()
    out = []
    seen = set()
    for idx, item in enumerate(raw_list):
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or "").strip()[:80]
        if not name:
            continue
        pid = str(item.get("id") or f"preset-{idx + 1}").strip()[:60]
        if not pid or pid in seen:
            pid = f"preset-{uuid.uuid4().hex[:8]}"
        seen.add(pid)
        out.append({
            "id": pid,
            "name": name,
            "builtin": bool(item.get("builtin", False)),
            "structure": sanitize_omr_structure(item.get("structure")),
        })
    return out or build_default_omr_presets()


def ensure_omr_presets(db: dict) -> list:
    presets = db.get("omr_presets")
    if not isinstance(presets, list) or len(presets) == 0:
        presets = build_default_omr_presets()
        db["omr_presets"] = presets
        save_db(db, keys=["omr_presets"])
    return presets


def ensure_omr_exams(db: dict) -> list:
    items = db.get("omr_exams")
    if not isinstance(items, list):
        items = []
        db["omr_exams"] = items
        save_db(db, keys=["omr_exams"])
    return items


def sanitize_omr_structure(raw: dict | None) -> dict:
    raw = raw if isinstance(raw, dict) else {}
    p1 = raw.get("part1") if isinstance(raw.get("part1"), dict) else {}
    p2 = raw.get("part2") if isinstance(raw.get("part2"), dict) else {}
    p3 = raw.get("part3") if isinstance(raw.get("part3"), dict) else {}
    raw_scores = p2.get("scores")
    if isinstance(raw_scores, list) and len(raw_scores) == 4:
        try:
            p2_scores = [round(max(0.0, float(x)), 3) for x in raw_scores]
        except Exception:
            p2_scores = [0.1, 0.25, 0.5, 1.0]
    else:
        p2_scores = [0.1, 0.25, 0.5, 1.0]
    return {
        "part1": {
            "enabled": bool(p1.get("enabled", True)),
            "count": max(0, min(40, int(p1.get("count", 12) or 0))),
            "totalPoints": round(max(0.0, float(p1.get("totalPoints", 3) or 0)), 3),
        },
        "part2": {
            "enabled": bool(p2.get("enabled", True)),
            "count": max(0, min(8, int(p2.get("count", 4) or 0))),
            "scores": p2_scores,
        },
        "part3": {
            "enabled": bool(p3.get("enabled", True)),
            "count": max(0, min(6, int(p3.get("count", 6) or 0))),
            "totalPoints": round(max(0.0, float(p3.get("totalPoints", 3) or 0)), 3),
        },
    }


def sanitize_omr_answer_keys(raw: dict | None) -> dict:
    if not isinstance(raw, dict):
        return {}
    out = {}
    for code, val in raw.items():
        clean_code = re.sub(r"[^0-9A-Za-z]", "", str(code or "").strip())[:10]
        if not clean_code or not isinstance(val, dict):
            continue
        p1 = [str(x or "").strip().upper()[:1] for x in (val.get("part1") if isinstance(val.get("part1"), list) else [])][:40]
        p2 = []
        for x in (val.get("part2") if isinstance(val.get("part2"), list) else [])[:8]:
            s = "".join("Đ" if ch in ("Đ", "D", "T") else ("S" if ch in ("S", "F") else "-") for ch in str(x or "").strip().upper())
            p2.append(s[:4].ljust(4, "-"))
        p3 = [str(x if x is not None else "").strip().replace(".", ",")[:8] for x in (val.get("part3") if isinstance(val.get("part3"), list) else [])][:6]
        out[clean_code] = {"part1": p1, "part2": p2, "part3": p3}
    return out


def omr_exam_summary(exam: dict) -> dict:
    sheets = exam.get("sheets") if isinstance(exam.get("sheets"), list) else []
    scores = [float(s.get("grading", {}).get("totalScore", 0)) for s in sheets if isinstance(s, dict)]
    avg_score = round(sum(scores) / len(scores), 2) if scores else None
    keys = exam.get("answerKeys") if isinstance(exam.get("answerKeys"), dict) else {}
    return {
        "id": exam.get("id", ""),
        "title": exam.get("title", ""),
        "className": exam.get("className", ""),
        "templateId": exam.get("templateId", "bgd2025_3d"),
        "presetId": exam.get("presetId", "tn"),
        "structure": exam.get("structure") or sanitize_omr_structure(None),
        "createdAt": exam.get("createdAt", ""),
        "updatedAt": exam.get("updatedAt", ""),
        "answerKeyCodes": sorted(keys.keys()),
        "sheetCount": len(sheets),
        "avgScore": avg_score,
    }


def _col_letters_to_index(ref: str) -> int:
    letters = re.sub(r"[^A-Za-z]", "", ref).upper()
    idx = 0
    for ch in letters:
        idx = idx * 26 + (ord(ch) - ord("A") + 1)
    return max(0, idx - 1)


def _read_tabular_rows_from_xlsx_or_csv(raw_bytes: bytes, filename: str = "") -> list[list[str]]:
    import csv as _csv
    import io as _io
    import xml.etree.ElementTree as _ET
    import zipfile as _zipfile

    if filename.lower().endswith(".csv") or raw_bytes[:2] != b"PK":
        text = raw_bytes.decode("utf-8-sig", errors="replace")
        rows = []
        for row in _csv.reader(_io.StringIO(text)):
            if any(str(c).strip() for c in row):
                rows.append([str(c).strip() for c in row])
        return rows

    with _zipfile.ZipFile(_io.BytesIO(raw_bytes)) as zf:
        names = zf.namelist()
        shared = []
        if "xl/sharedStrings.xml" in names:
            sroot = _ET.fromstring(zf.read("xl/sharedStrings.xml"))
            ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
            for si in sroot.findall("s:si", ns):
                shared.append("".join(t.text or "" for t in si.findall(".//s:t", ns)))
        sheet_names = sorted(n for n in names if n.startswith("xl/worksheets/sheet") and n.endswith(".xml"))
        if not sheet_names:
            raise ValueError("Không tìm thấy trang tính trong tệp Excel.")
        root = _ET.fromstring(zf.read(sheet_names[0]))
        ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
        rows = []
        for row_el in root.findall(".//s:sheetData/s:row", ns):
            cells = {}
            max_c = -1
            for c_el in row_el.findall("s:c", ns):
                ref = c_el.attrib.get("r", "")
                c_idx = _col_letters_to_index(ref) if ref else (max_c + 1)
                t_attr = c_el.attrib.get("t", "")
                val = ""
                if t_attr == "inlineStr":
                    val = "".join(t.text or "" for t in c_el.findall(".//s:t", ns))
                else:
                    v_el = c_el.find("s:v", ns)
                    if v_el is not None and v_el.text is not None:
                        if t_attr == "s":
                            si_i = int(v_el.text)
                            val = shared[si_i] if 0 <= si_i < len(shared) else ""
                        else:
                            val = v_el.text
                cells[c_idx] = str(val).strip()
                if c_idx > max_c:
                    max_c = c_idx
            if max_c >= 0:
                row_vals = [cells.get(i, "") for i in range(max_c + 1)]
                if any(row_vals):
                    rows.append(row_vals)
        return rows


def parse_omr_answer_excel(raw_bytes: bytes, filename: str = "", expected_digits: int = 3) -> dict:
    rows = _read_tabular_rows_from_xlsx_or_csv(raw_bytes, filename)
    if len(rows) < 2:
        raise ValueError("Tệp Excel cần có ít nhất hàng tiêu đề mã đề và hàng đáp án.")

    # Locate header row (contains Mã đề codes in columns B..end)
    header_idx = 0
    for idx, r in enumerate(rows[:5]):
        non_empty_right = [c for c in r[1:] if str(c).strip()]
        if non_empty_right and (
            "mã đề" in str(r[0]).lower()
            or "câu" in str(r[0]).lower()
            or all(re.match(r"^\d{2,6}(?:\.0)?$", str(c).strip()) for c in non_empty_right)
        ):
            header_idx = idx
            break

    header = rows[header_idx]
    codes = []
    col_indices = []
    for c_idx in range(1, len(header)):
        raw_code = str(header[c_idx]).strip()
        if not raw_code:
            continue
        if re.match(r"^\d+\.0$", raw_code):
            raw_code = raw_code[:-2]
        clean = re.sub(r"[^0-9A-Za-z]", "", raw_code)
        if clean:
            if clean.isdigit() and expected_digits and len(clean) < expected_digits:
                clean = clean.zfill(expected_digits)
            codes.append(clean)
            col_indices.append(c_idx)

    if not codes:
        raise ValueError("Không tìm thấy cột Mã đề (hàng 1, từ cột B trở đi).")

    result = {code: {"part1": [], "part2": [], "part3": []} for code in codes}
    cur_part = 1
    prev_qnum = 0

    for row in rows[header_idx + 1 :]:
        first_cell = str(row[0] if row else "").strip()
        vals = [str(row[ci] if ci < len(row) else "").strip() for ci in col_indices]
        non_empty = [v for v in vals if v]
        if not non_empty:
            continue

        # Detect part transitions via explicit label OR qnum resetting to 1 OR value shape
        low0 = first_cell.lower()
        if "phần ii" in low0 or "phần 2" in low0 or "đúng sai" in low0:
            cur_part = 2
            prev_qnum = 0
            continue
        if "phần iii" in low0 or "phần 3" in low0 or "trả lời ngắn" in low0:
            cur_part = 3
            prev_qnum = 0
            continue
        if "phần i" in low0 or "phần 1" in low0:
            cur_part = 1
            prev_qnum = 0
            continue

        qnum = 0
        m_q = re.match(r"^(\d+)(?:\.0)?$", first_cell)
        if m_q:
            qnum = int(m_q.group(1))

        # Classify row values robustly
        tf_like = sum(1 for v in non_empty if re.match(r"^[ĐDSFTđdsft\-]{2,4}$", v) and len(v) >= 2)
        mcq_like = sum(1 for v in non_empty if re.match(r"^[ABCDabcd]$", v))

        if tf_like >= max(1, len(non_empty) // 2):
            row_part = 2
            cur_part = 2
        elif mcq_like >= max(1, len(non_empty) // 2) and cur_part == 1:
            row_part = 1
        elif qnum == 1 and prev_qnum > 1:
            cur_part = min(3, cur_part + 1)
            row_part = cur_part
        elif cur_part >= 2 and tf_like == 0:
            cur_part = 3
            row_part = 3
        else:
            row_part = cur_part

        if qnum > 0:
            prev_qnum = qnum

        for code, val in zip(codes, vals):
            if row_part == 1:
                result[code]["part1"].append(val.upper()[:1])
            elif row_part == 2:
                norm_tf = "".join(
                    "Đ" if ch in ("Đ", "D", "T") else ("S" if ch in ("S", "F") else "-")
                    for ch in val.upper()
                )[:4].ljust(4, "-")
                result[code]["part2"].append(norm_tf)
            else:
                v_clean = val
                if re.match(r"^-?\d+\.0$", v_clean):
                    v_clean = v_clean[:-2]
                v_clean = v_clean.replace(".", ",")
                result[code]["part3"].append(v_clean)

    return {
        "codes": codes,
        "answerKeys": sanitize_omr_answer_keys(result),
        "counts": {
            "part1": max((len(v["part1"]) for v in result.values()), default=0),
            "part2": max((len(v["part2"]) for v in result.values()), default=0),
            "part3": max((len(v["part3"]) for v in result.values()), default=0),
        },
    }


def _vn_month_label(month_key: str) -> str:
    m = re.match(r"^(\d{4})-(\d{2})$", str(month_key or ""))
    if not m:
        return str(month_key or "")
    mm = int(m.group(2))
    mm_str = f"0{mm}" if mm in (1, 2) else str(mm)
    return f"Tháng {mm_str}/{m.group(1)}"


def _iter_months(start_month: str, end_month: str) -> list[str]:
    ms = re.match(r"^(\d{4})-(\d{2})$", str(start_month or ""))
    me = re.match(r"^(\d{4})-(\d{2})$", str(end_month or ""))
    if not ms or not me:
        return [end_month] if me else []
    sy, sm = int(ms.group(1)), int(ms.group(2))
    ey, em = int(me.group(1)), int(me.group(2))
    if (sy, sm) > (ey, em):
        return []
    out: list[str] = []
    y, m = sy, sm
    guard = 0
    while (y, m) <= (ey, em) and guard < 48:
        out.append(f"{y:04d}-{m:02d}")
        m += 1
        if m > 12:
            m = 1
            y += 1
        guard += 1
    return out


def _compute_raw_month_fee(student: dict, tuition: dict, month_key: str) -> dict:
    cls = str(student.get("className", "")).strip()
    stu_id = str(student.get("id", ""))

    # 1. Resolve standard rate from classRateHistory[cls] or defaultRates (latest fromMonth <= month_key)
    class_hist = tuition.get("classRateHistory", {}).get(cls) if cls else None
    rate_list = class_hist if isinstance(class_hist, list) and len(class_hist) > 0 else tuition.get("defaultRates", [])
    sorted_rates = sorted(
        [r for r in rate_list if isinstance(r, dict) and r.get("fromMonth")],
        key=lambda r: str(r.get("fromMonth", "")),
    )
    picked_rate = None
    for r in sorted_rates:
        if str(r.get("fromMonth", "")) <= month_key:
            picked_rate = r
    if picked_rate is None and sorted_rates:
        picked_rate = sorted_rates[0]

    base_amount = max(0, int(picked_rate.get("amount", 0))) if picked_rate else 0
    month_fee = base_amount
    source = "default"
    adj_note = ""

    # 2. Apply monthly class/global adjustment
    m_adjs = tuition.get("monthAdjustments", {}).get(month_key)
    if isinstance(m_adjs, dict):
        adj = (m_adjs.get(cls) if cls else None) or m_adjs.get("__all__")
        if isinstance(adj, dict):
            mode = str(adj.get("mode", "set"))
            val = int(adj.get("value", 0) or 0)
            if mode == "delta":
                month_fee = max(0, base_amount + val)
            else:
                month_fee = max(0, val)
            source = "adjusted"
            adj_note = str(adj.get("note", "")).strip()

    # 3. Apply per-student override (highest priority)
    ov_key = f"{stu_id}|{month_key}"
    ov = tuition.get("studentOverrides", {}).get(ov_key)
    if isinstance(ov, dict) and ov.get("amount") is not None:
        month_fee = max(0, int(ov.get("amount", 0)))
        source = "custom"
        adj_note = str(ov.get("note", "")).strip()

    return {
        "baseAmount": base_amount,
        "monthFee": month_fee,
        "source": source,
        "adjustmentNote": adj_note,
    }


def compute_student_month_tuition(student: dict, tuition: dict, month_key: str) -> dict:
    stu_id = str(student.get("id", ""))
    start_date = str(student.get("startDate") or student.get("createdAt") or "")[:10]
    start_month = start_date[:7] if re.match(r"^\d{4}-\d{2}", start_date) else ""

    not_enrolled = bool(start_month and month_key < start_month)
    if not_enrolled:
        return {
            "monthKey": month_key,
            "monthLabel": _vn_month_label(month_key),
            "notEnrolled": True,
            "startDate": start_date,
            "baseAmount": 0,
            "monthFee": 0,
            "carryFromPrev": 0,
            "carryFromMonth": "",
            "carryFromMonthLabel": "",
            "amount": 0,
            "source": "default",
            "adjustmentNote": "",
            "paid": False,
            "paidAt": "",
            "paidAmount": 0,
            "balanceDiff": 0,
            "method": "",
            "note": "",
        }

    # Walk consecutively from start_month up to month_key so overpayment/underpayment
    # automatically carries into the following month.
    chain_start = start_month if (start_month and start_month <= month_key) else month_key
    months_chain = _iter_months(chain_start, month_key) or [month_key]
    payments_map = tuition.get("payments", {}) if isinstance(tuition.get("payments"), dict) else {}

    prev_balance = 0  # > 0 means overpaid (credit next month); < 0 means underpaid (add to next month)
    prev_month_key = ""
    result = None

    for mk in months_chain:
        raw = _compute_raw_month_fee(student, tuition, mk)
        carry_from_prev = prev_balance
        carry_from_month = prev_month_key if carry_from_prev != 0 else ""
        raw_due = raw["monthFee"] - carry_from_prev
        amount = max(0, raw_due)

        ov_key = f"{stu_id}|{mk}"
        pay = payments_map.get(ov_key)
        paid = bool(isinstance(pay, dict) and pay.get("paid"))
        paid_at = str(pay.get("paidAt", "")).strip() if paid else ""
        paid_amount = int(pay.get("amount", amount)) if paid and pay.get("amount") is not None else (amount if paid else 0)
        method = str(pay.get("method", "transfer")) if paid else ""
        pay_note = str(pay.get("note", "")).strip() if paid else ""

        if paid:
            balance_diff = paid_amount - raw_due
            next_balance = balance_diff
        else:
            balance_diff = 0
            next_balance = -raw_due if raw_due < 0 else 0

        result = {
            "monthKey": mk,
            "monthLabel": _vn_month_label(mk),
            "notEnrolled": False,
            "startDate": start_date,
            "baseAmount": raw["baseAmount"],
            "monthFee": raw["monthFee"],
            "carryFromPrev": carry_from_prev,
            "carryFromMonth": carry_from_month,
            "carryFromMonthLabel": _vn_month_label(carry_from_month) if carry_from_month else "",
            "amount": amount,
            "source": raw["source"],
            "adjustmentNote": raw["adjustmentNote"],
            "paid": paid,
            "paidAt": paid_at,
            "paidAmount": paid_amount,
            "balanceDiff": balance_diff,
            "method": method,
            "note": pay_note,
        }
        prev_balance = next_balance
        prev_month_key = mk

    return result


def build_student_tuition_payload(student: dict, tuition: dict) -> dict:
    now_dt = now_vn()
    cur_month = f"{now_dt.year:04d}-{now_dt.month:02d}"
    start_date = str(student.get("startDate") or student.get("createdAt") or "")[:10]
    start_month = start_date[:7] if re.match(r"^\d{4}-\d{2}", start_date) else cur_month
    # Also include any month that has an explicit payment or override for this student
    stu_prefix = f"{student.get('id', '')}|"
    extra_months = []
    for k in list(tuition.get("payments", {}).keys()) + list(tuition.get("studentOverrides", {}).keys()):
        if isinstance(k, str) and k.startswith(stu_prefix):
            mk = k.split("|", 1)[1]
            if re.match(r"^\d{4}-\d{2}$", mk) and mk <= cur_month:
                extra_months.append(mk)
    earliest = min([start_month] + extra_months) if extra_months else start_month
    if earliest > cur_month:
        earliest = cur_month

    all_months = _iter_months(earliest, cur_month)
    current_entry = compute_student_month_tuition(student, tuition, cur_month)
    prev_entries = [
        compute_student_month_tuition(student, tuition, mk)
        for mk in reversed([m for m in all_months if m < cur_month])
    ]
    prev_entries = [e for e in prev_entries if not e["notEnrolled"] or e["paid"]]

    return {
        "currentMonth": current_entry,
        "previousMonths": prev_entries,
        "startDate": start_date,
    }


def public_user(u: dict) -> dict:
    return {k: v for k, v in u.items() if k != "passwordHash"}


def format_post_for_user(post: dict, viewer: dict | None, users_by_id: dict) -> dict:
    """Serialize a newsfeed post with like counts & viewer's liked state.
    Privacy rule: ONLY admin receives the list of who liked the post (likedBy);
    students strictly receive likeCount and likedByMe only."""
    raw_likes = post.get("likes") if isinstance(post.get("likes"), list) else []
    seen: set[str] = set()
    clean_likes: list[dict] = []
    for item in raw_likes:
        if isinstance(item, str):
            uid = item.strip()
            at = ""
        elif isinstance(item, dict):
            uid = str(item.get("userId", "")).strip()
            at = str(item.get("at", "")).strip()
        else:
            continue
        if not uid or uid in seen:
            continue
        seen.add(uid)
        clean_likes.append({"userId": uid, "at": at})

    viewer_id = str(viewer.get("id", "")) if isinstance(viewer, dict) else ""
    is_admin = isinstance(viewer, dict) and viewer.get("role") == "admin"

    out = {k: v for k, v in post.items() if k not in ("likes", "likedBy")}
    author_user = users_by_id.get(post.get("authorId", "")) or next(
        (u for u in users_by_id.values() if u.get("role") == "admin"),
        None,
    )
    out["authorAvatarUrl"] = str(author_user.get("avatarUrl", "")).strip() if author_user else ""
    if author_user and author_user.get("fullName"):
        out["authorName"] = author_user["fullName"]
    out["likeCount"] = len(clean_likes)
    out["likedByMe"] = bool(viewer_id and viewer_id in seen)

    if is_admin:
        liked_by = []
        for entry in reversed(clean_likes):
            u = users_by_id.get(entry["userId"])
            if u:
                liked_by.append({
                    "userId": u["id"],
                    "fullName": u.get("fullName") or u.get("username") or "Người dùng",
                    "username": u.get("username", ""),
                    "className": u.get("className", ""),
                    "role": u.get("role", "student"),
                    "avatarUrl": u.get("avatarUrl", ""),
                    "at": entry["at"],
                })
            else:
                liked_by.append({
                    "userId": entry["userId"],
                    "fullName": "Tài khoản đã xóa",
                    "username": "",
                    "className": "",
                    "role": "student",
                    "avatarUrl": "",
                    "at": entry["at"],
                })
        out["likedBy"] = liked_by
    return out


def normalize_external_url(raw: str | None) -> str:
    url = str(raw or "").strip()
    if not url:
        return ""
    if not re.match(r"^https?://", url, re.IGNORECASE):
        url = "https://" + url
    parsed = urlparse(url)
    if parsed.scheme.lower() not in ("http", "https") or not parsed.netloc:
        return ""
    return url


def resolve_student_ids_for_classes(db: dict, target_classes: list[str]) -> list[str]:
    norm = {str(c).strip().lower() for c in (target_classes or []) if str(c).strip()}
    if not norm:
        return []
    return [
        u["id"]
        for u in db.get("users", [])
        if u.get("role") == "student" and str(u.get("className", "")).strip().lower() in norm
    ]


def student_matches_assignment(user: dict, asg: dict) -> bool:
    if asg.get("assignAll"):
        return True
    if user.get("id") in (asg.get("studentIds") or []):
        return True
    target_classes = asg.get("targetClasses")
    if isinstance(target_classes, list) and target_classes:
        stu_cls = str(user.get("className", "")).strip().lower()
        if stu_cls and any(str(c).strip().lower() == stu_cls for c in target_classes):
            return True
    return False


def build_or_update_assignment(
    db: dict,
    body: dict,
    existing: dict | None = None,
    *,
    default_title: str = "",
    default_target_all: bool | None = None,
    default_target_classes: list[str] | None = None,
    linked_post_id: str | None = None,
) -> tuple[dict | None, str | None]:
    base = existing or {}
    submission_mode = (
        "external_link"
        if str(body.get("submissionMode", base.get("submissionMode", "online"))) == "external_link"
        else "online"
    )
    asg_type = "test" if str(body.get("assignmentType", base.get("assignmentType", "homework"))) == "test" else "homework"

    if default_target_all is not None:
        assign_all = bool(default_target_all)
        target_classes = [str(c).strip() for c in (default_target_classes or []) if str(c).strip()]
        student_ids = [] if assign_all else resolve_student_ids_for_classes(db, target_classes)
    else:
        assign_all = bool(body.get("assignAll", base.get("assignAll", False)))
        target_classes = [
            str(c).strip()
            for c in (body.get("targetClasses", base.get("targetClasses", [])) or [])
            if str(c).strip()
        ]
        student_ids = list(body.get("studentIds", base.get("studentIds", [])))
        if not assign_all and len(student_ids) == 0 and len(target_classes) == 0:
            return None, "Vui lòng chọn ít nhất 1 học sinh hoặc chọn 'Giao tất cả học sinh'."

    open_at = str(body.get("openAt", base.get("openAt", ""))).strip()
    due_at = str(body.get("dueAt", base.get("dueAt", ""))).strip()
    if open_at and due_at:
        try:
            if datetime.fromisoformat(due_at) <= datetime.fromisoformat(open_at):
                return None, "Thời gian nộp bài phải sau thời gian mở đề."
        except Exception:
            pass

    note = str(body.get("note", base.get("note", ""))).strip()
    raw_decor = str(body.get("decorTheme", base.get("decorTheme", "")) or "").strip().lower()
    valid_decor_themes = {
        "noel",
        "tet",
        "midautumn",
        "halloween",
        "valentine",
        "teachersday",
        "superhero",
        "japan",
        "china",
        "space",
        "ocean",
        "cyberpunk",
        "botanical",
        "magic",
        "coffee",
    }
    decor_theme = raw_decor if raw_decor in valid_decor_themes else ""
    post_link_id = linked_post_id if linked_post_id is not None else str(base.get("linkedPostId", "")).strip()
    raw_pdf = body.get("pdfAttachment", base.get("pdfAttachment")) if "pdfAttachment" in body else base.get("pdfAttachment")
    pdf_attachment = None
    if isinstance(raw_pdf, dict) and str(raw_pdf.get("url") or "").strip():
        pdf_attachment = {
            "fileId": str(raw_pdf.get("fileId") or "").strip(),
            "name": str(raw_pdf.get("name") or "de-bai.pdf").strip(),
            "size": max(0, int(raw_pdf.get("size") or 0)),
            "url": str(raw_pdf.get("url") or "").strip(),
        }

    if submission_mode == "external_link":
        ext_url = normalize_external_url(body.get("externalUrl", base.get("externalUrl", "")))
        if not ext_url:
            return None, "Vui lòng nhập đường link nộp bài hợp lệ (VD: link Google Form https://...)."
        ext_label = str(body.get("externalLabel", base.get("externalLabel", ""))).strip()
        title = str(body.get("title", "")).strip() or default_title or base.get("title") or "Bài tập nộp qua link"
        manual_checks = base.get("manualChecks") if isinstance(base.get("manualChecks"), dict) else {}

        asg = {
            **base,
            "id": base.get("id") or gen_id("asg"),
            "submissionMode": "external_link",
            "examId": "",
            "externalUrl": ext_url,
            "externalLabel": ext_label,
            "manualChecks": manual_checks,
            "assignmentType": asg_type,
            "title": title,
            "note": note,
            "openAt": open_at,
            "dueAt": due_at,
            "assignAll": assign_all,
            "targetClasses": target_classes,
            "studentIds": student_ids,
            "shuffle": False,
            "timedMode": False,
            "durationMinutes": None,
            "allowRetake": False,
            "pdfAttachment": pdf_attachment,
            "linkedPostId": post_link_id,
            "createdAt": base.get("createdAt") or now_iso(),
        }
        return asg, None

    # Online exam mode
    exam_id = str(body.get("examId", base.get("examId", ""))).strip()
    exam = next((e for e in db.get("exams", []) if e["id"] == exam_id), None)
    if not exam:
        return None, "Đề thi được chọn không tồn tại."
    if asg_type == "test" and not open_at:
        return None, "Bài kiểm tra bắt buộc phải có thời gian mở đề."
    if asg_type == "test" and not due_at:
        return None, "Bài kiểm tra bắt buộc phải có thời gian nộp bài."

    timed_mode = True if asg_type == "test" else bool(body.get("timedMode", base.get("timedMode", False)))
    dur_mins = max(1, int(body.get("durationMinutes") or base.get("durationMinutes") or exam.get("durationMinutes") or 45))
    title = str(body.get("title", "")).strip() or default_title or base.get("title") or exam["title"]

    asg = {
        **base,
        "id": base.get("id") or gen_id("asg"),
        "submissionMode": "online",
        "examId": exam_id,
        "externalUrl": "",
        "externalLabel": "",
        "assignmentType": asg_type,
        "title": title,
        "note": note,
        "openAt": open_at,
        "dueAt": due_at,
        "assignAll": assign_all,
        "targetClasses": target_classes,
        "studentIds": student_ids,
        "shuffle": bool(body.get("shuffle", base.get("shuffle", False))),
        "timedMode": timed_mode,
        "durationMinutes": dur_mins if timed_mode else None,
        "allowRetake": False,
        "decorTheme": decor_theme,
        "pdfAttachment": pdf_attachment,
        "linkedPostId": post_link_id,
        "createdAt": base.get("createdAt") or now_iso(),
    }
    return asg, None


def is_past_due(due_at_str: str | None) -> bool:
    due_dt = parse_vn_datetime(due_at_str)
    if due_dt is None:
        return False
    return now_vn() > due_dt


def is_before_open(open_at_str: str | None) -> bool:
    open_dt = parse_vn_datetime(open_at_str)
    if open_dt is None:
        return False
    return now_vn() < open_dt


def gen_id(prefix: str) -> str:
    return f"{prefix}-{int(time.time() * 1000):x}-{secrets.token_hex(2)}"


# =========================================================
# NOTIFICATION CENTER HELPERS & AUTO-SCHEDULER
# =========================================================
def ensure_notifications(db: dict) -> list[dict]:
    ntfs = db.get("notifications")
    if not isinstance(ntfs, list):
        ntfs = []
        db["notifications"] = ntfs
    return ntfs


DEFAULT_NOTIFICATION_SETTINGS = {
    "postTemplate": {
        "title": "Bài viết mới: {title}",
        "body": "{excerpt}",
    },
    "assignmentTemplate": {
        "title": "Nhắc hạn nộp: {title}",
        "body": "Hạn nộp vào {dueAt}. Các em nhớ hoàn thành và nộp bài đúng hạn nhé!",
    },
    "tuitionReminder": {
        "enabled": True,
        "dayOfMonth": 15,
        "time": "08:00",
        "onlyUnpaid": True,
        "title": "Nhắc đóng học phí tháng {month}",
        "body": "Đã đến kỳ đóng học phí tháng {month}/{year}. Các em (hoặc phụ huynh) nhớ hoàn thành học phí đúng hạn nhé!",
        "lastSentMonth": "",
    },
}


def ensure_notification_settings(db: dict) -> dict:
    settings = db.get("settings")
    if not isinstance(settings, dict):
        settings = {}
        db["settings"] = settings
    ns = settings.get("notificationSettings")
    if not isinstance(ns, dict):
        ns = {}
        settings["notificationSettings"] = ns

    pt = ns.get("postTemplate") if isinstance(ns.get("postTemplate"), dict) else {}
    at = ns.get("assignmentTemplate") if isinstance(ns.get("assignmentTemplate"), dict) else {}
    tr = ns.get("tuitionReminder") if isinstance(ns.get("tuitionReminder"), dict) else {}

    def_pt = DEFAULT_NOTIFICATION_SETTINGS["postTemplate"]
    def_at = DEFAULT_NOTIFICATION_SETTINGS["assignmentTemplate"]
    def_tr = DEFAULT_NOTIFICATION_SETTINGS["tuitionReminder"]

    try:
        dom = int(tr.get("dayOfMonth", def_tr["dayOfMonth"]))
    except Exception:
        dom = def_tr["dayOfMonth"]
    dom = max(1, min(28, dom))

    t_str = str(tr.get("time") or def_tr["time"]).strip()
    if not re.match(r"^\d{2}:\d{2}$", t_str):
        t_str = def_tr["time"]

    normalized = {
        "postTemplate": {
            "title": str(pt.get("title") or def_pt["title"]).strip() or def_pt["title"],
            "body": str(pt.get("body") if "body" in pt else def_pt["body"]).strip(),
        },
        "assignmentTemplate": {
            "title": str(at.get("title") or def_at["title"]).strip() or def_at["title"],
            "body": str(at.get("body") if "body" in at else def_at["body"]).strip(),
        },
        "tuitionReminder": {
            "enabled": bool(tr.get("enabled", def_tr["enabled"])),
            "dayOfMonth": dom,
            "time": t_str,
            "onlyUnpaid": bool(tr.get("onlyUnpaid", def_tr["onlyUnpaid"])),
            "title": str(tr.get("title") or def_tr["title"]).strip() or def_tr["title"],
            "body": str(tr.get("body") if "body" in tr else def_tr["body"]).strip(),
            "lastSentMonth": str(tr.get("lastSentMonth") or "").strip(),
        },
    }
    settings["notificationSettings"] = normalized
    return normalized


def render_notification_template(tpl: str, ctx: dict[str, str]) -> str:
    out = str(tpl or "")
    for k, v in ctx.items():
        out = out.replace("{" + k + "}", str(v or ""))
    return out.strip()


def _student_matches_classes(student: dict, target_all: bool, target_classes: list[str]) -> bool:
    if target_all or not target_classes:
        return True
    stu_cls = str(student.get("className", "")).strip().lower()
    if not stu_cls:
        return False
    return any(str(c).strip().lower() == stu_cls for c in target_classes)


def _student_submitted_assignment(student_id: str, asg: dict, db: dict) -> bool:
    if not asg:
        return False
    if asg.get("submissionMode") == "external_link":
        checks = asg.get("manualChecks") or {}
        entry = checks.get(student_id)
        return bool(isinstance(entry, dict) and entry.get("checked"))
    return any(
        s.get("studentId") == student_id and s.get("assignmentId") == asg.get("id")
        for s in db.get("submissions", [])
    )


def _student_assigned_to_assignment(student: dict, asg: dict) -> bool:
    if not asg:
        return True
    if asg.get("assignAll"):
        return True
    t_classes = asg.get("targetClasses") or []
    if t_classes:
        stu_cls = str(student.get("className", "")).strip().lower()
        if any(str(c).strip().lower() == stu_cls for c in t_classes):
            return True
    return student.get("id") in (asg.get("studentIds") or [])


def is_student_targeted_by_notification(ntf: dict, student: dict, db: dict) -> bool:
    if not isinstance(ntf, dict) or not isinstance(student, dict):
        return False
    if ntf.get("audience") == "admin":
        return False
    if student.get("role") != "student":
        return False
    linked_asg_id = str(ntf.get("linkedAssignmentId") or "").strip()
    asg = None
    if linked_asg_id:
        asg = next((a for a in db.get("assignments", []) if a.get("id") == linked_asg_id), None)
        if asg and not _student_assigned_to_assignment(student, asg):
            return False
    if not _student_matches_classes(student, bool(ntf.get("targetAll", True)), ntf.get("targetClasses") or []):
        return False
    if bool(ntf.get("onlyUnsubmitted")) and asg:
        if _student_submitted_assignment(student["id"], asg, db):
            return False
    if ntf.get("type") == "tuition" and bool(ntf.get("onlyUnpaid")):
        mk = str(ntf.get("tuitionMonth") or now_vn().strftime("%Y-%m")).strip()
        try:
            info = compute_student_month_tuition(student, ensure_tuition(db), mk)
            if info.get("notEnrolled") or info.get("paid") or int(info.get("amount", 0)) <= 0:
                return False
        except Exception:
            pass
    return True


def get_push_stats(db: dict) -> dict:
    subs = ensure_push_subscriptions(db)
    student_id_set = {u["id"] for u in db.get("users", []) if u.get("role") == "student"}
    stu_subs = [s for s in subs if isinstance(s, dict) and s.get("studentId") in student_id_set]
    stu_ids = {s.get("studentId") for s in stu_subs}
    return {
        "enabled": bool(WEBPUSH_AVAILABLE),
        "deviceCount": len(stu_subs),
        "studentCount": len(stu_ids),
    }


def trigger_webpush_for_notification(ntf: dict, db: dict, sync: bool = False) -> dict:
    """Send real background Web Push to all subscribed devices of targeted students."""
    empty = {"queued": 0, "delivered": 0, "failed": 0, "pruned": 0, "errors": []}
    if not WEBPUSH_AVAILABLE or not isinstance(ntf, dict) or ntf.get("status") != "sent":
        return empty
    subs = ensure_push_subscriptions(db)
    if not subs:
        return empty
    students_by_id = {u["id"]: u for u in db.get("users", []) if u.get("role") == "student"}
    target_subs = []
    unread_by_student: dict[str, int] = {}
    ntfs = ensure_notifications(db)
    for sub in subs:
        if not isinstance(sub, dict):
            continue
        sid = sub.get("studentId")
        stu = students_by_id.get(sid)
        if not stu:
            continue
        if not is_student_targeted_by_notification(ntf, stu, db):
            continue
        target_subs.append(sub)
        if sid not in unread_by_student:
            cnt = 0
            for item in ntfs:
                if (
                    isinstance(item, dict)
                    and item.get("status") == "sent"
                    and sid not in (item.get("readBy") or [])
                    and is_student_targeted_by_notification(item, stu, db)
                ):
                    cnt += 1
            unread_by_student[sid] = max(1, cnt)
    if not target_subs:
        return empty

    vapid_cfg = ensure_vapid_config(db, save_settings_cb=lambda: save_db(db, keys=["settings"]))

    def _prune(stale_eps: list[str]):
        if sync:
            removed = False
            for ep in stale_eps:
                if remove_push_subscription(db, ep):
                    removed = True
            if removed:
                save_db(db, keys=["push_subscriptions"])
            return
        with LOCK:
            cur_db = load_db()
            removed = False
            for ep in stale_eps:
                if remove_push_subscription(cur_db, ep):
                    removed = True
            if removed:
                save_db(cur_db, keys=["push_subscriptions"])

    return dispatch_webpush(
        notification=ntf,
        target_subs=target_subs,
        unread_by_student=unread_by_student,
        vapid_cfg=vapid_cfg,
        on_prune_endpoints=_prune,
        sync=sync,
    )


def trigger_webpush_for_admin_notification(ntf: dict, db: dict, sync: bool = False) -> dict:
    """Send real background Web Push exclusively to subscribed devices of Admin (teacher) accounts."""
    empty = {"queued": 0, "delivered": 0, "failed": 0, "pruned": 0, "errors": []}
    if not WEBPUSH_AVAILABLE or not isinstance(ntf, dict) or ntf.get("status") != "sent":
        return empty
    subs = ensure_push_subscriptions(db)
    if not subs:
        return empty
    admin_ids = {u["id"] for u in db.get("users", []) if u.get("role") == "admin"}
    if not admin_ids:
        return empty
    ntfs = ensure_notifications(db)
    target_subs = []
    unread_by_admin: dict[str, int] = {}
    for sub in subs:
        if not isinstance(sub, dict):
            continue
        uid = sub.get("studentId")
        if uid not in admin_ids:
            continue
        target_subs.append(sub)
        if uid not in unread_by_admin:
            cnt = sum(
                1
                for item in ntfs
                if isinstance(item, dict)
                and item.get("audience") == "admin"
                and item.get("status") == "sent"
                and uid not in (item.get("readBy") or [])
            )
            unread_by_admin[uid] = max(1, cnt)
    if not target_subs:
        return empty

    vapid_cfg = ensure_vapid_config(db, save_settings_cb=lambda: save_db(db, keys=["settings"]))

    def _prune(stale_eps: list[str]):
        if sync:
            removed = False
            for ep in stale_eps:
                if remove_push_subscription(db, ep):
                    removed = True
            if removed:
                save_db(db, keys=["push_subscriptions"])
            return
        with LOCK:
            cur_db = load_db()
            removed = False
            for ep in stale_eps:
                if remove_push_subscription(cur_db, ep):
                    removed = True
            if removed:
                save_db(cur_db, keys=["push_subscriptions"])

    return dispatch_webpush(
        notification=ntf,
        target_subs=target_subs,
        unread_by_student=unread_by_admin,
        vapid_cfg=vapid_cfg,
        on_prune_endpoints=_prune,
        sync=sync,
    )


def process_due_notifications(db: dict) -> int:
    """Promote due scheduled notifications and auto-dispatch monthly tuition reminder on configured day."""
    ntfs = ensure_notifications(db)
    now = now_vn()
    promoted: list[dict] = []
    settings_changed = False

    for n in ntfs:
        if not isinstance(n, dict) or n.get("status") != "scheduled":
            continue
        sched_dt = parse_vn_datetime(n.get("scheduledAt"))
        if sched_dt is not None and sched_dt <= now:
            n["status"] = "sent"
            n["sentAt"] = now_iso()
            n["updatedAt"] = now_iso()
            n["pushCount"] = int(n.get("pushCount") or 0) + 1
            promoted.append(n)

    # Monthly recurring tuition reminder (default: day 15 at 08:00 VN time)
    ns = ensure_notification_settings(db)
    tr = ns["tuitionReminder"]
    if tr.get("enabled"):
        cur_month = now.strftime("%Y-%m")
        if tr.get("lastSentMonth") != cur_month:
            dom = max(1, min(28, int(tr.get("dayOfMonth", 15))))
            t_parts = str(tr.get("time") or "08:00").split(":")
            try:
                th, tm = int(t_parts[0]), int(t_parts[1])
            except Exception:
                th, tm = 8, 0
            is_due_monthly = (now.day > dom) or (now.day == dom and (now.hour, now.minute) >= (th, tm))
            if is_due_monthly:
                ctx = {"month": str(now.month), "year": str(now.year)}
                ntf_title = render_notification_template(tr["title"], ctx) or f"Nhắc đóng học phí tháng {now.month}"
                ntf_body = render_notification_template(tr["body"], ctx)
                now_s = now_iso()
                tuition_ntf = {
                    "id": gen_id("ntf"),
                    "type": "tuition",
                    "title": ntf_title,
                    "body": ntf_body,
                    "targetAll": True,
                    "targetClasses": [],
                    "onlyUnsubmitted": False,
                    "onlyUnpaid": bool(tr.get("onlyUnpaid", True)),
                    "tuitionMonth": cur_month,
                    "linkedPostId": "",
                    "linkedAssignmentId": "",
                    "status": "sent",
                    "scheduledAt": "",
                    "sentAt": now_s,
                    "pushCount": 1,
                    "readBy": [],
                    "createdAt": now_s,
                    "updatedAt": now_s,
                }
                ntfs.insert(0, tuition_ntf)
                tr["lastSentMonth"] = cur_month
                promoted.append(tuition_ntf)
                settings_changed = True

    if promoted:
        save_db(db, keys=["notifications", "settings"] if settings_changed else ["notifications"])
        for n in promoted:
            trigger_webpush_for_notification(n, db)
    return len(promoted)


def build_notification_record(
    body: dict,
    *,
    existing: dict | None = None,
    default_type: str = "manual",
    default_title: str = "",
    default_body: str = "",
    default_target_all: bool = True,
    default_target_classes: list[str] | None = None,
    linked_post_id: str = "",
    linked_asg_id: str = "",
    asg_due_at: str = "",
) -> tuple[dict | None, str | None]:
    ntype = str(body.get("type") or (existing.get("type") if existing else default_type) or "manual").strip()
    if ntype not in ("post", "deadline", "manual", "tuition"):
        ntype = "manual"

    title = str(body.get("title") if "title" in body else (existing.get("title") if existing else default_title)).strip()
    msg_body = str(body.get("body") if "body" in body else (existing.get("body") if existing else default_body)).strip()
    if not title:
        return None, "Vui lòng nhập tiêu đề thông báo."

    target_all = bool(body.get("targetAll", existing.get("targetAll", default_target_all) if existing else default_target_all))
    raw_classes = body.get("targetClasses") if "targetClasses" in body else (existing.get("targetClasses") if existing else (default_target_classes or []))
    target_classes = [str(c).strip() for c in (raw_classes or []) if str(c).strip()]
    if not target_classes:
        target_all = True

    l_post_id = str(body.get("linkedPostId") if "linkedPostId" in body else (existing.get("linkedPostId") if existing else linked_post_id) or "").strip()
    l_asg_id = str(body.get("linkedAssignmentId") if "linkedAssignmentId" in body else (existing.get("linkedAssignmentId") if existing else linked_asg_id) or "").strip()
    only_unsub = bool(body.get("onlyUnsubmitted", existing.get("onlyUnsubmitted", ntype == "deadline") if existing else (ntype == "deadline")))
    only_unpaid = bool(body.get("onlyUnpaid", existing.get("onlyUnpaid", ntype == "tuition") if existing else (ntype == "tuition")))
    tuition_month = str(
        body.get("tuitionMonth")
        if "tuitionMonth" in body
        else (existing.get("tuitionMonth") if existing else (now_vn().strftime("%Y-%m") if ntype == "tuition" else ""))
        or ""
    ).strip()

    send_mode = str(body.get("sendMode") or "").strip().lower()
    scheduled_at = str(body.get("scheduledAt") if "scheduledAt" in body else (existing.get("scheduledAt") if existing else "") or "").strip()
    remind_before = body.get("remindBeforeHours")

    # Support automatic offset before assignment dueAt (e.g. 24h / 12h / 3h / 1h before due)
    if send_mode == "schedule" and not scheduled_at and remind_before is not None and asg_due_at:
        due_dt = parse_vn_datetime(asg_due_at)
        try:
            hrs = float(remind_before)
        except Exception:
            hrs = 0.0
        if due_dt is not None and hrs > 0:
            sched_dt = due_dt - timedelta(hours=hrs)
            scheduled_at = sched_dt.replace(microsecond=0).isoformat()

    now_s = now_iso()
    if existing:
        status = existing.get("status", "draft")
        sent_at = existing.get("sentAt", "")
        push_count = int(existing.get("pushCount") or 0)
        read_by = list(existing.get("readBy") or [])
        created_at = existing.get("createdAt") or now_s
        ntf_id = existing["id"]
    else:
        status = "draft"
        sent_at = ""
        push_count = 0
        read_by = []
        created_at = now_s
        ntf_id = gen_id("ntf")

    if send_mode == "now":
        status = "sent"
        sent_at = now_s
        scheduled_at = ""
        push_count += 1
    elif send_mode == "schedule":
        sched_dt = parse_vn_datetime(scheduled_at)
        if sched_dt is None:
            return None, "Vui lòng chọn thời điểm hẹn giờ hợp lệ."
        if sched_dt <= now_vn():
            status = "sent"
            sent_at = now_s
            push_count += 1
        else:
            status = "scheduled"
    elif send_mode == "draft":
        status = "draft"
        scheduled_at = ""

    record = {
        "id": ntf_id,
        "type": ntype,
        "title": title,
        "body": msg_body,
        "targetAll": target_all,
        "targetClasses": [] if target_all else target_classes,
        "onlyUnsubmitted": only_unsub,
        "onlyUnpaid": only_unpaid if ntype == "tuition" else False,
        "tuitionMonth": tuition_month if ntype == "tuition" else "",
        "linkedPostId": l_post_id,
        "linkedAssignmentId": l_asg_id,
        "status": status,
        "scheduledAt": scheduled_at,
        "sentAt": sent_at,
        "pushCount": push_count,
        "readBy": read_by,
        "createdAt": created_at,
        "updatedAt": now_s,
    }
    return record, None


def format_notification_for_admin(ntf: dict, db: dict) -> dict:
    students = [u for u in db.get("users", []) if u.get("role") == "student"]
    targeted_ids = {s["id"] for s in students if is_student_targeted_by_notification(ntf, s, db)}
    read_set = set(ntf.get("readBy") or [])
    read_count = len(targeted_ids.intersection(read_set))
    post = next((p for p in db.get("posts", []) if p.get("id") == ntf.get("linkedPostId")), None) if ntf.get("linkedPostId") else None
    asg = next((a for a in db.get("assignments", []) if a.get("id") == ntf.get("linkedAssignmentId")), None) if ntf.get("linkedAssignmentId") else None
    return {
        **ntf,
        "targetCount": len(targeted_ids),
        "readCount": read_count,
        "linkedPostTitle": post.get("title", "") if post else "",
        "linkedAssignmentTitle": asg.get("title", "") if asg else "",
        "linkedAssignmentDueAt": asg.get("dueAt", "") if asg else "",
    }


def format_notifications_for_student(user: dict, db: dict) -> dict:
    ntfs = ensure_notifications(db)
    uid = user["id"]
    asgs_by_id = {a["id"]: a for a in db.get("assignments", [])}
    posts_by_id = {p["id"]: p for p in db.get("posts", [])}
    items = []
    unread = 0
    for n in ntfs:
        if not isinstance(n, dict) or n.get("status") != "sent":
            continue
        if not is_student_targeted_by_notification(n, user, db):
            continue
        is_read = uid in (n.get("readBy") or [])
        if not is_read:
            unread += 1
        asg = asgs_by_id.get(n.get("linkedAssignmentId") or "")
        post = posts_by_id.get(n.get("linkedPostId") or "")
        items.append({
            "id": n["id"],
            "type": n.get("type", "manual"),
            "title": n.get("title", ""),
            "body": n.get("body", ""),
            "linkedPostId": n.get("linkedPostId", ""),
            "linkedAssignmentId": n.get("linkedAssignmentId", ""),
            "linkedPostTitle": post.get("title", "") if post else "",
            "linkedAssignmentTitle": asg.get("title", "") if asg else "",
            "linkedAssignmentDueAt": asg.get("dueAt", "") if asg else "",
            "sentAt": n.get("sentAt") or n.get("createdAt") or "",
            "pushCount": int(n.get("pushCount") or 1),
            "isRead": is_read,
        })
    items.sort(key=lambda x: x.get("sentAt", ""), reverse=True)
    return {
        "notifications": items[:60],
        "unreadCount": unread,
        "serverNow": now_iso(),
    }


def _extract_part4_images(container: dict | None, max_images: int = 2) -> list[str]:
    if not isinstance(container, dict):
        return []
    out: list[str] = []
    raw_list = container.get("part4Images")
    if isinstance(raw_list, list):
        for item in raw_list:
            if isinstance(item, str):
                s = item.strip()
                if s and len(s) <= 2_800_000:
                    out.append(s)
                    if len(out) >= max_images:
                        break
    if not out:
        single = container.get("part4Image")
        if isinstance(single, str):
            s = single.strip()
            if s and len(s) <= 2_800_000:
                out.append(s)
    return out


def _format_score_vn_text(val) -> str:
    try:
        num = round(float(val), 2)
    except (TypeError, ValueError):
        return "0"
    s = f"{num:.2f}".rstrip("0").rstrip(".")
    return s.replace(".", ",")


def sync_submissions_scoring_with_exam(db: dict, exam: dict) -> int:
    """Re-sync existing submissions' scoring weights (Part I / III / IV maxPoints) when an exam is updated."""
    if not isinstance(exam, dict) or not exam.get("id"):
        return 0
    exam_id = str(exam["id"])
    scoring = exam.get("scoring") if isinstance(exam.get("scoring"), dict) else {}
    try:
        p1_per_q = round(float(scoring.get("part1PerQuestion") or 0.25), 4)
    except (TypeError, ValueError):
        p1_per_q = 0.25
    try:
        p3_per_q = round(float(scoring.get("part3PerQuestion") or 0.5), 4)
    except (TypeError, ValueError):
        p3_per_q = 0.5
    try:
        def_p4_pts = round(float(scoring.get("part4PerQuestion") or 1.0), 4)
    except (TypeError, ValueError):
        def_p4_pts = 1.0

    exam_p4 = [q for q in (exam.get("part4") or []) if isinstance(q, dict)]
    p4_max_by_id: dict[str, float] = {}
    p4_max_by_idx: list[float] = []
    for q in exam_p4:
        try:
            mp = round(float(q.get("maxPoints") or def_p4_pts or 1.0), 2)
        except (TypeError, ValueError):
            mp = round(def_p4_pts, 2)
        if mp <= 0:
            mp = 1.0
        p4_max_by_idx.append(mp)
        qid = str(q.get("id") or "")
        if qid:
            p4_max_by_id[qid] = mp

    updated_count = 0
    for sub in db.get("submissions", []):
        if not isinstance(sub, dict) or str(sub.get("examId") or "") != exam_id:
            continue
        res = sub.get("result")
        if not isinstance(res, dict):
            continue
        sub_changed = False

        # Sync Part I per-question score if changed
        p1 = res.get("part1")
        if isinstance(p1, dict) and isinstance(p1.get("details"), list) and p1["details"]:
            new_p1_score = 0.0
            new_p1_max = round(len(p1["details"]) * p1_per_q, 2)
            for d in p1["details"]:
                if not isinstance(d, dict):
                    continue
                d_max = round(p1_per_q, 2)
                d_earned = d_max if d.get("isCorrect") else 0.0
                if round(float(d.get("max") or 0), 2) != d_max or round(float(d.get("earned") or 0), 2) != d_earned:
                    d["max"] = d_max
                    d["earned"] = d_earned
                    sub_changed = True
                new_p1_score += d_earned
            new_p1_score = round(new_p1_score, 2)
            if round(float(p1.get("max") or 0), 2) != new_p1_max or round(float(p1.get("score") or 0), 2) != new_p1_score:
                p1["max"] = new_p1_max
                p1["score"] = new_p1_score
                sub_changed = True

        # Sync Part III per-question score if changed
        p3 = res.get("part3")
        if isinstance(p3, dict) and isinstance(p3.get("details"), list) and p3["details"]:
            new_p3_score = 0.0
            new_p3_max = round(len(p3["details"]) * p3_per_q, 2)
            for d in p3["details"]:
                if not isinstance(d, dict):
                    continue
                d_max = round(p3_per_q, 2)
                d_earned = d_max if d.get("isCorrect") else 0.0
                if round(float(d.get("max") or 0), 2) != d_max or round(float(d.get("earned") or 0), 2) != d_earned:
                    d["max"] = d_max
                    d["earned"] = d_earned
                    sub_changed = True
                new_p3_score += d_earned
            new_p3_score = round(new_p3_score, 2)
            if round(float(p3.get("max") or 0), 2) != new_p3_max or round(float(p3.get("score") or 0), 2) != new_p3_score:
                p3["max"] = new_p3_max
                p3["score"] = new_p3_score
                sub_changed = True

        # Sync Part IV maxPoints & scale earned points by graded percent
        p4 = res.get("part4")
        if isinstance(p4, dict) and exam_p4:
            details = p4.get("details") if isinstance(p4.get("details"), list) else []
            if details:
                new_p4_score = 0.0
                new_p4_max = 0.0
                for i, d in enumerate(details):
                    if not isinstance(d, dict):
                        continue
                    did = str(d.get("id") or "")
                    target_max = p4_max_by_id.get(did)
                    if target_max is None and i < len(p4_max_by_idx):
                        target_max = p4_max_by_idx[i]
                    if target_max is None:
                        target_max = round(float(d.get("max") or def_p4_pts or 1.0), 2)
                    old_max = round(float(d.get("max") or 0), 2)
                    old_earned = round(float(d.get("earned") or 0), 2)
                    pct_val = d.get("percent")
                    if pct_val is not None:
                        try:
                            pct_num = max(0.0, min(100.0, float(pct_val)))
                        except (TypeError, ValueError):
                            pct_num = (old_earned / old_max * 100.0) if old_max > 0 else 0.0
                    else:
                        pct_num = (old_earned / old_max * 100.0) if old_max > 0 else 0.0
                    new_earned = round(target_max * (pct_num / 100.0), 2) if old_max != target_max else old_earned
                    if old_max != target_max or old_earned != new_earned:
                        d["max"] = target_max
                        d["earned"] = new_earned
                        sub_changed = True
                    new_p4_max += target_max
                    new_p4_score += new_earned
                new_p4_max = round(new_p4_max, 2)
                new_p4_score = round(new_p4_score, 2)
                if round(float(p4.get("max") or 0), 2) != new_p4_max or round(float(p4.get("score") or 0), 2) != new_p4_score:
                    p4["max"] = new_p4_max
                    p4["score"] = new_p4_score
                    sub_changed = True
            else:
                new_p4_max = round(sum(p4_max_by_idx), 2)
                if round(float(p4.get("max") or 0), 2) != new_p4_max:
                    p4["max"] = new_p4_max
                    sub_changed = True

        # Keep examSnapshot scoring & Part IV maxPoints aligned with live exam
        snap = sub.get("examSnapshot")
        if isinstance(snap, dict):
            if isinstance(snap.get("scoring"), dict):
                if snap["scoring"].get("part1PerQuestion") != p1_per_q or snap["scoring"].get("part3PerQuestion") != p3_per_q:
                    snap["scoring"]["part1PerQuestion"] = p1_per_q
                    snap["scoring"]["part3PerQuestion"] = p3_per_q
                    sub_changed = True
            snap_p4 = snap.get("part4")
            if isinstance(snap_p4, list) and exam_p4:
                for i, sq in enumerate(snap_p4):
                    if not isinstance(sq, dict):
                        continue
                    sqid = str(sq.get("id") or "")
                    target_max = p4_max_by_id.get(sqid)
                    if target_max is None and i < len(p4_max_by_idx):
                        target_max = p4_max_by_idx[i]
                    if target_max is not None and round(float(sq.get("maxPoints") or 1.0), 2) != target_max:
                        sq["maxPoints"] = target_max
                        sub_changed = True

        if sub_changed:
            p1_s = float((res.get("part1") or {}).get("score") or 0)
            p2_s = float((res.get("part2") or {}).get("score") or 0)
            p3_s = float((res.get("part3") or {}).get("score") or 0)
            p4_s = float((res.get("part4") or {}).get("score") or 0)
            p1_m = float((res.get("part1") or {}).get("max") or 0)
            p2_m = float((res.get("part2") or {}).get("max") or 0)
            p3_m = float((res.get("part3") or {}).get("max") or 0)
            p4_m = float((res.get("part4") or {}).get("max") or 0)
            new_tot = round(p1_s + p2_s + p3_s + p4_s, 2)
            new_max = round(p1_m + p2_m + p3_m + p4_m, 2)
            res["totalScore"] = new_tot
            res["maxScore"] = new_max
            res["percent"] = round((new_tot / new_max) * 100) if new_max > 0 else 0
            updated_count += 1

    return updated_count


_LAST_SCORING_SYNC_SIG: str = ""


def _compute_scoring_sync_sig(db: dict) -> str:
    parts = [str(len(db.get("submissions", [])))]
    for ex in db.get("exams", []):
        if isinstance(ex, dict) and ex.get("id"):
            parts.append(f"{ex.get('id')}:{ex.get('updatedAt', '')}:{len(ex.get('part4') or [])}")
    return "|".join(parts)


def sync_all_submissions_scoring_if_needed(db: dict) -> int:
    global _LAST_SCORING_SYNC_SIG
    sig = _compute_scoring_sync_sig(db)
    if sig == _LAST_SCORING_SYNC_SIG:
        return 0
    total_synced = 0
    for ex in db.get("exams", []):
        if isinstance(ex, dict) and ex.get("id"):
            total_synced += sync_submissions_scoring_with_exam(db, ex)
    if total_synced > 0:
        save_db(db, keys=["submissions"])
    _LAST_SCORING_SYNC_SIG = _compute_scoring_sync_sig(db)
    return total_synced


_MISSING_IMG_DIV_RE = re.compile(
    r'<div\b[^>]*class="[^"]*\bis-missing-img\b[^"]*"[^>]*data-missing-img="([^"]+)"',
    re.IGNORECASE,
)
_RAW_INCLUDEGRAPHICS_RE = re.compile(r"\\includegraphics\*?\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}", re.IGNORECASE)


def _scan_exam_missing_image_names(exam: dict) -> list[str]:
    names: list[str] = []
    seen: set[str] = set()

    def scan_text(val) -> None:
        if not isinstance(val, str) or ("is-missing-img" not in val and "\\includegraphics" not in val):
            return
        for rx in (_MISSING_IMG_DIV_RE, _RAW_INCLUDEGRAPHICS_RE):
            for m in rx.finditer(val):
                nm = str(m.group(1) or "").strip()
                if nm and nm not in seen:
                    seen.add(nm)
                    names.append(nm)

    for pk in ("part1", "part2", "part3", "part4"):
        for q in exam.get(pk) or []:
            if not isinstance(q, dict):
                continue
            scan_text(q.get("stem"))
            scan_text(q.get("explanation"))
            for opt in q.get("options") or []:
                if isinstance(opt, dict):
                    scan_text(opt.get("text"))
            for st in q.get("statements") or []:
                if isinstance(st, dict):
                    scan_text(st.get("text"))
    return names


def exam_summary(exam: dict) -> dict:
    """Lightweight exam metadata for list/dashboard views (strips heavy questions & TikZ images)."""
    p1 = len(exam.get("part1") or [])
    p2 = len(exam.get("part2") or [])
    p3 = len(exam.get("part3") or [])
    p4 = len(exam.get("part4") or [])
    return {
        "id": exam.get("id", ""),
        "code": exam.get("code", ""),
        "title": exam.get("title", ""),
        "subject": exam.get("subject", ""),
        "grade": exam.get("grade", ""),
        "description": exam.get("description", ""),
        "durationMinutes": exam.get("durationMinutes", 45),
        "scoring": exam.get("scoring"),
        "presentationOnly": bool(exam.get("presentationOnly", False)),
        "startQuestionNumber": exam.get("startQuestionNumber", 1),
        "updatedAt": exam.get("updatedAt", ""),
        "createdAt": exam.get("createdAt", ""),
        "partCounts": {"part1": p1, "part2": p2, "part3": p3, "part4": p4},
        "totalQuestions": p1 + p2 + p3 + p4,
        "hasEssay": p4 > 0,
        "missingImageNames": _scan_exam_missing_image_names(exam),
        "isSummary": True,
    }


def submission_summary(sub: dict) -> dict:
    """Lightweight submission metadata (strips base64 Part IV essay photos & full examSnapshot)."""
    ans = sub.get("answers") if isinstance(sub.get("answers"), dict) else {}
    raw_imgs = ans.get("part4Images") if isinstance(ans.get("part4Images"), list) else []
    img_count = len([u for u in raw_imgs if isinstance(u, str) and u.strip()])
    if img_count == 0 and isinstance(ans.get("part4Image"), str) and ans.get("part4Image").strip():
        img_count = 1
    return {
        "id": sub.get("id", ""),
        "assignmentId": sub.get("assignmentId", ""),
        "assignmentTitle": sub.get("assignmentTitle", ""),
        "examId": sub.get("examId", ""),
        "studentId": sub.get("studentId", ""),
        "studentName": sub.get("studentName", ""),
        "studentClass": sub.get("studentClass", ""),
        "result": sub.get("result") or {},
        "elapsedSeconds": sub.get("elapsedSeconds", 0),
        "submittedAt": sub.get("submittedAt", ""),
        "decorTheme": sub.get("decorTheme", ""),
        "part4ImageCount": img_count,
        "isSummary": True,
    }


def draft_summary(draft: dict | None) -> dict | None:
    if not isinstance(draft, dict):
        return None
    return {
        "answeredCount": int(draft.get("answeredCount") or 0),
        "totalCount": int(draft.get("totalCount") or 0),
        "elapsedSeconds": int(draft.get("elapsedSeconds") or 0),
        "updatedAt": draft.get("updatedAt", ""),
        "isSummary": True,
    }


_STATIC_GZIP_CACHE: dict[tuple[str, int, int], bytes] = {}
_STATIC_GZIP_LOCK = threading.Lock()
_COMPRESSIBLE_EXTS = {".css", ".js", ".mjs", ".html", ".htm", ".svg", ".json", ".txt", ".xml"}
_VERSIONABLE_EXTS = {".css", ".js", ".mjs", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".ico", ".woff2", ".woff"}


def format_notifications_for_admin_inbox(user: dict, db: dict) -> dict:
    ntfs = ensure_notifications(db)
    uid = user["id"]
    asgs_by_id = {a["id"]: a for a in db.get("assignments", [])}
    items = []
    unread = 0
    for n in ntfs:
        if not isinstance(n, dict) or n.get("audience") != "admin" or n.get("status") != "sent":
            continue
        is_read = uid in (n.get("readBy") or [])
        if not is_read:
            unread += 1
        asg = asgs_by_id.get(n.get("linkedAssignmentId") or "")
        items.append({
            "id": n["id"],
            "type": n.get("type", "submission"),
            "audience": "admin",
            "title": n.get("title", ""),
            "body": n.get("body", ""),
            "linkedAssignmentId": n.get("linkedAssignmentId", ""),
            "linkedSubmissionId": n.get("linkedSubmissionId", ""),
            "linkedAssignmentTitle": asg.get("title", "") if asg else str(n.get("assignmentTitle") or ""),
            "sentAt": n.get("sentAt") or n.get("createdAt") or "",
            "pushCount": int(n.get("pushCount") or 1),
            "isRead": is_read,
        })
    items.sort(key=lambda x: x.get("sentAt", ""), reverse=True)
    return {
        "notifications": items[:60],
        "unreadCount": unread,
        "serverNow": now_iso(),
    }


def _notification_scheduler_loop():
    while True:
        time.sleep(25)
        try:
            with LOCK:
                db = load_db()
                process_due_notifications(db)
        except Exception:
            pass


class EduLabHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        self._response_started = False
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def send_response(self, code, message=None):
        self._response_started = True
        super().send_response(code, message)

    def _safe_handle(self, handler_fn):
        self._response_started = False
        try:
            return handler_fn()
        except (BrokenPipeError, ConnectionResetError):
            return
        except Exception as exc:
            traceback.print_exc(file=sys.stderr)
            sys.stderr.flush()
            if not getattr(self, "_response_started", False):
                msg = str(exc) or exc.__class__.__name__
                try:
                    if "Supabase" in msg:
                        self.send_json(
                            503,
                            {"error": f"Không thể đồng bộ dữ liệu lên máy chủ lưu trữ. Vui lòng thử lại ({msg[:180]})."},
                        )
                    else:
                        self.send_json(500, {"error": f"Lỗi xử lý trên máy chủ: {msg[:180]}"})
                except Exception:
                    pass

    def _accepts_gzip(self) -> bool:
        ae = self.headers.get("Accept-Encoding", "")
        return "gzip" in ae.lower()

    def end_headers(self):
        if (
            not getattr(self, "_cache_header_sent", False)
            and not self.path.startswith("/api/")
            and not self.path.startswith("/model/")
            and not self.path.startswith("/file/")
        ):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def _serve_static_optimized(self, fs_path: Path, query_str: str = "") -> bool:
        """Serves static files with Gzip compression, ETag 304, and immutable caching for ?v= assets."""
        try:
            resolved = fs_path.resolve()
            base_resolved = BASE_DIR.resolve()
            if base_resolved not in resolved.parents and resolved != base_resolved:
                return False
            if not resolved.is_file():
                return False
            st = resolved.stat()
        except OSError:
            return False

        ext = resolved.suffix.lower()
        etag = f'W/"{st.st_mtime_ns:x}-{st.st_size:x}"'
        is_html = ext in (".html", ".htm")
        has_version = "v=" in query_str
        host_hdr = (self.headers.get("Host", "") or "").lower().split(":", 1)[0]
        is_local_dev = host_hdr in ("localhost", "127.0.0.1")
        if is_html:
            cache_ctrl = "no-cache"
        elif has_version and ext in _VERSIONABLE_EXTS:
            cache_ctrl = "no-cache" if is_local_dev else "public, max-age=31536000, immutable"
        else:
            cache_ctrl = "no-cache" if is_local_dev else "public, max-age=300"

        if self.headers.get("If-None-Match", "").strip() == etag:
            self._cache_header_sent = True
            self.send_response(304)
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", cache_ctrl)
            self.end_headers()
            return True

        ctype, _ = mimetypes.guess_type(str(resolved))
        if ext in (".js", ".mjs"):
            ctype = "application/javascript; charset=utf-8"
        elif ext == ".css":
            ctype = "text/css; charset=utf-8"
        elif ext in (".html", ".htm"):
            ctype = "text/html; charset=utf-8"
        elif ext == ".svg":
            ctype = "image/svg+xml"
        elif ext == ".json":
            ctype = "application/json; charset=utf-8"
        elif not ctype:
            ctype = "application/octet-stream"

        use_gzip = self._accepts_gzip() and ext in _COMPRESSIBLE_EXTS and 512 <= st.st_size <= 8 * 1024 * 1024
        if use_gzip:
            cache_key = (str(resolved), st.st_mtime_ns, st.st_size)
            with _STATIC_GZIP_LOCK:
                body = _STATIC_GZIP_CACHE.get(cache_key)
            if body is None:
                raw = resolved.read_bytes()
                body = gzip.compress(raw, compresslevel=6)
                with _STATIC_GZIP_LOCK:
                    if len(_STATIC_GZIP_CACHE) >= 96:
                        _STATIC_GZIP_CACHE.clear()
                    _STATIC_GZIP_CACHE[cache_key] = body
        else:
            body = resolved.read_bytes()

        self._cache_header_sent = True
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("ETag", etag)
        self.send_header("Cache-Control", cache_ctrl)
        if use_gzip:
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", "Accept-Encoding")
        self.end_headers()
        self.wfile.write(body)
        return True

    def log_message(self, format, *args):
        # Clean concise server log
        sys.stdout.write(f"[EduLab] {self.address_string()} - {format % args}\n")
        sys.stdout.flush()

    def send_json(self, status: int, payload: object, extra_headers: list[tuple[str, str]] | None = None) -> None:
        raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        use_gzip = self._accepts_gzip() and len(raw) >= 1024
        body = gzip.compress(raw, compresslevel=5) if use_gzip else raw
        self._cache_header_sent = True
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if use_gzip:
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", "Accept-Encoding")
        if extra_headers:
            for hk, hv in extra_headers:
                self.send_header(hk, hv)
        self.end_headers()
        self.wfile.write(body)

    def _get_cookie_token(self) -> str:
        cookie_hdr = self.headers.get("Cookie", "")
        for part in cookie_hdr.split(";"):
            k, sep, v = part.strip().partition("=")
            if sep and k.strip() == "edulab_session":
                return v.strip()
        return ""

    def _session_cookie_header(self, token: str) -> tuple[str, str]:
        if token:
            return ("Set-Cookie", f"edulab_session={token}; Path=/; HttpOnly; SameSite=Lax")
        return ("Set-Cookie", "edulab_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax")

    def send_html_error(self, status: int, message: str) -> None:
        html_body = (
            f"<!doctype html><html lang='vi'><head><meta charset='utf-8'/>"
            f"<title>Thông báo</title></head>"
            f"<body style='font-family:system-ui,sans-serif;padding:40px;text-align:center;color:#334155;'>"
            f"<h2>{message}</h2></body></html>"
        ).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(html_body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(html_body)

    def read_body_json(self) -> dict | list:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        if length > 32 * 1024 * 1024:
            raise ValueError("Dữ liệu gửi lên vượt quá giới hạn cho phép (tối đa 20MB mỗi tệp).")
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def _parse_session_entry(self, entry) -> tuple[str | None, str | None]:
        if isinstance(entry, str):
            uid = entry.strip()
            return (uid or None), None
        if isinstance(entry, dict):
            uid = str(entry.get("userId", "")).strip() or None
            imp_id = str(entry.get("impersonatedByAdminId", "")).strip() or None
            return uid, imp_id
        return None, None

    def get_auth_session(self, db: dict) -> tuple[dict | None, str | None, str | None]:
        token = ""
        auth = self.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:].strip()
        if not token:
            token = self._get_cookie_token()
        if not token:
            return None, None, None
        sessions = load_sessions()
        user_id, imp_admin_id = self._parse_session_entry(sessions.get(token))
        if not user_id:
            return None, None, None
        for u in db["users"]:
            if u["id"] == user_id:
                return u, token, imp_admin_id
        return None, None, None

    def get_auth_user(self, db: dict) -> tuple[dict | None, str | None]:
        u, tok, _ = self.get_auth_session(db)
        return u, tok

    def block_private_paths(self, path: str) -> bool:
        norm = path.lstrip("/").lower()
        if norm.startswith("data/") or norm == "data" or norm.endswith(".py"):
            self.send_error(403, "Forbidden")
            return True
        return False

    # =========================================================
    # HTTP METHODS
    # =========================================================
    def do_GET(self):
        return self._safe_handle(self._do_GET)

    def _do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if LIVE_GAME.handle_http(self, "GET", parsed):
            return

        # Serve synchronized brand favicon for both /favicon.ico and /favicon.svg
        if path == "/favicon.ico":
            fav_path = BASE_DIR / "favicon.svg"
            if fav_path.exists():
                raw = fav_path.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "image/svg+xml")
                self.send_header("Content-Length", str(len(raw)))
                self.send_header("Cache-Control", "public, max-age=86400")
                self.end_headers()
                self.wfile.write(raw)
                return

        # Full-viewport standalone HTML model page (opened in separate tab!)
        # When ?preview=1 is passed (for showcase preview cards), inject a lightweight
        # "render-once & freeze" script so WebGL/Three.js scenes paint a crisp frame
        # and then pause rAF/intervals to keep GPU/CPU at 0% while scrolling.
        if path.startswith("/model/"):
            model_id = path.split("/model/", 1)[1].strip("/")
            qs = parse_qs(parsed.query)
            is_preview = qs.get("preview", ["0"])[0] == "1"
            is_capture = qs.get("capture", ["0"])[0] == "1"
            with LOCK:
                db = load_db()
                user, _ = self.get_auth_user(db)
                vis_mode = get_models_visibility_mode(db)
                model = STORE.get_model_by_id(model_id)
            if not model:
                self.send_html_error(404, "Không tìm thấy mô hình tương tác.")
                return
            is_admin_user = bool(user and user.get("role") == "admin")
            if not is_admin_user:
                if vis_mode == "admin_only":
                    self.send_html_error(403, "Chế độ hiện tại chỉ cho phép Giáo viên xem mô hình.")
                    return
                if not model.get("visible", True):
                    self.send_html_error(404, "Không tìm thấy mô hình tương tác.")
                    return
                if vis_mode == "own_grade":
                    stu_grade = extract_student_grade(user)
                    if not stu_grade or str(model.get("grade")) != stu_grade:
                        self.send_html_error(403, "Bạn chỉ có thể xem mô hình thuộc khối lớp của mình.")
                        return
            html_str = model.get("html") or ""
            inject_parts = []
            # Synchronize brand favicon into standalone 3D model tabs if not already defined
            if 'rel="icon"' not in html_str.lower() and "rel='icon'" not in html_str.lower():
                inject_parts.append('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />')
            if is_capture:
                inject_parts.append(
                    "<script>(function(){"
                    "var oGC=HTMLCanvasElement.prototype.getContext;"
                    "HTMLCanvasElement.prototype.getContext=function(t,a){"
                    "if(t==='webgl'||t==='webgl2'||t==='experimental-webgl'){"
                    "a=Object.assign({},a||{},{preserveDrawingBuffer:true,antialias:true});"
                    "}return oGC.call(this,t,a);};"
                    "})();</script>"
                )
            elif is_preview:
                inject_parts.append(
                    "<script>(function(){"
                    "var oGC=HTMLCanvasElement.prototype.getContext;"
                    "HTMLCanvasElement.prototype.getContext=function(t,a){"
                    "if(t==='webgl'||t==='webgl2'||t==='experimental-webgl'){"
                    "a=Object.assign({},a||{},{preserveDrawingBuffer:true,powerPreference:'low-power'});"
                    "}return oGC.call(this,t,a);};"
                    "var oRAF=window.requestAnimationFrame.bind(window);"
                    "var oSI=window.setInterval.bind(window);"
                    "var loadedAt=0,frames=0,frozen=false,timers=[];"
                    "function freezeNow(){if(frozen)return;frozen=true;"
                    "timers.forEach(function(id){clearInterval(id);});timers=[];"
                    "var s=document.createElement('style');"
                    "s.textContent='*,*::before,*::after{animation-play-state:paused!important;transition:none!important;}';"
                    "(document.head||document.documentElement).appendChild(s);}"
                    "window.addEventListener('load',function(){loadedAt=Date.now();setTimeout(freezeNow,2600);},{once:true});"
                    "window.requestAnimationFrame=function(cb){"
                    "if(frozen)return 0;"
                    "if(loadedAt>0){frames++;if(frames>=28&&(Date.now()-loadedAt)>=450){freezeNow();return 0;}}"
                    "return oRAF(cb);};"
                    "window.setInterval=function(fn,ms){if(frozen)return 0;var id=oSI(fn,ms);timers.push(id);return id;};"
                    "})();</script>"
                )
            if inject_parts:
                inject_block = "".join(inject_parts)
                if "<head>" in html_str:
                    html_str = html_str.replace("<head>", f"<head>{inject_block}", 1)
                elif "<HEAD>" in html_str:
                    html_str = html_str.replace("<HEAD>", f"<HEAD>{inject_block}", 1)
                else:
                    html_str = inject_block + html_str
            html_bytes = html_str.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(html_bytes)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(html_bytes)
            return

        # Classroom uploaded files (PDF handout inline viewer / image / video with Range support / download)
        # Fetch metadata quickly under LOCK, then fetch heavy bytes from Supabase/disk OUTSIDE LOCK!
        if path.startswith("/file/"):
            file_id = unquote(path.split("/file/", 1)[1]).strip("/")
            qs = parse_qs(parsed.query)
            force_dl = qs.get("download", ["0"])[0] == "1"
            etag = f'W/"file-{file_id}"'
            if not force_dl and self.headers.get("If-None-Match", "").strip() == etag:
                self._cache_header_sent = True
                self.send_response(304)
                self.send_header("ETag", etag)
                self.send_header("Cache-Control", "public, max-age=86400, immutable")
                self.end_headers()
                return
            with LOCK:
                meta = STORE.get_file_meta(file_id)
            meta, raw_bytes = STORE.read_file_bytes(file_id, meta)
            if not meta or raw_bytes is None:
                self.send_error(404, "Không tìm thấy tệp đính kèm.")
                return
            fname = meta.get("fileName", "document")
            mime = meta.get("mimeType", "application/octet-stream")
            disp = "attachment" if force_dl else "inline"
            total_len = len(raw_bytes)
            range_hdr = self.headers.get("Range", "").strip()

            if not force_dl and range_hdr.startswith("bytes=") and total_len > 0:
                try:
                    spec = range_hdr[6:].split(",", 1)[0].strip()
                    start_s, end_s = spec.split("-", 1)
                    if start_s == "":
                        suffix = int(end_s)
                        start = max(0, total_len - suffix)
                        end = total_len - 1
                    else:
                        start = int(start_s)
                        end = int(end_s) if end_s else total_len - 1
                    end = min(end, total_len - 1)
                    if 0 <= start <= end:
                        chunk = raw_bytes[start : end + 1]
                        self._cache_header_sent = True
                        self.send_response(206)
                        self.send_header("Content-Type", mime)
                        self.send_header("Accept-Ranges", "bytes")
                        self.send_header("Content-Range", f"bytes {start}-{end}/{total_len}")
                        self.send_header("Content-Length", str(len(chunk)))
                        self.send_header("Content-Disposition", f"{disp}; filename*=UTF-8''{quote(fname)}")
                        self.send_header("ETag", etag)
                        self.send_header("Cache-Control", "public, max-age=86400, immutable")
                        self.end_headers()
                        self.wfile.write(chunk)
                        return
                except Exception:
                    pass

            self._cache_header_sent = True
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Length", str(total_len))
            self.send_header("Content-Disposition", f"{disp}; filename*=UTF-8''{quote(fname)}")
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", "public, max-age=86400, immutable")
            self.end_headers()
            self.wfile.write(raw_bytes)
            return

        if not path.startswith("/api/"):
            if self.block_private_paths(path):
                return
            # Clean SPA routes (/lop-hoc, /mo-hinh, /so-bao-giang, ...) -> serve gzipped index.html
            if (
                path == "/"
                or path == "/index.html"
                or path == "/lop-hoc"
                or path.startswith("/lop-hoc/")
                or path == "/mo-hinh"
                or path.startswith("/mo-hinh/")
                or path == "/so-bao-giang"
                or path.startswith("/so-bao-giang/")
                or path == "/so-diem"
                or path.startswith("/so-diem/")
                or path == "/trinh-chieu"
                or path.startswith("/trinh-chieu/")
                or path == "/cham-phieu"
                or path.startswith("/cham-phieu/")
                or path == "/on-tap"
                or path.startswith("/on-tap/")
                or path == "/game-tuong-tac"
                or path.startswith("/game-tuong-tac/")
                or path == "/kho-game"
                or path.startswith("/kho-game/")
                or path == "/ngan-hang-de"
                or path.startswith("/ngan-hang-de/")
            ):
                if self._serve_static_optimized(BASE_DIR / "index.html", parsed.query):
                    return
            rel_path = unquote(path).lstrip("/")
            if rel_path and self._serve_static_optimized(BASE_DIR / rel_path, parsed.query):
                return
            return super().do_GET()

        with LOCK:
            db = load_db()
            user, _ = self.get_auth_user(db)

            if path == "/api/health":
                return self.send_json(200, {
                    "ok": True,
                    "storage": STORE.mode,
                    "supabaseError": STORE.supabase_error,
                })

            # Free external cron trigger (e.g. cron-job.org every 5 min) so scheduled notifications
            # fire accurately 24/7 even on Render Free tier!
            if path == "/api/cron/notifications":
                dispatched = process_due_notifications(db)
                return self.send_json(200, {
                    "ok": True,
                    "dispatched": dispatched,
                    "webpushEnabled": bool(WEBPUSH_AVAILABLE),
                    "serverNow": now_iso(),
                })

            if path == "/api/push/vapid-public-key":
                cfg = ensure_vapid_config(db, save_settings_cb=lambda: save_db(db, keys=["settings"]))
                return self.send_json(200, {
                    "enabled": bool(cfg.get("enabled")),
                    "publicKey": cfg.get("publicKey", ""),
                })

            if path == "/api/me":
                vis_mode = get_models_visibility_mode(db)
                me_user, tok, imp_admin_id = self.get_auth_session(db)
                if not me_user:
                    return self.send_json(
                        200,
                        {"user": None, "modelsVisibilityMode": vis_mode, "canSwitchBackToAdmin": False},
                    )
                can_switch_back = bool(
                    imp_admin_id
                    and any(u["id"] == imp_admin_id and u.get("role") == "admin" for u in db["users"])
                )
                payload = {
                    "user": public_user(me_user),
                    "modelsVisibilityMode": vis_mode,
                    "canSwitchBackToAdmin": can_switch_back,
                }
                if me_user.get("role") == "admin":
                    demo_stu = next(
                        (u for u in db["users"] if u.get("role") == "student" and bool(u.get("isDemo"))),
                        None,
                    )
                    payload["demoStudent"] = (
                        {
                            "id": demo_stu["id"],
                            "fullName": demo_stu.get("fullName", ""),
                            "username": demo_stu.get("username", ""),
                            "className": demo_stu.get("className", ""),
                        }
                        if demo_stu
                        else None
                    )
                extra = [self._session_cookie_header(tok)] if tok and self._get_cookie_token() != tok else None
                return self.send_json(200, payload, extra_headers=extra)

            if path == "/api/models":
                qs = parse_qs(parsed.query)
                summary_only = qs.get("summary", ["0"])[0] == "1"
                vis_mode = get_models_visibility_mode(db)
                is_admin_user = bool(user and user.get("role") == "admin")
                stu_grade = extract_student_grade(user) if not is_admin_user else None

                if not is_admin_user and vis_mode == "admin_only":
                    return self.send_json(200, {
                        "models": [],
                        "modelsVisibilityMode": vis_mode,
                        "studentGrade": stu_grade,
                    })

                all_models = STORE.list_models_meta() if summary_only else STORE.list_models()
                if not is_admin_user:
                    all_models = [m for m in all_models if m.get("visible", True)]
                    if vis_mode == "own_grade":
                        if stu_grade:
                            all_models = [m for m in all_models if str(m.get("grade")) == stu_grade]
                        else:
                            all_models = []
                return self.send_json(200, {
                    "models": all_models,
                    "modelsVisibilityMode": vis_mode,
                    "studentGrade": stu_grade,
                })

            if path.startswith("/api/models/"):
                model_id = path.split("/api/models/", 1)[1].strip("/")
                vis_mode = get_models_visibility_mode(db)
                is_admin_user = bool(user and user.get("role") == "admin")
                if not is_admin_user and vis_mode == "admin_only":
                    return self.send_json(403, {"error": "Chế độ hiện tại chỉ cho phép Giáo viên xem mô hình."})
                model = STORE.get_model_by_id(model_id)
                if not model:
                    return self.send_json(404, {"error": "Không tìm thấy mô hình."})
                if not is_admin_user:
                    if not model.get("visible", True):
                        return self.send_json(404, {"error": "Không tìm thấy mô hình."})
                    if vis_mode == "own_grade":
                        stu_grade = extract_student_grade(user)
                        if not stu_grade or str(model.get("grade")) != stu_grade:
                            return self.send_json(403, {"error": "Bạn chỉ có thể xem mô hình thuộc khối lớp của mình."})
                return self.send_json(200, {"model": model})

            # Study Game Hub — List & Detail
            if path == "/api/study-games":
                if not user:
                    return self.send_json(401, {"error": "Vui lòng đăng nhập."})
                is_admin_user = user.get("role") == "admin"
                stu_grade = extract_student_grade(user) if not is_admin_user else None
                stu_class = str(user.get("className") or "").strip() if not is_admin_user else ""
                raw_games = db.get("study_games") if isinstance(db.get("study_games"), list) else []
                prog_store = db.get("study_game_progress") if isinstance(db.get("study_game_progress"), dict) else {}
                uid = str(user.get("id") or "")
                out = []
                for g in raw_games:
                    if not isinstance(g, dict):
                        continue
                    vis = normalize_game_visibility(g)
                    if not is_admin_user:
                        if not is_game_visible_to_student(g, stu_grade, stu_class):
                            continue
                        open_dt = parse_vn_datetime(g.get("openAt"))
                        if open_dt and now_vn() < open_dt:
                            continue
                    qs_list = g.get("questions") if isinstance(g.get("questions"), list) else []
                    c_mcq = sum(1 for q in qs_list if q.get("type") == "mcq")
                    c_tf = sum(1 for q in qs_list if q.get("type") == "true_false")
                    c_sa = sum(1 for q in qs_list if q.get("type") == "short_answer")
                    max_pts = round(
                        sum(
                            float(q.get("points") or (0.25 if q.get("type") == "mcq" else 1.0 if q.get("type") == "true_false" else 0.5))
                            for q in qs_list
                        ),
                        2,
                    )
                    rec = prog_store.get(f"{uid}::{g.get('id')}") if isinstance(prog_store.get(f"{uid}::{g.get('id')}"), dict) else {}
                    valid_ids = {str(q.get("id") or "") for q in qs_list}
                    solved_ids = [qid for qid in (rec.get("solvedIds") or []) if str(qid) in valid_ids]
                    unlocked_ids = list(dict.fromkeys(
                        [qid for qid in (rec.get("unlockedIds") or []) if str(qid) in valid_ids] + solved_ids
                    ))
                    total_q = len(qs_list)
                    unlocked_cnt = min(total_q, max(len(unlocked_ids), int(rec.get("maxUnlockedCount") or 0)))
                    solved_cnt = min(total_q, len(solved_ids))
                    summary = {k: v for k, v in g.items() if k != "questions"}
                    summary["visibility"] = vis
                    summary["visible"] = bool(vis["grades"] or vis["classes"])
                    summary["counts"] = {"mcq": c_mcq, "true_false": c_tf, "short_answer": c_sa, "total": total_q}
                    summary["maxPoints"] = max_pts
                    analytics_g = build_study_game_analytics(db, g)
                    my_metrics = compute_student_game_metrics(g, rec)
                    summary["top3"] = analytics_g["top3"]
                    summary["statsSummary"] = analytics_g["summary"]
                    summary["studentProgress"] = {
                        "solvedIds": solved_ids,
                        "solvedCount": solved_cnt,
                        "unlockedIds": unlocked_ids,
                        "unlockedCount": unlocked_cnt,
                        "totalCount": total_q,
                        "completed": bool(total_q > 0 and solved_cnt >= total_q),
                        "accuracyPct": my_metrics["accuracyPct"],
                        "honorScore": my_metrics["honorScore"],
                        "qualified": my_metrics["qualified"],
                        "p12Completed": my_metrics["p12Completed"],
                    }
                    out.append(summary)
                classes = collect_known_classes(db)
                return self.send_json(200, {
                    "games": out,
                    "userId": uid,
                    "studentGrade": stu_grade,
                    "studentClass": stu_class,
                    "classes": classes,
                })

            if path.startswith("/api/study-games/") and path.endswith("/leaderboard"):
                if not user:
                    return self.send_json(401, {"error": "Vui lòng đăng nhập."})
                sub = path.split("/api/study-games/", 1)[1]
                game_id = unquote(sub[:-len("/leaderboard")].strip("/"))
                raw_games = db.get("study_games") if isinstance(db.get("study_games"), list) else []
                game = next((g for g in raw_games if isinstance(g, dict) and g.get("id") == game_id), None)
                if not game:
                    return self.send_json(404, {"error": "Không tìm thấy bài tập game."})
                is_admin_user = user.get("role") == "admin"
                if not is_admin_user:
                    stu_grade = extract_student_grade(user)
                    stu_class = str(user.get("className") or "").strip()
                    if not is_game_visible_to_student(game, stu_grade, stu_class):
                        return self.send_json(403, {"error": "Bài tập game này hiện chưa mở cho lớp học của bạn."})
                analytics_g = build_study_game_analytics(db, game)
                uid = str(user.get("id") or "")
                prog_store = db.get("study_game_progress") if isinstance(db.get("study_game_progress"), dict) else {}
                my_rec = prog_store.get(f"{uid}::{game_id}") if isinstance(prog_store.get(f"{uid}::{game_id}"), dict) else None
                my_metrics = compute_student_game_metrics(game, my_rec)
                my_rank_entry = next((r for r in analytics_g["leaderboard"] if r["userId"] == uid), None)
                qs_list = game.get("questions") if isinstance(game.get("questions"), list) else []
                return self.send_json(200, {
                    "game": {
                        "id": game_id,
                        "title": game.get("title") or "",
                        "grade": game.get("grade") or "",
                        "chapter": game.get("chapter") or "",
                        "shellId": game.get("shellId") or "temple",
                        "counts": {
                            "mcq": sum(1 for q in qs_list if q.get("type") == "mcq"),
                            "true_false": sum(1 for q in qs_list if q.get("type") == "true_false"),
                            "short_answer": sum(1 for q in qs_list if q.get("type") == "short_answer"),
                            "total": len(qs_list),
                        },
                    },
                    "top3": analytics_g["top3"],
                    "leaderboard": analytics_g["leaderboard"] if is_admin_user else analytics_g["top3"],
                    "students": analytics_g["students"] if is_admin_user else None,
                    "classes": analytics_g["classes"] if is_admin_user else [],
                    "summary": analytics_g["summary"],
                    "myRank": my_rank_entry["rank"] if my_rank_entry else None,
                    "myMetrics": my_metrics,
                })

            if path.startswith("/api/study-games/"):
                if not user:
                    return self.send_json(401, {"error": "Vui lòng đăng nhập."})
                game_id = unquote(path.split("/api/study-games/", 1)[1].strip("/"))
                raw_games = db.get("study_games") if isinstance(db.get("study_games"), list) else []
                game = next((g for g in raw_games if isinstance(g, dict) and g.get("id") == game_id), None)
                if not game:
                    return self.send_json(404, {"error": "Không tìm thấy bài tập game."})
                vis = normalize_game_visibility(game)
                is_admin_user = user.get("role") == "admin"
                qs_query = parse_qs(parsed.query)
                is_review_req = qs_query.get("review", ["0"])[0] == "1"
                if not is_admin_user:
                    stu_grade = extract_student_grade(user)
                    stu_class = str(user.get("className") or "").strip()
                    if not is_game_visible_to_student(game, stu_grade, stu_class):
                        return self.send_json(403, {"error": "Bài tập game này hiện chưa mở cho lớp học của bạn."})
                    open_dt = parse_vn_datetime(game.get("openAt"))
                    if open_dt and now_vn() < open_dt:
                        return self.send_json(403, {"error": "Bài tập game này chưa tới thời gian mở."})
                    due_dt = parse_vn_datetime(game.get("dueAt"))
                    if due_dt and now_vn() > due_dt and not is_review_req:
                        return self.send_json(403, {"error": "Bài tập game này đã hết hạn mở."})
                uid = str(user.get("id") or "")
                prog_store = db.get("study_game_progress") if isinstance(db.get("study_game_progress"), dict) else {}
                rec = prog_store.get(f"{uid}::{game_id}") if isinstance(prog_store.get(f"{uid}::{game_id}"), dict) else {}
                qs_list = game.get("questions") if isinstance(game.get("questions"), list) else []
                valid_ids = {str(q.get("id") or "") for q in qs_list}
                solved_ids = [qid for qid in (rec.get("solvedIds") or []) if str(qid) in valid_ids]
                unlocked_ids = list(dict.fromkeys(
                    [qid for qid in (rec.get("unlockedIds") or []) if str(qid) in valid_ids] + solved_ids
                ))
                total_q = len(qs_list)
                unlocked_cnt = min(total_q, max(len(unlocked_ids), int(rec.get("maxUnlockedCount") or 0)))
                stu_prog_out = {
                    "solvedIds": solved_ids,
                    "solvedCount": min(total_q, len(solved_ids)),
                    "unlockedIds": unlocked_ids,
                    "unlockedCount": unlocked_cnt,
                    "totalCount": total_q,
                    "completed": bool(total_q > 0 and len(solved_ids) >= total_q),
                    "currentIndex": int(rec.get("currentIndex") or 0),
                    "elapsedSec": int(rec.get("elapsedSec") or 0),
                    "progressMap": rec.get("progressMap") if isinstance(rec.get("progressMap"), dict) else {},
                }
                game_out = {**game, "visibility": vis, "visible": bool(vis["grades"] or vis["classes"])}
                if is_review_req and not is_admin_user:
                    # Strictly expose only unlocked questions (by preserved unlockedIds or unlockedCount)
                    ordered_qs = (
                        [q for q in qs_list if q.get("type") == "mcq"]
                        + [q for q in qs_list if q.get("type") == "true_false"]
                        + [q for q in qs_list if q.get("type") == "short_answer"]
                    )
                    unlocked_set = set(unlocked_ids)
                    masked_qs = []
                    for idx_q, q in enumerate(ordered_qs):
                        qid = str(q.get("id") or "")
                        if qid in unlocked_set or idx_q < unlocked_cnt:
                            masked_qs.append({**q, "locked": False})
                        else:
                            masked_qs.append({"id": qid, "type": q.get("type", "mcq"), "locked": True})
                    game_out["questions"] = masked_qs
                payload = {"game": game_out, "userId": uid, "studentProgress": stu_prog_out}
                if is_admin_user:
                    payload["classes"] = collect_known_classes(db)
                return self.send_json(200, payload)

            # Sky Garden 3D (Khu Vườn Trên Mây) — GET Routes
            if path == "/api/sky-garden":
                if not user:
                    return self.send_json(401, {"error": "Vui lòng đăng nhập."})
                _, created = sky_garden.get_or_create_garden(db, user["id"])
                periodic_gift = sky_garden.sync_periodic_gift(db, user["id"])
                garden_view = sky_garden.serialize_garden_view(db, user, user)
                neighbors = sky_garden.build_neighbors_and_ranking(db, user)
                if created or periodic_gift:
                    save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "catalog": sky_garden.PLANT_CATALOG,
                    "rarities": sky_garden.RARITY_META,
                    "rarityOrder": sky_garden.RARITY_ORDER,
                    "garden": garden_view,
                    "neighbors": neighbors,
                    "periodicGiftGranted": periodic_gift,
                })

            if path == "/api/sky-garden/neighbors":
                if not user:
                    return self.send_json(401, {"error": "Vui lòng đăng nhập."})
                neighbors = sky_garden.build_neighbors_and_ranking(db, user)
                return self.send_json(200, {"neighbors": neighbors})

            if path.startswith("/api/sky-garden/visit/"):
                if not user:
                    return self.send_json(401, {"error": "Vui lòng đăng nhập."})
                target_uid = unquote(path[len("/api/sky-garden/visit/"):].strip("/"))
                target_u = next((u for u in db.get("users", []) if isinstance(u, dict) and str(u.get("id") or "") == target_uid), None)
                if not target_u:
                    return self.send_json(404, {"error": "Không tìm thấy khu vườn của học sinh này."})
                _, created = sky_garden.get_or_create_garden(db, target_uid)
                garden_view = sky_garden.serialize_garden_view(db, target_u, user)
                if created:
                    save_db(db, keys=["sky_garden"])
                return self.send_json(200, {"garden": garden_view})

            # Public Zero-Friction Math Review Curriculum (students & guests can read without login)
            if path == "/api/review-curriculum":
                rc = db.get("review_curriculum")
                if not isinstance(rc, dict) or not isinstance(rc.get("grades"), list) or not rc.get("grades"):
                    return self.send_json(200, {"reviewCurriculum": None})
                return self.send_json(200, {"reviewCurriculum": rc})

            # Official numbered chapters & lessons catalog extracted from Sổ báo giảng (Kế hoạch dạy học)
            # Excludes Hoạt động thực hành trải nghiệm, Ôn tập, Kiểm tra — keeps ONLY numbered `Bài N` lessons!
            if path == "/api/review-curriculum/plan-catalog":
                tl_plans = (db.get("teaching_log") or {}).get("curriculumPlans")
                builtin_plans = build_builtin_curriculum_plans()
                grades_out = {}
                for g_key in ("10", "11", "12"):
                    raw_items = None
                    if isinstance(tl_plans, dict) and g_key in tl_plans:
                        raw_items = tl_plans[g_key]
                    if isinstance(raw_items, dict):
                        raw_items = raw_items.get("items", [])
                    if not isinstance(raw_items, list) or not raw_items:
                        raw_items = builtin_plans.get(g_key, [])

                    chap_order = []
                    chap_map = {}
                    for it in raw_items:
                        if not isinstance(it, dict):
                            continue
                        ch_raw = str(it.get("chapter", "")).strip()
                        ch_low = ch_raw.lower()
                        if not ch_raw or "hoạt động thực hành" in ch_low or "trải nghiệm" in ch_low:
                            continue
                        # Merge "(tt)" / "(tiếp)" chapter continuations cleanly
                        ch_clean = re.sub(r"\s*\((?:tt|tiếp)\)\s*", " ", ch_raw, flags=re.IGNORECASE)
                        ch_clean = re.sub(r"\s*:\s*", ": ", ch_clean).strip()
                        ch_clean = re.sub(r"\s{2,}", " ", ch_clean)

                        ln_raw = str(it.get("lessonName", "")).strip()
                        ln_clean = re.sub(
                            r"\s*\((?:tt|tiếp|tiết\s*\d+[^)]*|t\s*\d+)\)\s*$",
                            "",
                            ln_raw,
                            flags=re.IGNORECASE,
                        ).strip()
                        m_ls = re.match(r"^(Bài\s+\d+)\s*[.:]\s*(.+)$", ln_clean, flags=re.IGNORECASE)
                        if not m_ls:
                            continue
                        ls_code = re.sub(r"\s+", " ", m_ls.group(1).strip())
                        ls_title = m_ls.group(2).strip()

                        if ":" in ch_clean:
                            ch_code, ch_title = [p.strip() for p in ch_clean.split(":", 1)]
                        else:
                            ch_code, ch_title = ch_clean, ""
                        ch_key = ch_code.lower()
                        if ch_key not in chap_map:
                            chap_map[ch_key] = {
                                "code": ch_code,
                                "title": ch_title,
                                "lessons": [],
                            }
                            chap_order.append(ch_key)
                        elif not chap_map[ch_key]["title"] and ch_title:
                            chap_map[ch_key]["title"] = ch_title

                        ls_list = chap_map[ch_key]["lessons"]
                        if not any(x["code"].lower() == ls_code.lower() and x["title"].lower() == ls_title.lower() for x in ls_list):
                            ls_list.append({"code": ls_code, "title": ls_title})

                    grades_out[g_key] = [chap_map[k] for k in chap_order if chap_map[k]["lessons"]]
                return self.send_json(200, {"grades": grades_out})

            # Download styled Excel (.xlsx) template for authoring `/on-tap` lessons
            if path == "/api/review-curriculum/template/xlsx":
                raw = build_review_template_xlsx()
                self.send_response(200)
                self.send_header(
                    "Content-Type",
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                )
                self.send_header(
                    "Content-Disposition",
                    'attachment; filename="Mau_Nhap_Bai_On_Tap.xlsx"',
                )
                self.send_header("Content-Length", str(len(raw)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(raw)
                return

            if not user:
                return self.send_json(401, {"error": "Vui lòng đăng nhập để tiếp tục."})

            if path == "/api/admin/teaching-log":
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập Sổ báo giảng."})
                return self.send_json(200, {"teachingLog": ensure_teaching_log(db)})

            if path.startswith("/api/admin/study-games/") and path.endswith("/stats"):
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập."})
                sub = path.split("/api/admin/study-games/", 1)[1]
                game_id = unquote(sub[:-len("/stats")].strip("/"))
                raw_games = db.get("study_games") if isinstance(db.get("study_games"), list) else []
                game = next((g for g in raw_games if isinstance(g, dict) and g.get("id") == game_id), None)
                if not game:
                    return self.send_json(404, {"error": "Không tìm thấy bài tập game."})
                analytics_g = build_study_game_analytics(db, game)
                qs_list = game.get("questions") if isinstance(game.get("questions"), list) else []
                return self.send_json(200, {
                    "game": {
                        "id": game_id,
                        "title": game.get("title") or "",
                        "grade": game.get("grade") or "",
                        "chapter": game.get("chapter") or "",
                        "shellId": game.get("shellId") or "temple",
                        "counts": {
                            "mcq": sum(1 for q in qs_list if q.get("type") == "mcq"),
                            "true_false": sum(1 for q in qs_list if q.get("type") == "true_false"),
                            "short_answer": sum(1 for q in qs_list if q.get("type") == "short_answer"),
                            "total": len(qs_list),
                        },
                    },
                    **analytics_g,
                })

            if path == "/api/admin/omr/exams":
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập."})
                exams_list = ensure_omr_exams(db)
                return self.send_json(200, {
                    "exams": [omr_exam_summary(e) for e in exams_list],
                    "presets": ensure_omr_presets(db),
                })

            if path.startswith("/api/admin/omr/exams/"):
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập."})
                exam_id = urllib.parse.unquote(path.split("/api/admin/omr/exams/", 1)[1]).strip("/")
                exams_list = ensure_omr_exams(db)
                found = next((e for e in exams_list if e.get("id") == exam_id), None)
                if not found:
                    return self.send_json(404, {"error": "Không tìm thấy bài chấm phiếu."})
                return self.send_json(200, {"exam": found})

            if path == "/api/admin/latex-bank":
                if not user or user.get("role") != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập Ngân hàng đề."})
                bank = ensure_latex_bank(db)
                return self.send_json(200, {
                    "customNodes": bank["customNodes"],
                    "questions": bank["questions"],
                })

            if path == "/api/admin/gradebook":
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập Sổ điểm."})
                school_classes, sem_name, sem_term = get_school_classes_from_teaching_log(db)
                return self.send_json(200, {
                    "gradebook": ensure_gradebook(db),
                    "schoolClasses": school_classes,
                    "activeSemesterName": sem_name,
                    "activeTerm": sem_term,
                })

            if path == "/api/admin/storage":
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền xem dung lượng."})
                return self.send_json(200, STORE.get_storage_stats(db))

            if path == "/api/admin/ai-settings":
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền xem cài đặt AI."})
                cfg = resolve_gemini_config(db)
                return self.send_json(
                    200,
                    {
                        "configured": cfg["configured"],
                        "source": cfg["source"],
                        "maskedKey": cfg["maskedKey"],
                        "model": cfg["model"],
                        "availableModels": cfg["availableModels"],
                    },
                )

            if path == "/api/admin/presentation-sample":
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập."})
                sample_path = BASE_DIR / "samples" / "de-minh-hoa-trinh-chieu.docx"
                if not sample_path.is_file():
                    return self.send_json(404, {"error": "Chưa có file Đề minh họa mẫu."})
                try:
                    b64 = base64.b64encode(sample_path.read_bytes()).decode("ascii")
                    result = parse_presentation_source("docx_base64", b64, filename="Đề minh họa (File Word gốc).docx")
                    return self.send_json(200, result)
                except Exception as e:
                    return self.send_json(400, {"error": str(e)})

            # On-demand full Exam detail for Admin (keeps /api/admin/overview tiny even with 100+ exams)
            if path.startswith("/api/admin/exams/"):
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập."})
                exam_id = unquote(path.split("/api/admin/exams/", 1)[1]).strip("/")
                exam = next((e for e in db["exams"] if e["id"] == exam_id), None)
                if not exam:
                    return self.send_json(404, {"error": "Không tìm thấy đề thi."})
                return self.send_json(200, {"exam": exam})

            # On-demand full Exam + Draft for Student starting/resuming an assignment
            if path.startswith("/api/student/assignments/") and path.endswith("/exam"):
                asg_id = unquote(path[len("/api/student/assignments/") : -len("/exam")]).strip("/")
                asg = next((a for a in db["assignments"] if a["id"] == asg_id), None)
                if not asg:
                    return self.send_json(404, {"error": "Không tìm thấy bài tập được giao."})
                if user["role"] == "student" and not student_matches_assignment(user, asg):
                    return self.send_json(403, {"error": "Bạn không thuộc danh sách được giao bài này."})
                exam = next((e for e in db["exams"] if e["id"] == asg.get("examId")), None)
                if not exam:
                    return self.send_json(404, {"error": "Không tìm thấy dữ liệu đề thi."})
                my_subs = [s for s in db["submissions"] if s["assignmentId"] == asg_id and s["studentId"] == user["id"]]
                if user["role"] == "student" and is_before_open(asg.get("openAt")) and not my_subs:
                    return self.send_json(403, {"error": "Chưa đến thời gian mở đề."})
                drafts_map = db.get("assignment_drafts") if isinstance(db.get("assignment_drafts"), dict) else {}
                my_draft = drafts_map.get(f"{asg_id}:{user['id']}") if (not my_subs and not asg.get("timedMode")) else None
                return self.send_json(200, {
                    "exam": exam,
                    "draft": my_draft if isinstance(my_draft, dict) else None,
                })

            # On-demand full Submission + Exam detail (with essay photos & examSnapshot) for Review
            if path.startswith("/api/submissions/"):
                sub_id = unquote(path.split("/api/submissions/", 1)[1]).strip("/")
                sub = next((s for s in db["submissions"] if s["id"] == sub_id), None)
                if not sub:
                    return self.send_json(404, {"error": "Không tìm thấy bài nộp."})
                if user["role"] != "admin" and sub.get("studentId") != user["id"]:
                    return self.send_json(403, {"error": "Bạn không có quyền xem bài nộp này."})
                exam = sub.get("examSnapshot") or next((e for e in db["exams"] if e["id"] == sub.get("examId")), None)
                return self.send_json(200, {"submission": sub, "exam": exam})

            if path == "/api/admin/overview":
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập."})
                students = [public_user(u) for u in db["users"] if u["role"] == "student"]
                users_by_id = {u["id"]: u for u in db["users"]}
                posts = [
                    format_post_for_user(p, user, users_by_id)
                    for p in sorted(
                        db.get("posts", []),
                        key=lambda p: (1 if p.get("pinned") else 0, p.get("createdAt", "")),
                        reverse=True,
                    )
                ]
                models_summary = [
                    {
                        "id": m.get("id", ""),
                        "name": m.get("name", ""),
                        "grade": str(m.get("grade", "")),
                        "visible": bool(m.get("visible", True)),
                        "lessonId": m.get("lessonId", ""),
                    }
                    for m in STORE.list_models_meta()
                ]
                process_due_notifications(db)
                sync_all_submissions_scoring_if_needed(db)
                notifications = [
                    format_notification_for_admin(n, db)
                    for n in sorted(
                        [x for x in ensure_notifications(db) if isinstance(x, dict) and x.get("audience") != "admin"],
                        key=lambda x: x.get("updatedAt") or x.get("createdAt") or "",
                        reverse=True,
                    )
                ]
                return self.send_json(200, {
                    "serverNow": now_iso(),
                    "user": public_user(user),
                    "storageMode": STORE.mode,
                    "storageError": STORE.supabase_error,
                    "exams": [exam_summary(e) for e in db["exams"]],
                    "students": students,
                    "assignments": db["assignments"],
                    "submissions": [submission_summary(s) for s in db["submissions"]],
                    "posts": posts,
                    "notifications": notifications,
                    "notificationSettings": ensure_notification_settings(db),
                    "pushStats": get_push_stats(db),
                    "tuition": ensure_tuition(db),
                    "tutoring": ensure_tutoring(db),
                    "k12Progress": ensure_k12_progress(db),
                    "analytics": ensure_analytics(db),
                    "modelsSummary": models_summary,
                })

            if path == "/api/admin/notifications":
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập."})
                process_due_notifications(db)
                sync_all_submissions_scoring_if_needed(db)
                notifications = [
                    format_notification_for_admin(n, db)
                    for n in sorted(
                        [x for x in ensure_notifications(db) if isinstance(x, dict) and x.get("audience") != "admin"],
                        key=lambda x: x.get("updatedAt") or x.get("createdAt") or "",
                        reverse=True,
                    )
                ]
                return self.send_json(200, {
                    "notifications": notifications,
                    "notificationSettings": ensure_notification_settings(db),
                    "pushStats": get_push_stats(db),
                    "serverNow": now_iso(),
                })

            if path == "/api/student/notifications":
                process_due_notifications(db)
                if user.get("role") == "admin":
                    return self.send_json(200, format_notifications_for_admin_inbox(user, db))
                return self.send_json(200, format_notifications_for_student(user, db))

            if path == "/api/student/dashboard":
                sync_all_submissions_scoring_if_needed(db)
                exams_by_id = {e["id"]: e for e in db["exams"]}
                my_subs = [s for s in db["submissions"] if s["studentId"] == user["id"]]
                subs_by_asg: dict[str, list] = {}
                for s in my_subs:
                    subs_by_asg.setdefault(s["assignmentId"], []).append(s)

                assigned_list = []
                safe_exams_by_id: dict[str, dict] = {}
                for s in my_subs:
                    sub_ex_id = s.get("examId", "")
                    if sub_ex_id and sub_ex_id in exams_by_id and sub_ex_id not in safe_exams_by_id:
                        safe_exams_by_id[sub_ex_id] = exam_summary(exams_by_id[sub_ex_id])

                for asg in db["assignments"]:
                    if not student_matches_assignment(user, asg):
                        continue
                    sub_mode = "external_link" if asg.get("submissionMode") == "external_link" else "online"
                    if sub_mode == "external_link":
                        raw_checks = asg.get("manualChecks") if isinstance(asg.get("manualChecks"), dict) else {}
                        my_check = raw_checks.get(user["id"])
                        is_checked = bool(isinstance(my_check, dict) and my_check.get("checked"))
                        sanitized = {k: v for k, v in asg.items() if k != "manualChecks"}
                        assigned_list.append({
                            **sanitized,
                            "submissionMode": "external_link",
                            "assignmentType": asg.get("assignmentType", "homework"),
                            "openAt": asg.get("openAt", ""),
                            "dueAt": asg.get("dueAt", ""),
                            "externalUrl": asg.get("externalUrl", ""),
                            "externalLabel": asg.get("externalLabel", ""),
                            "linkedPostId": asg.get("linkedPostId", ""),
                            "allowRetake": False,
                            "isNotOpen": is_before_open(asg.get("openAt")),
                            "isExpired": is_past_due(asg.get("dueAt")),
                            "isManuallyChecked": is_checked,
                            "myManualCheck": my_check if is_checked else None,
                            "exam": None,
                            "mySubmissions": [],
                        })
                        continue

                    exam = exams_by_id.get(asg.get("examId", ""))
                    if not exam:
                        continue
                    asg_subs = sorted(subs_by_asg.get(asg["id"], []), key=lambda x: x["submittedAt"], reverse=True)
                    asg_sub_summaries = [submission_summary(s) for s in asg_subs]
                    not_open = is_before_open(asg.get("openAt"))
                    # Never leak question counts, part breakdown, or exam content before openAt
                    if not_open and not asg_subs:
                        exam_payload = {
                            "id": exam["id"],
                            "title": exam.get("title", ""),
                            "subject": exam.get("subject", ""),
                            "durationMinutes": exam.get("durationMinutes", 45),
                            "locked": True,
                            "isSummary": True,
                        }
                    else:
                        exam_payload = exam_summary(exam)
                        safe_exams_by_id[exam["id"]] = exam_payload

                    sanitized = {k: v for k, v in asg.items() if k != "manualChecks"}
                    drafts_map = db.get("assignment_drafts") if isinstance(db.get("assignment_drafts"), dict) else {}
                    draft_key = f"{asg['id']}:{user['id']}"
                    my_draft = drafts_map.get(draft_key) if (not asg_subs and not asg.get("timedMode")) else None
                    assigned_list.append({
                        **sanitized,
                        "submissionMode": "online",
                        "assignmentType": asg.get("assignmentType", "homework"),
                        "openAt": asg.get("openAt", ""),
                        "linkedPostId": asg.get("linkedPostId", ""),
                        "allowRetake": False,
                        "isNotOpen": not_open,
                        "isExpired": is_past_due(asg.get("dueAt")),
                        "exam": exam_payload,
                        "mySubmissions": asg_sub_summaries,
                        "myDraft": draft_summary(my_draft),
                    })

                stu_class = str(user.get("className", "")).strip().lower()
                users_by_id = {u["id"]: u for u in db["users"]}
                visible_posts = [
                    format_post_for_user(p, user, users_by_id)
                    for p in sorted(
                        (
                            p
                            for p in db.get("posts", [])
                            if p.get("targetAll", True)
                            or any(str(c).strip().lower() == stu_class for c in p.get("targetClasses", []))
                        ),
                        key=lambda p: (1 if p.get("pinned") else 0, p.get("createdAt", "")),
                        reverse=True,
                    )
                ]

                return self.send_json(200, {
                    "serverNow": now_iso(),
                    "user": public_user(user),
                    "assignments": assigned_list,
                    "submissions": [submission_summary(s) for s in sorted(my_subs, key=lambda x: x["submittedAt"], reverse=True)],
                    "examsById": safe_exams_by_id,
                    "posts": visible_posts,
                    "tuition": build_student_tuition_payload(user, ensure_tuition(db)),
                })

            return self.send_json(404, {"error": "API không tồn tại."})

    def do_POST(self):
        return self._safe_handle(self._do_POST)

    def _do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        if LIVE_GAME.handle_http(self, "POST", parsed):
            return
        if not path.startswith("/api/"):
            return self.send_error(404)

        try:
            body = self.read_body_json()
        except Exception as e:
            return self.send_json(400, {"error": f"Dữ liệu gửi lên không hợp lệ: {e}"})

        # Lock-free Gemini Vision AI routes (external HTTP I/O must not block LOCK!)
        if path in ("/api/admin/ai-settings/test", "/api/admin/parse-presentation", "/api/admin/parse-exam"):
            req_fmt = str(body.get("format", "")).lower().strip() if isinstance(body, dict) else ""
            if path == "/api/admin/ai-settings/test" or req_fmt == "pdf_base64":
                with LOCK:
                    db_snap = load_db()
                    auth_user, _, _ = self.get_auth_session(db_snap)
                    ai_cfg = resolve_gemini_config(db_snap)
                if not auth_user:
                    return self.send_json(401, {"error": "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."})
                if auth_user.get("role") != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền thực hiện."})

                if path == "/api/admin/ai-settings/test":
                    raw_key = str(body.get("apiKey", "")).strip() or ai_cfg["apiKey"]
                    raw_model = str(body.get("model", "")).strip() or ai_cfg["model"]
                    try:
                        res = test_gemini_connection(raw_key, raw_model)
                        return self.send_json(200, res)
                    except GeminiPdfError as ge:
                        return self.send_json(ge.http_status, {"error": str(ge), "code": ge.code})
                    except Exception as exc:
                        return self.send_json(500, {"error": f"Lỗi kiểm tra kết nối Gemini: {exc}"})

                # Parse PDF with Gemini Vision AI (shared by both Presentation Slides & Exam Bank)
                b64_pdf = str(body.get("base64Data", "")).strip()
                filename = str(body.get("filename", "")).strip()
                for_pres = path == "/api/admin/parse-presentation"
                try:
                    result = parse_pdf_with_gemini(
                        b64_pdf,
                        filename=filename,
                        api_key=ai_cfg["apiKey"],
                        model=ai_cfg["model"],
                        for_presentation=for_pres,
                    )
                    return self.send_json(200, result)
                except GeminiPdfError as ge:
                    return self.send_json(ge.http_status, {"error": str(ge), "code": ge.code})
                except Exception as exc:
                    return self.send_json(500, {"error": f"Lỗi trích xuất PDF bằng Gemini AI: {exc}"})

        # Fast, lock-free LaTeX / TikZ preview compilation for the LaTeX Question Bank
        if path == "/api/admin/latex-bank/parse-preview":
            with LOCK:
                db = load_db()
                user, _ = self.get_auth_user(db)
                if not user or user.get("role") != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền sử dụng."})
                existing_hashes = {
                    str(q.get("contentHash") or "")
                    for q in ensure_latex_bank(db).get("questions", [])
                    if isinstance(q, dict) and q.get("contentHash")
                }
            raw_tex = str((body or {}).get("latex") or "")
            compile_tikz = bool((body or {}).get("compileTikz", True))
            try:
                parsed_res = parse_latex_bank_blocks(raw_tex, compile_tikz=compile_tikz)
                for it in parsed_res.get("items", []):
                    it["isDuplicate"] = it.get("contentHash") in existing_hashes
                return self.send_json(200, parsed_res)
            except Exception as exc:
                return self.send_json(400, {"error": f"Không thể phân tích mã LaTeX: {exc}"})

        # Lock-free AI taxonomy classification (Grade / Chapter / Lesson ONLY) for Question Bank import
        if path == "/api/admin/latex-bank/classify-ai":
            with LOCK:
                db = load_db()
                user, _ = self.get_auth_user(db)
                if not user or user.get("role") != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền sử dụng."})
                ai_cfg = resolve_gemini_config(db)
            questions_in = (body or {}).get("questions") if isinstance(body, dict) else []
            curriculum_in = (body or {}).get("curriculum") if isinstance(body, dict) else {}
            fixed_in = (body or {}).get("fixed") if isinstance(body, dict) else {}
            try:
                res = classify_bank_questions_with_gemini(
                    questions_in if isinstance(questions_in, list) else [],
                    curriculum=curriculum_in if isinstance(curriculum_in, dict) else {},
                    fixed=fixed_in if isinstance(fixed_in, dict) else {},
                    api_key=ai_cfg["apiKey"],
                    model=ai_cfg["model"],
                )
                return self.send_json(200, res)
            except Exception:
                return self.send_json(
                    200,
                    {
                        "ok": False,
                        "overloaded": True,
                        "code": "GEMINI_UNAVAILABLE",
                        "message": "Gemini AI hiện đang quá tải — các ô phân loại đã tự động để trống để thầy tự chọn.",
                        "items": [],
                    },
                )

        with LOCK:
            db = load_db()

            # Login
            if path == "/api/login":
                username = str(body.get("username", "")).strip().lower()
                password = str(body.get("password", ""))
                matched = next((u for u in db["users"] if u["username"].lower() == username), None)
                if not matched or not verify_password(password, matched["passwordHash"]):
                    return self.send_json(401, {"error": "Sai tên đăng nhập hoặc mật khẩu."})
                token = secrets.token_urlsafe(32)
                sessions = load_sessions()
                sessions[token] = matched["id"]
                save_sessions(sessions)
                if matched.get("role") == "student":
                    record_student_login(db, matched)
                login_payload = {
                    "token": token,
                    "user": public_user(matched),
                    "modelsVisibilityMode": get_models_visibility_mode(db),
                    "canSwitchBackToAdmin": False,
                }
                if matched.get("role") == "admin":
                    demo_stu = next(
                        (u for u in db["users"] if u.get("role") == "student" and bool(u.get("isDemo"))),
                        None,
                    )
                    login_payload["demoStudent"] = (
                        {
                            "id": demo_stu["id"],
                            "fullName": demo_stu.get("fullName", ""),
                            "username": demo_stu.get("username", ""),
                            "className": demo_stu.get("className", ""),
                        }
                        if demo_stu
                        else None
                    )
                return self.send_json(
                    200,
                    login_payload,
                    extra_headers=[self._session_cookie_header(token)],
                )

            user, token, imp_admin_id = self.get_auth_session(db)
            if path == "/api/logout":
                if token:
                    sessions = load_sessions()
                    sessions.pop(token, None)
                    save_sessions(sessions)
                return self.send_json(200, {"ok": True}, extra_headers=[self._session_cookie_header("")])

            if not user:
                return self.send_json(401, {"error": "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."})

            # Admin -> Switch into the single marked Demo Student (works both online & local)
            if path == "/api/impersonate/demo-student":
                if user.get("role") != "admin":
                    return self.send_json(403, {"error": "Chỉ Giáo viên mới có quyền chuyển sang Học sinh Demo."})
                demo_stu = next(
                    (u for u in db["users"] if u.get("role") == "student" and bool(u.get("isDemo"))),
                    None,
                )
                if not demo_stu:
                    return self.send_json(
                        404,
                        {
                            "error": "Chưa có tài khoản Học sinh Demo. Thầy vào Tài khoản học sinh → Sửa hoặc Tạo mới 1 học sinh và tích chọn 'Đánh dấu là Học sinh Demo'."
                        },
                    )
                new_token = secrets.token_urlsafe(32)
                sessions = load_sessions()
                if token:
                    sessions.pop(token, None)
                sessions[new_token] = {"userId": demo_stu["id"], "impersonatedByAdminId": user["id"]}
                save_sessions(sessions)
                return self.send_json(
                    200,
                    {
                        "token": new_token,
                        "user": public_user(demo_stu),
                        "modelsVisibilityMode": get_models_visibility_mode(db),
                        "canSwitchBackToAdmin": True,
                    },
                    extra_headers=[self._session_cookie_header(new_token)],
                )

            # Demo Student preview -> Switch back to Admin (strictly verified by server session!)
            if path == "/api/impersonate/back-to-admin":
                if not imp_admin_id:
                    return self.send_json(403, {"error": "Phiên đăng nhập hiện tại không có quyền chuyển về Giáo viên."})
                admin_user = next(
                    (u for u in db["users"] if u["id"] == imp_admin_id and u.get("role") == "admin"),
                    None,
                )
                if not admin_user:
                    return self.send_json(403, {"error": "Không tìm thấy tài khoản Giáo viên gốc."})
                new_token = secrets.token_urlsafe(32)
                sessions = load_sessions()
                if token:
                    sessions.pop(token, None)
                sessions[new_token] = admin_user["id"]
                save_sessions(sessions)
                demo_stu = next(
                    (u for u in db["users"] if u.get("role") == "student" and bool(u.get("isDemo"))),
                    None,
                )
                return self.send_json(
                    200,
                    {
                        "token": new_token,
                        "user": public_user(admin_user),
                        "modelsVisibilityMode": get_models_visibility_mode(db),
                        "canSwitchBackToAdmin": False,
                        "demoStudent": (
                            {
                                "id": demo_stu["id"],
                                "fullName": demo_stu.get("fullName", ""),
                                "username": demo_stu.get("username", ""),
                                "className": demo_stu.get("className", ""),
                            }
                            if demo_stu
                            else None
                        ),
                    },
                    extra_headers=[self._session_cookie_header(new_token)],
                )

            # Track student click on an interactive HTML model
            if path == "/api/analytics/model-click":
                model_id = str(body.get("modelId", "")).strip()
                if user.get("role") == "student" and model_id:
                    model = STORE.get_model_by_id(model_id)
                    if model:
                        record_student_model_click(db, user, model)
                return self.send_json(200, {"ok": True})

            # Change own password
            if path == "/api/change-password":
                current_pw = str(body.get("currentPassword", ""))
                new_pw = str(body.get("newPassword", ""))
                if not verify_password(current_pw, user["passwordHash"]):
                    return self.send_json(400, {"error": "Mật khẩu hiện tại không chính xác."})
                if len(new_pw) < 4:
                    return self.send_json(400, {"error": "Mật khẩu mới phải có ít nhất 4 ký tự."})
                user["passwordHash"] = hash_password(new_pw)
                save_db(db, keys=["users"])
                return self.send_json(200, {"ok": True, "message": "Đổi mật khẩu thành công!"})

            # Sync Study Game Progress & Preserved Review Unlocks (never shrinks unlocks on reset)
            if path.startswith("/api/study-games/") and path.endswith("/progress"):
                sub = path.split("/api/study-games/", 1)[1]
                game_id = unquote(sub[:-len("/progress")].strip("/"))
                raw_games = db.get("study_games") if isinstance(db.get("study_games"), list) else []
                game = next((g for g in raw_games if isinstance(g, dict) and g.get("id") == game_id), None)
                if not game:
                    return self.send_json(404, {"error": "Không tìm thấy bài tập game."})
                qs_list = game.get("questions") if isinstance(game.get("questions"), list) else []
                valid_ids = {str(q.get("id") or "") for q in qs_list}
                uid = str(user.get("id") or "")
                prog_store = db.setdefault("study_game_progress", {})
                if not isinstance(prog_store, dict):
                    prog_store = {}
                    db["study_game_progress"] = prog_store
                pkey = f"{uid}::{game_id}"
                prev = prog_store.get(pkey) if isinstance(prog_store.get(pkey), dict) else {}
                prev_unlocked = [x for x in (prev.get("unlockedIds") or []) if str(x) in valid_ids]
                prev_solved = [x for x in (prev.get("solvedIds") or []) if str(x) in valid_ids]

                is_reset = bool(body.get("reset"))
                raw_solved = body.get("solvedIds") if isinstance(body.get("solvedIds"), list) else []
                incoming_solved = [str(x) for x in raw_solved if str(x) in valid_ids]
                raw_unlocked = body.get("unlockedIds") if isinstance(body.get("unlockedIds"), list) else []
                new_unlocked_extra = [str(x) for x in raw_unlocked if str(x) in valid_ids]

                prev_pm = prev.get("progressMap") if isinstance(prev.get("progressMap"), dict) else {}
                incoming_map = body.get("progressMap") if isinstance(body.get("progressMap"), dict) else {}

                if is_reset:
                    new_solved = []
                    new_map = {}
                    cur_idx = 0
                    cur_sec = 0
                else:
                    # Monotonic merge: never lose already-solved questions on stale/out-of-order POSTs or multi-device reopens
                    merged_map = {}
                    for k_id, prev_e in prev_pm.items():
                        sk = str(k_id)
                        if sk in valid_ids and isinstance(prev_e, dict):
                            merged_map[sk] = dict(prev_e)
                    for k_id, inc_e in incoming_map.items():
                        sk = str(k_id)
                        if sk not in valid_ids or not isinstance(inc_e, dict):
                            continue
                        pe = merged_map.get(sk)
                        if isinstance(pe, dict):
                            was_solved = bool(pe.get("solved"))
                            now_solved = bool(inc_e.get("solved"))
                            merged_entry = {**pe, **inc_e}
                            merged_entry["solved"] = was_solved or now_solved
                            if pe.get("firstScore") is not None:
                                merged_entry["firstScore"] = pe.get("firstScore")
                            merged_entry["attempts"] = max(int(pe.get("attempts") or 0), int(inc_e.get("attempts") or 0))
                            if merged_entry["solved"]:
                                merged_entry["lastFailMsg"] = ""
                            merged_map[sk] = merged_entry
                        else:
                            merged_map[sk] = dict(inc_e)
                    map_solved = [sk for sk, ent in merged_map.items() if isinstance(ent, dict) and ent.get("solved")]
                    new_solved = list(dict.fromkeys(prev_solved + incoming_solved + map_solved))
                    for sk in new_solved:
                        if sk not in merged_map:
                            merged_map[sk] = {"solved": True, "attempts": 1, "wrongChoices": [], "firstScore": None}
                        elif not merged_map[sk].get("solved"):
                            merged_map[sk]["solved"] = True
                    new_map = merged_map
                    cur_idx = max(int(prev.get("currentIndex") or 0), max(0, int(body.get("currentIndex") or 0)))
                    if len(qs_list) > 0:
                        cur_idx = min(cur_idx, len(qs_list) - 1)
                    cur_sec = max(int(prev.get("elapsedSec") or 0), max(0, int(body.get("elapsedSec") or 0)))

                # Union preserves every question ever solved — even across resets!
                merged_unlocked = list(dict.fromkeys(prev_unlocked + prev_solved + new_solved + new_unlocked_extra))
                total_q = len(qs_list)
                max_unlocked = min(total_q, max(int(prev.get("maxUnlockedCount") or 0), len(merged_unlocked)))

                # Permanently lock first-ever attempt score per question (never cleared or overwritten on reset!)
                merged_first_scores = {}
                prev_first = prev.get("firstScores") if isinstance(prev.get("firstScores"), dict) else {}
                for k_id, v_sc in prev_first.items():
                    if str(k_id) in valid_ids and v_sc is not None:
                        try:
                            merged_first_scores[str(k_id)] = float(v_sc)
                        except (TypeError, ValueError):
                            pass
                for k_id, entry in prev_pm.items():
                    sk = str(k_id)
                    if sk in valid_ids and sk not in merged_first_scores and isinstance(entry, dict) and entry.get("firstScore") is not None:
                        try:
                            merged_first_scores[sk] = float(entry.get("firstScore"))
                        except (TypeError, ValueError):
                            pass
                if not is_reset and isinstance(new_map, dict):
                    for k_id, entry in new_map.items():
                        sk = str(k_id)
                        if sk in valid_ids and sk not in merged_first_scores and isinstance(entry, dict) and entry.get("firstScore") is not None:
                            try:
                                merged_first_scores[sk] = float(entry.get("firstScore"))
                            except (TypeError, ValueError):
                                pass

                rec = {
                    "userId": uid,
                    "gameId": game_id,
                    "packId": str(game.get("packId") or ""),
                    "solvedIds": new_solved,
                    "unlockedIds": merged_unlocked,
                    "maxUnlockedCount": max_unlocked,
                    "totalCount": total_q,
                    "currentIndex": cur_idx,
                    "elapsedSec": cur_sec,
                    "progressMap": new_map,
                    "firstScores": merged_first_scores,
                    "updatedAt": now_iso(),
                }
                prog_store[pkey] = rec
                is_completed_now = bool(total_q > 0 and len(new_solved) >= total_q)
                seed_reward = None
                if is_completed_now:
                    game_score_10 = None
                    if merged_first_scores and total_q > 0:
                        try:
                            avg_acc = sum(max(0.0, min(1.0, float(v))) for v in merged_first_scores.values()) / float(total_q)
                            game_score_10 = round(avg_acc * 10.0, 2)
                        except (TypeError, ValueError):
                            game_score_10 = None
                    seed_reward = sky_garden.grant_seed_box_for_source(
                        db,
                        uid,
                        f"game:{game_id}",
                        "study_game",
                        str(game.get("title") or "Game ôn tập"),
                        score_10=game_score_10,
                    )
                save_db(db, keys=["study_game_progress", "sky_garden"] if seed_reward else ["study_game_progress"])
                return self.send_json(200, {
                    "ok": True,
                    "seedReward": seed_reward,
                    "studentProgress": {
                        "solvedIds": new_solved,
                        "solvedCount": len(new_solved),
                        "unlockedIds": merged_unlocked,
                        "unlockedCount": max_unlocked,
                        "totalCount": total_q,
                        "completed": is_completed_now,
                    },
                })

            # Student saves in-progress draft for untimed assignments (also supports POST/sendBeacon)
            if path.startswith("/api/student/assignments/") and path.endswith("/draft"):
                asg_id = path[len("/api/student/assignments/"):-len("/draft")].strip("/")
                asg = next((a for a in db["assignments"] if a["id"] == asg_id), None)
                if not asg:
                    return self.send_json(404, {"error": "Không tìm thấy bài tập được giao."})
                if asg.get("submissionMode") == "external_link" or asg.get("timedMode") or asg.get("assignmentType") == "test":
                    return self.send_json(400, {"error": "Bài này không hỗ trợ lưu tiến độ làm tiếp."})
                if user["role"] == "student":
                    if not student_matches_assignment(user, asg):
                        return self.send_json(403, {"error": "Bạn không có trong danh sách được giao bài tập này."})
                    if is_before_open(asg.get("openAt")):
                        return self.send_json(400, {"error": "Chưa đến thời gian mở đề."})
                    if is_past_due(asg.get("dueAt")):
                        return self.send_json(400, {"error": "Bài tập đã quá hạn nộp."})
                    existing = [s for s in db["submissions"] if s["assignmentId"] == asg_id and s["studentId"] == user["id"]]
                    if existing and not asg.get("allowRetake", False):
                        return self.send_json(400, {"error": "Bạn đã nộp bài này rồi."})
                drafts_map = db.get("assignment_drafts")
                if not isinstance(drafts_map, dict):
                    drafts_map = {}
                    db["assignment_drafts"] = drafts_map
                draft_key = f"{asg_id}:{user['id']}"
                raw_answers = body.get("answers") if isinstance(body.get("answers"), dict) else {}
                raw_flagged = body.get("flagged") if isinstance(body.get("flagged"), list) else []
                p4_imgs = _extract_part4_images(raw_answers, max_images=2)
                draft_rec = {
                    "assignmentId": asg_id,
                    "studentId": user["id"],
                    "answers": {
                        "part1": raw_answers.get("part1") if isinstance(raw_answers.get("part1"), dict) else {},
                        "part2": raw_answers.get("part2") if isinstance(raw_answers.get("part2"), dict) else {},
                        "part3": raw_answers.get("part3") if isinstance(raw_answers.get("part3"), dict) else {},
                        "part4Image": p4_imgs[0] if p4_imgs else "",
                        "part4Images": p4_imgs,
                    },
                    "flagged": [str(x) for x in raw_flagged][:200],
                    "answeredCount": max(0, int(body.get("answeredCount") or 0)),
                    "totalCount": max(0, int(body.get("totalCount") or 0)),
                    "elapsedSeconds": max(0, int(body.get("elapsedSeconds") or 0)),
                    "examSnapshot": body.get("examSnapshot") if isinstance(body.get("examSnapshot"), dict) else None,
                    "updatedAt": now_iso(),
                }
                drafts_map[draft_key] = draft_rec
                save_db(db, keys=["assignment_drafts"])
                return self.send_json(200, {"ok": True, "draft": draft_rec})

            # Student submits exam (with automatic Gemini 4 Hydrogen AI grading for Part IV essay photo)
            if path == "/api/student/submissions":
                asg_id = str(body.get("assignmentId", ""))
                asg = next((a for a in db["assignments"] if a["id"] == asg_id), None)
                if not asg:
                    return self.send_json(404, {"error": "Không tìm thấy bài tập được giao."})
                if user["role"] == "student":
                    is_mine = student_matches_assignment(user, asg)
                    if not is_mine:
                        return self.send_json(403, {"error": "Bạn không có trong danh sách được giao bài tập này."})
                    if is_before_open(asg.get("openAt")):
                        return self.send_json(400, {"error": "Chưa đến thời gian mở đề."})
                    if is_past_due(asg.get("dueAt")):
                        return self.send_json(400, {"error": "Bài tập đã quá hạn nộp."})
                    existing = [s for s in db["submissions"] if s["assignmentId"] == asg_id and s["studentId"] == user["id"]]
                    if existing and not asg.get("allowRetake", False):
                        return self.send_json(400, {"error": "Bạn đã nộp bài này rồi (không cho phép làm lại)."})

                exam_ref = next((e for e in db.get("exams", []) if e.get("id") == asg.get("examId")), None)
                effective_exam = body.get("examSnapshot") if isinstance(body.get("examSnapshot"), dict) else exam_ref
                answers_in = body.get("answers") if isinstance(body.get("answers"), dict) else {"part1": {}, "part2": {}, "part3": {}}
                res_obj = body.get("result") if isinstance(body.get("result"), dict) else {}

                p4_questions = (effective_exam.get("part4") if isinstance(effective_exam, dict) else None) or []
                p4_imgs = _extract_part4_images(answers_in, max_images=2)
                answers_in["part4Images"] = p4_imgs
                answers_in["part4Image"] = p4_imgs[0] if p4_imgs else ""
                essay_warning = ""
                if p4_questions:
                    def_p4_pts = float((effective_exam.get("scoring") or {}).get("part4PerQuestion") or 1.0) if isinstance(effective_exam, dict) else 1.0
                    p4_max_calc = round(sum(float(q.get("maxPoints") or def_p4_pts or 1.0) for q in p4_questions if isinstance(q, dict)), 2)
                    if p4_imgs:
                        ai_cfg = resolve_gemini_config(db)
                        try:
                            p4_res = grade_part4_essay_with_gemini(
                                p4_questions,
                                p4_imgs,
                                api_key=ai_cfg["apiKey"],
                                preferred_model="gemini-4-hydrogen",
                                default_points_per_q=def_p4_pts,
                            )
                        except GeminiPdfError as gerr:
                            essay_warning = gerr.args[0] if gerr.args else "Không thể chấm Phần IV bằng AI lúc này."
                            p4_res = {
                                "score": 0.0,
                                "max": p4_max_calc,
                                "total": len(p4_questions),
                                "gradedByAi": False,
                                "modelUsed": "",
                                "status": "pending_ai",
                                "error": essay_warning,
                                "overallNote": essay_warning,
                                "details": [
                                    {
                                        "id": str(q.get("id") or f"p4-{i}"),
                                        "percent": 0,
                                        "earned": 0.0,
                                        "max": round(float(q.get("maxPoints") or def_p4_pts or 1.0), 2),
                                        "studentSummary": "",
                                        "feedback": "Chờ AI chấm lại.",
                                    }
                                    for i, q in enumerate(p4_questions, start=1)
                                    if isinstance(q, dict)
                                ],
                            }
                    else:
                        p4_res = {
                            "score": 0.0,
                            "max": p4_max_calc,
                            "total": len(p4_questions),
                            "gradedByAi": False,
                            "modelUsed": "",
                            "status": "no_image",
                            "overallNote": "Học sinh chưa tải ảnh bài làm Phần IV.",
                            "details": [
                                {
                                    "id": str(q.get("id") or f"p4-{i}"),
                                    "percent": 0,
                                    "earned": 0.0,
                                    "max": round(float(q.get("maxPoints") or def_p4_pts or 1.0), 2),
                                    "studentSummary": "",
                                    "feedback": "Chưa tải ảnh bài làm Phần IV.",
                                }
                                for i, q in enumerate(p4_questions, start=1)
                                if isinstance(q, dict)
                            ],
                        }
                    res_obj["part4"] = p4_res
                    p1_s = float((res_obj.get("part1") or {}).get("score") or 0)
                    p2_s = float((res_obj.get("part2") or {}).get("score") or 0)
                    p3_s = float((res_obj.get("part3") or {}).get("score") or 0)
                    p4_s = float(p4_res.get("score") or 0)
                    p1_m = float((res_obj.get("part1") or {}).get("max") or 0)
                    p2_m = float((res_obj.get("part2") or {}).get("max") or 0)
                    p3_m = float((res_obj.get("part3") or {}).get("max") or 0)
                    p4_m = float(p4_res.get("max") or 0)
                    new_tot = round(p1_s + p2_s + p3_s + p4_s, 2)
                    new_max = round(p1_m + p2_m + p3_m + p4_m, 2)
                    res_obj["totalScore"] = new_tot
                    res_obj["maxScore"] = new_max
                    res_obj["percent"] = round((new_tot / new_max) * 100) if new_max > 0 else 0

                sub = {
                    "id": gen_id("sub"),
                    "assignmentId": asg_id,
                    "assignmentTitle": asg["title"],
                    "decorTheme": str(asg.get("decorTheme") or ""),
                    "examId": asg["examId"],
                    "studentId": user["id"],
                    "studentUsername": user["username"],
                    "studentName": user["fullName"],
                    "studentClass": user.get("className", ""),
                    "studentCode": user.get("studentCode", ""),
                    "answers": answers_in,
                    "result": res_obj,
                    "examSnapshot": body.get("examSnapshot"),
                    "elapsedSeconds": int(body.get("elapsedSeconds", 0)),
                    "submittedAt": now_iso(),
                }
                db["submissions"].insert(0, sub)
                draft_removed = False
                if isinstance(db.get("assignment_drafts"), dict):
                    draft_removed = db["assignment_drafts"].pop(f"{asg_id}:{user['id']}", None) is not None
                asg_type = str(asg.get("assignmentType") or "homework")
                raw_score = res_obj.get("totalScore")
                raw_max = res_obj.get("maxScore") or 10
                score_10 = None
                try:
                    if raw_score is not None and float(raw_max) > 0:
                        score_10 = (float(raw_score) / float(raw_max)) * 10.0
                except (TypeError, ValueError):
                    score_10 = None
                seed_reward = sky_garden.grant_seed_box_for_source(
                    db,
                    user["id"],
                    f"asg:{asg_id}",
                    asg_type,
                    str(asg.get("title") or "Bài kiểm tra"),
                    score_10=score_10,
                )
                save_keys = ["submissions"]
                if draft_removed:
                    save_keys.append("assignment_drafts")
                if seed_reward:
                    save_keys.append("sky_garden")

                # Notify teacher (Admin ONLY) whenever a student completes & submits an exam
                admin_ntf = None
                if user.get("role") == "student":
                    stu_name = str(user.get("fullName") or user.get("username") or "Học sinh").strip()
                    stu_cls = str(user.get("className") or "").strip()
                    score_str = _format_score_vn_text(res_obj.get("totalScore") or 0)
                    max_str = _format_score_vn_text(res_obj.get("maxScore") or 10)
                    ntf_title = f"{stu_name}{f' ({stu_cls})' if stu_cls else ''} vừa nộp bài"
                    ntf_body = f"{asg['title']} • Điểm: {score_str}/{max_str}"
                    if essay_warning:
                        ntf_body += " (Tự luận chờ chấm lại)"
                    now_s = now_iso()
                    admin_ntf = {
                        "id": gen_id("ntf"),
                        "audience": "admin",
                        "type": "submission",
                        "title": ntf_title,
                        "body": ntf_body,
                        "targetAll": False,
                        "targetClasses": [],
                        "onlyUnsubmitted": False,
                        "onlyUnpaid": False,
                        "tuitionMonth": "",
                        "linkedPostId": "",
                        "linkedAssignmentId": asg_id,
                        "linkedSubmissionId": sub["id"],
                        "assignmentTitle": asg["title"],
                        "studentId": user["id"],
                        "studentName": stu_name,
                        "status": "sent",
                        "scheduledAt": "",
                        "sentAt": now_s,
                        "pushCount": 1,
                        "readBy": [],
                        "createdAt": now_s,
                        "updatedAt": now_s,
                    }
                    ntfs_list = ensure_notifications(db)
                    ntfs_list.insert(0, admin_ntf)
                    # Keep at most 150 admin submission alerts to prevent unbounded growth
                    admin_seen = 0
                    trimmed = []
                    for item in ntfs_list:
                        if isinstance(item, dict) and item.get("audience") == "admin" and item.get("type") == "submission":
                            admin_seen += 1
                            if admin_seen > 150:
                                continue
                        trimmed.append(item)
                    db["notifications"] = trimmed
                    save_keys.append("notifications")

                save_db(db, keys=save_keys)
                if admin_ntf is not None:
                    try:
                        trigger_webpush_for_admin_notification(admin_ntf, db, sync=False)
                    except Exception:
                        pass
                return self.send_json(201, {"submission": sub, "seedReward": seed_reward, "essayWarning": essay_warning})

            # Preview / Standalone AI Essay Grading (Admin test preview)
            if path == "/api/exams/grade-essay":
                if user.get("role") != "admin":
                    return self.send_json(403, {"error": "Chỉ giáo viên mới có quyền chấm thử tự luận."})
                p4_qs = body.get("part4") if isinstance(body.get("part4"), list) else []
                p4_imgs = _extract_part4_images(body, max_images=2)
                ai_cfg = resolve_gemini_config(db)
                try:
                    p4_res = grade_part4_essay_with_gemini(
                        p4_qs,
                        p4_imgs,
                        api_key=ai_cfg["apiKey"],
                        preferred_model="gemini-4-hydrogen",
                    )
                    return self.send_json(200, {"part4": p4_res})
                except GeminiPdfError as gerr:
                    return self.send_json(gerr.http_status, {"error": str(gerr), "code": gerr.code})

            # Re-grade Part IV Essay on an existing submission (Admin or owner if pending_ai)
            if path.startswith("/api/submissions/") and path.endswith("/grade-essay"):
                sub_id = path[len("/api/submissions/"):-len("/grade-essay")].strip("/")
                sub = next((s for s in db.get("submissions", []) if s.get("id") == sub_id), None)
                if not sub:
                    return self.send_json(404, {"error": "Không tìm thấy bài nộp."})
                is_owner_sub = str(sub.get("studentId") or "") == str(user.get("id") or "")
                if user.get("role") != "admin" and not is_owner_sub:
                    return self.send_json(403, {"error": "Không có quyền chấm lại bài nộp này."})
                exam_live = next((e for e in db.get("exams", []) if e.get("id") == sub.get("examId")), None)
                exam_snap = sub.get("examSnapshot") if isinstance(sub.get("examSnapshot"), dict) else None
                exam_ref = exam_snap or exam_live
                p4_qs = (exam_ref.get("part4") if isinstance(exam_ref, dict) else None) or []
                # Always sync latest maxPoints from live exam so updated Part IV point weights apply on re-grade
                if isinstance(exam_live, dict) and isinstance(exam_live.get("part4"), list) and p4_qs:
                    live_p4_by_id = {
                        str(q.get("id") or ""): q
                        for q in exam_live["part4"]
                        if isinstance(q, dict) and q.get("id")
                    }
                    def_live_p4 = float((exam_live.get("scoring") or {}).get("part4PerQuestion") or 1.0)
                    synced_p4_qs = []
                    for i, q in enumerate(p4_qs):
                        if not isinstance(q, dict):
                            continue
                        lq = live_p4_by_id.get(str(q.get("id") or "")) or (
                            exam_live["part4"][i] if i < len(exam_live["part4"]) and isinstance(exam_live["part4"][i], dict) else None
                        )
                        q_copy = dict(q)
                        if lq:
                            q_copy["maxPoints"] = round(float(lq.get("maxPoints") or def_live_p4 or 1.0), 2)
                        synced_p4_qs.append(q_copy)
                    p4_qs = synced_p4_qs
                    if isinstance(exam_snap, dict):
                        exam_snap["part4"] = synced_p4_qs
                p4_imgs = _extract_part4_images(sub.get("answers"), max_images=2)
                if not p4_qs:
                    return self.send_json(400, {"error": "Đề thi này không có câu tự luận Phần IV."})
                if not p4_imgs:
                    return self.send_json(400, {"error": "Bài nộp này chưa có ảnh Phần IV để chấm."})
                ai_cfg = resolve_gemini_config(db)
                try:
                    p4_res = grade_part4_essay_with_gemini(
                        p4_qs,
                        p4_imgs,
                        api_key=ai_cfg["apiKey"],
                        preferred_model="gemini-4-hydrogen",
                    )
                except GeminiPdfError as gerr:
                    return self.send_json(gerr.http_status, {"error": str(gerr), "code": gerr.code})
                res_obj = sub.setdefault("result", {})
                res_obj["part4"] = p4_res
                p1_s = float((res_obj.get("part1") or {}).get("score") or 0)
                p2_s = float((res_obj.get("part2") or {}).get("score") or 0)
                p3_s = float((res_obj.get("part3") or {}).get("score") or 0)
                p4_s = float(p4_res.get("score") or 0)
                p1_m = float((res_obj.get("part1") or {}).get("max") or 0)
                p2_m = float((res_obj.get("part2") or {}).get("max") or 0)
                p3_m = float((res_obj.get("part3") or {}).get("max") or 0)
                p4_m = float(p4_res.get("max") or 0)
                new_tot = round(p1_s + p2_s + p3_s + p4_s, 2)
                new_max = round(p1_m + p2_m + p3_m + p4_m, 2)
                res_obj["totalScore"] = new_tot
                res_obj["maxScore"] = new_max
                res_obj["percent"] = round((new_tot / new_max) * 100) if new_max > 0 else 0
                save_db(db, keys=["submissions"])
                return self.send_json(200, {"submission": sub})

            # Sky Garden 3D — POST Actions
            if path == "/api/sky-garden/open-box":
                box_id = str(body.get("boxId") or "").strip() or None
                opened, err = sky_garden.open_seed_box(db, user["id"], box_id)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "opened": opened,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/plant":
                try:
                    slot_idx = int(body.get("slotIndex", -1))
                except (TypeError, ValueError):
                    slot_idx = -1
                species_id = str(body.get("speciesId") or "").strip()
                pot, err = sky_garden.plant_seed(db, user["id"], slot_idx, species_id)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "pot": pot,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/water":
                try:
                    slot_idx = int(body.get("slotIndex", -1))
                except (TypeError, ValueError):
                    slot_idx = -1
                bypass_cd = bool(body.get("adminFastForward")) and user.get("role") == "admin"
                result, err = sky_garden.water_slot(db, user["id"], slot_idx, bypass_cooldown=bypass_cd)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/harvest":
                try:
                    slot_idx = int(body.get("slotIndex", -1))
                except (TypeError, ValueError):
                    slot_idx = -1
                result, err = sky_garden.harvest_slot(db, user["id"], slot_idx)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/steal":
                owner_uid = str(body.get("ownerUserId") or "").strip()
                try:
                    slot_idx = int(body.get("slotIndex", -1))
                except (TypeError, ValueError):
                    slot_idx = -1
                owner_u = next((u for u in db.get("users", []) if isinstance(u, dict) and str(u.get("id") or "") == owner_uid), None)
                if not owner_u:
                    return self.send_json(404, {"error": "Không tìm thấy chủ vườn này."})
                result, err = sky_garden.steal_from_slot(db, user, owner_u, slot_idx)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, owner_u, user),
                })

            if path == "/api/sky-garden/unlock-slot":
                result, err = sky_garden.unlock_next_slot(db, user["id"])
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/clear-slot":
                try:
                    slot_idx = int(body.get("slotIndex", -1))
                except (TypeError, ValueError):
                    slot_idx = -1
                result, err = sky_garden.clear_or_store_slot(db, user["id"], slot_idx)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/read-thefts":
                g, _ = sky_garden.get_or_create_garden(db, user["id"])
                if g.get("unreadThefts"):
                    g["unreadThefts"] = 0
                    save_db(db, keys=["sky_garden"])
                return self.send_json(200, {"ok": True})

            if path == "/api/sky-garden/rename":
                raw_name = body.get("gardenName") if isinstance(body, dict) else ""
                result, err = sky_garden.rename_garden(db, user["id"], raw_name)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/customize":
                result, err = sky_garden.update_customization(db, user["id"], body if isinstance(body, dict) else {})
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/swap-slots":
                try:
                    slot_a = int(body.get("slotA", -1))
                    slot_b = int(body.get("slotB", -1))
                except (TypeError, ValueError):
                    slot_a, slot_b = -1, -1
                result, err = sky_garden.swap_slots(db, user["id"], slot_a, slot_b)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/sabotage":
                owner_uid = str(body.get("ownerUserId") or "").strip()
                try:
                    slot_idx = int(body.get("slotIndex", -1))
                except (TypeError, ValueError):
                    slot_idx = -1
                owner_u = next((u for u in db.get("users") or [] if isinstance(u, dict) and str(u.get("id") or "") == owner_uid), None)
                if not owner_u:
                    return self.send_json(404, {"error": "Không tìm thấy chủ vườn này."})
                result, err = sky_garden.sabotage_slot(db, user, owner_u, slot_idx)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, owner_u, user),
                })

            if path == "/api/sky-garden/clean-slot":
                try:
                    slot_idx = int(body.get("slotIndex", -1))
                except (TypeError, ValueError):
                    slot_idx = -1
                result, err = sky_garden.clean_slot_sabotage(db, user["id"], slot_idx)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/prank-house":
                owner_uid = str(body.get("ownerUserId") or "").strip()
                prank_kind = str(body.get("kind") or "paint").strip()
                owner_u = next((u for u in db.get("users") or [] if isinstance(u, dict) and str(u.get("id") or "") == owner_uid), None)
                if not owner_u:
                    return self.send_json(404, {"error": "Không tìm thấy chủ vườn này."})
                result, err = sky_garden.prank_house(db, user, owner_u, prank_kind)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, owner_u, user),
                })

            if path == "/api/sky-garden/clean-house":
                result, err = sky_garden.clean_house_prank(db, user["id"])
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/house/interior":
                result, err = sky_garden.update_house_interior(db, user["id"], body if isinstance(body, dict) else {})
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/house/craft":
                recipe = str(body.get("recipe") or "").strip() if isinstance(body, dict) else ""
                result, err = sky_garden.craft_house_item(db, user["id"], recipe)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/house/use-item":
                item_type = str(body.get("itemType") or "").strip() if isinstance(body, dict) else ""
                try:
                    slot_idx = int(body.get("slotIndex"))
                except (TypeError, ValueError):
                    return self.send_json(400, {"error": "Ô trồng không hợp lệ."})
                result, err = sky_garden.use_house_item_on_slot(db, user["id"], item_type, slot_idx)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/house/guestbook":
                owner_uid = str((body or {}).get("ownerUserId") or user["id"]).strip()
                owner_u = next((u for u in db.get("users") or [] if isinstance(u, dict) and str(u.get("id") or "") == owner_uid), None)
                if not owner_u:
                    return self.send_json(404, {"error": "Không tìm thấy chủ nhà này."})
                result, err = sky_garden.manage_house_guestbook(db, user, owner_u, body if isinstance(body, dict) else {})
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, owner_u, user),
                })

            if path == "/api/sky-garden/house/study/start":
                try:
                    dur = int((body or {}).get("durationMin") or 25)
                except (TypeError, ValueError):
                    dur = 25
                result, err = sky_garden.start_house_study(db, user["id"], dur)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/sky-garden/house/study/complete":
                try:
                    dur = int((body or {}).get("durationMin") or 25)
                except (TypeError, ValueError):
                    dur = 25
                result, err = sky_garden.complete_house_study(db, user["id"], dur)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {
                    "result": result,
                    "garden": sky_garden.serialize_garden_view(db, user, user),
                })

            if path == "/api/admin/sky-garden/grant":
                if user.get("role") != "admin":
                    return self.send_json(403, {"error": "Chỉ giáo viên mới có quyền tặng hạt giống."})
                target_uid = str(body.get("userId") or "").strip()
                species_id = str(body.get("speciesId") or "").strip() or None
                min_rarity = str(body.get("minRarity") or "").strip() or None
                try:
                    cnt = int(body.get("count") or 1)
                except (TypeError, ValueError):
                    cnt = 1
                note = str(body.get("note") or "").strip()
                granted, err = sky_garden.admin_grant_seed(db, target_uid, species_id, min_rarity, cnt, note)
                if err:
                    return self.send_json(400, {"error": err})
                save_db(db, keys=["sky_garden"])
                return self.send_json(200, {"granted": granted})

            # Toggle Like on a Classroom Newsfeed Post (Admin or eligible Student)
            if path.startswith("/api/posts/") and path.endswith("/like"):
                post_id = path[len("/api/posts/"):-len("/like")].strip("/")
                post = next((p for p in db.get("posts", []) if p["id"] == post_id), None)
                if not post:
                    return self.send_json(404, {"error": "Không tìm thấy bài viết."})
                if user.get("role") != "admin":
                    stu_class = str(user.get("className", "")).strip().lower()
                    allowed = post.get("targetAll", True) or any(
                        str(c).strip().lower() == stu_class for c in post.get("targetClasses", [])
                    )
                    if not allowed:
                        return self.send_json(403, {"error": "Bạn không có quyền tương tác với bài viết này."})
                raw_likes = post.get("likes")
                if not isinstance(raw_likes, list):
                    raw_likes = []
                uid = user["id"]
                existing_idx = next(
                    (
                        i
                        for i, x in enumerate(raw_likes)
                        if (x == uid) or (isinstance(x, dict) and x.get("userId") == uid)
                    ),
                    -1,
                )
                if existing_idx >= 0:
                    raw_likes.pop(existing_idx)
                else:
                    raw_likes.append({"userId": uid, "at": now_iso()})
                post["likes"] = raw_likes
                save_db(db, keys=["posts"])
                users_by_id = {u["id"]: u for u in db["users"]}
                return self.send_json(200, {"post": format_post_for_user(post, user, users_by_id)})

            # Mark notification(s) as read (Student or Admin inbox)
            if path == "/api/student/notifications/read":
                ntfs = ensure_notifications(db)
                uid = user["id"]
                is_admin_user = user.get("role") == "admin"
                mark_all = bool(body.get("all"))
                target_id = str(body.get("id") or "").strip()
                changed = False
                for n in ntfs:
                    if not isinstance(n, dict) or n.get("status") != "sent":
                        continue
                    if mark_all or (target_id and n.get("id") == target_id):
                        matched = (
                            n.get("audience") == "admin"
                            if is_admin_user
                            else is_student_targeted_by_notification(n, user, db)
                        )
                        if matched:
                            rb = n.setdefault("readBy", [])
                            if uid not in rb:
                                rb.append(uid)
                                changed = True
                if changed:
                    save_db(db, keys=["notifications"])
                if is_admin_user:
                    return self.send_json(200, format_notifications_for_admin_inbox(user, db))
                return self.send_json(200, format_notifications_for_student(user, db))

            # Student registers / removes browser Web Push subscription
            if path == "/api/student/push-subscribe":
                sub_obj = body.get("subscription") if isinstance(body, dict) and "subscription" in body else body
                rec = upsert_push_subscription(
                    db,
                    user["id"],
                    sub_obj,
                    user_agent=self.headers.get("User-Agent", ""),
                )
                if not rec:
                    return self.send_json(400, {"error": "Dữ liệu đăng ký thông báo đẩy không hợp lệ."})
                save_db(db, keys=["push_subscriptions"])
                return self.send_json(200, {"ok": True, "pushStats": get_push_stats(db)})

            if path == "/api/student/push-unsubscribe":
                ep = str(body.get("endpoint") or "").strip() if isinstance(body, dict) else ""
                if remove_push_subscription(db, ep, student_id=user["id"]):
                    save_db(db, keys=["push_subscriptions"])
                return self.send_json(200, {"ok": True})

            # Student self-test Web Push on current device (returns exact APNs/FCM delivery report)
            if path == "/api/student/push-test":
                subs = [s for s in ensure_push_subscriptions(db) if isinstance(s, dict) and s.get("studentId") == user["id"]]
                if not subs:
                    return self.send_json(400, {"error": "Thiết bị này chưa đăng ký nhận thông báo đẩy."})
                vapid_cfg = ensure_vapid_config(db, save_settings_cb=lambda: save_db(db, keys=["settings"]))
                test_ntf = {
                    "id": gen_id("test"),
                    "type": "manual",
                    "title": "Kiểm tra thông báo đẩy",
                    "body": "Kết nối thành công! Điện thoại này sẽ nhận thông báo kể cả khi tắt app.",
                    "pushCount": 1,
                }

                def _prune_test(stale_eps: list[str]):
                    removed = False
                    for ep in stale_eps:
                        if remove_push_subscription(db, ep):
                            removed = True
                    if removed:
                        save_db(db, keys=["push_subscriptions"])

                report = dispatch_webpush(
                    notification=test_ntf,
                    target_subs=subs,
                    unread_by_student={user["id"]: 1},
                    vapid_cfg=vapid_cfg,
                    on_prune_endpoints=_prune_test,
                    sync=True,
                )
                return self.send_json(200, {"ok": report["delivered"] > 0, "pushReport": report})

            # Admin-only POST routes
            if user["role"] != "admin":
                return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền thực hiện."})

            # Immediately push monthly tuition reminder using saved/custom template
            if path == "/api/admin/notifications/push-tuition-now":
                ns = ensure_notification_settings(db)
                tr = ns["tuitionReminder"]
                now = now_vn()
                cur_month = now.strftime("%Y-%m")
                ctx = {"month": str(now.month), "year": str(now.year)}
                raw_title = str(body.get("title") or tr["title"]).strip()
                raw_body = str(body.get("body") if "body" in body else tr["body"]).strip()
                only_unpaid = bool(body.get("onlyUnpaid", tr.get("onlyUnpaid", True)))
                now_s = now_iso()
                tuition_ntf = {
                    "id": gen_id("ntf"),
                    "type": "tuition",
                    "title": render_notification_template(raw_title, ctx) or f"Nhắc đóng học phí tháng {now.month}",
                    "body": render_notification_template(raw_body, ctx),
                    "targetAll": True,
                    "targetClasses": [],
                    "onlyUnsubmitted": False,
                    "onlyUnpaid": only_unpaid,
                    "tuitionMonth": cur_month,
                    "linkedPostId": "",
                    "linkedAssignmentId": "",
                    "status": "sent",
                    "scheduledAt": "",
                    "sentAt": now_s,
                    "pushCount": 1,
                    "readBy": [],
                    "createdAt": now_s,
                    "updatedAt": now_s,
                }
                ensure_notifications(db).insert(0, tuition_ntf)
                save_db(db, keys=["notifications"])
                push_report = trigger_webpush_for_notification(tuition_ntf, db, sync=True)
                return self.send_json(201, {
                    "notification": format_notification_for_admin(tuition_ntf, db),
                    "pushReport": push_report,
                })

            # Create Notification (Admin: instant push / scheduled / draft)
            if path == "/api/admin/notifications":
                linked_asg_id = str(body.get("linkedAssignmentId") or "").strip()
                asg_obj = next((a for a in db.get("assignments", []) if a.get("id") == linked_asg_id), None) if linked_asg_id else None
                ntf, err = build_notification_record(
                    body,
                    asg_due_at=asg_obj.get("dueAt", "") if asg_obj else "",
                )
                if err:
                    return self.send_json(400, {"error": err})
                ensure_notifications(db).insert(0, ntf)
                save_db(db, keys=["notifications"])
                push_report = trigger_webpush_for_notification(ntf, db, sync=True) if ntf.get("status") == "sent" else None
                return self.send_json(201, {
                    "notification": format_notification_for_admin(ntf, db),
                    "pushReport": push_report,
                })

            # Manually Push Notification now (works on draft, scheduled, or resend on sent)
            if path.startswith("/api/admin/notifications/") and path.endswith("/push"):
                ntf_id = path[len("/api/admin/notifications/"):-len("/push")].strip("/")
                ntf = next((n for n in ensure_notifications(db) if n.get("id") == ntf_id), None)
                if not ntf:
                    return self.send_json(404, {"error": "Không tìm thấy thông báo."})
                ntf["status"] = "sent"
                ntf["sentAt"] = now_iso()
                ntf["scheduledAt"] = ""
                ntf["updatedAt"] = now_iso()
                ntf["pushCount"] = int(ntf.get("pushCount") or 0) + 1
                if bool(body.get("resetRead")):
                    ntf["readBy"] = []
                save_db(db, keys=["notifications"])
                push_report = trigger_webpush_for_notification(ntf, db, sync=True)
                return self.send_json(200, {
                    "notification": format_notification_for_admin(ntf, db),
                    "pushReport": push_report,
                })

            # Save Gemini AI settings (API key & model) to db['settings'] (synced to Supabase Cloud / local)
            if path == "/api/admin/ai-settings":
                if not isinstance(db.get("settings"), dict):
                    db["settings"] = {}
                if bool(body.get("clearKey")):
                    db["settings"].pop("geminiApiKey", None)
                else:
                    new_key = str(body.get("apiKey", "")).strip()
                    if new_key:
                        db["settings"]["geminiApiKey"] = new_key
                new_model = str(body.get("model", "")).strip()
                if new_model:
                    db["settings"]["geminiModel"] = new_model
                elif not db["settings"].get("geminiModel"):
                    db["settings"]["geminiModel"] = DEFAULT_GEMINI_MODEL
                save_db(db, keys=["settings"])
                cfg = resolve_gemini_config(db)
                return self.send_json(
                    200,
                    {
                        "configured": cfg["configured"],
                        "source": cfg["source"],
                        "maskedKey": cfg["maskedKey"],
                        "model": cfg["model"],
                        "availableModels": cfg["availableModels"],
                    },
                )

            # Parse Lecture Presentation Deck (Word .docx, PDF text, or LaTeX .tex -> Part I/II/III/IV slides)
            if path == "/api/admin/parse-presentation":
                fmt = str(body.get("format", "docx")).lower().strip()
                filename = str(body.get("filename", "")).strip()
                try:
                    if fmt == "docx":
                        b64 = str(body.get("base64Data", ""))
                        if not b64:
                            raise ValueError("Thiếu dữ liệu file Word (.docx).")
                        result = parse_presentation_source("docx_base64", b64, filename=filename)
                    elif fmt == "latex":
                        result = parse_presentation_source("latex", str(body.get("content", "")), filename=filename)
                    else:
                        result = parse_presentation_source("pdf", str(body.get("content", "")), filename=filename)
                    return self.send_json(200, result)
                except Exception as e:
                    return self.send_json(400, {"error": str(e)})

            # Compile LaTeX TikZ diagrams inside a `/on-tap` lesson or grades payload (Admin only)
            if path == "/api/admin/review-curriculum/compile-tikz":
                try:
                    if isinstance(body.get("lesson"), dict):
                        target = body["lesson"]
                        compiled, tikz_warnings, pending_pdfs, batch_pdf = compile_tikz_in_review_obj(target)
                        return self.send_json(
                            200,
                            {
                                "ok": True,
                                "lesson": compiled,
                                "warnings": tikz_warnings,
                                "pendingTikzPdfs": pending_pdfs,
                                "pendingTikzBatchPdf": batch_pdf,
                            },
                        )
                    if isinstance(body.get("grades"), list):
                        target = body["grades"]
                        compiled, tikz_warnings, pending_pdfs, batch_pdf = compile_tikz_in_review_obj(target)
                        return self.send_json(
                            200,
                            {
                                "ok": True,
                                "grades": compiled,
                                "warnings": tikz_warnings,
                                "pendingTikzPdfs": pending_pdfs,
                                "pendingTikzBatchPdf": batch_pdf,
                            },
                        )
                    return self.send_json(400, {"error": "Thiếu dữ liệu bài học để biên dịch TikZ."})
                except Exception as exc:
                    return self.send_json(400, {"error": f"Lỗi biên dịch hình TikZ: {exc}"})

            # Parse Exam from LaTeX (ex_test), Word (.docx), or PDF text
            if path.startswith("/api/admin/study-games/") and path.endswith("/stats"):
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập."})
                sub = path.split("/api/admin/study-games/", 1)[1]
                game_id = unquote(sub[:-len("/stats")].strip("/"))
                raw_games = db.get("study_games") if isinstance(db.get("study_games"), list) else []
                game = next((g for g in raw_games if isinstance(g, dict) and g.get("id") == game_id), None)
                if not game:
                    return self.send_json(404, {"error": "Không tìm thấy bài tập game."})
                analytics_g = build_study_game_analytics(db, game)
                qs_list = game.get("questions") if isinstance(game.get("questions"), list) else []
                return self.send_json(200, {
                    "game": {
                        "id": game_id,
                        "title": game.get("title") or "",
                        "grade": game.get("grade") or "",
                        "chapter": game.get("chapter") or "",
                        "shellId": game.get("shellId") or "temple",
                        "counts": {
                            "mcq": sum(1 for q in qs_list if q.get("type") == "mcq"),
                            "true_false": sum(1 for q in qs_list if q.get("type") == "true_false"),
                            "short_answer": sum(1 for q in qs_list if q.get("type") == "short_answer"),
                            "total": len(qs_list),
                        },
                    },
                    **analytics_g,
                })

            if path == "/api/admin/omr/exams":
                title = str(body.get("title") or "").strip()[:120]
                if not title:
                    return self.send_json(400, {"error": "Vui lòng nhập tên bài kiểm tra."})
                template_id = str(body.get("templateId") or "bgd2025_3d").strip()
                if template_id not in ("bgd2025_3d", "bgd2025_4d"):
                    template_id = "bgd2025_3d"
                preset_id = str(body.get("presetId") or "tn").strip()
                now = now_iso()
                new_exam = {
                    "id": f"omr-{uuid.uuid4().hex[:8]}",
                    "title": title,
                    "className": str(body.get("className") or "").strip()[:60],
                    "templateId": template_id,
                    "presetId": preset_id,
                    "structure": sanitize_omr_structure(body.get("structure")),
                    "answerKeys": sanitize_omr_answer_keys(body.get("answerKeys")),
                    "sheets": [],
                    "createdAt": now,
                    "updatedAt": now,
                }
                exams_list = ensure_omr_exams(db)
                exams_list.insert(0, new_exam)
                save_db(db, keys=["omr_exams"])
                return self.send_json(201, {"exam": new_exam, "summary": omr_exam_summary(new_exam)})

            if path.startswith("/api/admin/omr/exams/") and path.endswith("/import-excel"):
                exam_id = urllib.parse.unquote(path[len("/api/admin/omr/exams/") : -len("/import-excel")]).strip("/")
                exams_list = ensure_omr_exams(db)
                target = next((e for e in exams_list if e.get("id") == exam_id), None)
                if not target:
                    return self.send_json(404, {"error": "Không tìm thấy bài chấm phiếu."})
                b64 = str(body.get("dataBase64") or "").strip()
                fname = str(body.get("filename") or "dap-an.xlsx").strip()
                if not b64:
                    return self.send_json(400, {"error": "Thiếu nội dung tệp Excel đáp án."})
                try:
                    raw_bytes = base64.b64decode(b64)
                    exp_digits = 4 if target.get("templateId") == "bgd2025_4d" else 3
                    parsed = parse_omr_answer_excel(raw_bytes, filename=fname, expected_digits=exp_digits)
                    keys_map = target.get("answerKeys") if isinstance(target.get("answerKeys"), dict) else {}
                    keys_map.update(parsed["answerKeys"])
                    target["answerKeys"] = keys_map
                    target["updatedAt"] = now_iso()
                    save_db(db, keys=["omr_exams"])
                    return self.send_json(200, {
                        "ok": True,
                        "importedCodes": parsed["codes"],
                        "counts": parsed["counts"],
                        "exam": target,
                    })
                except Exception as exc:
                    return self.send_json(400, {"error": f"Không đọc được file Excel đáp án: {exc}"})

            if path.startswith("/api/admin/omr/exams/") and path.endswith("/sheets"):
                exam_id = urllib.parse.unquote(path[len("/api/admin/omr/exams/") : -len("/sheets")]).strip("/")
                exams_list = ensure_omr_exams(db)
                target = next((e for e in exams_list if e.get("id") == exam_id), None)
                if not target:
                    return self.send_json(404, {"error": "Không tìm thấy bài chấm phiếu."})
                sheets = target.setdefault("sheets", [])
                sheet_obj = {
                    "id": str(body.get("id") or f"sh-{uuid.uuid4().hex[:8]}"),
                    "sbd": str(body.get("sbd") or "").strip()[:16],
                    "examCode": str(body.get("examCode") or "").strip()[:10],
                    "studentName": str(body.get("studentName") or "").strip()[:100],
                    "detected": body.get("detected") if isinstance(body.get("detected"), dict) else {},
                    "grading": body.get("grading") if isinstance(body.get("grading"), dict) else {},
                    "nameStripDataUrl": str(body.get("nameStripDataUrl") or ""),
                    "annotatedImageDataUrl": str(body.get("annotatedImageDataUrl") or ""),
                    "scannedAt": str(body.get("scannedAt") or now_iso()),
                }
                sheets.insert(0, sheet_obj)
                target["updatedAt"] = now_iso()
                save_db(db, keys=["omr_exams"])
                return self.send_json(201, {"sheet": sheet_obj, "exam": target})

            if path == "/api/admin/review-curriculum/import-xlsx":
                b64_data = str(body.get("dataBase64", "")).strip()
                if not b64_data:
                    return self.send_json(400, {"error": "Vui lòng chọn tệp Excel (.xlsx) hợp lệ."})
                try:
                    raw_bytes = base64.b64decode(b64_data)
                    parsed = parse_review_lesson_xlsx(raw_bytes)
                    return self.send_json(200, {"ok": True, **parsed})
                except Exception as exc:
                    return self.send_json(400, {"error": f"Không thể đọc tệp Excel: {exc}"})

            if path == "/api/admin/parse-exam":
                fmt = str(body.get("format", "latex")).lower().strip()
                filename = str(body.get("filename", "")).strip()
                try:
                    if fmt == "latex":
                        result = parse_extest_latex(str(body.get("content", "")), filename=filename)
                    elif fmt == "docx":
                        b64 = str(body.get("base64Data", ""))
                        if not b64:
                            raise ValueError("Thiếu dữ liệu file Word (.docx).")
                        raw_bytes = base64.b64decode(b64)
                        result = parse_docx_bytes(raw_bytes, filename=filename)
                    elif fmt == "pdf_text":
                        result = parse_structured_exam_text(
                            str(body.get("content", "")), filename=filename, source_format="pdf"
                        )
                    else:
                        raise ValueError(f"Định dạng không được hỗ trợ: {fmt}")
                    return self.send_json(200, result)
                except ValueError as ve:
                    return self.send_json(400, {"error": str(ve)})
                except Exception as exc:
                    return self.send_json(400, {"error": f"Không thể phân tích đề thi: {exc}"})

            # Create / Import Exams
            if path == "/api/admin/exams":
                items = body if isinstance(body, list) else [body]
                created = []
                pending_pdfs_out = {}
                batch_pdf_out = None
                compile_warnings: list[str] = []
                for item in items:
                    exam = {
                        "id": str(item.get("id") or gen_id("exam")),
                        "title": str(item.get("title", "Đề thi mới")).strip() or "Đề thi mới",
                        "subject": str(item.get("subject", "Toán học 12")).strip(),
                        "code": str(item.get("code", "MĐ 01")).strip(),
                        "durationMinutes": max(1, int(item.get("durationMinutes", 45))),
                        "description": str(item.get("description", "")).strip(),
                        "presentationOnly": bool(item.get("presentationOnly", False)),
                        "startQuestionNumber": max(1, int(item.get("startQuestionNumber") or 1)),
                        "isBuiltin": False,
                        "scoring": item.get("scoring") or {
                            "part1PerQuestion": 0.25,
                            "part2Progressive": [0, 0.1, 0.25, 0.5, 1.0],
                            "part3PerQuestion": 0.5,
                        },
                        "part1": item.get("part1", []),
                        "part2": item.get("part2", []),
                        "part3": item.get("part3", []),
                        "part4": item.get("part4", []),
                        "updatedAt": now_iso(),
                    }
                    # Ensure unique id
                    if any(e["id"] == exam["id"] for e in db["exams"]):
                        exam["id"] = gen_id("exam")
                    exam, pend_pdfs, batch_pdf = compile_exam_latex_fields(
                        exam, return_pending=True, warnings_out=compile_warnings
                    )
                    db["exams"].insert(0, exam)
                    created.append(exam)
                    if pend_pdfs:
                        pending_pdfs_out.update(pend_pdfs)
                    if batch_pdf and not batch_pdf_out:
                        batch_pdf_out = batch_pdf
                save_db(db, keys=["exams"])
                payload = {"exams": created}
                if pending_pdfs_out:
                    payload["pendingTikzPdfs"] = pending_pdfs_out
                if batch_pdf_out:
                    payload["pendingTikzBatchPdf"] = batch_pdf_out
                if compile_warnings:
                    payload["warnings"] = compile_warnings
                return self.send_json(201, payload)

            # Create Student Account
            if path == "/api/admin/students":
                username = str(body.get("username", "")).strip().lower()
                password = str(body.get("password", "")).strip() or "123456"
                full_name = str(body.get("fullName", "")).strip()
                if not username or len(username) < 3:
                    return self.send_json(400, {"error": "Tên đăng nhập phải có ít nhất 3 ký tự."})
                if len(password) < 4:
                    return self.send_json(400, {"error": "Mật khẩu khởi tạo phải có ít nhất 4 ký tự."})
                if not full_name:
                    return self.send_json(400, {"error": "Vui lòng nhập họ tên học sinh."})
                if any(u["username"].lower() == username for u in db["users"]):
                    return self.send_json(409, {"error": f"Tên đăng nhập '{username}' đã tồn tại."})

                is_demo = bool(body.get("isDemo", False))
                if is_demo:
                    for u in db["users"]:
                        if u.get("role") == "student" and u.get("isDemo"):
                            u["isDemo"] = False

                new_student = {
                    "id": gen_id("u"),
                    "username": username,
                    "passwordHash": hash_password(password),
                    "role": "student",
                    "fullName": full_name,
                    "className": str(body.get("className", "")).strip(),
                    "studentCode": str(body.get("studentCode", "")).strip(),
                    "email": str(body.get("email", "")).strip(),
                    "phone": str(body.get("phone", "")).strip(),
                    "dob": str(body.get("dob", "")).strip(),
                    "startDate": str(body.get("startDate", "")).strip() or now_vn().strftime("%Y-%m-%d"),
                    "isDemo": is_demo,
                    "createdAt": now_iso(),
                }
                db["users"].append(new_student)
                save_db(db, keys=["users"])
                return self.send_json(201, {"student": public_user(new_student)})

            # Preview / compile a single exam question instantly (LaTeX + TikZ)
            if path == "/api/admin/exams/preview-question":
                part_key = str(body.get("part") or "part1")
                if part_key not in ("part1", "part2", "part3", "part4"):
                    part_key = "part1"
                q_obj = body.get("question")
                if not isinstance(q_obj, dict):
                    return self.send_json(400, {"error": "Thiếu dữ liệu câu hỏi cần xem trước."})
                tmp_exam = {
                    "part1": [],
                    "part2": [],
                    "part3": [],
                    "part4": [],
                }
                tmp_exam[part_key] = [dict(q_obj)]
                compile_warnings: list[str] = []
                compiled_exam, pend_pdfs, batch_pdf = compile_exam_latex_fields(
                    tmp_exam, return_pending=True, warnings_out=compile_warnings
                )
                compiled_q = (compiled_exam.get(part_key) or [q_obj])[0]
                payload = {"question": compiled_q}
                if pend_pdfs:
                    payload["pendingTikzPdfs"] = pend_pdfs
                if batch_pdf:
                    payload["pendingTikzBatchPdf"] = batch_pdf
                if compile_warnings:
                    payload["warnings"] = compile_warnings
                return self.send_json(200, payload)

            # Compile full ex_test LaTeX exam source to PDF (local pdflatex + bundled ex_test.sty, cloud fallback)
            if path == "/api/admin/exams/compile-pdf":
                tex_source = str(body.get("tex") or "")
                if not tex_source.strip():
                    return self.send_json(400, {"error": "Thiếu nội dung LaTeX để biên dịch PDF."})
                if len(tex_source.encode("utf-8")) > 2 * 1024 * 1024:
                    return self.send_json(400, {"error": "File LaTeX vượt quá giới hạn 2 MB."})
                raw_name = str(body.get("filename") or "de_thi.pdf").strip()
                safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "_", raw_name).strip("._") or "de_thi.pdf"
                if not safe_name.lower().endswith(".pdf"):
                    safe_name += ".pdf"
                pdf_bytes, err = compile_exam_tex_to_pdf(tex_source)
                if not pdf_bytes:
                    return self.send_json(422, {"error": err or "Không biên dịch được file PDF."})
                self.send_response(200)
                self.send_header("Content-Type", "application/pdf")
                self.send_header("Content-Length", str(len(pdf_bytes)))
                self.send_header("Content-Disposition", f'attachment; filename="{safe_name}"')
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(pdf_bytes)
                return

            # Create Assignment (supports both Online Exam and External Link / Google Form)
            if path == "/api/admin/assignments":
                asg, err = build_or_update_assignment(db, body)
                if err:
                    return self.send_json(400, {"error": err})
                db["assignments"].insert(0, asg)
                created_ntf = None
                ntf_cfg = body.get("notifyConfig")
                if isinstance(ntf_cfg, dict) and bool(ntf_cfg.get("enabled")):
                    ns = ensure_notification_settings(db)
                    atpl = ns["assignmentTemplate"]
                    due_txt = asg.get("dueAt", "")
                    due_dt = parse_vn_datetime(due_txt)
                    due_label = due_dt.strftime("%d/%m/%Y %H:%M") if due_dt else "sớm nhất"
                    ctx = {"title": asg.get("title", "Bài tập mới"), "dueAt": due_label}
                    default_ntf_title = render_notification_template(atpl["title"], ctx) or f"Nhắc hạn nộp: {ctx['title']}"
                    default_ntf_body = render_notification_template(atpl["body"], ctx)
                    ntf_rec, ntf_err = build_notification_record(
                        ntf_cfg,
                        default_type="deadline",
                        default_title=default_ntf_title,
                        default_body=default_ntf_body,
                        default_target_all=bool(asg.get("assignAll", True)),
                        default_target_classes=list(asg.get("targetClasses") or []),
                        linked_asg_id=asg["id"],
                        asg_due_at=due_txt,
                    )
                    if not ntf_err and ntf_rec:
                        ensure_notifications(db).insert(0, ntf_rec)
                        created_ntf = format_notification_for_admin(ntf_rec, db)
                save_db(db, keys=["assignments", "notifications"] if created_ntf else ["assignments"])
                if created_ntf and created_ntf.get("status") == "sent":
                    trigger_webpush_for_notification(created_ntf, db)
                return self.send_json(201, {"assignment": asg, "notification": created_ntf})

            # Teacher manual submission check for External Link / Google Form assignments
            if path.startswith("/api/admin/assignments/") and path.endswith("/manual-check"):
                asg_id = path[len("/api/admin/assignments/"):-len("/manual-check")].strip("/")
                asg = next((a for a in db.get("assignments", []) if a["id"] == asg_id), None)
                if not asg:
                    return self.send_json(404, {"error": "Không tìm thấy đợt giao bài."})
                checks = asg.get("manualChecks")
                if not isinstance(checks, dict):
                    checks = {}
                updates = body.get("updates")
                if not isinstance(updates, list):
                    updates = [{
                        "studentId": body.get("studentId", ""),
                        "checked": bool(body.get("checked", False)),
                        "note": body.get("note", ""),
                    }]
                for item in updates:
                    sid = str(item.get("studentId", "")).strip()
                    if not sid:
                        continue
                    if bool(item.get("checked", False)):
                        prev_entry = checks.get(sid) if isinstance(checks.get(sid), dict) else {}
                        checks[sid] = {
                            "checked": True,
                            "checkedAt": prev_entry.get("checkedAt") or now_iso(),
                            "note": str(item.get("note", prev_entry.get("note", ""))).strip(),
                        }
                    else:
                        checks.pop(sid, None)
                asg["manualChecks"] = checks
                save_db(db, keys=["assignments"])
                return self.send_json(200, {"assignment": asg})

            # Upload HTML Model (Admin)
            if path == "/api/models":
                name = str(body.get("name", "Mô hình HTML")).strip()
                file_name = str(body.get("fileName", "model.html")).strip()
                html_content = str(body.get("html", ""))
                if not html_content.strip():
                    return self.send_json(400, {"error": "Nội dung file HTML rỗng."})
                model_id = gen_id("html")
                meta = {
                    "id": model_id,
                    "name": name,
                    "fileName": file_name,
                    "grade": str(body.get("grade", "12")),
                    "chapterId": str(body.get("chapterId", "12-c1")),
                    "lessonId": str(body.get("lessonId", "12-b4")),
                    "visible": bool(body.get("visible", True)),
                    "thumbnail": str(body.get("thumbnail", "")),
                    "addedAt": now_vn().strftime("%d/%m/%Y"),
                    "isBuiltin": False,
                }
                try:
                    saved_model = STORE.add_model(meta, html_content)
                except Exception as e:
                    return self.send_json(500, {"error": f"Lỗi lưu mô hình lên máy chủ: {e}"})
                return self.send_json(201, {"model": saved_model})

            # Upload Classroom Attachment File (PDF handout, image, doc...)
            if path == "/api/admin/files":
                fname = str(body.get("fileName", "document.pdf")).strip()
                mime = str(body.get("mimeType", "application/octet-stream")).strip()
                b64 = str(body.get("base64Data", ""))
                if not b64:
                    return self.send_json(400, {"error": "Thiếu dữ liệu tệp tải lên."})
                try:
                    raw_bytes = base64.b64decode(b64)
                except Exception:
                    return self.send_json(400, {"error": "Dữ liệu tệp không hợp lệ."})
                if len(raw_bytes) > 20 * 1024 * 1024:
                    return self.send_json(400, {"error": "Kích thước tệp vượt quá giới hạn 20MB."})
                fid = gen_id("file")
                meta = {
                    "id": fid,
                    "fileName": fname,
                    "mimeType": mime,
                    "size": len(raw_bytes),
                    "url": f"/file/{fid}",
                    "uploadedAt": now_iso(),
                }
                try:
                    STORE.add_file(meta, raw_bytes)
                except Exception as e:
                    return self.send_json(500, {"error": f"Lỗi lưu tệp đính kèm lên máy chủ: {e}"})
                return self.send_json(201, {"file": meta})

            # Cleanup orphan uploaded files not referenced by any post (Admin)
            if path == "/api/admin/storage/cleanup-orphans":
                used_ids = set()
                for p in db.get("posts", []):
                    for att in p.get("attachments", []):
                        if att.get("fileId"):
                            used_ids.add(att["fileId"])
                orphan_ids = [f["id"] for f in db.get("files", []) if f["id"] not in used_ids]
                for fid in orphan_ids:
                    STORE.delete_file(fid)
                return self.send_json(200, {"removedCount": len(orphan_ids), "stats": STORE.get_storage_stats(db)})

            # Create Classroom Newsfeed Post (Admin) — optionally linked to an Assignment
            if path == "/api/admin/posts":
                title = str(body.get("title", "")).strip()
                content = str(body.get("content", "")).strip()
                attachments = body.get("attachments", [])
                asg_cfg = body.get("assignmentConfig")
                has_asg = isinstance(asg_cfg, dict) and bool(asg_cfg.get("enabled"))
                if not title and not content and not attachments and not has_asg:
                    return self.send_json(400, {"error": "Vui lòng nhập nội dung hoặc đính kèm ít nhất 1 tài liệu/video."})
                target_all = bool(body.get("targetAll", True))
                target_classes = list(body.get("targetClasses", []))
                post_id = gen_id("post")

                linked_asg = None
                if has_asg:
                    linked_asg, err = build_or_update_assignment(
                        db,
                        asg_cfg,
                        default_title=title,
                        default_target_all=target_all,
                        default_target_classes=target_classes,
                        linked_post_id=post_id,
                    )
                    if err:
                        return self.send_json(400, {"error": err})

                post = {
                    "id": post_id,
                    "title": title or (linked_asg["title"] if linked_asg else ""),
                    "content": content,
                    "authorName": user.get("fullName", "Lê Viết Hoàng"),
                    "targetAll": target_all,
                    "targetClasses": target_classes,
                    "pinned": bool(body.get("pinned", False)),
                    "attachments": attachments if isinstance(attachments, list) else [],
                    "linkedAssignmentId": linked_asg["id"] if linked_asg else "",
                    "createdAt": now_iso(),
                    "updatedAt": now_iso(),
                }
                db.setdefault("posts", []).insert(0, post)
                save_keys = ["posts"]
                if linked_asg:
                    db.setdefault("assignments", []).insert(0, linked_asg)
                    save_keys.append("assignments")
                created_ntf = None
                ntf_cfg = body.get("notifyConfig")
                if isinstance(ntf_cfg, dict) and bool(ntf_cfg.get("enabled")):
                    ns = ensure_notification_settings(db)
                    ptpl = ns["postTemplate"]
                    snippet = re.sub(r"\s+", " ", content).strip()[:140] or "Thầy vừa đăng bài viết mới trên bảng tin lớp học."
                    p_title = post.get("title") or "Bài viết mới trên bảng tin lớp học"
                    ctx = {"title": p_title, "excerpt": snippet}
                    default_ntf_title = render_notification_template(ptpl["title"], ctx) or f"Bài viết mới: {p_title}"
                    default_ntf_body = render_notification_template(ptpl["body"], ctx)
                    ntf_rec, ntf_err = build_notification_record(
                        ntf_cfg,
                        default_type="post",
                        default_title=default_ntf_title,
                        default_body=default_ntf_body,
                        default_target_all=target_all,
                        default_target_classes=target_classes,
                        linked_post_id=post["id"],
                        linked_asg_id=linked_asg["id"] if linked_asg else "",
                        asg_due_at=linked_asg.get("dueAt", "") if linked_asg else "",
                    )
                    if not ntf_err and ntf_rec:
                        ensure_notifications(db).insert(0, ntf_rec)
                        created_ntf = format_notification_for_admin(ntf_rec, db)
                        save_keys.append("notifications")
                save_db(db, keys=save_keys)
                if created_ntf and created_ntf.get("status") == "sent":
                    trigger_webpush_for_notification(created_ntf, db)
                return self.send_json(201, {"post": post, "assignment": linked_asg, "notification": created_ntf})

            # Create Study Game Assignment (Admin)
            if path == "/api/admin/study-games":
                shell_id = str(body.get("shellId", "temple")).strip()
                if shell_id not in ("temple", "fortress", "train", "submarine", "alchemy", "potion", "apollo"):
                    return self.send_json(400, {"error": "Vỏ game không hợp lệ."})
                qs_list = body.get("questions")
                if not isinstance(qs_list, list) or len(qs_list) == 0:
                    return self.send_json(400, {"error": "Vui lòng nạp ít nhất 1 câu hỏi cho bài tập game."})
                try:
                    pass_rate = int(round(float(body.get("passRate", 70))))
                except (TypeError, ValueError):
                    pass_rate = 70
                pass_rate = max(0, min(100, pass_rate))
                temp_g = {
                    "visible": bool(body.get("visible", True)),
                    "targetGrade": str(body.get("targetGrade", "all")).strip() or "all",
                    "targetClass": str(body.get("targetClass", "all")).strip() or "all",
                }
                vis = normalize_game_visibility(temp_g, body.get("visibility"))
                game_rec = {
                    "id": gen_id("sg"),
                    "packId": gen_id("sgp"),
                    "shellId": shell_id,
                    "grade": str(body.get("grade", "")).strip(),
                    "chapter": str(body.get("chapter", "")).strip(),
                    "title": str(body.get("title", "")).strip(),
                    "subtitle": str(body.get("subtitle", "")).strip(),
                    "targetGrade": temp_g["targetGrade"],
                    "targetClass": temp_g["targetClass"],
                    "visible": bool(vis["grades"] or vis["classes"]),
                    "visibility": vis,
                    "openAt": str(body.get("openAt", "")).strip(),
                    "dueAt": str(body.get("dueAt", "")).strip(),
                    "passRate": pass_rate,
                    "sourceLabel": str(body.get("sourceLabel", "")).strip(),
                    "questions": qs_list,
                    "createdAt": now_iso(),
                    "updatedAt": now_iso(),
                }
                db.setdefault("study_games", []).insert(0, game_rec)
                save_db(db, keys=["study_games"])
                return self.send_json(201, {"game": game_rec})

            # Pure-LaTeX Question Bank (Admin)
            if path == "/api/admin/latex-bank/questions":
                bank = ensure_latex_bank(db)
                items_in = body.get("questions") if isinstance(body, dict) and isinstance(body.get("questions"), list) else ([body] if isinstance(body, dict) else [])
                if not items_in:
                    return self.send_json(400, {"error": "Chưa có câu hỏi nào để lưu."})
                skip_duplicates = bool(body.get("skipDuplicates", False)) if isinstance(body, dict) else False
                existing_hashes = {str(q.get("contentHash") or "") for q in bank["questions"] if isinstance(q, dict)}
                created: list[dict] = []
                skipped = 0
                for raw_q in items_in:
                    if not isinstance(raw_q, dict):
                        continue
                    clean_q = sanitize_bank_question(raw_q)
                    if not clean_q["latex"]:
                        continue
                    if skip_duplicates and clean_q["contentHash"] in existing_hashes:
                        skipped += 1
                        continue
                    if not clean_q.get("preview") or not clean_q["preview"].get("stem"):
                        pr = parse_latex_bank_blocks(clean_q["latex"], compile_tikz=clean_q["hasTikz"])
                        if pr["items"]:
                            p0 = pr["items"][0]
                            clean_q["qtype"] = raw_q.get("qtype") if raw_q.get("qtype") in ("mcq", "tf", "short", "essay") else p0["qtype"]
                            clean_q["exTag"] = clean_q["exTag"] or p0["exTag"]
                            clean_q["hasSolution"] = p0["hasSolution"]
                            clean_q["hasTikz"] = p0["hasTikz"]
                            clean_q["answerSummary"] = p0["answerSummary"]
                            clean_q["preview"] = p0["preview"]
                    existing_hashes.add(clean_q["contentHash"])
                    created.append(clean_q)
                if created:
                    bank["questions"] = created + bank["questions"]
                    save_db(db, keys=["latex_bank"])
                return self.send_json(201, {"created": created, "skipped": skipped, "total": len(bank["questions"])})

            if path == "/api/admin/latex-bank/questions/bulk-action":
                bank = ensure_latex_bank(db)
                ids = set(str(x) for x in (body.get("ids") or []) if x)
                action = str(body.get("action") or "").strip()
                if not ids:
                    return self.send_json(400, {"error": "Chưa chọn câu hỏi nào."})
                if action == "delete":
                    before = len(bank["questions"])
                    bank["questions"] = [q for q in bank["questions"] if q.get("id") not in ids]
                    removed = before - len(bank["questions"])
                    save_db(db, keys=["latex_bank"])
                    return self.send_json(200, {"removed": removed, "total": len(bank["questions"])})
                if action == "update":
                    patch = body.get("patch") if isinstance(body.get("patch"), dict) else {}
                    updated_items = []
                    for idx_q, q in enumerate(bank["questions"]):
                        if q.get("id") in ids:
                            merged = {**q, **patch, "id": q["id"]}
                            bank["questions"][idx_q] = sanitize_bank_question(merged, existing=q)
                            updated_items.append(bank["questions"][idx_q])
                    save_db(db, keys=["latex_bank"])
                    return self.send_json(200, {"updated": updated_items})
                return self.send_json(400, {"error": "Hành động hàng loạt không hợp lệ."})

            if path == "/api/admin/latex-bank/export-tex":
                bank = ensure_latex_bank(db)
                req_ids = [str(x) for x in (body.get("ids") or []) if x]
                by_id = {q["id"]: q for q in bank["questions"] if isinstance(q, dict) and q.get("id")}
                selected = [by_id[qid] for qid in req_ids if qid in by_id]
                if not selected:
                    return self.send_json(400, {"error": "Chưa có câu hỏi hợp lệ để xuất file .tex."})
                tex_doc = export_latex_exam_document(
                    selected,
                    title=str(body.get("title") or "ĐỀ KIỂM TRA MÔN TOÁN"),
                    school_name=str(body.get("schoolName") or "LỚP TOÁN THẦY HOÀNG"),
                    duration_minutes=int(body.get("durationMinutes") or 90),
                    variant_count=int(body.get("variantCount") or 1),
                    start_code=int(body.get("startCode") or 101),
                    shuffle_questions=bool(body.get("shuffleQuestions", False)),
                    shuffle_mcq_options=bool(body.get("shuffleMcqOptions", False)),
                    keep_level_ascending=bool(body.get("keepLevelAscending", True)),
                    include_solutions=bool(body.get("includeSolutions", True)),
                    include_answer_table=bool(body.get("includeAnswerTable", True)),
                )
                if bool(body.get("markUsed", True)):
                    for q in selected:
                        q["usedCount"] = int(q.get("usedCount") or 0) + 1
                    save_db(db, keys=["latex_bank"])
                return self.send_json(200, {"tex": tex_doc, "usedUpdated": bool(body.get("markUsed", True))})

            if path == "/api/admin/latex-bank/push-to-exams":
                bank = ensure_latex_bank(db)
                req_ids = [str(x) for x in (body.get("ids") or []) if x]
                by_id = {q["id"]: q for q in bank["questions"] if isinstance(q, dict) and q.get("id")}
                selected = [by_id[qid] for qid in req_ids if qid in by_id]
                if not selected:
                    return self.send_json(400, {"error": "Chưa chọn câu hỏi nào để tạo đề."})
                try:
                    new_exam = build_web_exam_from_bank(
                        selected,
                        title=str(body.get("title") or "Đề trích từ Ngân hàng LaTeX"),
                        code=str(body.get("code") or "NHĐ"),
                        subject=str(body.get("subject") or "Toán 12"),
                        duration_minutes=int(body.get("durationMinutes") or 90),
                        description=str(body.get("description") or ""),
                        presentation_only=bool(body.get("presentationOnly", False)),
                    )
                except Exception as exc:
                    return self.send_json(400, {"error": f"Không thể tạo đề web từ các câu đã chọn: {exc}"})
                db.setdefault("exams", []).insert(0, new_exam)
                for q in selected:
                    q["usedCount"] = int(q.get("usedCount") or 0) + 1
                save_db(db, keys=["exams", "latex_bank"])
                return self.send_json(201, {"exam": new_exam})

            return self.send_json(404, {"error": "API không tồn tại."})

    def do_PUT(self):
        return self._safe_handle(self._do_PUT)

    def _do_PUT(self):
        parsed = urlparse(self.path)
        path = parsed.path
        if LIVE_GAME.handle_http(self, "PUT", parsed):
            return
        if not path.startswith("/api/"):
            return self.send_error(404)

        try:
            body = self.read_body_json()
        except Exception as e:
            return self.send_json(400, {"error": f"Dữ liệu gửi lên không hợp lệ: {e}"})

        with LOCK:
            db = load_db()
            user, _ = self.get_auth_user(db)
            if not user:
                return self.send_json(401, {"error": "Vui lòng đăng nhập."})

            # Self profile update (Student or Admin)
            if path == "/api/profile":
                full_name = str(body.get("fullName", "")).strip()
                if not full_name:
                    return self.send_json(400, {"error": "Họ và tên không được để trống."})
                user["fullName"] = full_name
                # Students are NOT permitted to change their className or studentCode
                if user.get("role") == "admin":
                    user["className"] = str(body.get("className", user.get("className", ""))).strip()
                    user["studentCode"] = str(body.get("studentCode", user.get("studentCode", ""))).strip()
                user["email"] = str(body.get("email", user.get("email", ""))).strip()
                user["phone"] = str(body.get("phone", user.get("phone", ""))).strip()
                user["dob"] = str(body.get("dob", user.get("dob", ""))).strip()
                if "avatarUrl" in body:
                    raw_av = str(body.get("avatarUrl") or "").strip()
                    if raw_av == "":
                        user["avatarUrl"] = ""
                    elif re.match(r"^/assets/avatars/[a-z0-9_-]+\.(svg|png|jpg|jpeg|webp)$", raw_av):
                        preset_path = (BASE_DIR / raw_av.lstrip("/")).resolve()
                        avatars_root = (BASE_DIR / "assets" / "avatars").resolve()
                        if preset_path.parent == avatars_root and preset_path.is_file():
                            user["avatarUrl"] = raw_av
                        else:
                            return self.send_json(400, {"error": "Ảnh đại diện có sẵn không tồn tại."})
                    elif re.match(r"^data:image/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$", raw_av) and len(raw_av) <= 85000:
                        user["avatarUrl"] = raw_av
                    else:
                        return self.send_json(400, {"error": "Ảnh đại diện không hợp lệ hoặc vượt quá giới hạn sau khi nén."})
                # Also refresh display name on past submissions for consistency
                subs_changed = False
                for s in db["submissions"]:
                    if s["studentId"] == user["id"]:
                        if s.get("studentName") != user["fullName"] or s.get("studentClass") != user["className"]:
                            s["studentName"] = user["fullName"]
                            s["studentClass"] = user["className"]
                            subs_changed = True
                save_db(db, keys=["users", "submissions"] if subs_changed else ["users"])
                return self.send_json(200, {"user": public_user(user)})

            # Student saves in-progress draft for untimed assignments (PUT)
            if path.startswith("/api/student/assignments/") and path.endswith("/draft"):
                asg_id = path[len("/api/student/assignments/"):-len("/draft")].strip("/")
                asg = next((a for a in db["assignments"] if a["id"] == asg_id), None)
                if not asg:
                    return self.send_json(404, {"error": "Không tìm thấy bài tập được giao."})
                if asg.get("submissionMode") == "external_link" or asg.get("timedMode") or asg.get("assignmentType") == "test":
                    return self.send_json(400, {"error": "Bài này không hỗ trợ lưu tiến độ làm tiếp."})
                if user["role"] == "student":
                    if not student_matches_assignment(user, asg):
                        return self.send_json(403, {"error": "Bạn không có trong danh sách được giao bài tập này."})
                    if is_before_open(asg.get("openAt")):
                        return self.send_json(400, {"error": "Chưa đến thời gian mở đề."})
                    if is_past_due(asg.get("dueAt")):
                        return self.send_json(400, {"error": "Bài tập đã quá hạn nộp."})
                    existing = [s for s in db["submissions"] if s["assignmentId"] == asg_id and s["studentId"] == user["id"]]
                    if existing and not asg.get("allowRetake", False):
                        return self.send_json(400, {"error": "Bạn đã nộp bài này rồi."})
                drafts_map = db.get("assignment_drafts")
                if not isinstance(drafts_map, dict):
                    drafts_map = {}
                    db["assignment_drafts"] = drafts_map
                draft_key = f"{asg_id}:{user['id']}"
                raw_answers = body.get("answers") if isinstance(body.get("answers"), dict) else {}
                raw_flagged = body.get("flagged") if isinstance(body.get("flagged"), list) else []
                p4_imgs = _extract_part4_images(raw_answers, max_images=2)
                draft_rec = {
                    "assignmentId": asg_id,
                    "studentId": user["id"],
                    "answers": {
                        "part1": raw_answers.get("part1") if isinstance(raw_answers.get("part1"), dict) else {},
                        "part2": raw_answers.get("part2") if isinstance(raw_answers.get("part2"), dict) else {},
                        "part3": raw_answers.get("part3") if isinstance(raw_answers.get("part3"), dict) else {},
                        "part4Image": p4_imgs[0] if p4_imgs else "",
                        "part4Images": p4_imgs,
                    },
                    "flagged": [str(x) for x in raw_flagged][:200],
                    "answeredCount": max(0, int(body.get("answeredCount") or 0)),
                    "totalCount": max(0, int(body.get("totalCount") or 0)),
                    "elapsedSeconds": max(0, int(body.get("elapsedSeconds") or 0)),
                    "examSnapshot": body.get("examSnapshot") if isinstance(body.get("examSnapshot"), dict) else None,
                    "updatedAt": now_iso(),
                }
                drafts_map[draft_key] = draft_rec
                save_db(db, keys=["assignment_drafts"])
                return self.send_json(200, {"ok": True, "draft": draft_rec})

            # Admin-only PUT routes
            if user["role"] != "admin":
                return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền chỉnh sửa."})

            # Fast Surgical Patch for Exam (metadata-only, single-question, or changed-questions delta!)
            if path.startswith("/api/admin/exams/") and path.endswith("/patch"):
                exam_id = unquote(path[len("/api/admin/exams/") : -len("/patch")]).strip("/")
                idx = next((i for i, e in enumerate(db["exams"]) if e["id"] == exam_id), None)
                if idx is None:
                    return self.send_json(404, {"error": "Không tìm thấy đề thi."})
                existing = db["exams"][idx]
                updated = {**existing}
                scoring_or_p4_changed = False
                compile_warnings: list[str] = []
                pend_pdfs: dict = {}
                batch_pdf = None
                skip_compile = bool(body.get("_skipLatexCompile"))

                # 1. Optional metadata patch (e.g. rename title, code, duration, description, scoring)
                meta = body.get("metadata")
                if isinstance(meta, dict):
                    if "title" in meta:
                        t_val = str(meta.get("title") or "").strip()
                        if t_val:
                            updated["title"] = t_val
                    if "subject" in meta:
                        updated["subject"] = str(meta.get("subject") or "").strip()
                    if "code" in meta:
                        updated["code"] = str(meta.get("code") or "").strip()
                    if "durationMinutes" in meta:
                        updated["durationMinutes"] = max(1, int(meta.get("durationMinutes") or 45))
                    if "description" in meta:
                        updated["description"] = str(meta.get("description") or "").strip()
                    if "presentationOnly" in meta:
                        updated["presentationOnly"] = bool(meta.get("presentationOnly"))
                    if "startQuestionNumber" in meta:
                        updated["startQuestionNumber"] = max(1, int(meta.get("startQuestionNumber") or 1))
                    if "scoring" in meta and isinstance(meta.get("scoring"), dict):
                        updated["scoring"] = meta["scoring"]
                        scoring_or_p4_changed = True

                # 2. Optional single-question instant update (compiles ONLY that 1 question!)
                single_q = body.get("singleQuestion")
                returned_single_q = None
                if isinstance(single_q, dict):
                    part_key = str(single_q.get("part") or "")
                    q_obj = single_q.get("question")
                    q_idx = single_q.get("index")
                    if part_key in ("part1", "part2", "part3", "part4") and isinstance(q_obj, dict):
                        compiled_q = q_obj
                        if not skip_compile:
                            tmp_ex = {"part1": [], "part2": [], "part3": [], "part4": []}
                            tmp_ex[part_key] = [q_obj]
                            tmp_ex, pend_pdfs, batch_pdf = compile_exam_latex_fields(
                                tmp_ex, return_pending=True, warnings_out=compile_warnings
                            )
                            compiled_q = tmp_ex[part_key][0]
                        part_list = list(updated.get(part_key) or [])
                        target_i = None
                        qid = compiled_q.get("id")
                        if qid:
                            target_i = next((i for i, x in enumerate(part_list) if isinstance(x, dict) and x.get("id") == qid), None)
                        if target_i is None and isinstance(q_idx, int) and 0 <= q_idx < len(part_list):
                            target_i = q_idx
                        if target_i is not None:
                            part_list[target_i] = compiled_q
                        else:
                            part_list.append(compiled_q)
                        updated[part_key] = part_list
                        returned_single_q = compiled_q
                        if part_key == "part4":
                            scoring_or_p4_changed = True

                # 3. Optional delta part patches (only changed/added questions are compiled & sent!)
                part_patches = body.get("partPatches")
                updated_questions_out: dict[str, dict] = {}
                if isinstance(part_patches, dict):
                    tmp_batch = {"part1": [], "part2": [], "part3": [], "part4": []}
                    batch_qids: dict[str, list[str]] = {"part1": [], "part2": [], "part3": [], "part4": []}
                    has_any_to_compile = False
                    for pk in ("part1", "part2", "part3", "part4"):
                        pp = part_patches.get(pk)
                        if not isinstance(pp, dict):
                            continue
                        changed_map = pp.get("changed")
                        if isinstance(changed_map, dict) and changed_map:
                            for qid, q_obj in changed_map.items():
                                if isinstance(q_obj, dict):
                                    tmp_batch[pk].append(q_obj)
                                    batch_qids[pk].append(str(qid))
                                    has_any_to_compile = True

                    if has_any_to_compile and not skip_compile:
                        tmp_batch, pend_pdfs, batch_pdf = compile_exam_latex_fields(
                            tmp_batch, return_pending=True, warnings_out=compile_warnings
                        )

                    for pk in ("part1", "part2", "part3", "part4"):
                        pp = part_patches.get(pk)
                        if not isinstance(pp, dict):
                            continue
                        old_list = list(updated.get(pk) or [])
                        old_by_id = {str(x.get("id")): x for x in old_list if isinstance(x, dict) and x.get("id")}
                        compiled_by_id = {}
                        for qid_s, q_compiled in zip(batch_qids[pk], tmp_batch[pk]):
                            compiled_by_id[qid_s] = q_compiled
                        if compiled_by_id:
                            updated_questions_out[pk] = compiled_by_id
                        order_ids = pp.get("order")
                        if isinstance(order_ids, list):
                            new_list = []
                            for raw_qid in order_ids:
                                qid_s = str(raw_qid)
                                if qid_s in compiled_by_id:
                                    new_list.append(compiled_by_id[qid_s])
                                elif qid_s in old_by_id:
                                    new_list.append(old_by_id[qid_s])
                            updated[pk] = new_list
                        elif compiled_by_id:
                            updated[pk] = [
                                compiled_by_id.get(str(x.get("id")), x) if isinstance(x, dict) else x
                                for x in old_list
                            ]
                        if pk == "part4":
                            scoring_or_p4_changed = True

                updated["updatedAt"] = now_iso()
                db["exams"][idx] = updated
                synced_subs = sync_submissions_scoring_with_exam(db, updated) if scoring_or_p4_changed else 0
                save_db(db, keys=["exams", "submissions"] if synced_subs else ["exams"])
                payload = {
                    "ok": True,
                    "summary": exam_summary(updated),
                    "updatedAt": updated["updatedAt"],
                    "syncedSubmissions": synced_subs,
                }
                if returned_single_q is not None:
                    payload["question"] = returned_single_q
                if updated_questions_out:
                    payload["updatedQuestions"] = updated_questions_out
                if pend_pdfs:
                    payload["pendingTikzPdfs"] = pend_pdfs
                if batch_pdf:
                    payload["pendingTikzBatchPdf"] = batch_pdf
                if compile_warnings:
                    payload["warnings"] = compile_warnings
                return self.send_json(200, payload)

            # Compile full ex_test LaTeX exam source to PDF (local pdflatex + bundled ex_test.sty, cloud fallback)
            if path == "/api/admin/exams/compile-pdf":
                tex_source = str(body.get("tex") or "")
                if not tex_source.strip():
                    return self.send_json(400, {"error": "Thiếu nội dung LaTeX để biên dịch PDF."})
                if len(tex_source.encode("utf-8")) > 2 * 1024 * 1024:
                    return self.send_json(400, {"error": "File LaTeX vượt quá giới hạn 2 MB."})
                raw_name = str(body.get("filename") or "de_thi.pdf").strip()
                safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "_", raw_name).strip("._") or "de_thi.pdf"
                if not safe_name.lower().endswith(".pdf"):
                    safe_name += ".pdf"
                pdf_bytes, err = compile_exam_tex_to_pdf(tex_source)
                if not pdf_bytes:
                    return self.send_json(422, {"error": err or "Không biên dịch được file PDF."})
                self.send_response(200)
                self.send_header("Content-Type", "application/pdf")
                self.send_header("Content-Length", str(len(pdf_bytes)))
                self.send_header("Content-Disposition", f'attachment; filename="{safe_name}"')
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(pdf_bytes)
                return

            # Update Exam (full fallback — still skips compiling unchanged questions!)
            if path.startswith("/api/admin/exams/"):
                exam_id = unquote(path.split("/api/admin/exams/", 1)[1]).strip("/")
                idx = next((i for i, e in enumerate(db["exams"]) if e["id"] == exam_id), None)
                if idx is None:
                    return self.send_json(404, {"error": "Không tìm thấy đề thi."})
                existing = db["exams"][idx]
                updated = {
                    **existing,
                    "title": str(body.get("title", existing["title"])).strip() or existing["title"],
                    "subject": str(body.get("subject", existing.get("subject", ""))).strip(),
                    "code": str(body.get("code", existing.get("code", ""))).strip(),
                    "durationMinutes": max(1, int(body.get("durationMinutes", existing.get("durationMinutes", 45)))),
                    "description": str(body.get("description", existing.get("description", ""))).strip(),
                    "presentationOnly": bool(body.get("presentationOnly", existing.get("presentationOnly", False))),
                    "startQuestionNumber": max(1, int(body.get("startQuestionNumber") or existing.get("startQuestionNumber") or 1)),
                    "scoring": body.get("scoring", existing.get("scoring")),
                    "part1": body.get("part1", existing.get("part1", [])),
                    "part2": body.get("part2", existing.get("part2", [])),
                    "part3": body.get("part3", existing.get("part3", [])),
                    "part4": body.get("part4", existing.get("part4", [])),
                    "updatedAt": now_iso(),
                }
                compile_warnings: list[str] = []
                pend_pdfs: dict = {}
                batch_pdf = None
                if not body.get("_skipLatexCompile"):
                    # Only compile questions that actually changed compared to `existing`!
                    dirty_batch = {"part1": [], "part2": [], "part3": [], "part4": []}
                    dirty_locs: dict[str, list[int]] = {"part1": [], "part2": [], "part3": [], "part4": []}
                    any_dirty = False
                    for pk in ("part1", "part2", "part3", "part4"):
                        old_map = {
                            str(q.get("id")): q
                            for q in (existing.get(pk) or [])
                            if isinstance(q, dict) and q.get("id")
                        }
                        for qi, q in enumerate(updated.get(pk) or []):
                            if not isinstance(q, dict):
                                continue
                            old_q = old_map.get(str(q.get("id") or ""))
                            if old_q != q:
                                dirty_batch[pk].append(q)
                                dirty_locs[pk].append(qi)
                                any_dirty = True
                    if any_dirty:
                        dirty_batch, pend_pdfs, batch_pdf = compile_exam_latex_fields(
                            dirty_batch, return_pending=True, warnings_out=compile_warnings
                        )
                        for pk in ("part1", "part2", "part3", "part4"):
                            for qi, compiled_q in zip(dirty_locs[pk], dirty_batch[pk]):
                                updated[pk][qi] = compiled_q
                db["exams"][idx] = updated
                synced_subs = sync_submissions_scoring_with_exam(db, updated)
                save_db(db, keys=["exams", "submissions"] if synced_subs else ["exams"])
                payload = {"exam": updated, "syncedSubmissions": synced_subs}
                if pend_pdfs:
                    payload["pendingTikzPdfs"] = pend_pdfs
                if batch_pdf:
                    payload["pendingTikzBatchPdf"] = batch_pdf
                if compile_warnings:
                    payload["warnings"] = compile_warnings
                return self.send_json(200, payload)

            # Compile full ex_test LaTeX exam source to PDF (local pdflatex + bundled ex_test.sty, cloud fallback)
            if path == "/api/admin/exams/compile-pdf":
                tex_source = str(body.get("tex") or "")
                if not tex_source.strip():
                    return self.send_json(400, {"error": "Thiếu nội dung LaTeX để biên dịch PDF."})
                if len(tex_source.encode("utf-8")) > 2 * 1024 * 1024:
                    return self.send_json(400, {"error": "File LaTeX vượt quá giới hạn 2 MB."})
                raw_name = str(body.get("filename") or "de_thi.pdf").strip()
                safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "_", raw_name).strip("._") or "de_thi.pdf"
                if not safe_name.lower().endswith(".pdf"):
                    safe_name += ".pdf"
                pdf_bytes, err = compile_exam_tex_to_pdf(tex_source)
                if not pdf_bytes:
                    return self.send_json(422, {"error": err or "Không biên dịch được file PDF."})
                self.send_response(200)
                self.send_header("Content-Type", "application/pdf")
                self.send_header("Content-Length", str(len(pdf_bytes)))
                self.send_header("Content-Disposition", f'attachment; filename="{safe_name}"')
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(pdf_bytes)
                return

            # Update Student Account (including optional password reset)
            if path.startswith("/api/admin/students/"):
                stu_id = path.split("/api/admin/students/", 1)[1]
                stu = next((u for u in db["users"] if u["id"] == stu_id and u["role"] == "student"), None)
                if not stu:
                    return self.send_json(404, {"error": "Không tìm thấy học sinh."})
                full_name = str(body.get("fullName", stu["fullName"])).strip()
                if not full_name:
                    return self.send_json(400, {"error": "Họ và tên không được để trống."})
                stu["fullName"] = full_name
                stu["className"] = str(body.get("className", stu.get("className", ""))).strip()
                stu["studentCode"] = str(body.get("studentCode", stu.get("studentCode", ""))).strip()
                stu["email"] = str(body.get("email", stu.get("email", ""))).strip()
                stu["phone"] = str(body.get("phone", stu.get("phone", ""))).strip()
                stu["dob"] = str(body.get("dob", stu.get("dob", ""))).strip()
                if "startDate" in body:
                    stu["startDate"] = str(body.get("startDate", "")).strip()
                if "isDemo" in body:
                    is_demo = bool(body.get("isDemo", False))
                    if is_demo:
                        for u in db["users"]:
                            if u.get("role") == "student" and u["id"] != stu["id"] and u.get("isDemo"):
                                u["isDemo"] = False
                    stu["isDemo"] = is_demo
                new_pw = str(body.get("newPassword", "")).strip()
                if new_pw:
                    if len(new_pw) < 4:
                        return self.send_json(400, {"error": "Mật khẩu mới phải có ít nhất 4 ký tự."})
                    stu["passwordHash"] = hash_password(new_pw)
                save_db(db, keys=["users"])
                return self.send_json(200, {"student": public_user(stu)})

            # Update Assignment
            if path.startswith("/api/admin/assignments/"):
                asg_id = path.split("/api/admin/assignments/", 1)[1]
                idx = next((i for i, a in enumerate(db["assignments"]) if a["id"] == asg_id), -1)
                if idx < 0:
                    return self.send_json(404, {"error": "Không tìm thấy đợt giao bài."})
                updated_asg, err = build_or_update_assignment(db, body, existing=db["assignments"][idx])
                if err:
                    return self.send_json(400, {"error": err})
                db["assignments"][idx] = updated_asg
                save_db(db, keys=["assignments"])
                return self.send_json(200, {"assignment": updated_asg})

            # Save Teaching Log & Equipment Register (Admin only)
            if path == "/api/admin/teaching-log":
                if not isinstance(body, dict) or not isinstance(body.get("semesters"), list):
                    return self.send_json(400, {"error": "Dữ liệu Sổ báo giảng không hợp lệ."})
                db["teaching_log"] = body
                save_db(db, keys=["teaching_log"])
                return self.send_json(200, {"teachingLog": db["teaching_log"]})

            # Save Interactive Models visibility mode (Admin only)
            if path == "/api/admin/models-settings":
                mode = str(body.get("modelsVisibilityMode", "")).strip()
                if mode not in VALID_MODEL_VISIBILITY_MODES:
                    return self.send_json(400, {"error": "Chế độ hiển thị không hợp lệ."})
                if not isinstance(db.get("settings"), dict):
                    db["settings"] = {}
                db["settings"]["modelsVisibilityMode"] = mode
                save_db(db, keys=["settings"])
                return self.send_json(200, {"modelsVisibilityMode": mode})

            # Save Tuition configuration & payment records (Admin only)
            if path == "/api/admin/tuition":
                if not isinstance(body, dict):
                    return self.send_json(400, {"error": "Dữ liệu học phí không hợp lệ."})
                clean_tuition = {
                    "defaultRates": body.get("defaultRates") if isinstance(body.get("defaultRates"), list) else build_default_tuition()["defaultRates"],
                    "classRateHistory": body.get("classRateHistory") if isinstance(body.get("classRateHistory"), dict) else {},
                    "monthAdjustments": body.get("monthAdjustments") if isinstance(body.get("monthAdjustments"), dict) else {},
                    "studentOverrides": body.get("studentOverrides") if isinstance(body.get("studentOverrides"), dict) else {},
                    "payments": body.get("payments") if isinstance(body.get("payments"), dict) else {},
                }
                db["tuition"] = clean_tuition
                save_db(db, keys=["tuition"])
                return self.send_json(200, {"tuition": clean_tuition})

            if path == "/api/admin/omr/presets":
                raw_presets = body.get("presets") if isinstance(body, dict) else None
                if not isinstance(raw_presets, list):
                    return self.send_json(400, {"error": "Danh sách mẫu cấu trúc không hợp lệ."})
                clean_presets = sanitize_omr_presets(raw_presets)
                db["omr_presets"] = clean_presets
                save_db(db, keys=["omr_presets"])
                return self.send_json(200, {"presets": clean_presets})

            if path.startswith("/api/admin/omr/exams/") and "/sheets/" in path:
                rest = path[len("/api/admin/omr/exams/") :]
                exam_id, sheet_id = rest.split("/sheets/", 1)
                exam_id = urllib.parse.unquote(exam_id).strip("/")
                sheet_id = urllib.parse.unquote(sheet_id).strip("/")
                exams_list = ensure_omr_exams(db)
                target = next((e for e in exams_list if e.get("id") == exam_id), None)
                if not target:
                    return self.send_json(404, {"error": "Không tìm thấy bài chấm phiếu."})
                sheets = target.setdefault("sheets", [])
                sh = next((s for s in sheets if s.get("id") == sheet_id), None)
                if not sh:
                    return self.send_json(404, {"error": "Không tìm thấy bài làm đã chấm."})
                if "sbd" in body:
                    sh["sbd"] = str(body.get("sbd") or "").strip()[:16]
                if "examCode" in body:
                    sh["examCode"] = str(body.get("examCode") or "").strip()[:10]
                if "studentName" in body:
                    sh["studentName"] = str(body.get("studentName") or "").strip()[:100]
                if isinstance(body.get("detected"), dict):
                    sh["detected"] = body["detected"]
                if isinstance(body.get("grading"), dict):
                    sh["grading"] = body["grading"]
                if "annotatedImageDataUrl" in body and body.get("annotatedImageDataUrl"):
                    sh["annotatedImageDataUrl"] = str(body["annotatedImageDataUrl"])
                sh["updatedAt"] = now_iso()
                target["updatedAt"] = now_iso()
                save_db(db, keys=["omr_exams"])
                return self.send_json(200, {"sheet": sh, "exam": target})

            if path.startswith("/api/admin/omr/exams/"):
                exam_id = urllib.parse.unquote(path.split("/api/admin/omr/exams/", 1)[1]).strip("/")
                exams_list = ensure_omr_exams(db)
                target = next((e for e in exams_list if e.get("id") == exam_id), None)
                if not target:
                    return self.send_json(404, {"error": "Không tìm thấy bài chấm phiếu."})
                if "title" in body and str(body.get("title") or "").strip():
                    target["title"] = str(body["title"]).strip()[:120]
                if "className" in body:
                    target["className"] = str(body.get("className") or "").strip()[:60]
                if "templateId" in body and body["templateId"] in ("bgd2025_3d", "bgd2025_4d"):
                    target["templateId"] = body["templateId"]
                if "presetId" in body:
                    target["presetId"] = str(body.get("presetId") or "custom").strip()
                if isinstance(body.get("structure"), dict):
                    target["structure"] = sanitize_omr_structure(body["structure"])
                if isinstance(body.get("answerKeys"), dict):
                    target["answerKeys"] = sanitize_omr_answer_keys(body["answerKeys"])
                if isinstance(body.get("sheets"), list):
                    target["sheets"] = body["sheets"]
                target["updatedAt"] = now_iso()
                save_db(db, keys=["omr_exams"])
                return self.send_json(200, {"exam": target})

            if path == "/api/admin/tutoring":
                if not isinstance(body, dict):
                    return self.send_json(400, {"error": "Dữ liệu học kèm không hợp lệ."})
                clean_tutoring = sanitize_tutoring_payload(body)
                db["tutoring"] = clean_tutoring
                save_db(db, keys=["tutoring"])
                return self.send_json(200, {"tutoring": clean_tutoring})

            if path == "/api/admin/k12-progress":
                if not isinstance(body, dict):
                    return self.send_json(400, {"error": "Dữ liệu tiến độ Khối 12 không hợp lệ."})
                clean_k12 = sanitize_k12_progress_payload(body)
                db["k12_progress"] = clean_k12
                save_db(db, keys=["k12_progress"])
                return self.send_json(200, {"k12Progress": clean_k12})

            if path == "/api/admin/latex-bank/custom-nodes":
                bank = ensure_latex_bank(db)
                chapters_in = body.get("chapters") if isinstance(body, dict) and isinstance(body.get("chapters"), list) else []
                lessons_in = body.get("lessons") if isinstance(body, dict) and isinstance(body.get("lessons"), list) else []
                clean_ch = []
                for ch in chapters_in[:60]:
                    if not isinstance(ch, dict):
                        continue
                    cid = str(ch.get("id") or "").strip()[:60]
                    title = str(ch.get("title") or "").strip()[:160]
                    grade = str(ch.get("grade") or "12").strip()
                    if cid and title and grade in ("10", "11", "12"):
                        clean_ch.append({
                            "id": cid,
                            "grade": grade,
                            "volume": str(ch.get("volume") or "Chuyên đề").strip()[:40],
                            "title": title,
                        })
                clean_ls = []
                for ls in lessons_in[:240]:
                    if not isinstance(ls, dict):
                        continue
                    lid = str(ls.get("id") or "").strip()[:60]
                    cid = str(ls.get("chapterId") or "").strip()[:60]
                    title = str(ls.get("title") or "").strip()[:160]
                    grade = str(ls.get("grade") or "12").strip()
                    if lid and cid and title and grade in ("10", "11", "12"):
                        clean_ls.append({
                            "id": lid,
                            "grade": grade,
                            "chapterId": cid,
                            "code": str(ls.get("code") or "Bài").strip()[:30],
                            "title": title,
                        })
                clean_overrides = {}
                ov_in = body.get("treeOverrides") if isinstance(body, dict) and isinstance(body.get("treeOverrides"), dict) else {}
                for g_key in ("10", "11", "12"):
                    if g_key not in ov_in or not isinstance(ov_in[g_key], list):
                        continue
                    g_chapters = []
                    for ch in ov_in[g_key][:40]:
                        if not isinstance(ch, dict):
                            continue
                        cid = str(ch.get("id") or "").strip()[:60]
                        title = str(ch.get("title") or "").strip()[:180]
                        roman = str(ch.get("roman") or "").strip()[:16]
                        if not cid or not title:
                            continue
                        ls_out = []
                        for ls in (ch.get("lessons") if isinstance(ch.get("lessons"), list) else [])[:60]:
                            if not isinstance(ls, dict):
                                continue
                            lid = str(ls.get("id") or "").strip()[:60]
                            ltitle = str(ls.get("title") or "").strip()[:180]
                            lcode = str(ls.get("code") or "").strip()[:24]
                            if lid and ltitle:
                                ls_out.append({"id": lid, "code": lcode, "title": ltitle})
                        g_chapters.append({"id": cid, "roman": roman, "title": title, "lessons": ls_out})
                    clean_overrides[g_key] = g_chapters

                bank["customNodes"] = {
                    "chapters": clean_ch,
                    "lessons": clean_ls,
                    "treeOverrides": clean_overrides,
                }
                save_db(db, keys=["latex_bank"])
                return self.send_json(200, {"customNodes": bank["customNodes"]})

            if path.startswith("/api/admin/latex-bank/questions/"):
                qid = unquote(path.split("/api/admin/latex-bank/questions/", 1)[1]).strip("/")
                bank = ensure_latex_bank(db)
                idx_q = next((i for i, q in enumerate(bank["questions"]) if q.get("id") == qid), -1)
                if idx_q < 0:
                    return self.send_json(404, {"error": "Không tìm thấy câu hỏi trong ngân hàng."})
                existing_q = bank["questions"][idx_q]
                updated_q = sanitize_bank_question(body if isinstance(body, dict) else {}, existing=existing_q)
                if "latex" in (body or {}) and not isinstance((body or {}).get("preview"), dict):
                    pr = parse_latex_bank_blocks(updated_q["latex"], compile_tikz=updated_q["hasTikz"])
                    if pr["items"]:
                        p0 = pr["items"][0]
                        if "qtype" not in (body or {}):
                            updated_q["qtype"] = p0["qtype"]
                        updated_q["exTag"] = updated_q["exTag"] or p0["exTag"]
                        updated_q["hasSolution"] = p0["hasSolution"]
                        updated_q["hasTikz"] = p0["hasTikz"]
                        updated_q["answerSummary"] = p0["answerSummary"]
                        updated_q["preview"] = p0["preview"]
                bank["questions"][idx_q] = updated_q
                save_db(db, keys=["latex_bank"])
                return self.send_json(200, {"question": updated_q})

            if path.startswith("/api/admin/study-games/") and path.endswith("/stats"):
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập."})
                sub = path.split("/api/admin/study-games/", 1)[1]
                game_id = unquote(sub[:-len("/stats")].strip("/"))
                raw_games = db.get("study_games") if isinstance(db.get("study_games"), list) else []
                game = next((g for g in raw_games if isinstance(g, dict) and g.get("id") == game_id), None)
                if not game:
                    return self.send_json(404, {"error": "Không tìm thấy bài tập game."})
                analytics_g = build_study_game_analytics(db, game)
                qs_list = game.get("questions") if isinstance(game.get("questions"), list) else []
                return self.send_json(200, {
                    "game": {
                        "id": game_id,
                        "title": game.get("title") or "",
                        "grade": game.get("grade") or "",
                        "chapter": game.get("chapter") or "",
                        "shellId": game.get("shellId") or "temple",
                        "counts": {
                            "mcq": sum(1 for q in qs_list if q.get("type") == "mcq"),
                            "true_false": sum(1 for q in qs_list if q.get("type") == "true_false"),
                            "short_answer": sum(1 for q in qs_list if q.get("type") == "short_answer"),
                            "total": len(qs_list),
                        },
                    },
                    **analytics_g,
                })

            if path == "/api/admin/omr/exams":
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập."})
                exams_list = ensure_omr_exams(db)
                return self.send_json(200, {
                    "exams": [omr_exam_summary(e) for e in exams_list],
                    "presets": ensure_omr_presets(db),
                })

            if path.startswith("/api/admin/omr/exams/"):
                if user["role"] != "admin":
                    return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền truy cập."})
                exam_id = urllib.parse.unquote(path.split("/api/admin/omr/exams/", 1)[1]).strip("/")
                exams_list = ensure_omr_exams(db)
                found = next((e for e in exams_list if e.get("id") == exam_id), None)
                if not found:
                    return self.send_json(404, {"error": "Không tìm thấy bài chấm phiếu."})
                return self.send_json(200, {"exam": found})

            if path == "/api/admin/gradebook":
                if not isinstance(body, dict) or not isinstance(body.get("classes"), dict):
                    return self.send_json(400, {"error": "Dữ liệu Sổ điểm không hợp lệ."})
                clean_gb = {"classes": body["classes"]}
                db["gradebook"] = clean_gb
                save_db(db, keys=["gradebook"])
                return self.send_json(200, {"gradebook": clean_gb})

            # Save Math Review Curriculum & Custom Box Presets (Admin only)
            if path == "/api/admin/review-curriculum":
                if not isinstance(body, dict) or not isinstance(body.get("grades"), list):
                    return self.send_json(400, {"error": "Dữ liệu chương trình Ôn tập không hợp lệ."})
                grades_data = body["grades"]
                grades_data, tikz_warnings, pending_pdfs, batch_pdf = compile_tikz_in_review_obj(grades_data)
                clean_rc = {
                    "version": int(body.get("version") or 1),
                    "updatedAt": now_iso(),
                    "boxPresets": body.get("boxPresets") if isinstance(body.get("boxPresets"), list) else [],
                    "grades": grades_data,
                }
                db["review_curriculum"] = clean_rc
                save_db(db, keys=["review_curriculum"])
                return self.send_json(
                    200,
                    {
                        "reviewCurriculum": clean_rc,
                        "warnings": tikz_warnings,
                        "pendingTikzPdfs": pending_pdfs,
                        "pendingTikzBatchPdf": batch_pdf,
                    },
                )

            # Update Classroom Newsfeed Post (Admin) — syncs optional linked assignment
            if path.startswith("/api/admin/posts/"):
                post_id = path.split("/api/admin/posts/", 1)[1]
                post = next((p for p in db.get("posts", []) if p["id"] == post_id), None)
                if not post:
                    return self.send_json(404, {"error": "Không tìm thấy bài viết."})

                next_title = str(body["title"]).strip() if "title" in body else post.get("title", "")
                next_target_all = bool(body["targetAll"]) if "targetAll" in body else bool(post.get("targetAll", True))
                next_target_classes = list(body["targetClasses"]) if "targetClasses" in body else list(post.get("targetClasses", []))

                asg_changed = False
                linked_asg = None
                if "assignmentConfig" in body and isinstance(body["assignmentConfig"], dict):
                    asg_cfg = body["assignmentConfig"]
                    cur_asg_id = str(post.get("linkedAssignmentId", "")).strip()
                    cur_idx = next((i for i, a in enumerate(db.get("assignments", [])) if a["id"] == cur_asg_id), -1) if cur_asg_id else -1
                    if asg_cfg.get("enabled"):
                        existing_asg = db["assignments"][cur_idx] if cur_idx >= 0 else None
                        linked_asg, err = build_or_update_assignment(
                            db,
                            asg_cfg,
                            existing=existing_asg,
                            default_title=next_title,
                            default_target_all=next_target_all,
                            default_target_classes=next_target_classes,
                            linked_post_id=post_id,
                        )
                        if err:
                            return self.send_json(400, {"error": err})
                        if cur_idx >= 0:
                            db["assignments"][cur_idx] = linked_asg
                        else:
                            db.setdefault("assignments", []).insert(0, linked_asg)
                        post["linkedAssignmentId"] = linked_asg["id"]
                        asg_changed = True
                    else:
                        if cur_idx >= 0 and db["assignments"][cur_idx].get("linkedPostId") == post_id:
                            db["assignments"].pop(cur_idx)
                        post["linkedAssignmentId"] = ""
                        asg_changed = True

                if "title" in body:
                    post["title"] = next_title
                if "content" in body:
                    post["content"] = str(body["content"]).strip()
                if "targetAll" in body:
                    post["targetAll"] = next_target_all
                if "targetClasses" in body:
                    post["targetClasses"] = next_target_classes
                if "pinned" in body:
                    post["pinned"] = bool(body["pinned"])
                if "attachments" in body and isinstance(body["attachments"], list):
                    post["attachments"] = body["attachments"]
                post["updatedAt"] = now_iso()
                save_db(db, keys=["posts", "assignments"] if asg_changed else ["posts"])
                return self.send_json(200, {"post": post, "assignment": linked_asg})

            # Update Notification Templates & Monthly Tuition Reminder Settings (Admin)
            if path == "/api/admin/notification-settings":
                cur = ensure_notification_settings(db)
                if isinstance(body.get("postTemplate"), dict):
                    cur["postTemplate"] = {
                        "title": str(body["postTemplate"].get("title") or cur["postTemplate"]["title"]).strip(),
                        "body": str(body["postTemplate"].get("body") if "body" in body["postTemplate"] else cur["postTemplate"]["body"]).strip(),
                    }
                if isinstance(body.get("assignmentTemplate"), dict):
                    cur["assignmentTemplate"] = {
                        "title": str(body["assignmentTemplate"].get("title") or cur["assignmentTemplate"]["title"]).strip(),
                        "body": str(body["assignmentTemplate"].get("body") if "body" in body["assignmentTemplate"] else cur["assignmentTemplate"]["body"]).strip(),
                    }
                if isinstance(body.get("tuitionReminder"), dict):
                    tr_in = body["tuitionReminder"]
                    prev_tr = cur["tuitionReminder"]
                    try:
                        dom = max(1, min(28, int(tr_in.get("dayOfMonth", prev_tr["dayOfMonth"]))))
                    except Exception:
                        dom = prev_tr["dayOfMonth"]
                    t_val = str(tr_in.get("time") or prev_tr["time"]).strip()
                    if not re.match(r"^\d{2}:\d{2}$", t_val):
                        t_val = prev_tr["time"]
                    cur["tuitionReminder"] = {
                        "enabled": bool(tr_in.get("enabled", prev_tr["enabled"])),
                        "dayOfMonth": dom,
                        "time": t_val,
                        "onlyUnpaid": bool(tr_in.get("onlyUnpaid", prev_tr["onlyUnpaid"])),
                        "title": str(tr_in.get("title") or prev_tr["title"]).strip(),
                        "body": str(tr_in.get("body") if "body" in tr_in else prev_tr["body"]).strip(),
                        "lastSentMonth": prev_tr.get("lastSentMonth", ""),
                    }
                db.setdefault("settings", {})["notificationSettings"] = cur
                save_db(db, keys=["settings"])
                return self.send_json(200, {"notificationSettings": ensure_notification_settings(db)})

            # Update Notification (Admin)
            if path.startswith("/api/admin/notifications/"):
                ntf_id = path.split("/api/admin/notifications/", 1)[1]
                ntfs = ensure_notifications(db)
                idx = next((i for i, n in enumerate(ntfs) if n.get("id") == ntf_id), -1)
                if idx < 0:
                    return self.send_json(404, {"error": "Không tìm thấy thông báo."})
                existing_ntf = ntfs[idx]
                l_asg_id = str(body.get("linkedAssignmentId") or existing_ntf.get("linkedAssignmentId") or "").strip()
                asg_obj = next((a for a in db.get("assignments", []) if a.get("id") == l_asg_id), None) if l_asg_id else None
                updated_ntf, err = build_notification_record(
                    body,
                    existing=existing_ntf,
                    asg_due_at=asg_obj.get("dueAt", "") if asg_obj else "",
                )
                if err:
                    return self.send_json(400, {"error": err})
                ntfs[idx] = updated_ntf
                save_db(db, keys=["notifications"])
                push_report = None
                if updated_ntf.get("status") == "sent" and (
                    existing_ntf.get("status") != "sent" or str(body.get("sendMode") or "").lower() == "now"
                ):
                    push_report = trigger_webpush_for_notification(updated_ntf, db, sync=True)
                return self.send_json(200, {
                    "notification": format_notification_for_admin(updated_ntf, db),
                    "pushReport": push_report,
                })

            # Update Study Game Assignment (Admin)
            # Fast per-grade / per-class visibility update (Admin)
            if path.startswith("/api/admin/study-games/") and path.endswith("/visibility"):
                sub = path.split("/api/admin/study-games/", 1)[1]
                game_id = unquote(sub[:-len("/visibility")].strip("/"))
                games = db.setdefault("study_games", [])
                idx = next((i for i, g in enumerate(games) if isinstance(g, dict) and g.get("id") == game_id), -1)
                if idx < 0:
                    return self.send_json(404, {"error": "Không tìm thấy bài tập game."})
                cur = games[idx]
                vis = normalize_game_visibility(cur, body.get("visibility") if isinstance(body.get("visibility"), dict) else body)
                open_at = str(body.get("openAt", cur.get("openAt", ""))).strip()
                due_at = str(body.get("dueAt", cur.get("dueAt", ""))).strip()
                updated_game = {
                    **cur,
                    "visibility": vis,
                    "visible": bool(vis["grades"] or vis["classes"]),
                    "openAt": open_at,
                    "dueAt": due_at,
                    "updatedAt": now_iso(),
                }
                games[idx] = updated_game
                save_db(db, keys=["study_games"])
                return self.send_json(200, {"game": {k: v for k, v in updated_game.items() if k != "questions"}})

            if path.startswith("/api/admin/study-games/"):
                game_id = unquote(path.split("/api/admin/study-games/", 1)[1].strip("/"))
                games = db.setdefault("study_games", [])
                idx = next((i for i, g in enumerate(games) if isinstance(g, dict) and g.get("id") == game_id), -1)
                if idx < 0:
                    return self.send_json(404, {"error": "Không tìm thấy bài tập game."})
                cur = games[idx]
                shell_id = str(body.get("shellId", cur.get("shellId", "temple"))).strip()
                if shell_id not in ("temple", "fortress", "train", "submarine", "alchemy", "potion", "apollo"):
                    return self.send_json(400, {"error": "Vỏ game không hợp lệ."})
                qs_list = body.get("questions", cur.get("questions", []))
                if not isinstance(qs_list, list) or len(qs_list) == 0:
                    return self.send_json(400, {"error": "Bài tập game cần có ít nhất 1 câu hỏi."})
                try:
                    pass_rate = int(round(float(body.get("passRate", cur.get("passRate", 70)))))
                except (TypeError, ValueError):
                    pass_rate = int(cur.get("passRate", 70) or 70)
                pass_rate = max(0, min(100, pass_rate))
                temp_g = {
                    "visible": bool(body.get("visible", cur.get("visible", True))),
                    "targetGrade": str(body.get("targetGrade", cur.get("targetGrade", "all"))).strip() or "all",
                    "targetClass": str(body.get("targetClass", cur.get("targetClass", "all"))).strip() or "all",
                }
                vis = normalize_game_visibility(temp_g, body.get("visibility") if isinstance(body.get("visibility"), dict) else cur.get("visibility"))
                updated_game = {
                    **cur,
                    "shellId": shell_id,
                    "grade": str(body.get("grade", cur.get("grade", ""))).strip(),
                    "chapter": str(body.get("chapter", cur.get("chapter", ""))).strip(),
                    "title": str(body.get("title", cur.get("title", ""))).strip(),
                    "subtitle": str(body.get("subtitle", cur.get("subtitle", ""))).strip(),
                    "targetGrade": temp_g["targetGrade"],
                    "targetClass": temp_g["targetClass"],
                    "visible": bool(vis["grades"] or vis["classes"]),
                    "visibility": vis,
                    "openAt": str(body.get("openAt", cur.get("openAt", ""))).strip(),
                    "dueAt": str(body.get("dueAt", cur.get("dueAt", ""))).strip(),
                    "passRate": pass_rate,
                    "sourceLabel": str(body.get("sourceLabel", cur.get("sourceLabel", ""))).strip(),
                    "questions": qs_list,
                    "updatedAt": now_iso(),
                }
                games[idx] = updated_game
                save_db(db, keys=["study_games"])
                return self.send_json(200, {"game": updated_game})

            # Update HTML Model metadata / visibility / file (Admin)
            if path.startswith("/api/models/"):
                model_id = path.split("/api/models/", 1)[1]
                updated = STORE.update_model(model_id, body)
                if not updated:
                    return self.send_json(404, {"error": "Không tìm thấy mô hình."})
                return self.send_json(200, {"model": updated})

            return self.send_json(404, {"error": "API không tồn tại."})

    def do_DELETE(self):
        return self._safe_handle(self._do_DELETE)

    def _do_DELETE(self):
        parsed = urlparse(self.path)
        path = parsed.path
        if LIVE_GAME.handle_http(self, "DELETE", parsed):
            return
        if not path.startswith("/api/"):
            return self.send_error(404)

        with LOCK:
            db = load_db()
            user, _ = self.get_auth_user(db)
            if not user:
                return self.send_json(401, {"error": "Vui lòng đăng nhập."})
            if user["role"] != "admin":
                return self.send_json(403, {"error": "Chỉ tài khoản Giáo viên (Admin) mới có quyền xóa."})

            if path == "/api/admin/omr/presets":
                try:
                    body = self.read_body_json()
                except Exception:
                    body = {}
                raw_presets = body.get("presets") if isinstance(body, dict) else None
                if not isinstance(raw_presets, list):
                    return self.send_json(400, {"error": "Danh sách mẫu cấu trúc không hợp lệ."})
                clean_presets = sanitize_omr_presets(raw_presets)
                db["omr_presets"] = clean_presets
                save_db(db, keys=["omr_presets"])
                return self.send_json(200, {"presets": clean_presets})

            if path.startswith("/api/admin/omr/exams/") and "/sheets/" in path:
                rest = path[len("/api/admin/omr/exams/") :]
                exam_id, sheet_id = rest.split("/sheets/", 1)
                exam_id = urllib.parse.unquote(exam_id).strip("/")
                sheet_id = urllib.parse.unquote(sheet_id).strip("/")
                exams_list = ensure_omr_exams(db)
                target = next((e for e in exams_list if e.get("id") == exam_id), None)
                if not target:
                    return self.send_json(404, {"error": "Không tìm thấy bài chấm phiếu."})
                target["sheets"] = [s for s in target.get("sheets", []) if s.get("id") != sheet_id]
                target["updatedAt"] = now_iso()
                save_db(db, keys=["omr_exams"])
                return self.send_json(200, {"ok": True, "exam": target})

            if path.startswith("/api/admin/omr/exams/"):
                exam_id = urllib.parse.unquote(path.split("/api/admin/omr/exams/", 1)[1]).strip("/")
                exams_list = ensure_omr_exams(db)
                db["omr_exams"] = [e for e in exams_list if e.get("id") != exam_id]
                save_db(db, keys=["omr_exams"])
                return self.send_json(200, {"ok": True})

            if path.startswith("/api/admin/latex-bank/questions/"):
                qid = unquote(path.split("/api/admin/latex-bank/questions/", 1)[1]).strip("/")
                bank = ensure_latex_bank(db)
                before = len(bank["questions"])
                bank["questions"] = [q for q in bank["questions"] if q.get("id") != qid]
                if len(bank["questions"]) == before:
                    return self.send_json(404, {"error": "Không tìm thấy câu hỏi cần xóa."})
                save_db(db, keys=["latex_bank"])
                return self.send_json(200, {"ok": True})

            if path == "/api/admin/analytics":
                db["analytics"] = build_default_analytics()
                save_db(db, keys=["analytics"])
                return self.send_json(200, {"ok": True, "analytics": db["analytics"]})

            if path.startswith("/api/admin/exams/"):
                exam_id = unquote(path.split("/api/admin/exams/", 1)[1]).strip("/")
                db["exams"] = [e for e in db["exams"] if e["id"] != exam_id]
                removed_asg_ids = {a["id"] for a in db["assignments"] if a.get("examId") == exam_id}
                changed_keys = ["exams"]
                if removed_asg_ids:
                    db["assignments"] = [a for a in db["assignments"] if a.get("examId") != exam_id]
                    changed_keys.append("assignments")
                    posts_changed = False
                    for p in db.get("posts", []):
                        if p.get("linkedAssignmentId") in removed_asg_ids:
                            p["linkedAssignmentId"] = ""
                            posts_changed = True
                    if posts_changed:
                        changed_keys.append("posts")
                    drafts_changed = False
                    if isinstance(db.get("assignment_drafts"), dict):
                        for dk in [
                            k for k in db["assignment_drafts"]
                            if any(k.startswith(f"{aid}:") for aid in removed_asg_ids)
                        ]:
                            db["assignment_drafts"].pop(dk, None)
                            drafts_changed = True
                    if drafts_changed:
                        changed_keys.append("assignment_drafts")
                save_db(db, keys=changed_keys)
                return self.send_json(200, {"ok": True})

            if path.startswith("/api/admin/students/"):
                stu_id = unquote(path.split("/api/admin/students/", 1)[1]).strip("/")
                db["users"] = [u for u in db["users"] if not (u["id"] == stu_id and u["role"] == "student")]
                asg_changed = False
                for a in db["assignments"]:
                    old_sids = a.get("studentIds", [])
                    new_sids = [sid for sid in old_sids if sid != stu_id]
                    if len(new_sids) != len(old_sids):
                        a["studentIds"] = new_sids
                        asg_changed = True
                    if isinstance(a.get("manualChecks"), dict) and stu_id in a["manualChecks"]:
                        a["manualChecks"].pop(stu_id, None)
                        asg_changed = True
                save_db(db, keys=["users", "assignments"] if asg_changed else ["users"])
                return self.send_json(200, {"ok": True})

            if path.startswith("/api/admin/assignments/"):
                asg_id = unquote(path.split("/api/admin/assignments/", 1)[1]).strip("/")
                db["assignments"] = [a for a in db["assignments"] if a["id"] != asg_id]
                posts_changed = False
                for p in db.get("posts", []):
                    if p.get("linkedAssignmentId") == asg_id:
                        p["linkedAssignmentId"] = ""
                        posts_changed = True
                draft_prefix = f"{asg_id}:"
                drafts_changed = False
                if isinstance(db.get("assignment_drafts"), dict):
                    for dk in [k for k in db["assignment_drafts"] if k.startswith(draft_prefix)]:
                        db["assignment_drafts"].pop(dk, None)
                        drafts_changed = True
                changed_keys = ["assignments"]
                if posts_changed:
                    changed_keys.append("posts")
                if drafts_changed:
                    changed_keys.append("assignment_drafts")
                save_db(db, keys=changed_keys)
                return self.send_json(200, {"ok": True})

            if path.startswith("/api/admin/posts/"):
                post_id = path.split("/api/admin/posts/", 1)[1]
                target = next((p for p in db.get("posts", []) if p["id"] == post_id), None)
                linked_asg_id = ""
                if target:
                    linked_asg_id = str(target.get("linkedAssignmentId", "")).strip()
                    for att in target.get("attachments", []):
                        if att.get("fileId"):
                            STORE.delete_file(att["fileId"])
                db["posts"] = [p for p in db.get("posts", []) if p["id"] != post_id]
                if linked_asg_id:
                    db["assignments"] = [
                        a
                        for a in db.get("assignments", [])
                        if not (a["id"] == linked_asg_id and a.get("linkedPostId") == post_id)
                    ]
                    save_db(db, keys=["posts", "assignments"])
                else:
                    save_db(db, keys=["posts"])
                return self.send_json(200, {"ok": True})

            if path.startswith("/api/admin/files/"):
                file_id = path.split("/api/admin/files/", 1)[1]
                STORE.delete_file(file_id)
                posts_changed = False
                for p in db.get("posts", []):
                    orig_len = len(p.get("attachments", []))
                    if orig_len:
                        p["attachments"] = [a for a in p["attachments"] if a.get("fileId") != file_id]
                        if len(p["attachments"]) != orig_len:
                            posts_changed = True
                if posts_changed:
                    save_db(db, keys=["posts"])
                return self.send_json(200, {"ok": True, "stats": STORE.get_storage_stats(db)})

            if path.startswith("/api/admin/notifications/"):
                ntf_id = path.split("/api/admin/notifications/", 1)[1]
                db["notifications"] = [n for n in ensure_notifications(db) if n.get("id") != ntf_id]
                save_db(db, keys=["notifications"])
                return self.send_json(200, {"ok": True})

            if path.startswith("/api/admin/study-games/"):
                game_id = unquote(path.split("/api/admin/study-games/", 1)[1].strip("/"))
                db["study_games"] = [g for g in db.get("study_games", []) if isinstance(g, dict) and g.get("id") != game_id]
                save_db(db, keys=["study_games"])
                return self.send_json(200, {"ok": True})

            if path.startswith("/api/models/"):
                model_id = path.split("/api/models/", 1)[1]
                STORE.delete_model(model_id)
                return self.send_json(200, {"ok": True})

            return self.send_json(404, {"error": "API không tồn tại."})


def main():
    default_port = int(os.environ.get("PORT", "8085"))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else default_port
    init_db()
    sched_thread = threading.Thread(target=_notification_scheduler_loop, daemon=True)
    sched_thread.start()
    server = ThreadingHTTPServer(("0.0.0.0", port), EduLabHandler)
    server.daemon_threads = True
    print(f"Lớp toán thầy Hoàng Server running at http://localhost:{port} (storage: {STORE.mode})")
    sys.stdout.flush()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
