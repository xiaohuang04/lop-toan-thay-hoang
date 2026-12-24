#!/usr/bin/env python3
r"""
Pure-LaTeX Question Bank Engine for Lớp toán thầy Hoàng.
- Canonical storage: 100% raw `ex_test` LaTeX (\begin{ex}...\end{ex} or \begin{bt}...\end{bt})
- 4 Question Formats (`qtype`):
    1. 'mcq'   — Nhiều phương án (\choice)
    2. 'tf'    — Đúng sai (\choiceTF)
    3. 'short' — Trả lời ngắn (\shortans)
    4. 'essay' — Tự luận (\begin{bt} or \begin{ex} without choice/shortans)
- 4-Tier Hierarchy:
    Khối ('10'|'11'|'12') -> Chương (chapterId) -> Bài (lessonId) -> Thuần tuý / Thực tế ('pure'|'real')
- 5 Difficulty Levels (`level`):
    'nb' (Nhận biết) -> 'th' (Thông hiểu) -> 'vd' (VD) -> 'vdc' (VDC) -> 'vdcc' (VDCC)
"""

from __future__ import annotations

import copy
import hashlib
import random
import re
import time
import uuid
from datetime import datetime, timedelta, timezone

from parsers import (
    _extract_dapso_command,
    _restore_tikz_tokens_to_tex,
    _split_stem_and_figures,
    clean_latex_fragment,
    clean_short_answer_value,
    compile_tikz_blocks_in_tex,
    read_balanced,
    replace_command_1arg,
    replace_command_2args,
    skip_ws,
    strip_latex_comments,
)

VN_TZ = timezone(timedelta(hours=7))

VALID_GRADES = {"10", "11", "12"}
VALID_QTYPES = {"mcq", "tf", "short", "essay"}
VALID_CONTEXTS = {"pure", "real"}
VALID_LEVELS = {"nb", "th", "vd", "vdc", "vdcc"}
LEVEL_ORDER = {"nb": 0, "th": 1, "vd": 2, "vdc": 3, "vdcc": 4}

REAL_WORLD_PATTERNS = re.compile(
    r"\b("
    r"thực tế|thực tiễn|lợi nhuận|doanh thu|chi phí|giá bán|tiền lãi|lãi suất|ngân hàng|sản phẩm|cửa hàng|công ty|khách hàng|triệu đồng|nghìn đồng|tỷ đồng|"
    r"dân số|tăng trưởng|vi khuẩn|phóng xạ|liều thuốc|nồng độ|nhiệt độ|bệnh nhân|xét nghiệm|"
    r"chuyển động|vận tốc|gia tốc|quãng đường|khinh khí cầu|máy bay|tàu ngầm|ô tô|xe máy|ca nô|vệ tinh|tên lửa|ra-đa|radar|trạm phát sóng|"
    r"bể nước|bồn chứa|cổng chào|mái vòm|cây cầu|dây cáp|cổng parabol|vòm parabol|chi phí thấp nhất|hồ bơi|"
    r"xưởng sản xuất|nhà máy|nông trại|mảnh đất|mảnh vườn|hàng rào|hộp giấy|tấm bìa|lon nước|lực kéo|lực căng|ròng rọc|"
    r"xạ thủ|người bắn|công nhân|kỹ sư|kiến trúc sư"
    r")\b",
    flags=re.IGNORECASE,
)


def _now_iso() -> str:
    return datetime.now(VN_TZ).isoformat(timespec="seconds")


def compute_latex_hash(latex: str) -> str:
    """Normalized content hash ignoring comments and whitespace differences for duplicate detection."""
    no_comments = strip_latex_comments(str(latex or ""))
    compact = re.sub(r"\s+", " ", no_comments).strip()
    return hashlib.md5(compact.encode("utf-8")).hexdigest()[:16]


_SPECIAL_END_PUNCT_RE = re.compile(r"(?:[.?!;:…]|\\(?:ldots|dots|cdots))\s*$")


def _option_has_special_end_punct(raw_opt: str) -> bool:
    s = re.sub(r"\\True\b\s*", "", str(raw_opt or "")).strip()
    if not s:
        return False
    s = re.sub(r"<[^>]+>", "", s).strip()
    s = re.sub(r"""["'”’»)\]}]+$""", "", s).strip()
    if s.endswith("$"):
        inner = re.sub(r"""["'”’»)\]}]+$""", "", s[:-1].strip()).strip()
        return bool(_SPECIAL_END_PUNCT_RE.search(inner))
    return bool(_SPECIAL_END_PUNCT_RE.search(s))


def ensure_dotex_in_raw_latex(raw_tex: str) -> str:
    """
    Automatically insert `\\def\\dotEX{}` right after `\\begin{ex}` when any \\choice or \\choiceTF
    option/statement ends with special punctuation (`.`, `!`, `?`, `;`, `:`, `…`, `\\ldots`, `\\dots`).
    """
    s = str(raw_tex or "").strip()
    if not s or re.search(r"\\def\\dotEX\b", s):
        return s
    body = re.split(r"\\loigiai\b", strip_latex_comments(s), maxsplit=1)[0]
    m_cmd = re.search(r"\\choiceTF(?:t|fix)?\b|\\choice(?:fix|t)?\b", body)
    if not m_cmd:
        return s
    p = skip_ws(body, m_cmd.end())
    while p < len(body) and body[p] in "*!":
        p = skip_ws(body, p + 1)
    while p < len(body) and body[p] == "[":
        _, p = read_balanced(body, p, "[", "]")
        p = skip_ws(body, p)
    needs_dotex = False
    for _ in range(4):
        arg, p = read_balanced(body, p, "{", "}")
        if arg is None:
            break
        if _option_has_special_end_punct(arg):
            needs_dotex = True
            break
    if not needs_dotex:
        return s
    return re.sub(r"^(\\begin\{(?:ex|bt)\}(?:\[[^\]]*\])?)", r"\1\\def\\dotEX{}", s, count=1)


