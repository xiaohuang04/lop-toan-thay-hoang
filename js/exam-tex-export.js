import { escapeHtml, escapeAttr } from './exam-engine.js?v=20261218b';
import { api } from './api.js?v=20261224h';

// =========================================================================
// LATEX EX_TEST QUESTION BUILDER + AUTOMATIC \def\dotEX{} PUNCTUATION RULE
// =========================================================================

const SPECIAL_END_PUNCT_RE = /(?:[.?!;:…]|\\(?:ldots|dots|cdots))\s*$/;

/**
 * Checks whether an option / statement text ends with special punctuation
 * (`.`, `?`, `!`, `;`, `:`, `…`, `\ldots`, `\dots`) — ignoring trailing closing quotes/brackets
 * and avoiding false positives on decimal numbers like `3.5`.
 */
export function hasSpecialEndingPunctuation(rawText) {
  let s = String(rawText || '').trim();
  if (!s) return false;
  // Strip trailing HTML tags if any leaked in
  s = s.replace(/<[^>]+>/g, '').trim();
  // Strip trailing closing quotes, parentheses, brackets, or LaTeX braces around the end
  s = s.replace(/["'”’»)\]}]+$/g, '').trim();
  // If ending in `$`, inspect the character just before `$` (e.g. `$x = 1.$` vs `$x + 3 > 5$`)
  if (s.endsWith('$')) {
    const inner = s.slice(0, -1).trim().replace(/["'”’»)\]}]+$/g, '').trim();
    return SPECIAL_END_PUNCT_RE.test(inner);
  }
  return SPECIAL_END_PUNCT_RE.test(s);
}

/**
 * Determines whether a question in `ex_test` needs `\def\dotEX{}` right after `\begin{ex}`
 * so `ex_test` does not append a redundant default period (`.`) after options/statements
 * that already end with special punctuation (`!`, `?`, `.`, `;`, `:`, `…`).
 */
export function questionNeedsDotExSuppression(partKey, q) {
  if (!q || typeof q !== 'object') return false;
  if (partKey === 'part1') {
    const opts = Array.isArray(q.options) ? q.options : [];
    return opts.some((opt) => hasSpecialEndingPunctuation(opt?.text));
  }
  if (partKey === 'part2') {
    const sts = Array.isArray(q.statements) ? q.statements : [];
    return sts.some((st) => hasSpecialEndingPunctuation(st?.text));
  }
  return false;
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '\\&');
}

function inlineHtmlToLatex(raw) {
  let s = String(raw ?? '');
  if (!s) return '';
  s = s.replace(/<div\b[^>]*class="[^"]*\bq-figure\b[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '').trim();
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, (_, inner) => `\\textbf{${inner.trim()}}`);
  s = s.replace(/<(?:em|i)\b[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, (_, inner) => `\\textit{${inner.trim()}}`);
  s = s.replace(/<u\b[^>]*>([\s\S]*?)<\/u>/gi, (_, inner) => `\\underline{${inner.trim()}}`);
  s = s.replace(/<\/p>\s*<p[^>]*>/gi, '\n\n');
  s = s.replace(/<\/?(?:p|div|span|ul|ol|li|table|thead|tbody|tr|td|th)[^>]*>/gi, '');
  s = s.replace(/<[^>]+>/g, '');
  s = decodeHtmlEntities(s);
  return s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function htmlTableToLatex(tableHtml) {
  const rows = [];
  const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let trm;
  while ((trm = trRe.exec(tableHtml)) !== null) {
    const cells = [];
    const cellRe = /<(t[hd])\b[^>]*>([\s\S]*?)<\/\1>/gi;
    let cm;
    while ((cm = cellRe.exec(trm[1])) !== null) {
      const tag = cm[1].toLowerCase();
      let val = inlineHtmlToLatex(cm[2]).replace(/\n+/g, ' ').trim();
      if (tag === 'th' && val && !/^\\textbf\{/.test(val)) {
        val = `\\textbf{${val}}`;
      }
      cells.push(val);
    }
    if (cells.length) rows.push(cells);
  }
  if (!rows.length) return '';
  const colCount = Math.max(...rows.map((r) => r.length));
  const colSpec = `|${Array(colCount).fill('c').join('|')}|`;
  const bodyLines = rows.map((r) => {
    const padded = Array.from({ length: colCount }, (_, i) => r[i] ?? '');
    return `\t${padded.join(' & ')} \\\\ \\hline`;
  });
  return `\\begin{center}\n\\begin{tabular}{${colSpec}}\n\t\\hline\n${bodyLines.join('\n')}\n\\end{tabular}\n\\end{center}`;
}

function formatPart2ItemChoiceLine(rawItem) {
  let txt = inlineHtmlToLatex(rawItem).trim();
  const buildVerdict = (verdictWord, tail) => {
    const cleanTail = String(tail || '').replace(/^[:\-–—.\s]+/, '').trim();
    if (!cleanTail) return `{\\bf ${verdictWord}.}`;
    const startsLower = /^[a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/u.test(cleanTail);
    return startsLower ? `{\\bf ${verdictWord}} ${cleanTail}` : `{\\bf ${verdictWord}.} ${cleanTail}`;
  };
  // Strip redundant leading a) / b) / c) / d) label because \begin{itemchoice} auto-numbers a), b), c), d)
  const mBoldLabel = txt.match(/^\\textbf\{\s*[a-dA-D]\)\s*(Đúng|Sai)[\s.:–—-]*\}\s*([\s\S]*)$/iu);
  if (mBoldLabel) return buildVerdict(mBoldLabel[1], mBoldLabel[2]);

  txt = txt.replace(/^\\textbf\{\s*[a-dA-D]\)\s*([^}]*)\}\s*/u, (_, rest) => {
    const cleaned = rest.trim().replace(/[:\-–—]+$/, '').trim();
    if (!cleaned) return '';
    return `{\\bf ${cleaned}} `;
  });
  txt = txt.replace(/^[a-dA-D]\)\s*/u, '');
  const mBoldVerdict = txt.match(/^\\textbf\{\s*(Đúng|Sai)[\s.:–—-]*\}\s*([\s\S]*)$/iu);
  if (mBoldVerdict) return buildVerdict(mBoldVerdict[1], mBoldVerdict[2]);
  const mPlainVerdict = txt.match(/^(Đúng|Sai)\s*[:\-–—.]\s*([\s\S]*)$/iu);
  if (mPlainVerdict) return buildVerdict(mPlainVerdict[1], mPlainVerdict[2]);
  return txt.trim();
}

function cleanLatexTextFallback(raw, partKey = '') {
  let s = String(raw ?? '').trim();
  if (!s) return '';
  if (/<div\b[^>]*class="[^"]*\bq-figure\b/i.test(s)) {
    s = s.replace(/<div\b[^>]*class="[^"]*\bq-figure\b[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '').trim();
  }

  // 0. Recover HTML <table>...</table> blocks into LaTeX tabular
  s = s.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (tbl) => {
    const texTbl = htmlTableToLatex(tbl);
    return texTbl ? `\n${texTbl}\n` : '';
  });

  // 1. Recover parsers.py rendered lists: <div class="tex-list is-enum|is-itemize">...</div>
  s = s.replace(
    /<div\b[^>]*class="[^"]*\btex-list\b([^"]*)"[^>]*>([\s\S]*?)<\/div>\s*(?=<|$|\s)/gi,
    (fullMatch, clsExtra, innerHtml) => {
      const bodies = [];
      const itemRe = /<div\b[^>]*class="[^"]*\btex-list-body\b[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;
      let im;
      while ((im = itemRe.exec(innerHtml)) !== null) {
        bodies.push(im[1]);
      }
      if (!bodies.length) return fullMatch;
      const isEnum = /\bis-enum\b/i.test(clsExtra);
      if (partKey === 'part2' && isEnum) {
        const lines = bodies.map((b) => `\t\\itemch ${formatPart2ItemChoiceLine(b)}`);
        return `\n\\begin{itemchoice}\n${lines.join('\n')}\n\\end{itemchoice}\n`;
      }
      const env = isEnum ? 'enumerate' : 'itemize';
      const lines = bodies.map((b) => `\t\\item ${inlineHtmlToLatex(b)}`);
      return `\n\\begin{${env}}\n${lines.join('\n')}\n\\end{${env}}\n`;
    }
  );

  // 2. Recover standard HTML <ol> and <ul> lists
  s = s.replace(/<(ol|ul)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, tag, innerHtml) => {
    const items = [];
    const liRe = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
    let lm;
    while ((lm = liRe.exec(innerHtml)) !== null) {
      items.push(lm[1]);
    }
    if (!items.length) return '';
    if (partKey === 'part2') {
      const lines = items.map((it) => `\t\\itemch ${formatPart2ItemChoiceLine(it)}`);
      return `\n\\begin{itemchoice}\n${lines.join('\n')}\n\\end{itemchoice}\n`;
    }
    const env = tag.toLowerCase() === 'ol' ? 'enumerate' : 'itemize';
    const lines = items.map((it) => `\t\\item ${inlineHtmlToLatex(it)}`);
    return `\n\\begin{${env}}\n${lines.join('\n')}\n\\end{${env}}\n`;
  });

  // 3. Recover inline bullet runs (`• ... • ...`) — e.g. Part II explanations with `• <strong>a) Đúng</strong> ...`
  if (s.includes('•') && !/\\begin\{(?:itemchoice|enumerate|itemize)\}/.test(s)) {
    const segs = s.split(/\s*•\s*/);
    const intro = inlineHtmlToLatex(segs[0] || '');
    const bullets = segs.slice(1).map((b) => b.trim()).filter(Boolean);
    if (bullets.length > 0) {
      if (partKey === 'part2') {
        const lines = bullets.map((b) => `\t\\itemch ${formatPart2ItemChoiceLine(b)}`);
        const listTex = `\\begin{itemchoice}\n${lines.join('\n')}\n\\end{itemchoice}`;
        return intro ? `${intro}\n${listTex}` : listTex;
      }
      const lines = bullets.map((b) => `\t\\item ${inlineHtmlToLatex(b)}`);
      const listTex = `\\begin{itemize}\n${lines.join('\n')}\n\\end{itemize}`;
      return intro ? `${intro}\n${listTex}` : listTex;
    }
  }

  return inlineHtmlToLatex(s);
}

