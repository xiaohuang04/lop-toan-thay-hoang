r"""
Gemini Vision AI PDF -> Structured Vietnamese 2025 Math Exam & LaTeX Converter.
Zero external dependencies — uses Python 3.12 standard library (urllib) only.

Uses the Gemini Interactions API (/v1beta/interactions) with inline PDF bytes
and strict JSON Schema structured output so EVERY PDF (Word/MathType export,
LaTeX/TikZ PDF, or scanned photo PDF) is converted into:
  - 4 structured parts: part1 (MC), part2 (True/False), part3 (Short Answer), part4 (Essay)
  - High-precision LaTeX math (\dfrac, \overrightarrow, ^\circ, tight coordinates)
  - Normalized figure bounding boxes (page + [ymin, xmin, ymax, xmax] on 0..1000 scale)
    for client-side high-DPI cropping with PDF.js
  - Clean ex_test LaTeX source export
"""

from __future__ import annotations

import json
import os
import re
import time
import urllib.error
import urllib.request
from typing import Any

INTERACTIONS_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions"
API_REVISION = "2026-05-20"

AVAILABLE_GEMINI_MODELS = [
    {
        "id": "gemini-4-hydrogen",
        "label": "Gemini 4 Hydrogen (Mới nhất · Thông minh)",
    },
    {
        "id": "gemini-3.8-flash",
        "label": "Gemini 3.8 Flash (Chính xác cao)",
    },
    {
        "id": "gemini-3.6-flash",
        "label": "Gemini 3.6 Flash (Cân bằng)",
    },
    {
        "id": "gemini-3.5-flash-lite",
        "label": "Gemini 3.5 Flash-Lite (Siêu nhanh)",
    },
]

DEFAULT_GEMINI_MODEL = "gemini-3.8-flash"


class GeminiPdfError(Exception):
    def __init__(self, message: str, *, code: str = "GEMINI_ERROR", http_status: int = 400):
        super().__init__(message)
        self.code = code
        self.http_status = http_status


def mask_api_key(key: str) -> str:
    k = str(key or "").strip()
    if not k:
        return ""
    if len(k) <= 10:
        return k[:2] + "..." + k[-2:]
    return f"{k[:6]}...{k[-4:]}"


def resolve_gemini_config(db: dict | None) -> dict[str, Any]:
    """Resolve effective Gemini API key and model from db['settings'] or GEMINI_API_KEY env var."""
    settings = (db or {}).get("settings")
    if not isinstance(settings, dict):
        settings = {}

    db_key = str(settings.get("geminiApiKey") or "").strip()
    env_key = str(os.environ.get("GEMINI_API_KEY") or "").strip()
    effective_key = db_key or env_key
    source = "db" if db_key else ("env" if env_key else "none")

    model = str(settings.get("geminiModel") or "").strip() or DEFAULT_GEMINI_MODEL

    return {
        "apiKey": effective_key,
        "configured": bool(effective_key),
        "source": source,
        "maskedKey": mask_api_key(effective_key),
        "model": model,
        "availableModels": AVAILABLE_GEMINI_MODELS,
    }


def _extract_interaction_text(resp_json: dict[str, Any]) -> str:
    """Extract text output robustly from a Gemini Interactions API JSON response (steps & legacy outputs)."""
    if not isinstance(resp_json, dict):
        return ""
    direct = resp_json.get("output_text")
    if isinstance(direct, str) and direct.strip():
        return direct.strip()

    texts: list[str] = []

    # 1. Modern Interactions API (Api-Revision: 2026-05-20+): resp["steps"]
    steps = resp_json.get("steps")
    if isinstance(steps, list):
        for step in steps:
            if not isinstance(step, dict):
                continue
            stype = step.get("type")
            if stype in ("user_input", "thought", "thinking"):
                continue
            content = step.get("content")
            if isinstance(content, list):
                for part in content:
                    if isinstance(part, dict) and part.get("type") == "text" and isinstance(part.get("text"), str):
                        texts.append(part["text"])
            elif isinstance(content, str) and content.strip():
                texts.append(content)
            elif stype == "text" and isinstance(step.get("text"), str):
                texts.append(step["text"])
    if texts:
        return "\n".join(texts).strip()

    # 2. Legacy Interactions API: resp["outputs"]
    outputs = resp_json.get("outputs")
    if isinstance(outputs, list):
        for item in outputs:
            if not isinstance(item, dict):
                continue
            itype = item.get("type")
            if itype == "text" and isinstance(item.get("text"), str):
                texts.append(item["text"])
            elif isinstance(item.get("content"), list):
                for part in item["content"]:
                    if isinstance(part, dict) and part.get("type") == "text" and isinstance(part.get("text"), str):
                        texts.append(part["text"])
            elif isinstance(item.get("text"), str) and itype != "thought":
                texts.append(item["text"])
    if texts:
        return "\n".join(texts).strip()

    # 3. Fallback if classic generateContent candidates shape
    candidates = resp_json.get("candidates")
    if isinstance(candidates, list) and candidates:
        parts = candidates[0].get("content", {}).get("parts", [])
        c_texts = [p.get("text", "") for p in parts if isinstance(p, dict) and isinstance(p.get("text"), str)]
        if c_texts:
            return "\n".join(c_texts).strip()
    return ""


