/**
 * Core Exam Engine for EduLab 2025 (Bộ GD&ĐT 2025 Format)
 * - Official 3-part progressive scoring
 * - Exam shuffling & option key remapping
 * - Strict JSON exam validator/parser
 * - Deadline & formatting utilities
 */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, '&#39;');
}

function formatClientEnumLabel(opt, idx1) {
  const o = String(opt || '').trim();
  const mLbl = /label\s*=\s*(?:\{([^}]*)\}|([^,\]]+))/.exec(o);
  const spec = (mLbl ? mLbl[1] || mLbl[2] || o : o).trim();
  const alphaLo = String.fromCharCode(97 + ((idx1 - 1) % 26));
  const alphaHi = String.fromCharCode(65 + ((idx1 - 1) % 26));
  const arabic = String(idx1);
  if (!spec || /numeric/i.test(spec)) return `${arabic}.`;
  if (/\\(?:alph|Alph|arabic)\*/.test(spec)) {
    return (
      spec
        .replace(/\\alph\*/g, alphaLo)
        .replace(/\\Alph\*/g, alphaHi)
        .replace(/\\arabic\*/g, arabic)
        .replace(/\\(?:textbf|bfseries|itshape|emph)\b/g, '')
        .replace(/[{}]/g, '')
        .trim() || `${arabic}.`
    );
  }
  const clean = spec
    .replace(/\\(?:textbf|bfseries|itshape|emph)\b/g, '')
    .replace(/[{}]/g, '')
    .trim();
  if (/\ba\b|^\(?a[\)\.]/.test(clean)) return clean.replace('a', alphaLo);
  if (/\bA\b|^\(?A[\)\.]/.test(clean)) return clean.replace('A', alphaHi);
  if (/\b1\b|^\(?1[\)\.]/.test(clean)) return clean.replace('1', arabic);
  return `${arabic}.`;
}

/**
 * Upgrade any legacy saved \begin{listEX}...\end{listEX} blocks into clean enumerate-style HTML lists
 * and escape raw '<' / '>' inside math delimiters ($...$, $$...$$, \(...\), \[...\])
 * so browser innerHTML never mistakes '-3<x\le 3' for an unclosed HTML tag '<x...>'.
 */
