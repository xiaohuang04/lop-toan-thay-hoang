import { api } from './api.js?v=20261224c';
import {
  escapeHtml,
  escapeAttr,
  formatScoreVN,
  formatTime,
  formatDateTimeVN,
  parseVnDateTime,
  getDeadlineStatus,
} from './exam-engine.js?v=20261218b';
import { renderFeedList, bindFeedEvents, openPdfViewerModal } from './classroom-feed.js?v=20261224m';

function formatVnd(amount) {
  const n = Math.max(0, Math.round(Number(amount) || 0));
  return `${n.toLocaleString('vi-VN')} ₫`;
}

function formatDateVNAdmin(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(iso || '');
  const mm = Number(m[2]);
  const mmStr = mm === 1 || mm === 2 ? `0${mm}` : String(mm);
  return `${m[3]}/${mmStr}/${m[1]}`;
}

function paymentMethodLabel(method) {
  if (method === 'cash') return 'Tiền mặt';
  if (method === 'transfer') return 'Chuyển khoản';
  return method || 'Chuyển khoản';
}

export function createStudentController({ rootEl, examRunner, uiHelpers, onUserUpdated }) {
  const { showToast, openModal, closeModal, setHeaderStatus, renderMath } = uiHelpers;

  const state = {
    subTab: 'feed', // 'feed' | 'exam' | 'tuition'
    feedSearch: '',
    feedLimit: 10,
    asgLimit: 12,
    historyLimit: 15,
    data: {
      user: null,
      assignments: [],
      submissions: [],
      posts: [],
      examsById: {},
      tuition: null,
    },
    inRunner: false,
  };

  let openUnlockTimerId = null;

  function clearOpenUnlockTimer() {
    if (openUnlockTimerId) {
      clearTimeout(openUnlockTimerId);
      openUnlockTimerId = null;
    }
  }

  function scheduleNextOpenUnlock() {
    clearOpenUnlockTimer();
    const now = Date.now();
    let soonestDelayMs = Infinity;
    for (const asg of state.data.assignments || []) {
      if (!asg || !asg.openAt) continue;
      const isLocked = Boolean(asg.isNotOpen || asg.exam?.locked);
      if (!isLocked) continue;
      const openDate = parseVnDateTime(asg.openAt);
      if (!openDate) continue;
      const diff = openDate.getTime() - now;
      // Add a 1.5s cushion after openAt so the backend clock has definitely crossed openAt
      const targetDelay = diff > 0 ? diff + 1500 : 1500;
      if (targetDelay < soonestDelayMs) {
        soonestDelayMs = targetDelay;
      }
    }
    if (Number.isFinite(soonestDelayMs) && soonestDelayMs <= 24 * 3600 * 1000) {
      openUnlockTimerId = setTimeout(() => {
        openUnlockTimerId = null;
        if (!state.inRunner) {
          refresh();
        }
      }, soonestDelayMs);
    }
  }

  async function refresh() {
    try {
      const res = await api.studentDashboard();
      state.data = {
        user: res.user || null,
        assignments: res.assignments || [],
        submissions: res.submissions || [],
        posts: res.posts || [],
        examsById: res.examsById || {},
        tuition: res.tuition || null,
      };
      if (state.data.user && typeof onUserUpdated === 'function') {
        onUserUpdated(state.data.user);
      }
      scheduleNextOpenUnlock();
      if (!state.inRunner) render();
    } catch (err) {
      showToast(err.message || 'Không thể tải dữ liệu lớp học.', 'error');
    }
  }

  function filterPosts(posts) {
    const q = state.feedSearch.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((p) => {
      const attNames = (p.attachments || [])
        .map((a) => `${a.title || ''} ${a.fileName || ''} ${a.url || ''}`)
        .join(' ');
      const hay = `${p.title || ''} ${p.content || ''} ${attNames}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function render() {
    state.inRunner = false;
    const { user, assignments, submissions, posts } = state.data;
    if (!user) return;
    setHeaderStatus('');

    const completedAsgIds = new Set(submissions.map((s) => s.assignmentId));
    assignments.forEach((a) => {
      if (a.submissionMode === 'external_link' && a.isManuallyChecked) {
        completedAsgIds.add(a.id);
      }
    });
    const pendingCount = assignments.filter((a) => {
      const dl = getDeadlineStatus(a.dueAt, a.openAt);
      return !completedAsgIds.has(a.id) && !dl.expired;
    }).length;
    const avgScore =
      submissions.length > 0
        ? submissions.reduce((acc, s) => acc + (Number(s.result?.totalScore) || 0), 0) / submissions.length
        : 0;

    rootEl.innerHTML = `
      <div class="role-hero student-hero">
        <div>
          <div class="hero-eyebrow">Lớp học của tôi${user.className ? ` • Lớp ${escapeHtml(user.className)}` : ''}</div>
          <h1 style="margin-bottom:0;">Xin chào, ${escapeHtml(user.fullName)}!</h1>
        </div>
        <div class="kpi-strip">
          <div class="kpi-box"><div class="kpi-num">${posts.length}</div><div class="kpi-lbl">Bài giảng</div></div>
          <div class="kpi-box"><div class="kpi-num">${pendingCount}</div><div class="kpi-lbl">Bài chưa làm</div></div>
          <div class="kpi-box"><div class="kpi-num">${completedAsgIds.size}</div><div class="kpi-lbl">Bài đã nộp</div></div>
          <div class="kpi-box"><div class="kpi-num">${submissions.length ? formatScoreVN(avgScore) : '—'}</div><div class="kpi-lbl">Điểm TB</div></div>
        </div>
      </div>

      <div class="subtab-bar">
        <button class="subtab-btn ${state.subTab === 'feed' ? 'active' : ''}" data-stu-tab="feed">
          Bảng tin lớp học <span class="badge badge-neutral">${posts.length}</span>
        </button>
        <button class="subtab-btn ${state.subTab === 'exam' ? 'active' : ''}" data-stu-tab="exam">
          Thi Online &amp; Kết quả <span class="badge badge-neutral">${assignments.length}</span>
        </button>
        <button class="subtab-btn ${state.subTab === 'tuition' ? 'active' : ''}" data-stu-tab="tuition">
          Học phí
          ${
            state.data.tuition?.currentMonth && !state.data.tuition.currentMonth.notEnrolled
              ? state.data.tuition.currentMonth.paid
                ? `<span class="badge badge-success">Đã nộp</span>`
                : state.data.tuition.currentMonth.amount > 0
                  ? `<span class="badge badge-warning">Chưa nộp</span>`
                  : ''
              : ''
          }
        </button>
      </div>

      <div id="studentSubContent">
        ${state.subTab === 'feed' ? renderFeedSection() : ''}
        ${state.subTab === 'exam' ? renderMergedExamSection() : ''}
        ${state.subTab === 'tuition' ? renderTuitionSection() : ''}
      </div>
    `;

    bindEvents();
    renderMath(rootEl);
  }

  function renderFeedSection() {
    const posts = state.data.posts || [];
    const filtered = filterPosts(posts);

    return `
      ${
        posts.length > 0
          ? `
            <div class="feed-toolbar">
              <div class="feed-search-box">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  id="inpStuFeedSearch"
                  type="search"
                  placeholder="Tìm kiếm bài giảng, video YouTube, tài liệu PDF..."
                  value="${escapeAttr(state.feedSearch)}"
                />
              </div>
            </div>
          `
          : ''
      }
      <div id="studentFeedList">
        ${renderFeedList({
          posts: filtered,
          isAdmin: false,
          assignments: state.data.assignments || [],
          exams: Object.values(state.data.examsById || {}),
          limit: state.feedSearch.trim() ? 0 : state.feedLimit,
          emptyTitle: posts.length ? 'Không tìm thấy bài viết phù hợp' : 'Chưa có bài giảng hoặc tài liệu nào',
          emptyText: posts.length
            ? 'Thử nhập từ khóa khác hoặc xóa ô tìm kiếm.'
            : 'Khi thầy Hoàng đăng video bài giảng, handout PDF hoặc tài liệu mới, nội dung sẽ xuất hiện ngay tại đây.',
        })}
      </div>
    `;
  }

  function renderMergedExamSection() {
    const { assignments, submissions } = state.data;
    return `
      <div class="stu-exam-merged">
        <div class="stu-section-heading">
          <h3>Bài tập &amp; Đề thi được giao</h3>
          <span class="badge badge-p1">${assignments.length} đề</span>
        </div>
        ${renderAssignedSection()}

        <div class="stu-section-heading" style="margin-top:26px;">
          <h3>Lịch sử &amp; Kết quả làm bài</h3>
          <span class="badge badge-neutral">${submissions.length} bài đã nộp</span>
        </div>
        ${renderHistorySection()}
      </div>
    `;
  }

  function renderTuitionSection() {
    const t = state.data.tuition;
    if (!t || !t.currentMonth) {
      return `
        <div class="card panel-card" style="text-align:center; padding:42px; color:var(--text-muted);">
          Chưa có dữ liệu học phí.
        </div>
      `;
    }

    const cur = t.currentMonth;
    const prevList = Array.isArray(t.previousMonths) ? t.previousMonths : [];

    let heroBodyHtml = '';
    const curCarryHtml =
      cur.carryFromPrev < 0
        ? `<div class="stu-tuition-diff-banner is-short">Gồm HP tháng ${escapeHtml(formatVnd(cur.monthFee))} + <strong>${escapeHtml(formatVnd(Math.abs(cur.carryFromPrev)))}</strong> (thiếu ${escapeHtml(cur.carryFromMonthLabel || 'tháng trước')})</div>`
        : cur.carryFromPrev > 0
          ? `<div class="stu-tuition-diff-banner is-over">Gồm HP tháng ${escapeHtml(formatVnd(cur.monthFee))} − <strong>${escapeHtml(formatVnd(cur.carryFromPrev))}</strong> (thừa ${escapeHtml(cur.carryFromMonthLabel || 'tháng trước')})</div>`
          : '';

    if (cur.notEnrolled) {
      heroBodyHtml = `
        <div class="stu-tuition-status-pill is-neutral">Chưa đến ngày bắt đầu học</div>
        <div class="stu-tuition-amount is-muted">—</div>
        ${cur.startDate ? `<div class="stu-tuition-sub">Ngày bắt đầu học: <strong>${escapeHtml(formatDateVNAdmin(cur.startDate))}</strong></div>` : ''}
      `;
    } else if (cur.paid) {
      const paidVal = cur.paidAmount !== undefined && cur.paidAmount !== null ? cur.paidAmount : cur.amount;
      const diffVal = Number(cur.balanceDiff) || 0;
      const diffBannerHtml =
        diffVal < 0
          ? `<div class="stu-tuition-diff-banner is-short">Nộp thiếu <strong>${escapeHtml(formatVnd(Math.abs(diffVal)))}</strong> - sẽ cộng vào tháng sau</div>`
          : diffVal > 0
            ? `<div class="stu-tuition-diff-banner is-over">Nộp thừa <strong>${escapeHtml(formatVnd(diffVal))}</strong> - sẽ trừ vào tháng sau</div>`
            : '';
      heroBodyHtml = `
        <div class="stu-tuition-status-pill is-paid">✓ Đã đóng học phí</div>
        <div class="stu-tuition-amount is-paid">${escapeHtml(formatVnd(paidVal))}</div>
        ${diffBannerHtml}
        ${curCarryHtml}
        ${cur.adjustmentNote ? `<div class="stu-tuition-sub">${escapeHtml(cur.adjustmentNote)}</div>` : ''}
        <div class="stu-tuition-meta-grid ${cur.paidAt ? '' : 'is-two-col'}">
          ${
            cur.paidAt
              ? `
                <div class="stu-tuition-meta-item">
                  <span>Ngày nộp</span>
                  <strong>${escapeHtml(formatDateVNAdmin(cur.paidAt))}</strong>
                </div>
              `
              : ''
          }
          <div class="stu-tuition-meta-item">
            <span>Số tiền</span>
            <strong>${escapeHtml(formatVnd(paidVal))}</strong>
          </div>
          <div class="stu-tuition-meta-item">
            <span>Hình thức</span>
            <strong>${escapeHtml(paymentMethodLabel(cur.method))}</strong>
          </div>
        </div>
        ${cur.note ? `<div class="stu-tuition-note">Ghi chú: ${escapeHtml(cur.note)}</div>` : ''}
      `;
    } else {
      heroBodyHtml = `
        <div class="stu-tuition-status-pill is-unpaid">Chưa đóng học phí</div>
        <div class="stu-tuition-due-label">Số tiền cần nộp</div>
        <div class="stu-tuition-amount is-unpaid">${escapeHtml(formatVnd(cur.amount))}</div>
        ${curCarryHtml}
        ${cur.adjustmentNote ? `<div class="stu-tuition-sub">${escapeHtml(cur.adjustmentNote)}</div>` : ''}
      `;
    }

    return `
      <div class="stu-tuition-wrap">
        <!-- Large Centered Current Month Tuition Card -->
        <div class="card stu-tuition-hero ${cur.paid ? 'is-paid' : cur.notEnrolled ? '' : 'is-unpaid'}">
          <div class="stu-tuition-hero-top">
            <span class="stu-tuition-month-eyebrow">HỌC PHÍ THÁNG NÀY</span>
            <h2>${escapeHtml(cur.monthLabel)}</h2>
          </div>
          ${heroBodyHtml}
        </div>

        <!-- Previous Months Horizontal Bars -->
        <div class="stu-tuition-history-sec">
          <div class="stu-section-heading">
            <h3>Trạng thái học phí các tháng trước</h3>
            <span class="badge badge-neutral">${prevList.length} tháng</span>
          </div>
          ${
            prevList.length === 0
              ? `<div class="card panel-card" style="text-align:center; padding:28px; color:var(--text-muted); font-size:0.88rem;">
                  Chưa có lịch sử học phí của các tháng trước.
                </div>`
              : `
                <div class="stu-tuition-prev-list">
                  ${prevList
                    .map((m) => {
                      const mPaidVal = m.paidAmount !== undefined && m.paidAmount !== null ? m.paidAmount : m.amount;
                      const mDiff = Number(m.balanceDiff) || 0;
                      const metaParts = [];
                      if (m.paid) {
                        if (m.paidAt) {
                          metaParts.push(`<span class="stu-prev-chip">${escapeHtml(formatDateVNAdmin(m.paidAt))}</span>`);
                        }
                        metaParts.push(`<span class="stu-prev-chip">${escapeHtml(paymentMethodLabel(m.method))}</span>`);
                        if (mDiff < 0) {
                          metaParts.push(`<span class="stu-prev-chip is-short">Thiếu ${escapeHtml(formatVnd(Math.abs(mDiff)))}</span>`);
                        } else if (mDiff > 0) {
                          metaParts.push(`<span class="stu-prev-chip is-over">Thừa ${escapeHtml(formatVnd(mDiff))}</span>`);
                        }
                        if (m.note) {
                          metaParts.push(`<span class="stu-prev-chip">${escapeHtml(m.note)}</span>`);
                        }
                      } else {
                        if (m.carryFromPrev < 0) {
                          metaParts.push(`<span class="stu-prev-chip is-short">Gồm +${escapeHtml(formatVnd(Math.abs(m.carryFromPrev)))} thiếu tháng trước</span>`);
                        } else if (m.carryFromPrev > 0) {
                          metaParts.push(`<span class="stu-prev-chip is-over">Đã trừ ${escapeHtml(formatVnd(m.carryFromPrev))} thừa tháng trước</span>`);
                        }
                        if (m.adjustmentNote) {
                          metaParts.push(`<span class="stu-prev-chip">${escapeHtml(m.adjustmentNote)}</span>`);
                        }
                      }
                      const metaJoined = metaParts.join('<span class="stu-prev-sep" aria-hidden="true">|</span>');

                      return `
                    <div class="card stu-tuition-prev-bar ${m.paid ? 'is-paid' : 'is-unpaid'}">
                      <div class="stu-prev-bar-left">
                        <strong class="stu-prev-bar-month">${escapeHtml(m.monthLabel)}</strong>
                        <span class="badge ${m.paid ? 'badge-success' : 'badge-warning'}">
                          ${m.paid ? '✓ Đã nộp' : 'Chưa nộp'}
                        </span>
                      </div>
                      <div class="stu-prev-bar-mid ${metaParts.length === 0 ? 'is-empty-mid' : ''}">
                        ${metaJoined}
                      </div>
                      <div class="stu-prev-bar-right">
                        <div class="stu-prev-bar-amt ${m.paid ? 'is-paid' : 'is-unpaid'}">
                          ${escapeHtml(formatVnd(m.paid ? mPaidVal : m.amount))}
                        </div>
                      </div>
                    </div>
                  `;
                    })
                    .join('')}
                </div>
              `
          }
        </div>
      </div>
    `;
  }

  function renderAssignedSection() {
    const { assignments } = state.data;
    if (assignments.length === 0) {
      return `
        <div class="card panel-card" style="text-align:center; padding:44px; color:var(--text-muted);">
          Hiện tại giáo viên chưa giao đề thi nào cho tài khoản của bạn.
        </div>
      `;
    }
    const visibleAsgs = assignments.slice(0, state.asgLimit);
    const remAsgs = Math.max(0, assignments.length - visibleAsgs.length);

    return `
      <div class="exam-list">
        ${visibleAsgs
          .map((asg) => {
            const isExternal = asg.submissionMode === 'external_link';
            const asgType = asg.assignmentType === 'test' ? 'test' : 'homework';
            const dl = getDeadlineStatus(asg.dueAt, asg.openAt);
            const notOpen = Boolean(asg.isNotOpen || dl.notOpen);
            const expired = Boolean(asg.isExpired || dl.expired);
            const statusBadgeCls = expired
              ? 'badge-danger'
              : notOpen
                ? 'badge-neutral'
                : dl.urgent
                  ? 'badge-warning'
                  : 'badge-p1';

            if (isExternal) {
              const isChecked = Boolean(asg.isManuallyChecked);
              const checkedAt = asg.myManualCheck?.checkedAt ? formatDateTimeVN(asg.myManualCheck.checkedAt) : '';
              const rawLbl = (asg.externalLabel || '').trim() || 'Nộp bài';
              const btnLbl = rawLbl.includes('↗') ? rawLbl : `${rawLbl} ↗`;
              return `
                <article class="exam-card is-external-asg ${isChecked ? 'is-checked-asg' : ''}" style="cursor:default;">
                  <div class="exam-card-top">
                    <div>
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                        <span class="badge ${asgType === 'test' ? 'badge-danger' : 'badge-p1'}">
                          ${asgType === 'test' ? 'Bài kiểm tra' : 'Bài tập'}
                        </span>
                        <span class="badge badge-p3">Nộp qua Link / Form</span>
                        <h3 class="exam-card-title" style="margin:0;">${escapeHtml(asg.title)}</h3>
                      </div>
                      <p class="exam-card-desc">
                        ${
                          asg.note
                            ? escapeHtml(asg.note)
                            : 'Bấm vào nút bên cạnh để mở link nộp bài'
                        }
                      </p>
                    </div>
                    <div style="display:flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
                      ${
                        isChecked
                          ? `<span class="badge badge-success" ${checkedAt ? `title="Xác nhận lúc ${escapeAttr(checkedAt)}"` : ''}>✓ GV đã xác nhận nộp</span>`
                          : `<span class="badge badge-warning">Chưa xác nhận nộp</span>`
                      }
                      ${asg.dueAt ? `<span class="badge ${statusBadgeCls}">${escapeHtml(dl.label)}</span>` : ''}
                    </div>
                  </div>

                  <div class="exam-card-footer">
                    <div class="exam-meta-inline" style="flex-wrap:wrap;">
                      ${
                        asg.dueAt
                          ? `<span><strong>Hạn nộp:</strong> ${escapeHtml(formatDateTimeVN(asg.dueAt))}</span>`
                          : `<span><strong>Hình thức:</strong> Nộp qua link ngoài</span>`
                      }
                      ${checkedAt ? `<span>• <strong>Đã xác nhận:</strong> ${escapeHtml(checkedAt)}</span>` : ''}
                    </div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                      ${
                        asg.pdfAttachment?.url
                          ? `<button type="button" class="btn btn-primary btn-sm" data-stu-view-pdf="${escapeAttr(asg.pdfAttachment.url)}" data-pdf-title="${escapeAttr(asg.pdfAttachment.name || asg.title || 'Đề bài PDF')}">Xem PDF</button>`
                          : ''
                      }
                      ${
                        asg.linkedPostId
                          ? `<button type="button" class="btn btn-secondary btn-sm" data-stu-goto-post="${escapeAttr(asg.linkedPostId)}">Xem bài giảng &amp; tài liệu</button>`
                          : ''
                      }
                      <a class="btn btn-primary btn-sm" href="${escapeAttr(asg.externalUrl)}" target="_blank" rel="noopener noreferrer">
                        ${escapeHtml(btnLbl)}
                      </a>
                    </div>
                  </div>
                </article>
              `;
            }

            const ex = asg.exam;
            if (!ex) return '';
            const latestSub = asg.mySubmissions?.[0] || null;
            const myDraft = !asg.timedMode && !latestSub ? (asg.myDraft || null) : null;
            const draftDone = Number(myDraft?.answeredCount || 0);
            const draftTotal = Number(myDraft?.totalCount || 0);
            const hasDraftProgress = Boolean(myDraft && draftDone > 0);
            const canStart = !notOpen && !expired && !latestSub;
            const dueBadgeCls = !asg.dueAt && !notOpen ? 'badge-success' : statusBadgeCls;
            const dueBadgeTxt = !asg.dueAt && !notOpen ? 'Không hạn nộp' : dl.label;

            return `
              <article class="exam-card" style="cursor:default;">
                <div class="exam-card-top">
                  <div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                      <span class="badge ${asgType === 'test' ? 'badge-danger' : 'badge-p1'}">
                        ${asgType === 'test' ? 'Bài kiểm tra' : 'Bài tập'}
                      </span>
                      <h3 class="exam-card-title" style="margin:0;">${escapeHtml(asg.title)}</h3>
                    </div>
                    ${asg.note ? `<div class="feed-asg-note" style="margin-top:8px;"><span class="feed-asg-note-ico" aria-hidden="true">!</span><span>${escapeHtml(asg.note)}</span></div>` : ''}
                  </div>
                  <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center; justify-content:flex-end;">
                    ${
                      latestSub
                        ? `<span class="feed-score-highlight">
                             <span class="fsh-lbl">Đã nộp</span>
                             <strong class="fsh-val">${formatScoreVN(latestSub.result?.totalScore ?? 0)}<small>/${formatScoreVN(latestSub.result?.maxScore ?? 10)}đ</small></strong>
                           </span>`
                        : hasDraftProgress
                          ? `<span class="badge badge-warning">Đang làm dở • ${draftDone}${draftTotal ? `/${draftTotal}` : ''} câu</span>`
                          : ''
                    }
                    <span class="badge ${dueBadgeCls}">
                      ${escapeHtml(dueBadgeTxt)}
                    </span>
                  </div>
                </div>

                <div class="exam-card-footer">
                  <div class="exam-meta-inline" style="flex-wrap:wrap;">
                    ${asg.openAt ? `<span><strong>Mở đề:</strong> ${escapeHtml(formatDateTimeVN(asg.openAt))}</span>` : ''}
                    <span><strong>${asgType === 'test' ? 'Đóng đề / Hạn nộp:' : 'Hạn nộp:'}</strong> ${asg.dueAt ? escapeHtml(formatDateTimeVN(asg.dueAt)) : 'Không giới hạn'}</span>
                    ${asg.timedMode ? `<span>• <strong>Tính giờ:</strong> ${Number(asg.durationMinutes || ex.durationMinutes || 45)} phút</span>` : ''}
                  </div>
                  <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                    ${
                      asg.pdfAttachment?.url
                        ? `<button type="button" class="btn btn-primary btn-sm" data-stu-view-pdf="${escapeAttr(asg.pdfAttachment.url)}" data-pdf-title="${escapeAttr(asg.pdfAttachment.name || asg.title || 'Đề bài PDF')}">Xem PDF</button>`
                        : ''
                    }
                    ${
                      asg.linkedPostId
                        ? `<button type="button" class="btn btn-ghost btn-sm" data-stu-goto-post="${escapeAttr(asg.linkedPostId)}">Xem bài viết</button>`
                        : ''
                    }
                    ${
                      latestSub
                        ? `<button class="btn btn-secondary btn-sm" data-review-sub="${latestSub.id}">Xem lại</button>`
                        : ''
                    }
                    ${
                      canStart
                        ? `<button class="btn btn-primary btn-sm btn-start-exam" data-take-asg="${asg.id}"><span>${hasDraftProgress ? 'Làm tiếp' : 'Bắt đầu'}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 5.65A1.5 1.5 0 0 1 9.78 4.38l10.22 6.35a1.5 1.5 0 0 1 0 2.54L9.78 19.62A1.5 1.5 0 0 1 7.5 18.35V5.65Z"/></svg></button>`
                        : notOpen
                          ? `<span class="badge badge-neutral">Chưa đến giờ mở đề</span>`
                          : latestSub
                            ? `<span class="badge badge-success">Đã hoàn thành</span>`
                            : `<span class="badge badge-danger">Quá hạn</span>`
                    }
                  </div>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
      ${
        remAsgs > 0
          ? `
            <div class="list-load-more-wrap">
              <button type="button" class="btn btn-secondary list-load-more-btn" id="btnStuLoadMoreAsgs">
                Xem thêm bài tập (còn ${remAsgs} đề)
              </button>
            </div>
          `
          : ''
      }
    `;
  }

  function renderHistorySection() {
    const { submissions } = state.data;
    const visibleSubs = submissions.slice(0, state.historyLimit);
    const remSubs = Math.max(0, submissions.length - visibleSubs.length);
    return `
      <div class="card" style="overflow-x:auto;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Đề thi / Bài tập</th>
              <th>Điểm tổng</th>
              <th>Chi tiết điểm</th>
              <th>Thời gian làm</th>
              <th>Thời điểm nộp</th>
              <th style="text-align:right;">Xem lại</th>
            </tr>
          </thead>
          <tbody>
            ${
              submissions.length === 0
                ? `<tr><td colspan="6" style="text-align:center; padding:36px; color:var(--text-muted);">Bạn chưa nộp bài thi nào.</td></tr>`
                : visibleSubs
                    .map((s) => {
                      const r = s.result || {};
                      const hasP4 = Boolean(r.part4 && Number(r.part4.total || 0) > 0);
                      return `
                        <tr>
                          <td><strong>${escapeHtml(s.assignmentTitle)}</strong></td>
                          <td><span class="feed-score-highlight is-compact"><strong class="fsh-val">${formatScoreVN(r.totalScore ?? 0)}<small>/${formatScoreVN(r.maxScore ?? 10)}đ</small></strong></span></td>
                          <td style="font-size:0.82rem; color:var(--text-secondary);">
                            P.I: <strong>${formatScoreVN(r.part1?.score ?? 0)}</strong> •
                            P.II: <strong>${formatScoreVN(r.part2?.score ?? 0)}</strong> •
                            P.III: <strong>${formatScoreVN(r.part3?.score ?? 0)}</strong>${hasP4 ? ` • P.IV: <strong>${formatScoreVN(r.part4?.score ?? 0)}</strong>` : ''}
                          </td>
                          <td>${formatTime(s.elapsedSeconds)}</td>
                          <td style="font-size:0.82rem; color:var(--text-muted);">${escapeHtml(formatDateTimeVN(s.submittedAt))}</td>
                          <td style="text-align:right;">
                            <button class="btn btn-secondary btn-sm" data-review-sub="${s.id}">Xem lại</button>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>
      ${
        remSubs > 0
          ? `
            <div class="list-load-more-wrap">
              <button type="button" class="btn btn-secondary list-load-more-btn" id="btnStuLoadMoreSubs">
                Xem thêm lịch sử làm bài (còn ${remSubs} bài)
              </button>
            </div>
          `
          : ''
      }
    `;
  }

  function bindEvents() {
    rootEl.querySelectorAll('[data-stu-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.subTab = btn.dataset.stuTab;
        render();
      });
    });

    rootEl.querySelectorAll('[data-take-asg]').forEach((btn) => {
      btn.addEventListener('click', () => startAssignment(btn.dataset.takeAsg));
    });

    rootEl.querySelectorAll('[data-review-sub]').forEach((btn) => {
      btn.addEventListener('click', () => openSubmissionReview(btn.dataset.reviewSub));
    });

    rootEl.querySelectorAll('[data-stu-view-pdf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openPdfViewerModal(btn.dataset.stuViewPdf, btn.dataset.pdfTitle || 'Đề bài PDF', uiHelpers);
      });
    });

    rootEl.querySelector('#btnStuLoadMoreAsgs')?.addEventListener('click', () => {
      state.asgLimit += 12;
      render();
    });

    rootEl.querySelector('#btnStuLoadMoreSubs')?.addEventListener('click', () => {
      state.historyLimit += 15;
      render();
    });

    rootEl.querySelectorAll('[data-stu-goto-post]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const postId = btn.dataset.stuGotoPost;
        const postIdx = (state.data.posts || []).findIndex((p) => p.id === postId);
        if (postIdx >= state.feedLimit) state.feedLimit = postIdx + 5;
        state.subTab = 'feed';
        state.feedSearch = '';
        render();
        const postEl = rootEl.querySelector(`[data-post-id="${CSS.escape(postId)}"]`);
        if (postEl) {
          postEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          postEl.classList.add('is-flash-hl');
          setTimeout(() => postEl.classList.remove('is-flash-hl'), 1400);
        }
      });
    });

    const wireStudentFeed = (el) => {
      if (!el) return;
      bindFeedEvents(el, {
        uiHelpers,
        posts: state.data.posts || [],
        isAdmin: false,
        onTakeAssignment: (asgId) => startAssignment(asgId),
        onReviewSubmission: (subId) => openSubmissionReview(subId),
        onLoadMore: () => {
          state.feedLimit += 10;
          const listEl = rootEl.querySelector('#studentFeedList');
          if (!listEl) return;
          const filtered = filterPosts(state.data.posts || []);
          listEl.innerHTML = renderFeedList({
            posts: filtered,
            isAdmin: false,
            assignments: state.data.assignments || [],
            exams: Object.values(state.data.examsById || {}),
            limit: state.feedSearch.trim() ? 0 : state.feedLimit,
            emptyTitle: 'Không tìm thấy bài viết phù hợp',
            emptyText: 'Thử nhập từ khóa khác hoặc xóa ô tìm kiếm.',
          });
          wireStudentFeed(listEl);
          renderMath(listEl);
        },
      });
    };

    wireStudentFeed(rootEl.querySelector('#studentFeedList'));

    rootEl.querySelector('#inpStuFeedSearch')?.addEventListener('input', (e) => {
      state.feedSearch = e.target.value;
      const listEl = rootEl.querySelector('#studentFeedList');
      if (!listEl) return;
      const posts = state.data.posts || [];
      const filtered = filterPosts(posts);
      listEl.innerHTML = renderFeedList({
        posts: filtered,
        isAdmin: false,
        assignments: state.data.assignments || [],
        exams: Object.values(state.data.examsById || {}),
        emptyTitle: 'Không tìm thấy bài viết phù hợp',
        emptyText: 'Thử nhập từ khóa khác hoặc xóa ô tìm kiếm.',
      });
      wireStudentFeed(listEl);
      renderMath(listEl);
    });
  }

  async function startAssignment(asgId) {
    let asg = state.data.assignments.find((a) => a.id === asgId);
    if (!asg || !asg.exam) return;
    const dl = getDeadlineStatus(asg.dueAt, asg.openAt);
    if (dl.notOpen) {
      showToast(`Chưa đến thời gian mở đề (${formatDateTimeVN(asg.openAt)}).`, 'error');
      return;
    }
    if (asg.exam.locked || asg.isNotOpen) {
      await refresh();
      asg = state.data.assignments.find((a) => a.id === asgId);
      if (!asg || !asg.exam || asg.exam.locked || asg.isNotOpen) {
        showToast(`Chưa đến thời gian mở đề (${formatDateTimeVN(asg?.openAt)}).`, 'error');
        return;
      }
    }
    if (dl.expired) {
      showToast('Bài này đã hết hạn nộp.', 'error');
      return;
    }
    if (asg.mySubmissions?.length > 0) {
      showToast('Bạn đã hoàn thành bài này rồi (không cho phép làm lại).', 'error');
      return;
    }

    const u = state.data.user;
    const isStrictTest = asg.assignmentType === 'test';
    const isTimed = Boolean(asg.timedMode);
    const myDraft = !isTimed ? (asg.myDraft || null) : null;
    const hasDraft = Boolean(myDraft && Number(myDraft.answeredCount || 0) > 0);
    const durationMins = Number(asg.durationMinutes || asg.exam.durationMinutes || 45);
    const totalQ =
      Number(asg.exam.totalQuestions) ||
      (asg.exam.part1?.length || 0) +
        (asg.exam.part2?.length || 0) +
        (asg.exam.part3?.length || 0) +
        (asg.exam.part4?.length || 0);

    openModal({
      title: hasDraft ? 'Tiếp tục làm bài đang dở' : 'Xác nhận vào làm bài',
      bodyHtml: `
        <div class="stu-start-confirm">
          <div class="stu-start-confirm-head">
            <span class="badge ${isStrictTest ? 'badge-danger' : 'badge-p1'}">
              ${isStrictTest ? 'Bài kiểm tra' : 'Bài tập'}
            </span>
            <h3 class="stu-start-confirm-title">${escapeHtml(asg.title)}</h3>
          </div>

          <div class="stu-start-confirm-box">
            <div class="stu-start-confirm-row">
              <span class="stu-start-confirm-lbl">Thời gian làm bài</span>
              <strong class="stu-start-confirm-val ${isTimed ? 'is-timed' : ''}">
                ${isTimed ? `${durationMins} phút (có đồng hồ đếm ngược)` : 'Không giới hạn · Tự động lưu tiến độ'}
              </strong>
            </div>
            ${
              totalQ > 0
                ? `
                  <div class="stu-start-confirm-row">
                    <span class="stu-start-confirm-lbl">Số lượng câu hỏi</span>
                    <strong class="stu-start-confirm-val">${totalQ} câu</strong>
                  </div>
                `
                : ''
            }
            <div class="stu-start-confirm-row">
              <span class="stu-start-confirm-lbl">${isStrictTest ? 'Đóng đề / Hạn nộp' : 'Hạn nộp'}</span>
              <strong class="stu-start-confirm-val">${asg.dueAt ? escapeHtml(formatDateTimeVN(asg.dueAt)) : 'Không giới hạn'}</strong>
            </div>
            ${
              hasDraft
                ? `
                  <div class="stu-start-confirm-row">
                    <span class="stu-start-confirm-lbl">Tiến độ đã lưu</span>
                    <strong class="stu-start-confirm-val" style="color:var(--primary);">
                      ${Number(myDraft.answeredCount || 0)}/${Number(myDraft.totalCount || totalQ)} câu${myDraft.updatedAt ? ` • ${escapeHtml(formatDateTimeVN(myDraft.updatedAt))}` : ''}
                    </strong>
                  </div>
                `
                : ''
            }
          </div>

          ${
            isStrictTest
              ? `
                <div class="stu-start-confirm-note is-warn">
                  Bài kiểm tra áp dụng chế độ <strong>toàn màn hình</strong> và tự động tính giờ ngay khi bắt đầu. Không chuyển tab hoặc thoát toàn màn hình giữa chừng.
                </div>
              `
              : `
                <div class="stu-start-confirm-note">
                  ${
                    isTimed
                      ? `Đồng hồ đếm ngược <strong>${durationMins} phút</strong> sẽ bắt đầu ngay khi bạn xác nhận. Hệ thống tự động nộp bài khi hết giờ.`
                      : 'Bài tập <strong>không tính giờ</strong>: hệ thống tự động lưu đáp án sau mỗi câu để bạn có thể tạm nghỉ và hôm sau quay lại làm tiếp trước khi bấm Nộp bài.'
                  }
                </div>
              `
          }
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="btnCancelStartExam">Huỷ</button>
        <button type="button" class="btn btn-primary btn-start-exam" id="btnConfirmStartExam"><span>${hasDraft ? 'Làm tiếp' : 'Bắt đầu'}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 5.65A1.5 1.5 0 0 1 9.78 4.38l10.22 6.35a1.5 1.5 0 0 1 0 2.54L9.78 19.62A1.5 1.5 0 0 1 7.5 18.35V5.65Z"/></svg></button>
      `,
      onMount: (modalEl) => {
        modalEl.querySelector('#btnCancelStartExam')?.addEventListener('click', closeModal);
        modalEl.querySelector('#btnConfirmStartExam')?.addEventListener('click', async () => {
          const confirmBtn = modalEl.querySelector('#btnConfirmStartExam');
          let fullExam = asg.exam;
          let fullDraft = myDraft;
          if (fullExam?.isSummary || fullDraft?.isSummary) {
            if (confirmBtn) {
              confirmBtn.disabled = true;
              confirmBtn.textContent = 'Đang tải đề...';
            }
            try {
              const detail = await api.getStudentAssignmentExam(asg.id);
              fullExam = detail?.exam || fullExam;
              fullDraft = !isTimed ? (detail?.draft || null) : null;
            } catch (err) {
              showToast(err.message || 'Không thể tải nội dung đề thi.', 'error');
              if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.textContent = hasDraft ? 'Làm tiếp' : 'Bắt đầu';
              }
              return;
            }
          }
          closeModal();
          clearOpenUnlockTimer();
          if (isStrictTest && document.documentElement.requestFullscreen && !document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
          }
          state.inRunner = true;
          await examRunner.startTaking({
            exam: fullExam,
            assignment: asg,
            studentId: u.id,
            studentName: u.fullName,
            studentClass: u.className,
            isPreview: false,
            strictTestMode: isStrictTest,
            shuffle: Boolean(asg.shuffle),
            timedMode: isTimed,
            durationMinutes: durationMins,
            initialDraft: fullDraft,
            onSaveDraft: !isTimed ? (draftPayload) => api.saveAssignmentDraft(asg.id, draftPayload) : null,
            onSubmitPersist: async ({ answers, result, elapsedSeconds, examSnapshot }) => {
              const res = await api.submitExam({
                assignmentId: asg.id,
                answers,
                result,
                elapsedSeconds,
                examSnapshot,
              });
              if (res?.seedReward) {
                showToast(
                  `🎁 Bạn vừa nhận được 1 Hộp Hạt Giống (${res.seedReward.rarityLabel || 'Bí ẩn'}) vào Khu Vườn Trên Mây (tab Kho game)!`,
                  'success'
                );
              }
              return res;
            },
            onExit: async () => {
              state.inRunner = false;
              await refresh();
            },
          });
        });
      },
    });
  }

  async function openSubmissionReview(subId) {
    let sub = state.data.submissions.find((s) => s.id === subId);
    if (!sub) return;
    let exam = sub.examSnapshot || state.data.examsById?.[sub.examId];
    if (sub.isSummary || !exam || exam.isSummary) {
      try {
        const detail = await api.getSubmissionDetail(subId);
        if (detail?.submission) sub = detail.submission;
        if (detail?.exam) exam = detail.exam;
      } catch (err) {
        showToast(err.message || 'Không thể tải chi tiết bài làm.', 'error');
        return;
      }
    }
    if (!exam) {
      showToast('Không tìm thấy dữ liệu đề thi gốc.', 'error');
      return;
    }
    const asg = state.data.assignments.find((a) => a.id === sub.assignmentId);

    state.inRunner = true;
    await examRunner.openReview({
      exam,
      answers: sub.answers,
      result: sub.result,
      submissionId: sub.id,
      canRegradeEssay: false,
      studentName: sub.studentName,
      studentClass: sub.studentClass,
      elapsedSeconds: sub.elapsedSeconds,
      assignment: {
        title: sub.assignmentTitle,
        dueAt: asg?.dueAt,
        decorTheme: asg?.decorTheme || sub.decorTheme || '',
      },
      onRetry: null,
      onExit: async () => {
        state.inRunner = false;
        await refresh();
      },
    });
  }

  return {
    init: refresh,
    goHome: () => {
      clearOpenUnlockTimer();
      examRunner.cleanup();
      state.inRunner = false;
      state.subTab = 'feed';
      refresh();
    },
    openNotificationTarget: async (ntf) => {
      clearOpenUnlockTimer();
      examRunner.cleanup();
      state.inRunner = false;
      const goTuition = ntf?.type === 'tuition';
      const goExam = !goTuition && (ntf?.type === 'deadline' || (ntf?.linkedAssignmentId && !ntf?.linkedPostId));
      state.subTab = goTuition ? 'tuition' : goExam ? 'exam' : 'feed';
      state.feedSearch = '';
      await refresh();
      if (!goTuition && !goExam && ntf?.linkedPostId) {
        const postIdx = (state.data.posts || []).findIndex((p) => p.id === ntf.linkedPostId);
        if (postIdx >= state.feedLimit) {
          state.feedLimit = postIdx + 5;
          render();
        }
        const postEl = rootEl.querySelector(`[data-post-id="${CSS.escape(ntf.linkedPostId)}"]`);
        if (postEl) {
          postEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          postEl.classList.add('post-card-highlight');
          setTimeout(() => postEl.classList.remove('post-card-highlight'), 1800);
        }
      }
    },
  };
}