def _post_gemini_interaction(
    api_key: str,
    payload: dict[str, Any],
    *,
    timeout_sec: int = 120,
) -> dict[str, Any]:
    body_bytes = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        INTERACTIONS_ENDPOINT,
        data=body_bytes,
        method="POST",
        headers={
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
            "Api-Revision": API_REVISION,
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return json.loads(raw)
    except urllib.error.HTTPError as e:
        raw_err = ""
        try:
            raw_err = e.read().decode("utf-8", errors="replace")
        except Exception:
            pass
        detail = ""
        try:
            err_obj = json.loads(raw_err)
            detail = (
                err_obj.get("error", {}).get("message")
                or err_obj.get("message")
                or raw_err[:240]
            )
        except Exception:
            detail = raw_err[:240]

        if e.code in (401, 403):
            raise GeminiPdfError(
                "Gemini API Key không hợp lệ hoặc không có quyền truy cập. Thầy hãy kiểm tra lại API Key trong Cài đặt Gemini AI.",
                code="INVALID_GEMINI_KEY",
                http_status=400,
            )
        if e.code == 429:
            raise GeminiPdfError(
                "Đã tạm chạm hạn mức gọi miễn phí của Gemini API (RPM/RPD). Thầy hãy chờ khoảng 1 phút rồi thử lại, hoặc chuyển sang model Gemini 3.5 Flash-Lite trong Cài đặt.",
                code="GEMINI_RATE_LIMIT",
                http_status=429,
            )
        if e.code == 400 and ("API key" in detail or "API_KEY" in detail):
            raise GeminiPdfError(
                "Gemini API Key không đúng định dạng hoặc chưa hợp lệ. Thầy hãy dán lại API Key từ Google AI Studio.",
                code="INVALID_GEMINI_KEY",
                http_status=400,
            )
        if e.code == 404:
            raise GeminiPdfError(
                f"Model Gemini hiện tại không khả dụng ({detail or '404'}). Thầy hãy chọn model khác trong Cài đặt Gemini AI.",
                code="GEMINI_MODEL_NOT_FOUND",
                http_status=400,
            )
        if e.code == 503:
            raise GeminiPdfError(
                f"Model {payload.get('model', '')} của Google Gemini đang tạm quá tải lượng truy cập (HTTP 503). Hệ thống sẽ tự thử lại hoặc chuyển model dự phòng.",
                code="GEMINI_OVERLOADED",
                http_status=503,
            )
        raise GeminiPdfError(
            f"Lỗi gọi Gemini API (HTTP {e.code}): {detail or str(e)}",
            code="GEMINI_HTTP_ERROR",
            http_status=502,
        )
    except urllib.error.URLError as e:
        raise GeminiPdfError(
            f"Không thể kết nối tới máy chủ Google Gemini API ({e.reason}). Hãy kiểm tra kết nối mạng.",
            code="GEMINI_NETWORK_ERROR",
            http_status=502,
        )
    except TimeoutError:
        raise GeminiPdfError(
            "Quá thời gian chờ Gemini xử lý file PDF (file quá dài hoặc mạng chậm). Thầy thử tách bớt trang hoặc chuyển sang model Gemini 3.5 Flash-Lite.",
            code="GEMINI_TIMEOUT",
            http_status=504,
        )


def _build_fallback_models(primary_model: str) -> list[str]:
    ordered = [primary_model] if primary_model else []
    for m in ("gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-4-hydrogen"):
        if m not in ordered:
            ordered.append(m)
    return ordered


def _post_with_fallback(
    api_key: str,
    payload: dict[str, Any],
    *,
    timeout_sec: int = 120,
) -> tuple[dict[str, Any], str]:
    """Call Gemini Interactions API with automatic retry + fallback to sibling models on HTTP 503/429/404/timeout."""
    models_to_try = _build_fallback_models(str(payload.get("model") or DEFAULT_GEMINI_MODEL).strip())
    last_err: GeminiPdfError | None = None

    for idx, mdl in enumerate(models_to_try):
        attempt_payload = dict(payload, model=mdl)
        # Retry once on transient 503 for the primary model before falling back
        max_tries = 2 if idx == 0 else 1
        for attempt in range(max_tries):
            try:
                resp = _post_gemini_interaction(api_key, attempt_payload, timeout_sec=timeout_sec)
                return resp, mdl
            except GeminiPdfError as ge:
                last_err = ge
                if ge.code in ("GEMINI_OVERLOADED", "GEMINI_RATE_LIMIT", "GEMINI_MODEL_NOT_FOUND", "GEMINI_TIMEOUT"):
                    if ge.code == "GEMINI_OVERLOADED" and attempt + 1 < max_tries:
                        time.sleep(1.0)
                        continue
                    # Fall through to next fallback model
                    break
                # Fatal errors (invalid API key, network error, etc.) fail immediately
                raise

    assert last_err is not None
    if last_err.code == "GEMINI_OVERLOADED":
        raise GeminiPdfError(
            "Các model Flash của Google Gemini hiện đều đang quá tải tạm thời (HTTP 503). Thầy hãy đợi khoảng 30–60 giây rồi thả lại file PDF nhé.",
            code="GEMINI_OVERLOADED",
            http_status=503,
        )
    raise last_err


def test_gemini_connection(api_key: str, model: str = DEFAULT_GEMINI_MODEL) -> dict[str, Any]:
    key = str(api_key or "").strip()
    if not key:
        raise GeminiPdfError(
            "Chưa có Gemini API Key để kiểm tra.",
            code="MISSING_GEMINI_KEY",
            http_status=400,
        )
    t0 = time.monotonic()
    resp, used_model = _post_with_fallback(
        key,
        {
            "model": model or DEFAULT_GEMINI_MODEL,
            "store": False,
            "input": [{"type": "text", "text": "Trả lời đúng 1 từ: OK"}],
        },
        timeout_sec=25,
    )
    elapsed_ms = int((time.monotonic() - t0) * 1000)
    reply = _extract_interaction_text(resp) or "OK"
    return {
        "ok": True,
        "model": used_model,
        "latencyMs": elapsed_ms,
        "reply": reply[:60],
    }


_FIGURE_SCHEMA = {
    "type": "object",
    "nullable": True,
    "description": "Set only if the question contains a visual diagram, graph, geometric figure, or illustration to crop from the PDF page; otherwise null.",
    "properties": {
        "page": {
            "type": "integer",
            "description": "1-based PDF page number where the diagram appears.",
        },
        "box_2d": {
            "type": "array",
            "description": "Tight bounding box [ymin, xmin, ymax, xmax] on a 0..1000 normalized page scale covering ONLY the diagram/figure (excluding surrounding question text).",
            "items": {"type": "integer"},
        },
    },
    "required": ["page", "box_2d"],
}

_EXAM_RESPONSE_SCHEMA = {
    "type": "object",
    "properties": {
        "title": {
            "type": "string",
            "description": "Tiêu đề đề thi / đề cương nhận diện được từ trang đầu (không để rỗng).",
        },
        "subject": {
            "type": "string",
            "description": "Môn học và khối lớp nếu nhận diện được, ví dụ 'Toán học 10', 'Toán học 12'.",
        },
        "part1": {
            "type": "array",
            "description": "PHẦN I: Các câu trắc nghiệm nhiều phương án lựa chọn (A, B, C, D).",
            "items": {
                "type": "object",
                "properties": {
                    "stem": {"type": "string", "description": "Nội dung đề bài (KHÔNG gồm tiền tố 'Câu 1.'), công thức toán viết bằng LaTeX $...$."},
                    "options": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "key": {"type": "string", "enum": ["A", "B", "C", "D"]},
                                "text": {"type": "string", "description": "Nội dung phương án (KHÔNG gồm 'A.', 'B.', ...)."},
                            },
                            "required": ["key", "text"],
                        },
                    },
                    "answer": {
                        "type": "string",
                        "description": "Đáp án đúng ('A','B','C','D') NẾU đề có gạch chân/tô màu/bảng đáp án; nếu đề không có đáp án thì để chuỗi rỗng ''.",
                    },
                    "explanation": {"type": "string", "description": "Lời giải nếu có trong PDF, không thì để ''."},
                    "figure": _FIGURE_SCHEMA,
                },
                "required": ["stem", "options", "answer", "explanation"],
            },
        },
        "part2": {
            "type": "array",
            "description": "PHẦN II: Các câu trắc nghiệm Đúng / Sai gồm 4 ý a), b), c), d).",
            "items": {
                "type": "object",
                "properties": {
                    "stem": {"type": "string", "description": "Đề bài dẫn nhập (KHÔNG gồm 'Câu 1.')."},
                    "statements": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "key": {"type": "string", "enum": ["a", "b", "c", "d"]},
                                "text": {"type": "string", "description": "Nội dung mệnh đề (KHÔNG gồm 'a)', 'b)', ...)."},
                                "answer": {"type": "boolean", "description": "true nếu đề đánh dấu Đúng, false nếu Sai hoặc chưa có đáp án."},
                            },
                            "required": ["key", "text", "answer"],
                        },
                    },
                    "explanation": {"type": "string"},
                    "figure": _FIGURE_SCHEMA,
                },
                "required": ["stem", "statements", "explanation"],
            },
        },
        "part3": {
            "type": "array",
            "description": "PHẦN III: Các câu trắc nghiệm trả lời ngắn.",
            "items": {
                "type": "object",
                "properties": {
                    "stem": {"type": "string", "description": "Nội dung câu hỏi (KHÔNG gồm 'Câu 1.')."},
                    "answer": {"type": "string", "description": "Đáp số ngắn tối đa 4 ký tự nếu có trong PDF (VD '-1,5' hoặc '12'), không thì ''."},
                    "explanation": {"type": "string"},
                    "figure": _FIGURE_SCHEMA,
                },
                "required": ["stem", "answer", "explanation"],
            },
        },
        "part4": {
            "type": "array",
            "description": "PHẦN IV: Các câu tự luận (nếu có). Dùng thẻ <br/> để xuống dòng giữa các ý a), b), c).",
            "items": {
                "type": "object",
                "properties": {
                    "stem": {"type": "string", "description": "Nội dung câu tự luận (KHÔNG gồm 'Câu 1.' hay 'Bài 1.')."},
                    "explanation": {"type": "string"},
                    "figure": _FIGURE_SCHEMA,
                },
                "required": ["stem", "explanation"],
            },
        },
    },
    "required": ["title", "subject", "part1", "part2", "part3", "part4"],
}

