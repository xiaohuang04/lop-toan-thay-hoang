import { escapeHtml, escapeAttr } from './exam-engine.js?v=20261127p';

const WEEKDAYS_MON_FIRST = [
  { dow: 1, short: 'T2', full: 'Thứ 2' },
  { dow: 2, short: 'T3', full: 'Thứ 3' },
  { dow: 3, short: 'T4', full: 'Thứ 4' },
  { dow: 4, short: 'T5', full: 'Thứ 5' },
  { dow: 5, short: 'T6', full: 'Thứ 6' },
  { dow: 6, short: 'T7', full: 'Thứ 7' },
  { dow: 0, short: 'CN', full: 'Chủ Nhật' },
];

const DOW_META = Object.fromEntries(WEEKDAYS_MON_FIRST.map((w) => [w.dow, w]));

const COLOR_PRESETS = [
  { id: 'blue', label: 'Xanh dương', dot: '#2563eb' },
  { id: 'emerald', label: 'Xanh lá', dot: '#059669' },
  { id: 'violet', label: 'Tím', dot: '#7c3aed' },
  { id: 'amber', label: 'Cam ấm', dot: '#ea580c' },
  { id: 'rose', label: 'Hồng san hô', dot: '#e11d48' },
  { id: 'slate', label: 'Xám thanh lịch', dot: '#64748b' },
];

const COLOR_MAP = Object.fromEntries(COLOR_PRESETS.map((c) => [c.id, c]));

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function getK12DefaultMonthKey(data) {
  const now = new Date();
  const curKey = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
  const months = data && typeof data === 'object' && data.months && typeof data.months === 'object' ? data.months : null;
  if (months) {
    if (Array.isArray(months[curKey]?.sessions) && months[curKey].sessions.length > 0) {
      return curKey;
    }
    const nonEmptyKeys = Object.keys(months)
      .filter((k) => /^\d{4}-\d{2}$/.test(k) && Array.isArray(months[k]?.sessions) && months[k].sessions.length > 0)
      .sort();
    if (nonEmptyKeys.length > 0) {
      return nonEmptyKeys[nonEmptyKeys.length - 1];
    }
  }
  return curKey;
}

function getTodayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function shiftMonthKey(monthKey, delta) {
  const [yStr, mStr] = String(monthKey || '2026-01').split('-');
  const d = new Date(Number(yStr) || 2026, (Number(mStr) || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

function formatMonthLabel(monthKey) {
  const [yStr, mStr] = String(monthKey || '2026-01').split('-');
  return `Tháng ${Number(mStr)}/${yStr}`;
}

function formatK12MultilineHtml(text) {
  return String(text || '')
    .split(/\s*\\\\\s*|\r?\n/)
    .map((part) => escapeHtml(part.trim()))
    .join('<br>');
}

function resolveColorId(rawColor, defaultColor) {
  const c = String(rawColor || '').trim().toLowerCase();
  if (c && c !== 'default' && COLOR_MAP[c]) return c;
  return COLOR_MAP[defaultColor] ? defaultColor : 'blue';
}

function normalizeK12Data(raw) {
  const base = raw && typeof raw === 'object' ? raw : {};
  const defaultColor = COLOR_MAP[base.defaultColor] ? base.defaultColor : 'blue';
  return {
    defaultColor,
    fixedSchedule: Array.isArray(base.fixedSchedule) ? base.fixedSchedule : [],
    months: base.months && typeof base.months === 'object' ? base.months : {},
  };
}

function cloneK12Data(raw) {
  return JSON.parse(JSON.stringify(normalizeK12Data(raw)));
}

function getMonthSessions(data, monthKey) {
  const m = data.months?.[monthKey];
  return m && Array.isArray(m.sessions) ? m.sessions : [];
}

function formatFixedScheduleSummary(fixedSchedule) {
  if (!Array.isArray(fixedSchedule) || fixedSchedule.length === 0) return 'Chưa đặt lịch cố định';
  const sorted = [...fixedSchedule].sort((a, b) => (a.dow === 0 ? 7 : a.dow) - (b.dow === 0 ? 7 : b.dow));
  return sorted
    .map((item) => {
      const lbl = DOW_META[Number(item.dow)]?.short || '';
      return item.time ? `${lbl} (${item.time})` : lbl;
    })
    .filter(Boolean)
    .join(' · ');
}

function buildCalendarCells(monthKey, todayIso) {
  const [yStr, mStr] = String(monthKey || '2026-01').split('-');
  const year = Number(yStr) || 2026;
  const month = Number(mStr) || 1;
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDow = new Date(year, month - 1, 1).getDay();
  const lead = firstDow === 0 ? 6 : firstDow - 1;

  const cells = [];
  for (let i = lead - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, -i);
    const iso = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    cells.push({
      outside: true,
      day: d.getDate(),
      month: d.getMonth() + 1,
      iso,
      dow: d.getDay(),
      isToday: iso === todayIso,
    });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${year}-${pad2(month)}-${pad2(day)}`;
    const dow = new Date(year, month - 1, day).getDay();
    cells.push({
      outside: false,
      day,
      month,
      iso,
      dow,
      isToday: iso === todayIso,
    });
  }
  let nextDay = 1;
  while (cells.length % 7 !== 0) {
    const d = new Date(year, month, nextDay++);
    const iso = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    cells.push({
      outside: true,
      day: d.getDate(),
      month: d.getMonth() + 1,
      iso,
      dow: d.getDay(),
      isToday: iso === todayIso,
    });
  }
  return { year, month, daysInMonth, cells };
}

export function renderK12ProgressAdminSection({ k12Progress, state }) {
  const data = normalizeK12Data(k12Progress);
  const monthKey = state.k12Month || getK12DefaultMonthKey(data);
  if (state.k12Month !== monthKey) state.k12Month = monthKey;

  const todayIso = getTodayIso();
  const currentMonthKey = todayIso.slice(0, 7);
  const isCurrentMonth = monthKey === currentMonthKey;

  const { cells } = buildCalendarCells(monthKey, todayIso);
  const prevMonthKey = shiftMonthKey(monthKey, -1);
  const nextMonthKey = shiftMonthKey(monthKey, 1);
  const visibleSessions = [
    ...getMonthSessions(data, prevMonthKey),
    ...getMonthSessions(data, monthKey),
    ...getMonthSessions(data, nextMonthKey),
  ];
  const defColorInfo = COLOR_MAP[data.defaultColor] || COLOR_PRESETS[0];

  const fixedByDow = new Map();
  data.fixedSchedule.forEach((item) => fixedByDow.set(Number(item.dow), item));

  const sessionsByDate = new Map();
  visibleSessions.forEach((s) => {
    if (!sessionsByDate.has(s.date)) sessionsByDate.set(s.date, []);
    sessionsByDate.get(s.date).push(s);
  });

  const gridHtml = cells
    .map((cell) => {
      const outsideCls = cell.outside ? 'is-outside' : '';
      const daySessions = sessionsByDate.get(cell.iso) || [];
      const fixedRule = fixedByDow.get(cell.dow) || null;
      const numHtml = `<span class="tut-day-num ${cell.isToday ? 'is-today-badge' : ''}">${cell.day}</span>`;
      const addBtnHtml = `
        <button type="button" class="k12-day-plus" data-k12-add-date="${escapeAttr(cell.iso)}" title="Thêm buổi ngày ${cell.day}/${cell.month}" aria-label="Thêm buổi ngày ${cell.day}/${cell.month}">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
        </button>
      `;

      // Single session — tint whole day tile (stays colored even if title is still blank)
      if (daySessions.length === 1) {
        const s = daySessions[0];
        const colId = resolveColorId(s.color, data.defaultColor);
        const showTime = Boolean(s.time) && !(fixedRule && fixedRule.time === s.time);
        const hasBody = Boolean(showTime || s.title || s.note);
        return `
          <div class="tut-day k12-day is-single k12-c-${colId} ${outsideCls} ${cell.isToday ? 'is-today' : ''}" draggable="true" data-k12-edit-sess="${escapeAttr(s.id)}" data-k12-sess-date="${escapeAttr(s.date)}">
            <div class="tut-day-top">
              ${numHtml}
              ${addBtnHtml}
            </div>
            ${
              hasBody
                ? `<div class="k12-single-body">
                    ${showTime ? `<div class="k12-time-txt">${formatK12MultilineHtml(s.time)}</div>` : ''}
                    ${s.title ? `<div class="k12-title-txt">${formatK12MultilineHtml(s.title)}</div>` : ''}
                    ${s.note ? `<div class="k12-note-txt">${formatK12MultilineHtml(s.note)}</div>` : ''}
                  </div>`
                : `<div class="k12-single-body is-blank"></div>`
            }
          </div>
        `;
      }

      // Multiple sessions stacked cleanly in one day
      if (daySessions.length > 1) {
        const subCardsHtml = daySessions
          .map((s) => {
            const colId = resolveColorId(s.color, data.defaultColor);
            const showTime = Boolean(s.time) && !(fixedRule && fixedRule.time === s.time);
            return `
              <div class="k12-sub-card k12-c-${colId}" draggable="true" data-k12-edit-sess="${escapeAttr(s.id)}" data-k12-sess-date="${escapeAttr(s.date)}">
                ${showTime ? `<div class="k12-time-txt">${formatK12MultilineHtml(s.time)}</div>` : ''}
                ${s.title ? `<div class="k12-title-txt">${formatK12MultilineHtml(s.title)}</div>` : ''}
                ${s.note ? `<div class="k12-note-txt">${formatK12MultilineHtml(s.note)}</div>` : ''}
              </div>
            `;
          })
          .join('');
        return `
          <div class="tut-day k12-day is-multi ${outsideCls} ${cell.isToday ? 'is-today' : ''}" data-k12-day-cell="${escapeAttr(cell.iso)}">
            <div class="tut-day-top">
              ${numHtml}
              ${addBtnHtml}
            </div>
            <div class="k12-multi-stack">${subCardsHtml}</div>
          </div>
        `;
      }

      // Empty day
      return `
        <div class="tut-day k12-day is-empty ${outsideCls} ${!cell.outside && fixedRule ? 'is-fixed-empty' : ''} ${cell.isToday ? 'is-today' : ''}" data-k12-add-date="${escapeAttr(cell.iso)}">
          <div class="tut-day-top">
            ${numHtml}
            ${addBtnHtml}
          </div>
          ${!cell.outside && fixedRule ? `<div class="k12-empty-cue">+ Ghi bài</div>` : ''}
        </div>
      `;
    })
    .join('');

  return `
    <div class="tut-wrap k12-wrap">
      <!-- TOP COMPACT CONTROL BAR -->
      <div class="tut-topbar k12-topbar">
        <div class="tut-student-zone">
          <div class="k12-head-row">
            <span class="k12-grade-badge">KHỐI 12</span>
            <h2 class="k12-head-title">Tiến độ giảng dạy</h2>
          </div>
          <div class="tut-sched-line">
            <span class="tut-sched-chip">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
              </svg>
              Lịch cố định: <strong>${escapeHtml(formatFixedScheduleSummary(data.fixedSchedule))}</strong>
            </span>
            <span class="k12-def-color-chip">
              <i style="background:${defColorInfo.dot};"></i>
              Màu chính: <strong>${escapeHtml(defColorInfo.label)}</strong>
            </span>
          </div>
        </div>

        <div class="k12-actions-zone">
          <button type="button" class="btn btn-secondary btn-sm" id="btnK12Settings">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
            Cài đặt lịch
          </button>
          <button type="button" class="btn btn-primary btn-sm" id="btnK12AddSession">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Thêm buổi dạy
          </button>
        </div>
      </div>

      <!-- MAIN LARGE MONTHLY CALENDAR (Unified with Học kèm) -->
      <div class="tut-cal-card k12-cal-card">
        <div class="tut-cal-head">
          <div class="tut-month-nav">
            <button type="button" class="tut-nav-btn" id="btnK12PrevMonth" title="Tháng trước" aria-label="Tháng trước">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
            </button>
            <label class="tut-month-title k12-month-pick-lbl" title="Chọn tháng">
              <span>${escapeHtml(formatMonthLabel(monthKey))}</span>
              <input type="month" id="inpK12MonthPick" value="${escapeAttr(monthKey)}" aria-label="Chọn tháng" />
            </label>
            <button type="button" class="tut-nav-btn" id="btnK12NextMonth" title="Tháng sau" aria-label="Tháng sau">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            </button>
            ${
              !isCurrentMonth
                ? `<button type="button" class="tut-today-btn" id="btnK12JumpToday">Tháng này</button>`
                : ''
            }
          </div>

          <div class="k12-cal-head-right">
            <div class="k12-history-group" role="group" aria-label="Hoàn tác và làm lại">
              <button
                type="button"
                class="k12-history-btn"
                id="btnK12Undo"
                title="Hoàn tác (Ctrl+Z)"
                aria-label="Hoàn tác"
                ${Array.isArray(state.k12UndoStack) && state.k12UndoStack.length > 0 ? '' : 'disabled'}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>
                </svg>
              </button>
              <button
                type="button"
                class="k12-history-btn"
                id="btnK12Redo"
                title="Làm lại (Ctrl+Y)"
                aria-label="Làm lại"
                ${Array.isArray(state.k12RedoStack) && state.k12RedoStack.length > 0 ? '' : 'disabled'}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M15 14l5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/>
                </svg>
              </button>
            </div>

            <button type="button" class="btn btn-secondary btn-sm k12-gen-month-btn" id="btnK12GenerateMonth">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                <line x1="12" y1="13" x2="12" y2="19"/><line x1="9" y1="16" x2="15" y2="16"/>
              </svg>
              Tạo buổi cố định tháng này
            </button>
          </div>
        </div>

        <div class="tut-cal-weekdays k12-cal-weekdays">
          ${WEEKDAYS_MON_FIRST.map((w) => {
            const rule = fixedByDow.get(w.dow);
            return `
              <div class="tut-cal-wday k12-cal-wday ${w.dow === 0 ? 'is-sun' : ''}">
                <span>${w.full}</span>
                ${rule?.time ? `<em class="k12-wday-time">(${escapeHtml(rule.time)})</em>` : ''}
              </div>
            `;
          }).join('')}
        </div>

        <div class="tut-cal-grid k12-cal-grid">
          ${gridHtml}
        </div>
      </div>
    </div>
  `;
}

export function bindK12ProgressAdminEvents({
  rootEl,
  k12Progress,
  state,
  onSaveK12Progress,
  onChangeView,
  openModal,
  closeModal,
  showToast,
}) {
  const data = normalizeK12Data(k12Progress);
  const monthKey = state.k12Month || getK12DefaultMonthKey(data);
  if (!Array.isArray(state.k12UndoStack)) state.k12UndoStack = [];
  if (!Array.isArray(state.k12RedoStack)) state.k12RedoStack = [];

  const MAX_HISTORY = 40;

  async function saveWithHistory(draft, successMsg) {
    if (state.k12HistoryBusy) return;
    state.k12HistoryBusy = true;
    const prevSnapshot = cloneK12Data(k12Progress);
    const prevRedo = [...state.k12RedoStack];
    state.k12UndoStack.push(prevSnapshot);
    if (state.k12UndoStack.length > MAX_HISTORY) state.k12UndoStack.shift();
    state.k12RedoStack = [];
    try {
      const ok = await onSaveK12Progress(draft, successMsg);
      if (ok === false) {
        state.k12UndoStack.pop();
        state.k12RedoStack = prevRedo;
      }
    } finally {
      state.k12HistoryBusy = false;
    }
  }

  async function performUndo() {
    if (state.k12HistoryBusy || !state.k12UndoStack.length) return;
    state.k12HistoryBusy = true;
    const prevSnapshot = state.k12UndoStack.pop();
    const curSnapshot = cloneK12Data(k12Progress);
    state.k12RedoStack.push(curSnapshot);
    if (state.k12RedoStack.length > MAX_HISTORY) state.k12RedoStack.shift();
    try {
      const ok = await onSaveK12Progress(prevSnapshot, 'Đã hoàn tác thay đổi.');
      if (ok === false) {
        state.k12RedoStack.pop();
        state.k12UndoStack.push(prevSnapshot);
      }
    } finally {
      state.k12HistoryBusy = false;
    }
  }

  async function performRedo() {
    if (state.k12HistoryBusy || !state.k12RedoStack.length) return;
    state.k12HistoryBusy = true;
    const nextSnapshot = state.k12RedoStack.pop();
    const curSnapshot = cloneK12Data(k12Progress);
    state.k12UndoStack.push(curSnapshot);
    if (state.k12UndoStack.length > MAX_HISTORY) state.k12UndoStack.shift();
    try {
      const ok = await onSaveK12Progress(nextSnapshot, 'Đã làm lại thay đổi.');
      if (ok === false) {
        state.k12UndoStack.pop();
        state.k12RedoStack.push(nextSnapshot);
      }
    } finally {
      state.k12HistoryBusy = false;
    }
  }

  function formatShortDateVN(iso) {
    const [, m, d] = String(iso || '').split('-');
    return d && m ? `${Number(d)}/${Number(m)}` : iso;
  }

  function findSessionLoc(draft, sid) {
    const months = draft.months && typeof draft.months === 'object' ? draft.months : {};
    for (const [mKey, mObj] of Object.entries(months)) {
      const list = Array.isArray(mObj?.sessions) ? mObj.sessions : [];
      const idx = list.findIndex((s) => s.id === sid);
      if (idx >= 0) return { mKey, list, idx, sess: list[idx] };
    }
    return null;
  }

  function ensureMonthObj(draft, mKey) {
    if (!draft.months || typeof draft.months !== 'object') draft.months = {};
    if (!draft.months[mKey] || typeof draft.months[mKey] !== 'object') {
      draft.months[mKey] = { sessions: [] };
    }
    if (!Array.isArray(draft.months[mKey].sessions)) draft.months[mKey].sessions = [];
    return draft.months[mKey];
  }

  // Always renders exactly 6 non-duplicate swatches.
  // When markDefault=true (session modal), the current default color stores value="default" and shows "(Mặc định)".
  function renderColorPickerSwatchesHtml(selectedVal, { markDefault = true, radioName = 'k12Color' } = {}) {
    const resolvedSel = resolveColorId(selectedVal, data.defaultColor);
    return `
      <div class="k12-cswatch-grid">
        ${COLOR_PRESETS.map((c) => {
          const isDef = markDefault && c.id === data.defaultColor;
          const radioVal = isDef ? 'default' : c.id;
          const checked = isDef
            ? selectedVal === 'default' || selectedVal === c.id || resolvedSel === c.id
            : selectedVal !== 'default' && resolvedSel === c.id;
          return `
            <label class="k12-cswatch ${checked ? 'is-picked' : ''}" title="${escapeAttr(c.label)}">
              <input type="radio" name="${escapeAttr(radioName)}" value="${escapeAttr(radioVal)}" ${checked ? 'checked' : ''} />
              <span class="k12-cswatch-dot" style="background:${c.dot};"></span>
              <span class="k12-cswatch-lbl">${escapeHtml(c.label)}${isDef ? ' (Mặc định)' : ''}</span>
            </label>
          `;
        }).join('')}
      </div>
    `;
  }

  function openSessionModal({ session = null, defaultDate = '' } = {}) {
    const isEdit = Boolean(session);
    const [yStr, mStr] = monthKey.split('-');
    const initDate = session?.date || defaultDate || `${yStr}-${mStr}-01`;
    const initTime = isEdit ? session.time || '' : '';
    const initTitle = isEdit ? session.title || '' : '';
    const initColor = isEdit ? session.color || 'default' : 'default';
    const initNote = isEdit ? session.note || '' : '';

    openModal({
      title: isEdit ? 'Chỉnh sửa buổi dạy Khối 12' : 'Thêm buổi dạy Khối 12',
      bodyHtml: `
        <form id="formK12Session" class="k12-modal-form">
          <div class="form-row-2">
            <div class="form-group">
              <label for="k12SessDate">Ngày dạy</label>
              <input id="k12SessDate" type="date" class="input-control" value="${escapeAttr(initDate)}" required />
            </div>
            <div class="form-group">
              <label for="k12SessTime">Khung giờ</label>
              <input id="k12SessTime" type="text" class="input-control" value="${escapeAttr(initTime)}" placeholder="VD: Sáng 9h-11h" maxlength="48" />
            </div>
          </div>

          <div class="form-group">
            <label for="k12SessTitle">Nội dung bài dạy</label>
            <input id="k12SessTitle" type="text" class="input-control" value="${escapeAttr(initTitle)}" placeholder="VD: Sửa Đề 17, Thi thử + Sửa..." maxlength="160" />
          </div>

          <div class="form-group">
            <label>Màu hiển thị trên lịch</label>
            ${renderColorPickerSwatchesHtml(initColor, { markDefault: true, radioName: 'k12SessColor' })}
          </div>

          <div class="form-group">
            <label for="k12SessNote">Ghi chú</label>
            <input id="k12SessNote" type="text" class="input-control" value="${escapeAttr(initNote)}" placeholder="Ghi chú ngắn..." maxlength="300" />
          </div>
        </form>
      `,
      footerHtml: `
        <div style="display:flex;justify-content:space-between;align-items:center;width:100%;gap:8px;">
          <div>
            ${isEdit ? `<button type="button" class="btn btn-danger-outline btn-sm" id="btnK12DeleteSess">Xóa buổi này</button>` : ''}
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-ghost" id="btnK12CancelSess">Hủy</button>
            <button type="button" class="btn btn-primary" id="btnK12SaveSess">${isEdit ? 'Lưu thay đổi' : 'Thêm vào lịch'}</button>
          </div>
        </div>
      `,
      onMount: (m) => {
        const timeInp = m.querySelector('#k12SessTime');
        const titleInp = m.querySelector('#k12SessTitle');

        m.querySelectorAll('input[name="k12SessColor"]').forEach((r) => {
          r.addEventListener('change', () => {
            m.querySelectorAll('.k12-cswatch').forEach((el) => {
              el.classList.toggle('is-picked', el.querySelector('input')?.checked);
            });
          });
        });

        m.querySelector('#btnK12CancelSess')?.addEventListener('click', closeModal);

        m.querySelector('#btnK12DeleteSess')?.addEventListener('click', async () => {
          const draft = cloneK12Data(k12Progress);
          const sessMonth = session?.date ? session.date.slice(0, 7) : monthKey;
          const mRec = ensureMonthObj(draft, sessMonth);
          mRec.sessions = mRec.sessions.filter((x) => x.id !== session.id);
          closeModal();
          await saveWithHistory(draft, 'Đã xóa buổi dạy khỏi lịch tháng.');
        });

        m.querySelector('#btnK12SaveSess')?.addEventListener('click', async () => {
          const dateVal = String(m.querySelector('#k12SessDate')?.value || '').trim();
          const timeVal = String(timeInp?.value || '').trim();
          const titleVal = String(titleInp?.value || '').trim();
          const colorVal = m.querySelector('input[name="k12SessColor"]:checked')?.value || 'default';
          const noteVal = String(m.querySelector('#k12SessNote')?.value || '').trim();

          if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
            showToast('Vui lòng chọn ngày dạy hợp lệ.', 'error');
            return;
          }

          const targetMonth = dateVal.slice(0, 7);
          const draft = cloneK12Data(k12Progress);
          if (isEdit && session.date && session.date.slice(0, 7) !== targetMonth) {
            const oldRec = ensureMonthObj(draft, session.date.slice(0, 7));
            oldRec.sessions = oldRec.sessions.filter((x) => x.id !== session.id);
          }
          const targetRec = ensureMonthObj(draft, targetMonth);
          const nextObj = {
            id: isEdit ? session.id : `k12s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            date: dateVal,
            title: titleVal,
            time: timeVal,
            color: colorVal,
            note: noteVal,
          };
          if (isEdit) {
            const idx = targetRec.sessions.findIndex((x) => x.id === session.id);
            if (idx >= 0) targetRec.sessions[idx] = nextObj;
            else targetRec.sessions.push(nextObj);
          } else {
            targetRec.sessions.push(nextObj);
          }
          const visibleMonths = new Set([shiftMonthKey(monthKey, -1), monthKey, shiftMonthKey(monthKey, 1)]);
          if (!visibleMonths.has(targetMonth)) {
            state.k12Month = targetMonth;
          }
          closeModal();
          await saveWithHistory(draft, isEdit ? 'Đã cập nhật buổi dạy.' : 'Đã thêm buổi dạy vào lịch Khối 12.');
        });
      },
    });
  }

  function openSettingsModal() {
    const fixedMap = new Map();
    data.fixedSchedule.forEach((f) => fixedMap.set(Number(f.dow), f));

    openModal({
      title: 'Cài đặt lịch Khối 12',
      bodyHtml: `
        <div class="k12-settings-body">
          <div class="k12-set-sec">
            <div class="k12-set-sec-title">Màu mặc định cho buổi chính</div>
            ${renderColorPickerSwatchesHtml(data.defaultColor, { markDefault: false, radioName: 'k12DefColor' })}
          </div>

          <div class="k12-set-sec">
            <div class="k12-set-sec-title">Lịch cố định hằng tuần</div>
            <div class="tut-dow-list">
              ${WEEKDAYS_MON_FIRST.map((w) => {
                const existing = fixedMap.get(w.dow);
                const checked = Boolean(existing);
                const fTime = existing?.time || '';
                return `
                  <div class="tut-dow-row ${checked ? 'is-on' : ''}" data-dow-row="${w.dow}">
                    <label class="tut-dow-check">
                      <input type="checkbox" class="chk-tut-dow" data-dow-on="${w.dow}" ${checked ? 'checked' : ''} />
                      <span class="tut-dow-name">${w.full}</span>
                    </label>
                    <input
                      type="text"
                      class="tut-time-input k12-dow-time-inp"
                      data-dow-time="${w.dow}"
                      value="${escapeAttr(fTime)}"
                      placeholder="Giờ (VD: Sáng 7h30)"
                      maxlength="40"
                      ${checked ? '' : 'disabled'}
                    />
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-ghost" id="btnK12SetCancel">Hủy</button>
        <button type="button" class="btn btn-primary" id="btnK12SetSave">Lưu cài đặt</button>
      `,
      onMount: (m) => {
        m.querySelectorAll('input[name="k12DefColor"]').forEach((r) => {
          r.addEventListener('change', () => {
            m.querySelectorAll('.k12-cswatch').forEach((el) => {
              el.classList.toggle('is-picked', el.querySelector('input')?.checked);
            });
          });
        });

        m.querySelectorAll('[data-dow-on]').forEach((cb) => {
          cb.addEventListener('change', () => {
            const dow = cb.getAttribute('data-dow-on');
            const row = m.querySelector(`[data-dow-row="${dow}"]`);
            row?.classList.toggle('is-on', cb.checked);
            const tInp = row?.querySelector('[data-dow-time]');
            if (tInp) tInp.disabled = !cb.checked;
          });
        });

        m.querySelector('#btnK12SetCancel')?.addEventListener('click', closeModal);
        m.querySelector('#btnK12SetSave')?.addEventListener('click', async () => {
          const draft = cloneK12Data(k12Progress);
          draft.defaultColor = m.querySelector('input[name="k12DefColor"]:checked')?.value || 'blue';
          const nextFixed = [];
          WEEKDAYS_MON_FIRST.forEach((w) => {
            const on = m.querySelector(`[data-dow-on="${w.dow}"]`)?.checked;
            if (!on) return;
            nextFixed.push({
              dow: w.dow,
              time: String(m.querySelector(`[data-dow-time="${w.dow}"]`)?.value || '').trim(),
            });
          });
          draft.fixedSchedule = nextFixed;
          closeModal();
          await saveWithHistory(draft, 'Đã lưu cài đặt lịch Khối 12.');
        });
      },
    });
  }

  // Month navigation
  rootEl.querySelector('#btnK12PrevMonth')?.addEventListener('click', () => {
    state.k12Month = shiftMonthKey(monthKey, -1);
    onChangeView();
  });
  rootEl.querySelector('#btnK12NextMonth')?.addEventListener('click', () => {
    state.k12Month = shiftMonthKey(monthKey, 1);
    onChangeView();
  });
  rootEl.querySelector('#btnK12JumpToday')?.addEventListener('click', () => {
    state.k12Month = getTodayIso().slice(0, 7);
    onChangeView();
  });
  rootEl.querySelector('#inpK12MonthPick')?.addEventListener('change', (e) => {
    const v = String(e.target.value || '').trim();
    if (/^\d{4}-\d{2}$/.test(v)) {
      state.k12Month = v;
      onChangeView();
    }
  });

  // Top action buttons
  rootEl.querySelector('#btnK12Settings')?.addEventListener('click', openSettingsModal);
  rootEl.querySelector('#btnK12AddSession')?.addEventListener('click', () => {
    const today = getTodayIso();
    const defaultDate = today.startsWith(`${monthKey}-`) ? today : `${monthKey}-01`;
    openSessionModal({ defaultDate });
  });

  // Generate fixed-schedule sessions for the active month (untitled sessions stay colored)
  rootEl.querySelector('#btnK12GenerateMonth')?.addEventListener('click', async () => {
    if (!data.fixedSchedule.length) {
      showToast('Hãy cài đặt lịch cố định trước khi tạo buổi cho tháng.', 'info');
      openSettingsModal();
      return;
    }
    const draft = cloneK12Data(k12Progress);
    const mRec = ensureMonthObj(draft, monthKey);
    const { year, month, daysInMonth } = buildCalendarCells(monthKey, getTodayIso());
    const fixedDows = new Set(draft.fixedSchedule.map((f) => Number(f.dow)));
    const existingDates = new Set(mRec.sessions.map((s) => s.date));

    let added = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${pad2(month)}-${pad2(day)}`;
      const dow = new Date(year, month - 1, day).getDay();
      if (!fixedDows.has(dow) || existingDates.has(iso)) continue;
      added += 1;
      mRec.sessions.push({
        id: `k12s-${monthKey}-${pad2(day)}-${Date.now().toString(36).slice(-4)}-${added}`,
        date: iso,
        title: '',
        time: '',
        color: 'default',
        note: '',
      });
    }
    if (added === 0) {
      showToast(`${formatMonthLabel(monthKey)} đã có đủ các buổi cố định.`, 'info');
      return;
    }
    await saveWithHistory(draft, `Đã tạo ${added} buổi cố định cho ${formatMonthLabel(monthKey)}.`);
  });

  // Undo & Redo buttons + keyboard shortcuts (Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z)
  rootEl.querySelector('#btnK12Undo')?.addEventListener('click', () => performUndo());
  rootEl.querySelector('#btnK12Redo')?.addEventListener('click', () => performRedo());

  if (window.__k12HistoryKeyHandler) {
    document.removeEventListener('keydown', window.__k12HistoryKeyHandler);
  }
  window.__k12HistoryKeyHandler = (e) => {
    if (!rootEl.querySelector('.k12-wrap')) return;
    const modalBackdrop = document.getElementById('modalBackdrop');
    if (modalBackdrop && !modalBackdrop.classList.contains('hidden')) return;
    const tag = String(document.activeElement?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = String(e.key || '').toLowerCase();
    if (k === 'z' && !e.shiftKey) {
      e.preventDefault();
      performUndo();
    } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
      e.preventDefault();
      performRedo();
    }
  };
  document.addEventListener('keydown', window.__k12HistoryKeyHandler);

  // Drag & Drop: drag one session onto another session to SWAP dates, or onto an empty day to MOVE
  let draggedSessId = null;
  let lastDragEndTs = 0;

  function clearDragVisuals() {
    rootEl.querySelectorAll('.is-dragging, .is-drop-swap, .is-drop-move').forEach((node) => {
      node.classList.remove('is-dragging', 'is-drop-swap', 'is-drop-move');
    });
  }

  async function handleReorderSessionOnto(srcId, dstId) {
    if (!srcId || !dstId || srcId === dstId) return;
    const draft = cloneK12Data(k12Progress);
    const monthsObj = draft.months && typeof draft.months === 'object' ? draft.months : {};

    // Collect every session across all months in chronological order (preserving intra-day order)
    const ordered = [];
    Object.keys(monthsObj)
      .sort()
      .forEach((mKey) => {
        const list = Array.isArray(monthsObj[mKey]?.sessions) ? monthsObj[mKey].sessions : [];
        list.forEach((sess, idx) => {
          ordered.push({ sess, date: String(sess?.date || ''), order: idx });
        });
      });

    ordered.sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order);

    const srcIdx = ordered.findIndex((e) => e.sess.id === srcId);
    const dstIdx = ordered.findIndex((e) => e.sess.id === dstId);
    if (srcIdx < 0 || dstIdx < 0 || srcIdx === dstIdx) return;

    const srcDate = ordered[srcIdx].sess.date;
    const dstDate = ordered[dstIdx].sess.date;
    const lo = Math.min(srcIdx, dstIdx);
    const hi = Math.max(srcIdx, dstIdx);

    // Keep the exact timeline date slots in [lo..hi], splice src to dst, and shift intermediate sessions to fill the gap
    const slotDates = ordered.slice(lo, hi + 1).map((e) => e.sess.date);
    const rangeSessions = ordered.slice(lo, hi + 1).map((e) => e.sess);
    const [movedSess] = rangeSessions.splice(srcIdx - lo, 1);
    rangeSessions.splice(dstIdx - lo, 0, movedSess);

    for (let k = 0; k < rangeSessions.length; k++) {
      rangeSessions[k].date = slotDates[k];
      ordered[lo + k].sess = rangeSessions[k];
    }

    // Rebuild month buckets cleanly from the updated chronological list
    Object.keys(monthsObj).forEach((mKey) => {
      if (monthsObj[mKey] && typeof monthsObj[mKey] === 'object') {
        monthsObj[mKey].sessions = [];
      }
    });
    ordered.forEach(({ sess }) => {
      const targetMonth = String(sess.date || '').slice(0, 7) || monthKey;
      ensureMonthObj(draft, targetMonth).sessions.push(sess);
    });

    const shiftedCount = hi - lo;
    const msg =
      srcDate === dstDate
        ? `Đã đổi thứ tự buổi ngày ${formatShortDateVN(srcDate)}.`
        : shiftedCount === 1
          ? `Đã đổi chỗ buổi ${formatShortDateVN(srcDate)} ↔ ${formatShortDateVN(dstDate)}.`
          : `Đã chèn buổi ${formatShortDateVN(srcDate)} vào ${formatShortDateVN(dstDate)} (dạt ${shiftedCount} buổi còn lại).`;
    await saveWithHistory(draft, msg);
  }

  async function handleMoveSessionToDate(srcId, targetIso) {
    if (!srcId || !/^\d{4}-\d{2}-\d{2}$/.test(targetIso)) return;
    const draft = cloneK12Data(k12Progress);
    const loc = findSessionLoc(draft, srcId);
    if (!loc || loc.sess.date === targetIso) return;

    const targetMonth = targetIso.slice(0, 7);
    const moved = { ...loc.sess, date: targetIso };
    loc.list.splice(loc.idx, 1);
    const dstRec = ensureMonthObj(draft, targetMonth);
    dstRec.sessions.push(moved);
    await saveWithHistory(draft, `Đã chuyển buổi sang ngày ${formatShortDateVN(targetIso)}.`);
  }

  rootEl.querySelectorAll('[data-k12-edit-sess][draggable="true"]').forEach((el) => {
    el.addEventListener('dragstart', (e) => {
      if (e.target && e.target.closest?.('.k12-day-plus')) {
        e.preventDefault();
        return;
      }
      e.stopPropagation();
      draggedSessId = el.getAttribute('data-k12-edit-sess');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', draggedSessId || '');
      }
      requestAnimationFrame(() => el.classList.add('is-dragging'));
    });

    el.addEventListener('dragend', () => {
      draggedSessId = null;
      lastDragEndTs = Date.now();
      clearDragVisuals();
    });

    el.addEventListener('dragover', (e) => {
      const targetId = el.getAttribute('data-k12-edit-sess');
      if (!draggedSessId || draggedSessId === targetId) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      if (!el.classList.contains('is-drop-swap')) {
        rootEl.querySelectorAll('.is-drop-swap, .is-drop-move').forEach((n) => {
          if (n !== el) n.classList.remove('is-drop-swap', 'is-drop-move');
        });
        el.classList.add('is-drop-swap');
      }
    });

    el.addEventListener('dragleave', (e) => {
      if (!el.contains(e.relatedTarget)) {
        el.classList.remove('is-drop-swap');
      }
    });

    el.addEventListener('drop', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const srcId = draggedSessId || e.dataTransfer?.getData('text/plain');
      const dstId = el.getAttribute('data-k12-edit-sess');
      clearDragVisuals();
      draggedSessId = null;
      lastDragEndTs = Date.now();
      if (srcId && dstId && srcId !== dstId) {
        await handleReorderSessionOnto(srcId, dstId);
      }
    });
  });

  // Drop onto empty day tile or multi-session day background -> MOVE session to that date
  rootEl.querySelectorAll('.k12-day.is-empty[data-k12-add-date], .k12-day.is-multi[data-k12-day-cell]').forEach((dayEl) => {
    const targetIso = dayEl.getAttribute('data-k12-add-date') || dayEl.getAttribute('data-k12-day-cell') || '';
    dayEl.addEventListener('dragover', (e) => {
      if (!draggedSessId || !targetIso) return;
      if (e.target && e.target.closest?.('[data-k12-edit-sess]')) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      if (!dayEl.classList.contains('is-drop-move')) {
        rootEl.querySelectorAll('.is-drop-swap, .is-drop-move').forEach((n) => {
          if (n !== dayEl) n.classList.remove('is-drop-swap', 'is-drop-move');
        });
        dayEl.classList.add('is-drop-move');
      }
    });

    dayEl.addEventListener('dragleave', (e) => {
      if (!dayEl.contains(e.relatedTarget)) {
        dayEl.classList.remove('is-drop-move');
      }
    });

    dayEl.addEventListener('drop', async (e) => {
      if (e.target && e.target.closest?.('[data-k12-edit-sess]')) return;
      e.preventDefault();
      const srcId = draggedSessId || e.dataTransfer?.getData('text/plain');
      clearDragVisuals();
      draggedSessId = null;
      lastDragEndTs = Date.now();
      if (srcId && targetIso) {
        await handleMoveSessionToDate(srcId, targetIso);
      }
    });
  });

  // Add session on specific date (+ button or empty day click)
  rootEl.querySelectorAll('[data-k12-add-date]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (Date.now() - lastDragEndTs < 250) return;
      e.stopPropagation();
      const iso = el.getAttribute('data-k12-add-date') || '';
      openSessionModal({ defaultDate: iso });
    });
  });

  // Click session tile or sub-card to edit (searches active + adjacent visible months)
  const visibleSearchSessions = [
    ...getMonthSessions(data, shiftMonthKey(monthKey, -1)),
    ...getMonthSessions(data, monthKey),
    ...getMonthSessions(data, shiftMonthKey(monthKey, 1)),
  ];
  rootEl.querySelectorAll('[data-k12-edit-sess]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (Date.now() - lastDragEndTs < 250) return;
      if (e.target.closest('[data-k12-add-date]')) return;
      e.stopPropagation();
      const sid = el.getAttribute('data-k12-edit-sess');
      const sess = visibleSearchSessions.find((x) => x.id === sid);
      if (sess) openSessionModal({ session: sess });
    });
  });
}