def ensure_wrapped_ex_block(raw_tex: str, qtype_hint: str = "") -> str:
    """Ensure a single question's LaTeX is wrapped in \\begin{ex}...\\end{ex} (including essay questions) with auto \\def\\dotEX{}."""
    s = str(raw_tex or "").strip()
    if not s:
        return ""
    if not re.search(r"\\begin\{(?:ex|bt)\}", s):
        s = f"\\begin{{ex}}\n{s}\n\\end{{ex}}"
    return ensure_dotex_in_raw_latex(s)


def extract_raw_ex_blocks(raw_tex: str) -> list[str]:
    """Extract all top-level \\begin{ex}...\\end{ex} or \\begin{bt}...\\end{bt} blocks verbatim."""
    s = str(raw_tex or "")
    blocks: list[str] = []
    pattern = re.compile(r"\\begin\{(ex|bt)\}[\s\S]*?\\end\{\1\}")
    for m in pattern.finditer(s):
        blocks.append(m.group(0).strip())
    if not blocks and s.strip():
        # Single unwrapped snippet
        blocks.append(ensure_wrapped_ex_block(s))
    return blocks


def detect_metadata_from_extag(raw_block: str) -> dict:
    """
    Parse Vietnamese ex_test ID comments like %[2D1N1-1] or %[1H4V2-3]:
    - Position 0: 0->10, 1->11, 2->12
    - Position 3: Y/N -> nb, B/H -> th, K/V -> vd, G/C -> vdc, T/S -> vdcc
    """
    out: dict = {"exTag": "", "gradeHint": "", "levelHint": ""}
    m = re.search(r"%\[\s*([^\]]+?)\s*\]", raw_block or "")
    if not m:
        m2 = re.match(r"^\\begin\{(?:ex|bt)\}\s*\[\s*([^\]]+?)\s*\]", (raw_block or "").strip())
        if not m2:
            return out
        tag = m2.group(1).strip()
    else:
        tag = m.group(1).strip()

    out["exTag"] = tag[:40]
    m_id = re.match(r"^([012])[A-Za-z]\d([NYHBKVCGTS])", tag, flags=re.IGNORECASE)
    if m_id:
        g_ch = m_id.group(1)
        l_ch = m_id.group(2).upper()
        out["gradeHint"] = {"0": "10", "1": "11", "2": "12"}.get(g_ch, "")
        out["levelHint"] = {
            "N": "nb",
            "Y": "nb",
            "H": "th",
            "B": "th",
            "V": "vd",
            "K": "vd",
            "C": "vdc",
            "G": "vdc",
            "T": "vdcc",
            "S": "vdcc",
        }.get(l_ch, "")
    return out


def detect_context_hint(raw_block: str) -> str:
    """Heuristic suggestion for 'real' (Thực tế) vs 'pure' (Thuần tuý) on bulk import."""
    # Strip \loigiai so we only judge the problem stem
    stem_part = re.split(r"\\loigiai\b", raw_block or "", maxsplit=1)[0]
    return "real" if REAL_WORLD_PATTERNS.search(stem_part) else "pure"