_PDF_EXTRACTION_PROMPT = r"""Bạn là chuyên gia số hóa đề thi Toán học Việt Nam (chương trình GDPT 2018 / cấu trúc BGD 2025) sang LaTeX chuẩn xác 100%.

Hãy đọc toàn bộ các trang của file PDF đính kèm và trích xuất ĐẦY ĐỦ, CHÍNH XÁC từng câu hỏi vào đúng 4 phần JSON:
- `part1`: PHẦN I — Trắc nghiệm nhiều phương án lựa chọn (A, B, C, D).
- `part2`: PHẦN II — Trắc nghiệm Đúng/Sai (gồm 4 ý a, b, c, d).
- `part3`: PHẦN III — Trắc nghiệm trả lời ngắn.
- `part4`: PHẦN IV — Tự luận (nếu đề có phần tự luận; nếu câu có nhiều ý a), b) hãy xuống dòng bằng `<br/>` và in đậm `<strong>a)</strong>`, `<strong>b)</strong>`).

QUY TẮC QUAN TRỌNG VỀ CÔNG THỨC TOÁN LATEX (BẮT BUỘC TUÂN THỦ):
1. Mọi ký hiệu toán học, biến số, tọa độ, phân số, căn thức, hệ phương trình, số đo góc, vectơ đều phải bọc trong `$...$` (hoặc `$$...$$` nếu là công thức riêng dòng). Không bỏ sót các biểu thức như `(3;1)`, `A(-2;5)`, `x = 2`, `45^\circ`.
2. Phân số: LUÔN dùng `\dfrac{tử}{mẫu}` (không dùng `\frac` nhỏ, trừ khi nằm trong số mũ).
3. Vectơ: LUÔN dùng `\overrightarrow{...}` cho MỌI vectơ kể cả 1 chữ cái (VD: `\overrightarrow{a}`, `\overrightarrow{i}`, `\overrightarrow{j}`, `\overrightarrow{AB}` — KHÔNG dùng `\vec`).
4. Dấu độ: LUÔN dùng `^\circ` (VD: `45^\circ`, `150^\circ` — KHÔNG dùng `^o`).
5. Tọa độ và khoảng: KHÔNG thêm dấu cách quanh dấu `;` (VD: `A(2;1)`, `(0;-2)`, `[1;3)`).
6. Hệ phương trình / bất phương trình: dùng `\left\{\begin{aligned} ... \\ ... \end{aligned}\right.`.
7. Không giữ lại tiền tố số thứ tự câu (`Câu 1.`, `Bài 1.`), tiền tố đáp án (`A.`, `B.`, `a)`, `b)`), dòng `------ HẾT ------`, hay các lệnh căn lề thừa (`\choicew`, `\vspace`, `\noindent`).
8. Đáp án: Nếu PDF có đánh dấu đáp án đúng (gạch chân, tô màu đỏ/vàng, in đậm đáp án hoặc có Bảng đáp án ở cuối file) thì điền vào trường `answer`. Nếu PDF là đề trắng không có đáp án, để `answer` là chuỗi rỗng `""` (không tự đoán bừa).
9. HÌNH VẼ MINH HỌA (`figure`): Nếu câu hỏi có kèm hình vẽ, đồ thị hàm số, hình học không gian, miền nghiệm, sơ đồ hoặc ảnh minh họa trong PDF, HÃY ĐIỀN trường `figure` với:
   - `page`: số thứ tự trang PDF (bắt đầu từ 1).
   - `box_2d`: `[ymin, xmin, ymax, xmax]` theo thang chuẩn hóa `0..1000` (0 = mép trên/trái trang, 1000 = mép dưới/phải trang) bao gọn CHỈ vùng hình vẽ/đồ thị (không bao lẫn chữ đề bài). Nếu câu không có hình vẽ thì đặt `figure: null`.
10. Không bỏ sót bất kỳ câu hỏi nào từ trang đầu đến trang cuối. Chỉ xuất JSON đúng schema."""


def _normalize_ai_math_text(text: str) -> str:
    """Apply consistent Vietnamese math LaTeX conventions on AI-extracted text."""
    s = str(text or "").strip()
    if not s:
        return ""
    # Strip any accidental leading 'Câu 1.' or 'Bài 1:'
    s = re.sub(r"^(?:Câu|Bài)\s+\d+\s*[\.:\)]\s*", "", s, flags=re.IGNORECASE).strip()

    def _clean_math(m: re.Match) -> str:
        seg = m.group(0)
        seg = re.sub(r"(\^\{?|_\{?)?\\frac(?=\s*\{)", lambda x: x.group(0) if x.group(1) else r"\dfrac", seg)
        seg = re.sub(r"\\vec\s*\{([^{}]+)\}", r"\\overrightarrow{\1}", seg)
        seg = re.sub(r"\\vec\s+([A-Za-z0-9])", r"\\overrightarrow{\1}", seg)
        seg = re.sub(r"(\d)\s*\^\s*\{\s*[oO°]\s*\}", r"\1^\\circ", seg)
        seg = re.sub(r"(\d)\s*\^\s*[oO°](?![A-Za-z])", r"\1^\\circ", seg)
        seg = re.sub(r"(\d)\s*°", r"\1^\\circ", seg)
        seg = re.sub(r"(?:\\[,:! ]|\s)+(?=(?<!\\);)", "", seg)
        seg = re.sub(r"(?<!\\);(?:\\[,:! ]|\s)+", ";", seg)
        seg = seg.replace("<", "&lt;").replace(">", "&gt;")
        return seg

    s = re.sub(r"(\$\$[\s\S]*?\$\$|\$[^$\n]+\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))", _clean_math, s)
    s = s.replace("\r\n", "\n").replace("\r", "\n")
    s = re.sub(r"\n+", "<br/>", s)
    return s.strip()


def _valid_figure_box(fig: Any) -> dict[str, Any] | None:
    if not isinstance(fig, dict):
        return None
    try:
        page = int(fig.get("page", 0))
    except (TypeError, ValueError):
        return None
    box = fig.get("box_2d")
    if page < 1 or not isinstance(box, list) or len(box) != 4:
        return None
    try:
        y1, x1, y2, x2 = [int(round(float(v))) for v in box]
    except (TypeError, ValueError):
        return None
    y1 = max(0, min(1000, y1))
    x1 = max(0, min(1000, x1))
    y2 = max(0, min(1000, y2))
    x2 = max(0, min(1000, x2))
    if y2 - y1 < 25 or x2 - x1 < 25:
        return None
    return {"page": page, "box_2d": [y1, x1, y2, x2]}


