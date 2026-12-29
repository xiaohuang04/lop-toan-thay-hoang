import { escapeHtml, escapeAttr } from './exam-engine.js?v=20261127p';

const WEEKDAYS_MON_FIRST = [
  { dow: 1, short: 'T2', full: 'Thứ 2' },
  { dow: 2, short: 'T3', full: 'Thứ 3' },
  { dow: 3, short: 'T4', full: 'Thứ 4' },
  { dow: 4, short: 'T5', full: 'Thứ 5' },
  { dow: 5, short: 'T6', full: 'Thứ 6' },
  { dow: 6, short: 'T7', full: 'Thứ 7' },
  { dow: 0, short: 'CN', full: 'Chủ nhật' },
];

const DOW_META = Object.fromEntries(WEEKDAYS_MON_FIRST.map((w) => [w.dow, w]));

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function getTutoringCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

export function getTutoringTodayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function shiftMonthKey(monthKey, delta) {
  const [yStr, mStr] = String(monthKey || getTutoringCurrentMonthKey()).split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

function formatMonthLabel(monthKey) {
  const [yStr, mStr] = String(monthKey || getTutoringCurrentMonthKey()).split('-');
  return `Tháng ${Number(mStr)}/${yStr}`;
}

function parseIsoDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function formatIsoToVN(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return iso || '';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function formatIsoShortDayMonth(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return iso || '';
  const d = parseIsoDate(iso);
  const dowLbl = d ? DOW_META[d.getDay()]?.short || '' : '';
  return `${dowLbl}, ${m[3]}/${m[2]}`;
}

function formatIsoFullVN(iso) {
  const d = parseIsoDate(iso);
  if (!d) return iso || '';
  const dowFull = DOW_META[d.getDay()]?.full || '';
  return `${dowFull}, ${formatIsoToVN(iso)}`;
}

function formatScheduleSummary(weeklySchedule = []) {
  if (!Array.isArray(weeklySchedule) || weeklySchedule.length === 0) return 'Chưa đặt lịch cố định';
  const sorted = [...weeklySchedule].sort((a, b) => (a.dow === 0 ? 7 : a.dow) - (b.dow === 0 ? 7 : b.dow));
  const uniqueTimes = [...new Set(sorted.map((s) => s.time || '19:30'))];
  if (uniqueTimes.length === 1) {
    const days = sorted.map((s) => DOW_META[s.dow]?.short || '').join(', ');
    return `${days} • ${uniqueTimes[0]}`;
  }
  return sorted.map((s) => `${DOW_META[s.dow]?.short || ''} ${s.time || '19:30'}`).join(' · ');
}

function normalizeTutoringData(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.students)) {
    return { students: [] };
  }
  return raw;
}

function cloneTutoringData(raw) {
  return JSON.parse(JSON.stringify(normalizeTutoringData(raw)));
}