export function sanitizeMathHtml(html) {
  if (typeof html !== 'string' || !html) return html;
  let s = html;

  // 1. Upgrade legacy saved \begin{listEX}...\end{listEX} into enumerate-style .tex-list
  if (s.includes('\\begin{listEX}')) {
    s = s.replace(
      /\\begin\{listEX\}(?:\[([^\]]*)\])?(?:\[([^\]]*)\])?([\s\S]*?)\\end\{listEX\}/g,
      (_, opt1, opt2, inner) => {
        let labelSpec = '';
        for (const cand of [opt1, opt2]) {
          const c = String(cand || '').trim();
          if (c && !/^\d+$/.test(c)) {
            labelSpec = c;
            break;
          }
        }
        const hasTexItem = /\\item\b/.test(inner);
        const rawParts = hasTexItem
          ? inner.split(/\\item\b/)
          : inner.split(/(?:<br\s*\/?>|\n)*\s*•\s*/);
        const items = [];
        let idx = 0;
        for (const rawPart of rawParts) {
          const seg = rawPart.replace(/^(?:<br\s*\/?>|\s)+|(?:<br\s*\/?>|\s)+$/gi, '').trim();
          if (!seg) continue;
          idx += 1;
          const mCustom = hasTexItem ? /^\[([^\]]+)\]\s*([\s\S]*)$/.exec(seg) : null;
          const lbl = mCustom ? mCustom[1].trim() : formatClientEnumLabel(labelSpec, idx);
          const body = mCustom ? mCustom[2].trim() : seg;
          items.push(
            `<div class="tex-list-item"><span class="tex-list-lbl">${lbl}</span><div class="tex-list-body">${body}</div></div>`
          );
        }
        if (!items.length) return '';
        return `<div class="tex-list is-enum">${items.join('')}</div>`;
      }
    );
  }

  const wrapTables = (str) => {
    if (!str || !str.includes('<table') || str.includes('q-table-wrap')) return str;
    return str.replace(/<table\b[^>]*class="[^"]*\bq-table\b[^"]*"[^>]*>[\s\S]*?<\/table>/gi, (tbl) => {
      return `<div class="q-table-wrap">${tbl}</div>`;
    });
  };

  // 2. Escape raw '<' and '>' inside math delimiters without touching real HTML tags outside math
  if (!((s.includes('<') || s.includes('>')) && (s.includes('$') || s.includes('\\(') || s.includes('\\[')))) {
    return wrapTables(s);
  }

  const htmlTagRe =
    /^<\/?(?:div|span|p|br|hr|strong|b|em|i|u|sub|sup|table|thead|tbody|tr|th|td|img|ul|ol|li|pre|code|figure|figcaption|svg|path|a|button|details|summary|h[1-6])\b[^>]*>/i;
  const blockCloseRe = /^<\/(?:div|td|tr|table|p|li|ul|ol)\b/i;

  let out = '';
  let i = 0;
  const n = s.length;

  while (i < n) {
    if (s[i] === '\\' && i + 1 < n && s[i + 1] === '$') {
      out += '\\$';
      i += 2;
      continue;
    }

    // Outside math: skip real HTML tags verbatim so '$' inside attributes / base64 URIs never triggers math mode
    if (s[i] === '<') {
      const mTag = htmlTagRe.exec(s.slice(i));
      if (mTag) {
        out += mTag[0];
        i += mTag[0].length;
        continue;
      }
    }

    // Display math $$...$$
    if (s.startsWith('$$', i)) {
      const close = s.indexOf('$$', i + 2);
      if (close !== -1) {
        const inner = s.slice(i + 2, close).replace(/</g, '&lt;').replace(/>/g, '&gt;');
        out += `$$${inner}$$`;
        i = close + 2;
        continue;
      }
    }

    // Inline math \(...\)
    if (s.startsWith('\\(', i)) {
      const close = s.indexOf('\\)', i + 2);
      if (close !== -1) {
        const inner = s.slice(i + 2, close).replace(/</g, '&lt;').replace(/>/g, '&gt;');
        out += `\\(${inner}\\)`;
        i = close + 2;
        continue;
      }
    }

    // Display math \[...\]
    if (s.startsWith('\\[', i)) {
      const close = s.indexOf('\\]', i + 2);
      if (close !== -1) {
        const inner = s.slice(i + 2, close).replace(/</g, '&lt;').replace(/>/g, '&gt;');
        out += `\\[${inner}\\]`;
        i = close + 2;
        continue;
      }
    }

    // Inline math $...$ (lookahead for matching closing '$' without crossing block-level HTML closing tags)
    if (s[i] === '$') {
      let j = i + 1;
      let close = -1;
      while (j < n) {
        if (s[j] === '\\' && j + 1 < n) {
          j += 2;
          continue;
        }
        if (s[j] === '<' && blockCloseRe.test(s.slice(j, j + 12))) {
          break;
        }
        if (s[j] === '$') {
          if (j > i + 1) close = j;
          break;
        }
        j += 1;
      }
      if (close !== -1) {
        const inner = s.slice(i + 1, close).replace(/</g, '&lt;').replace(/>/g, '&gt;');
        out += `$${inner}$`;
        i = close + 1;
        continue;
      }
    }

    out += s[i];
    i += 1;
  }

  return wrapTables(out);
}

/**
 * Truncate text/HTML containing LaTeX math ($...$, $$...$$, \(...\), \[...\])
 * WITHOUT ever slicing inside a math delimiter or splitting a word in half.
 * Returns plain text (HTML entities decoded) safe to pass to escapeHtml() + KaTeX.
 */