def build_extest_latex_from_exam(exam: dict[str, Any]) -> str:
    """Generate clean Vietnamese ex_test LaTeX code from a parsed 4-part exam dict."""
    lines: list[str] = []
    title = str(exam.get("title") or "").strip()
    if title:
        lines.append(f"% {title}")
        lines.append("")

    def _html_to_tex(s: str) -> str:
        t = str(s or "")
        t = re.sub(r"EDULABPDFFIG_\d+END", "\n% [Hình vẽ minh họa]\n", t)
        t = re.sub(r'<div class="q-figure">[\s\S]*?</div>', "\n% [Hình vẽ minh họa]\n", t)
        t = re.sub(r"<br\s*/?>", "\n", t, flags=re.IGNORECASE)
        t = re.sub(r"<strong>([^<]+)</strong>", r"\\textbf{\1}", t)
        t = re.sub(r"<em>([^<]+)</em>", r"\\textit{\1}", t)
        t = re.sub(r"<[^>]+>", "", t)
        return t.strip()

    p1 = exam.get("part1") or []
    p2 = exam.get("part2") or []
    p3 = exam.get("part3") or []
    p4 = exam.get("part4") or []

    if p1:
        lines.append("% --- PHẦN I: Câu trắc nghiệm nhiều phương án lựa chọn ---")
        for q in p1:
            lines.append("\\begin{ex}")
            lines.append(_html_to_tex(q.get("stem", "")))
            lines.append("\\choice")
            ans = str(q.get("answer") or "").upper()
            for opt in q.get("options") or []:
                k = str(opt.get("key") or "").upper()
                otxt = _html_to_tex(opt.get("text", ""))
                prefix = "\\True " if ans and k == ans else ""
                lines.append(f"{{{prefix}{otxt}}}")
            expl = _html_to_tex(q.get("explanation", ""))
            if expl:
                lines.append(f"\\loigiai{{\n{expl}\n}}")
            lines.append("\\end{ex}\n")

    if p2:
        lines.append("% --- PHẦN II: Câu trắc nghiệm đúng sai ---")
        for q in p2:
            lines.append("\\begin{ex}")
            lines.append(_html_to_tex(q.get("stem", "")))
            lines.append("\\choiceTF")
            for st in q.get("statements") or []:
                stxt = _html_to_tex(st.get("text", ""))
                prefix = "\\True " if st.get("answer") else ""
                lines.append(f"{{{prefix}{stxt}}}")
            expl = _html_to_tex(q.get("explanation", ""))
            if expl:
                lines.append(f"\\loigiai{{\n{expl}\n}}")
            lines.append("\\end{ex}\n")

    if p3:
        lines.append("% --- PHẦN III: Câu trắc nghiệm trả lời ngắn ---")
        for q in p3:
            lines.append("\\begin{ex}")
            lines.append(_html_to_tex(q.get("stem", "")))
            ans = str(q.get("answer") or "").strip()
            lines.append(f"\\shortans{{{ans}}}")
            expl = _html_to_tex(q.get("explanation", ""))
            if expl:
                lines.append(f"\\loigiai{{\n{expl}\n}}")
            lines.append("\\end{ex}\n")

    if p4:
        lines.append("% --- PHẦN IV: Tự luận ---")
        for q in p4:
            lines.append("\\begin{ex}")
            lines.append(_html_to_tex(q.get("stem", "")))
            expl = _html_to_tex(q.get("explanation", ""))
            if expl:
                lines.append(f"\\loigiai{{\n{expl}\n}}")
            lines.append("\\end{ex}\n")

    return "\n".join(lines).strip()


def parse_pdf_with_gemini(
    pdf_base64: str,
    *,
    filename: str = "",
    api_key: str,
    model: str = DEFAULT_GEMINI_MODEL,
    for_presentation: bool = False,
) -> dict[str, Any]:
    """Send raw PDF bytes (base64) to Gemini Vision AI and return normalized 4-part exam/deck + figure crop boxes."""
    key = str(api_key or "").strip()
    if not key:
        raise GeminiPdfError(
            "Chưa cài đặt Gemini API Key để đọc file PDF. Hãy bấm nút 'Cài đặt Gemini AI' để dán API Key miễn phí từ Google AI Studio.",
            code="MISSING_GEMINI_KEY",
            http_status=400,
        )

    b64_clean = str(pdf_base64 or "").strip()
    if not b64_clean:
        raise GeminiPdfError("Thiếu dữ liệu file PDF.", code="EMPTY_PDF", http_status=400)
    # Inline PDF limit (~25MB base64 ≈ ~18MB binary — comfortably safe for web requests)
    if len(b64_clean) > 36 * 1024 * 1024:
        raise GeminiPdfError(
            "File PDF quá lớn (> 25 MB). Thầy hãy nén nhẹ hoặc tách bớt trang trước khi nạp.",
            code="PDF_TOO_LARGE",
            http_status=413,
        )

    use_model = str(model or "").strip() or DEFAULT_GEMINI_MODEL

    resp, used_model = _post_with_fallback(
        key,
        {
            "model": use_model,
            "store": False,
            "input": [
                {
                    "type": "document",
                    "data": b64_clean,
                    "mime_type": "application/pdf",
                },
                {
                    "type": "text",
                    "text": _PDF_EXTRACTION_PROMPT,
                },
            ],
            "response_format": {
                "type": "text",
                "mime_type": "application/json",
                "schema": _EXAM_RESPONSE_SCHEMA,
            },
        },
        timeout_sec=150,
    )
    use_model = used_model

    raw_text = _extract_interaction_text(resp)
    if not raw_text:
        raise GeminiPdfError(
            "Gemini không trả về nội dung văn bản cho file PDF này. Thầy hãy thử lại hoặc đổi model.",
            code="GEMINI_EMPTY_RESPONSE",
            http_status=502,
        )

    # Strip accidental markdown code fences if any
    cleaned_json = raw_text.strip()
    if cleaned_json.startswith("```"):
        cleaned_json = re.sub(r"^```(?:json)?\s*", "", cleaned_json)
        cleaned_json = re.sub(r"\s*```$", "", cleaned_json)

    try:
        parsed = json.loads(cleaned_json)
    except json.JSONDecodeError as e:
        raise GeminiPdfError(
            f"Dữ liệu JSON từ Gemini bị cắt ngang hoặc chưa hợp lệ ({e}). Nếu file PDF quá dài, thầy thử tách làm 2 phần.",
            code="GEMINI_INVALID_JSON",
            http_status=502,
        )

    stamp = hex(int(time.time() * 1000))[2:][-5:]
    pending_pdf_figures: list[dict[str, Any]] = []
    warnings: list[str] = []

    def _attach_figure(stem_html: str, raw_fig: Any) -> str:
        fig = _valid_figure_box(raw_fig)
        if not fig:
            return stem_html
        tok = f"EDULABPDFFIG_{len(pending_pdf_figures)}END"
        pending_pdf_figures.append({"token": tok, "page": fig["page"], "box_2d": fig["box_2d"]})
        if stem_html:
            return f"{stem_html}<br/>{tok}"
        return tok

    part1 = []
    for idx, q in enumerate(parsed.get("part1") or [], start=1):
        if not isinstance(q, dict):
            continue
        stem = _normalize_ai_math_text(q.get("stem", ""))
        stem = _attach_figure(stem, q.get("figure"))
        raw_opts = q.get("options") or []
        opt_map = {}
        for o in raw_opts:
            if isinstance(o, dict):
                k = str(o.get("key") or "").strip().upper()[:1]
                if k in ("A", "B", "C", "D"):
                    opt_map[k] = _normalize_ai_math_text(o.get("text", ""))
        options = [{"key": k, "text": opt_map.get(k, "")} for k in ("A", "B", "C", "D")]
        ans = str(q.get("answer") or "").strip().upper()[:1]
        if ans not in ("A", "B", "C", "D"):
            ans = "A"
            if not for_presentation:
                warnings.append(f"Phần I - Câu {idx}: Chưa thấy đáp án đúng trong PDF, tạm đặt A.")
        part1.append({
            "id": f"pdfai-p1-{idx}-{stamp}",
            "topic": "",
            "stem": stem,
            "options": options,
            "answer": ans,
            "explanation": _normalize_ai_math_text(q.get("explanation", "")),
        })

    part2 = []
    for idx, q in enumerate(parsed.get("part2") or [], start=1):
        if not isinstance(q, dict):
            continue
        stem = _normalize_ai_math_text(q.get("stem", ""))
        stem = _attach_figure(stem, q.get("figure"))
        raw_sts = q.get("statements") or []
        st_map = {}
        for st in raw_sts:
            if isinstance(st, dict):
                k = str(st.get("key") or "").strip().lower()[:1]
                if k in ("a", "b", "c", "d"):
                    st_map[k] = (_normalize_ai_math_text(st.get("text", "")), bool(st.get("answer")))
        statements = [
            {"key": k, "text": st_map.get(k, ("", False))[0], "answer": st_map.get(k, ("", False))[1]}
            for k in ("a", "b", "c", "d")
        ]
        part2.append({
            "id": f"pdfai-p2-{idx}-{stamp}",
            "topic": "",
            "stem": stem,
            "statements": statements,
            "explanation": _normalize_ai_math_text(q.get("explanation", "")),
        })

    part3 = []
    for idx, q in enumerate(parsed.get("part3") or [], start=1):
        if not isinstance(q, dict):
            continue
        stem = _normalize_ai_math_text(q.get("stem", ""))
        stem = _attach_figure(stem, q.get("figure"))
        ans = str(q.get("answer") or "").strip().replace(".", ",")[:4]
        if not ans:
            ans = "0"
            if not for_presentation:
                warnings.append(f"Phần III - Câu {idx}: Chưa thấy đáp số ngắn trong PDF, tạm đặt 0.")
        part3.append({
            "id": f"pdfai-p3-{idx}-{stamp}",
            "topic": "",
            "stem": stem,
            "answer": ans,
            "explanation": _normalize_ai_math_text(q.get("explanation", "")),
        })

    part4 = []
    for idx, q in enumerate(parsed.get("part4") or [], start=1):
        if not isinstance(q, dict):
            continue
        stem = _normalize_ai_math_text(q.get("stem", ""))
        stem = _attach_figure(stem, q.get("figure"))
        if stem:
            mp = 1.0
            m_pts = re.search(
                r"[\(\[]\s*(\d+(?:[.,]\d+)?)\s*(?:điểm|diem|đ)\s*\.?\s*[\)\]]",
                re.sub(r"<[^>]+>", " ", stem).replace("$", ""),
                flags=re.IGNORECASE,
            )
            if m_pts:
                try:
                    val = round(float(m_pts.group(1).replace(",", ".")), 2)
                    if 0 < val <= 10:
                        mp = val
                except (TypeError, ValueError):
                    pass
            part4.append({
                "id": f"pdfai-p4-{idx}-{stamp}",
                "topic": "",
                "stem": stem,
                "maxPoints": mp,
                "explanation": _normalize_ai_math_text(q.get("explanation", "")),
            })

    if len(part1) + len(part2) + len(part3) + len(part4) == 0:
        raise GeminiPdfError(
            "Không nhận diện được câu hỏi nào trong file PDF này.",
            code="NO_QUESTIONS_FOUND",
            http_status=400,
        )

    title_fallback = re.sub(r"\.pdf$", "", filename or "", flags=re.IGNORECASE).strip()
    title = str(parsed.get("title") or "").strip() or title_fallback or "Đề trích xuất từ PDF (Gemini AI)"
    subject = str(parsed.get("subject") or "").strip() or "Toán học"

    exam_obj = {
        "title": title,
        "subject": subject,
        "code": f"PDF-{stamp[-3:].upper()}",
        "durationMinutes": 90 if len(part1) >= 10 else 45,
        "description": "",
        "scoring": {
            "part1PerQuestion": 0.25,
            "part2Progressive": [0, 0.1, 0.25, 0.5, 1.0],
            "part3PerQuestion": 0.5,
        },
        "part1": part1,
        "part2": part2,
        "part3": part3,
        "part4": part4,
    }

    latex_source = build_extest_latex_from_exam(exam_obj)

    if for_presentation:
        return {
            "deck": {
                "title": title,
                "part1": part1,
                "part2": part2,
                "part3": part3,
                "part4": part4,
            },
            "warnings": warnings,
            "pendingPdfFigures": pending_pdf_figures,
            "latexSource": latex_source,
            "aiModel": use_model,
            "sourceFormat": "pdf_ai",
        }

    return {
        "exam": exam_obj,
        "warnings": warnings,
        "pendingPdfFigures": pending_pdf_figures,
        "latexSource": latex_source,
        "aiModel": use_model,
        "sourceFormat": "pdf_ai",
    }


