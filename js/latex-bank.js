import { MATH_CURRICULUM } from './curriculum-data.js?v=20261128a';
import { escapeHtml, escapeAttr, truncateMathSafe, sanitizeMathHtml } from './exam-engine.js?v=20261217b';
import {
  renderPdfBase64ToPngDataUrl,
  renderPdfBase64AllPagesToPngs,
  replaceTokensInExamOrDeck,
} from './pdf-reader.js?v=20261201b';
import { createSaveProgressBar } from './ux-effects.js?v=20261201a';
import { upgradeDisplayMathStyle } from './exam-tex-export.js?v=20261224l';

export const QTYPE_LIST = [
  { id: 'mcq', num: '1', label: 'Nhiều PA', fullLabel: '1. Nhiều phương án', badgeCls: 'is-mcq' },
  { id: 'tf', num: '2', label: 'Đúng sai', fullLabel: '2. Đúng sai', badgeCls: 'is-tf' },
  { id: 'short', num: '3', label: 'TLN', fullLabel: '3. Trả lời ngắn', badgeCls: 'is-short' },
  { id: 'essay', num: '4', label: 'Tự luận', fullLabel: '4. Tự luận', badgeCls: 'is-essay' },
];
const QTYPE_MAP = Object.fromEntries(QTYPE_LIST.map((x) => [x.id, x]));
const QTYPE_ORDER = { mcq: 1, tf: 2, short: 3, essay: 4 };

export const LEVEL_LIST = [
  { id: 'nb', short: 'NB', label: 'Nhận biết', cls: 'lv-nb' },
  { id: 'th', short: 'TH', label: 'Thông hiểu', cls: 'lv-th' },
  { id: 'vd', short: 'VD', label: 'VD', cls: 'lv-vd' },
  { id: 'vdc', short: 'VDC', label: 'VDC', cls: 'lv-vdc' },
  { id: 'vdcc', short: 'VDCC', label: 'VDCC', cls: 'lv-vdcc' },
];
const LEVEL_MAP = Object.fromEntries(LEVEL_LIST.map((x) => [x.id, x]));
const LEVEL_ORDER = { nb: 0, th: 1, vd: 2, vdc: 3, vdcc: 4 };

export const CONTEXT_LIST = [
  { id: 'pure', label: 'Thuần tuý', cls: 'ctx-pure' },
  { id: 'real', label: 'Thực tế', cls: 'ctx-real' },
];
const CONTEXT_MAP = Object.fromEntries(CONTEXT_LIST.map((x) => [x.id, x]));

const LATEX_TEMPLATES = {
  mcq: `\\begin{ex}
  Cho hàm số $y = f(x)$ có đạo hàm $f'(x) = x^2 - 4$. Hàm số đã cho nghịch biến trên khoảng nào dưới đây?
  \\choice
  {\\True $(-2; 2)$}
  {$(-\\infty; -2)$}
  {$(2; +\\infty)$}
  {$(-2; +\\infty)$}
  \\loigiai{
    Ta có $f'(x) < 0 \\Leftrightarrow x^2 - 4 < 0 \\Leftrightarrow -2 < x < 2$.
  }
\\end{ex}`,
  tf: `\\begin{ex}
  Cho hàm số $f(x) = x^3 - 3x + 1$. Xét tính đúng sai của các khẳng định sau:
  \\choiceTF
  {\\True Đạo hàm của hàm số là $f'(x) = 3x^2 - 3$.}
  {Hàm số đạt cực đại tại $x = 1$.}
  {\\True Giá trị cực tiểu của hàm số bằng $-1$.}
  {\\True Đồ thị hàm số cắt trục tung tại điểm có tung độ bằng $1$.}
  \\loigiai{
    Ta có $f'(x) = 3x^2 - 3 = 0 \\Leftrightarrow x = \\pm 1$.
    \\begin{itemchoice}
      \\itemch Đúng vì $f'(x) = 3x^2 - 3$.
      \\itemch Sai vì hàm số đạt cực đại tại $x = -1$.
      \\itemch Đúng vì $f(1) = -1$.
      \\itemch Đúng vì $f(0) = 1$.
    \\end{itemchoice}
  }
\\end{ex}`,
  short: `\\begin{ex}
  Biết giá trị lớn nhất của hàm số $y = -x^2 + 4x + 5$ trên đoạn $[0; 3]$ bằng $M$. Tìm $M$.
  \\shortans{9}
  \\loigiai{
    Ta có $y' = -2x + 4 = 0 \\Leftrightarrow x = 2 \\in [0; 3]$. Khi đó $y(0) = 5$, $y(2) = 9$, $y(3) = 8$. Vậy $M = 9$.
  }
\\end{ex}`,
  essay: `\\begin{ex}
  Giải phương trình $\\log_2(x - 1) + \\log_2(x + 1) = 3$.
  \\dapso{$x = 3$}
  \\loigiai{
    Điều kiện: $x > 1$.\\\\
    Phương trình tương đương $\\log_2(x^2 - 1) = 3 \\Leftrightarrow x^2 - 1 = 8 \\Leftrightarrow x = 3$ (thỏa mãn).
  }
\\end{ex}`,
};

async function resolvePendingTikzOnItems(items, batchPdf, pendingPdfs, onStatus) {
  const hasBatch = Boolean(
    batchPdf && batchPdf.pdfBase64 && Array.isArray(batchPdf.tokens) && batchPdf.tokens.length > 0
  );
  const entries = pendingPdfs && typeof pendingPdfs === 'object' ? Object.entries(pendingPdfs) : [];
  if (!items || (!hasBatch && entries.length === 0)) return false;

  const totalCount = (hasBatch ? batchPdf.tokens.length : 0) + entries.length;
  onStatus?.(`Đang dựng ảnh độ nét cao cho ${totalCount} hình vẽ TikZ...`);
  const imgHtmlByToken = {};

  if (hasBatch) {
    try {
      const pngs = await renderPdfBase64AllPagesToPngs(batchPdf.pdfBase64, 2.5);
      batchPdf.tokens.forEach((tok, idx) => {
        imgHtmlByToken[tok] = pngs[idx]
          ? `<div class="q-figure" data-tikz-compiled="1"><img src="${pngs[idx]}" class="tikz-figure" alt="Hình vẽ TikZ" /></div>`
          : '<div class="tikz-placeholder">[Không thể dựng trang ảnh hình TikZ]</div>';
      });
    } catch {
      batchPdf.tokens.forEach((tok) => {
        imgHtmlByToken[tok] = '<div class="tikz-placeholder">[Không thể dựng ảnh hình TikZ]</div>';
      });
    }
  }

  for (const [tok, b64Pdf] of entries) {
    if (imgHtmlByToken[tok]) continue;
    try {
      const pngUrl = await renderPdfBase64ToPngDataUrl(b64Pdf, 2.5);
      imgHtmlByToken[tok] = `<div class="q-figure" data-tikz-compiled="1"><img src="${pngUrl}" class="tikz-figure" alt="Hình vẽ TikZ" /></div>`;
    } catch {
      imgHtmlByToken[tok] = '<div class="tikz-placeholder">[Không thể dựng ảnh hình TikZ]</div>';
    }
  }

  replaceTokensInExamOrDeck(items, imgHtmlByToken);
  return true;
}

// Fast client-side LaTeX -> HTML previewer for zero-latency live typing in the Split-Pane Studio
function readBalancedJs(str, pos, openCh = '{', closeCh = '}') {
  let p = pos;
  while (p < str.length && /\s/.test(str[p])) p++;
  if (p >= str.length || str[p] !== openCh) return [null, p];
  let depth = 0;
  const start = p + 1;
  let i = p;
  while (i < str.length) {
    const ch = str[i];
    if (ch === '\\' && i + 1 < str.length) {
      i += 2;
      continue;
    }
    if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) return [str.slice(start, i), i + 1];
    }
    i++;
  }
  return [str.slice(start), str.length];
}

function cleanClientLatexFragment(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  // Protect TikZ blocks with placeholder badge in instant typing preview
  s = s.replace(
    /\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/g,
    '<div class="qb-tikz-live-note">Hình vẽ TikZ — nhấn <strong>"Biên dịch hình TikZ"</strong> hoặc <strong>"Lưu"</strong> để dựng ảnh SVG sắc nét</div>'
  );
  // Replace \heva{...} and \hoac{...} (1 level balanced)
  const replaceCmd1 = (input, cmd, fn) => {
    const tok = '\\' + cmd;
    let out = '';
    let i = 0;
    while (i < input.length) {
      const idx = input.indexOf(tok, i);
      if (idx === -1) {
        out += input.slice(i);
        break;
      }
      const after = idx + tok.length;
      if (after < input.length && /[A-Za-z]/.test(input[after])) {
        out += input.slice(i, after);
        i = after;
        continue;
      }
      const [inner, endPos] = readBalancedJs(input, after, '{', '}');
      if (inner === null) {
        out += input.slice(i, after);
        i = after;
        continue;
      }
      out += input.slice(i, idx) + fn(inner);
      i = endPos;
    }
    return out;
  };

  // Unwrap \immini{a}{b}
  const replaceImmini = (input) => {
    const tok = '\\immini';
    let out = '';
    let i = 0;
    while (i < input.length) {
      const idx = input.indexOf(tok, i);
      if (idx === -1) {
        out += input.slice(i);
        break;
      }
      let p = idx + tok.length;
      if (p < input.length && /[A-Za-z]/.test(input[p])) {
        out += input.slice(i, p);
        i = p;
        continue;
      }
      while (p < input.length && /\s/.test(input[p])) p++;
      while (p < input.length && input[p] === '[') {
        const [, np] = readBalancedJs(input, p, '[', ']');
        p = np;
        while (p < input.length && /\s/.test(input[p])) p++;
      }
      const [a1, p1] = readBalancedJs(input, p, '{', '}');
      const [a2, p2] = a1 !== null ? readBalancedJs(input, p1, '{', '}') : [null, p1];
      if (a1 === null || a2 === null) {
        out += input.slice(i, idx + tok.length);
        i = idx + tok.length;
        continue;
      }
      out += input.slice(i, idx) + a1 + '\n' + a2;
      i = p2;
    }
    return out;
  };

  s = replaceImmini(s);
  s = replaceCmd1(s, 'heva', (inn) => `\\left\\{\\begin{aligned}${inn}\\end{aligned}\\right.`);
  s = replaceCmd1(s, 'hoac', (inn) => `\\left[\\begin{aligned}${inn}\\end{aligned}\\right.`);
  s = s.replace(/\\vec\{([^}]+)\}/g, '\\overrightarrow{$1}');
  s = s.replace(/\\vec\s+([A-Za-z0-9])\b/g, '\\overrightarrow{$1}');

  // Normalize display math environments (align, align*, eqnarray, flalign, alignat, gather, multline, equation)
  s = s.replace(/\\begin\{(align|eqnarray|flalign)\*?\}([\s\S]*?)\\end\{\1\*?\}/g, (_, _env, body) => `$$\\begin{aligned}${body}\\end{aligned}$$`);
  s = s.replace(/\\begin\{(alignat)\*?\}([\s\S]*?)\\end\{\1\*?\}/g, (_, _env, body) => `$$\\begin{alignedat}${body}\\end{alignedat}$$`);
  s = s.replace(/\\begin\{(gather|multline)\*?\}([\s\S]*?)\\end\{\1\*?\}/g, (_, _env, body) => `$$\\begin{gathered}${body}\\end{gathered}$$`);
  s = s.replace(/\\begin\{(equation)\*?\}([\s\S]*?)\\end\{\1\*?\}/g, (_, _env, body) => `$$${body}$$`);

  // Escape raw HTML outside our placeholder div & protect math spans before newline -> <br/>
  const placeholders = [];
  s = s.replace(/<div class="qb-tikz-live-note">[\s\S]*?<\/div>/g, (m) => {
    placeholders.push(m);
    return `@@QBPH_${placeholders.length - 1}@@`;
  });
  const mathPh = [];
  const addMathPh = (m) => {
    mathPh.push(escapeHtml(m));
    return `@@QBMATH_${mathPh.length - 1}@@`;
  };
  s = s.replace(/\$\$[\s\S]*?\$\$/g, addMathPh);
  s = s.replace(/\\\[[\s\S]*?\\\]/g, addMathPh);
  s = s.replace(/\\\([\s\S]*?\\\)/g, addMathPh);
  s = s.replace(/(?<!\\)\$(?!\$)(?:\\.|[^$\\])+\$/g, addMathPh);
  s = escapeHtml(s);

  s = replaceCmd1(s, 'textbf', (inn) => `<strong>${inn}</strong>`);
  s = replaceCmd1(s, 'textit', (inn) => `<em>${inn}</em>`);
  s = replaceCmd1(s, 'underline', (inn) => `<u>${inn}</u>`);

  // itemchoice
  s = s.replace(/\\begin\{itemchoice\}([\s\S]*?)\\end\{itemchoice\}/g, (_, body) => {
    const parts = body.split(/\\itemch\b/).map((x) => x.trim()).filter(Boolean);
    const lbls = ['a', 'b', 'c', 'd'];
    return `<div class="tex-list is-enum">${parts
      .map((p, idx) => `<div class="tex-list-item"><span class="tex-list-lbl">${lbls[idx] || idx + 1})</span><div class="tex-list-body">${p}</div></div>`)
      .join('')}</div>`;
  });

  // enumerate / itemize / listEX (supports nested lists and optional [...] args)
  const listRe = /\\begin\{(itemize|enumerate|listEX)\}(?:\[([^\]]*)\])?(?:\[([^\]]*)\])?((?:(?!\\begin\{(?:itemize|enumerate|listEX)\})[\s\S])*?)\\end\{\1\}/g;
  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    s = s.replace(listRe, (_, env, opt1, opt2, body) => {
      changed = true;
      const isEnum = env === 'enumerate' || env === 'listEX';
      let labelSpec = '';
      if (env === 'listEX') {
        for (const cand of [opt1, opt2]) {
          const c = String(cand || '').trim();
          if (c && !/^\d+$/.test(c)) {
            labelSpec = c;
            break;
          }
        }
      } else {
        labelSpec = String(opt1 || opt2 || '').trim();
      }
      const parts = body.split(/\\item\b/).map((x) => x.trim()).filter(Boolean);
      if (!parts.length) return '';
      let idx = 0;
      const htmlItems = parts.map((seg) => {
        idx += 1;
        const mCustom = /^\[([^\]]+)\]\s*([\s\S]*)$/.exec(seg);
        if (mCustom) {
          return `<div class="tex-list-item"><span class="tex-list-lbl">${mCustom[1].trim()}</span><div class="tex-list-body">${mCustom[2].trim()}</div></div>`;
        }
        if (isEnum) {
          let lbl = `${idx}.`;
          const cleanSpec = labelSpec.replace(/\\(?:textbf|bfseries|itshape|emph)\b/g, '').replace(/[{}]/g, '').trim();
          if (/\ba\b|^\(?a[\)\.]/.test(cleanSpec)) lbl = cleanSpec.replace('a', String.fromCharCode(96 + idx));
          else if (/\bA\b|^\(?A[\)\.]/.test(cleanSpec)) lbl = cleanSpec.replace('A', String.fromCharCode(64 + idx));
          else if (/\\alph\*/.test(labelSpec)) lbl = cleanSpec.replace(/\\alph\*/g, String.fromCharCode(96 + idx));
          else if (/\\Alph\*/.test(labelSpec)) lbl = cleanSpec.replace(/\\Alph\*/g, String.fromCharCode(64 + idx));
          else if (/\\arabic\*/.test(labelSpec)) lbl = cleanSpec.replace(/\\arabic\*/g, String(idx));
          return `<div class="tex-list-item"><span class="tex-list-lbl">${lbl}</span><div class="tex-list-body">${seg}</div></div>`;
        }
        return `<div class="tex-list-item"><span class="tex-list-lbl is-bullet">•</span><div class="tex-list-body">${seg}</div></div>`;
      });
      return `<div class="tex-list ${isEnum ? 'is-enum' : 'is-itemize'}">${htmlItems.join('')}</div>`;
    });
    if (!changed) break;
  }

  // Convert \\ outside aligned/array environments into <br>
  s = s.replace(/\\\\(?:\s*\[[^\]]*\])?/g, (m, offset, full) => {
    const before = full.slice(0, offset);
    const opens = (before.match(/\\begin\{(aligned|align\*?|alignat\*?|eqnarray\*?|gather\*?|gathered|array|matrix|pmatrix|bmatrix|vmatrix|cases|tabular|split|multline\*?)\}/g) || []).length;
    const closes = (before.match(/\\end\{(aligned|align\*?|alignat\*?|eqnarray\*?|gather\*?|gathered|array|matrix|pmatrix|bmatrix|vmatrix|cases|tabular|split|multline\*?)\}/g) || []).length;
    return opens > closes ? m : '<br/>';
  });
  s = s.replace(/\n{2,}/g, '<br/>');

  mathPh.forEach((ph, idx) => {
    s = s.replace(`@@QBMATH_${idx}@@`, () => ph);
  });
  placeholders.forEach((ph, idx) => {
    s = s.replace(`@@QBPH_${idx}@@`, () => ph);
  });
  return s.trim();
}

function parseClientLatexLive(rawTex) {
  let s = String(rawTex || '').trim();
  if (!s) {
    return { qtype: 'mcq', answerSummary: '', hasTikz: false, preview: { stem: '', options: [], statements: [], answer: '', explanation: '' } };
  }
  const hasTikz = /\\begin\{tikzpicture\}/.test(s);
  // Strip % comments
  const noComments = s
    .split('\n')
    .map((ln) => {
      let out = '';
      for (let i = 0; i < ln.length; i++) {
        if (ln[i] === '\\' && i + 1 < ln.length) {
          out += ln[i] + ln[i + 1];
          i++;
          continue;
        }
        if (ln[i] === '%') break;
        out += ln[i];
      }
      return out;
    })
    .join('\n')
    .trim();

  let body = noComments;
  const mEnv = /^\\begin\{(ex|bt)\}([\s\S]*?)\\end\{\1\}$/.exec(body);
  if (mEnv) body = mEnv[2].trim();
  if (body.startsWith('[')) {
    const [, rp] = readBalancedJs(body, 0, '[', ']');
    body = body.slice(rp).trim();
  }

  let explanation = '';
  const mLg = /\\loigiai\b/.exec(body);
  if (mLg) {
    const [lgInner, lgEnd] = readBalancedJs(body, mLg.index + mLg[0].length, '{', '}');
    if (lgInner !== null) {
      explanation = cleanClientLatexFragment(lgInner);
      body = (body.slice(0, mLg.index) + body.slice(lgEnd)).trim();
    }
  }

  let dapso = '';
  const mDs = /\\dapso\b/.exec(body);
  if (mDs) {
    const [dsInner, dsEnd] = readBalancedJs(body, mDs.index + mDs[0].length, '{', '}');
    if (dsInner !== null) {
      dapso = cleanClientLatexFragment(dsInner);
      body = (body.slice(0, mDs.index) + body.slice(dsEnd)).trim();
    }
  }

  const mTf = /\\choiceTF(?:t|fix)?\b/i.exec(body);
  const mSa = /\\shortans\b/i.exec(body);
  const mMc = /\\choice(?:fix|t)?\b/.exec(body);

  if (mTf) {
    const stem = cleanClientLatexFragment(body.slice(0, mTf.index));
    let p = mTf.index + mTf[0].length;
    while (p < body.length && (/\s/.test(body[p]) || body[p] === '[')) {
      if (body[p] === '[') [, p] = readBalancedJs(body, p, '[', ']');
      else p++;
    }
    const statements = [];
    const letters = [];
    const keys = ['a', 'b', 'c', 'd'];
    for (let i = 0; i < 4; i++) {
      const [arg, np] = readBalancedJs(body, p, '{', '}');
      p = np;
      const rawA = arg || '';
      const isTrue = /\\True\b/.test(rawA);
      letters.push(isTrue ? 'Đ' : 'S');
      statements.push({
        key: keys[i],
        text: cleanClientLatexFragment(rawA.replace(/\\True\b\s*/g, '')),
        answer: isTrue,
      });
    }
    return {
      qtype: 'tf',
      hasTikz,
      answerSummary: letters.join(' · '),
      preview: { stem, figureHtml: '', options: [], statements, answer: '', explanation },
    };
  }

  if (mSa) {
    const stem = cleanClientLatexFragment(body.slice(0, mSa.index));
    let p = mSa.index + mSa[0].length;
    while (p < body.length && (/\s/.test(body[p]) || body[p] === '[')) {
      if (body[p] === '[') [, p] = readBalancedJs(body, p, '[', ']');
      else p++;
    }
    const [ansRaw] = readBalancedJs(body, p, '{', '}');
    const ansClean = String(ansRaw || '').replace(/\$/g, '').replace(/\{,\}/g, ',').replace(/[{}]/g, '').trim();
    return {
      qtype: 'short',
      hasTikz,
      answerSummary: ansClean ? `ĐS: ${ansClean}` : 'TLN',
      preview: { stem, figureHtml: '', options: [], statements: [], answer: ansClean, explanation },
    };
  }

  if (mMc) {
    const stem = cleanClientLatexFragment(body.slice(0, mMc.index));
    let p = mMc.index + mMc[0].length;
    while (p < body.length && (/\s/.test(body[p]) || body[p] === '[')) {
      if (body[p] === '[') [, p] = readBalancedJs(body, p, '[', ']');
      else p++;
    }
    const options = [];
    const keys = ['A', 'B', 'C', 'D'];
    let correct = '';
    for (let i = 0; i < 4; i++) {
      const [arg, np] = readBalancedJs(body, p, '{', '}');
      p = np;
      const rawA = arg || '';
      if (/\\True\b/.test(rawA)) correct = keys[i];
      options.push({
        key: keys[i],
        text: cleanClientLatexFragment(rawA.replace(/\\True\b\s*/g, '')),
      });
    }
    return {
      qtype: 'mcq',
      hasTikz,
      answerSummary: correct ? `Đáp án ${correct}` : 'Chưa đánh \\True',
      preview: { stem, figureHtml: '', options, statements: [], answer: correct || 'A', explanation },
    };
  }

  return {
    qtype: 'essay',
    hasTikz,
    answerSummary: dapso ? `ĐS: ${dapso}` : 'Tự luận',
    preview: { stem: cleanClientLatexFragment(body), figureHtml: '', options: [], statements: [], answer: dapso, explanation },
  };
}