def parse_latex_bank_blocks(raw_tex: str, compile_tikz: bool = True) -> dict:
    """
    Parse 1 or many raw ex_test blocks into structured bank items while keeping
    each item's `latex` 100% pure and untouched!
    Returns { items: [...], warnings: [...], pendingPdfs: {...}, batchPdf: ... }
    """
    raw_blocks = extract_raw_ex_blocks(raw_tex)
    if not raw_blocks:
        return {"items": [], "warnings": ["Không tìm thấy nội dung câu hỏi LaTeX nào."], "pendingPdfs": {}, "batchPdf": None}

    warnings: list[str] = []
    pending_pdfs: dict = {}
    batch_pdf = None
    tikz_tokens: dict[str, str] = {}
    tikz_sources: dict[str, str] = {}

    sep = "\n%===EDULABBANKBLOCKSEP===\n"
    joined_raw = sep.join(raw_blocks)

    if compile_tikz and "\\begin{tikzpicture}" in joined_raw:
        processed_joined, tikz_tokens, pending_pdfs, batch_pdf, tikz_sources = compile_tikz_blocks_in_tex(joined_raw, warnings)
        processed_blocks = processed_joined.split(sep)
        if len(processed_blocks) != len(raw_blocks):
            processed_blocks = list(raw_blocks)
    else:
        processed_blocks = list(raw_blocks)

    items_out: list[dict] = []

    for idx, (orig_tex, proc_tex) in enumerate(zip(raw_blocks, processed_blocks), start=1):
        meta = detect_metadata_from_extag(orig_tex)
        has_tikz = "\\begin{tikzpicture}" in orig_tex
        has_sol = bool(re.search(r"\\loigiai\b", orig_tex))

        m_inner_env = re.match(r"^\\begin\{(ex|bt)\}([\s\S]*?)\\end\{\1\}$", proc_tex.strip())
        env_name = m_inner_env.group(1) if m_inner_env else "ex"
        inner_proc = m_inner_env.group(2) if m_inner_env else proc_tex

        block = strip_latex_comments(inner_proc).strip()
        if block.startswith("["):
            _, rest_pos = read_balanced(block, 0, "[", "]")
            block = block[rest_pos:].strip()
        block = re.sub(r"^\\def\\dotEX\s*\{[^}]*\}\s*", "", block).strip()

        missing_imgs: list[str] = []
        explanation_html = ""
        essay_answer = ""
        lg_match = re.search(r"\\loigiai\b", block)
        if lg_match:
            lg_inner, lg_end = read_balanced(block, lg_match.end(), "{", "}")
            if lg_inner is not None:
                dapso_in_lg, lg_without_dapso = _extract_dapso_command(lg_inner)
                if dapso_in_lg:
                    essay_answer = dapso_in_lg
                explanation_html = clean_latex_fragment(lg_without_dapso, tikz_tokens, missing_imgs)
                block = (block[:lg_match.start()] + block[lg_end:]).strip()

        dapso_in_body, block = _extract_dapso_command(block)
        if dapso_in_body and not essay_answer:
            essay_answer = dapso_in_body

        def _unwrap_immini_block(a1: str, a2: str) -> str:
            m_in = re.search(
                r"\\(choiceTF(?:t|fix|w|h)?|choice(?:fix|t|w|h)?|shortansw?)\b",
                a1,
                flags=re.IGNORECASE,
            )
            if m_in:
                return a1[:m_in.start()].rstrip() + "\n" + a2.strip() + "\n" + a1[m_in.start():]
            return a1.strip() + "\n" + a2.strip()

        block = replace_command_2args(block, "immini", _unwrap_immini_block)
        block = replace_command_2args(block, "setlength", lambda a1, a2: "")

        has_explicit_tf = bool(re.search(r"\\choiceTF(?:t|fix)?\b", block, flags=re.IGNORECASE))
        has_explicit_mc = bool(re.search(r"\\choice(?:fix|t)?\b", block))
        for _wcmd in ("choiceTFw", "choiceTFh"):
            block = replace_command_1arg(block, _wcmd, (lambda a: "") if has_explicit_tf else (lambda a: "\\choiceTF "))
        for _wcmd in ("choicew", "choiceh"):
            block = replace_command_1arg(block, _wcmd, (lambda a: "") if has_explicit_mc else (lambda a: "\\choice "))
        block = replace_command_1arg(block, "shortansw", lambda a: "")

        m_tf = re.search(r"\\choiceTF(?:t|fix)?\b", block, flags=re.IGNORECASE)
        m_sa = re.search(r"\\shortans\b", block, flags=re.IGNORECASE)
        m_mc = re.search(r"\\choice(?:fix|t)?\b", block)

        qtype = "essay"
        answer_summary = "Tự luận"
        preview: dict = {
            "stem": "",
            "figureHtml": "",
            "options": [],
            "statements": [],
            "answer": "",
            "explanation": explanation_html,
        }

        if m_tf:
            qtype = "tf"
            stem_raw = block[:m_tf.start()].strip()
            p = skip_ws(block, m_tf.end())
            while p < len(block) and block[p] in "*!":
                p = skip_ws(block, p + 1)
            while p < len(block) and block[p] == "[":
                _, p = read_balanced(block, p, "[", "]")
                p = skip_ws(block, p)
            args = []
            for _ in range(4):
                arg, p = read_balanced(block, p, "{", "}")
                if arg is None:
                    break
                args.append(arg)
            while len(args) < 4:
                args.append("")
            labels = ["a", "b", "c", "d"]
            statements = []
            tf_letters = []
            for si, a_raw in enumerate(args):
                is_true = bool(re.search(r"\\True\b", a_raw))
                tf_letters.append("Đ" if is_true else "S")
                text_clean = re.sub(r"\\True\b\s*", "", a_raw)
                statements.append({
                    "key": labels[si],
                    "text": clean_latex_fragment(text_clean, tikz_tokens, missing_imgs),
                    "answer": is_true,
                })
            _, stem_html, _, fig_html = _split_stem_and_figures(stem_raw, tikz_tokens, tikz_sources, missing_imgs)
            preview["stem"] = stem_html
            preview["figureHtml"] = fig_html
            preview["statements"] = statements
            answer_summary = " · ".join(tf_letters)

        elif m_sa:
            qtype = "short"
            stem_raw = block[:m_sa.start()].strip()
            p = skip_ws(block, m_sa.end())
            while p < len(block) and block[p] in "*!":
                p = skip_ws(block, p + 1)
            while p < len(block) and block[p] == "[":
                _, p = read_balanced(block, p, "[", "]")
                p = skip_ws(block, p)
            ans_raw, end_pos = read_balanced(block, p, "{", "}")
            tail = block[end_pos:].strip()
            tail = re.sub(r"^(?:\s*\\par\b\s*)+", "", tail)
            tail = re.sub(r"(?:\s*\\par\b\s*)+$", "", tail).strip()
            if tail:
                stem_raw = (stem_raw + "\n" + tail).strip()
            ans_clean = clean_short_answer_value(ans_raw or "")
            _, stem_html, _, fig_html = _split_stem_and_figures(stem_raw, tikz_tokens, tikz_sources, missing_imgs)
            preview["stem"] = stem_html
            preview["figureHtml"] = fig_html
            preview["answer"] = ans_clean
            answer_summary = f"ĐS: {ans_clean}" if ans_clean else "TLN (chưa điền ĐS)"

        elif m_mc:
            qtype = "mcq"
            stem_raw = block[:m_mc.start()].strip()
            p = skip_ws(block, m_mc.end())
            while p < len(block) and block[p] in "*!":
                p = skip_ws(block, p + 1)
            while p < len(block) and block[p] == "[":
                _, p = read_balanced(block, p, "[", "]")
                p = skip_ws(block, p)
            args = []
            for _ in range(4):
                arg, p = read_balanced(block, p, "{", "}")
                if arg is None:
                    break
                args.append(arg)
            while len(args) < 4:
                args.append("")
            keys = ["A", "B", "C", "D"]
            options = []
            correct_key = ""
            for oi, a_raw in enumerate(args):
                if re.search(r"\\True\b", a_raw):
                    correct_key = keys[oi]
                text_clean = re.sub(r"\\True\b\s*", "", a_raw)
                options.append({
                    "key": keys[oi],
                    "text": clean_latex_fragment(text_clean, tikz_tokens, missing_imgs),
                })
            _, stem_html, _, fig_html = _split_stem_and_figures(stem_raw, tikz_tokens, tikz_sources, missing_imgs)
            preview["stem"] = stem_html
            preview["figureHtml"] = fig_html
            preview["options"] = options
            preview["answer"] = correct_key or "A"
            answer_summary = f"Đáp án {correct_key}" if correct_key else "Chưa đánh \\True"

        else:
            qtype = "essay"
            _, stem_html, _, fig_html = _split_stem_and_figures(block, tikz_tokens, tikz_sources, missing_imgs)
            preview["stem"] = stem_html
            preview["figureHtml"] = fig_html
            preview["answer"] = clean_latex_fragment(essay_answer, tikz_tokens, missing_imgs) if essay_answer else ""
            answer_summary = f"ĐS: {clean_short_answer_value(essay_answer)[:24]}" if essay_answer else ("Tự luận (bt)" if env_name == "bt" else "Tự luận")

        norm_tex = ensure_dotex_in_raw_latex(orig_tex)
        items_out.append({
            "latex": norm_tex,
            "qtype": qtype,
            "exTag": meta["exTag"],
            "gradeHint": meta["gradeHint"],
            "levelHint": meta["levelHint"],
            "contextHint": detect_context_hint(norm_tex),
            "hasSolution": has_sol,
            "hasTikz": has_tikz,
            "answerSummary": answer_summary,
            "contentHash": compute_latex_hash(norm_tex),
            "missingImages": sorted(set(missing_imgs)),
            "preview": preview,
        })

    return {
        "items": items_out,
        "warnings": warnings,
        "pendingPdfs": pending_pdfs,
        "batchPdf": batch_pdf,
    }