function indentBlock(text, indent = '\t') {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => (line.trim() ? `${indent}${line}` : ''))
    .join('\n');
}

const DISPLAY_LIMIT_ONLY_CMDS = new Set([
  'lim',
  'limsup',
  'liminf',
  'max',
  'min',
  'sup',
  'inf',
]);

const DISPLAY_BIGOP_LIMIT_CMDS = new Set([
  'sum',
  'prod',
  'bigcup',
  'bigcap',
  'coprod',
  'bigoplus',
  'bigotimes',
  'bigvee',
  'bigwedge',
  'bigsqcup',
]);

const DISPLAY_INT_CMDS = new Set(['int', 'iint', 'iiint', 'iiiint', 'oint', 'idotsint']);

function upgradeMathSegmentDisplayStyle(body, isDisplay) {
  let out = '';
  const stack = [{ isScript: false, hasDisplay: isDisplay }];
  let scriptDepth = 0;
  let lastNonWs = '';
  let i = 0;
  const n = body.length;

  while (i < n) {
    const ch = body[i];

    if (ch === '{') {
      const isScript = lastNonWs === '^' || lastNonWs === '_';
      const parentHasDisplay = stack[stack.length - 1].hasDisplay;
      stack.push({ isScript, hasDisplay: isScript ? false : parentHasDisplay });
      if (isScript) scriptDepth++;
      out += ch;
      lastNonWs = '{';
      i++;
      continue;
    }

    if (ch === '}') {
      if (stack.length > 1) {
        const popped = stack.pop();
        if (popped.isScript) scriptDepth = Math.max(0, scriptDepth - 1);
      }
      out += ch;
      lastNonWs = '}';
      i++;
      continue;
    }

    if (ch === '\\') {
      let j = i + 1;
      if (j < n && /[A-Za-z]/.test(body[j])) {
        while (j < n && /[A-Za-z]/.test(body[j])) j++;
        const cmd = body.slice(i + 1, j);
        const cur = stack[stack.length - 1];

        if (cmd === 'displaystyle') {
          cur.hasDisplay = true;
          out += '\\displaystyle';
          lastNonWs = 'c';
          i = j;
          continue;
        }
        if (cmd === 'textstyle' || cmd === 'scriptstyle' || cmd === 'scriptscriptstyle') {
          cur.hasDisplay = false;
          out += `\\${cmd}`;
          lastNonWs = 'c';
          i = j;
          continue;
        }

        if (scriptDepth === 0) {
          if (cmd === 'frac') {
            out += '\\dfrac';
            lastNonWs = 'c';
            i = j;
            continue;
          }
          if (cmd === 'binom') {
            out += '\\dbinom';
            lastNonWs = 'c';
            i = j;
            continue;
          }

          // Peek past whitespace to see if subscript/superscript follows directly (and not already \limits/\nolimits)
          let k = j;
          while (k < n && (body[k] === ' ' || body[k] === '\t' || body[k] === '\n')) k++;
          const hasBoundNext = k < n && (body[k] === '_' || body[k] === '^');

          if (DISPLAY_LIMIT_ONLY_CMDS.has(cmd)) {
            out += hasBoundNext ? `\\${cmd}\\limits` : `\\${cmd}`;
            lastNonWs = 'c';
            i = j;
            continue;
          }

          if (DISPLAY_BIGOP_LIMIT_CMDS.has(cmd)) {
            let prefix = '';
            if (!cur.hasDisplay) {
              prefix = '\\displaystyle';
              cur.hasDisplay = true;
            }
            out += `${prefix}\\${cmd}${hasBoundNext ? '\\limits' : ''}`;
            lastNonWs = 'c';
            i = j;
            continue;
          }

          if (DISPLAY_INT_CMDS.has(cmd)) {
            let prefix = '';
            if (!cur.hasDisplay) {
              prefix = '\\displaystyle';
              cur.hasDisplay = true;
            }
            out += `${prefix}\\${cmd}`;
            lastNonWs = 'c';
            i = j;
            continue;
          }
        }

        out += `\\${cmd}`;
        lastNonWs = 'c';
        i = j;
        continue;
      }

      // Single escaped character (e.g., \{, \}, \$, \\, \,)
      const esc = j < n ? body.slice(i, j + 1) : ch;
      out += esc;
      lastNonWs = 'e';
      i = j < n ? j + 1 : n;
      continue;
    }

    out += ch;
    if (!/\s/.test(ch)) lastNonWs = ch;
    i++;
  }

  return out;
}