export function truncateMathSafe(raw, maxLen = 180) {
  let s = String(raw ?? '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return '';
  if (s.length <= maxLen) return s;

  // Tokenize into alternating plain text & atomic math segments
  const tokens = [];
  let i = 0;
  const n = s.length;
  let textBuf = '';

  const flushText = () => {
    if (textBuf) {
      tokens.push({ isMath: false, val: textBuf });
      textBuf = '';
    }
  };

  while (i < n) {
    if (s[i] === '\\' && i + 1 < n && s[i + 1] === '$') {
      textBuf += '\\$';
      i += 2;
      continue;
    }
    if (s.startsWith('$$', i)) {
      const close = s.indexOf('$$', i + 2);
      if (close !== -1) {
        flushText();
        tokens.push({ isMath: true, val: s.slice(i, close + 2) });
        i = close + 2;
        continue;
      }
    }
    if (s[i] === '$') {
      let j = i + 1;
      let close = -1;
      while (j < n) {
        if (s[j] === '\\' && j + 1 < n) {
          j += 2;
          continue;
        }
        if (s[j] === '$') {
          close = j;
          break;
        }
        j++;
      }
      if (close !== -1) {
        flushText();
        tokens.push({ isMath: true, val: s.slice(i, close + 1) });
        i = close + 1;
        continue;
      }
    }
    if (s.startsWith('\\(', i)) {
      const close = s.indexOf('\\)', i + 2);
      if (close !== -1) {
        flushText();
        tokens.push({ isMath: true, val: s.slice(i, close + 2) });
        i = close + 2;
        continue;
      }
    }
    if (s.startsWith('\\[', i)) {
      const close = s.indexOf('\\]', i + 2);
      if (close !== -1) {
        flushText();
        tokens.push({ isMath: true, val: s.slice(i, close + 2) });
        i = close + 2;
        continue;
      }
    }
    textBuf += s[i];
    i++;
  }
  flushText();

  // Accumulate visible budget (math expressions count gently by stripped command length)
  let out = '';
  let visLen = 0;
  let truncated = false;

  for (const tok of tokens) {
    if (tok.isMath) {
      const approxVis = Math.max(
        4,
        Math.min(
          42,
          tok.val
            .replace(/\\[a-zA-Z]+/g, 'x')
            .replace(/[{}$\\]/g, '')
            .trim().length
        )
      );
      if (visLen + approxVis <= maxLen + 24 || out.trim().length === 0) {
        out += tok.val;
        visLen += approxVis;
      } else {
        truncated = true;
        break;
      }
    } else {
      const remain = maxLen - visLen;
      if (tok.val.length <= remain) {
        out += tok.val;
        visLen += tok.val.length;
      } else {
        if (remain > 0) {
          let cut = tok.val.slice(0, remain);
          const lastSp = cut.lastIndexOf(' ');
          if (lastSp > 4) cut = cut.slice(0, lastSp);
          out += cut;
        }
        truncated = true;
        break;
      }
    }
  }

  out = out.trimEnd();
  return truncated ? `${out}…` : out;
}

export function formatScoreVN(n) {
  const num = Number(n) || 0;
  return num.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1').replace('.', ',');
}

export function formatTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

/**
 * Parse an ISO or datetime-local string into a Date object.
 * Naive strings without a timezone offset (e.g. '2026-11-27T19:30') are always
 * treated as Vietnam local time (UTC+7), matching the backend VN_TZ convention.
 */
export function parseVnDateTime(isoOrLocal) {
  const s = String(isoOrLocal || '').trim();
  if (!s) return null;
  const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(s);
  const normalized = !hasTz && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(s)
    ? `${s}+07:00`
    : s;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDateTimeVN(isoOrLocal) {
  if (!isoOrLocal) return 'Không giới hạn';
  const raw = String(isoOrLocal).trim();
  // Exact naive VN wall-clock string: display directly without browser TZ drift
  const naiveMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?$/);
  if (naiveMatch) {
    return `${naiveMatch[3]}/${naiveMatch[2]}/${naiveMatch[1]} ${naiveMatch[4]}:${naiveMatch[5]}`;
  }
  const d = parseVnDateTime(raw);
  if (!d) return String(isoOrLocal);
  // Shift to UTC+7 (Vietnam time) for consistent display across any device timezone
  const vn = new Date(d.getTime() + 7 * 3600000);
  const pad = (v) => String(v).padStart(2, '0');
  return `${pad(vn.getUTCDate())}/${pad(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()} ${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}`;
}

export function formatDateOnlyVN(isoOrStr) {
  if (!isoOrStr) return '';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(isoOrStr.trim())) return isoOrStr.trim();
  const m = String(isoOrStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  const d = new Date(isoOrStr);
  if (Number.isNaN(d.getTime())) return String(isoOrStr);
  const pad = (v) => String(v).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function splitIsoToVnDateTime(isoStr) {
  if (!isoStr) return { date: '', time: '' };
  const m = String(isoStr).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (m) {
    return { date: `${m[3]}/${m[2]}/${m[1]}`, time: `${m[4]}:${m[5]}` };
  }
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return { date: '', time: '' };
  const pad = (v) => String(v).padStart(2, '0');
  return {
    date: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

/**
 * Parse Vietnamese dd/mm/yyyy + HH:mm into local ISO YYYY-MM-DDTHH:MM
 * Returns '' if both empty, or throws Error if invalid format/date.
 */
export function parseVnDateTimeToIso(dateStr, timeStr = '23:59', fieldLabel = 'Thời gian') {
  const ds = String(dateStr || '').trim();
  const ts = String(timeStr || '').trim() || '00:00';
  if (!ds) return '';

  const dm = ds.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (!dm) {
    throw new Error(`${fieldLabel}: Vui lòng nhập ngày đúng định dạng dd/mm/yyyy (VD: 25/11/2026).`);
  }
  const day = Number(dm[1]);
  const month = Number(dm[2]);
  const year = Number(dm[3]);

  const tm = ts.match(/^(\d{1,2}):(\d{2})$/);
  if (!tm) {
    throw new Error(`${fieldLabel}: Vui lòng nhập giờ đúng định dạng HH:mm (VD: 23:59).`);
  }
  const hour = Number(tm[1]);
  const minute = Number(tm[2]);

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error(`${fieldLabel}: Ngày hoặc giờ không hợp lệ.`);
  }
  const check = new Date(year, month - 1, day, hour, minute);
  if (check.getFullYear() !== year || check.getMonth() !== month - 1 || check.getDate() !== day) {
    throw new Error(`${fieldLabel}: Ngày ${ds} không tồn tại trong lịch.`);
  }
  const pad = (v) => String(v).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}`;
}

export function parseVnDateOnlyToIso(dateStr, fieldLabel = 'Ngày sinh') {
  const ds = String(dateStr || '').trim();
  if (!ds) return '';
  const dm = ds.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (!dm) {
    throw new Error(`${fieldLabel}: Vui lòng nhập đúng định dạng dd/mm/yyyy (VD: 14/05/2008).`);
  }
  const day = Number(dm[1]);
  const month = Number(dm[2]);
  const year = Number(dm[3]);
  const check = new Date(year, month - 1, day);
  if (check.getFullYear() !== year || check.getMonth() !== month - 1 || check.getDate() !== day) {
    throw new Error(`${fieldLabel}: Ngày ${ds} không hợp lệ.`);
  }
  const pad = (v) => String(v).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function getDeadlineStatus(dueAt, openAt = '') {
  const now = Date.now();

  if (openAt) {
    const openDate = parseVnDateTime(openAt);
    if (openDate && now < openDate.getTime()) {
      const diffMin = Math.ceil((openDate.getTime() - now) / 60000);
      const diffHours = Math.floor(diffMin / 60);
      const diffDays = Math.floor(diffHours / 24);
      let label = `Mở sau ${Math.max(1, diffMin)} phút`;
      if (diffDays >= 1) label = `Mở sau ${diffDays} ngày ${diffHours % 24} giờ`;
      else if (diffHours >= 1) label = `Mở sau ${diffHours} giờ ${diffMin % 60} phút`;
      return { notOpen: true, expired: false, urgent: false, label };
    }
  }

  if (!dueAt) return { notOpen: false, expired: false, urgent: false, label: 'Đang mở' };
  const due = parseVnDateTime(dueAt);
  if (!due) return { notOpen: false, expired: false, urgent: false, label: String(dueAt) };
  const diffMs = due.getTime() - now;
  if (diffMs <= 0) {
    return { notOpen: false, expired: true, urgent: false, label: 'Quá hạn' };
  }
  const diffMin = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays >= 1) {
    return { notOpen: false, expired: false, urgent: diffDays <= 1, label: `Còn ${diffDays} ngày ${diffHours % 24} giờ` };
  }
  if (diffHours >= 1) {
    return { notOpen: false, expired: false, urgent: true, label: `Còn ${diffHours} giờ ${diffMin % 60} phút` };
  }
  return { notOpen: false, expired: false, urgent: true, label: `Còn ${Math.max(1, diffMin)} phút` };
}

export function defaultVnDateTime(daysFromNow = 5, timeStr = '23:59') {
  const d = new Date(Date.now() + daysFromNow * 86400000);
  const pad = (v) => String(v).padStart(2, '0');
  return {
    date: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
    time: timeStr,
  };
}

export function defaultDueAtInput(daysFromNow = 7) {
  const d = new Date(Date.now() + daysFromNow * 86400000);
  const pad = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T23:59`;
}

/**
 * Validate and normalize an imported JSON exam (or array of exams)
 */
export function parseImportedExams(rawText) {
  let data;
  try {
    data = JSON.parse(rawText);
  } catch (err) {
    throw new Error('File không đúng định dạng JSON hợp lệ: ' + err.message);
  }

  const list = Array.isArray(data) ? data : [data];
  const validated = [];

  for (const item of list) {
    if (!item || typeof item !== 'object') {
      throw new Error('Cấu trúc đề thi không hợp lệ.');
    }
    const part1 = Array.isArray(item.part1) ? item.part1 : [];
    const part2 = Array.isArray(item.part2) ? item.part2 : [];
    const part3 = Array.isArray(item.part3) ? item.part3 : [];

    if (part1.length + part2.length + part3.length === 0) {
      throw new Error('Đề thi phải có ít nhất 1 câu hỏi trong part1, part2 hoặc part3.');
    }

    const cleanP1 = part1.map((q, idx) => {
      if (!q.stem || !Array.isArray(q.options) || q.options.length < 2) {
        throw new Error(`Phần I - Câu ${idx + 1} thiếu đề bài hoặc danh sách đáp án (options).`);
      }
      const keys = ['A', 'B', 'C', 'D'];
      const options = q.options.slice(0, 4).map((opt, oi) =>
        typeof opt === 'string'
          ? { key: keys[oi], text: opt }
          : { key: String(opt.key || keys[oi]).toUpperCase(), text: String(opt.text ?? '') }
      );
      const ans = String(q.answer || 'A').trim().toUpperCase();
      return {
        id: q.id || `imp-p1-${idx + 1}-${Math.random().toString(36).slice(2, 5)}`,
        topic: q.topic || 'Phần I',
        stem: String(q.stem),
        figureHtml: q.figureHtml || '',
        options,
        answer: ans,
        explanation: q.explanation || '',
      };
    });

    const cleanP2 = part2.map((q, idx) => {
      if (!q.stem || !Array.isArray(q.statements) || q.statements.length !== 4) {
        throw new Error(`Phần II - Câu ${idx + 1} phải có đủ 4 mệnh đề a, b, c, d (statements).`);
      }
      const labels = ['a', 'b', 'c', 'd'];
      const statements = q.statements.map((st, si) => ({
        key: String(st.key || labels[si]).toLowerCase(),
        text: String(st.text ?? ''),
        answer: Boolean(st.answer),
      }));
      return {
        id: q.id || `imp-p2-${idx + 1}-${Math.random().toString(36).slice(2, 5)}`,
        topic: q.topic || 'Phần II',
        stem: String(q.stem),
        figureHtml: q.figureHtml || '',
        statements,
        explanation: q.explanation || '',
      };
    });

    const cleanP3 = part3.map((q, idx) => {
      if (!q.stem || q.answer === undefined || q.answer === null || String(q.answer).trim() === '') {
        throw new Error(`Phần III - Câu ${idx + 1} thiếu đề bài hoặc đáp án số (answer).`);
      }
      return {
        id: q.id || `imp-p3-${idx + 1}-${Math.random().toString(36).slice(2, 5)}`,
        topic: q.topic || 'Phần III',
        stem: String(q.stem),
        figureHtml: q.figureHtml || '',
        answer: String(q.answer).trim(),
        explanation: q.explanation || '',
      };
    });

    const scoring = {
      part1PerQuestion: Number(item.scoring?.part1PerQuestion) || 0.25,
      part2Progressive:
        Array.isArray(item.scoring?.part2Progressive) && item.scoring.part2Progressive.length === 5
          ? item.scoring.part2Progressive.map(Number)
          : [0, 0.1, 0.25, 0.5, 1.0],
      part3PerQuestion: Number(item.scoring?.part3PerQuestion) || 0.5,
    };

    validated.push({
      id: (item.id ? String(item.id) : 'custom') + '-' + Date.now().toString(36).slice(-4),
      title: String(item.title || 'Đề thi tự nạp (Chuẩn BGD 2025)'),
      subject: String(item.subject || 'Toán học 12'),
      code: String(item.code || 'CUSTOM'),
      durationMinutes: Math.max(1, Number(item.durationMinutes) || 90),
      description: String(
        item.description ||
          `Ngân hàng tự nạp gồm ${cleanP1.length} câu Phần I, ${cleanP2.length} câu Phần II, ${cleanP3.length} câu Phần III.`
      ),
      isBuiltin: false,
      scoring,
      part1: cleanP1,
      part2: cleanP2,
      part3: cleanP3,
    });
  }

  return validated;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function prepareExamInstance(exam, { shuffle = false } = {}) {
  const clone = structuredClone(exam);
  if (!shuffle) return clone;

  const keys = ['A', 'B', 'C', 'D'];
  clone.part1 = shuffleArray(clone.part1).map((q) => {
    const shuffledOpts = shuffleArray(q.options);
    let newAnswer = q.answer;
    const remapped = shuffledOpts.map((opt, idx) => {
      const nextKey = keys[idx] || opt.key;
      if (opt.key === q.answer) newAnswer = nextKey;
      return { ...opt, key: nextKey };
    });
    return { ...q, options: remapped, answer: newAnswer };
  });

  clone.part2 = shuffleArray(clone.part2);
  clone.part3 = shuffleArray(clone.part3);
  return clone;
}

export function normalizeShortAnswer(value) {
  if (value === null || value === undefined) return '';
  let s = String(value).trim().replace(/\s+/g, '');
  if (!s) return '';
  const numStr = s.replace(/,/g, '.');
  const parsed = Number(numStr);
  if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
    return String(parsed === 0 ? 0 : parsed);
  }
  return s.toLowerCase();
}

export function formatShortAnswerSlots(value) {
  const cleaned = String(value || '')
    .trim()
    .replace(/\./g, ',')
    .slice(0, 4);
  const slots = ['', '', '', ''];
  for (let i = 0; i < cleaned.length; i++) {
    slots[i] = cleaned[i];
  }
  return slots;
}

export function gradeExam(exam, answers) {
  const scoring = exam.scoring || {
    part1PerQuestion: 0.25,
    part2Progressive: [0, 0.1, 0.25, 0.5, 1.0],
    part3PerQuestion: 0.5,
  };

  let p1Score = 0;
  let p1Correct = 0;
  const p1Details = (exam.part1 || []).map((q) => {
    const userAns = answers?.part1?.[q.id] || null;
    const isCorrect = userAns === q.answer;
    const earned = isCorrect ? scoring.part1PerQuestion : 0;
    if (isCorrect) p1Correct++;
    p1Score += earned;
    return { id: q.id, userAns, correctAns: q.answer, isCorrect, earned, max: scoring.part1PerQuestion };
  });
  const p1Max = (exam.part1 || []).length * scoring.part1PerQuestion;

  let p2Score = 0;
  let p2FullCorrect = 0;
  let p2TotalStatementsRight = 0;
  const p2MaxPerQ = scoring.part2Progressive[4] ?? 1.0;

  const p2Details = (exam.part2 || []).map((q) => {
    const userMap = answers?.part2?.[q.id] || {};
    let rightCount = 0;
    const statementResults = q.statements.map((st) => {
      const uVal = userMap[st.key];
      const isRight = typeof uVal === 'boolean' && uVal === st.answer;
      if (isRight) rightCount++;
      return {
        key: st.key,
        userVal: typeof uVal === 'boolean' ? uVal : null,
        correctVal: st.answer,
        isRight,
      };
    });
    const earned = scoring.part2Progressive[rightCount] ?? 0;
    p2Score += earned;
    p2TotalStatementsRight += rightCount;
    if (rightCount === 4) p2FullCorrect++;
    return { id: q.id, rightCount, earned, max: p2MaxPerQ, statementResults };
  });
  const p2Max = (exam.part2 || []).length * p2MaxPerQ;

  let p3Score = 0;
  let p3Correct = 0;
  const p3Details = (exam.part3 || []).map((q) => {
    const rawUser = answers?.part3?.[q.id] || '';
    const isCorrect =
      rawUser.trim() !== '' && normalizeShortAnswer(rawUser) === normalizeShortAnswer(q.answer);
    const earned = isCorrect ? scoring.part3PerQuestion : 0;
    if (isCorrect) p3Correct++;
    p3Score += earned;
    return { id: q.id, userAns: rawUser, correctAns: q.answer, isCorrect, earned, max: scoring.part3PerQuestion };
  });
  const p3Max = (exam.part3 || []).length * scoring.part3PerQuestion;

  const p4List = Array.isArray(exam.part4) ? exam.part4 : [];
  const defaultP4PerQ = Number(scoring.part4PerQuestion) || 1.0;
  const p4Details = p4List.map((q) => {
    const qMax = Number(q.maxPoints) > 0 ? Number(q.maxPoints) : defaultP4PerQ;
    return {
      id: q.id,
      percent: 0,
      earned: 0,
      max: qMax,
      studentSummary: '',
      feedback: '',
    };
  });
  const p4Max = p4Details.reduce((acc, d) => acc + d.max, 0);

  const round2 = (n) => Math.round(n * 100) / 100;
  const totalScore = round2(p1Score + p2Score + p3Score);
  const maxScore = round2(p1Max + p2Max + p3Max + p4Max);

  return {
    totalScore,
    maxScore,
    percent: maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0,
    part1: { score: round2(p1Score), max: round2(p1Max), correct: p1Correct, total: (exam.part1 || []).length, details: p1Details },
    part2: {
      score: round2(p2Score),
      max: round2(p2Max),
      fullCorrect: p2FullCorrect,
      totalStatementsRight: p2TotalStatementsRight,
      totalStatements: (exam.part2 || []).length * 4,
      total: (exam.part2 || []).length,
      details: p2Details,
    },
    part3: { score: round2(p3Score), max: round2(p3Max), correct: p3Correct, total: (exam.part3 || []).length, details: p3Details },
    part4: {
      score: 0,
      max: round2(p4Max),
      total: p4List.length,
      gradedByAi: false,
      modelUsed: '',
      status: p4List.length > 0 ? (answers?.part4Image ? 'pending_ai' : 'no_image') : 'none',
      details: p4Details,
    },
  };
}