DEFAULT_LATEX_BANK_TREE: dict[str, list[dict]] = {
    "10": [
        {
            "id": "10-c1",
            "roman": "I",
            "title": "Chương I: Mệnh đề và tập hợp",
            "lessons": [
                {"id": "10-b1", "code": "I.1", "title": "Mệnh đề"},
                {"id": "10-b2", "code": "I.2", "title": "Tập hợp"},
            ],
        },
        {
            "id": "10-c2",
            "roman": "II",
            "title": "Chương II: Bất phương trình và hệ bất phương trình bậc nhất hai ẩn",
            "lessons": [
                {"id": "10-b3", "code": "II.1", "title": "Bất phương trình bậc nhất hai ẩn"},
                {"id": "10-b4", "code": "II.2", "title": "Hệ bất phương trình bậc nhất hai ẩn"},
                {"id": "nd-10-mxpuii6o-raa", "code": "II.3", "title": "Quy hoạch tuyến tính"},
            ],
        },
        {
            "id": "10-c3",
            "roman": "III",
            "title": "Chương III: Hệ thức lượng trong tam giác",
            "lessons": [
                {"id": "10-b5", "code": "III.1", "title": "Giá trị lượng giác của một góc từ 0° đến 180°"},
                {"id": "10-b6", "code": "III.2", "title": "Hệ thức lượng trong tam giác"},
            ],
        },
        {
            "id": "10-c4",
            "roman": "IV",
            "title": "Chương IV: Vectơ",
            "lessons": [
                {"id": "10-b11", "code": "IV.1", "title": "Vectơ trong mặt phẳng"},
                {"id": "nd-10-mxpui2rs-j02", "code": "IV.2", "title": "Vectơ trong mặt phẳng toạ độ"},
            ],
        },
        {
            "id": "10-c5",
            "roman": "V",
            "title": "Chương V: Các số đặc trưng của mẫu số liệu không ghép nhóm",
            "lessons": [
                {"id": "10-b12", "code": "V.1", "title": "Số gần đúng và sai số"},
                {"id": "10-b13", "code": "V.2", "title": "Các số đặc trưng đo xu thế trung tâm"},
                {"id": "10-b14", "code": "V.3", "title": "Các số đặc trưng đo độ phân tán"},
            ],
        },
        {
            "id": "10-c6",
            "roman": "VI",
            "title": "Chương VI: Hàm số, đồ thị và ứng dụng",
            "lessons": [
                {"id": "10-b15", "code": "VI.1", "title": "Hàm số"},
                {"id": "10-b16", "code": "VI.2", "title": "Hàm số bậc hai"},
                {"id": "10-b17", "code": "VI.3", "title": "Dấu của tam thức bậc hai"},
                {"id": "10-b18", "code": "VI.4", "title": "Phương trình quy về phương trình bậc hai"},
            ],
        },
        {
            "id": "10-c7",
            "roman": "VII",
            "title": "Chương VII: Phương pháp tọa độ trong mặt phẳng",
            "lessons": [
                {"id": "10-b19", "code": "VII.1", "title": "Phương trình đường thẳng"},
                {"id": "10-b21", "code": "VII.2", "title": "Đường tròn trong mặt phẳng tọa độ"},
                {"id": "10-b22", "code": "VII.3", "title": "Ba đường conic"},
            ],
        },
        {
            "id": "10-c8",
            "roman": "VIII",
            "title": "Chương VIII: Đại số tổ hợp",
            "lessons": [
                {"id": "10-b23", "code": "VIII.1", "title": "Quy tắc đếm"},
                {"id": "10-b24", "code": "VIII.2", "title": "Hoán vị, chỉnh hợp và tổ hợp"},
                {"id": "10-b25", "code": "VIII.3", "title": "Nhị thức Newton"},
            ],
        },
        {
            "id": "10-c9",
            "roman": "IX",
            "title": "Chương IX: Tính xác suất theo định nghĩa cổ điển",
            "lessons": [
                {"id": "10-b26", "code": "IX.1", "title": "Xác suất cổ điển"},
            ],
        },
    ],
    "11": [
        {
            "id": "11-c1",
            "roman": "I",
            "title": "Chương I: Hàm số lượng giác và phương trình lượng giác",
            "lessons": [
                {"id": "11-b1", "code": "I.1", "title": "Giá trị lượng giác của góc lượng giác"},
                {"id": "11-b2", "code": "I.2", "title": "Công thức lượng giác"},
                {"id": "11-b3", "code": "I.3", "title": "Hàm số lượng giác"},
                {"id": "11-b4", "code": "I.4", "title": "Phương trình lượng giác cơ bản"},
            ],
        },
        {
            "id": "11-c2",
            "roman": "II",
            "title": "Chương II: Dãy số. Cấp số cộng và cấp số nhân",
            "lessons": [
                {"id": "11-b5", "code": "II.1", "title": "Dãy số"},
                {"id": "11-b6", "code": "II.2", "title": "Cấp số cộng"},
                {"id": "11-b7", "code": "II.3", "title": "Cấp số nhân"},
            ],
        },
        {
            "id": "11-c3",
            "roman": "III",
            "title": "Chương III: Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm",
            "lessons": [
                {"id": "11-b8", "code": "III.1", "title": "Mẫu số liệu ghép nhóm"},
                {"id": "11-b9", "code": "III.2", "title": "Các số đặc trưng đo xu thế trung tâm"},
            ],
        },
        {
            "id": "11-c4",
            "roman": "IV",
            "title": "Chương IV: Quan hệ song song trong không gian",
            "lessons": [
                {"id": "11-b10", "code": "IV.1", "title": "Đường thẳng và mặt phẳng trong không gian"},
                {"id": "11-b11", "code": "IV.2", "title": "Hai đường thẳng song song"},
                {"id": "11-b12", "code": "IV.3", "title": "Đường thẳng và mặt phẳng song song"},
                {"id": "11-b13", "code": "IV.4", "title": "Hai mặt phẳng song song"},
                {"id": "11-b14", "code": "IV.5", "title": "Phép chiếu song song"},
            ],
        },
        {
            "id": "11-c5",
            "roman": "V",
            "title": "Chương V: Giới hạn. Hàm số liên tục",
            "lessons": [
                {"id": "11-b15", "code": "V.1", "title": "Giới hạn của dãy số"},
                {"id": "11-b16", "code": "V.2", "title": "Giới hạn của hàm số"},
                {"id": "11-b17", "code": "V.3", "title": "Hàm số liên tục"},
            ],
        },
        {
            "id": "11-c6",
            "roman": "VI",
            "title": "Chương VI: Hàm số mũ và hàm số lôgarit",
            "lessons": [
                {"id": "11-b18", "code": "VI.1", "title": "Lũy thừa với số mũ thực"},
                {"id": "11-b19", "code": "VI.2", "title": "Lôgarit"},
                {"id": "11-b20", "code": "VI.3", "title": "Hàm số mũ và hàm số lôgarit"},
                {"id": "11-b21", "code": "VI.4", "title": "Phương trình, bất phương trình mũ"},
                {"id": "nd-11-mxpuggm9-7zl", "code": "VI.5", "title": "Phương trình, bất phương trình lôgarit"},
            ],
        },
        {
            "id": "11-c7",
            "roman": "VII",
            "title": "Chương VII: Quan hệ vuông góc trong không gian",
            "lessons": [
                {"id": "11-b22", "code": "VII.1", "title": "Hai đường thẳng vuông góc"},
                {"id": "11-b23", "code": "VII.2", "title": "Đường thẳng vuông góc với mặt phẳng"},
                {"id": "11-b24", "code": "VII.3", "title": "Phép chiếu vuông góc. Góc giữa đường thẳng và mặt phẳng"},
                {"id": "11-b25", "code": "VII.4", "title": "Hai mặt phẳng vuông góc"},
                {"id": "11-b26", "code": "VII.5", "title": "Khoảng cách"},
                {"id": "11-b27", "code": "VII.6", "title": "Thể tích"},
            ],
        },
        {
            "id": "11-c8",
            "roman": "VIII",
            "title": "Chương VIII: Các quy tắc tính xác suất",
            "lessons": [
                {"id": "11-b28", "code": "VIII.1", "title": "Biến cố hợp, biến cố giao, biến cố độc lập"},
                {"id": "11-b29", "code": "VIII.2", "title": "Công thức cộng xác suất"},
                {"id": "11-b30", "code": "VIII.3", "title": "Công thức nhân xác suất cho hai biến cố độc lập"},
            ],
        },
        {
            "id": "11-c9",
            "roman": "IX",
            "title": "Chương IX: Đạo hàm",
            "lessons": [
                {"id": "11-b31", "code": "IX.1", "title": "Định nghĩa và ý nghĩa của đạo hàm"},
                {"id": "11-b32", "code": "IX.2", "title": "Các quy tắc tính đạo hàm"},
                {"id": "11-b33", "code": "IX.3", "title": "Đạo hàm cấp hai"},
            ],
        },
    ],
    "12": [
        {
            "id": "12-c1",
            "roman": "I",
            "title": "Chương I: Ứng dụng đạo hàm",
            "lessons": [
                {"id": "12-b1", "code": "I.1", "title": "Đơn điệu"},
                {"id": "nd-12-mxpuct5j-2m9", "code": "I.2", "title": "Cực trị"},
                {"id": "12-b2", "code": "I.3", "title": "GTLN - GTNN"},
                {"id": "12-b3", "code": "I.4", "title": "Tiệm cận"},
                {"id": "12-b4", "code": "I.5", "title": "Khảo sát hàm số"},
            ],
        },
        {
            "id": "12-c2",
            "roman": "II",
            "title": "Chương II: Vectơ và hệ trục tọa độ trong không gian",
            "lessons": [
                {"id": "12-b6", "code": "II.1", "title": "Vectơ trong không gian"},
                {"id": "12-b7", "code": "II.2", "title": "Hệ trục toạ độ $Oxyz$"},
            ],
        },
        {
            "id": "12-c3",
            "roman": "III",
            "title": "Chương III: Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm",
            "lessons": [
                {"id": "12-b9", "code": "III.1", "title": "Khoảng biến thiên và khoảng tứ phân vị"},
                {"id": "12-b10", "code": "III.2", "title": "Phương sai và độ lệch chuẩn"},
            ],
        },
        {
            "id": "12-c4",
            "roman": "IV",
            "title": "Chương IV: Nguyên hàm và tích phân",
            "lessons": [
                {"id": "12-b11", "code": "IV.1", "title": "Nguyên hàm"},
                {"id": "12-b12", "code": "IV.2", "title": "Tích phân"},
                {"id": "nd-12-mxpueai2-yom", "code": "IV.3", "title": "TP tính diện tích"},
                {"id": "nd-12-mxpuemie-11k", "code": "IV.4", "title": "Thể tích bằng mặt cắt"},
                {"id": "nd-12-mxpuf4fs-t4h", "code": "IV.5", "title": "Thể tích khối tròn xoay"},
            ],
        },
        {
            "id": "12-c5",
            "roman": "V",
            "title": "Chương V: Phương pháp tọa độ trong không gian",
            "lessons": [
                {"id": "12-b14", "code": "V.1", "title": "Phương trình mặt phẳng"},
                {"id": "12-b15", "code": "V.2", "title": "Phương trình đường thẳng trong không gian"},
                {"id": "12-b16", "code": "V.3", "title": "Công thức tính góc trong không gian"},
                {"id": "12-b17", "code": "V.4", "title": "Phương trình mặt cầu"},
            ],
        },
        {
            "id": "12-c6",
            "roman": "VI",
            "title": "Chương VI: Xác suất có điều kiện",
            "lessons": [
                {"id": "12-b18", "code": "VI.1", "title": "Xác suất có điều kiện"},
            ],
        },
    ],
}