function computeTutoringMonthData(student, monthKey, todayIso) {
  const [yStr, mStr] = String(monthKey).split('-');
  const year = Number(yStr);
  const month = Number(mStr); // 1..12
  const daysInMonth = new Date(year, month, 0).getDate();
  const currentMonthKey = todayIso.slice(0, 7);

  let cutoffIso = '';
  let monthRel = 'current';
  if (monthKey === currentMonthKey) {
    cutoffIso = todayIso;
    monthRel = 'current';
  } else if (monthKey < currentMonthKey) {
    cutoffIso = `${monthKey}-${pad2(daysInMonth)}`;
    monthRel = 'past';
  } else {
    cutoffIso = '';
    monthRel = 'future';
  }

  const schedByDow = new Map();
  (student?.weeklySchedule || []).forEach((s) => {
    schedByDow.set(Number(s.dow), s.time || '19:30');
  });

  const absSet = new Set(student?.absences || []);
  const makeupsByDate = new Map();
  const makeupsInMonth = [];
  (student?.makeups || []).forEach((mk) => {
    if (!mk || !mk.date) return;
    if (!makeupsByDate.has(mk.date)) makeupsByDate.set(mk.date, []);
    makeupsByDate.get(mk.date).push(mk);
    if (mk.date.startsWith(`${monthKey}-`)) {
      makeupsInMonth.push(mk);
    }
  });

  let expectedSoFar = 0;
  let attendedRegularSoFar = 0;
  let attendedMakeupsSoFar = 0;
  let totalMonthFixed = 0;
  let absentCountInMonth = 0;
  let upcomingMakeupsInMonth = 0;

  const fixedSessionsInMonth = [];
  const dayInfoMap = new Map();

  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${year}-${pad2(month)}-${pad2(day)}`;
    const dow = new Date(year, month - 1, day).getDay();
    const fixedTime = schedByDow.has(dow) ? schedByDow.get(dow) : null;
    const isAbsent = Boolean(fixedTime && absSet.has(iso));
    const isElapsed = Boolean(cutoffIso && iso <= cutoffIso);
    const makeups = makeupsByDate.get(iso) || [];

    if (fixedTime) {
      totalMonthFixed += 1;
      if (isAbsent) absentCountInMonth += 1;
      if (isElapsed) {
        expectedSoFar += 1;
        if (!isAbsent) attendedRegularSoFar += 1;
      }
      fixedSessionsInMonth.push({
        iso,
        dow,
        time: fixedTime,
        isAbsent,
        isElapsed,
        isToday: iso === todayIso,
      });
    }

    dayInfoMap.set(iso, {
      iso,
      day,
      dow,
      fixedTime,
      isAbsent,
      isElapsed,
      isToday: iso === todayIso,
      makeups,
    });
  }

  makeupsInMonth.forEach((mk) => {
    if (cutoffIso && mk.date <= cutoffIso) {
      attendedMakeupsSoFar += 1;
    } else {
      upcomingMakeupsInMonth += 1;
    }
  });

  const attendedSoFar = attendedRegularSoFar + attendedMakeupsSoFar;

  // Build Monday-first calendar grid cells
  const firstDow = new Date(year, month - 1, 1).getDay(); // 0=Sun..6=Sat
  const leadingEmpty = firstDow === 0 ? 6 : firstDow - 1;
  const totalCells = Math.ceil((leadingEmpty + daysInMonth) / 7) * 7;
  const cells = [];

  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - leadingEmpty + 1;
    if (dayNum < 1 || dayNum > daysInMonth) {
      const d = new Date(year, month - 1, dayNum);
      const iso = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
      const dow = d.getDay();
      const fixedTime = schedByDow.has(dow) ? schedByDow.get(dow) : null;
      const isAbsent = Boolean(fixedTime && absSet.has(iso));
      const isElapsed = iso <= todayIso;
      const makeups = makeupsByDate.get(iso) || [];
      cells.push({
        outside: true,
        iso,
        day: d.getDate(),
        dow,
        fixedTime,
        isAbsent,
        isElapsed,
        isToday: iso === todayIso,
        makeups,
      });
    } else {
      const iso = `${year}-${pad2(month)}-${pad2(dayNum)}`;
      cells.push({
        outside: false,
        ...dayInfoMap.get(iso),
      });
    }
  }

  return {
    monthKey,
    monthRel,
    todayIso,
    expectedSoFar,
    attendedSoFar,
    attendedRegularSoFar,
    attendedMakeupsSoFar,
    totalMonthFixed,
    absentCountInMonth,
    totalMakeupsInMonth: makeupsInMonth.length,
    upcomingMakeupsInMonth,
    makeupsInMonth,
    fixedSessionsInMonth,
    dayInfoMap,
    cells,
  };
}

function getRatioTone(attended, expected) {
  if (expected === 0) return 'neutral';
  if (attended >= expected) return 'good';
  if (expected - attended === 1) return 'warn';
  return 'behind';
}

export function renderTutoringAdminSection({ tutoring, state }) {
  const data = normalizeTutoringData(tutoring);
  const students = data.students;
  const monthKey = state.tutoringMonth || getTutoringCurrentMonthKey();
  const todayIso = getTutoringTodayIso();

  let selectedId = state.tutoringStudentId || '';
  if (!students.some((s) => s.id === selectedId)) {
    selectedId = students[0]?.id || '';
    state.tutoringStudentId = selectedId;
  }
  const activeStudent = students.find((s) => s.id === selectedId) || null;

  if (!activeStudent) {
    return `
      <div class="tut-wrap">
        <div class="tut-empty-card">
          <div class="tut-empty-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
              <path d="M9 16l2 2 4-4"/>
            </svg>
          </div>
          <h3>Chưa có học sinh học kèm</h3>
          <p>Thêm học sinh kèm lịch học cố định hằng tuần để theo dõi số buổi đã học, báo nghỉ và xếp buổi bù trực quan trên lịch tháng.</p>
          <button type="button" class="btn btn-primary" id="btnTutAddStudent">
            + Thêm học sinh học kèm
          </button>
        </div>
      </div>
    `;
  }

  const stats = computeTutoringMonthData(activeStudent, monthKey, todayIso);
  const tone = getRatioTone(stats.attendedSoFar, stats.expectedSoFar);
  const ratioSubLabel =
    stats.monthRel === 'current'
      ? 'tính đến hôm nay'
      : stats.monthRel === 'past'
        ? 'tổng kết tháng'
        : 'tháng sắp tới';

  const currentMonthKey = todayIso.slice(0, 7);
  const isCurrentMonth = monthKey === currentMonthKey;

  const makeupBrief =
    stats.makeupsInMonth.length > 0
      ? stats.makeupsInMonth
          .map((m) => `${formatIsoShortDayMonth(m.date)} ${m.time}`)
          .join(' · ')
      : '';

  return `
    <div class="tut-wrap">
      <!-- TOP COMPACT CONTROL BAR -->
      <div class="tut-topbar">
        <div class="tut-student-zone">
          <div class="tut-student-picker-row">
            <select id="selTutStudent" class="tut-student-select" title="Chọn học sinh học kèm" aria-label="Chọn học sinh học kèm">
              ${students
                .map(
                  (s) =>
                    `<option value="${escapeAttr(s.id)}" ${s.id === activeStudent.id ? 'selected' : ''}>${escapeHtml(s.name)}${s.grade ? ` (${escapeHtml(s.grade)})` : ''}</option>`
                )
                .join('')}
            </select>
            <div class="tut-student-icon-actions">
              <button type="button" class="tut-icon-btn" id="btnTutAddStudent" title="Thêm học sinh học kèm" aria-label="Thêm học sinh học kèm">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
              </button>
              <button type="button" class="tut-icon-btn" id="btnTutEditStudent" title="Sửa tên & lịch cố định" aria-label="Sửa tên và lịch cố định">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>
                </svg>
              </button>
              <button type="button" class="tut-icon-btn is-danger" id="btnTutDeleteStudent" title="Xóa học sinh này" aria-label="Xóa học sinh này">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                  <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                </svg>
              </button>
            </div>
          </div>
          <div class="tut-sched-line">
            <span class="tut-sched-chip">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
              </svg>
              Lịch cố định: <strong>${escapeHtml(formatScheduleSummary(activeStudent.weeklySchedule))}</strong>
            </span>
            ${
              stats.absentCountInMonth > 0
                ? `<span class="tut-meta-chip is-absent">Nghỉ ${stats.absentCountInMonth} buổi</span>`
                : ''
            }
            ${
              makeupBrief
                ? `<span class="tut-meta-chip is-makeup">Bù: ${escapeHtml(makeupBrief)}</span>`
                : ''
            }
          </div>
        </div>

        <div class="tut-right-zone">
          <div class="tut-ratio-box is-${tone}" title="Số buổi thực tế đã học / Số buổi đúng ra phải học ${ratioSubLabel}">
            <div class="tut-ratio-value">${stats.attendedSoFar}<span class="tut-ratio-slash">/</span>${stats.expectedSoFar}</div>
            <div class="tut-ratio-meta">
              <span class="tut-ratio-lbl">buổi (${ratioSubLabel})</span>
              <span class="tut-ratio-sub">Tháng có ${stats.totalMonthFixed} buổi cố định</span>
            </div>
          </div>

          <div class="tut-primary-actions">
            <button type="button" class="btn tut-btn-absent" id="btnTutMarkAbsent">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                <line x1="9.5" y1="14" x2="14.5" y2="19"/><line x1="14.5" y1="14" x2="9.5" y2="19"/>
              </svg>
              Nghỉ học
            </button>
            <button type="button" class="btn tut-btn-makeup" id="btnTutAddMakeup">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              Buổi bù
            </button>
          </div>
        </div>
      </div>

      <!-- MAIN LARGE MONTHLY CALENDAR -->
      <div class="tut-cal-card">
        <div class="tut-cal-head">
          <div class="tut-month-nav">
            <button type="button" class="tut-nav-btn" id="btnTutPrevMonth" title="Tháng trước" aria-label="Tháng trước">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
            </button>
            <div class="tut-month-title">${escapeHtml(formatMonthLabel(monthKey))}</div>
            <button type="button" class="tut-nav-btn" id="btnTutNextMonth" title="Tháng sau" aria-label="Tháng sau">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            </button>
            ${
              !isCurrentMonth
                ? `<button type="button" class="tut-today-btn" id="btnTutJumpToday">Tháng này</button>`
                : ''
            }
          </div>

          <div class="tut-legend" aria-label="Chú thích màu lịch">
            <span class="tut-legend-item"><i class="tut-swatch is-attended"></i>Đã học</span>
            <span class="tut-legend-item"><i class="tut-swatch is-makeup"></i>Học bù</span>
            <span class="tut-legend-item"><i class="tut-swatch is-upcoming"></i>Sắp học</span>
            <span class="tut-legend-item"><i class="tut-swatch is-absent"></i>Nghỉ (không tô)</span>
          </div>
        </div>

        <div class="tut-cal-weekdays">
          ${WEEKDAYS_MON_FIRST.map(
            (w) => `<div class="tut-cal-wday ${w.dow === 0 ? 'is-sun' : ''}">${w.short}</div>`
          ).join('')}
        </div>

        <div class="tut-cal-grid">
          ${stats.cells.map((cell) => renderCalendarCell(cell)).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderCalendarCell(cell) {
  const hasFixed = Boolean(cell.fixedTime);
  const isAttendedFixed = hasFixed && !cell.isAbsent && cell.isElapsed;
  const isUpcomingFixed = hasFixed && !cell.isAbsent && !cell.isElapsed;
  const isAbsentFixed = hasFixed && cell.isAbsent;
  const makeups = cell.makeups || [];
  const hasMakeup = makeups.length > 0;

  // Fill color rule:
  // - Makeup day -> distinct makeup color (amber)
  // - Attended fixed day -> attended color (emerald)
  // - Absent day -> NO fill color at all (plain white!)
  // - Upcoming fixed day -> plain white with muted scheduled time
  const classes = ['tut-day'];
  if (cell.outside) classes.push('is-outside');
  if (cell.isToday) classes.push('is-today');
  if (hasMakeup) {
    classes.push('is-makeup');
    if (!cell.isElapsed) classes.push('is-makeup-upcoming');
  } else if (isAttendedFixed) {
    classes.push('is-attended');
  } else if (isAbsentFixed) {
    classes.push('is-absent-unfilled');
  } else if (isUpcomingFixed) {
    classes.push('is-upcoming');
  }

  const badges = [];
  if (isAttendedFixed) {
    badges.push(`
      <div class="tut-session-pill is-attended">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
        <span>${escapeHtml(cell.fixedTime)}</span>
      </div>
    `);
  } else if (isUpcomingFixed) {
    badges.push(`
      <div class="tut-session-pill is-upcoming">
        <span>${escapeHtml(cell.fixedTime)}</span>
      </div>
    `);
  } else if (isAbsentFixed && !hasMakeup) {
    // Keep cell completely uncolored (white), only faint struck-through time so teacher can still click to restore
    badges.push(`
      <div class="tut-session-pill is-absent-ghost" title="Đã báo nghỉ (bấm để khôi phục)">
        <span>${escapeHtml(cell.fixedTime)}</span>
      </div>
    `);
  }

  makeups.forEach((mk) => {
    badges.push(`
      <div class="tut-session-pill is-makeup">
        <span class="tut-mk-tag">Bù</span>
        <span>${escapeHtml(mk.time || '18:30')}</span>
      </div>
    `);
  });

  const tooltip = hasMakeup
    ? `Học bù ${makeups.map((m) => m.time).join(', ')} — bấm để sửa hoặc xóa`
    : isAttendedFixed
      ? `Đã học ${cell.fixedTime} — bấm để báo nghỉ hoặc thêm buổi bù`
      : isAbsentFixed
        ? `Đã nghỉ (${cell.fixedTime}) — bấm để khôi phục hoặc xếp bù`
        : isUpcomingFixed
          ? `Lịch cố định ${cell.fixedTime} — bấm để báo nghỉ`
          : 'Bấm để thêm buổi bù vào ngày này';

  return `
    <button type="button" class="${classes.join(' ')}" data-tut-date="${escapeAttr(cell.iso)}" title="${escapeAttr(tooltip)}">
      <div class="tut-day-top">
        <span class="tut-day-num ${cell.isToday ? 'is-today-badge' : ''}">${cell.day}</span>
        ${cell.isToday ? '<span class="tut-today-lbl">Hôm nay</span>' : ''}
      </div>
      <div class="tut-day-body">
        ${badges.join('')}
      </div>
    </button>
  `;
}

export function bindTutoringAdminEvents({ rootEl, tutoring, state, uiHelpers, onSaveTutoring, onReRender }) {
  const { openModal, closeModal, showToast } = uiHelpers;
  const data = normalizeTutoringData(tutoring);
  const students = data.students;
  const monthKey = state.tutoringMonth || getTutoringCurrentMonthKey();
  const todayIso = getTutoringTodayIso();
  const activeStudent = students.find((s) => s.id === state.tutoringStudentId) || students[0] || null;

  // Switch student
  rootEl.querySelector('#selTutStudent')?.addEventListener('change', (e) => {
    state.tutoringStudentId = e.target.value;
    onReRender();
  });

  // Month navigation
  rootEl.querySelector('#btnTutPrevMonth')?.addEventListener('click', () => {
    state.tutoringMonth = shiftMonthKey(monthKey, -1);
    onReRender();
  });
  rootEl.querySelector('#btnTutNextMonth')?.addEventListener('click', () => {
    state.tutoringMonth = shiftMonthKey(monthKey, 1);
    onReRender();
  });
  rootEl.querySelector('#btnTutJumpToday')?.addEventListener('click', () => {
    state.tutoringMonth = getTutoringCurrentMonthKey();
    onReRender();
  });

  // Add / Edit / Delete student
  rootEl.querySelector('#btnTutAddStudent')?.addEventListener('click', () => {
    openStudentModal(null);
  });
  rootEl.querySelector('#btnTutEditStudent')?.addEventListener('click', () => {
    if (activeStudent) openStudentModal(activeStudent);
  });
  rootEl.querySelector('#btnTutDeleteStudent')?.addEventListener('click', () => {
    if (!activeStudent) return;
    openModal({
      title: 'Xóa học sinh học kèm',
      bodyHtml: `<p style="margin:0;color:var(--text-secondary);">Xóa học sinh <strong>${escapeHtml(activeStudent.name)}</strong> khỏi danh sách học kèm? Toàn bộ lịch nghỉ và buổi bù của học sinh này cũng sẽ bị xóa.</p>`,
      footerHtml: `
        <button type="button" class="btn btn-ghost" id="btnCancelDelTut">Hủy</button>
        <button type="button" class="btn btn-danger" id="btnConfirmDelTut">Xóa học sinh</button>
      `,
      onMount: (modalEl) => {
        modalEl.querySelector('#btnCancelDelTut')?.addEventListener('click', closeModal);
        modalEl.querySelector('#btnConfirmDelTut')?.addEventListener('click', async () => {
          const next = cloneTutoringData(data);
          next.students = next.students.filter((s) => s.id !== activeStudent.id);
          state.tutoringStudentId = next.students[0]?.id || '';
          closeModal();
          await onSaveTutoring(next, `Đã xóa ${activeStudent.name}.`);
        });
      },
    });
  });

  // Primary action: Nghỉ học
  rootEl.querySelector('#btnTutMarkAbsent')?.addEventListener('click', () => {
    if (!activeStudent) return;
    openAbsentModal(activeStudent);
  });

  // Primary action: + Buổi bù
  rootEl.querySelector('#btnTutAddMakeup')?.addEventListener('click', () => {
    if (!activeStudent) return;
    openMakeupModal(activeStudent, todayIso);
  });

  // Direct click on any calendar day cell
  rootEl.querySelectorAll('.tut-day[data-tut-date]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!activeStudent) return;
      const iso = btn.dataset.tutDate;
      if (iso) openDayDetailModal(activeStudent, iso);
    });
  });

  // =========================================================
  // MODAL: ADD / EDIT TUTORING STUDENT & FIXED WEEKLY SCHEDULE
  // =========================================================
  function openStudentModal(existing) {
    const isEdit = Boolean(existing);
    const schedMap = new Map();
    if (isEdit) {
      (existing.weeklySchedule || []).forEach((s) => schedMap.set(Number(s.dow), s.time || '19:30'));
    } else {
      // Friendly default: T3, T5, T7 at 19:30
      schedMap.set(2, '19:30');
      schedMap.set(4, '19:30');
      schedMap.set(6, '19:30');
    }
    const defaultTime = (isEdit && existing.weeklySchedule?.[0]?.time) || '19:30';

    openModal({
      title: isEdit ? 'Sửa học sinh & lịch học cố định' : 'Thêm học sinh học kèm',
      bodyHtml: `
        <div class="tut-form-grid">
          <div class="form-group">
            <label for="inpTutName">Tên học sinh</label>
            <input id="inpTutName" class="input-control" type="text" value="${escapeAttr(existing?.name || '')}" placeholder="VD: Minh Khang" autocomplete="off" />
          </div>
          <div class="form-group">
            <label for="inpTutGrade">Lớp / Khối</label>
            <input id="inpTutGrade" class="input-control" type="text" value="${escapeAttr(existing?.grade || '')}" placeholder="VD: Lớp 12" autocomplete="off" />
          </div>
        </div>

        <div class="form-group" style="margin-top:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <label style="margin:0;">Lịch học cố định hằng tuần</label>
            <div style="display:flex;align-items:center;gap:6px;font-size:0.82rem;color:var(--text-secondary);">
              <span>Giờ chung:</span>
              <input id="inpTutDefaultTime" type="time" class="tut-time-mini" value="${escapeAttr(defaultTime)}" />
            </div>
          </div>
          <div class="tut-dow-list" id="tutDowList">
            ${WEEKDAYS_MON_FIRST.map((w) => {
              const checked = schedMap.has(w.dow);
              const tVal = schedMap.get(w.dow) || defaultTime;
              return `
                <div class="tut-dow-row ${checked ? 'is-on' : ''}" data-dow="${w.dow}">
                  <label class="tut-dow-check">
                    <input type="checkbox" class="chk-tut-dow" data-dow="${w.dow}" ${checked ? 'checked' : ''} />
                    <span class="tut-dow-name">${w.full}</span>
                  </label>
                  <input type="time" class="tut-time-input" data-dow-time="${w.dow}" value="${escapeAttr(tVal)}" ${checked ? '' : 'disabled'} />
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-ghost" id="btnCancelTutStudent">Hủy</button>
        <button type="button" class="btn btn-primary" id="btnSaveTutStudent">${isEdit ? 'Lưu thay đổi' : 'Thêm học sinh'}</button>
      `,
      onMount: (modalEl) => {
        const defaultTimeEl = modalEl.querySelector('#inpTutDefaultTime');
        modalEl.querySelectorAll('.chk-tut-dow').forEach((chk) => {
          chk.addEventListener('change', () => {
            const dow = chk.dataset.dow;
            const row = modalEl.querySelector(`.tut-dow-row[data-dow="${dow}"]`);
            const timeEl = modalEl.querySelector(`.tut-time-input[data-dow-time="${dow}"]`);
            row?.classList.toggle('is-on', chk.checked);
            if (timeEl) {
              timeEl.disabled = !chk.checked;
              if (chk.checked && !timeEl.value) {
                timeEl.value = defaultTimeEl?.value || '19:30';
              }
            }
          });
        });

        defaultTimeEl?.addEventListener('change', () => {
          const val = defaultTimeEl.value;
          if (!val) return;
          modalEl.querySelectorAll('.tut-time-input').forEach((inp) => {
            inp.value = val;
          });
        });

        modalEl.querySelector('#btnCancelTutStudent')?.addEventListener('click', closeModal);
        modalEl.querySelector('#btnSaveTutStudent')?.addEventListener('click', async () => {
          const name = (modalEl.querySelector('#inpTutName')?.value || '').trim();
          const grade = (modalEl.querySelector('#inpTutGrade')?.value || '').trim();
          if (!name) {
            showToast('Vui lòng nhập tên học sinh.', 'warning');
            modalEl.querySelector('#inpTutName')?.focus();
            return;
          }
          const weeklySchedule = [];
          modalEl.querySelectorAll('.chk-tut-dow').forEach((chk) => {
            if (!chk.checked) return;
            const dow = Number(chk.dataset.dow);
            const tVal = modalEl.querySelector(`.tut-time-input[data-dow-time="${dow}"]`)?.value || '19:30';
            weeklySchedule.push({ dow, time: tVal });
          });
          if (weeklySchedule.length === 0) {
            showToast('Vui lòng chọn ít nhất 1 buổi cố định trong tuần.', 'warning');
            return;
          }

          const next = cloneTutoringData(data);
          if (isEdit) {
            const target = next.students.find((s) => s.id === existing.id);
            if (target) {
              target.name = name;
              target.grade = grade;
              target.weeklySchedule = weeklySchedule;
            }
          } else {
            const newId = `tut-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
            next.students.push({
              id: newId,
              name,
              grade,
              weeklySchedule,
              absences: [],
              makeups: [],
              createdAt: new Date().toISOString(),
            });
            state.tutoringStudentId = newId;
          }
          closeModal();
          await onSaveTutoring(next, isEdit ? 'Đã cập nhật lịch học.' : `Đã thêm ${name}.`);
        });
      },
    });
  }

  // =========================================================
  // MODAL: NGHỈ HỌC (TODAY OR ANOTHER SCHEDULED SESSION + OPTIONAL MAKEUP)
  // =========================================================
  function openAbsentModal(student) {
    const stats = computeTutoringMonthData(student, monthKey, todayIso);
    const todayInfo = stats.dayInfoMap.get(todayIso);
    const todayHasFixed = Boolean(todayInfo && todayInfo.fixedTime);
    const todayAlreadyAbsent = Boolean(todayInfo && todayInfo.isAbsent);

    const selectableFixed = stats.fixedSessionsInMonth.filter((s) => !s.isAbsent);
    // Pick default "other" date: nearest session to today in this month
    let defaultOtherIso = '';
    if (selectableFixed.length > 0) {
      const sortedByNear = [...selectableFixed].sort(
        (a, b) => Math.abs(parseIsoDate(a.iso) - parseIsoDate(todayIso)) - Math.abs(parseIsoDate(b.iso) - parseIsoDate(todayIso))
      );
      defaultOtherIso = sortedByNear[0].iso;
    }

    const defaultMode = todayHasFixed && !todayAlreadyAbsent ? 'today' : 'other';

    openModal({
      title: `Báo nghỉ học — ${student.name}`,
      bodyHtml: `
        <div class="tut-absent-modes">
          <label class="tut-mode-card ${defaultMode === 'today' ? 'is-selected' : ''} ${!todayHasFixed || todayAlreadyAbsent ? 'is-disabled' : ''}">
            <input type="radio" name="tutAbsMode" value="today" ${defaultMode === 'today' ? 'checked' : ''} ${!todayHasFixed || todayAlreadyAbsent ? 'disabled' : ''} />
            <div>
              <div class="tut-mode-title">Nghỉ hôm nay (${formatIsoShortDayMonth(todayIso)})</div>
              <div class="tut-mode-sub">
                ${
                  todayAlreadyAbsent
                    ? 'Buổi hôm nay đã được đánh dấu nghỉ'
                    : todayHasFixed
                      ? `Lịch cố định hôm nay: ${escapeHtml(todayInfo.fixedTime)}`
                      : 'Hôm nay không có buổi cố định theo lịch'
                }
              </div>
            </div>
          </label>

          <label class="tut-mode-card ${defaultMode === 'other' ? 'is-selected' : ''}">
            <input type="radio" name="tutAbsMode" value="other" ${defaultMode === 'other' ? 'checked' : ''} />
            <div>
              <div class="tut-mode-title">Chọn buổi khác trong ${escapeHtml(formatMonthLabel(monthKey))}</div>
              <div class="tut-mode-sub">Chọn một buổi theo lịch cố định để đánh dấu nghỉ</div>
            </div>
          </label>
        </div>

        <div id="tutAbsOtherWrap" class="form-group" style="margin-top:12px;${defaultMode === 'other' ? '' : 'display:none;'}">
          <label for="selTutAbsDate">Buổi học cần báo nghỉ</label>
          ${
            selectableFixed.length > 0
              ? `<select id="selTutAbsDate" class="input-control">
                  ${selectableFixed
                    .map((s) => {
                      const tag = s.isToday ? 'Hôm nay' : s.isElapsed ? 'Đã qua' : 'Sắp tới';
                      return `<option value="${escapeAttr(s.iso)}" ${s.iso === defaultOtherIso ? 'selected' : ''}>${escapeHtml(formatIsoFullVN(s.iso))} • ${escapeHtml(s.time)} (${tag})</option>`;
                    })
                    .join('')}
                </select>`
              : `<div class="tut-inline-note">Tất cả các buổi cố định trong tháng này đã được báo nghỉ hoặc chưa đặt lịch.</div>`
          }
        </div>

        <div class="tut-inline-divider"></div>

        <label class="tut-makeup-toggle">
          <input type="checkbox" id="chkTutAbsWithMakeup" />
          <span>Xếp luôn buổi học bù cho buổi nghỉ này</span>
        </label>

        <div id="tutAbsMakeupFields" class="tut-form-grid" style="margin-top:10px;display:none;">
          <div class="form-group">
            <label for="inpTutAbsMkDate">Ngày học bù</label>
            <input id="inpTutAbsMkDate" class="input-control" type="date" value="${escapeAttr(todayIso)}" />
          </div>
          <div class="form-group">
            <label for="inpTutAbsMkTime">Giờ học bù</label>
            <input id="inpTutAbsMkTime" class="input-control" type="time" value="18:30" />
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-ghost" id="btnCancelTutAbs">Hủy</button>
        <button type="button" class="btn btn-primary" id="btnConfirmTutAbs">Xác nhận nghỉ</button>
      `,
      onMount: (modalEl) => {
        const modeRadios = modalEl.querySelectorAll('input[name="tutAbsMode"]');
        const otherWrap = modalEl.querySelector('#tutAbsOtherWrap');
        const updateModeUI = () => {
          const val = modalEl.querySelector('input[name="tutAbsMode"]:checked')?.value || 'other';
          if (otherWrap) otherWrap.style.display = val === 'other' ? '' : 'none';
          modalEl.querySelectorAll('.tut-mode-card').forEach((card) => {
            const radio = card.querySelector('input[type="radio"]');
            card.classList.toggle('is-selected', Boolean(radio?.checked));
          });
        };
        modeRadios.forEach((r) => r.addEventListener('change', updateModeUI));

        const chkMk = modalEl.querySelector('#chkTutAbsWithMakeup');
        const mkFields = modalEl.querySelector('#tutAbsMakeupFields');
        chkMk?.addEventListener('change', () => {
          if (mkFields) mkFields.style.display = chkMk.checked ? '' : 'none';
        });

        modalEl.querySelector('#btnCancelTutAbs')?.addEventListener('click', closeModal);
        modalEl.querySelector('#btnConfirmTutAbs')?.addEventListener('click', async () => {
          const mode = modalEl.querySelector('input[name="tutAbsMode"]:checked')?.value || 'other';
          const targetIso = mode === 'today' ? todayIso : modalEl.querySelector('#selTutAbsDate')?.value || '';
          if (!targetIso) {
            showToast('Không có buổi học nào để đánh dấu nghỉ.', 'warning');
            return;
          }

          const next = cloneTutoringData(data);
          const st = next.students.find((s) => s.id === student.id);
          if (!st) return;
          if (!st.absences.includes(targetIso)) {
            st.absences.push(targetIso);
            st.absences.sort();
          }

          let msg = `Đã báo nghỉ buổi ${formatIsoShortDayMonth(targetIso)}.`;
          if (chkMk?.checked) {
            const mkDate = modalEl.querySelector('#inpTutAbsMkDate')?.value || '';
            const mkTime = modalEl.querySelector('#inpTutAbsMkTime')?.value || '18:30';
            if (!mkDate) {
              showToast('Vui lòng chọn ngày học bù.', 'warning');
              return;
            }
            st.makeups.push({
              id: `mk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
              date: mkDate,
              time: mkTime,
              forDate: targetIso,
            });
            msg = `Đã báo nghỉ ${formatIsoShortDayMonth(targetIso)} và xếp bù ${formatIsoShortDayMonth(mkDate)} (${mkTime}).`;
          }

          closeModal();
          await onSaveTutoring(next, msg);
        });
      },
    });
  }

  // =========================================================
  // MODAL: + BUỔI BÙ (ONLY NGÀY HỌC + GIỜ HỌC)
  // =========================================================
  function openMakeupModal(student, presetDateIso) {
    const defaultDate = presetDateIso || todayIso;
    openModal({
      title: `Thêm buổi học bù — ${student.name}`,
      bodyHtml: `
        <div class="tut-form-grid">
          <div class="form-group">
            <label for="inpTutMkDate">Ngày học</label>
            <input id="inpTutMkDate" class="input-control" type="date" value="${escapeAttr(defaultDate)}" />
          </div>
          <div class="form-group">
            <label for="inpTutMkTime">Giờ học</label>
            <input id="inpTutMkTime" class="input-control" type="time" value="18:30" />
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-ghost" id="btnCancelTutMk">Hủy</button>
        <button type="button" class="btn btn-primary" id="btnSaveTutMk">Lưu buổi bù</button>
      `,
      onMount: (modalEl) => {
        modalEl.querySelector('#btnCancelTutMk')?.addEventListener('click', closeModal);
        modalEl.querySelector('#btnSaveTutMk')?.addEventListener('click', async () => {
          const mkDate = modalEl.querySelector('#inpTutMkDate')?.value || '';
          const mkTime = modalEl.querySelector('#inpTutMkTime')?.value || '18:30';
          if (!mkDate) {
            showToast('Vui lòng chọn ngày học.', 'warning');
            return;
          }
          const next = cloneTutoringData(data);
          const st = next.students.find((s) => s.id === student.id);
          if (!st) return;
          st.makeups.push({
            id: `mk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
            date: mkDate,
            time: mkTime,
          });
          // Jump view to the month of the added makeup if different
          const addedMonth = mkDate.slice(0, 7);
          if (addedMonth && addedMonth !== state.tutoringMonth) {
            state.tutoringMonth = addedMonth;
          }
          closeModal();
          await onSaveTutoring(next, `Đã thêm buổi bù ${formatIsoShortDayMonth(mkDate)} lúc ${mkTime}.`);
        });
      },
    });
  }

  // =========================================================
  // MODAL: CLICK ANY CALENDAR DAY (QUICK TOGGLE ABSENT / EDIT OR ADD MAKEUP)
  // =========================================================
  function openDayDetailModal(student, iso) {
    const stats = computeTutoringMonthData(student, iso.slice(0, 7), todayIso);
    const info = stats.dayInfoMap.get(iso);
    if (!info) return;

    const blocks = [];

    if (info.fixedTime) {
      if (info.isAbsent) {
        blocks.push(`
          <div class="tut-day-modal-row">
            <div>
              <div class="tut-dm-title">Lịch cố định (${escapeHtml(info.fixedTime)})</div>
              <div class="tut-dm-sub">Đang đánh dấu <strong>Nghỉ</strong></div>
            </div>
            <button type="button" class="btn btn-sm btn-primary" id="btnTutRestoreFixed">Khôi phục đi học</button>
          </div>
        `);
      } else {
        blocks.push(`
          <div class="tut-day-modal-row">
            <div>
              <div class="tut-dm-title">Lịch cố định • ${escapeHtml(info.fixedTime)}</div>
              <div class="tut-dm-sub">${info.isElapsed ? 'Đã tính là buổi học' : 'Buổi học sắp tới'}</div>
            </div>
            <button type="button" class="btn btn-sm tut-btn-absent" id="btnTutDayMarkAbsent">Báo nghỉ buổi này</button>
          </div>
        `);
      }
    }

    (info.makeups || []).forEach((mk) => {
      blocks.push(`
        <div class="tut-day-modal-row is-makeup-row" data-mk-id="${escapeAttr(mk.id)}">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="tut-session-pill is-makeup"><span class="tut-mk-tag">Bù</span></span>
            <input type="time" class="tut-time-mini inp-edit-mk-time" data-mk-id="${escapeAttr(mk.id)}" value="${escapeAttr(mk.time || '18:30')}" />
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-sm btn-ghost btn-save-mk-time" data-mk-id="${escapeAttr(mk.id)}">Lưu giờ</button>
            <button type="button" class="btn btn-sm btn-danger btn-del-mk" data-mk-id="${escapeAttr(mk.id)}">Xóa</button>
          </div>
        </div>
      `);
    });

    blocks.push(`
      <div class="tut-day-modal-add">
        <div class="tut-dm-add-title">Thêm buổi bù vào ngày này</div>
        <div style="display:flex;align-items:center;gap:8px;">
          <input type="time" id="inpTutQuickMkTime" class="input-control" value="18:30" style="max-width:130px;" />
          <button type="button" class="btn tut-btn-makeup" id="btnTutQuickAddMk">+ Thêm buổi bù</button>
        </div>
      </div>
    `);

    openModal({
      title: formatIsoFullVN(iso),
      bodyHtml: `<div class="tut-day-modal-stack">${blocks.join('')}</div>`,
      footerHtml: `<button type="button" class="btn btn-ghost" id="btnCloseTutDay">Đóng</button>`,
      onMount: (modalEl) => {
        modalEl.querySelector('#btnCloseTutDay')?.addEventListener('click', closeModal);

        modalEl.querySelector('#btnTutDayMarkAbsent')?.addEventListener('click', async () => {
          const next = cloneTutoringData(data);
          const st = next.students.find((s) => s.id === student.id);
          if (st && !st.absences.includes(iso)) {
            st.absences.push(iso);
            st.absences.sort();
          }
          closeModal();
          await onSaveTutoring(next, `Đã đánh dấu nghỉ ${formatIsoShortDayMonth(iso)}.`);
        });

        modalEl.querySelector('#btnTutRestoreFixed')?.addEventListener('click', async () => {
          const next = cloneTutoringData(data);
          const st = next.students.find((s) => s.id === student.id);
          if (st) {
            st.absences = st.absences.filter((d) => d !== iso);
          }
          closeModal();
          await onSaveTutoring(next, `Đã khôi phục buổi học ${formatIsoShortDayMonth(iso)}.`);
        });

        modalEl.querySelectorAll('.btn-save-mk-time').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const mkId = btn.dataset.mkId;
            const newTime = modalEl.querySelector(`.inp-edit-mk-time[data-mk-id="${mkId}"]`)?.value || '18:30';
            const next = cloneTutoringData(data);
            const st = next.students.find((s) => s.id === student.id);
            const mk = st?.makeups.find((m) => m.id === mkId);
            if (mk) mk.time = newTime;
            closeModal();
            await onSaveTutoring(next, `Đã đổi giờ buổi bù sang ${newTime}.`);
          });
        });

        modalEl.querySelectorAll('.btn-del-mk').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const mkId = btn.dataset.mkId;
            const next = cloneTutoringData(data);
            const st = next.students.find((s) => s.id === student.id);
            if (st) {
              st.makeups = st.makeups.filter((m) => m.id !== mkId);
            }
            closeModal();
            await onSaveTutoring(next, `Đã xóa buổi bù ${formatIsoShortDayMonth(iso)}.`);
          });
        });

        modalEl.querySelector('#btnTutQuickAddMk')?.addEventListener('click', async () => {
          const mkTime = modalEl.querySelector('#inpTutQuickMkTime')?.value || '18:30';
          const next = cloneTutoringData(data);
          const st = next.students.find((s) => s.id === student.id);
          if (st) {
            st.makeups.push({
              id: `mk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
              date: iso,
              time: mkTime,
            });
          }
          closeModal();
          await onSaveTutoring(next, `Đã thêm buổi bù ${formatIsoShortDayMonth(iso)} lúc ${mkTime}.`);
        });
      },
    });
  }
}