_CLASSIFY_BANK_SCHEMA = {
    "type": "object",
    "properties": {
        "items": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "index": {
                        "type": "integer",
                        "description": "Original 0-based index of the question from input.",
                    },
                    "grade": {
                        "type": "string",
                        "description": "Grade string ('10', '11', or '12'), or empty string if uncertain.",
                    },
                    "chapterId": {
                        "type": "string",
                        "description": "Exact chapter id from the provided taxonomy, or empty string if uncertain.",
                    },
                    "lessonId": {
                        "type": "string",
                        "description": "Exact lesson/content id from the provided taxonomy, or empty string if uncertain.",
                    },
                    "context": {
                        "type": "string",
                        "description": "Branch of problem: 'real' for real-world/applied context problem, 'pure' for pure mathematics problem, or empty string if uncertain.",
                    },
                },
                "required": ["index", "grade", "chapterId", "lessonId", "context"],
            },
        }
    },
    "required": ["items"],
}


def classify_bank_questions_with_gemini(
    questions: list[dict[str, Any]],
    *,
    curriculum: dict[str, list[dict[str, Any]]],
    fixed: dict[str, str] | None = None,
    api_key: str,
    model: str = DEFAULT_GEMINI_MODEL,
) -> dict[str, Any]:
    """Classify Question Bank items into (grade, chapterId, lessonId, context), respecting pre-selected defaults.

    Never touches difficulty level.
    Gracefully reports overload/rate-limit so the UI can leave unclassified slots blank for manual input.
    """
    fixed_in = fixed if isinstance(fixed, dict) else {}
    fixed_grade = str(fixed_in.get("grade") or "").strip()
    fixed_chapter = str(fixed_in.get("chapterId") or "").strip()
    fixed_lesson = str(fixed_in.get("lessonId") or "").strip()
    fixed_context = str(fixed_in.get("context") or "").strip().lower()
    if fixed_context not in ("pure", "real"):
        fixed_context = ""

    # Build strict validation maps from teacher's live curriculum tree
    valid_grades: set[str] = set()
    chapters_by_grade: dict[str, dict[str, dict[str, Any]]] = {}
    lessons_by_chapter: dict[str, set[str]] = {}
    lesson_to_chapter_by_grade: dict[str, dict[str, str]] = {}
    lesson_to_grade_chapter: dict[str, tuple[str, str]] = {}

    for g_key, ch_list in (curriculum or {}).items():
        g = str(g_key).strip()
        if g not in ("10", "11", "12") or not isinstance(ch_list, list):
            continue
        valid_grades.add(g)
        chapters_by_grade[g] = {}
        lesson_to_chapter_by_grade[g] = {}
        for ch in ch_list:
            if not isinstance(ch, dict):
                continue
            cid = str(ch.get("id") or "").strip()
            if not cid:
                continue
            chapters_by_grade[g][cid] = ch
            lset: set[str] = set()
            for ls in ch.get("lessons") or []:
                if not isinstance(ls, dict):
                    continue
                lid = str(ls.get("id") or "").strip()
                if lid:
                    lset.add(lid)
                    lesson_to_chapter_by_grade[g][lid] = cid
                    lesson_to_grade_chapter[lid] = (g, cid)
            lessons_by_chapter[cid] = lset

    if fixed_grade not in valid_grades:
        fixed_grade = ""
        fixed_chapter = ""
        fixed_lesson = ""
    elif fixed_chapter not in chapters_by_grade.get(fixed_grade, {}):
        fixed_chapter = ""
        fixed_lesson = ""
    elif fixed_lesson not in lessons_by_chapter.get(fixed_chapter, set()):
        fixed_lesson = ""

    clean_qs: list[dict[str, Any]] = []
    for pos, raw_q in enumerate(questions or []):
        if not isinstance(raw_q, dict):
            continue
        idx = int(raw_q.get("index", pos))
        txt = str(raw_q.get("text") or raw_q.get("latex") or "").strip()
        # Strip bulky TikZ blocks to save tokens while keeping math text crystal clear
        txt = re.sub(r"\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}", "[Hình vẽ]", txt)
        txt = re.sub(r"\s+", " ", txt).strip()[:900]
        clean_qs.append({"index": idx, "text": txt})

    if not clean_qs:
        return {"ok": True, "overloaded": False, "items": [], "model": model or DEFAULT_GEMINI_MODEL}

    # If teacher already pre-filled all 4 (grade + chapter + lesson + context), no API call needed
    if fixed_grade and fixed_chapter and fixed_lesson and fixed_context:
        return {
            "ok": True,
            "overloaded": False,
            "items": [
                {
                    "index": q["index"],
                    "grade": fixed_grade,
                    "chapterId": fixed_chapter,
                    "lessonId": fixed_lesson,
                    "context": fixed_context,
                }
                for q in clean_qs
            ],
            "model": "fixed",
            "message": "Đã áp dụng phân loại chung Khối · Chương · Nội dung · Nhánh.",
        }

    key = str(api_key or "").strip()
    if not key:
        return {
            "ok": False,
            "overloaded": False,
            "code": "MISSING_GEMINI_KEY",
            "items": [],
            "message": "Chưa cài đặt Gemini API Key (vào avatar LH → Cài đặt Gemini AI để dán khóa). Các ô phân loại được để trống để thầy tự chọn.",
        }

    # Build minimal, laser-focused taxonomy prompt text constrained by `fixed`
    tax_lines: list[str] = []
    if fixed_grade and fixed_chapter and fixed_lesson:
        ch = chapters_by_grade[fixed_grade][fixed_chapter]
        tax_lines.append(f"KHỐI/CHƯƠNG/NỘI DUNG CỐ ĐỊNH: grade=\"{fixed_grade}\", chapterId=\"{fixed_chapter}\", lessonId=\"{fixed_lesson}\"")
        scope_instruction = (
            f"Giáo viên đã chọn sẵn Khối {fixed_grade}, Chương '{ch.get('title', '')}' và Nội dung cố định. "
            f"Giữ nguyên grade=\"{fixed_grade}\", chapterId=\"{fixed_chapter}\", lessonId=\"{fixed_lesson}\", "
            "và CHỈ phân loại trường context ('real' nếu là bài toán thực tế/ứng dụng đời sống, 'pure' nếu là bài toán thuần tuý)."
        )
    elif fixed_grade and fixed_chapter:
        ch = chapters_by_grade[fixed_grade][fixed_chapter]
        tax_lines.append(f"KHỐI CỐ ĐỊNH: {fixed_grade} | CHƯƠNG CỐ ĐỊNH: {fixed_chapter} ({ch.get('title', '')})")
        tax_lines.append("Danh sách Nội dung (lessonId) hợp lệ trong chương này:")
        for ls in ch.get("lessons") or []:
            tax_lines.append(f"  - lessonId=\"{ls.get('id')}\" : {ls.get('code', '')}. {ls.get('title', '')}")
        scope_instruction = (
            f"Giáo viên đã chọn sẵn Khối {fixed_grade} và Chương '{ch.get('title', '')}'. "
            f"Với mỗi câu hỏi, giữ nguyên grade=\"{fixed_grade}\", chapterId=\"{fixed_chapter}\", "
            "chọn đúng lessonId phù hợp nhất trong danh sách trên (nếu không rõ trả \"\"), và phân loại context."
        )
    elif fixed_grade:
        tax_lines.append(f"KHỐI CỐ ĐỊNH: Toán {fixed_grade}")
        for cid, ch in chapters_by_grade[fixed_grade].items():
            tax_lines.append(f"* chapterId=\"{cid}\" : {ch.get('title', '')}")
            for ls in ch.get("lessons") or []:
                tax_lines.append(f"    - lessonId=\"{ls.get('id')}\" : {ls.get('code', '')}. {ls.get('title', '')}")
        scope_instruction = (
            f"Giáo viên đã chọn sẵn Khối {fixed_grade}. "
            f"Với mỗi câu hỏi, giữ nguyên grade=\"{fixed_grade}\", chọn đúng chapterId + lessonId phù hợp nhất trong Toán {fixed_grade}, và phân loại context."
        )
    else:
        for g in ("12", "11", "10"):
            if g not in chapters_by_grade:
                continue
            tax_lines.append(f"=== KHỐI {g} (grade=\"{g}\") ===")
            for cid, ch in chapters_by_grade[g].items():
                tax_lines.append(f"* chapterId=\"{cid}\" : {ch.get('title', '')}")
                for ls in ch.get("lessons") or []:
                    tax_lines.append(f"    - lessonId=\"{ls.get('id')}\" : {ls.get('code', '')}. {ls.get('title', '')}")
        scope_instruction = (
            "Với mỗi câu hỏi Toán THPT Việt Nam, hãy phân loại vào đúng grade ('10', '11', hoặc '12'), "
            "chapterId, lessonId khớp chính xác nhất trong cây thư mục trên, và trường context ('pure' hoặc 'real')."
        )

    context_instruction = (
        f"Giữ nguyên context=\"{fixed_context}\" cho mọi câu hỏi."
        if fixed_context
        else "Phân loại context: 'real' nếu đề bài gắn với bối cảnh thực tế/ứng dụng (vật lý, kinh tế, xây dựng, dân số, y học, đo đạc, trò chơi/tình huống đời sống...); 'pure' nếu là bài toán toán học thuần tuý."
    )

    taxonomy_text = "\n".join(tax_lines)
    use_model = str(model or "").strip() or DEFAULT_GEMINI_MODEL
    used_model_final = use_model

    results_by_index: dict[int, dict[str, Any]] = {}
    overloaded = False
    error_code = ""
    error_message = ""

    # Process in clean batches of 25 questions for speed & reliable JSON output
    batch_size = 25
    for start in range(0, len(clean_qs), batch_size):
        batch = clean_qs[start : start + batch_size]
        q_lines = [f"[index={q['index']}] {q['text']}" for q in batch]
        prompt = (
            "Bạn là trợ lý phân loại câu hỏi Toán THPT Việt Nam theo chương trình GDPT 2018.\n"
            f"{scope_instruction}\n"
            f"{context_instruction}\n"
            "QUY TẮC BẮT BUỘC:\n"
            "1. CHỈ sử dụng đúng chuỗi id (grade, chapterId, lessonId) có trong cây thư mục bên dưới, tuyệt đối không tự bịa id.\n"
            "2. Chỉ phân loại Khối, Chương, Nội dung và Nhánh context ('pure' hoặc 'real') — không đánh giá mức độ khó.\n"
            "3. Trả về đúng JSON hợp lệ theo schema với đầy đủ mọi index của danh sách câu hỏi.\n\n"
            "--- CÂY THƯ MỤC ---\n"
            f"{taxonomy_text}\n\n"
            "--- DANH SÁCH CÂU HỎI ---\n"
            + "\n\n".join(q_lines)
        )

        payload: dict[str, Any] = {
            "model": use_model,
            "store": False,
            "input": [{"type": "text", "text": prompt}],
            "response_format": {
                "type": "text",
                "mime_type": "application/json",
                "schema": _CLASSIFY_BANK_SCHEMA,
            },
        }
        if use_model in ("gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.6-flash"):
            payload["generation_config"] = {"thinking_level": "low"}

        try:
            resp, used_mdl = _post_with_fallback(key, payload, timeout_sec=22)
            used_model_final = used_mdl
        except GeminiPdfError as ge:
            error_code = ge.code
            if ge.code in ("GEMINI_OVERLOADED", "GEMINI_RATE_LIMIT", "GEMINI_TIMEOUT"):
                overloaded = True
                error_message = (
                    "Gemini AI hiện đang quá tải hoặc tạm chạm giới hạn lượt gọi — "
                    "các câu chưa phân loại được đã tự động để trống để thầy tự chọn."
                )
            elif ge.code == "INVALID_GEMINI_KEY":
                error_message = "Gemini API Key chưa hợp lệ — các ô phân loại đã tự động để trống để thầy tự chọn."
            else:
                overloaded = True
                error_message = (
                    "Không thể kết nối Gemini AI lúc này — "
                    "các câu chưa phân loại được đã tự động để trống để thầy tự chọn."
                )
            break

        raw_text = _extract_interaction_text(resp).strip()
        if raw_text.startswith("```"):
            raw_text = re.sub(r"^```(?:json)?\s*", "", raw_text)
            raw_text = re.sub(r"\s*```$", "", raw_text)
        try:
            parsed = json.loads(raw_text)
        except Exception:
            overloaded = True
            error_code = "GEMINI_INVALID_JSON"
            error_message = (
                "Gemini AI phản hồi chưa trọn vẹn do tải cao — "
                "các câu chưa phân loại được đã tự động để trống để thầy tự chọn."
            )
            break

        for row in parsed.get("items") or []:
            if not isinstance(row, dict):
                continue
            try:
                r_idx = int(row.get("index"))
            except Exception:
                continue

            g_out = fixed_grade or str(row.get("grade") or "").strip()
            c_out = fixed_chapter or str(row.get("chapterId") or "").strip()
            l_out = fixed_lesson or str(row.get("lessonId") or "").strip()
            ctx_raw = str(row.get("context") or "").strip().lower()
            ctx_out = fixed_context or (ctx_raw if ctx_raw in ("pure", "real") else "")

            # Validate / cross-heal grade, chapterId, lessonId strictly against teacher's tree
            if not g_out and l_out in lesson_to_grade_chapter:
                g_out, c_inferred = lesson_to_grade_chapter[l_out]
                if not c_out:
                    c_out = c_inferred
            if g_out not in valid_grades:
                g_out = fixed_grade
            if g_out:
                if not c_out and l_out in lesson_to_chapter_by_grade.get(g_out, {}):
                    c_out = lesson_to_chapter_by_grade[g_out][l_out]
                if c_out not in chapters_by_grade.get(g_out, {}):
                    if not fixed_chapter and l_out in lesson_to_chapter_by_grade.get(g_out, {}):
                        c_out = lesson_to_chapter_by_grade[g_out][l_out]
                    else:
                        c_out = fixed_chapter
                if c_out:
                    if l_out not in lessons_by_chapter.get(c_out, set()):
                        l_out = fixed_lesson
                else:
                    l_out = ""
            else:
                c_out = ""
                l_out = ""

            results_by_index[r_idx] = {
                "index": r_idx,
                "grade": g_out,
                "chapterId": c_out,
                "lessonId": l_out,
                "context": ctx_out,
            }

    final_items = []
    classified_count = 0
    for q in clean_qs:
        item = results_by_index.get(q["index"]) or {
            "index": q["index"],
            "grade": fixed_grade,
            "chapterId": fixed_chapter,
            "lessonId": fixed_lesson,
            "context": fixed_context,
        }
        if item["grade"] or item["chapterId"] or item["lessonId"] or item["context"]:
            classified_count += 1
        final_items.append(item)

    return {
        "ok": not overloaded and not error_code,
        "overloaded": overloaded,
        "code": error_code,
        "message": error_message,
        "model": used_model_final,
        "classifiedCount": classified_count,
        "totalCount": len(clean_qs),
        "items": final_items,
    }