/**
 * Upgrade inline/display math inside exported LaTeX so fractions and operators
 * render in crisp display style (\dfrac, \dbinom, \lim\limits_, \displaystyle\int,
 * \displaystyle\sum\limits_, ...) while leaving TikZ blocks and exponents untouched.
 */
export function upgradeDisplayMathStyle(tex) {
  const src = String(tex || '');
  if (!src || (!src.includes('\\frac') && !src.includes('\\lim') && !src.includes('\\int') && !src.includes('\\sum') && !src.includes('\\prod') && !src.includes('\\binom') && !src.includes('\\big') && !src.includes('\\oint') && !src.includes('\\max') && !src.includes('\\min') && !src.includes('\\sup') && !src.includes('\\inf'))) {
    return src;
  }

  // Protect \begin{tikzpicture}...\end{tikzpicture} blocks verbatim
  const tikzBlocks = [];
  const safeSrc = src.replace(/\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/g, (m) => {
    const idx = tikzBlocks.length;
    tikzBlocks.push(m);
    return `@@EDULABTIKZ${idx}@@`;
  });

  const displayEnvRe = /^\\begin\{(align\*?|equation\*?|gather\*?|multline\*?|eqnarray\*?|flalign\*?|alignat\*?)\}/;
  let out = '';
  let i = 0;
  const n = safeSrc.length;

  while (i < n) {
    // Preserve LaTeX % comments verbatim outside math
    if (safeSrc[i] === '%' && (i === 0 || safeSrc[i - 1] !== '\\')) {
      const nl = safeSrc.indexOf('\n', i);
      if (nl === -1) {
        out += safeSrc.slice(i);
        break;
      }
      out += safeSrc.slice(i, nl + 1);
      i = nl + 1;
      continue;
    }

    // Escaped character outside math (e.g., \$)
    if (safeSrc[i] === '\\') {
      // Display math \[ ... \]
      if (safeSrc[i + 1] === '[') {
        const end = safeSrc.indexOf('\\]', i + 2);
        if (end !== -1) {
          out += '\\[' + upgradeMathSegmentDisplayStyle(safeSrc.slice(i + 2, end), true) + '\\]';
          i = end + 2;
          continue;
        }
      }
      // Inline math \( ... \)
      if (safeSrc[i + 1] === '(') {
        const end = safeSrc.indexOf('\\)', i + 2);
        if (end !== -1) {
          out += '\\(' + upgradeMathSegmentDisplayStyle(safeSrc.slice(i + 2, end), false) + '\\)';
          i = end + 2;
          continue;
        }
      }
      // Display math environments \begin{align*}...\end{align*}
      if (safeSrc.startsWith('\\begin{', i)) {
        const mEnv = safeSrc.slice(i).match(displayEnvRe);
        if (mEnv) {
          const openTag = mEnv[0];
          const closeTag = `\\end{${mEnv[1]}}`;
          const end = safeSrc.indexOf(closeTag, i + openTag.length);
          if (end !== -1) {
            const inner = safeSrc.slice(i + openTag.length, end);
            out += openTag + upgradeMathSegmentDisplayStyle(inner, true) + closeTag;
            i = end + closeTag.length;
            continue;
          }
        }
      }
      if (safeSrc[i + 1] === '$') {
        out += '\\$';
        i += 2;
        continue;
      }
      out += safeSrc[i];
      i++;
      continue;
    }

    // $$ ... $$ or $ ... $
    if (safeSrc[i] === '$') {
      if (safeSrc[i + 1] === '$') {
        let j = i + 2;
        let found = -1;
        while (j < n - 1) {
          if (safeSrc[j] === '\\') {
            j += 2;
            continue;
          }
          if (safeSrc[j] === '$' && safeSrc[j + 1] === '$') {
            found = j;
            break;
          }
          j++;
        }
        if (found !== -1) {
          out += '$$' + upgradeMathSegmentDisplayStyle(safeSrc.slice(i + 2, found), true) + '$$';
          i = found + 2;
          continue;
        }
      } else {
        let j = i + 1;
        let found = -1;
        while (j < n) {
          if (safeSrc[j] === '\\') {
            j += 2;
            continue;
          }
          if (safeSrc[j] === '$') {
            found = j;
            break;
          }
          j++;
        }
        if (found !== -1) {
          out += '$' + upgradeMathSegmentDisplayStyle(safeSrc.slice(i + 1, found), false) + '$';
          i = found + 1;
          continue;
        }
      }
    }

    out += safeSrc[i];
    i++;
  }

  return out.replace(/@@EDULABTIKZ(\d+)@@/g, (_, idx) => tikzBlocks[Number(idx)] || '');
}

/**
 * Build canonical `\begin{ex}...\end{ex}` LaTeX source for a single question.
 * Automatically inserts `\def\dotEX{}` when any choice/statement ends with special punctuation.
 */