const ROMAN_NUMS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
function toRoman(n) {
  return ROMAN_NUMS[n - 1] || String(n);
}
function extractChapterRoman(title, idx) {
  const m = String(title || '').match(/\bchương\s+([IVXLC]+|\d+)/i);
  if (m) {
    const raw = m[1].toUpperCase();
    return /^\d+$/.test(raw) ? toRoman(Number(raw)) : raw;
  }
  return toRoman(idx + 1);
}
function normalizeTreeChapters(chapters) {
  return (chapters || []).map((ch, ci) => {
    const roman = extractChapterRoman(ch.title, ci);
    const lessons = (ch.lessons || []).map((l, li) => ({
      id: l.id,
      code: `${roman}.${li + 1}`,
      title: l.title || '',
    }));
    return {
      id: ch.id,
      roman,
      title: ch.title || `Chương ${roman}`,
      lessons,
    };
  });
}

export function createLatexBankController({ rootEl, api, uiHelpers, onExamPushed }) {
  const { showToast, openModal, closeModal, renderMath } = uiHelpers;

  const state = {
    loaded: false,
    loading: false,
    questions: [],
    customNodes: { chapters: [], lessons: [], treeOverrides: {} },

    // Tree selection
    grade: '12',
    sidebarTab: 'content', // 'content' | 'source'
    chapterId: 'all', // 'all' or chapterId
    lessonId: 'all',  // 'all' or lessonId (content node id)
    sourceFilter: 'all', // 'all' | '__none__' | exact trimmed source string
    sourceSearch: '',
    context: 'all',   // 'all' | 'pure' | 'real'
    expandedChapters: new Set(['12-c1']),
    mobileTreeOpen: false,

    // Multi-facet filters
    qtype: 'all',      // 'all' | 'mcq' | 'tf' | 'short' | 'essay'
    levels: new Set(), // empty = all levels; multi-select toggle set of 'nb'|'th'|'vd'|'vdc'|'vdcc'
    starredOnly: false,
    search: '',
    layoutCols: (() => {
      try {
        return localStorage.getItem('qb_layout_cols') === '2' ? 2 : 1;
      } catch {
        return 1;
      }
    })(),
    viewMode: 'pretty', // 'pretty' | 'latex'
    expandAllSolutions: false,
    openSolutions: new Set(),
    openLatexCards: new Set(),
    visibleLimit: 30,

    // Selection list (Giỏ đề — persisted in localStorage)
    basketIds: (() => {
      try {
        const raw = JSON.parse(localStorage.getItem('qb_basket_ids') || '[]');
        return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : [];
      } catch {
        return [];
      }
    })(),
  };

  function persistBasketIds() {
    try {
      localStorage.setItem('qb_basket_ids', JSON.stringify(state.basketIds));
    } catch {}
  }

  function setBasketIds(nextIds) {
    state.basketIds = Array.isArray(nextIds) ? nextIds : [];
    persistBasketIds();
  }

  function toggleQuestionInBasket(id) {
    if (!id) return false;
    const idx = state.basketIds.indexOf(id);
    if (idx >= 0) {
      state.basketIds.splice(idx, 1);
      persistBasketIds();
      return false;
    }
    state.basketIds.push(id);
    persistBasketIds();
    return true;
  }

  function getDefaultCurriculumChapters(gradeStr) {
    const g = String(gradeStr || '12');
    const baseGrade = MATH_CURRICULUM[g] || { grade: g, label: `Toán ${g}`, chapters: [] };
    const customChs = (state.customNodes.chapters || []).filter((c) => String(c.grade) === g);
    const customLs = (state.customNodes.lessons || []).filter((l) => String(l.grade) === g);

    const chapters = baseGrade.chapters.map((ch) => ({
      id: ch.id,
      title: ch.title,
      lessons: [
        ...ch.lessons.map((l) => ({ id: l.id, code: l.code, title: l.title })),
        ...customLs.filter((l) => l.chapterId === ch.id).map((l) => ({ id: l.id, code: l.code, title: l.title })),
      ],
    }));

    customChs.forEach((cch) => {
      chapters.push({
        id: cch.id,
        title: cch.title,
        lessons: customLs.filter((l) => l.chapterId === cch.id).map((l) => ({ id: l.id, code: l.code, title: l.title })),
      });
    });

    return normalizeTreeChapters(chapters);
  }

  function getMergedCurriculum(gradeStr) {
    const g = String(gradeStr || '12');
    const baseGrade = MATH_CURRICULUM[g] || { grade: g, label: `Toán ${g}`, chapters: [] };
    const override = state.customNodes?.treeOverrides?.[g];
    const chapters = Array.isArray(override)
      ? normalizeTreeChapters(override)
      : getDefaultCurriculumChapters(g);

    return { grade: g, label: baseGrade.label || `Toán ${g}`, chapters };
  }

  function lookupNodeMeta(grade, chapterId, lessonId) {
    const cur = getMergedCurriculum(grade);
    const ch = cur.chapters.find((c) => c.id === chapterId) || null;
    const ls = ch ? ch.lessons.find((l) => l.id === lessonId) || null : null;
    return { gradeLabel: cur.label, chapter: ch, lesson: ls };
  }

  async function loadBank(force = false) {
    if (state.loading) return;
    if (state.loaded && !force) {
      render();
      return;
    }
    state.loading = true;
    render();
    try {
      const res = await api.getLatexBank();
      state.questions = Array.isArray(res.questions) ? res.questions : [];
      const validIds = new Set(state.questions.map((q) => q.id));
      setBasketIds(state.basketIds.filter((id) => validIds.has(id)));
      state.customNodes = {
        chapters: [],
        lessons: [],
        treeOverrides: {},
        ...(res.customNodes || {}),
      };
      state.loaded = true;
    } catch (err) {
      showToast(err.message || 'Không thể tải Ngân hàng câu hỏi.', 'error');
    } finally {
      state.loading = false;
      render();
    }
  }

  function getFilteredQuestions() {
    const qNorm = state.search.trim().toLowerCase();
    return state.questions.filter((q) => {
      if (state.grade !== 'all' && String(q.grade) !== String(state.grade)) return false;
      if (state.sidebarTab === 'source') {
        const src = String(q.source || '').trim();
        if (state.sourceFilter === '__none__') {
          if (src) return false;
        } else if (state.sourceFilter !== 'all' && src !== state.sourceFilter) {
          return false;
        }
      } else {
        if (state.chapterId !== 'all' && q.chapterId !== state.chapterId) return false;
        if (state.lessonId !== 'all' && q.lessonId !== state.lessonId) return false;
      }
      if (state.context !== 'all' && q.context !== state.context) return false;
      if (state.qtype !== 'all' && q.qtype !== state.qtype) return false;
      if (state.levels.size > 0 && !state.levels.has(q.level)) return false;
      if (state.starredOnly && !q.starred) return false;
      if (qNorm) {
        const hay = `${q.latex || ''} ${q.exTag || ''} ${q.source || ''} ${(q.tags || []).join(' ')} ${q.answerSummary || ''}`.toLowerCase();
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });
  }

  function buildSourceIndex(gradeStr) {
    const g = String(gradeStr || '12');
    const map = new Map();
    let noSourceCount = 0;
    let totalInGrade = 0;

    state.questions.forEach((q) => {
      if (String(q.grade || '12') !== g) return;
      totalInGrade++;
      const src = String(q.source || '').trim();
      if (!src) {
        noSourceCount++;
      } else {
        map.set(src, (map.get(src) || 0) + 1);
      }
    });

    const list = Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));

    return { list, noSourceCount, totalInGrade };
  }

  function buildCountsIndex() {
    const byGrade = { '12': 0, '11': 0, '10': 0 };
    const byChapter = {};
    const byLesson = {};
    const byLessonCtx = {};

    state.questions.forEach((q) => {
      const g = String(q.grade || '12');
      if (byGrade[g] !== undefined) byGrade[g]++;
      if (q.chapterId) byChapter[q.chapterId] = (byChapter[q.chapterId] || 0) + 1;
      if (q.lessonId) {
        byLesson[q.lessonId] = (byLesson[q.lessonId] || 0) + 1;
        const ck = `${q.lessonId}::${q.context || 'pure'}`;
        byLessonCtx[ck] = (byLessonCtx[ck] || 0) + 1;
      }
    });
    return { byGrade, byChapter, byLesson, byLessonCtx };
  }

  function renderPreviewCardBody(q) {
    const p = q.preview && typeof q.preview === 'object' ? q.preview : parseClientLatexLive(q.latex).preview;
    let bodyInner = '';

    if (q.qtype === 'mcq' && Array.isArray(p.options) && p.options.length > 0) {
      bodyInner = `
        <div class="qb-mcq-grid">
          ${p.options
            .map((opt) => {
              const isAns = opt.key === p.answer;
              return `
                <div class="qb-mcq-opt ${isAns ? 'is-correct' : ''}">
                  <span class="qb-opt-key">${escapeHtml(opt.key)}</span>
                  <div class="qb-opt-txt">${sanitizeMathHtml(opt.text || '')}</div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    } else if (q.qtype === 'tf' && Array.isArray(p.statements) && p.statements.length > 0) {
      bodyInner = `
        <div class="qb-tf-list">
          ${p.statements
            .map(
              (st) => `
                <div class="qb-tf-row">
                  <span class="qb-tf-key">${escapeHtml(st.key)})</span>
                  <div class="qb-tf-txt">${sanitizeMathHtml(st.text || '')}</div>
                  <span class="qb-tf-ans ${st.answer ? 'is-true' : 'is-false'}">${st.answer ? 'Đúng' : 'Sai'}</span>
                </div>
              `
            )
            .join('')}
        </div>
      `;
    } else if (q.qtype === 'short') {
      bodyInner = `
        <div class="qb-short-ans">
          <span>Đáp số:</span>
          <strong>${escapeHtml(p.answer || '—')}</strong>
        </div>
      `;
    } else if (q.qtype === 'essay' && p.answer) {
      bodyInner = `
        <div class="qb-short-ans is-essay">
          <span>Đáp số:</span>
          <div>${sanitizeMathHtml(p.answer)}</div>
        </div>
      `;
    }

    const showSol = state.expandAllSolutions || state.openSolutions.has(q.id);
    const solHtml =
      p.explanation && showSol
        ? `<div class="qb-sol-box"><div class="qb-sol-box-head"><span>LỜI GIẢI</span><button type="button" class="qb-sol-close-link" data-qb-toggle-sol="${escapeAttr(q.id)}">Thu gọn</button></div>${sanitizeMathHtml(p.explanation)}</div>`
        : '';

    return `
      <div class="qb-q-stem q-stem">${sanitizeMathHtml(p.stem || '')}</div>
      ${p.figureHtml ? `<div class="qb-q-fig">${p.figureHtml}</div>` : ''}
      ${bodyInner}
      ${solHtml}
    `;
  }

  function renderQuestionCard(q, idx) {
    const qt = QTYPE_MAP[q.qtype] || QTYPE_LIST[0];
    const lv = LEVEL_MAP[q.level] || LEVEL_LIST[0];
    const { gradeLabel, chapter, lesson } = lookupNodeMeta(q.grade, q.chapterId, q.lessonId);
    const inBasket = state.basketIds.includes(q.id);
    const basketOrder = inBasket ? state.basketIds.indexOf(q.id) + 1 : 0;
    const showRaw = state.viewMode === 'latex' || state.openLatexCards.has(q.id);
    const isStarred = Boolean(q.starred);
    const isGrid2 = state.layoutCols === 2;
    const p = q.preview && typeof q.preview === 'object' ? q.preview : parseClientLatexLive(q.latex).preview;
    const hasSol = Boolean(p.explanation);
    const showSol = state.expandAllSolutions || state.openSolutions.has(q.id);

    const locText = lesson ? `${lesson.code}. ${lesson.title}` : chapter ? chapter.title.split(':')[0] : gradeLabel;

    const cartBtnHtml = `
      <button type="button" class="qb-cart-pick-btn ${inBasket ? 'is-in' : ''}" data-qb-cart-toggle="${escapeAttr(q.id)}" title="${inBasket ? 'Bỏ khỏi giỏ đề' : 'Thêm câu này vào giỏ đề'}" aria-pressed="${inBasket}">
        ${
          inBasket
            ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span>Giỏ #${basketOrder}</span>`
            : `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span>Giỏ</span>`
        }
      </button>
    `;

    const starBtnHtml = `
      <button type="button" class="qb-icon-btn qb-star-btn ${isStarred ? 'is-starred' : ''}" data-qb-star="${escapeAttr(q.id)}" title="${isStarred ? 'Bỏ đánh dấu' : 'Đánh dấu câu hỏi'}" aria-label="Đánh dấu câu hỏi" aria-pressed="${isStarred}">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="${isStarred ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
      </button>
    `;

    const zoomBtnHtml = `
      <button type="button" class="qb-icon-btn" data-qb-zoom="${escapeAttr(q.id)}" title="Phóng to xem chi tiết (← / →)" aria-label="Phóng to câu hỏi">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
      </button>
    `;

    const secondaryActionsHtml = `
      <button type="button" class="qb-icon-btn ${showRaw ? 'is-active' : ''}" data-qb-toggle-tex="${escapeAttr(q.id)}" title="Xem / ẩn mã LaTeX gốc" aria-label="Mã LaTeX">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
      </button>
      <button type="button" class="qb-icon-btn" data-qb-copy-tex="${escapeAttr(q.id)}" title="Copy mã LaTeX câu này" aria-label="Copy mã LaTeX">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
      </button>
      <button type="button" class="qb-icon-btn" data-qb-edit="${escapeAttr(q.id)}" title="Chỉnh sửa LaTeX & phân loại" aria-label="Chỉnh sửa">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
      </button>
      <button type="button" class="qb-icon-btn is-danger" data-qb-delete="${escapeAttr(q.id)}" title="Xóa câu hỏi" aria-label="Xóa">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
      </button>
    `;

    const solToggleBtnHtml =
      hasSol && !showRaw
        ? `<button type="button" class="qb-sol-inline-btn ${showSol ? 'is-open' : ''}" data-qb-toggle-sol="${escapeAttr(q.id)}" aria-expanded="${showSol}">
            <span>${showSol ? 'Ẩn lời giải' : 'Lời giải'}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </button>`
        : '';

    return `
      <article class="qb-card ${lv.cls} ${inBasket ? 'is-selected' : ''} ${isStarred ? 'is-starred' : ''} ${isGrid2 ? 'is-compact' : ''}" data-qbid="${escapeAttr(q.id)}">
        <div class="qb-card-head">
          <div class="qb-card-meta-line">
            <span class="qb-q-idx">Câu ${idx + 1}</span>
            <span class="qb-meta-sep" aria-hidden="true">·</span>
            <button type="button" class="qb-inline-lv ${lv.cls}" data-qb-cycle-level="${escapeAttr(q.id)}" title="Bấm để đổi nhanh mức độ (${escapeAttr(lv.label)})">
              <i class="qb-lv-dot" aria-hidden="true"></i>
              <span>${escapeHtml(isGrid2 ? lv.short : lv.label)}</span>
            </button>
            <span class="qb-meta-sep" aria-hidden="true">·</span>
            <span class="qb-inline-meta">${escapeHtml(qt.label)}</span>
            ${q.hasTikz ? `<span class="qb-meta-sep" aria-hidden="true">·</span><span class="qb-inline-tikz">TikZ</span>` : ''}
          </div>

          <div class="qb-card-actions">
            ${starBtnHtml}
            ${zoomBtnHtml}
            ${isGrid2 ? '' : secondaryActionsHtml}
            ${cartBtnHtml}
          </div>
        </div>

        <div class="qb-card-sub">
          <div class="qb-card-sub-left">
            <span class="qb-sub-loc">${escapeHtml(locText)}</span>
            ${q.source ? `<span class="qb-meta-sep" aria-hidden="true">·</span><button type="button" class="qb-sub-src" data-qb-jump-src="${escapeAttr(q.source)}" title="Lọc theo nguồn đề này">${escapeHtml(q.source)}</button>` : ''}
          </div>
          ${isGrid2 ? '' : solToggleBtnHtml}
        </div>

        <div class="qb-card-body">
          ${
            showRaw
              ? `<pre class="qb-raw-pre allow-select"><code>${escapeHtml(q.latex || '')}</code></pre>`
              : renderPreviewCardBody(q)
          }
        </div>

        ${
          isGrid2
            ? `<div class="qb-card-foot">
                <div class="qb-card-foot-left">${solToggleBtnHtml}</div>
                <div class="qb-card-actions qb-card-foot-acts">${secondaryActionsHtml}</div>
              </div>`
            : ''
        }
      </article>
    `;
  }

  function renderSourceTreeInnerHtml(srcIdx) {
    const qSrc = state.sourceSearch.trim().toLowerCase();
    const visibleSources = qSrc
      ? srcIdx.list.filter((s) => s.name.toLowerCase().includes(qSrc))
      : srcIdx.list;

    return `
      <button
        type="button"
        class="qb-tree-all ${state.sourceFilter === 'all' ? 'active' : ''}"
        data-qb-pick-src="all"
      >
        <span>Tất cả nguồn đề</span>
        <strong>${srcIdx.totalInGrade}</strong>
      </button>

      ${
        visibleSources.length === 0 && srcIdx.noSourceCount === 0
          ? `<div class="qb-src-empty">Chưa có nguồn đề nào ở Toán ${escapeHtml(state.grade)}. Điền ô <strong>Nguồn đề</strong> khi soạn hoặc nạp câu hỏi để gom nhóm tại đây.</div>`
          : visibleSources.length === 0 && qSrc
            ? `<div class="qb-src-empty">Không tìm thấy nguồn khớp "${escapeHtml(state.sourceSearch)}".</div>`
            : `<div class="qb-src-list">
                ${visibleSources
                  .map(
                    (s) => `
                      <button
                        type="button"
                        class="qb-src-item ${state.sourceFilter === s.name ? 'active' : ''}"
                        data-qb-pick-src="${escapeAttr(s.name)}"
                        title="${escapeAttr(s.name)}"
                      >
                        <svg class="qb-src-item-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                        <span class="qb-src-item-name">${escapeHtml(s.name)}</span>
                        <span class="qb-cnt">${s.count}</span>
                      </button>
                    `
                  )
                  .join('')}
                ${
                  !qSrc && srcIdx.noSourceCount > 0
                    ? `<button
                        type="button"
                        class="qb-src-item is-muted ${state.sourceFilter === '__none__' ? 'active' : ''}"
                        data-qb-pick-src="__none__"
                      >
                        <svg class="qb-src-item-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="9" y1="12" x2="15" y2="12"/></svg>
                        <span class="qb-src-item-name">Chưa ghi nguồn</span>
                        <span class="qb-cnt">${srcIdx.noSourceCount}</span>
                      </button>`
                    : ''
                }
              </div>`
      }
    `;
  }

  function renderSidebarHtml(counts) {
    const cur = getMergedCurriculum(state.grade);
    const srcIdx = buildSourceIndex(state.grade);

    return `
      <aside class="qb-sidebar ${state.mobileTreeOpen ? 'is-mob-open' : ''}" id="qbSidebar">
        <div class="qb-sb-head">
          <div class="qb-grade-tabs" role="tablist" aria-label="Chọn Khối">
            ${['12', '11', '10']
              .map(
                (g) => `
                  <button type="button" class="qb-grade-tab ${state.grade === g ? 'active' : ''}" data-qb-grade="${g}">
                    <span>Khối ${g}</span>
                    ${counts.byGrade[g] ? `<em>${counts.byGrade[g]}</em>` : ''}
                  </button>
                `
              )
              .join('')}
          </div>
          <button type="button" class="qb-icon-btn qb-sb-edit-ico" id="btnQbEditTreeTop" title="Chỉnh sửa cây thư mục" aria-label="Chỉnh sửa cây thư mục">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          </button>
          <button type="button" class="qb-mob-close-sb" id="btnQbCloseMobTree" aria-label="Đóng danh mục">✕</button>
        </div>

        <div class="qb-sb-mode-tabs" role="tablist" aria-label="Kiểu duyệt thư mục">
          <button type="button" class="qb-sb-mode-tab ${state.sidebarTab === 'content' ? 'active' : ''}" data-qb-sb-mode="content" role="tab" aria-selected="${state.sidebarTab === 'content'}">
            <span>Theo Nội dung</span>
          </button>
          <button type="button" class="qb-sb-mode-tab ${state.sidebarTab === 'source' ? 'active' : ''}" data-qb-sb-mode="source" role="tab" aria-selected="${state.sidebarTab === 'source'}">
            <span>Theo Nguồn đề</span>
            <span class="qb-sb-mode-cnt">${srcIdx.list.length}</span>
          </button>
        </div>

        ${
          state.sidebarTab === 'source'
            ? `<div class="qb-sb-src-search-wrap">
                <svg class="qb-sb-src-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input type="search" id="inpQbSourceSearch" class="qb-sb-src-inp" placeholder="Tìm tên nguồn đề..." value="${escapeAttr(state.sourceSearch)}" />
              </div>`
            : ''
        }

        <div class="qb-tree-scroll" id="qbSidebarScroll">
          ${
            state.sidebarTab === 'source'
              ? renderSourceTreeInnerHtml(srcIdx)
              : `<button
                  type="button"
                  class="qb-tree-all ${state.chapterId === 'all' ? 'active' : ''}"
                  data-qb-select-all-grade="1"
                >
                  <span>Tất cả ${escapeHtml(cur.label)}</span>
                  <strong>${counts.byGrade[state.grade] || 0}</strong>
                </button>

                <div class="qb-tree-chapters">
                  ${cur.chapters
                    .map((ch) => {
                      const isChActive = state.chapterId === ch.id && state.lessonId === 'all';
                      const isExpanded = state.expandedChapters.has(ch.id) || state.chapterId === ch.id;
                      const chCount = counts.byChapter[ch.id] || 0;
                      return `
                        <div class="qb-ch-group ${isExpanded ? 'is-open' : ''}">
                          <div class="qb-ch-row ${isChActive ? 'active' : ''}">
                            <button type="button" class="qb-ch-exp" data-qb-toggle-ch="${escapeAttr(ch.id)}" aria-label="Mở chương">
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                            </button>
                            <button type="button" class="qb-ch-btn" data-qb-pick-ch="${escapeAttr(ch.id)}">
                              <span class="qb-ch-title">${escapeHtml(ch.title)}</span>
                              ${chCount > 0 ? `<span class="qb-cnt">${chCount}</span>` : ''}
                            </button>
                          </div>

                          ${
                            isExpanded
                              ? `<div class="qb-ls-list">
                                  ${ch.lessons
                                    .map((ls) => {
                                      const lsSelected = state.lessonId === ls.id;
                                      const lsCount = counts.byLesson[ls.id] || 0;
                                      const pureCnt = counts.byLessonCtx[`${ls.id}::pure`] || 0;
                                      const realCnt = counts.byLessonCtx[`${ls.id}::real`] || 0;
                                      return `
                                        <div class="qb-ls-item ${lsSelected ? 'is-selected' : ''}">
                                          <button
                                            type="button"
                                            class="qb-ls-btn ${lsSelected && state.context === 'all' ? 'active' : ''}"
                                            data-qb-pick-ls="${escapeAttr(ls.id)}"
                                            data-qb-parent-ch="${escapeAttr(ch.id)}"
                                          >
                                            <span class="qb-ls-name"><b>${escapeHtml(ls.code)}.</b> ${escapeHtml(ls.title)}</span>
                                            ${lsCount > 0 ? `<span class="qb-cnt">${lsCount}</span>` : ''}
                                          </button>

                                          ${
                                            lsSelected
                                              ? `<div class="qb-ctx-branches">
                                                  <button
                                                    type="button"
                                                    class="qb-branch-btn ${state.context === 'pure' ? 'active' : ''}"
                                                    data-qb-pick-branch="pure"
                                                    data-qb-branch-ls="${escapeAttr(ls.id)}"
                                                    data-qb-branch-ch="${escapeAttr(ch.id)}"
                                                  >
                                                    <span>Thuần tuý</span>
                                                    <em>${pureCnt}</em>
                                                  </button>
                                                  <button
                                                    type="button"
                                                    class="qb-branch-btn ${state.context === 'real' ? 'active' : ''}"
                                                    data-qb-pick-branch="real"
                                                    data-qb-branch-ls="${escapeAttr(ls.id)}"
                                                    data-qb-branch-ch="${escapeAttr(ch.id)}"
                                                  >
                                                    <span>Thực tế</span>
                                                    <em>${realCnt}</em>
                                                  </button>
                                                </div>`
                                              : ''
                                          }
                                        </div>
                                      `;
                                    })
                                    .join('')}
                                </div>`
                              : ''
                          }
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>
      </aside>
    `;
  }

  function buildScopeBreadcrumb() {
    const cur = getMergedCurriculum(state.grade);
    const parts = [cur.label];
    if (state.chapterId !== 'all') {
      const ch = cur.chapters.find((c) => c.id === state.chapterId);
      if (ch) parts.push(ch.title);
    }
    if (state.lessonId !== 'all') {
      for (const ch of cur.chapters) {
        const ls = ch.lessons.find((l) => l.id === state.lessonId);
        if (ls) {
          parts.push(`${ls.code}: ${ls.title}`);
          break;
        }
      }
    }
    if (state.context !== 'all') {
      parts.push(CONTEXT_MAP[state.context]?.label || '');
    }
    return parts.filter(Boolean).join(' › ');
  }

  function renderStreamInnerHtml(filtered, visible, hasMore) {
    if (filtered.length === 0) {
      return `
        <div class="card qb-empty">
          <div class="qb-empty-ico" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
          </div>
          <h3>${state.questions.length === 0 ? 'Chưa có câu hỏi trong Ngân hàng' : 'Không có câu hỏi khớp bộ lọc'}</h3>
          <div class="qb-empty-btns">
            <button type="button" class="btn btn-primary btn-sm" id="btnQbEmptyNew">+ Soạn câu LaTeX</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btnQbEmptyBulk">Nạp hàng loạt .tex</button>
          </div>
        </div>
      `;
    }
    return `
      <div class="qb-stream ${state.layoutCols === 2 ? 'is-grid-2' : ''}">
        ${visible.map((q, idx) => renderQuestionCard(q, idx)).join('')}
      </div>
      ${
        hasMore
          ? `<div class="qb-load-more-wrap">
              <button type="button" class="btn btn-secondary" id="btnQbLoadMore">
                Xem thêm (${filtered.length - visible.length} câu)
              </button>
            </div>`
          : ''
      }
    `;
  }

  function renderBasketDockHtml() {
    const count = state.basketIds.length;
    if (count === 0) return '';
    const byId = new Map(state.questions.map((q) => [q.id, q]));
    const picked = state.basketIds.map((id) => byId.get(id)).filter(Boolean);
    const cMcq = picked.filter((q) => q.qtype === 'mcq').length;
    const cTf = picked.filter((q) => q.qtype === 'tf').length;
    const cShort = picked.filter((q) => q.qtype === 'short').length;
    const cEssay = picked.filter((q) => q.qtype === 'essay').length;

    const breakdown = [
      cMcq ? `${cMcq} Nhiều PA` : '',
      cTf ? `${cTf} Đúng sai` : '',
      cShort ? `${cShort} TLN` : '',
      cEssay ? `${cEssay} Tự luận` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    return `
      <div class="qb-basket-dock" role="region" aria-label="Giỏ đề đang chọn">
        <div class="qb-basket-info">
          <span class="qb-basket-pill">Giỏ đề · ${picked.length} câu</span>
          <span class="qb-basket-meta">${escapeHtml(breakdown)}</span>
        </div>
        <div class="qb-basket-acts">
          <button type="button" class="btn btn-secondary btn-sm" id="btnQbOpenBasketDock">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            <span>Sắp xếp giỏ</span>
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="btnQbCopyBasketTex">Copy LaTeX</button>
          <button type="button" class="btn btn-primary btn-sm" id="btnQbCopyClearBasket">Copy &amp; làm sạch</button>
          <button type="button" class="qb-basket-clear" id="btnQbClearBasket" title="Làm sạch giỏ đề">✕</button>
        </div>
      </div>
    `;
  }

  function render() {
    if (!rootEl) return;
    if (state.loading && !state.loaded) {
      rootEl.innerHTML = `<div class="qb-loading">Đang tải Ngân hàng câu hỏi...</div>`;
      return;
    }

    const counts = buildCountsIndex();
    const filtered = getFilteredQuestions();
    const visible = filtered.slice(0, state.visibleLimit);
    const hasMore = filtered.length > visible.length;

    // Facet counts within active tree scope (ignoring qtype/level/starred filter so chips show rich counts)
    const scopeQs = state.questions.filter((q) => {
      if (state.grade !== 'all' && String(q.grade) !== String(state.grade)) return false;
      if (state.sidebarTab === 'source') {
        const src = String(q.source || '').trim();
        if (state.sourceFilter === '__none__') {
          if (src) return false;
        } else if (state.sourceFilter !== 'all' && src !== state.sourceFilter) {
          return false;
        }
      } else {
        if (state.chapterId !== 'all' && q.chapterId !== state.chapterId) return false;
        if (state.lessonId !== 'all' && q.lessonId !== state.lessonId) return false;
      }
      return true;
    });

    const qtypeCounts = { mcq: 0, tf: 0, short: 0, essay: 0 };
    const levelCounts = { nb: 0, th: 0, vd: 0, vdc: 0, vdcc: 0 };
    const ctxCounts = { pure: 0, real: 0 };
    let starredCount = 0;
    scopeQs.forEach((q) => {
      if (qtypeCounts[q.qtype] !== undefined) qtypeCounts[q.qtype]++;
      if (levelCounts[q.level] !== undefined) levelCounts[q.level]++;
      if (ctxCounts[q.context] !== undefined) ctxCounts[q.context]++;
      if (q.starred) starredCount++;
    });

    const basketCount = state.basketIds.length;
    const srcCount = buildSourceIndex(state.grade).list.length;
    const curGrade = getMergedCurriculum(state.grade);
    let heroScopeLabel = `Tất cả ${curGrade.label}`;
    if (state.sidebarTab === 'source') {
      if (state.sourceFilter === '__none__') heroScopeLabel = 'Chưa ghi nguồn';
      else if (state.sourceFilter !== 'all') heroScopeLabel = state.sourceFilter;
      else heroScopeLabel = `Tất cả nguồn đề · ${curGrade.label}`;
    } else if (state.lessonId !== 'all') {
      const ch = curGrade.chapters.find((c) => c.id === state.chapterId);
      const ls = ch?.lessons.find((l) => l.id === state.lessonId);
      if (ls) heroScopeLabel = `${ls.code}. ${ls.title}`;
    } else if (state.chapterId !== 'all') {
      const ch = curGrade.chapters.find((c) => c.id === state.chapterId);
      if (ch) heroScopeLabel = ch.title;
    }

    rootEl.innerHTML = `
      <div class="qb-shell">
        ${state.mobileTreeOpen ? `<div class="qb-mob-backdrop" id="qbMobBackdrop"></div>` : ''}
        ${renderSidebarHtml(counts)}

        <div class="qb-main">
          <!-- Ivory & Ink Editorial Hero Header (Mẫu 5) -->
          <div class="qb-hero-ivory">
            <div class="qb-hero-ivory-inner">
              <div class="qb-hero-top">
                <div class="qb-hero-left">
                  <button type="button" class="qb-ivory-btn qb-mob-tree-btn" id="btnQbOpenMobTree">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/></svg>
                    <span>Mục lục</span>
                  </button>
                  <div class="qb-hero-kicker">
                    <span>Thư viện câu hỏi Toán học</span>
                    <span class="qb-kicker-dot" aria-hidden="true">·</span>
                    <span class="qb-kicker-grade">Khối ${escapeHtml(state.grade)}</span>
                  </div>
                  <div class="qb-hero-title-row">
                    <h1 class="qb-hero-title">Ngân hàng câu hỏi</h1>
                    <span class="qb-hero-count" id="qbTotalCountPill">${filtered.length} câu</span>
                  </div>
                </div>

                <div class="qb-hero-actions">
                  <button type="button" class="qb-ivory-btn qb-ivory-cart ${basketCount > 0 ? 'has-items' : ''}" id="btnQbOpenBasketTop" title="Mở giỏ đề để sắp xếp và copy">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                    <span>Giỏ đề</span>
                    ${basketCount > 0 ? `<em class="qb-ivory-badge">${basketCount}</em>` : ''}
                  </button>
                  <button type="button" class="qb-ivory-btn" id="btnQbBulkImport">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    <span>Nạp .tex</span>
                  </button>
                  <button type="button" class="qb-ivory-btn is-ink-primary" id="btnQbNewQuestion">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    <span>Soạn câu</span>
                  </button>
                </div>
              </div>

              <div class="qb-hero-bottom">
                <div class="qb-search-box qb-ivory-search">
                  <svg class="qb-search-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                  <input
                    type="search"
                    id="inpQbSearch"
                    class="qb-search-inp"
                    placeholder="Tìm câu hỏi, nguồn đề, mã LaTeX..."
                    value="${escapeAttr(state.search)}"
                  />
                </div>

                <div class="qb-hero-stats">
                  <span class="qb-hero-scope" title="${escapeAttr(heroScopeLabel)}">${escapeHtml(heroScopeLabel)}</span>
                  <span class="qb-hero-pipe" aria-hidden="true">|</span>
                  <span class="qb-hero-stat-num">${srcCount} nguồn</span>
                  <span class="qb-hero-pipe" aria-hidden="true">|</span>
                  <span class="qb-hero-stat-star">★ ${starredCount}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Calm 2-Band Filter Ribbon -->
          <div class="card qb-filter-card">
            <div class="qb-ribbon-top">
              <div class="qb-utabs" role="tablist" aria-label="Dạng thức câu hỏi">
                <button type="button" class="qb-utab ${state.qtype === 'all' ? 'active' : ''}" data-qb-qtype="all" role="tab" aria-selected="${state.qtype === 'all'}">
                  <span>Tất cả</span>
                  ${scopeQs.length > 0 ? `<span class="qb-utab-cnt">${scopeQs.length}</span>` : ''}
                </button>
                ${QTYPE_LIST.map(
                  (t) => {
                    const c = qtypeCounts[t.id] || 0;
                    return `
                      <button type="button" class="qb-utab ${state.qtype === t.id ? 'active' : ''}" data-qb-qtype="${t.id}" role="tab" aria-selected="${state.qtype === t.id}">
                        <span>${escapeHtml(t.label)}</span>
                        ${c > 0 ? `<span class="qb-utab-cnt">${c}</span>` : ''}
                      </button>
                    `;
                  }
                ).join('')}
              </div>

              <div class="qb-seg-track" role="group" aria-label="Thuần tuý hoặc Thực tế">
                <button type="button" class="qb-seg-btn ${state.context === 'all' ? 'active' : ''}" data-qb-ctx="all">
                  <span>Tất cả</span>
                </button>
                <button type="button" class="qb-seg-btn is-pure ${state.context === 'pure' ? 'active' : ''}" data-qb-ctx="pure">
                  <span>Thuần tuý</span>
                  ${ctxCounts.pure > 0 ? `<span class="qb-seg-cnt">${ctxCounts.pure}</span>` : ''}
                </button>
                <button type="button" class="qb-seg-btn is-real ${state.context === 'real' ? 'active' : ''}" data-qb-ctx="real">
                  <span>Thực tế</span>
                  ${ctxCounts.real > 0 ? `<span class="qb-seg-cnt">${ctxCounts.real}</span>` : ''}
                </button>
              </div>
            </div>

            <div class="qb-ribbon-mid">
              <div class="qb-lv-strip" role="group" aria-label="Mức độ nhận thức">
                <button type="button" class="qb-lv-all ${state.levels.size === 0 ? 'active' : ''}" data-qb-level="all" aria-pressed="${state.levels.size === 0}">
                  Mọi mức
                </button>
                <span class="qb-lv-sep" aria-hidden="true"></span>
                ${LEVEL_LIST.map((lv) => {
                  const isOn = state.levels.has(lv.id);
                  const c = levelCounts[lv.id] || 0;
                  return `
                    <button type="button" class="qb-lv-chip ${lv.cls} ${isOn ? 'active' : ''}" data-qb-level="${lv.id}" aria-pressed="${isOn}">
                      <i class="qb-lv-dot" aria-hidden="true"></i>
                      <span class="qb-lv-txt">${escapeHtml(lv.label)}</span>
                      ${c > 0 ? `<span class="qb-lv-cnt">${c}</span>` : ''}
                    </button>
                  `;
                }).join('')}
              </div>

              <div class="qb-view-toggles">
                <button type="button" class="qb-star-filter-chip ${state.starredOnly ? 'active' : ''}" id="btnQbStarredFilter" aria-pressed="${state.starredOnly}" title="Chỉ hiện các câu đã đánh dấu">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="${state.starredOnly ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                  <span>Đánh dấu</span>
                  ${starredCount > 0 ? `<span class="qb-lv-cnt">${starredCount}</span>` : ''}
                </button>
                <span class="qb-lv-sep" aria-hidden="true"></span>
                <div class="qb-col-switch" role="group" aria-label="Bố cục cột">
                  <button type="button" class="qb-col-btn ${state.layoutCols === 1 ? 'active' : ''}" data-qb-cols="1" title="Xem 1 cột rộng" aria-label="1 cột" aria-pressed="${state.layoutCols === 1}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/></svg>
                  </button>
                  <button type="button" class="qb-col-btn ${state.layoutCols === 2 ? 'active' : ''}" data-qb-cols="2" title="Xem lưới 2 cột" aria-label="2 cột" aria-pressed="${state.layoutCols === 2}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="7.5" height="7" rx="1.5"/><rect x="13.5" y="4" width="7.5" height="7" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7" rx="1.5"/></svg>
                  </button>
                </div>
                <button type="button" class="qb-vtog ${state.expandAllSolutions ? 'active' : ''}" id="btnQbToggleAllSol" title="Mở hoặc ẩn toàn bộ lời giải">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                  <span>Lời giải</span>
                </button>
                <button type="button" class="qb-vtog ${state.viewMode === 'latex' ? 'active' : ''}" id="btnQbToggleViewMode" title="Chuyển giữa Xem đẹp và Mã LaTeX">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                  <span>LaTeX</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Question Stream -->
          <div id="qbStreamZone">
            ${renderStreamInnerHtml(filtered, visible, hasMore)}
          </div>
        </div>
      </div>
    `;

    bindEvents(visible);
    if (state.viewMode === 'pretty') {
      renderMath?.(rootEl);
    }
  }

  // =========================================================================
  // TAXONOMY SELECTOR HELPER (Grade -> Chapter -> Lesson -> Context -> Level)
  // =========================================================================
  function getDefaultTargetPlacement() {
    const g = state.grade !== 'all' ? state.grade : '12';
    const cur = getMergedCurriculum(g);
    const ch =
      (state.chapterId !== 'all' && cur.chapters.find((c) => c.id === state.chapterId)) ||
      cur.chapters[0] ||
      null;
    const ls =
      (state.lessonId !== 'all' && ch?.lessons.find((l) => l.id === state.lessonId)) ||
      ch?.lessons[0] ||
      null;
    const ctx = state.context !== 'all' ? state.context : 'pure';
    const lv = state.levels.size === 1 ? Array.from(state.levels)[0] : 'nb';
    return {
      grade: g,
      chapterId: ch?.id || '',
      lessonId: ls?.id || '',
      context: ctx,
      level: lv,
    };
  }

  function buildChapterOptionsHtml(grade, selectedChId, includeEmpty = false) {
    if (!grade) {
      return `<option value="" selected>-- Chọn khối trước --</option>`;
    }
    const cur = getMergedCurriculum(grade);
    const head = includeEmpty
      ? `<option value="" ${!selectedChId ? 'selected' : ''}>-- Chọn chương --</option>`
      : '';
    return (
      head +
      cur.chapters
        .map((c) => `<option value="${escapeAttr(c.id)}" ${c.id === selectedChId ? 'selected' : ''}>${escapeHtml(c.title)}</option>`)
        .join('')
    );
  }

  function buildLessonOptionsHtml(grade, chapterId, selectedLsId, includeEmpty = false) {
    if (!grade || !chapterId) {
      return `<option value="" selected>-- Chọn chương trước --</option>`;
    }
    const cur = getMergedCurriculum(grade);
    const ch = cur.chapters.find((c) => c.id === chapterId);
    if (!ch) return `<option value="" selected>-- Chưa có nội dung --</option>`;
    const head = includeEmpty
      ? `<option value="" ${!selectedLsId ? 'selected' : ''}>-- Chọn nội dung --</option>`
      : '';
    return (
      head +
      ch.lessons
        .map((l) => `<option value="${escapeAttr(l.id)}" ${l.id === selectedLsId ? 'selected' : ''}>${escapeHtml(l.code + '. ' + l.title)}</option>`)
        .join('')
    );
  }

  // =========================================================================
  // MODAL 1: SPLIT-PANE LIVE LATEX STUDIO (CREATE / EDIT SINGLE QUESTION)
  // =========================================================================
  function openQuestionStudioModal(existingQ = null) {
    const isEdit = Boolean(existingQ);
    const initGrade = isEdit ? String(existingQ.grade || '') : '';
    const initChapter = isEdit ? String(existingQ.chapterId || '') : '';
    const initLesson = isEdit ? String(existingQ.lessonId || '') : '';
    const initContext = isEdit ? String(existingQ.context || '') : '';
    const initLevel = isEdit ? String(existingQ.level || '') : '';
    const initLatex = isEdit ? existingQ.latex || '' : '';
    const initSource = existingQ?.source || '';
    const initTags = (existingQ?.tags || []).join(', ');

    let compiledPreviewOverride = existingQ?.preview || null;
    let compiledLatexSnap = existingQ ? existingQ.latex : '';

    openModal({
      title: isEdit ? 'Chỉnh sửa câu hỏi LaTeX' : 'Soạn câu hỏi LaTeX mới',
      xl: true,
      bodyHtml: `
        <div class="qb-studio">
          <!-- Taxonomy Bar -->
          <div class="qb-studio-tax">
            <div class="form-group">
              <label>Khối</label>
              <select id="qbStGrade" class="input-control">
                <option value="" ${!initGrade ? 'selected' : ''}>-- Chọn khối --</option>
                <option value="12" ${initGrade === '12' ? 'selected' : ''}>Toán 12</option>
                <option value="11" ${initGrade === '11' ? 'selected' : ''}>Toán 11</option>
                <option value="10" ${initGrade === '10' ? 'selected' : ''}>Toán 10</option>
              </select>
            </div>
            <div class="form-group">
              <label>Chương</label>
              <select id="qbStChapter" class="input-control" ${!initGrade ? 'disabled' : ''}>
                ${buildChapterOptionsHtml(initGrade, initChapter, true)}
              </select>
            </div>
            <div class="form-group">
              <label>Nội dung</label>
              <select id="qbStLesson" class="input-control" ${!initChapter ? 'disabled' : ''}>
                ${buildLessonOptionsHtml(initGrade, initChapter, initLesson, true)}
              </select>
            </div>
            <div class="form-group">
              <label>Nhánh bài toán</label>
              <select id="qbStContext" class="input-control">
                <option value="" ${!initContext ? 'selected' : ''}>-- Chọn nhánh --</option>
                <option value="pure" ${initContext === 'pure' ? 'selected' : ''}>Thuần tuý</option>
                <option value="real" ${initContext === 'real' ? 'selected' : ''}>Thực tế</option>
              </select>
            </div>
            <div class="form-group">
              <label>Mức độ</label>
              <select id="qbStLevel" class="input-control">
                <option value="" ${!initLevel ? 'selected' : ''}>-- Chọn mức độ --</option>
                ${LEVEL_LIST.map((l) => `<option value="${l.id}" ${initLevel === l.id ? 'selected' : ''}>${escapeHtml(l.label)}</option>`).join('')}
              </select>
            </div>
          </div>

          <!-- Split Pane: Left LaTeX Code | Right Live Preview -->
          <div class="qb-studio-split">
            <div class="qb-studio-left">
              <div class="qb-snippet-bar">
                <span class="qb-snip-lbl">Mẫu nhanh:</span>
                <button type="button" class="qb-snip-btn" data-qb-tpl="mcq">1. Nhiều PA</button>
                <button type="button" class="qb-snip-btn" data-qb-tpl="tf">2. Đúng sai</button>
                <button type="button" class="qb-snip-btn" data-qb-tpl="short">3. TLN</button>
                <button type="button" class="qb-snip-btn" data-qb-tpl="essay">4. Tự luận</button>
                <span class="qb-snip-sep"></span>
                <button type="button" class="qb-snip-btn" data-qb-ins="\\loigiai{\n  \n}">+ \\loigiai</button>
                <button type="button" class="qb-snip-btn" data-qb-ins="\\immini{\n  \n}{\n  \\begin{tikzpicture}\n    \n  \\end{tikzpicture}\n}">+ \\immini</button>
                <button type="button" class="qb-snip-btn" data-qb-ins="\\heva{&  \\\\ & }">+ \\heva</button>
                <button type="button" class="qb-snip-btn" data-qb-ins="\\hoac{&  \\\\ & }">+ \\hoac</button>
              </div>

              <textarea id="qbStLatex" class="input-control qb-latex-ta allow-select" rows="15" spellcheck="false" placeholder="Nhập hoặc dán mã LaTeX chuẩn ex_test (\\begin{ex}...\\end{ex})...">${escapeHtml(initLatex)}</textarea>

              <div class="form-row-2" style="margin-top:8px;">
                <div class="form-group" style="margin:0;">
                  <label for="qbStSource">Nguồn đề</label>
                  <input id="qbStSource" type="text" class="input-control" value="${escapeAttr(initSource)}" placeholder="VD: Đề Sở Hà Nội 2026" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label for="qbStTags">Nhãn / dạng nhỏ (cách nhau dấu phẩy)</label>
                  <input id="qbStTags" type="text" class="input-control" value="${escapeAttr(initTags)}" placeholder="VD: Tham số m, Đồ thị f'(x)" />
                </div>
              </div>
            </div>

            <div class="qb-studio-right">
              <div class="qb-prev-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong>Xem trước trực tiếp</strong>
                  <span class="qb-badge hidden" id="qbStDetectedType"></span>
                  <span class="qb-ans-chip hidden" id="qbStDetectedAns"></span>
                </div>
                <button type="button" class="btn btn-secondary btn-sm hidden" id="btnQbCompileTikz">
                  Biên dịch hình TikZ
                </button>
              </div>
              <div class="qb-prev-canvas" id="qbStPreviewCanvas"></div>
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-ghost" id="btnQbStCancel">Hủy</button>
        <button type="button" class="btn btn-primary" id="btnQbStSave">${isEdit ? 'Lưu cập nhật' : 'Lưu vào Ngân hàng'}</button>
      `,
      onMount: (m) => {
        const gradeSel = m.querySelector('#qbStGrade');
        const chSel = m.querySelector('#qbStChapter');
        const lsSel = m.querySelector('#qbStLesson');
        const ctxSel = m.querySelector('#qbStContext');
        const lvSel = m.querySelector('#qbStLevel');
        const ta = m.querySelector('#qbStLatex');
        const canvas = m.querySelector('#qbStPreviewCanvas');
        const typeBadge = m.querySelector('#qbStDetectedType');
        const ansBadge = m.querySelector('#qbStDetectedAns');
        const tikzBtn = m.querySelector('#btnQbCompileTikz');

        let detectedQtype = existingQ?.qtype || 'mcq';

        const refreshLivePreview = () => {
          const raw = ta.value;
          if (!raw.trim()) {
            typeBadge.classList.add('hidden');
            ansBadge.classList.add('hidden');
            tikzBtn.classList.add('hidden');
            canvas.innerHTML = `<div class="qb-prev-empty">Nhập hoặc dán mã LaTeX (<code>\\begin{ex}...\\end{ex}</code>) vào khung bên trái để xem trước trực tiếp.</div>`;
            return;
          }
          const live = parseClientLatexLive(raw);
          detectedQtype = live.qtype;
          const qtMeta = QTYPE_MAP[live.qtype] || QTYPE_LIST[0];
          typeBadge.className = `qb-badge ${qtMeta.badgeCls}`;
          typeBadge.textContent = qtMeta.fullLabel;
          ansBadge.textContent = live.answerSummary || '';
          ansBadge.classList.toggle('hidden', !live.answerSummary);
          tikzBtn.classList.toggle('hidden', !live.hasTikz);

          const useCompiled = compiledPreviewOverride && raw.trim() === compiledLatexSnap.trim();
          const fakeQ = {
            id: 'live-prev',
            qtype: live.qtype,
            latex: raw,
            preview: useCompiled ? compiledPreviewOverride : live.preview,
          };
          state.openSolutions.add('live-prev');
          canvas.innerHTML = renderPreviewCardBody(fakeQ);
          renderMath?.(m.querySelector('.qb-studio-right') || canvas);
        };

        gradeSel.addEventListener('change', () => {
          const g = gradeSel.value;
          chSel.innerHTML = buildChapterOptionsHtml(g, '', true);
          chSel.value = '';
          chSel.disabled = !g;
          lsSel.innerHTML = buildLessonOptionsHtml('', '', '', true);
          lsSel.value = '';
          lsSel.disabled = true;
        });

        chSel.addEventListener('change', () => {
          const g = gradeSel.value;
          const cid = chSel.value;
          lsSel.innerHTML = buildLessonOptionsHtml(g, cid, '', true);
          lsSel.value = '';
          lsSel.disabled = !cid;
        });

        m.querySelectorAll('[data-qb-tpl]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const tplKey = btn.getAttribute('data-qb-tpl');
            if (LATEX_TEMPLATES[tplKey]) {
              ta.value = LATEX_TEMPLATES[tplKey];
              compiledPreviewOverride = null;
              refreshLivePreview();
              ta.focus();
            }
          });
        });

        m.querySelectorAll('[data-qb-ins]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const snippet = btn.getAttribute('data-qb-ins') || '';
            const start = ta.selectionStart ?? ta.value.length;
            const end = ta.selectionEnd ?? ta.value.length;
            ta.value = ta.value.slice(0, start) + snippet + ta.value.slice(end);
            compiledPreviewOverride = null;
            refreshLivePreview();
            ta.focus();
          });
        });

        ta.addEventListener('input', () => {
          refreshLivePreview();
        });

        tikzBtn.addEventListener('click', async () => {
          const raw = ta.value.trim();
          if (!raw) return;
          tikzBtn.disabled = true;
          tikzBtn.textContent = 'Đang biên dịch TikZ...';
          try {
            const res = await api.parseLatexBankPreview({ latex: raw, compileTikz: true });
            if (res.items?.length) {
              await resolvePendingTikzOnItems(res.items, res.batchPdf, res.pendingPdfs);
              compiledPreviewOverride = res.items[0].preview;
              compiledLatexSnap = raw;
              refreshLivePreview();
              showToast('Đã biên dịch hình TikZ thành công!', 'success');
            }
          } catch (err) {
            showToast(err.message || 'Lỗi biên dịch TikZ.', 'error');
          } finally {
            tikzBtn.disabled = false;
            tikzBtn.textContent = 'Biên dịch hình TikZ';
          }
        });

        m.querySelector('#btnQbStCancel')?.addEventListener('click', closeModal);

        m.querySelector('#btnQbStSave')?.addEventListener('click', async (e) => {
          const saveBtn = e.currentTarget;
          const rawLatex = ta.value.trim();
          if (!rawLatex) {
            showToast('Vui lòng nhập mã LaTeX câu hỏi.', 'error');
            ta.focus();
            return;
          }
          if (!gradeSel.value || !chSel.value || !lsSel.value || !ctxSel.value || !lvSel.value) {
            showToast('Vui lòng chọn đầy đủ Khối, Chương, Nội dung, Nhánh bài toán và Mức độ.', 'error');
            return;
          }
          saveBtn.disabled = true;
          saveBtn.textContent = 'Đang xử lý & lưu...';
          try {
            const parsedRes = await api.parseLatexBankPreview({
              latex: rawLatex,
              compileTikz: /\\begin\{tikzpicture\}/.test(rawLatex),
            });
            if (!parsedRes.items?.length) {
              throw new Error('Không phân tích được câu hỏi từ mã LaTeX đã nhập.');
            }
            await resolvePendingTikzOnItems(parsedRes.items, parsedRes.batchPdf, parsedRes.pendingPdfs);
            const p0 = parsedRes.items[0];

            const payload = {
              grade: gradeSel.value,
              chapterId: chSel.value,
              lessonId: lsSel.value,
              context: ctxSel.value,
              level: lvSel.value,
              qtype: p0.qtype || detectedQtype,
              latex: p0.latex || rawLatex,
              exTag: p0.exTag || '',
              hasSolution: p0.hasSolution,
              hasTikz: p0.hasTikz,
              answerSummary: p0.answerSummary,
              preview: p0.preview,
              source: m.querySelector('#qbStSource').value.trim(),
              tags: m.querySelector('#qbStTags').value,
            };

            if (isEdit) {
              const res = await api.updateLatexBankQuestion(existingQ.id, payload);
              const idx = state.questions.findIndex((x) => x.id === existingQ.id);
              if (idx >= 0 && res.question) state.questions[idx] = res.question;
              showToast('Đã cập nhật câu hỏi LaTeX.', 'success');
            } else {
              const res = await api.createLatexBankQuestions({ questions: [payload] });
              if (Array.isArray(res.created) && res.created.length) {
                state.questions = [...res.created, ...state.questions];
              }
              showToast('Đã lưu câu hỏi mới vào Ngân hàng câu hỏi!', 'success');
            }
            state.openSolutions.delete('live-prev');
            closeModal();
            render();
          } catch (err) {
            showToast(err.message || 'Không thể lưu câu hỏi.', 'error');
            saveBtn.disabled = false;
            saveBtn.textContent = isEdit ? 'Lưu cập nhật' : 'Lưu vào Ngân hàng';
          }
        });

        refreshLivePreview();
      },
    });
  }

  // =========================================================================
  // MODAL 2: BULK .TEX IMPORTER & AUTO-CLASSIFIER WIZARD
  // =========================================================================
  function openBulkImportModal() {
    let stagedItems = [];

    openModal({
      title: 'Nạp hàng loạt câu hỏi từ mã / file LaTeX (.tex)',
      xl: true,
      bodyHtml: `
        <div class="qb-bulk-wrap">
          <div class="qb-studio-tax">
            <div class="form-group">
              <label>Khối</label>
              <select id="qbBkGrade" class="input-control">
                <option value="" selected>-- Chọn khối --</option>
                <option value="12">Toán 12</option>
                <option value="11">Toán 11</option>
                <option value="10">Toán 10</option>
              </select>
            </div>
            <div class="form-group">
              <label>Chương</label>
              <select id="qbBkChapter" class="input-control" disabled>
                ${buildChapterOptionsHtml('', '', true)}
              </select>
            </div>
            <div class="form-group">
              <label>Nội dung</label>
              <select id="qbBkLesson" class="input-control" disabled>
                ${buildLessonOptionsHtml('', '', '', true)}
              </select>
            </div>
            <div class="form-group">
              <label>Nhánh</label>
              <select id="qbBkContext" class="input-control">
                <option value="" selected>-- Chọn nhánh --</option>
                <option value="pure">Thuần tuý</option>
                <option value="real">Thực tế</option>
              </select>
            </div>
            <div class="form-group">
              <label>Mức độ</label>
              <select id="qbBkLevel" class="input-control">
                <option value="" selected>-- Chọn mức độ --</option>
                ${LEVEL_LIST.map((l) => `<option value="${l.id}">${escapeHtml(l.label)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="qb-bulk-UploadRow">
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              <input type="file" id="inpQbTexFiles" accept=".tex,.txt" multiple style="display:none;" />
              Chọn file .tex từ máy
            </label>
            <label class="qb-ai-toggle-lbl" title="Dùng Gemini AI tự điền Khối, Chương, Nội dung và Thuần tuý/Thực tế (giữ nguyên các mục thầy đã chọn sẵn phía trên; nếu quá tải sẽ tự để trống)">
              <input type="checkbox" id="chkQbUseAiClassify" checked />
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/></svg>
              <span>Dùng AI phân loại Khối · Chương · Nội dung · Nhánh</span>
            </label>
            <div id="qbBkStatusTxt" class="qb-muted-txt" style="margin-left:auto;"></div>
          </div>

          <textarea id="qbBkRawTex" class="input-control qb-latex-ta allow-select" rows="8" spellcheck="false" placeholder="Dán toàn bộ nội dung file .tex (gồm nhiều khối \\begin{ex}...\\end{ex}) vào đây..."></textarea>

          <div id="qbBkProgressSlot"></div>
          <div id="qbBkAiNotice" class="qb-ai-notice hidden"></div>
          <div id="qbBkStagingArea" class="hidden"></div>
        </div>
      `,
      footerHtml: `
        <div class="qb-bk-footer">
          <input type="text" id="qbBkSource" class="input-control qb-bk-footer-src" placeholder="Nguồn đề chung" />
          <div class="qb-bk-footer-acts">
            <button type="button" class="btn btn-secondary btn-sm hidden" id="btnQbBkReanalyze">Phân tích lại</button>
            <button type="button" class="btn btn-ghost" id="btnQbBkCancel">Hủy</button>
            <button type="button" class="btn btn-primary" id="btnQbBkCommit">Phân tích</button>
          </div>
        </div>
      `,
      onMount: (m) => {
        const gradeSel = m.querySelector('#qbBkGrade');
        const chSel = m.querySelector('#qbBkChapter');
        const lsSel = m.querySelector('#qbBkLesson');
        const ctxSel = m.querySelector('#qbBkContext');
        const lvSel = m.querySelector('#qbBkLevel');
        const rawTa = m.querySelector('#qbBkRawTex');
        const statusEl = m.querySelector('#qbBkStatusTxt');
        const stagingEl = m.querySelector('#qbBkStagingArea');
        const commitBtn = m.querySelector('#btnQbBkCommit');
        const reanalyzeBtn = m.querySelector('#btnQbBkReanalyze');
        const progressSlot = m.querySelector('#qbBkProgressSlot');
        const aiNoticeEl = m.querySelector('#qbBkAiNotice');
        const useAiChk = m.querySelector('#chkQbUseAiClassify');
        let aiClassifying = false;
        let isAnalyzing = false;

        const syncPrimaryBtnState = () => {
          if (isAnalyzing) {
            commitBtn.disabled = true;
            commitBtn.textContent = 'Đang phân tích...';
            return;
          }
          if (!stagedItems.length) {
            commitBtn.disabled = false;
            commitBtn.textContent = 'Phân tích';
            reanalyzeBtn?.classList.add('hidden');
            return;
          }
          const activeCount = stagedItems.filter((x) => x.keep).length;
          commitBtn.disabled = activeCount === 0;
          commitBtn.textContent = `Lưu ${activeCount} câu vào Ngân hàng`;
        };

        try {
          const savedPref = localStorage.getItem('qb_bulk_use_ai');
          if (savedPref === '0' && useAiChk) useAiChk.checked = false;
        } catch {}
        useAiChk?.addEventListener('change', () => {
          try {
            localStorage.setItem('qb_bulk_use_ai', useAiChk.checked ? '1' : '0');
          } catch {}
        });

        const showAiNotice = (msg, kind = 'info') => {
          if (!aiNoticeEl) return;
          if (!msg) {
            aiNoticeEl.className = 'qb-ai-notice hidden';
            aiNoticeEl.textContent = '';
            return;
          }
          aiNoticeEl.className = `qb-ai-notice is-${kind}`;
          aiNoticeEl.textContent = msg;
        };

        const runAiClassifyOnStaged = async (onStage = null) => {
          if (!stagedItems.length || aiClassifying) return;
          const fixed = {
            grade: gradeSel.value || '',
            chapterId: chSel.value || '',
            lessonId: lsSel.value || '',
            context: ctxSel.value || '',
          };
          if (fixed.grade && fixed.chapterId && fixed.lessonId && fixed.context) {
            showAiNotice('Đã dùng sẵn Khối · Chương · Nội dung · Nhánh chung thầy chọn ở trên.', 'info');
            return;
          }

          aiClassifying = true;
          const reBtn = stagingEl.querySelector('#btnQbReclassifyAi');
          if (reBtn) {
            reBtn.disabled = true;
            reBtn.textContent = 'Đang phân loại AI...';
          }
          onStage?.('Đang dùng Gemini AI phân loại Khối · Chương · Nội dung · Nhánh...');
          showAiNotice('Đang gửi sang Gemini AI để phân loại Khối · Chương · Nội dung · Thuần tuý/Thực tế...', 'info');

          const curriculumPayload = {
            '12': getMergedCurriculum('12').chapters,
            '11': getMergedCurriculum('11').chapters,
            '10': getMergedCurriculum('10').chapters,
          };

          try {
            const aiRes = await api.classifyLatexBankQuestions({
              questions: stagedItems.map((it, idx) => ({
                index: idx,
                text: it.latex || it.preview?.stem || '',
              })),
              curriculum: curriculumPayload,
              fixed,
            });

            const aiItems = Array.isArray(aiRes?.items) ? aiRes.items : [];
            const byIdx = new Map(aiItems.map((x) => [Number(x.index), x]));
            stagedItems.forEach((it, idx) => {
              const pred = byIdx.get(idx);
              if (pred) {
                it.grade = fixed.grade || pred.grade || '';
                it.chapterId = fixed.chapterId || (it.grade ? pred.chapterId || '' : '');
                it.lessonId = fixed.lessonId || (it.chapterId ? pred.lessonId || '' : '');
                it.context = fixed.context || pred.context || '';
              } else {
                it.grade = fixed.grade || '';
                it.chapterId = fixed.chapterId || '';
                it.lessonId = fixed.lessonId || '';
                it.context = fixed.context || '';
              }
            });

            if (aiRes?.overloaded) {
              showAiNotice(
                aiRes.message ||
                  'Gemini AI hiện đang quá tải — các câu chưa phân loại được đã tự động để trống để thầy tự chọn.',
                'warn'
              );
              showToast('Gemini AI đang quá tải — đã để trống các ô chưa phân loại.', 'warning');
            } else if (!aiRes?.ok) {
              showAiNotice(
                aiRes?.message || 'Chưa thể phân loại bằng Gemini AI — các ô phân loại đã để trống để thầy tự chọn.',
                'warn'
              );
            } else {
              const cnt = Number(aiRes.classifiedCount || 0);
              const mdl = aiRes.model ? ` (${aiRes.model})` : '';
              showAiNotice(
                `Đã tự động phân loại Khối · Chương · Nội dung · Nhánh cho ${cnt}/${stagedItems.length} câu bằng Gemini AI${mdl}.`,
                'success'
              );
            }
            renderStagingCards();
          } catch {
            stagedItems.forEach((it) => {
              it.grade = fixed.grade || '';
              it.chapterId = fixed.chapterId || '';
              it.lessonId = fixed.lessonId || '';
              it.context = fixed.context || '';
            });
            showAiNotice(
              'Gemini AI hiện đang quá tải hoặc không phản hồi — các ô phân loại đã tự động để trống để thầy tự chọn.',
              'warn'
            );
            showToast('Gemini AI đang quá tải — đã để trống để thầy tự phân loại.', 'warning');
            renderStagingCards();
          } finally {
            aiClassifying = false;
            const curBtn = stagingEl.querySelector('#btnQbReclassifyAi');
            if (curBtn) {
              curBtn.disabled = false;
              curBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/></svg><span>AI phân loại lại</span>`;
            }
          }
        };

        const renderStagingCards = () => {
          if (!stagedItems.length) {
            stagingEl.classList.add('hidden');
            syncPrimaryBtnState();
            return;
          }
          const activeCount = stagedItems.filter((x) => x.keep).length;
          syncPrimaryBtnState();

          stagingEl.classList.remove('hidden');
          stagingEl.innerHTML = `
            <div class="qb-stage-head">
              <strong>Kết quả phân tích: ${stagedItems.length} câu hỏi</strong>
              <div class="qb-stage-head-right">
                <button type="button" class="btn btn-secondary btn-sm qb-ai-rebtn" id="btnQbReclassifyAi" ${aiClassifying ? 'disabled' : ''} title="Gọi Gemini AI phân loại lại Khối · Chương · Nội dung theo phần chọn chung ở trên">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/></svg>
                  <span>${aiClassifying ? 'Đang phân loại AI...' : 'AI phân loại lại'}</span>
                </button>
                <span>Đã chọn lưu: <b>${activeCount}</b> câu</span>
              </div>
            </div>
            <div class="qb-stg-cards">
              ${stagedItems
                .map((it, i) => {
                  const qt = QTYPE_MAP[it.qtype] || QTYPE_LIST[0];
                  const p =
                    it.preview && typeof it.preview === 'object'
                      ? it.preview
                      : parseClientLatexLive(it.latex || '').preview;
                  const stemHtml = sanitizeMathHtml(p.stem || '') || escapeHtml(it.latex || '');
                  let optsHtml = '';
                  if (it.qtype === 'mcq' && Array.isArray(p.options) && p.options.length > 0) {
                    optsHtml = `
                      <div class="qb-mcq-grid">
                        ${p.options
                          .map((opt) => {
                            const isAns = opt.key === p.answer;
                            return `
                              <div class="qb-mcq-opt ${isAns ? 'is-correct' : ''}">
                                <span class="qb-opt-key">${escapeHtml(opt.key)}</span>
                                <div class="qb-opt-txt">${sanitizeMathHtml(opt.text || '')}</div>
                              </div>
                            `;
                          })
                          .join('')}
                      </div>
                    `;
                  } else if (it.qtype === 'tf' && Array.isArray(p.statements) && p.statements.length > 0) {
                    optsHtml = `
                      <div class="qb-tf-list">
                        ${p.statements
                          .map(
                            (st) => `
                              <div class="qb-tf-row">
                                <span class="qb-tf-key">${escapeHtml(st.key)})</span>
                                <div class="qb-tf-txt">${sanitizeMathHtml(st.text || '')}</div>
                                <span class="qb-tf-ans ${st.answer ? 'is-true' : 'is-false'}">${st.answer ? 'Đúng' : 'Sai'}</span>
                              </div>
                            `
                          )
                          .join('')}
                      </div>
                    `;
                  } else if (it.qtype === 'short') {
                    optsHtml = `
                      <div class="qb-short-ans">
                        <span>Đáp số:</span>
                        <strong>${escapeHtml(p.answer || '—')}</strong>
                      </div>
                    `;
                  } else if (it.qtype === 'essay' && p.answer) {
                    optsHtml = `
                      <div class="qb-short-ans is-essay">
                        <span>Đáp số:</span>
                        <div>${sanitizeMathHtml(p.answer)}</div>
                      </div>
                    `;
                  }
                  const solHtml = p.explanation
                    ? `
                      <details class="qb-stg-sol-details">
                        <summary>Xem lời giải</summary>
                        <div class="qb-stg-sol-body">${sanitizeMathHtml(p.explanation)}</div>
                      </details>
                    `
                    : '';
                  const rowGrade = it.grade || '';
                  const rowChapter = it.chapterId || '';
                  const rowLesson = it.lessonId || '';
                  const rowCtx = it.context || '';
                  const rowLv = it.level || '';
                  return `
                    <div class="qb-stg-card ${it.isDuplicate ? 'is-dup-row' : ''} ${!it.keep ? 'is-unchecked' : ''}" data-stg-card="${i}">
                      <div class="qb-stg-card-top">
                        <label class="qb-chk-wrap" title="Chọn lưu câu này">
                          <input type="checkbox" data-stg-keep="${i}" ${it.keep ? 'checked' : ''} />
                          <span class="qb-q-idx">#${i + 1}</span>
                        </label>
                        <span class="qb-badge ${qt.badgeCls}">${escapeHtml(qt.label)}</span>
                        ${it.answerSummary ? `<span class="qb-ans-chip">${escapeHtml(it.answerSummary)}</span>` : ''}
                        ${it.hasTikz ? `<span class="qb-meta-chip is-tikz">TikZ</span>` : ''}
                        ${it.exTag ? `<span class="qb-meta-chip is-mono">%[${escapeHtml(it.exTag)}]</span>` : ''}
                        ${it.isDuplicate ? `<span class="qb-dup-warn">Trùng câu đã có trong kho</span>` : ''}
                      </div>

                      <div class="qb-stg-full-preview">
                        <div class="qb-q-stem q-stem">${stemHtml}</div>
                        ${p.figureHtml ? `<div class="qb-q-fig">${p.figureHtml}</div>` : ''}
                        ${optsHtml}
                        ${solHtml}
                      </div>

                      <div class="qb-stg-tax-grid">
                        <div class="qb-stg-field">
                          <label>Khối</label>
                          <select class="input-control input-compact qb-sm-sel" data-stg-grade="${i}">
                            <option value="" ${!rowGrade ? 'selected' : ''}>-- Chọn khối --</option>
                            <option value="12" ${rowGrade === '12' ? 'selected' : ''}>Toán 12</option>
                            <option value="11" ${rowGrade === '11' ? 'selected' : ''}>Toán 11</option>
                            <option value="10" ${rowGrade === '10' ? 'selected' : ''}>Toán 10</option>
                          </select>
                        </div>
                        <div class="qb-stg-field">
                          <label>Chương</label>
                          <select class="input-control input-compact qb-sm-sel" data-stg-chapter="${i}" ${!rowGrade ? 'disabled' : ''}>
                            ${buildChapterOptionsHtml(rowGrade, rowChapter, true)}
                          </select>
                        </div>
                        <div class="qb-stg-field">
                          <label>Nội dung</label>
                          <select class="input-control input-compact qb-sm-sel" data-stg-lesson="${i}" ${!rowChapter ? 'disabled' : ''}>
                            ${buildLessonOptionsHtml(rowGrade, rowChapter, rowLesson, true)}
                          </select>
                        </div>
                        <div class="qb-stg-field">
                          <label>Nhánh</label>
                          <select class="input-control input-compact qb-sm-sel" data-stg-ctx="${i}">
                            <option value="" ${!rowCtx ? 'selected' : ''}>-- Chọn nhánh --</option>
                            <option value="pure" ${rowCtx === 'pure' ? 'selected' : ''}>Thuần tuý</option>
                            <option value="real" ${rowCtx === 'real' ? 'selected' : ''}>Thực tế</option>
                          </select>
                        </div>
                        <div class="qb-stg-field">
                          <label class="qb-stg-lv-lbl">
                            <span>Mức độ</span>
                            <em class="qb-stg-lv-tag ${rowLv ? `lv-${rowLv}` : ''}" data-stg-lv-label="${i}">${rowLv ? escapeHtml(LEVEL_MAP[rowLv]?.label || '') : '1–5'}</em>
                          </label>
                          <div class="qb-lv-num-bar" role="group" aria-label="Chọn nhanh mức độ 1 đến 5">
                            ${LEVEL_LIST.map(
                              (l, li) => `
                                <button
                                  type="button"
                                  class="qb-lv-num-btn ${l.cls} ${l.id === rowLv ? 'active' : ''}"
                                  data-stg-lv-idx="${i}"
                                  data-stg-lv-val="${l.id}"
                                  title="${li + 1} · ${escapeAttr(l.label)}"
                                  aria-pressed="${l.id === rowLv}"
                                >${li + 1}</button>
                              `
                            ).join('')}
                          </div>
                        </div>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          `;

          stagingEl.querySelector('#btnQbReclassifyAi')?.addEventListener('click', () => {
            runAiClassifyOnStaged();
          });

          stagingEl.querySelectorAll('[data-stg-keep]').forEach((cb) => {
            cb.addEventListener('change', () => {
              const idx = Number(cb.getAttribute('data-stg-keep'));
              if (stagedItems[idx]) stagedItems[idx].keep = cb.checked;
              cb.closest('.qb-stg-card')?.classList.toggle('is-unchecked', !cb.checked);
              const cnt = stagedItems.filter((x) => x.keep).length;
              commitBtn.disabled = cnt === 0;
              commitBtn.textContent = `Lưu ${cnt} câu vào Ngân hàng`;
            });
          });
          stagingEl.querySelectorAll('[data-stg-grade]').forEach((sel) => {
            sel.addEventListener('change', () => {
              const idx = Number(sel.getAttribute('data-stg-grade'));
              const item = stagedItems[idx];
              if (!item) return;
              item.grade = sel.value;
              item.chapterId = '';
              item.lessonId = '';
              const card = sel.closest('.qb-stg-card');
              const chEl = card?.querySelector(`[data-stg-chapter="${idx}"]`);
              const lsEl = card?.querySelector(`[data-stg-lesson="${idx}"]`);
              if (chEl) {
                chEl.innerHTML = buildChapterOptionsHtml(item.grade, '', true);
                chEl.value = '';
                chEl.disabled = !item.grade;
              }
              if (lsEl) {
                lsEl.innerHTML = buildLessonOptionsHtml('', '', '', true);
                lsEl.value = '';
                lsEl.disabled = true;
              }
            });
          });
          stagingEl.querySelectorAll('[data-stg-chapter]').forEach((sel) => {
            sel.addEventListener('change', () => {
              const idx = Number(sel.getAttribute('data-stg-chapter'));
              const item = stagedItems[idx];
              if (!item) return;
              item.chapterId = sel.value;
              item.lessonId = '';
              const card = sel.closest('.qb-stg-card');
              const lsEl = card?.querySelector(`[data-stg-lesson="${idx}"]`);
              if (lsEl) {
                lsEl.innerHTML = buildLessonOptionsHtml(item.grade, item.chapterId, '', true);
                lsEl.value = '';
                lsEl.disabled = !item.chapterId;
              }
            });
          });
          stagingEl.querySelectorAll('[data-stg-lesson]').forEach((sel) => {
            sel.addEventListener('change', () => {
              const idx = Number(sel.getAttribute('data-stg-lesson'));
              if (stagedItems[idx]) stagedItems[idx].lessonId = sel.value;
            });
          });
          stagingEl.querySelectorAll('[data-stg-ctx]').forEach((sel) => {
            sel.addEventListener('change', () => {
              const idx = Number(sel.getAttribute('data-stg-ctx'));
              if (stagedItems[idx]) stagedItems[idx].context = sel.value;
            });
          });
          stagingEl.querySelectorAll('[data-stg-lv-idx]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const idx = Number(btn.getAttribute('data-stg-lv-idx'));
              const val = btn.getAttribute('data-stg-lv-val') || '';
              if (!stagedItems[idx]) return;
              const nextVal = stagedItems[idx].level === val ? '' : val;
              stagedItems[idx].level = nextVal;
              const card = btn.closest('.qb-stg-card');
              card?.querySelectorAll(`[data-stg-lv-idx="${idx}"]`).forEach((b) => {
                const on = b.getAttribute('data-stg-lv-val') === nextVal;
                b.classList.toggle('active', on);
                b.setAttribute('aria-pressed', String(on));
              });
              const tagEl = card?.querySelector(`[data-stg-lv-label="${idx}"]`);
              if (tagEl) {
                tagEl.className = `qb-stg-lv-tag ${nextVal ? `lv-${nextVal}` : ''}`;
                tagEl.textContent = nextVal ? LEVEL_MAP[nextVal]?.label || '' : '1–5';
              }
            });
          });
          renderMath?.(stagingEl);
        };

        // Cascading top-bar taxonomy -> sets defaults for all cards below (each card remains independently editable)
        gradeSel.addEventListener('change', () => {
          const g = gradeSel.value;
          chSel.innerHTML = buildChapterOptionsHtml(g, '', true);
          chSel.value = '';
          chSel.disabled = !g;
          lsSel.innerHTML = buildLessonOptionsHtml('', '', '', true);
          lsSel.value = '';
          lsSel.disabled = true;
          if (stagedItems.length) {
            stagedItems.forEach((it) => {
              it.grade = g;
              it.chapterId = '';
              it.lessonId = '';
            });
            renderStagingCards();
          }
        });

        chSel.addEventListener('change', () => {
          const g = gradeSel.value;
          const cid = chSel.value;
          lsSel.innerHTML = buildLessonOptionsHtml(g, cid, '', true);
          lsSel.value = '';
          lsSel.disabled = !cid;
          if (stagedItems.length) {
            stagedItems.forEach((it) => {
              it.grade = g;
              it.chapterId = cid;
              it.lessonId = '';
            });
            renderStagingCards();
          }
        });

        lsSel.addEventListener('change', () => {
          if (stagedItems.length) {
            const lid = lsSel.value;
            stagedItems.forEach((it) => {
              it.lessonId = lid;
            });
            renderStagingCards();
          }
        });

        ctxSel.addEventListener('change', () => {
          if (stagedItems.length) {
            const cval = ctxSel.value;
            stagedItems.forEach((it) => {
              it.context = cval;
            });
            renderStagingCards();
          }
        });

        lvSel.addEventListener('change', () => {
          if (stagedItems.length) {
            const lval = lvSel.value;
            stagedItems.forEach((it) => {
              it.level = lval;
            });
            renderStagingCards();
          }
        });

        rawTa.addEventListener('input', () => {
          if (stagedItems.length > 0) {
            reanalyzeBtn?.classList.remove('hidden');
          }
        });

        m.querySelector('#inpQbTexFiles')?.addEventListener('change', async (e) => {
          const files = Array.from(e.target.files || []);
          if (!files.length) return;
          const texts = await Promise.all(files.map((f) => f.text()));
          rawTa.value = (rawTa.value ? rawTa.value + '\n\n' : '') + texts.join('\n\n');
          if (!m.querySelector('#qbBkSource').value && files[0]?.name) {
            m.querySelector('#qbBkSource').value = files[0].name.replace(/\.tex$/i, '');
          }
          if (stagedItems.length > 0) {
            reanalyzeBtn?.classList.remove('hidden');
          }
          showToast(`Đã đọc ${files.length} file .tex — bấm "Phân tích" ở góc dưới phải.`, 'info');
        });

        const runAnalyzeBulk = async () => {
          if (isAnalyzing) return;
          const raw = rawTa.value.trim();
          if (!raw) {
            showToast('Vui lòng dán mã LaTeX hoặc chọn file .tex trước.', 'error');
            rawTa.focus();
            return;
          }
          isAnalyzing = true;
          if (reanalyzeBtn) reanalyzeBtn.disabled = true;
          syncPrimaryBtnState();
          const pbar = createSaveProgressBar(progressSlot);
          pbar.start([
            { at: 0, text: 'Đang tách khối câu hỏi LaTeX (ex_test)...' },
            { at: 32, text: 'Đang biên dịch hình vẽ TikZ...' },
            { at: 66, text: 'Đang kiểm tra câu trùng & dựng danh sách phân loại...' },
          ]);
          try {
            const res = await api.parseLatexBankPreview({ latex: raw, compileTikz: true });
            const items = Array.isArray(res.items) ? res.items : [];
            if (!items.length) {
              throw new Error('Không tìm thấy khối \\begin{ex}...\\end{ex} nào.');
            }
            await resolvePendingTikzOnItems(items, res.batchPdf, res.pendingPdfs, (msg) => pbar.setStage(75, msg));

            stagedItems = items.map((it) => ({
              ...it,
              keep: !it.isDuplicate,
              grade: gradeSel.value || '',
              chapterId: chSel.value || '',
              lessonId: lsSel.value || '',
              context: ctxSel.value || '',
              level: lvSel.value || '',
            }));

            const dupCount = stagedItems.filter((x) => x.isDuplicate).length;
            statusEl.textContent = `Tách thành công ${stagedItems.length} câu${dupCount ? ` (${dupCount} câu trùng)` : ''}.`;
            showAiNotice('');
            renderStagingCards();

            const shouldUseAi = Boolean(useAiChk?.checked);
            const allFixed = Boolean(gradeSel.value && chSel.value && lsSel.value && ctxSel.value);
            if (shouldUseAi && !allFixed) {
              await runAiClassifyOnStaged((msg) => pbar.setStage(84, msg));
            }

            await pbar.finish('✓ Phân tích hoàn tất!');
            reanalyzeBtn?.classList.add('hidden');
            const bulkWrap = m.querySelector('.qb-bulk-wrap');
            if (bulkWrap && stagingEl) {
              bulkWrap.scrollTo({ top: Math.max(0, stagingEl.offsetTop - 12), behavior: 'smooth' });
            }
          } catch (err) {
            pbar.fail(err.message || 'Lỗi phân tích.');
            showToast(err.message || 'Không thể phân tích mã LaTeX.', 'error');
          } finally {
            isAnalyzing = false;
            if (reanalyzeBtn) reanalyzeBtn.disabled = false;
            syncPrimaryBtnState();
          }
        };

        reanalyzeBtn?.addEventListener('click', runAnalyzeBulk);
        m.querySelector('#btnQbBkCancel')?.addEventListener('click', closeModal);

        commitBtn.addEventListener('click', async () => {
          if (!stagedItems.length) {
            await runAnalyzeBulk();
            return;
          }
          const toSave = stagedItems.filter((x) => x.keep);
          if (!toSave.length) return;
          const missingGrade = toSave.filter((x) => !x.grade).length;
          const missingCh = toSave.filter((x) => !x.chapterId).length;
          const missingLesson = toSave.filter((x) => !x.lessonId).length;
          const missingCtx = toSave.filter((x) => !x.context).length;
          const missingLv = toSave.filter((x) => !x.level).length;
          if (missingGrade || missingCh || missingLesson || missingCtx || missingLv) {
            const parts = [];
            if (missingGrade) parts.push(`${missingGrade} câu chưa chọn Khối`);
            if (missingCh) parts.push(`${missingCh} câu chưa chọn Chương`);
            if (missingLesson) parts.push(`${missingLesson} câu chưa chọn Nội dung`);
            if (missingCtx) parts.push(`${missingCtx} câu chưa chọn Nhánh`);
            if (missingLv) parts.push(`${missingLv} câu chưa chọn Mức độ`);
            showToast(`Vui lòng hoàn thiện phân loại: ${parts.join(', ')}.`, 'error');
            return;
          }
          commitBtn.disabled = true;
          commitBtn.textContent = 'Đang lưu vào kho...';
          const srcCommon = m.querySelector('#qbBkSource').value.trim();
          try {
            const payloadQs = toSave.map((it) => ({
              grade: it.grade,
              chapterId: it.chapterId,
              lessonId: it.lessonId,
              context: it.context,
              level: it.level,
              qtype: it.qtype,
              latex: it.latex,
              exTag: it.exTag || '',
              hasSolution: it.hasSolution,
              hasTikz: it.hasTikz,
              answerSummary: it.answerSummary,
              preview: it.preview,
              source: srcCommon,
            }));
            const res = await api.createLatexBankQuestions({ questions: payloadQs, skipDuplicates: false });
            if (Array.isArray(res.created)) {
              state.questions = [...res.created, ...state.questions];
            }
            showToast(`Đã lưu ${res.created?.length || 0} câu hỏi LaTeX vào Ngân hàng!`, 'success');
            closeModal();
            render();
          } catch (err) {
            showToast(err.message || 'Không thể lưu danh sách câu hỏi.', 'error');
            commitBtn.disabled = false;
            commitBtn.textContent = `Lưu ${toSave.length} câu vào Ngân hàng`;
          }
        });
      },
    });
  }

  async function copyBasketLatexToClipboard({ clearAfter = false } = {}) {
    const byId = new Map(state.questions.map((q) => [q.id, q]));
    const picked = state.basketIds.map((id) => byId.get(id)).filter(Boolean);
    if (!picked.length) return false;
    const tex = picked.map((q) => upgradeDisplayMathStyle(q.latex || '')).join('\n\n');
    try {
      await navigator.clipboard.writeText(tex);
      if (clearAfter) {
        setBasketIds([]);
        render();
        showToast(`Đã copy ${picked.length} câu LaTeX và làm sạch giỏ đề!`, 'success');
      } else {
        showToast(`Đã copy mã LaTeX của ${picked.length} câu theo đúng thứ tự giỏ đề!`, 'success');
      }
      return true;
    } catch {
      showToast('Trình duyệt chặn truy cập clipboard.', 'error');
      return false;
    }
  }

  // =========================================================================
  // MODAL: GIỎ ĐỀ (KÉO THẢ SẮP XẾP THỨ TỰ + COPY LATEX / COPY & LÀM SẠCH)
  // =========================================================================
  function openBasketModal() {
    openModal({
      title: `Giỏ đề (${state.basketIds.length} câu)`,
      wide: true,
      bodyHtml: `<div class="qb-cart-modal" id="qbCartModalRoot"></div>`,
      footerHtml: `
        <div class="qb-cart-footer">
          <div class="qb-cart-footer-left">
            <button type="button" class="btn btn-ghost btn-sm" id="btnQbCartBulkEdit">Sửa phân loại</button>
          </div>
          <div class="qb-cart-footer-right">
            <button type="button" class="btn btn-secondary btn-sm" id="btnQbCartCopyOnly">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              <span>Copy mã LaTeX</span>
            </button>
            <button type="button" class="btn btn-primary btn-sm" id="btnQbCartCopyClear">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span>Copy &amp; Làm sạch giỏ</span>
            </button>
          </div>
        </div>
      `,
      onMount: (m) => {
        const root = m.querySelector('#qbCartModalRoot');
        const titleEl = m.querySelector('#modalTitle');
        const bulkEditBtn = m.querySelector('#btnQbCartBulkEdit');
        const copyOnlyBtn = m.querySelector('#btnQbCartCopyOnly');
        const copyClearBtn = m.querySelector('#btnQbCartCopyClear');

        const getPickedQuestions = () => {
          const byId = new Map(state.questions.map((q) => [q.id, q]));
          const valid = [];
          const validIds = [];
          state.basketIds.forEach((id) => {
            const q = byId.get(id);
            if (q) {
              valid.push(q);
              validIds.push(id);
            }
          });
          if (validIds.length !== state.basketIds.length) {
            setBasketIds(validIds);
          }
          return valid;
        };

        const renderCartList = (justDroppedId = null) => {
          const picked = getPickedQuestions();
          if (titleEl) {
            titleEl.textContent = `Giỏ đề (${picked.length} câu)`;
          }
          const isEmpty = picked.length === 0;
          if (bulkEditBtn) bulkEditBtn.disabled = isEmpty;
          if (copyOnlyBtn) copyOnlyBtn.disabled = isEmpty;
          if (copyClearBtn) copyClearBtn.disabled = isEmpty;

          if (isEmpty) {
            root.innerHTML = `
              <div class="qb-cart-empty">
                <div class="qb-cart-empty-ico" aria-hidden="true">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                </div>
                <h4>Giỏ đề đang trống</h4>
                <p>Bấm nút <strong>+ Giỏ</strong> trên các câu hỏi ngoài danh sách (hoặc trong khung Phóng to) để gom về đây, kéo thả sắp xếp thứ tự rồi copy 1 lượt.</p>
              </div>
            `;
            return;
          }

          const cMcq = picked.filter((q) => q.qtype === 'mcq').length;
          const cTf = picked.filter((q) => q.qtype === 'tf').length;
          const cShort = picked.filter((q) => q.qtype === 'short').length;
          const cEssay = picked.filter((q) => q.qtype === 'essay').length;
          const breakdown = [
            cMcq ? `${cMcq} Nhiều PA` : '',
            cTf ? `${cTf} Đúng sai` : '',
            cShort ? `${cShort} TLN` : '',
            cEssay ? `${cEssay} Tự luận` : '',
          ]
            .filter(Boolean)
            .join(' · ');

          root.innerHTML = `
            <div class="qb-cart-bar">
              <div class="qb-cart-summary">
                <span>${escapeHtml(breakdown)}</span>
              </div>
              <div class="qb-cart-sort-acts">
                <button type="button" class="qb-vtog" id="btnQbCartSortType" title="Sắp xếp theo thứ tự dạng thức câu hỏi">Theo dạng thức</button>
                <button type="button" class="qb-vtog" id="btnQbCartSortLevel" title="Sắp xếp từ Nhận biết đến VDCC">Theo mức độ</button>
                <button type="button" class="qb-vtog is-danger-txt" id="btnQbCartClearAll" title="Xóa toàn bộ giỏ đề">Làm sạch</button>
              </div>
            </div>

            <div class="qb-cart-list" id="qbCartList">
              ${picked
                .map((q, idx) => {
                  const qt = QTYPE_MAP[q.qtype] || QTYPE_LIST[0];
                  const lv = LEVEL_MAP[q.level] || LEVEL_LIST[0];
                  const { lesson } = lookupNodeMeta(q.grade, q.chapterId, q.lessonId);
                  const p = q.preview && typeof q.preview === 'object' ? q.preview : parseClientLatexLive(q.latex).preview;
                  const snippet = truncateMathSafe(p.stem || '', 130);
                  return `
                    <div class="qb-cart-item ${justDroppedId === q.id ? 'is-just-dropped' : ''}" data-cart-idx="${idx}" data-cart-id="${escapeAttr(q.id)}">
                      <button type="button" class="qb-cart-grip" data-cart-grip="${idx}" title="Giữ và kéo để đổi vị trí" aria-label="Kéo đổi vị trí">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>
                      </button>
                      <span class="qb-cart-num">${idx + 1}</span>
                      <div class="qb-cart-body">
                        <div class="qb-cart-meta">
                          <span class="qb-inline-lv ${lv.cls}"><i class="qb-lv-dot"></i>${escapeHtml(lv.label)}</span>
                          <span class="qb-meta-sep">·</span>
                          <span>${escapeHtml(qt.label)}</span>
                          ${lesson ? `<span class="qb-meta-sep">·</span><span>${escapeHtml(lesson.code + '. ' + lesson.title)}</span>` : ''}
                          ${q.source ? `<span class="qb-meta-sep">·</span><span>${escapeHtml(q.source)}</span>` : ''}
                        </div>
                        <div class="qb-cart-stem">${snippet}</div>
                      </div>
                      <div class="qb-cart-item-acts">
                        <button type="button" class="qb-icon-btn" data-cart-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Đưa lên" aria-label="Đưa lên">↑</button>
                        <button type="button" class="qb-icon-btn" data-cart-down="${idx}" ${idx === picked.length - 1 ? 'disabled' : ''} title="Đưa xuống" aria-label="Đưa xuống">↓</button>
                        <button type="button" class="qb-icon-btn is-danger" data-cart-rm="${escapeAttr(q.id)}" title="Bỏ khỏi giỏ" aria-label="Bỏ khỏi giỏ">✕</button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          `;

          renderMath?.(root);

          root.querySelector('#btnQbCartSortType')?.addEventListener('click', () => {
            const byId = new Map(state.questions.map((q) => [q.id, q]));
            const sorted = [...state.basketIds].sort((a, b) => {
              const qa = byId.get(a);
              const qb = byId.get(b);
              return (QTYPE_ORDER[qa?.qtype] || 9) - (QTYPE_ORDER[qb?.qtype] || 9);
            });
            setBasketIds(sorted);
            render();
            renderCartList();
          });

          root.querySelector('#btnQbCartSortLevel')?.addEventListener('click', () => {
            const byId = new Map(state.questions.map((q) => [q.id, q]));
            const sorted = [...state.basketIds].sort((a, b) => {
              const qa = byId.get(a);
              const qb = byId.get(b);
              return (LEVEL_ORDER[qa?.level] ?? 9) - (LEVEL_ORDER[qb?.level] ?? 9);
            });
            setBasketIds(sorted);
            render();
            renderCartList();
          });

          root.querySelector('#btnQbCartClearAll')?.addEventListener('click', () => {
            setBasketIds([]);
            render();
            renderCartList();
          });

          root.querySelectorAll('[data-cart-up]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const idx = Number(btn.getAttribute('data-cart-up'));
              if (idx <= 0) return;
              const next = [...state.basketIds];
              const [moved] = next.splice(idx, 1);
              next.splice(idx - 1, 0, moved);
              setBasketIds(next);
              render();
              renderCartList(moved);
            });
          });

          root.querySelectorAll('[data-cart-down]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const idx = Number(btn.getAttribute('data-cart-down'));
              if (idx < 0 || idx >= state.basketIds.length - 1) return;
              const next = [...state.basketIds];
              const [moved] = next.splice(idx, 1);
              next.splice(idx + 1, 0, moved);
              setBasketIds(next);
              render();
              renderCartList(moved);
            });
          });

          root.querySelectorAll('[data-cart-rm]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const id = btn.getAttribute('data-cart-rm');
              setBasketIds(state.basketIds.filter((x) => x !== id));
              render();
              renderCartList();
            });
          });

          // Smooth 60fps Pointer-Event FLIP drag-and-drop reordering
          const listEl = root.querySelector('#qbCartList');
          if (listEl) {
            listEl.querySelectorAll('[data-cart-grip]').forEach((grip) => {
              grip.addEventListener('pointerdown', (ev) => {
                if (ev.button !== 0 && ev.pointerType === 'mouse') return;
                const itemEl = grip.closest('.qb-cart-item');
                if (!itemEl) return;
                ev.preventDefault();

                const fromIdx = Number(itemEl.getAttribute('data-cart-idx'));
                const movedId = itemEl.getAttribute('data-cart-id');
                const rect = itemEl.getBoundingClientRect();
                const offsetY = ev.clientY - rect.top;
                const offsetX = ev.clientX - rect.left;

                const ghost = itemEl.cloneNode(true);
                ghost.classList.add('qb-cart-ghost');
                ghost.style.width = `${rect.width}px`;
                ghost.style.height = `${rect.height}px`;
                ghost.style.left = `${rect.left}px`;
                ghost.style.top = `${rect.top}px`;
                document.body.appendChild(ghost);

                const ph = document.createElement('div');
                ph.className = 'qb-cart-drop-ph';
                ph.style.height = `${rect.height}px`;
                itemEl.parentNode.insertBefore(ph, itemEl);
                itemEl.classList.add('is-dragging-src');

                const scrollContainer = m.querySelector('.modal-body');
                let targetIdx = fromIdx;

                const flipMovePlaceholder = (beforeNode) => {
                  const siblings = Array.from(listEl.children).filter(
                    (el) => el !== itemEl && el !== ph && el.classList.contains('qb-cart-item')
                  );
                  const firstRects = new Map(siblings.map((el) => [el, el.getBoundingClientRect().top]));
                  if (beforeNode) listEl.insertBefore(ph, beforeNode);
                  else listEl.appendChild(ph);
                  siblings.forEach((el) => {
                    const dy = (firstRects.get(el) || 0) - el.getBoundingClientRect().top;
                    if (Math.abs(dy) > 0.5) {
                      el.style.transition = 'none';
                      el.style.transform = `translateY(${dy}px)`;
                      void el.offsetHeight;
                      el.style.transition = 'transform 170ms cubic-bezier(0.22, 1, 0.36, 1)';
                      el.style.transform = '';
                    }
                  });
                };

                const onMove = (e) => {
                  ghost.style.top = `${e.clientY - offsetY}px`;
                  ghost.style.left = `${e.clientX - offsetX}px`;

                  if (scrollContainer) {
                    const sr = scrollContainer.getBoundingClientRect();
                    if (e.clientY < sr.top + 48) scrollContainer.scrollTop -= 10;
                    else if (e.clientY > sr.bottom - 48) scrollContainer.scrollTop += 10;
                  }

                  const siblings = Array.from(listEl.children).filter(
                    (el) => el !== itemEl && el !== ph && el.classList.contains('qb-cart-item')
                  );
                  let insertBeforeEl = null;
                  let newIdx = siblings.length;
                  for (let i = 0; i < siblings.length; i++) {
                    const r = siblings[i].getBoundingClientRect();
                    if (e.clientY < r.top + r.height / 2) {
                      insertBeforeEl = siblings[i];
                      newIdx = i;
                      break;
                    }
                  }
                  if (newIdx !== targetIdx) {
                    targetIdx = newIdx;
                    flipMovePlaceholder(insertBeforeEl);
                  }
                };

                const finishDrag = () => {
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', finishDrag);
                  window.removeEventListener('pointercancel', finishDrag);
                  ghost.remove();
                  ph.remove();
                  itemEl.classList.remove('is-dragging-src');

                  if (targetIdx !== fromIdx) {
                    const next = [...state.basketIds];
                    const [moved] = next.splice(fromIdx, 1);
                    next.splice(targetIdx, 0, moved);
                    setBasketIds(next);
                    render();
                    renderCartList(movedId);
                  }
                };

                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', finishDrag);
                window.addEventListener('pointercancel', finishDrag);
              });
            });
          }
        };

        bulkEditBtn?.addEventListener('click', () => {
          if (!state.basketIds.length) return;
          openBulkEditModal();
        });

        copyOnlyBtn?.addEventListener('click', async () => {
          const ok = await copyBasketLatexToClipboard({ clearAfter: false });
          if (ok) {
            const span = copyOnlyBtn.querySelector('span');
            if (span) {
              const orig = span.textContent;
              span.textContent = 'Đã copy ✓';
              setTimeout(() => {
                if (span.isConnected) span.textContent = orig;
              }, 1200);
            }
          }
        });

        copyClearBtn?.addEventListener('click', async () => {
          const ok = await copyBasketLatexToClipboard({ clearAfter: true });
          if (ok) closeModal();
        });

        renderCartList();
      },
    });
  }

  // =========================================================================
  // MODAL 5: BULK TAXONOMY MOVE / DELETE
  // =========================================================================
  function openBulkEditModal() {
    if (!state.basketIds.length) return;
    const def = getDefaultTargetPlacement();

    openModal({
      title: `Chuyển phân loại hàng loạt (${state.basketIds.length} câu đã chọn)`,
      bodyHtml: `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="form-row-2">
            <div class="form-group">
              <label>Khối</label>
              <select id="qbBmGrade" class="input-control">
                <option value="12" ${def.grade === '12' ? 'selected' : ''}>Toán 12</option>
                <option value="11" ${def.grade === '11' ? 'selected' : ''}>Toán 11</option>
                <option value="10" ${def.grade === '10' ? 'selected' : ''}>Toán 10</option>
              </select>
            </div>
            <div class="form-group">
              <label>Chương</label>
              <select id="qbBmChapter" class="input-control">
                ${buildChapterOptionsHtml(def.grade, def.chapterId)}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Nội dung</label>
            <select id="qbBmLesson" class="input-control">
              ${buildLessonOptionsHtml(def.grade, def.chapterId, def.lessonId)}
            </select>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label>Nhánh bài toán</label>
              <select id="qbBmContext" class="input-control">
                <option value="__keep__">-- Giữ nguyên --</option>
                <option value="pure">Thuần tuý</option>
                <option value="real">Thực tế</option>
              </select>
            </div>
            <div class="form-group">
              <label>Mức độ</label>
              <select id="qbBmLevel" class="input-control">
                <option value="__keep__">-- Giữ nguyên --</option>
                ${LEVEL_LIST.map((l) => `<option value="${l.id}">${escapeHtml(l.label)}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <div style="display:flex;justify-content:space-between;width:100%;">
          <button type="button" class="btn btn-danger-outline btn-sm" id="btnQbBulkDel">Xóa ${state.basketIds.length} câu này</button>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-ghost" id="btnQbBulkCancel">Hủy</button>
            <button type="button" class="btn btn-primary" id="btnQbBulkApply">Áp dụng</button>
          </div>
        </div>
      `,
      onMount: (m) => {
        const gSel = m.querySelector('#qbBmGrade');
        const cSel = m.querySelector('#qbBmChapter');
        const lSel = m.querySelector('#qbBmLesson');

        gSel.addEventListener('change', () => {
          const cur = getMergedCurriculum(gSel.value);
          const fc = cur.chapters[0]?.id || '';
          cSel.innerHTML = buildChapterOptionsHtml(gSel.value, fc);
          lSel.innerHTML = buildLessonOptionsHtml(gSel.value, fc, cur.chapters[0]?.lessons[0]?.id || '');
        });
        cSel.addEventListener('change', () => {
          const cur = getMergedCurriculum(gSel.value);
          const ch = cur.chapters.find((c) => c.id === cSel.value);
          lSel.innerHTML = buildLessonOptionsHtml(gSel.value, cSel.value, ch?.lessons[0]?.id || '');
        });

        m.querySelector('#btnQbBulkCancel')?.addEventListener('click', closeModal);
        m.querySelector('#btnQbBulkDel')?.addEventListener('click', async () => {
          try {
            const res = await api.bulkLatexBankAction({ action: 'delete', ids: state.basketIds });
            const rmSet = new Set(state.basketIds);
            state.questions = state.questions.filter((q) => !rmSet.has(q.id));
            setBasketIds([]);
            closeModal();
            render();
            showToast(`Đã xóa ${res.removed || 0} câu hỏi.`, 'success');
          } catch (err) {
            showToast(err.message || 'Lỗi xóa hàng loạt.', 'error');
          }
        });
        m.querySelector('#btnQbBulkApply')?.addEventListener('click', async () => {
          const patch = {
            grade: gSel.value,
            chapterId: cSel.value,
            lessonId: lSel.value,
          };
          const ctxVal = m.querySelector('#qbBmContext').value;
          const lvVal = m.querySelector('#qbBmLevel').value;
          if (ctxVal !== '__keep__') patch.context = ctxVal;
          if (lvVal !== '__keep__') patch.level = lvVal;

          try {
            const res = await api.bulkLatexBankAction({ action: 'update', ids: state.basketIds, patch });
            const mapUpd = new Map((res.updated || []).map((q) => [q.id, q]));
            state.questions = state.questions.map((q) => mapUpd.get(q.id) || q);
            closeModal();
            render();
            showToast('Đã cập nhật phân loại cho các câu đã chọn!', 'success');
          } catch (err) {
            showToast(err.message || 'Lỗi cập nhật hàng loạt.', 'error');
          }
        });
      },
    });
  }

  // =========================================================================
  // MODAL 6: FULL CURRICULUM TREE EDITOR (DRAG-AND-DROP FLIP + UNSAVED GUARD)
  // =========================================================================
  function openTreeEditorModal() {
    let activeGrade = state.grade !== 'all' ? state.grade : '12';
    const drafts = {
      '12': JSON.parse(JSON.stringify(getMergedCurriculum('12').chapters)),
      '11': JSON.parse(JSON.stringify(getMergedCurriculum('11').chapters)),
      '10': JSON.parse(JSON.stringify(getMergedCurriculum('10').chapters)),
    };
    const dirtyGrades = new Set();
    const serializeDrafts = () =>
      JSON.stringify({
        '12': normalizeTreeChapters(drafts['12']),
        '11': normalizeTreeChapters(drafts['11']),
        '10': normalizeTreeChapters(drafts['10']),
      });
    const initialSnapshot = serializeDrafts();
    const hasUnsavedChanges = () => serializeDrafts() !== initialSnapshot;
    let forceClosing = false;
    let promptUnsavedOverlay = () => {};

    const GRIP_SVG = `<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="3.5" r="1.25"/><circle cx="10.5" cy="3.5" r="1.25"/><circle cx="5.5" cy="8" r="1.25"/><circle cx="10.5" cy="8" r="1.25"/><circle cx="5.5" cy="12.5" r="1.25"/><circle cx="10.5" cy="12.5" r="1.25"/></svg>`;

    openModal({
      title: 'Chỉnh sửa cây thư mục phân loại',
      xl: true,
      onBeforeClose: () => {
        if (forceClosing || !hasUnsavedChanges()) return true;
        promptUnsavedOverlay();
        return false;
      },
      bodyHtml: `
        <div class="qb-tree-ed" id="qbTreeEdRoot">
          <div class="qb-te-bar">
            <div class="qb-te-grades" role="tablist">
              ${['12', '11', '10']
                .map(
                  (g) => `<button type="button" class="qb-te-gtab ${activeGrade === g ? 'active' : ''}" data-te-grade="${g}">Toán ${g}</button>`
                )
                .join('')}
            </div>
            <div class="qb-te-bar-acts">
              <button type="button" class="btn btn-primary btn-sm" id="btnTeAddChapter">+ Thêm Chương</button>
            </div>
          </div>

          <div class="qb-te-list" id="qbTeList"></div>

          <div class="qb-te-confirm-overlay hidden" id="qbTeConfirmOverlay" role="alertdialog" aria-modal="true" aria-label="Xác nhận thay đổi chưa lưu">
            <div class="qb-te-confirm-box">
              <h4>Bạn có thay đổi chưa lưu</h4>
              <p>Bạn muốn lưu lại cây thư mục vừa chỉnh sửa hay tiếp tục chỉnh sửa?</p>
              <div class="qb-te-confirm-acts">
                <button type="button" class="btn btn-ghost btn-sm" id="btnTeConfStay">Sửa tiếp</button>
                <button type="button" class="btn btn-danger-outline btn-sm" id="btnTeConfDiscard">Bỏ thay đổi</button>
                <button type="button" class="btn btn-primary btn-sm" id="btnTeConfSave">Lưu thay đổi</button>
              </div>
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-ghost" id="btnTeCancel">Hủy</button>
        <button type="button" class="btn btn-primary" id="btnTeSave">Lưu cây thư mục</button>
      `,
      onMount: (m) => {
        const listEl = m.querySelector('#qbTeList');
        const confirmOverlay = m.querySelector('#qbTeConfirmOverlay');
        const saveBtnFooter = m.querySelector('#btnTeSave');

        promptUnsavedOverlay = () => {
          confirmOverlay?.classList.remove('hidden');
          requestAnimationFrame(() => confirmOverlay?.classList.add('is-open'));
        };

        const hideUnsavedOverlay = () => {
          confirmOverlay?.classList.remove('is-open');
          setTimeout(() => {
            if (!confirmOverlay?.classList.contains('is-open')) {
              confirmOverlay?.classList.add('hidden');
            }
          }, 160);
        };

        const syncDraftNumbers = (g) => {
          drafts[g] = normalizeTreeChapters(drafts[g]);
        };

        const flipMoveNode = (container, selector, moveFn) => {
          const items = Array.from(container.querySelectorAll(selector));
          const beforeTop = new Map(items.map((el) => [el, el.getBoundingClientRect().top]));
          moveFn();
          items.forEach((el) => {
            const prev = beforeTop.get(el);
            const next = el.getBoundingClientRect().top;
            const delta = prev - next;
            if (Math.abs(delta) > 0.5) {
              el.style.transition = 'none';
              el.style.transform = `translate3d(0, ${delta}px, 0)`;
              void el.offsetHeight;
              el.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
              el.style.transform = 'translate3d(0, 0, 0)';
            }
          });
        };

        const refreshLiveDomCodes = () => {
          listEl.querySelectorAll('.qb-te-ch-card').forEach((card, ci) => {
            const inp = card.querySelector('.qb-te-ch-inp');
            const roman = extractChapterRoman(inp?.value || '', ci);
            const rBadge = card.querySelector('.qb-te-roman');
            if (rBadge) rBadge.textContent = roman;
            const rows = card.querySelectorAll('.qb-te-ls-list > .qb-te-ls-row, .qb-te-ls-list > .qb-te-drop-ph');
            rows.forEach((row, li) => {
              const codeEl = row.querySelector('.qb-te-code');
              if (codeEl) codeEl.textContent = `${roman}.${li + 1}`;
            });
          });
        };

        // Smooth 60fps Pointer-Event FLIP Drag-and-Drop (supports Chapters + Content rows across chapters)
        const startSmoothDrag = (e, mode, itemEl) => {
          if (e.button !== undefined && e.button !== 0) return;
          e.preventDefault();
          const rect = itemEl.getBoundingClientRect();
          const offsetY = e.clientY - rect.top;
          const origChIdx = Number(itemEl.dataset.chIdx);
          const origLsIdx = Number(itemEl.dataset.lsIdx);
          const itemId = itemEl.dataset.itemId;

          // Build elevated floating clone
          const ghost = itemEl.cloneNode(true);
          ghost.classList.add('qb-te-drag-ghost');
          // Copy live input values onto clone
          const origInputs = itemEl.querySelectorAll('input');
          const ghostInputs = ghost.querySelectorAll('input');
          origInputs.forEach((inp, idx) => {
            if (ghostInputs[idx]) ghostInputs[idx].value = inp.value;
          });
          ghost.style.width = `${rect.width}px`;
          ghost.style.height = `${rect.height}px`;
          ghost.style.left = `${rect.left}px`;
          ghost.style.top = `${rect.top}px`;
          document.body.appendChild(ghost);
          requestAnimationFrame(() => ghost.classList.add('is-lifted'));

          // Build smooth dashed placeholder in exact slot
          const ph = document.createElement('div');
          ph.className = mode === 'chapter' ? 'qb-te-drop-ph is-ch-ph' : 'qb-te-drop-ph is-ls-ph';
          ph.style.height = `${rect.height}px`;
          if (mode === 'lesson') {
            ph.innerHTML = `<span class="qb-te-code">${escapeHtml(itemEl.querySelector('.qb-te-code')?.textContent || '')}</span>`;
          }
          itemEl.parentNode.insertBefore(ph, itemEl);
          itemEl.style.display = 'none';
          document.body.classList.add('qb-is-dragging');

          let lastClientY = e.clientY;
          let autoScrollRaf = null;

          const updateDropPosition = (clientY) => {
            if (mode === 'chapter') {
              const siblings = Array.from(listEl.querySelectorAll(':scope > .qb-te-ch-card')).filter((el) => el !== itemEl);
              let insertBeforeEl = null;
              for (const sib of siblings) {
                const sr = sib.getBoundingClientRect();
                if (clientY < sr.top + sr.height / 2) {
                  insertBeforeEl = sib;
                  break;
                }
              }
              if (insertBeforeEl ? ph.nextElementSibling !== insertBeforeEl : listEl.lastElementChild !== ph) {
                flipMoveNode(listEl, ':scope > .qb-te-ch-card', () => {
                  if (insertBeforeEl) listEl.insertBefore(ph, insertBeforeEl);
                  else listEl.appendChild(ph);
                });
                refreshLiveDomCodes();
              }
            } else {
              // Find target chapter list container (allows dragging within same chapter OR across chapters!)
              const chLists = Array.from(listEl.querySelectorAll('.qb-te-ls-list'));
              let targetList = ph.parentNode;
              for (const cl of chLists) {
                const cr = cl.closest('.qb-te-ch-card').getBoundingClientRect();
                if (clientY >= cr.top - 8 && clientY <= cr.bottom + 8) {
                  targetList = cl;
                  break;
                }
              }
              if (!targetList) return;
              const siblings = Array.from(targetList.querySelectorAll(':scope > .qb-te-ls-row')).filter((el) => el !== itemEl);
              let insertBeforeEl = null;
              for (const sib of siblings) {
                const sr = sib.getBoundingClientRect();
                if (clientY < sr.top + sr.height / 2) {
                  insertBeforeEl = sib;
                  break;
                }
              }
              const needsMove =
                ph.parentNode !== targetList ||
                (insertBeforeEl ? ph.nextElementSibling !== insertBeforeEl : targetList.lastElementChild !== ph);
              if (needsMove) {
                // Hide empty hint on target list if moving into an empty chapter
                targetList.querySelector('.qb-te-ls-empty')?.remove();
                flipMoveNode(listEl, '.qb-te-ls-row', () => {
                  if (insertBeforeEl) targetList.insertBefore(ph, insertBeforeEl);
                  else targetList.appendChild(ph);
                });
                refreshLiveDomCodes();
                const phCode = ph.querySelector('.qb-te-code')?.textContent;
                const gCode = ghost.querySelector('.qb-te-code');
                if (phCode && gCode) gCode.textContent = phCode;
              }
            }
          };

          const runAutoScroll = () => {
            const lr = listEl.getBoundingClientRect();
            const zone = 54;
            let step = 0;
            if (lastClientY < lr.top + zone) {
              step = -Math.max(4, Math.round(((lr.top + zone - lastClientY) / zone) * 14));
            } else if (lastClientY > lr.bottom - zone) {
              step = Math.max(4, Math.round(((lastClientY - (lr.bottom - zone)) / zone) * 14));
            }
            if (step !== 0) {
              listEl.scrollTop += step;
              updateDropPosition(lastClientY);
            }
            autoScrollRaf = requestAnimationFrame(runAutoScroll);
          };
          autoScrollRaf = requestAnimationFrame(runAutoScroll);

          const onPointerMove = (ev) => {
            lastClientY = ev.clientY;
            const dy = ev.clientY - offsetY - rect.top;
            ghost.style.transform = `translate3d(0, ${dy}px, 0) scale(1.015)`;
            updateDropPosition(ev.clientY);
          };

          const finishDrag = () => {
            cancelAnimationFrame(autoScrollRaf);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', finishDrag);
            window.removeEventListener('pointercancel', finishDrag);
            document.body.classList.remove('qb-is-dragging');

            // Smooth drop glide into placeholder
            const finalRect = ph.getBoundingClientRect();
            ghost.style.transition = 'transform 170ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 170ms ease';
            ghost.style.transform = `translate3d(${finalRect.left - rect.left}px, ${finalRect.top - rect.top}px, 0) scale(1)`;
            ghost.classList.remove('is-lifted');

            // Compute final model indices from DOM
            const chArr = drafts[activeGrade];
            if (mode === 'chapter') {
              const orderedChCards = Array.from(listEl.children).filter(
                (el) => el === ph || (el.classList.contains('qb-te-ch-card') && el !== itemEl)
              );
              const newIdx = orderedChCards.indexOf(ph);
              if (newIdx >= 0 && newIdx !== origChIdx) {
                const [moved] = chArr.splice(origChIdx, 1);
                chArr.splice(newIdx, 0, moved);
                dirtyGrades.add(activeGrade);
              }
            } else {
              const targetCard = ph.closest('.qb-te-ch-card');
              const targetChIdx = Number(targetCard?.dataset.chIdx);
              const targetList = ph.parentNode;
              const orderedRows = Array.from(targetList.children).filter(
                (el) => el === ph || (el.classList.contains('qb-te-ls-row') && el !== itemEl)
              );
              const newLsIdx = orderedRows.indexOf(ph);
              if (
                Number.isFinite(targetChIdx) &&
                chArr[origChIdx]?.lessons?.[origLsIdx] &&
                chArr[targetChIdx] &&
                newLsIdx >= 0 &&
                (targetChIdx !== origChIdx || newLsIdx !== origLsIdx)
              ) {
                const [movedLs] = chArr[origChIdx].lessons.splice(origLsIdx, 1);
                chArr[targetChIdx].lessons.splice(newLsIdx, 0, movedLs);
                dirtyGrades.add(activeGrade);
              }
            }

            setTimeout(() => {
              ghost.remove();
              ph.remove();
              const prevScroll = listEl.scrollTop;
              renderEditorList();
              listEl.scrollTop = prevScroll;
              if (itemId) {
                const settled = listEl.querySelector(`[data-item-id="${CSS.escape(itemId)}"]`);
                if (settled) {
                  settled.classList.add('is-just-dropped');
                  setTimeout(() => settled.classList.remove('is-just-dropped'), 360);
                }
              }
            }, 175);
          };

          window.addEventListener('pointermove', onPointerMove, { passive: true });
          window.addEventListener('pointerup', finishDrag);
          window.addEventListener('pointercancel', finishDrag);
        };

        const renderEditorList = (focusSelector = null) => {
          syncDraftNumbers(activeGrade);
          const chapters = drafts[activeGrade];

          m.querySelectorAll('[data-te-grade]').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-te-grade') === activeGrade);
          });

          if (!chapters.length) {
            listEl.innerHTML = `<div class="qb-te-empty">Chưa có chương nào. Bấm <strong>+ Thêm Chương</strong> để tạo mới.</div>`;
            return;
          }

          listEl.innerHTML = chapters
            .map((ch, ci) => {
              const roman = ch.roman || toRoman(ci + 1);
              return `
                <div class="qb-te-ch-card" data-te-ch-idx="${ci}" data-ch-idx="${ci}" data-item-id="${escapeAttr(ch.id)}">
                  <div class="qb-te-ch-head">
                    <button type="button" class="qb-te-grip" data-drag-ch="${ci}" title="Kéo thả để đổi thứ tự chương" aria-label="Kéo thả chương">${GRIP_SVG}</button>
                    <span class="qb-te-roman">${escapeHtml(roman)}</span>
                    <input
                      type="text"
                      class="input-control qb-te-ch-inp"
                      data-te-ch-title="${ci}"
                      value="${escapeAttr(ch.title)}"
                      placeholder="VD: Chương ${escapeAttr(roman)}: Tên chương..."
                    />
                    <div class="qb-te-ch-acts">
                      <button type="button" class="btn btn-secondary btn-sm" data-te-add-ls="${ci}">+ Nội dung</button>
                      <button type="button" class="qb-icon-btn is-danger" data-te-ch-del="${ci}" title="Xóa chương">✕</button>
                    </div>
                  </div>

                  <div class="qb-te-ls-list" data-ch-idx="${ci}">
                    ${
                      ch.lessons.length === 0
                        ? `<div class="qb-te-ls-empty">Chưa có nội dung con — bấm <strong>+ Nội dung</strong> hoặc kéo thả nội dung vào đây</div>`
                        : ch.lessons
                            .map(
                              (ls, li) => `
                                <div class="qb-te-ls-row" data-ch-idx="${ci}" data-ls-idx="${li}" data-item-id="${escapeAttr(ls.id)}">
                                  <button type="button" class="qb-te-grip" data-drag-ls="${ci}:${li}" title="Kéo thả để sắp xếp hoặc chuyển chương" aria-label="Kéo thả nội dung">${GRIP_SVG}</button>
                                  <span class="qb-te-code">${escapeHtml(ls.code)}</span>
                                  <input
                                    type="text"
                                    class="input-control qb-te-ls-inp"
                                    data-te-ls-title="${ci}:${li}"
                                    value="${escapeAttr(ls.title)}"
                                    placeholder="Nhập tên nội dung ${escapeAttr(ls.code)}..."
                                  />
                                  <button type="button" class="qb-icon-btn is-danger" data-te-ls-del="${ci}:${li}" title="Xóa nội dung">✕</button>
                                </div>
                              `
                            )
                            .join('')
                    }
                  </div>
                </div>
              `;
            })
            .join('');

          // Bind drag handles
          listEl.querySelectorAll('[data-drag-ch]').forEach((grip) => {
            grip.addEventListener('pointerdown', (e) => {
              const card = grip.closest('.qb-te-ch-card');
              if (card) startSmoothDrag(e, 'chapter', card);
            });
          });
          listEl.querySelectorAll('[data-drag-ls]').forEach((grip) => {
            grip.addEventListener('pointerdown', (e) => {
              const row = grip.closest('.qb-te-ls-row');
              if (row) startSmoothDrag(e, 'lesson', row);
            });
          });

          // Bind chapter title inputs
          listEl.querySelectorAll('[data-te-ch-title]').forEach((inp) => {
            inp.addEventListener('input', () => {
              const ci = Number(inp.getAttribute('data-te-ch-title'));
              if (drafts[activeGrade][ci]) {
                drafts[activeGrade][ci].title = inp.value;
                dirtyGrades.add(activeGrade);
                const nextRoman = extractChapterRoman(inp.value, ci);
                if (nextRoman !== drafts[activeGrade][ci].roman) {
                  drafts[activeGrade][ci].roman = nextRoman;
                  const card = inp.closest('.qb-te-ch-card');
                  const rBadge = card?.querySelector('.qb-te-roman');
                  if (rBadge) rBadge.textContent = nextRoman;
                  card?.querySelectorAll('.qb-te-code').forEach((el, li) => {
                    const code = `${nextRoman}.${li + 1}`;
                    el.textContent = code;
                    if (drafts[activeGrade][ci].lessons[li]) {
                      drafts[activeGrade][ci].lessons[li].code = code;
                    }
                  });
                }
              }
            });
          });

          // Bind content title inputs (+ Enter adds next content item!)
          listEl.querySelectorAll('[data-te-ls-title]').forEach((inp) => {
            inp.addEventListener('input', () => {
              const [ci, li] = inp.getAttribute('data-te-ls-title').split(':').map(Number);
              if (drafts[activeGrade][ci]?.lessons[li]) {
                drafts[activeGrade][ci].lessons[li].title = inp.value;
                dirtyGrades.add(activeGrade);
              }
            });
            inp.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                const [ci, li] = inp.getAttribute('data-te-ls-title').split(':').map(Number);
                const ch = drafts[activeGrade][ci];
                if (!ch) return;
                const newId = `nd-${activeGrade}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
                ch.lessons.splice(li + 1, 0, { id: newId, code: '', title: '' });
                dirtyGrades.add(activeGrade);
                renderEditorList(`[data-te-ls-title="${ci}:${li + 1}"]`);
              }
            });
          });

          listEl.querySelectorAll('[data-te-add-ls]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const ci = Number(btn.getAttribute('data-te-add-ls'));
              const ch = drafts[activeGrade][ci];
              if (!ch) return;
              const newId = `nd-${activeGrade}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
              ch.lessons.push({ id: newId, code: '', title: '' });
              dirtyGrades.add(activeGrade);
              const nextIdx = ch.lessons.length - 1;
              renderEditorList(`[data-te-ls-title="${ci}:${nextIdx}"]`);
            });
          });
          listEl.querySelectorAll('[data-te-ch-del]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const ci = Number(btn.getAttribute('data-te-ch-del'));
              drafts[activeGrade].splice(ci, 1);
              dirtyGrades.add(activeGrade);
              renderEditorList();
            });
          });
          listEl.querySelectorAll('[data-te-ls-del]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const [ci, li] = btn.getAttribute('data-te-ls-del').split(':').map(Number);
              const lsArr = drafts[activeGrade][ci]?.lessons;
              if (lsArr) {
                lsArr.splice(li, 1);
                dirtyGrades.add(activeGrade);
                renderEditorList();
              }
            });
          });

          if (focusSelector) {
            const target = listEl.querySelector(focusSelector);
            if (target) {
              target.focus({ preventScroll: true });
              const lr = listEl.getBoundingClientRect();
              const tr = target.getBoundingClientRect();
              if (tr.bottom > lr.bottom - 16 || tr.top < lr.top + 16) {
                listEl.scrollBy({ top: tr.top - lr.top - lr.height * 0.4, behavior: 'smooth' });
              }
            }
          }
        };

        const saveTreeChanges = async (triggerBtn = saveBtnFooter) => {
          const nextOverrides = { ...(state.customNodes.treeOverrides || {}) };
          for (const g of ['12', '11', '10']) {
            if (!dirtyGrades.has(g) && !nextOverrides[g]) continue;
            const cleaned = normalizeTreeChapters(
              drafts[g]
                .map((ch) => ({
                  ...ch,
                  title: String(ch.title || '').trim(),
                  lessons: (ch.lessons || [])
                    .map((l) => ({ ...l, title: String(l.title || '').trim() }))
                    .filter((l) => l.title.length > 0),
                }))
                .filter((ch) => ch.title.length > 0)
            );
            nextOverrides[g] = cleaned;
          }

          if (triggerBtn) {
            triggerBtn.disabled = true;
            triggerBtn.textContent = 'Đang lưu...';
          }
          try {
            const payload = {
              chapters: state.customNodes.chapters || [],
              lessons: state.customNodes.lessons || [],
              treeOverrides: nextOverrides,
            };
            const res = await api.saveLatexBankCustomNodes(payload);
            state.customNodes = {
              chapters: [],
              lessons: [],
              treeOverrides: {},
              ...(res.customNodes || payload),
            };
            const activeCur = getMergedCurriculum(state.grade);
            if (state.chapterId !== 'all' && !activeCur.chapters.some((c) => c.id === state.chapterId)) {
              state.chapterId = 'all';
              state.lessonId = 'all';
            }
            forceClosing = true;
            closeModal();
            render();
            showToast('Đã lưu cây thư mục phân loại mới!', 'success');
          } catch (err) {
            showToast(err.message || 'Không thể lưu cây thư mục.', 'error');
            if (triggerBtn) {
              triggerBtn.disabled = false;
              triggerBtn.textContent = triggerBtn === saveBtnFooter ? 'Lưu cây thư mục' : 'Lưu thay đổi';
            }
          }
        };

        m.querySelectorAll('[data-te-grade]').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeGrade = btn.getAttribute('data-te-grade');
            renderEditorList();
          });
        });

        m.querySelector('#btnTeAddChapter')?.addEventListener('click', () => {
          const arr = drafts[activeGrade];
          const nextRoman = toRoman(arr.length + 1);
          const newChId = `ch-${activeGrade}-${Date.now().toString(36)}`;
          arr.push({
            id: newChId,
            roman: nextRoman,
            title: `Chương ${nextRoman}: `,
            lessons: [
              { id: `nd-${activeGrade}-${Date.now().toString(36)}-1`, code: `${nextRoman}.1`, title: '' },
            ],
          });
          dirtyGrades.add(activeGrade);
          renderEditorList(`[data-te-ch-title="${arr.length - 1}"]`);
        });

        m.querySelector('#btnTeCancel')?.addEventListener('click', () => {
          if (hasUnsavedChanges()) {
            promptUnsavedOverlay();
          } else {
            forceClosing = true;
            closeModal();
          }
        });

        m.querySelector('#btnTeSave')?.addEventListener('click', (e) => saveTreeChanges(e.currentTarget));
        m.querySelector('#btnTeConfStay')?.addEventListener('click', hideUnsavedOverlay);
        m.querySelector('#btnTeConfDiscard')?.addEventListener('click', () => {
          forceClosing = true;
          closeModal();
        });
        m.querySelector('#btnTeConfSave')?.addEventListener('click', (e) => saveTreeChanges(e.currentTarget));

        renderEditorList();
      },
    });
  }

  // =========================================================================
  // STAR TOGGLE HELPER (OPTIMISTIC + BACKEND PERSIST)
  // =========================================================================
  async function toggleQuestionStar(id, onAfterToggle) {
    const q = state.questions.find((x) => x.id === id);
    if (!q) return;
    const nextVal = !q.starred;
    q.starred = nextVal;
    onAfterToggle?.(q);
    render();
    try {
      await api.updateLatexBankQuestion(id, { starred: nextVal });
    } catch (err) {
      q.starred = !nextVal;
      onAfterToggle?.(q);
      render();
      showToast(err.message || 'Không thể lưu trạng thái gắn sao.', 'error');
    }
  }

  // =========================================================================
  // MODAL: QUESTION ZOOM VIEWER (← / → KEYBOARD NAV + 1-CLICK COPY LATEX)
  // =========================================================================
  function openQuestionZoomModal(startQid) {
    const list = getFilteredQuestions();
    if (list.length === 0) return;
    let curIdx = list.findIndex((q) => q.id === startQid);
    if (curIdx < 0) curIdx = 0;
    let zoomShowLatex = false;

    const renderZoomContentHtml = (q) => {
      const p = q.preview && typeof q.preview === 'object' ? q.preview : parseClientLatexLive(q.latex).preview;
      if (zoomShowLatex) {
        return `<pre class="qb-raw-pre qb-zoom-raw allow-select"><code>${escapeHtml(q.latex || '')}</code></pre>`;
      }
      let ansBody = '';
      if (q.qtype === 'mcq' && Array.isArray(p.options) && p.options.length > 0) {
        ansBody = `
          <div class="qb-mcq-grid qb-zoom-mcq">
            ${p.options
              .map((opt) => {
                const isAns = opt.key === p.answer;
                return `
                  <div class="qb-mcq-opt ${isAns ? 'is-correct' : ''}">
                    <span class="qb-opt-key">${escapeHtml(opt.key)}</span>
                    <div class="qb-opt-txt">${sanitizeMathHtml(opt.text || '')}</div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `;
      } else if (q.qtype === 'tf' && Array.isArray(p.statements) && p.statements.length > 0) {
        ansBody = `
          <div class="qb-tf-list">
            ${p.statements
              .map(
                (st) => `
                  <div class="qb-tf-row">
                    <span class="qb-tf-key">${escapeHtml(st.key)})</span>
                    <div class="qb-tf-txt">${sanitizeMathHtml(st.text || '')}</div>
                    <span class="qb-tf-ans ${st.answer ? 'is-true' : 'is-false'}">${st.answer ? 'Đúng' : 'Sai'}</span>
                  </div>
                `
              )
              .join('')}
          </div>
        `;
      } else if (q.qtype === 'short') {
        ansBody = `
          <div class="qb-short-ans">
            <span>Đáp số:</span>
            <strong>${escapeHtml(p.answer || '—')}</strong>
          </div>
        `;
      } else if (q.qtype === 'essay' && p.answer) {
        ansBody = `
          <div class="qb-short-ans is-essay">
            <span>Đáp số:</span>
            <div>${sanitizeMathHtml(p.answer)}</div>
          </div>
        `;
      }

      const solBlock = p.explanation
        ? `
          <div class="qb-zoom-sol">
            <div class="qb-zoom-sol-divider">
              <span class="qb-zoom-sol-lbl">LỜI GIẢI CHI TIẾT</span>
              <span class="qb-zoom-sol-line" aria-hidden="true"></span>
              ${q.answerSummary ? `<span class="qb-ans-chip">${escapeHtml(q.answerSummary)}</span>` : ''}
            </div>
            <div class="qb-zoom-sol-body">${sanitizeMathHtml(p.explanation)}</div>
          </div>
        `
        : '';

      return `
        <div class="qb-zoom-stem q-stem">${sanitizeMathHtml(p.stem || '')}</div>
        ${p.figureHtml ? `<div class="qb-q-fig">${p.figureHtml}</div>` : ''}
        ${ansBody}
        ${solBlock}
      `;
    };

    let onKeyDown = null;
    const cleanupKey = () => {
      if (onKeyDown) {
        document.removeEventListener('keydown', onKeyDown);
        onKeyDown = null;
      }
    };

    openModal({
      title: `Xem chi tiết câu hỏi (${curIdx + 1}/${list.length})`,
      xl: true,
      bodyHtml: `<div class="qb-zoom-wrap" id="qbZoomWrap"></div>`,
      footerHtml: `
        <div class="qb-zoom-footer">
          <div class="qb-zoom-nav">
            <button type="button" class="btn btn-secondary btn-sm" id="btnQbZoomPrev">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              <span>Câu trước</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="btnQbZoomNext">
              <span>Câu sau</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
          <div class="qb-zoom-acts">
            <button type="button" class="btn btn-secondary btn-sm" id="btnQbZoomEdit">Chỉnh sửa</button>
            <button type="button" class="btn btn-primary btn-sm" id="btnQbZoomCopy">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              <span>Copy mã LaTeX</span>
            </button>
          </div>
        </div>
      `,
      onBeforeClose: () => {
        cleanupKey();
        return true;
      },
      onMount: (m) => {
        const wrap = m.querySelector('#qbZoomWrap');
        const titleEl = m.querySelector('#modalTitle');
        const prevBtn = m.querySelector('#btnQbZoomPrev');
        const nextBtn = m.querySelector('#btnQbZoomNext');
        const editBtn = m.querySelector('#btnQbZoomEdit');
        const copyBtn = m.querySelector('#btnQbZoomCopy');

        const paint = () => {
          const q = list[curIdx];
          if (!q || !wrap) return;
          const qt = QTYPE_MAP[q.qtype] || QTYPE_LIST[0];
          const lv = LEVEL_MAP[q.level] || LEVEL_LIST[0];
          const ctx = CONTEXT_MAP[q.context] || CONTEXT_LIST[0];
          const { gradeLabel, chapter, lesson } = lookupNodeMeta(q.grade, q.chapterId, q.lessonId);
          const crumbParts = [gradeLabel];
          if (chapter) crumbParts.push(chapter.title.split(':')[0]);
          if (lesson) crumbParts.push(`${lesson.code}. ${lesson.title}`);
          const isStarred = Boolean(q.starred);
          const inBasket = state.basketIds.includes(q.id);
          const basketPos = inBasket ? state.basketIds.indexOf(q.id) + 1 : 0;

          if (titleEl) {
            titleEl.textContent = `Câu #${curIdx + 1}/${list.length}`;
          }
          if (prevBtn) prevBtn.disabled = curIdx <= 0;
          if (nextBtn) nextBtn.disabled = curIdx >= list.length - 1;

          wrap.innerHTML = `
            <div class="qb-zoom-meta">
              <div class="qb-zoom-meta-left">
                <span class="qb-inline-lv ${lv.cls}"><i class="qb-lv-dot"></i>${escapeHtml(lv.label)}</span>
                <span class="qb-meta-sep">·</span>
                <span class="qb-inline-meta">${escapeHtml(qt.label)}</span>
                <span class="qb-meta-sep">·</span>
                <span class="qb-zoom-crumb">${escapeHtml(crumbParts.join(' › '))}</span>
                ${q.source ? `<span class="qb-meta-sep">·</span><span class="qb-zoom-crumb">${escapeHtml(q.source)}</span>` : ''}
              </div>
              <div class="qb-zoom-meta-right">
                <button type="button" class="qb-cart-pick-btn ${inBasket ? 'is-in' : ''}" id="btnQbZoomCart" aria-pressed="${inBasket}">
                  ${
                    inBasket
                      ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span>Trong giỏ #${basketPos}</span>`
                      : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span>Vào giỏ đề</span>`
                  }
                </button>
                <button type="button" class="qb-vtog qb-zoom-star-btn ${isStarred ? 'is-starred' : ''}" id="btnQbZoomStar" aria-pressed="${isStarred}">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="${isStarred ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                  <span>${isStarred ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
                </button>
                <button type="button" class="qb-vtog ${zoomShowLatex ? 'active' : ''}" id="btnQbZoomMode">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                  <span>${zoomShowLatex ? 'Xem đẹp' : 'Mã LaTeX'}</span>
                </button>
              </div>
            </div>
            <div class="qb-zoom-canvas">
              ${renderZoomContentHtml(q)}
            </div>
          `;

          wrap.querySelector('#btnQbZoomCart')?.addEventListener('click', () => {
            toggleQuestionInBasket(q.id);
            render();
            paint();
          });
          wrap.querySelector('#btnQbZoomStar')?.addEventListener('click', () => {
            toggleQuestionStar(q.id, () => paint());
          });
          wrap.querySelector('#btnQbZoomMode')?.addEventListener('click', () => {
            zoomShowLatex = !zoomShowLatex;
            paint();
          });

          if (!zoomShowLatex) {
            renderMath?.(wrap);
          }
          const modalBodyEl = m.querySelector('.modal-body');
          if (modalBodyEl) modalBodyEl.scrollTop = 0;
        };

        const goPrev = () => {
          if (curIdx > 0) {
            curIdx--;
            paint();
          }
        };
        const goNext = () => {
          if (curIdx < list.length - 1) {
            curIdx++;
            paint();
          }
        };

        prevBtn?.addEventListener('click', goPrev);
        nextBtn?.addEventListener('click', goNext);

        editBtn?.addEventListener('click', () => {
          const q = list[curIdx];
          cleanupKey();
          if (q) openQuestionStudioModal(q);
        });

        copyBtn?.addEventListener('click', async () => {
          const q = list[curIdx];
          if (!q) return;
          try {
            await navigator.clipboard.writeText(upgradeDisplayMathStyle(q.latex || ''));
            const span = copyBtn.querySelector('span');
            if (span) {
              const orig = span.textContent;
              span.textContent = 'Đã copy ✓';
              setTimeout(() => {
                if (span.isConnected) span.textContent = orig;
              }, 1200);
            }
            showToast('Đã copy mã LaTeX câu hỏi!', 'success');
          } catch {
            showToast('Không thể copy tự động.', 'error');
          }
        });

        onKeyDown = (e) => {
          if (!document.getElementById('qbZoomWrap')) {
            cleanupKey();
            return;
          }
          const tag = (e.target && e.target.tagName) || '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goPrev();
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            goNext();
          }
        };
        document.addEventListener('keydown', onKeyDown);

        paint();
      },
    });
  }

  // =========================================================================
  // EVENT BINDING
  // =========================================================================
  function bindEvents(visible) {
    // Mobile tree drawer
    rootEl.querySelector('#btnQbOpenMobTree')?.addEventListener('click', () => {
      state.mobileTreeOpen = true;
      render();
    });
    rootEl.querySelector('#btnQbCloseMobTree')?.addEventListener('click', () => {
      state.mobileTreeOpen = false;
      render();
    });
    rootEl.querySelector('#qbMobBackdrop')?.addEventListener('click', () => {
      state.mobileTreeOpen = false;
      render();
    });

    // Grade tabs
    rootEl.querySelectorAll('[data-qb-grade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = btn.getAttribute('data-qb-grade');
        if (g === state.grade) return;
        state.grade = g;
        state.chapterId = 'all';
        state.lessonId = 'all';
        state.sourceFilter = 'all';
        state.sourceSearch = '';
        state.context = 'all';
        state.visibleLimit = 30;
        const firstCh = getMergedCurriculum(g).chapters[0]?.id;
        if (firstCh) state.expandedChapters.add(firstCh);
        render();
      });
    });

    // Sidebar mode switcher: Theo Nội dung | Theo Nguồn đề
    rootEl.querySelectorAll('[data-qb-sb-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-qb-sb-mode');
        if (mode === state.sidebarTab) return;
        state.sidebarTab = mode;
        if (mode === 'source') {
          state.chapterId = 'all';
          state.lessonId = 'all';
        } else {
          state.sourceFilter = 'all';
          state.sourceSearch = '';
        }
        state.visibleLimit = 30;
        render();
      });
    });

    const bindSourceListEvents = (scopeEl) => {
      if (!scopeEl) return;
      scopeEl.querySelectorAll('[data-qb-pick-src]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.sourceFilter = btn.getAttribute('data-qb-pick-src') || 'all';
          state.mobileTreeOpen = false;
          state.visibleLimit = 30;
          render();
        });
      });
    };
    bindSourceListEvents(rootEl.querySelector('#qbSidebarScroll'));

    rootEl.querySelector('#inpQbSourceSearch')?.addEventListener('input', (e) => {
      state.sourceSearch = e.target.value;
      const scrollEl = rootEl.querySelector('#qbSidebarScroll');
      if (scrollEl) {
        scrollEl.innerHTML = renderSourceTreeInnerHtml(buildSourceIndex(state.grade));
        bindSourceListEvents(scrollEl);
      }
    });

    rootEl.querySelector('[data-qb-select-all-grade]')?.addEventListener('click', () => {
      state.chapterId = 'all';
      state.lessonId = 'all';
      state.context = 'all';
      state.mobileTreeOpen = false;
      state.visibleLimit = 30;
      render();
    });

    rootEl.querySelectorAll('[data-qb-toggle-ch]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cid = btn.getAttribute('data-qb-toggle-ch');
        if (state.expandedChapters.has(cid)) state.expandedChapters.delete(cid);
        else state.expandedChapters.add(cid);
        render();
      });
    });

    rootEl.querySelectorAll('[data-qb-pick-ch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.getAttribute('data-qb-pick-ch');
        state.chapterId = cid;
        state.lessonId = 'all';
        state.context = 'all';
        state.expandedChapters.add(cid);
        state.visibleLimit = 30;
        render();
      });
    });

    rootEl.querySelectorAll('[data-qb-pick-ls]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lid = btn.getAttribute('data-qb-pick-ls');
        const cid = btn.getAttribute('data-qb-parent-ch');
        state.chapterId = cid;
        state.lessonId = lid;
        state.context = 'all';
        state.expandedChapters.add(cid);
        state.visibleLimit = 30;
        render();
      });
    });

    rootEl.querySelectorAll('[data-qb-pick-branch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.chapterId = btn.getAttribute('data-qb-branch-ch');
        state.lessonId = btn.getAttribute('data-qb-branch-ls');
        state.context = btn.getAttribute('data-qb-pick-branch');
        state.mobileTreeOpen = false;
        state.visibleLimit = 30;
        render();
      });
    });

    rootEl.querySelector('#btnQbManageNodes')?.addEventListener('click', openTreeEditorModal);
    rootEl.querySelector('#btnQbEditTreeTop')?.addEventListener('click', openTreeEditorModal);

    // Top action buttons
    rootEl.querySelector('#btnQbOpenBasketTop')?.addEventListener('click', openBasketModal);
    rootEl.querySelector('#btnQbNewQuestion')?.addEventListener('click', () => openQuestionStudioModal(null));
    rootEl.querySelector('#btnQbEmptyNew')?.addEventListener('click', () => openQuestionStudioModal(null));
    rootEl.querySelector('#btnQbBulkImport')?.addEventListener('click', openBulkImportModal);
    rootEl.querySelector('#btnQbEmptyBulk')?.addEventListener('click', openBulkImportModal);

    // Facet pills
    rootEl.querySelectorAll('[data-qb-qtype]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.qtype = btn.getAttribute('data-qb-qtype');
        state.visibleLimit = 30;
        render();
      });
    });
    rootEl.querySelectorAll('[data-qb-ctx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.context = btn.getAttribute('data-qb-ctx');
        state.visibleLimit = 30;
        render();
      });
    });
    rootEl.querySelectorAll('[data-qb-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lvId = btn.getAttribute('data-qb-level');
        if (lvId === 'all') {
          state.levels.clear();
        } else if (state.levels.has(lvId)) {
          state.levels.delete(lvId);
        } else {
          state.levels.add(lvId);
        }
        state.visibleLimit = 30;
        render();
      });
    });
    rootEl.querySelector('#btnQbStarredFilter')?.addEventListener('click', () => {
      state.starredOnly = !state.starredOnly;
      state.visibleLimit = 30;
      render();
    });
    rootEl.querySelectorAll('[data-qb-cols]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cols = Number(btn.getAttribute('data-qb-cols')) === 2 ? 2 : 1;
        if (cols === state.layoutCols) return;
        state.layoutCols = cols;
        try {
          localStorage.setItem('qb_layout_cols', String(cols));
        } catch {}
        render();
      });
    });

    let currentVisible = visible;

    const bindStreamCardEvents = (scopeEl) => {
      if (!scopeEl) return;
      scopeEl.querySelector('#btnQbEmptyNew')?.addEventListener('click', () => openQuestionStudioModal(null));
      scopeEl.querySelector('#btnQbEmptyBulk')?.addEventListener('click', openBulkImportModal);
      scopeEl.querySelector('#btnQbLoadMore')?.addEventListener('click', () => {
        state.visibleLimit += 30;
        render();
      });
      scopeEl.querySelectorAll('[data-qb-cart-toggle]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-qb-cart-toggle');
          toggleQuestionInBasket(id);
          render();
        });
      });
      scopeEl.querySelectorAll('[data-qb-select]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const id = cb.getAttribute('data-qb-select');
          if (cb.checked) {
            if (!state.basketIds.includes(id)) {
              state.basketIds.push(id);
              persistBasketIds();
            }
          } else {
            setBasketIds(state.basketIds.filter((x) => x !== id));
          }
          render();
        });
      });
      scopeEl.querySelectorAll('[data-qb-star]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-qb-star');
          if (id) toggleQuestionStar(id);
        });
      });
      scopeEl.querySelectorAll('[data-qb-zoom]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-qb-zoom');
          if (id) openQuestionZoomModal(id);
        });
      });
      scopeEl.querySelectorAll('[data-qb-jump-src]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const src = btn.getAttribute('data-qb-jump-src') || '';
          if (!src) return;
          state.sidebarTab = 'source';
          state.chapterId = 'all';
          state.lessonId = 'all';
          state.sourceFilter = src;
          state.visibleLimit = 30;
          render();
        });
      });
      scopeEl.querySelectorAll('[data-qb-toggle-sol]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-qb-toggle-sol');
          if (state.openSolutions.has(id)) state.openSolutions.delete(id);
          else state.openSolutions.add(id);
          render();
        });
      });
      scopeEl.querySelectorAll('[data-qb-toggle-tex]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-qb-toggle-tex');
          if (state.openLatexCards.has(id)) state.openLatexCards.delete(id);
          else state.openLatexCards.add(id);
          render();
        });
      });
      scopeEl.querySelectorAll('[data-qb-copy-tex]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-qb-copy-tex');
          const q = state.questions.find((x) => x.id === id);
          if (!q) return;
          try {
            await navigator.clipboard.writeText(upgradeDisplayMathStyle(q.latex || ''));
            showToast('Đã copy mã LaTeX câu hỏi!', 'success');
          } catch {
            showToast('Không thể copy tự động.', 'error');
          }
        });
      });
      scopeEl.querySelectorAll('[data-qb-cycle-level]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-qb-cycle-level');
          const q = state.questions.find((x) => x.id === id);
          if (!q) return;
          const curIdx = LEVEL_LIST.findIndex((l) => l.id === q.level);
          const nextLv = LEVEL_LIST[(curIdx + 1) % LEVEL_LIST.length];
          q.level = nextLv.id;
          render();
          try {
            await api.updateLatexBankQuestion(id, { level: nextLv.id });
          } catch (err) {
            showToast(err.message || 'Lỗi lưu mức độ.', 'error');
          }
        });
      });
      scopeEl.querySelectorAll('[data-qb-toggle-ctx]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-qb-toggle-ctx');
          const q = state.questions.find((x) => x.id === id);
          if (!q) return;
          const nextCtx = q.context === 'real' ? 'pure' : 'real';
          q.context = nextCtx;
          render();
          try {
            await api.updateLatexBankQuestion(id, { context: nextCtx });
          } catch (err) {
            showToast(err.message || 'Lỗi lưu phân nhánh.', 'error');
          }
        });
      });
      scopeEl.querySelectorAll('[data-qb-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const q = state.questions.find((x) => x.id === btn.getAttribute('data-qb-edit'));
          if (q) openQuestionStudioModal(q);
        });
      });
      scopeEl.querySelectorAll('[data-qb-delete]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-qb-delete');
          try {
            await api.deleteLatexBankQuestion(id);
            state.questions = state.questions.filter((x) => x.id !== id);
            setBasketIds(state.basketIds.filter((x) => x !== id));
            render();
            showToast('Đã xóa câu hỏi khỏi Ngân hàng.', 'success');
          } catch (err) {
            showToast(err.message || 'Không thể xóa câu hỏi.', 'error');
          }
        });
      });
    };

    // Search (non-destructive stream update for Vietnamese IME)
    rootEl.querySelector('#inpQbSearch')?.addEventListener('input', (e) => {
      state.search = e.target.value;
      state.visibleLimit = 30;
      const filtered = getFilteredQuestions();
      currentVisible = filtered.slice(0, state.visibleLimit);
      const hasMore = filtered.length > currentVisible.length;
      const streamZone = rootEl.querySelector('#qbStreamZone');
      if (streamZone) {
        streamZone.innerHTML = renderStreamInnerHtml(filtered, currentVisible, hasMore);
        bindStreamCardEvents(streamZone);
        if (state.viewMode === 'pretty') renderMath?.(streamZone);
      }
      const countPill = rootEl.querySelector('#qbTotalCountPill');
      if (countPill) {
        countPill.textContent = `${filtered.length} câu`;
      }
      const selLblSpan = rootEl.querySelector('.qb-sel-all-lbl span:last-child');
      if (selLblSpan) {
        selLblSpan.textContent = `Chọn ${currentVisible.length} câu đang hiển thị`;
      }
    });

    // View toggles & Select All Visible
    rootEl.querySelector('#btnQbToggleAllSol')?.addEventListener('click', () => {
      state.expandAllSolutions = !state.expandAllSolutions;
      render();
    });
    rootEl.querySelector('#btnQbToggleViewMode')?.addEventListener('click', () => {
      state.viewMode = state.viewMode === 'pretty' ? 'latex' : 'pretty';
      render();
    });
    rootEl.querySelector('#chkQbSelectVisible')?.addEventListener('change', (e) => {
      const visIds = currentVisible.map((q) => q.id);
      if (e.target.checked) {
        const curSet = new Set(state.basketIds);
        visIds.forEach((id) => {
          if (!curSet.has(id)) state.basketIds.push(id);
        });
      } else {
        const rmSet = new Set(visIds);
        state.basketIds = state.basketIds.filter((id) => !rmSet.has(id));
      }
      render();
    });

    bindStreamCardEvents(rootEl.querySelector('#qbStreamZone'));

    // Selection dock actions (Giỏ đề)
    rootEl.querySelector('#btnQbOpenBasketDock')?.addEventListener('click', openBasketModal);
    rootEl.querySelector('#btnQbCopyBasketTex')?.addEventListener('click', () => copyBasketLatexToClipboard({ clearAfter: false }));
    rootEl.querySelector('#btnQbCopyClearBasket')?.addEventListener('click', () => copyBasketLatexToClipboard({ clearAfter: true }));
    rootEl.querySelector('#btnQbClearBasket')?.addEventListener('click', () => {
      setBasketIds([]);
      render();
    });
  }

  return {
    init: () => loadBank(false),
    refresh: () => loadBank(true),
  };
}