# =============================================================================
# PART IV (ESSAY) SINGLE-IMAGE AI GRADING — PRIORITIZING GEMINI 4 HYDROGEN
# =============================================================================

_ESSAY_GRADING_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "results": {
            "type": "array",
            "description": "Kết quả chấm điểm chi tiết cho từng câu Phần IV theo đúng thứ tự đề thi.",
            "items": {
                "type": "object",
                "properties": {
                    "questionIndex": {
                        "type": "integer",
                        "description": "Số thứ tự câu Phần IV (1, 2, 3...).",
                    },
                    "id": {
                        "type": "string",
                        "description": "ID chính xác của câu hỏi.",
                    },
                    "percent": {
                        "type": "integer",
                        "description": "Tỉ lệ phần trăm hoàn thành đúng từ 0 đến 100.",
                    },
                    "studentSummary": {
                        "type": "string",
                        "description": "Tóm tắt ngắn gọn bài làm đọc được từ ảnh cho câu này (dùng $...$ cho công thức Toán).",
                    },
                    "feedback": {
                        "type": "string",
                        "description": "Nhận xét ngắn gọn, rõ ràng: đúng ở đâu, thiếu/sai ở đâu và vì sao đạt mức % này (dùng $...$ cho công thức Toán).",
                    },
                },
                "required": ["questionIndex", "id", "percent", "studentSummary", "feedback"],
            },
        },
        "overallNote": {
            "type": "string",
            "description": "Nhận xét chung ngắn gọn (1 câu) về bài làm tự luận trong ảnh.",
        },
    },
    "required": ["results"],
}