export function buildExLatexQuestion(partKey, q, { choiceTfStyle = '\\choiceTF' } = {}) {
  const rawStem = q?.stemTex !== undefined && q?.stemTex !== '' ? String(q.stemTex) : cleanLatexTextFallback(q?.stem, '');
  let rawFig = String(q?.figureTex || '').trim();
  if (!rawFig && q?.figureHtml && /<table\b/i.test(String(q.figureHtml))) {
    const mTbl = String(q.figureHtml).match(/<table\b[^>]*>[\s\S]*?<\/table>/i);
    if (mTbl) rawFig = htmlTableToLatex(mTbl[0]);
  }
  const rawExpl =
    q?.explanationTex !== undefined && q?.explanationTex !== ''
      ? String(q.explanationTex)
      : cleanLatexTextFallback(q?.explanation, partKey);

  let stem = rawStem.replace(/^\\def\\dotEX\s*\{[^}]*\}\s*/, '').trim();
  if (rawFig && !stem.includes(rawFig)) {
    stem = stem ? `${stem}\n${rawFig}` : rawFig;
  }

  const expl = rawExpl.trim();
  const needsDotEx = questionNeedsDotExSuppression(partKey, q) && !/\\def\\dotEX\b/.test(stem);
  const openTag = needsDotEx ? '\\begin{ex}\\def\\dotEX{}' : '\\begin{ex}';

  const lines = [openTag];
  if (stem) lines.push(indentBlock(stem, '\t'));

  if (partKey === 'part1') {
    lines.push('\t\\choice');
    const opts = Array.isArray(q?.options) ? q.options : [];
    opts.forEach((opt) => {
      const isTrue = String(q?.answer || '').toUpperCase() === String(opt?.key || '').toUpperCase();
      const txt = inlineHtmlToLatex(opt?.text ?? '');
      lines.push(`\t{${isTrue ? '\\True ' : ''}${txt}}`);
    });
  } else if (partKey === 'part2') {
    lines.push(`\t${choiceTfStyle}`);
    const sts = Array.isArray(q?.statements) ? q.statements : [];
    sts.forEach((st) => {
      const txt = inlineHtmlToLatex(st?.text ?? '');
      lines.push(`\t{${st?.answer ? '\\True ' : ''}${txt}}`);
    });
  } else if (partKey === 'part3') {
    lines.push(`\t\\shortans{${String(q?.answer ?? '').trim()}}`);
  } else if (partKey === 'part4') {
    const ans = inlineHtmlToLatex(q?.answer ?? '');
    if (ans) lines.push(`\t\\dapso{${ans}}`);
  }

  if (expl) {
    lines.push('\t\\loigiai{');
    lines.push(indentBlock(expl, '\t\t'));
    lines.push('\t}');
  }
  lines.push('\\end{ex}');
  return upgradeDisplayMathStyle(lines.join('\n'));
}

// =========================================================================
// FULL EXAM .TEX EXPORT (MODE 1: RAW QUESTIONS | MODE 2: MAU_DE_THI.tex)
// =========================================================================

const MAU_DE_THI_PREAMBLE = String.raw`\documentclass[12pt,a4paper]{book}
\usepackage[utf8]{vietnam}
\usepackage{amsmath}
\usepackage{amssymb}
\usepackage{makeidx}
\usepackage{graphicx}
\usepackage[left=2cm, right=2cm, top=1.5cm, bottom=2cm]{geometry}
\usepackage[solcolor]{ex_test}
\usepackage[shortlabels]{enumitem}
\usepackage{titletoc}
\usepackage{titlesec}
\usepackage{fancyhdr}
\usepackage[framemethod=TikZ]{mdframed}
\usepackage{longfbox}
\pagestyle{fancy}
\usepackage{array}
\usepackage{tikz,tkz-tab}
%\usepackage[most,xparse,many]{tcolorbox}

% ==========================================
% CÔNG TẮC 1: BẬT/TẮT HIỂN THỊ TRONG DETHI (Dùng khi muốn soát đề cho gọn)
\newif\ifhiennhap
\hiennhaptrue % Đổi thành \hiennhapfalse để ẨN hoàn toàn phần nháp

% CÔNG TẮC 2: CHỌN KIỂU NHÁP (DÒNG CHẤM hay KHOẢNG TRẮNG)
\newif\ifkiendongke
\kiendongkefalse % BẬT (true) để in DÒNG CHẤM. Đổi thành \kiendongkefalse để chừa KHOẢNG TRẮNG
% ==========================================

% Lệnh tạo dấu chấm mảnh
\newcommand{\nhapdotfill}{\leavevmode\xleaders\hbox to 0.15em{\hss\tiny.\hss}\hfill\kern0pt}

\makeatletter
\@ifpackagewith{ex_test}{dethi}{
	% --- KHI ĐANG Ở CHẾ ĐỘ DETHI ---
	\newcommand{\dongke}[1]{%
		\ifhiennhap % Kiểm tra công tắc 1: Có cho phép hiện nháp không?
		\ifkiendongke % Kiểm tra công tắc 2: Dùng dòng chấm hay khoảng trắng?
		% >>> TRƯỜNG HỢP 1: IN DÒNG CHẤM (Quy đổi từ cm sang số dòng)
		% Lấy tổng số cm chia cho 0.7cm (độ rộng trung bình của 1 dòng) và làm tròn
		\pgfmathsetmacro{\sodong}{int(round(#1 / 0.7))}
		\ifnum\sodong>0
		\par\vspace*{0.2cm}
		\foreach \i in {1,...,\sodong} {%
			\noindent\nhapdotfill\par
			\vspace*{0.15cm}
		}
		\vspace*{0.05cm}
		\fi
		\else
		% >>> TRƯỜNG HỢP 2: IN KHOẢNG TRẮNG (Tự động hiểu là cm)
		\par\vspace*{#1cm}
		\fi
		\fi
	}
}{
	% --- KHI ĐANG Ở CHẾ ĐỘ LỜI GIẢI (SOLCOLOR/LOIGIAI) ---
	% Mọi thứ tự động ẩn, không cần quan tâm đến công tắc
	\newcommand{\dongke}[1]{}
}
\makeatother

\usetikzlibrary{calc, patterns, shadings, angles, intersections, quotes}
\fancyhf{}


\renewcommand{\headrulewidth}{0pt}
\renewcommand{\footrulewidth}{0pt}

%\cfoot{\thepage}

\makeatletter
\renewcommand{\@seccntformat}[1]
{
	\ifcsname format#1\endcsname
	\csname format#1\endcsname
	\else \csname the#1\endcsname\quad
	\fi
}
\newcommand{\formatsubsection}{\thesubsection.\space}
\renewcommand\thesubsection{Phần \Roman{subsection}}
\makeatother

\renewtheorem{ex}{\color{black} Câu}
\hidetextchoice
\OPTN{ketquaSA=,kindSA=0}`;