def ensure_latex_bank(db: dict) -> dict:
    bank = db.get("latex_bank")
    if not isinstance(bank, dict):
        bank = {
            "customNodes": {
                "chapters": [],
                "lessons": [],
                "treeOverrides": copy.deepcopy(DEFAULT_LATEX_BANK_TREE),
            },
            "questions": [],
        }
        db["latex_bank"] = bank
    if not isinstance(bank.get("customNodes"), dict):
        bank["customNodes"] = {
            "chapters": [],
            "lessons": [],
            "treeOverrides": copy.deepcopy(DEFAULT_LATEX_BANK_TREE),
        }
    bank["customNodes"].setdefault("chapters", [])
    bank["customNodes"].setdefault("lessons", [])
    if not isinstance(bank["customNodes"].get("treeOverrides"), dict):
        bank["customNodes"]["treeOverrides"] = {}
    for g_key, default_chapters in DEFAULT_LATEX_BANK_TREE.items():
        if g_key not in bank["customNodes"]["treeOverrides"]:
            bank["customNodes"]["treeOverrides"][g_key] = copy.deepcopy(default_chapters)
    if not isinstance(bank.get("questions"), list):
        bank["questions"] = []
    return bank


def sanitize_bank_question(raw: dict, existing: dict | None = None) -> dict:
    now = _now_iso()
    qid = str((existing or {}).get("id") or raw.get("id") or f"qb-{int(time.time()*1000)}-{uuid.uuid4().hex[:6]}").strip()[:64]
    grade = str(raw.get("grade") if "grade" in raw else (existing or {}).get("grade") or "12").strip()
    if grade not in VALID_GRADES:
        grade = "12"
    chapter_id = str(raw.get("chapterId") if "chapterId" in raw else (existing or {}).get("chapterId") or "").strip()[:80]
    lesson_id = str(raw.get("lessonId") if "lessonId" in raw else (existing or {}).get("lessonId") or "").strip()[:80]

    context = str(raw.get("context") if "context" in raw else (existing or {}).get("context") or "pure").strip().lower()
    if context not in VALID_CONTEXTS:
        context = "pure"

    level = str(raw.get("level") if "level" in raw else (existing or {}).get("level") or "nb").strip().lower()
    if level not in VALID_LEVELS:
        level = "nb"

    qtype = str(raw.get("qtype") if "qtype" in raw else (existing or {}).get("qtype") or "mcq").strip().lower()
    if qtype not in VALID_QTYPES:
        qtype = "mcq"

    latex = ensure_wrapped_ex_block(
        str(raw.get("latex") if "latex" in raw else (existing or {}).get("latex") or ""),
        qtype_hint=qtype,
    )

    tags_in = raw.get("tags") if "tags" in raw else (existing or {}).get("tags")
    tags = []
    if isinstance(tags_in, list):
        for t in tags_in[:15]:
            ts = str(t or "").strip()[:48]
            if ts and ts not in tags:
                tags.append(ts)
    elif isinstance(tags_in, str):
        for part in re.split(r"[,;]", tags_in):
            ts = part.strip()[:48]
            if ts and ts not in tags:
                tags.append(ts)

    source = str(raw.get("source") if "source" in raw else (existing or {}).get("source") or "").strip()[:140]
    ex_tag = str(raw.get("exTag") if "exTag" in raw else (existing or {}).get("exTag") or "").strip()[:40]
    has_sol = bool(raw.get("hasSolution") if "hasSolution" in raw else bool(re.search(r"\\loigiai\b", latex)))
    has_tikz = bool(raw.get("hasTikz") if "hasTikz" in raw else ("\\begin{tikzpicture}" in latex))
    ans_sum = str(raw.get("answerSummary") if "answerSummary" in raw else (existing or {}).get("answerSummary") or "").strip()[:60]

    preview_in = raw.get("preview") if isinstance(raw.get("preview"), dict) else (existing or {}).get("preview")
    preview = preview_in if isinstance(preview_in, dict) else {}

    used_count = int((existing or {}).get("usedCount") or raw.get("usedCount") or 0)
    starred = bool(raw.get("starred") if "starred" in raw else (existing or {}).get("starred", False))

    return {
        "id": qid,
        "grade": grade,
        "chapterId": chapter_id,
        "lessonId": lesson_id,
        "context": context,
        "qtype": qtype,
        "level": level,
        "latex": latex,
        "exTag": ex_tag,
        "tags": tags,
        "source": source,
        "starred": starred,
        "hasSolution": has_sol,
        "hasTikz": has_tikz,
        "answerSummary": ans_sum,
        "contentHash": compute_latex_hash(latex),
        "preview": preview,
        "usedCount": max(0, used_count),
        "createdAt": str((existing or {}).get("createdAt") or now),
        "updatedAt": now,
    }