def _strip_html_keep_math(raw: str) -> str:
    s = str(raw or "")
    s = re.sub(r"<br\s*/?>", "\n", s, flags=re.IGNORECASE)
    s = re.sub(r"</p\s*>", "\n", s, flags=re.IGNORECASE)
    s = re.sub(r"<[^>]+>", " ", s)
    s = (
        s.replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&amp;", "&")
        .replace("&nbsp;", " ")
        .replace("&quot;", '"')
        .replace("&#39;", "'")
    )
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s.strip()


def _parse_image_data_url(image_data_url: str) -> tuple[str, str]:
    raw = str(image_data_url or "").strip()
    if not raw:
        raise GeminiPdfError("Chưa có ảnh bài làm Phần IV.", code="EMPTY_IMAGE", http_status=400)
    m = re.match(r"^data:(image/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$", raw)
    if m:
        mime = m.group(1).lower()
        b64 = re.sub(r"\s+", "", m.group(2))
    else:
        mime = "image/jpeg"
        b64 = re.sub(r"\s+", "", raw)
    if mime not in ("image/jpeg", "image/jpg", "image/png", "image/webp"):
        mime = "image/jpeg"
    if mime == "image/jpg":
        mime = "image/jpeg"
    if len(b64) > 16 * 1024 * 1024:
        raise GeminiPdfError("Ảnh bài làm quá lớn (> 12 MB). Hãy chụp lại hoặc giảm kích thước ảnh.", code="IMAGE_TOO_LARGE", http_status=413)
    return mime, b64