function normalizeBaselineSkip(raw) {
  const s = String(raw || '').trim().replace(',', '.');
  const m = s.match(/^(\d+(?:\.\d+)?)\s*(pt|mm|cm|em|ex|in)?$/i);
  if (!m) return '';
  const num = Number(m[1]);
  if (!Number.isFinite(num) || num <= 0) return '';
  const unit = (m[2] || 'pt').toLowerCase();
  return `${m[1]}${unit}`;
}

export function buildRawExamTex(exam) {
  const p1 = Array.isArray(exam?.part1) ? exam.part1 : [];
  const p2 = Array.isArray(exam?.part2) ? exam.part2 : [];
  const p3 = Array.isArray(exam?.part3) ? exam.part3 : [];
  const p4 = Array.isArray(exam?.part4) ? exam.part4 : [];

  const blocks = [];
  p1.forEach((q) => blocks.push(buildExLatexQuestion('part1', q)));
  p2.forEach((q) => blocks.push(buildExLatexQuestion('part2', q, { choiceTfStyle: '\\choiceTF[1]' })));
  p3.forEach((q) => blocks.push(buildExLatexQuestion('part3', q)));
  p4.forEach((q) => blocks.push(buildExLatexQuestion('part4', q)));
  return blocks.join('\n\n') + (blocks.length ? '\n' : '');
}

function escapeLatexAmpersand(raw) {
  return String(raw || '').trim().replace(/(\\)?&/g, (m, bs) => (bs ? m : '\\&'));
}

function normalizeSchoolYearHeading(raw) {
  const s = escapeLatexAmpersand(raw);
  if (!s) return '';
  if (/^n[ăa]m\s+h[ọo]c\b/i.test(s)) return s;
  return `NĂM HỌC ${s}`;
}

function buildPreambleWithExTestOpt(exTestOption = 'solcolor') {
  const opt = exTestOption === 'dethi' ? 'dethi' : 'solcolor';
  return MAU_DE_THI_PREAMBLE.replace('\\usepackage[solcolor]{ex_test}', `\\usepackage[${opt}]{ex_test}`);
}

export function buildTemplatedExamTex(exam, headerOpts) {
  const headerTemplate = headerOpts.headerTemplate === 'school' ? 'school' : 'class';
  const exTestOption = headerOpts.exTestOption === 'dethi' ? 'dethi' : 'solcolor';
  const baselineskip = normalizeBaselineSkip(headerOpts.baselineskip);
  const grade = String(headerOpts.grade || '').trim();
  const examHeading = escapeLatexAmpersand(headerOpts.examHeading);
  const examDate = escapeLatexAmpersand(headerOpts.examDate);
  const departmentName = escapeLatexAmpersand(headerOpts.departmentName);
  const schoolName = escapeLatexAmpersand(headerOpts.schoolName);
  const schoolYearLine = normalizeSchoolYearHeading(headerOpts.schoolYear);
  const durationMinutes = String(headerOpts.durationMinutes || '').trim();
  const examCode = escapeLatexAmpersand(headerOpts.examCode);

  const p1 = Array.isArray(exam?.part1) ? exam.part1 : [];
  const p2 = Array.isArray(exam?.part2) ? exam.part2 : [];
  const p3 = Array.isArray(exam?.part3) ? exam.part3 : [];
  const p4 = Array.isArray(exam?.part4) ? exam.part4 : [];

  const sections = [];
  let isFirstSection = true;

  if (p1.length > 0) {
    const qs = p1.map((q) => buildExLatexQuestion('part1', q)).join('\n\n');
    sections.push(
      `\\subsection{Câu trắc nghiệm nhiều phương án lựa chọn}\n${isFirstSection ? '' : '\\setcounter{ex}{0}\n'}\n${qs}`
    );
    isFirstSection = false;
  }

  if (p2.length > 0) {
    const qs = p2.map((q) => buildExLatexQuestion('part2', q, { choiceTfStyle: '\\choiceTF[1]' })).join('\n\n');
    sections.push(
      `\\subsection{Câu trắc nghiệm đúng sai}\n${isFirstSection ? '' : '\\setcounter{ex}{0}\n'}\n${qs}`
    );
    isFirstSection = false;
  }

  if (p3.length > 0) {
    const qs = p3.map((q) => buildExLatexQuestion('part3', q)).join('\n\n');
    sections.push(
      `\\subsection{Câu trắc nghiệm trả lời ngắn}\n${isFirstSection ? '' : '\\setcounter{ex}{0}\n'}\n${qs}`
    );
    isFirstSection = false;
  }

  if (p4.length > 0) {
    const qs = p4.map((q) => buildExLatexQuestion('part4', q)).join('\n\n');
    sections.push(
      `\\subsection{Tự luận}\n${isFirstSection ? '' : '\\setcounter{ex}{0}\n'}\n${qs}`
    );
    isFirstSection = false;
  }

  const ansTail = [];
  if (p1.length > 0) ansTail.push('\\inputans[1]{6}{ans/ansTN1}');
  if (p2.length > 0) ansTail.push('\\inputans[2]{2}{ans/ansTN2}');
  if (p3.length > 0) ansTail.push('\\inputans[3]{3}{ans/ansTN3}');

  const headerBlock =
    headerTemplate === 'school'
      ? `\t\\begin{minipage}[b]{6.5cm}
\t\t\\centerline{\\textbf{${departmentName}}}
\t\t\\centerline{\\textbf{${schoolName}}}
\t\t\\centerline{(\\textit{Đề thi có 0\\pageref{mylt} trang})}
\t\\end{minipage}\\hspace{0.5cm}
\t%Phải
\t\\begin{minipage}[b]{12cm}
\t\t\\centerline{\\textbf{${examHeading}}}
\t\t\\centerline{\\textbf{${schoolYearLine}}}
\t\t\\centerline{\\textbf{MÔN: TOÁN - LỚP ${grade}}}
\t\t\\centerline{\\textit{Thời gian làm bài: ${durationMinutes}\\ phút}}
\t\\end{minipage}`
      : `\t\\begin{minipage}[b]{4.5cm}
\t\t\\centerline{\\textbf{LỚP HỌC TOÁN ${grade}}}
\t\t\\centerline{\\textbf{ĐỀ THI CHÍNH THỨC}}
\t\t\\centerline{(\\textit{Đề thi có 0\\pageref{mylt} trang})}
\t\\end{minipage}\\hspace{1cm}
\t%Phải
\t\\begin{minipage}[b]{12cm}
\t\t\\centerline{\\textbf{${examHeading}}}
\t\t\\centerline{\\textit{Ngày kiểm tra: ${examDate}}}
\t\t\\centerline{\\textit{Thời gian làm bài: ${durationMinutes}\\ phút}}
\t\\end{minipage}`;

  return `${buildPreambleWithExTestOpt(exTestOption)}

\\begin{document}
\t\\setlength{\\baselineskip}{${baselineskip}}

\t\\Opensolutionfile{ans}[ans/ansTN]
${headerBlock}
\t%Họ tên

\t\\begin{minipage}[b]{13cm}
\t\t\\flushright\\fbox{\\bf Mã đề: ${examCode}}
\t\\end{minipage}\\hfill
\t%chân trang
\t\\rfoot{Trang \\thepage/\\pageref{mylt} - Mã đề ${examCode}}

${sections.join('\n\n\n')}

\\label{mylt}
\\end{document}
${ansTail.length ? `\n\n${ansTail.join('\n')}\n` : '\n'}`;
}