def _strip_loigiai_from_tex_block(latex: str) -> str:
    """Remove \\loigiai{...} balanced block when exporting student exam without solutions."""
    s = str(latex or "")
    while True:
        m = re.search(r"\\loigiai\b", s)
        if not m:
            break
        inner, end_pos = read_balanced(s, m.end(), "{", "}")
        if inner is None:
            break
        s = (s[:m.start()].rstrip() + "\n" + s[end_pos:].lstrip()).strip()
    return s


def _shuffle_mcq_choices_in_tex(latex: str, rng: random.Random) -> tuple[str, str]:
    """Shuffle the 4 {...} arguments of \\choice in a raw LaTeX block and return (new_latex, new_correct_letter)."""
    m_mc = re.search(r"\\choice(?:fix|t)?\b", latex)
    if not m_mc:
        return latex, ""
    # Make sure it's not \choiceTF
    after_word = latex[m_mc.start():m_mc.end() + 4]
    if after_word.lower().startswith("\\choicetf"):
        return latex, ""

    p = skip_ws(latex, m_mc.end())
    while p < len(latex) and latex[p] in "*!":
        p = skip_ws(latex, p + 1)
    while p < len(latex) and latex[p] == "[":
        _, p = read_balanced(latex, p, "[", "]")
        p = skip_ws(latex, p)

    first_arg_start = p
    args: list[str] = []
    cur = p
    for _ in range(4):
        cur = skip_ws(latex, cur)
        if cur >= len(latex) or latex[cur] != "{":
            return latex, ""
        arg, next_pos = read_balanced(latex, cur, "{", "}")
        if arg is None:
            return latex, ""
        args.append(arg)
        cur = next_pos
    last_arg_end = cur

    indexed = list(enumerate(args))
    rng.shuffle(indexed)
    keys = ["A", "B", "C", "D"]
    correct_letter = "A"
    new_chunks = []
    for pos_idx, (_, arg_txt) in enumerate(indexed):
        if re.search(r"\\True\b", arg_txt):
            correct_letter = keys[pos_idx]
        new_chunks.append("{" + arg_txt.strip() + "}")

    rebuilt = latex[:first_arg_start] + "\n\t" + "\n\t".join(new_chunks) + latex[last_arg_end:]
    return rebuilt, correct_letter