def grade_part4_essay_with_gemini(
    part4_questions: list[dict[str, Any]],
    image_data_urls: str | list[str],
    *,
    api_key: str,
    preferred_model: str = "gemini-4-hydrogen",
    default_points_per_q: float = 1.0,
) -> dict[str, Any]:
    """Grade all Part IV essay questions from 1-2 student photos, prioritizing Gemini 4 Hydrogen."""
    key = str(api_key or "").strip()
    if not key:
        raise GeminiPdfError(
            "Chưa cài đặt Gemini API Key để chấm Phần IV bằng AI. Giáo viên vui lòng nhập API Key trong Cài đặt Gemini AI.",
            code="MISSING_GEMINI_KEY",
            http_status=400,
        )

    clean_qs: list[dict[str, Any]] = []
    for idx, q in enumerate(part4_questions or [], start=1):
        if not isinstance(q, dict):
            continue
        qid = str(q.get("id") or f"p4-{idx}")
        try:
            mp = float(q.get("maxPoints") or default_points_per_q or 1.0)
            if mp <= 0:
                mp = float(default_points_per_q or 1.0)
        except (TypeError, ValueError):
            mp = float(default_points_per_q or 1.0)
        clean_qs.append({
            "index": idx,
            "id": qid,
            "maxPoints": round(mp, 2),
            "stem": _strip_html_keep_math(q.get("stemTex") or q.get("stem") or ""),
            "answer": _strip_html_keep_math(q.get("answer") or ""),
            "explanation": _strip_html_keep_math(q.get("explanationTex") or q.get("explanation") or ""),
        })

    if not clean_qs:
        return {
            "score": 0.0,
            "max": 0.0,
            "total": 0,
            "gradedByAi": False,
            "modelUsed": "",
            "status": "none",
            "overallNote": "",
            "details": [],
        }

    raw_urls = [image_data_urls] if isinstance(image_data_urls, str) else list(image_data_urls or [])
    parsed_images: list[tuple[str, str]] = []
    for u in raw_urls[:2]:
        us = str(u or "").strip()
        if not us:
            continue
        parsed_images.append(_parse_image_data_url(us))
    if not parsed_images:
        raise GeminiPdfError("Chưa có ảnh bài làm Phần IV hợp lệ để chấm.", code="INVALID_IMAGE", http_status=400)

    img_count = len(parsed_images)

    q_lines = []
    for q in clean_qs:
        block = [
            f"--- CÂU {q['index']} (id: {q['id']} | Điểm tối đa: {q['maxPoints']}đ) ---",
            f"Đề bài: {q['stem']}",
        ]
        if q["answer"]:
            block.append(f"Đáp số chuẩn: {q['answer']}")
        if q["explanation"]:
            block.append(f"Lời giải / Hướng dẫn chấm: {q['explanation']}")
        q_lines.append("\n".join(block))

    photo_desc = "1 ảnh chụp" if img_count == 1 else f"{img_count} ảnh chụp (trang 1 và trang 2)"
    prompt_text = (
        f"Bạn là giáo viên Toán THPT giàu kinh nghiệm đang chấm bài Phần IV (Tự luận) của học sinh từ {photo_desc} đính kèm.\n\n"
        "NGUYÊN TẮC CHẤM ĐIỂM BẮT BUỘC:\n"
        f"1. Toàn bộ bài làm Phần IV của học sinh nằm trên {photo_desc} đính kèm. Hãy đọc kỹ TẤT CẢ các ảnh và đối chiếu từng câu (theo số câu, ý a/b/c, biểu thức, kết quả).\n"
        "2. CHẤM LINH HOẠT CHO BÀI GHI VẮN TẮT: Học sinh chỉ cần ghi vắn tắt kết quả (hoặc vài bước biến đổi chính). "
        "Nếu kết quả cuối cùng đúng và hợp lý toán học (không nhất thiết phải trình bày dài dòng từng bước nhỏ), cho ngay 100% điểm (percent = 100).\n"
        "3. CHẤM THEO % TIẾN ĐỘ CHO CÂU KHÓ / DÀI: Với câu khó hoặc nhiều bước/nhiều ý, nếu học sinh chưa ra đáp số cuối cùng hoặc nhầm tính toán ở bước cuối "
        "nhưng có hướng giải đúng, thiết lập đúng công thức/phương trình hoặc làm đúng một phần/một số ý, hãy chấm mức percent tương ứng với tỷ lệ khối lượng đã hoàn thành đúng "
        "(VD: 20, 25, 30, 40, 50, 60, 70, 75, 80, 90).\n"
        "4. Nếu câu nào học sinh bỏ trống trên các ảnh, không tìm thấy bài làm, hoặc giải sai hoàn toàn hướng ngay từ đầu: percent = 0.\n"
        "5. Trả về ĐỦ kết quả cho tất cả các câu theo đúng id và questionIndex bên dưới. Dùng LaTeX $...$ gọn gàng trong studentSummary và feedback.\n\n"
        "DANH SÁCH CÂU HỎI PHẦN IV VÀ ĐÁP ÁN CHUẨN:\n"
        + "\n\n".join(q_lines)
    )

    # Always prioritize Gemini 4 Hydrogen first for highest mathematical accuracy!
    models_priority: list[str] = []
    for m in (preferred_model or "gemini-4-hydrogen", "gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"):
        ms = str(m or "").strip()
        if ms and ms not in models_priority:
            models_priority.append(ms)

    resp: dict[str, Any] | None = None
    used_model = models_priority[0]
    last_err: GeminiPdfError | None = None

    input_items: list[dict[str, Any]] = [{"type": "text", "text": prompt_text}]
    for mime_type, b64_data in parsed_images:
        input_items.append({"type": "image", "data": b64_data, "mime_type": mime_type})

    for idx_m, m_name in enumerate(models_priority):
        payload = {
            "model": m_name,
            "store": False,
            "input": input_items,
            "response_format": {
                "type": "text",
                "mime_type": "application/json",
                "schema": _ESSAY_GRADING_SCHEMA,
            },
        }
        try:
            resp = _post_gemini_interaction(key, payload, timeout_sec=120)
            used_model = m_name
            break
        except GeminiPdfError as err:
            last_err = err
            if err.code in ("INVALID_GEMINI_KEY", "MISSING_GEMINI_KEY"):
                raise
            if err.code in ("GEMINI_OVERLOADED", "GEMINI_RATE_LIMIT", "GEMINI_MODEL_NOT_FOUND", "GEMINI_TIMEOUT") and idx_m + 1 < len(models_priority):
                time.sleep(0.5)
                continue
            raise

    if resp is None:
        raise last_err or GeminiPdfError("Không thể kết nối Gemini AI để chấm Phần IV.", code="GEMINI_OVERLOADED", http_status=503)

    raw_text = _extract_interaction_text(resp).strip()
    if not raw_text:
        raise GeminiPdfError("Gemini AI không trả về kết quả chấm bài.", code="GEMINI_EMPTY_RESPONSE", http_status=502)
    if raw_text.startswith("```"):
        raw_text = re.sub(r"^```(?:json)?\s*", "", raw_text)
        raw_text = re.sub(r"\s*```$", "", raw_text)
    try:
        parsed = json.loads(raw_text)
    except json.JSONDecodeError as e:
        raise GeminiPdfError(f"Kết quả JSON chấm bài từ Gemini không hợp lệ ({e}).", code="GEMINI_INVALID_JSON", http_status=502)

    by_id: dict[str, dict[str, Any]] = {}
    by_idx: dict[int, dict[str, Any]] = {}
    for row in parsed.get("results") or []:
        if not isinstance(row, dict):
            continue
        rid = str(row.get("id") or "").strip()
        if rid:
            by_id[rid] = row
        try:
            ridx = int(row.get("questionIndex"))
            by_idx[ridx] = row
        except Exception:
            pass

    details: list[dict[str, Any]] = []
    total_earned = 0.0
    total_max = 0.0
    for q in clean_qs:
        row = by_id.get(q["id"]) or by_idx.get(q["index"]) or {}
        try:
            pct = int(round(float(row.get("percent", 0))))
        except (TypeError, ValueError):
            pct = 0
        pct = max(0, min(100, pct))
        q_max = float(q["maxPoints"])
        earned = round(q_max * pct / 100.0, 2)
        total_earned += earned
        total_max += q_max
        details.append({
            "id": q["id"],
            "percent": pct,
            "earned": earned,
            "max": round(q_max, 2),
            "studentSummary": _normalize_ai_math_text(str(row.get("studentSummary") or "").strip()),
            "feedback": _normalize_ai_math_text(str(row.get("feedback") or "").strip()) or ("Chưa thấy bài làm cho câu này trong ảnh." if pct == 0 else f"Hoàn thành khoảng {pct}% yêu cầu của câu hỏi."),
        })

    return {
        "score": round(total_earned, 2),
        "max": round(total_max, 2),
        "total": len(clean_qs),
        "gradedByAi": True,
        "modelUsed": used_model,
        "status": "graded",
        "overallNote": _normalize_ai_math_text(str(parsed.get("overallNote") or "").strip()),
        "details": details,
    }