export function buildMinimalPdfExamTex(exam, exTestOption = 'solcolor') {
  const rawBody = buildRawExamTex(exam).trim();
  return `${buildPreambleWithExTestOpt(exTestOption)}

\\begin{document}
\t\\setlength{\\baselineskip}{18pt}
\t\\Opensolutionfile{ans}[ans/ansTN]
\t\\rfoot{Trang \\thepage/\\pageref{mylt}}

${rawBody}

\\label{mylt}
\\end{document}
`;
}

function makeSafeTexFilename(exam, headerOpts, withHeader, ext = 'tex') {
  const base = withHeader && headerOpts?.examCode
    ? `De_${headerOpts.grade || ''}_${headerOpts.examCode}`
    : (exam?.title || exam?.code || 'de-thi')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 64) || 'de_thi';
  return `${base}.${ext}`;
}

function downloadBlobFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 150);
}

function downloadTexString(content, filename) {
  downloadBlobFile(new Blob([content], { type: 'application/x-tex;charset=utf-8' }), filename);
}

// =========================================================================
// EXPORT EXAM TO .TEX POPUP MODAL
// =========================================================================
export function openExportExamTexModal({ exam, uiHelpers }) {
  const { openModal, closeModal, showToast } = uiHelpers;
  if (!exam) return;

  const p1n = exam.part1?.length || 0;
  const p2n = exam.part2?.length || 0;
  const p3n = exam.part3?.length || 0;
  const p4n = exam.part4?.length || 0;
  const totalQ = p1n + p2n + p3n + p4n;

  if (totalQ === 0) {
    showToast('Đề thi chưa có câu hỏi nào để xuất.', 'error');
    return;
  }

  let mode = 'raw'; // 'raw' | 'header'
  let headerTemplate = 'class'; // 'class' | 'school'
  let exTestOption = 'dethi'; // 'dethi' | 'solcolor' | 'both'
  let selectedGrade = '';

  openModal({
    title: 'Xuất đề thi ra file LaTeX (.tex/.pdf)',
    wide: true,
    bodyHtml: `
      <div class="tex-exp-modal">
        <div class="tex-exp-exam-summary">
          <strong>${escapeHtml(exam.title || 'Đề thi')}</strong>
          <span>${totalQ} câu (P.I: ${p1n} · P.II: ${p2n} · P.III: ${p3n}${p4n ? ` · P.IV: ${p4n}` : ''})</span>
        </div>

        <div class="tex-exp-mode-grid" role="radiogroup" aria-label="Chọn kiểu xuất LaTeX">
          <button type="button" class="tex-exp-mode-card is-active" data-tex-mode="raw" aria-pressed="true">
            <div class="tex-exp-mode-ico" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
              </svg>
            </div>
            <div class="tex-exp-mode-info">
              <strong>1. Không có tiêu đề</strong>
            </div>
          </button>

          <button type="button" class="tex-exp-mode-card" data-tex-mode="header" aria-pressed="false">
            <div class="tex-exp-mode-ico" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="8" y1="13" x2="16" y2="13"/>
                <line x1="8" y1="17" x2="13" y2="17"/>
              </svg>
            </div>
            <div class="tex-exp-mode-info">
              <strong>2. Có tiêu đề</strong>
            </div>
          </button>
        </div>

        <div class="tex-exp-variant-bar">
          <span class="tex-exp-variant-lbl">Chế độ xuất (PDF/ex_test)</span>
          <div class="tex-exp-variant-pills" role="radiogroup" aria-label="Chọn chế độ đề thi, lời giải hoặc cả hai">
            <button type="button" class="tex-exp-variant-btn is-active" data-tex-variant="dethi" aria-pressed="true">Đề thi</button>
            <button type="button" class="tex-exp-variant-btn" data-tex-variant="solcolor" aria-pressed="false">Lời giải</button>
            <button type="button" class="tex-exp-variant-btn" data-tex-variant="both" aria-pressed="false">Cả hai</button>
          </div>
        </div>

        <div id="texExpHeaderForm" class="tex-exp-header-form hidden">
          <div class="tex-exp-tpl-tabs" role="radiogroup" aria-label="Chọn mẫu tiêu đề">
            <button type="button" class="tex-exp-tpl-btn is-active" data-tex-tpl="class" aria-pressed="true">
              Bài kiểm tra
            </button>
            <button type="button" class="tex-exp-tpl-btn" data-tex-tpl="school" aria-pressed="false">
              Đề thi trường/Sở
            </button>
          </div>

          <div class="tex-exp-form-row-2">
            <div class="form-group">
              <label for="texExpBaselineskip">Giãn dòng <span class="req-star">*</span></label>
              <div class="tex-exp-unit-input">
                <input
                  id="texExpBaselineskip"
                  type="number"
                  min="10"
                  max="40"
                  step="0.5"
                  class="input-control"
                  value="18"
                  autocomplete="off"
                />
                <span class="tex-exp-unit-badge">pt</span>
              </div>
            </div>

            <div class="form-group">
              <label id="texExpGradeLabel">Lớp học Toán (Khối) <span class="req-star">*</span></label>
              <div class="tex-exp-grade-picks" role="radiogroup" aria-label="Chọn khối lớp">
                <button type="button" class="tex-exp-grade-btn" data-tex-grade="10">Khối 10</button>
                <button type="button" class="tex-exp-grade-btn" data-tex-grade="11">Khối 11</button>
                <button type="button" class="tex-exp-grade-btn" data-tex-grade="12">Khối 12</button>
              </div>
            </div>
          </div>

          <div id="texExpSchoolRow" class="tex-exp-form-row-2-eq hidden">
            <div class="form-group">
              <label for="texExpDepartment">Sở GD&amp;ĐT <span class="req-star">*</span></label>
              <input
                id="texExpDepartment"
                type="text"
                class="input-control"
                value="SỞ GD&ĐT "
                autocomplete="off"
              />
            </div>

            <div class="form-group">
              <label for="texExpSchoolName">Tên trường <span class="req-star">*</span></label>
              <input
                id="texExpSchoolName"
                type="text"
                class="input-control"
                value=""
                autocomplete="off"
              />
            </div>
          </div>

          <div class="form-group">
            <label for="texExpHeading" id="texExpHeadingLabel">Tiêu đề kì kiểm tra <span class="req-star">*</span></label>
            <input
              id="texExpHeading"
              type="text"
              class="input-control"
              value=""
              autocomplete="off"
            />
          </div>

          <div class="tex-exp-form-row-3">
            <div class="form-group" id="texExpDateGroup">
              <label for="texExpDate">Ngày kiểm tra <span class="req-star">*</span></label>
              <input
                id="texExpDate"
                type="text"
                class="input-control"
                value=""
                autocomplete="off"
              />
            </div>

            <div class="form-group hidden" id="texExpSchoolYearGroup">
              <label for="texExpSchoolYear">Năm học <span class="req-star">*</span></label>
              <input
                id="texExpSchoolYear"
                type="text"
                class="input-control"
                value=""
                autocomplete="off"
              />
            </div>

            <div class="form-group">
              <label for="texExpDuration">Thời gian làm bài <span class="req-star">*</span></label>
              <div class="tex-exp-unit-input">
                <input
                  id="texExpDuration"
                  type="number"
                  min="1"
                  class="input-control"
                  value=""
                  autocomplete="off"
                />
                <span class="tex-exp-unit-badge">phút</span>
              </div>
            </div>

            <div class="form-group">
              <label for="texExpCode">Mã đề <span class="req-star">*</span></label>
              <input
                id="texExpCode"
                type="text"
                class="input-control"
                value=""
                autocomplete="off"
              />
            </div>
          </div>
        </div>

        <div id="texExpErr" class="auth-error hidden" style="margin-top:8px;"></div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="btnTexExpClose">Đóng</button>
      <button type="button" class="btn btn-secondary" id="btnTexExpCopy">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
        Copy mã LaTeX
      </button>
      <button type="button" class="btn btn-secondary" id="btnTexExpDownload">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        Tải file .tex
      </button>
      <button type="button" class="btn btn-primary" id="btnTexExpPdf">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <path d="M12 18v-6"/><polyline points="9 15 12 18 15 15"/>
        </svg>
        Xuất PDF
      </button>
    `,
    onMount: (m) => {
      const headerForm = m.querySelector('#texExpHeaderForm');
      const schoolRow = m.querySelector('#texExpSchoolRow');
      const dateGroup = m.querySelector('#texExpDateGroup');
      const schoolYearGroup = m.querySelector('#texExpSchoolYearGroup');
      const gradeLabel = m.querySelector('#texExpGradeLabel');
      const headingLabel = m.querySelector('#texExpHeadingLabel');
      const errEl = m.querySelector('#texExpErr');

      const showErr = (msg) => {
        if (!errEl) return;
        errEl.textContent = msg || '';
        errEl.classList.toggle('hidden', !msg);
      };

      const syncTemplateFields = () => {
        const isSchool = headerTemplate === 'school';
        schoolRow?.classList.toggle('hidden', !isSchool);
        dateGroup?.classList.toggle('hidden', isSchool);
        schoolYearGroup?.classList.toggle('hidden', !isSchool);
        if (gradeLabel) {
          gradeLabel.innerHTML = isSchool
            ? 'Khối lớp <span class="req-star">*</span>'
            : 'Lớp học Toán (Khối) <span class="req-star">*</span>';
        }
        if (headingLabel) {
          headingLabel.innerHTML = isSchool
            ? 'Tên kì thi <span class="req-star">*</span>'
            : 'Tiêu đề kì kiểm tra <span class="req-star">*</span>';
        }
      };

      m.querySelectorAll('[data-tex-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          mode = btn.dataset.texMode === 'header' ? 'header' : 'raw';
          m.querySelectorAll('[data-tex-mode]').forEach((b) => {
            const active = b.dataset.texMode === mode;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
          });
          headerForm?.classList.toggle('hidden', mode !== 'header');
          showErr('');
        });
      });

      m.querySelectorAll('[data-tex-tpl]').forEach((btn) => {
        btn.addEventListener('click', () => {
          headerTemplate = btn.dataset.texTpl === 'school' ? 'school' : 'class';
          m.querySelectorAll('[data-tex-tpl]').forEach((b) => {
            const active = b.dataset.texTpl === headerTemplate;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
          });
          syncTemplateFields();
          showErr('');
        });
      });

      m.querySelectorAll('[data-tex-variant]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const v = btn.dataset.texVariant;
          exTestOption = v === 'solcolor' || v === 'both' ? v : 'dethi';
          m.querySelectorAll('[data-tex-variant]').forEach((b) => {
            const active = b.dataset.texVariant === exTestOption;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
          });
          showErr('');
        });
      });

      m.querySelectorAll('[data-tex-grade]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedGrade = btn.dataset.texGrade || '';
          m.querySelectorAll('[data-tex-grade]').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.texGrade === selectedGrade);
          });
          showErr('');
        });
      });

      const buildOutputOrError = () => {
        showErr('');
        const variants = exTestOption === 'both' ? ['dethi', 'solcolor'] : [exTestOption];
        if (mode === 'raw') {
          const rawTex = buildRawExamTex(exam);
          const basePdf = makeSafeTexFilename(exam, null, false, 'pdf');
          const pdfJobs = variants.map((v) => ({
            variant: v,
            label: v === 'solcolor' ? 'Lời giải' : 'Đề thi',
            tex: buildMinimalPdfExamTex(exam, v),
            filename: basePdf.replace(/\.pdf$/i, v === 'solcolor' ? '_LoiGiai.pdf' : '_DeThi.pdf'),
          }));
          return {
            texFiles: [{ tex: rawTex, filename: makeSafeTexFilename(exam, null, false, 'tex') }],
            copyTex: rawTex,
            pdfJobs,
          };
        }
        const baselineskipRaw = m.querySelector('#texExpBaselineskip')?.value.trim() || '';
        const baselineskipNorm = normalizeBaselineSkip(baselineskipRaw);
        const baselineskipNum = parseFloat(baselineskipRaw.replace(',', '.'));
        const examHeading = m.querySelector('#texExpHeading')?.value.trim() || '';
        const examDate = m.querySelector('#texExpDate')?.value.trim() || '';
        const departmentName = m.querySelector('#texExpDepartment')?.value.trim() || '';
        const schoolName = m.querySelector('#texExpSchoolName')?.value.trim() || '';
        const schoolYear = m.querySelector('#texExpSchoolYear')?.value.trim() || '';
        const durationMinutes = m.querySelector('#texExpDuration')?.value.trim() || '';
        const examCode = m.querySelector('#texExpCode')?.value.trim() || '';

        if (!baselineskipNorm || !Number.isFinite(baselineskipNum) || baselineskipNum < 8 || baselineskipNum > 60) {
          showErr('Giãn dòng phải là số hợp lệ từ 8 đến 60 (pt).');
          m.querySelector('#texExpBaselineskip')?.focus();
          return null;
        }
        if (!selectedGrade) {
          showErr('Vui lòng chọn Khối lớp (10/11/12).');
          return null;
        }
        if (headerTemplate === 'school') {
          if (!departmentName || /^sở\s*gd\s*&?\s*đt$/i.test(departmentName)) {
            showErr('Vui lòng nhập đầy đủ tên Sở GD&ĐT.');
            m.querySelector('#texExpDepartment')?.focus();
            return null;
          }
          if (!schoolName) {
            showErr('Vui lòng nhập tên trường.');
            m.querySelector('#texExpSchoolName')?.focus();
            return null;
          }
        }
        if (!examHeading) {
          showErr(headerTemplate === 'school' ? 'Vui lòng nhập tên kì thi.' : 'Vui lòng nhập tiêu đề kì kiểm tra.');
          m.querySelector('#texExpHeading')?.focus();
          return null;
        }
        if (headerTemplate === 'school') {
          if (!schoolYear) {
            showErr('Vui lòng nhập năm học.');
            m.querySelector('#texExpSchoolYear')?.focus();
            return null;
          }
        } else if (!examDate) {
          showErr('Vui lòng nhập ngày kiểm tra.');
          m.querySelector('#texExpDate')?.focus();
          return null;
        }
        if (!durationMinutes || Number(durationMinutes) <= 0) {
          showErr('Vui lòng nhập thời gian làm bài hợp lệ.');
          m.querySelector('#texExpDuration')?.focus();
          return null;
        }
        if (!examCode) {
          showErr('Vui lòng nhập mã đề.');
          m.querySelector('#texExpCode')?.focus();
          return null;
        }

        const baseOpts = {
          headerTemplate,
          baselineskip: baselineskipNorm,
          grade: selectedGrade,
          departmentName,
          schoolName,
          schoolYear,
          examHeading,
          examDate,
          durationMinutes,
          examCode,
        };
        const baseTexName = makeSafeTexFilename(exam, baseOpts, true, 'tex');
        const basePdfName = makeSafeTexFilename(exam, baseOpts, true, 'pdf');
        const texFiles = variants.map((v) => {
          const texStr = buildTemplatedExamTex(exam, { ...baseOpts, exTestOption: v });
          const suf = variants.length > 1 ? (v === 'solcolor' ? '_LoiGiai' : '_DeThi') : '';
          return {
            variant: v,
            tex: texStr,
            filename: suf ? baseTexName.replace(/\.tex$/i, `${suf}.tex`) : baseTexName,
          };
        });
        const pdfJobs = variants.map((v, idx) => ({
          variant: v,
          label: v === 'solcolor' ? 'Lời giải' : 'Đề thi',
          tex: texFiles[idx].tex,
          filename: basePdfName.replace(/\.pdf$/i, v === 'solcolor' ? '_LoiGiai.pdf' : '_DeThi.pdf'),
        }));
        return {
          texFiles,
          copyTex: texFiles[texFiles.length - 1].tex,
          pdfJobs,
        };
      };

      m.querySelector('#btnTexExpClose')?.addEventListener('click', closeModal);

      m.querySelector('#btnTexExpCopy')?.addEventListener('click', async () => {
        const out = buildOutputOrError();
        if (!out) return;
        try {
          await navigator.clipboard.writeText(out.copyTex);
          showToast(
            mode === 'header' ? 'Đã copy mã đề thi LaTeX (có tiêu đề)!' : 'Đã copy mã câu hỏi LaTeX thô!',
            'success'
          );
          closeModal();
        } catch {
          showToast('Trình duyệt không cho phép copy tự động — thầy có thể bấm "Tải file .tex".', 'error');
        }
      });

      m.querySelector('#btnTexExpDownload')?.addEventListener('click', () => {
        const out = buildOutputOrError();
        if (!out) return;
        out.texFiles.forEach((f, idx) => {
          setTimeout(() => downloadTexString(f.tex, f.filename), idx * 180);
        });
        showToast(
          out.texFiles.length > 1
            ? `Đã xuất ${out.texFiles.length} file .tex (Đề thi & Lời giải)!`
            : `Đã xuất file ${out.texFiles[0].filename}!`,
          'success'
        );
        closeModal();
      });

      m.querySelector('#btnTexExpPdf')?.addEventListener('click', async () => {
        const out = buildOutputOrError();
        if (!out) return;
        const pdfBtn = m.querySelector('#btnTexExpPdf');
        const origHtml = pdfBtn?.innerHTML || 'Xuất PDF';
        if (pdfBtn) pdfBtn.disabled = true;
        try {
          const total = out.pdfJobs.length;
          for (let i = 0; i < total; i++) {
            const job = out.pdfJobs[i];
            if (pdfBtn) {
              pdfBtn.innerHTML =
                total > 1
                  ? `<span class="btn-spinner" aria-hidden="true"></span> Đang xuất (${i + 1}/${total}: ${job.label})...`
                  : '<span class="btn-spinner" aria-hidden="true"></span> Đang biên dịch PDF...';
            }
            const blob = await api.compileExamPdf({
              tex: job.tex,
              filename: job.filename,
            });
            downloadBlobFile(blob, job.filename);
            if (i + 1 < total) await new Promise((r) => setTimeout(r, 250));
          }
          showToast(
            total > 1 ? 'Đã xuất cả 2 file PDF (Đề thi & Lời giải)!' : `Đã xuất file ${out.pdfJobs[0].filename}!`,
            'success'
          );
          closeModal();
        } catch (err) {
          showErr(err?.message || 'Không biên dịch được file PDF.');
        } finally {
          if (pdfBtn) {
            pdfBtn.disabled = false;
            pdfBtn.innerHTML = origHtml;
          }
        }
      });
    },
  });
}