def _extract_answer_for_table(latex: str, qtype: str) -> str:
    if qtype == "mcq":
        m_mc = re.search(r"\\choice(?:fix|t)?\b", latex)
        if m_mc:
            p = skip_ws(latex, m_mc.end())
            while p < len(latex) and latex[p] in "*![":
                if latex[p] == "[":
                    _, p = read_balanced(latex, p, "[", "]")
                else:
                    p += 1
                p = skip_ws(latex, p)
            keys = ["A", "B", "C", "D"]
            for i in range(4):
                arg, p = read_balanced(latex, p, "{", "}")
                if arg and re.search(r"\\True\b", arg):
                    return keys[i]
        return "A"
    if qtype == "tf":
        m_tf = re.search(r"\\choiceTF(?:t|fix)?\b", latex, flags=re.IGNORECASE)
        if m_tf:
            p = skip_ws(latex, m_tf.end())
            while p < len(latex) and latex[p] in "*![":
                if latex[p] == "[":
                    _, p = read_balanced(latex, p, "[", "]")
                else:
                    p += 1
                p = skip_ws(latex, p)
            res = []
            for _ in range(4):
                arg, p = read_balanced(latex, p, "{", "}")
                res.append("Đ" if (arg and re.search(r"\\True\b", arg)) else "S")
            return "-".join(res)
        return "Đ-S-Đ-S"
    if qtype == "short":
        m_sa = re.search(r"\\shortans\b", latex, flags=re.IGNORECASE)
        if m_sa:
            p = skip_ws(latex, m_sa.end())
            while p < len(latex) and latex[p] in "*![":
                if latex[p] == "[":
                    _, p = read_balanced(latex, p, "[", "]")
                else:
                    p += 1
                p = skip_ws(latex, p)
            ans_raw, _ = read_balanced(latex, p, "{", "}")
            return clean_short_answer_value(ans_raw or "")
    return "TL"


def export_latex_exam_document(
    questions: list[dict],
    *,
    title: str = "ĐỀ KIỂM TRA MÔN TOÁN",
    school_name: str = "LỚP TOÁN THẦY HOÀNG",
    duration_minutes: int = 90,
    variant_count: int = 1,
    start_code: int = 101,
    shuffle_questions: bool = False,
    shuffle_mcq_options: bool = False,
    keep_level_ascending: bool = True,
    include_solutions: bool = True,
    include_answer_table: bool = True,
) -> str:
    """Assemble selected pure-LaTeX bank questions into a complete, ready-to-compile `ex_test` .tex document."""
    variant_count = max(1, min(8, int(variant_count or 1)))
    pkg_opt = "loigiai" if include_solutions else "dethi"

    by_part = {
        "mcq": [q for q in questions if q.get("qtype") == "mcq"],
        "tf": [q for q in questions if q.get("qtype") == "tf"],
        "short": [q for q in questions if q.get("qtype") == "short"],
        "essay": [q for q in questions if q.get("qtype") == "essay"],
    }

    part_headings = [
        ("mcq", "PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn."),
        ("tf", "PHẦN II. Câu trắc nghiệm đúng sai."),
        ("short", "PHẦN III. Câu trắc nghiệm trả lời ngắn."),
        ("essay", "PHẦN IV. Tự luận."),
    ]

    doc_lines = [
        r"\documentclass[12pt,a4paper]{article}",
        r"\usepackage[utf8]{vietnam}",
        r"\usepackage{amsmath,amssymb,mathrsfs}",
        r"\usepackage{tikz,tkz-tab,tkz-euclide,pgfplots}",
        r"\pgfplotsset{compat=1.18}",
        r"\usetikzlibrary{calc,angles,quotes,intersections,patterns,arrows.meta,3d}",
        r"\usepackage[top=1.5cm,bottom=1.5cm,left=1.8cm,right=1.5cm]{geometry}",
        f"\\usepackage[{pkg_opt}]{{ex_test}}",
        "",
        r"\begin{document}",
        "",
    ]

    all_answer_tables: list[str] = []

    for v_idx in range(variant_count):
        exam_code = str(start_code + v_idx)
        rng = random.Random(f"{title}-{exam_code}-{v_idx}-{time.time_ns()}")

        doc_lines.append("% =====================================================================")
        doc_lines.append(f"% {title.upper()} — MÃ ĐỀ {exam_code}")
        doc_lines.append("% =====================================================================")
        doc_lines.append(r"\begin{center}")
        doc_lines.append(f"\\textbf{{{school_name}}} \\hfill \\textbf{{{title.upper()}}}\\\\")
        doc_lines.append(f"\\textit{{Thời gian làm bài: {duration_minutes} phút}} \\hfill \\textbf{{Mã đề: {exam_code}}}")
        doc_lines.append(r"\end{center}")
        doc_lines.append(r"\vspace{4pt}")
        doc_lines.append(r"\Opensolutionfile{ans}[ans/ans-" + exam_code + "]")
        doc_lines.append("")

        ans_rows: list[str] = []

        for p_key, heading in part_headings:
            p_list = list(by_part[p_key])
            if not p_list:
                continue

            if shuffle_questions or variant_count > 1:
                if keep_level_ascending:
                    # Shuffle within each difficulty tier so exam still flows NB -> VDCC!
                    grouped: dict[int, list[dict]] = {}
                    for q in p_list:
                        rk = LEVEL_ORDER.get(q.get("level", "nb"), 0)
                        grouped.setdefault(rk, []).append(q)
                    p_list = []
                    for rk in sorted(grouped.keys()):
                        sub = grouped[rk]
                        rng.shuffle(sub)
                        p_list.extend(sub)
                else:
                    rng.shuffle(p_list)

            doc_lines.append(f"\\noindent\\textbf{{{heading}}}")
            doc_lines.append(r"\setcounter{ex}{0}")
            doc_lines.append("")

            for q_idx, q in enumerate(p_list, start=1):
                tex_block = str(q.get("latex") or "").strip()
                if not include_solutions:
                    tex_block = _strip_loigiai_from_tex_block(tex_block)
                if p_key == "mcq" and (shuffle_mcq_options or variant_count > 1):
                    tex_block, ans_val = _shuffle_mcq_choices_in_tex(tex_block, rng)
                    if not ans_val:
                        ans_val = _extract_answer_for_table(tex_block, p_key)
                else:
                    ans_val = _extract_answer_for_table(tex_block, p_key)

                if p_key != "essay":
                    prefix = {"mcq": "P1", "tf": "P2", "short": "P3"}[p_key]
                    ans_rows.append(f"{prefix}.C{q_idx}: {ans_val}")

                doc_lines.append(tex_block)
                doc_lines.append("")

        doc_lines.append(r"\Closesolutionfile{ans}")
        doc_lines.append(r"\begin{center}\textbf{--- HẾT ---}\end{center}")
        if v_idx < variant_count - 1:
            doc_lines.append(r"\newpage")
        doc_lines.append("")

        if ans_rows:
            all_answer_tables.append(
                f"\\noindent\\textbf{{Bảng đáp án — Mã đề {exam_code}:}}\\\\\n"
                + " \\quad ".join(ans_rows)
                + "\n\\medskip"
            )

    if include_answer_table and all_answer_tables:
        doc_lines.append(r"\newpage")
        doc_lines.append(r"\begin{center}\textbf{\Large BẢNG ĐÁP ÁN TỔNG HỢP}\end{center}")
        doc_lines.extend(all_answer_tables)

    doc_lines.append(r"\end{document}")
    return "\n".join(doc_lines)


def build_web_exam_from_bank(
    questions: list[dict],
    *,
    title: str,
    code: str = "NHĐ",
    subject: str = "Toán 12",
    duration_minutes: int = 90,
    description: str = "",
    presentation_only: bool = False,
) -> dict:
    """
    Convert selected bank questions directly into an `exams` object compatible with
    Kho đề thi, Giao bài tập online, and Trình chiếu bài giảng.
    """
    from parsers import parse_extest_latex

    ordered = (
        [q for q in questions if q.get("qtype") == "mcq"]
        + [q for q in questions if q.get("qtype") == "tf"]
        + [q for q in questions if q.get("qtype") == "short"]
        + [q for q in questions if q.get("qtype") == "essay"]
    )
    combined_tex = "\n\n".join(str(q.get("latex") or "").strip() for q in ordered if q.get("latex"))
    parsed = parse_extest_latex(combined_tex, filename=title)

    # Carry over any already-resolved client-side TikZ figureHtml from bank previews so cloud TikZ isn't lost!
    by_type_previews = {
        "part1": [q for q in ordered if q.get("qtype") == "mcq"],
        "part2": [q for q in ordered if q.get("qtype") == "tf"],
        "part3": [q for q in ordered if q.get("qtype") == "short"],
        "part4": [q for q in ordered if q.get("qtype") == "essay"],
    }
    for p_key, src_qs in by_type_previews.items():
        dst_qs = parsed.get(p_key) or []
        for src_q, dst_q in zip(src_qs, dst_qs):
            prev = src_q.get("preview") if isinstance(src_q.get("preview"), dict) else {}
            prev_fig = str(prev.get("figureHtml") or "")
            dst_fig = str(dst_q.get("figureHtml") or "")
            if prev_fig and ("EDULABTIKZPDF" in dst_fig or "tikz-placeholder" in dst_fig or not dst_fig):
                dst_q["figureHtml"] = prev_fig

    now = _now_iso()
    return {
        "id": f"exam-qb-{int(time.time()*1000)}-{uuid.uuid4().hex[:5]}",
        "code": str(code or "NHĐ").strip()[:24],
        "title": str(title or "Đề trích từ Ngân hàng LaTeX").strip()[:200],
        "subject": str(subject or "Toán 12").strip()[:60],
        "durationMinutes": max(5, min(300, int(duration_minutes or 90))),
        "description": str(description or f"Trích xuất {len(ordered)} câu từ Ngân hàng đề LaTeX").strip()[:300],
        "presentationOnly": bool(presentation_only),
        "part1": parsed.get("part1", []),
        "part2": parsed.get("part2", []),
        "part3": parsed.get("part3", []),
        "part4": parsed.get("part4", []),
        "createdAt": now,
        "updatedAt": now,
    }
