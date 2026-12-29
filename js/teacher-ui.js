import { api } from './api.js?v=20261224c';
import { MATH_CURRICULUM } from './curriculum-data.js?v=20261128a';
import { renderExamThemePickerHtml, bindExamThemePicker } from './exam-themes.js?v=20261221e';
import { buildExLatexQuestion, openExportExamTexModal } from './exam-tex-export.js?v=20261224l';
import {
  extractTextFromPdfFile,
  renderPdfBase64ToPngDataUrl,
  renderPdfBase64AllPagesToPngs,
  cropPdfFiguresFromFile,
  replaceTokensInExamOrDeck,
} from './pdf-reader.js?v=20261201b';

async function resolveExamPendingTikzPdfs(exam, batchPdf, pendingPdfs, onStatus) {
  const hasBatch = Boolean(
    batchPdf && batchPdf.pdfBase64 && Array.isArray(batchPdf.tokens) && batchPdf.tokens.length > 0
  );
  const entries = pendingPdfs && typeof pendingPdfs === 'object' ? Object.entries(pendingPdfs) : [];
  if (!exam || (!hasBatch && entries.length === 0)) return false;

  const totalCount = (hasBatch ? batchPdf.tokens.length : 0) + entries.length;
  onStatus?.(`Đang dựng ảnh độ nét cao cho ${totalCount} hình vẽ TikZ...`);
  const imgHtmlByToken = {};

  if (hasBatch) {
    try {
      const pngs = await renderPdfBase64AllPagesToPngs(batchPdf.pdfBase64, 2.5);
      batchPdf.tokens.forEach((tok, idx) => {
        if (pngs[idx]) {
          imgHtmlByToken[tok] = `<div class="q-figure" data-tikz-compiled="1"><img src="${pngs[idx]}" class="tikz-figure" alt="Hình vẽ TikZ" /></div>`;
        } else {
          imgHtmlByToken[tok] = '<div class="tikz-placeholder">[Không thể dựng trang ảnh hình TikZ]</div>';
        }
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

  replaceTokensInExamOrDeck(exam, imgHtmlByToken);
  return true;
}
import {
  escapeHtml,
  escapeAttr,
  sanitizeMathHtml,
  formatScoreVN,
  formatTime,
  formatDateTimeVN,
  formatDateOnlyVN,
  splitIsoToVnDateTime,
  parseVnDateTimeToIso,
  parseVnDateOnlyToIso,
  getDeadlineStatus,
  defaultVnDateTime,
} from './exam-engine.js?v=20261218b';
import {
  renderFeedList,
  bindFeedEvents,
  openPostComposerModal,
  getTargetStudentsForAssignment,
} from './classroom-feed.js?v=20261224b';
import {
  formatDateVNAdmin,
  getCurrentMonthKey,
  getTodayIsoLocal,
  countMonthUnpaid,
  renderTuitionAdminSection,
  bindTuitionAdminEvents,
} from './tuition-admin.js?v=20261218b';
import {
  renderAnalyticsAdminSection,
  bindAnalyticsAdminEvents,
} from './analytics-admin.js?v=20261124a';
import {
  renderNotificationsAdminSection,
  bindNotificationsAdminEvents,
} from './notifications-admin.js?v=20261205a';
import {
  getTutoringCurrentMonthKey,
  renderTutoringAdminSection,
  bindTutoringAdminEvents,
} from './tutoring-admin.js?v=20261229a';
import {
  getK12DefaultMonthKey,
  renderK12ProgressAdminSection,
  bindK12ProgressAdminEvents,
} from './k12-progress-admin.js?v=20261229c';
import { mountAnimatedDropzone } from './ux-dropzone.js?v=20261124z2';
import { attachJellyTabs, createSaveProgressBar } from './ux-effects.js?v=20261224a';
import {
  normalizeImgKey,
  readImageFileAsDataUrl,
  scanMissingImages,
  scanMissingImagesInQuestion,
  replaceMissingImageInExam,
  extractQuestionImages,
  appendImageToQuestion,
  removeImageFromQuestion,
  normalizeQuestionForLatexEditor,
} from './exam-images.js?v=20261216p';

const SAMPLE_EXTEST_TEX = `\\title{Đề luyện tập Toán 12 — Nạp từ LaTeX ex\\_test}

\\begin{ex}%[2D4N1-1]
Họ nguyên hàm của hàm số $f(x) = 4x^3 - 2x + 5$ là:
\\choice
{\\True $x^4 - x^2 + 5x + C$}
{$12x^2 - 2 + C$}
{$x^4 - 2x^2 + 5x + C$}
{$4x^4 - x^2 + 5x + C$}
\\loigiai{
Ta có $\\displaystyle \\int (4x^3 - 2x + 5)\\,\\mathrm{d}x = x^4 - x^2 + 5x + C$.
}
\\end{ex}

\\begin{ex}%[2D1H2-2]
Cho hàm số $y = x^3 - 3x^2 + 2$. Xét tính đúng sai của các khẳng định sau:
\\choiceTF[t]
{\\True Đạo hàm của hàm số là $y' = 3x^2 - 6x$.}
{Hàm số đạt cực đại tại $x = 2$.}
{\\True Giá trị cực tiểu của hàm số bằng $-2$.}
{\\True Phương trình $y = 0$ có đúng $3$ nghiệm thực phân biệt.}
\\loigiai{
Ta có $y' = 0 \\Leftrightarrow \\hoac{& x = 0 \\\\ & x = 2.}$
\\begin{itemchoice}
\\itemch Đúng vì $y' = 3x^2 - 6x$.
\\itemch Sai vì hàm số đạt cực đại tại $x = 0$ ($y_{\\text{CĐ}} = 2$).
\\itemch Đúng vì $y(2) = -2$.
\\itemch Đúng vì $y_{\\text{CT}} < 0 < y_{\\text{CĐ}}$.
\\end{itemchoice}
}
\\end{ex}

\\begin{ex}%[2D4H3-1]
Tính tích phân $I = \\displaystyle \\int_0^3 (2x - 1)\\,\\mathrm{d}x$.
\\shortans[oly]{6}
\\loigiai{
Ta có $I = \\big[x^2 - x\\big]_0^3 = 6$.
}
\\end{ex}`;

export function createTeacherController({ rootEl, examRunner, uiHelpers, onPresentExam, onExamsLoaded, onOpenLatexBank }) {
  const { showToast, openModal, closeModal, renderMath, setHeaderStatus } = uiHelpers;

  const state = {
    subTab: 'feed', // 'feed' | 'exams' | 'tuition' | 'tutoring' | 'k12-progress' | 'assignments' | 'analytics' | 'notifications' | 'students'
    data: {
      user: null,
      exams: [],
      students: [],
      assignments: [],
      submissions: [],
      posts: [],
      tuition: null,
      tutoring: null,
      k12Progress: null,
      analytics: null,
      modelsSummary: [],
    },
    editingExam: null, // null | cloned exam draft
    editingBaseline: null, // baseline hashes for surgical delta patching
    editorPartTab: 'part1', // 'part1' | 'part2' | 'part3'
    feedClassFilter: 'all',
    feedSearch: '',
    feedLimit: 10,
    examSearch: '',
    examLimit: 15,
    asgLimit: 15,
    subFilterAsg: 'all',
    subSearch: '',
    tuitionMonth: getCurrentMonthKey(),
    tuitionClass: 'all',
    tuitionStatus: 'all',
    tutoringMonth: getTutoringCurrentMonthKey(),
    tutoringStudentId: '',
    k12Month: '',
    analyticsRange: 'all',
    analyticsView: 'students',
    analyticsClass: 'all',
    analyticsGrade: 'all',
    analyticsSearch: '',
    inRunner: false,
  };

  const fullExamCache = new Map();

  async function ensureFullExam(examId) {
    const existing = state.data.exams.find((e) => e.id === examId);
    if (existing && !existing.isSummary) return existing;
    if (fullExamCache.has(examId)) return fullExamCache.get(examId);
    const res = await api.getAdminExam(examId);
    const full = res?.exam;
    if (full) fullExamCache.set(examId, full);
    return full || existing || null;
  }

  async function openAdminSubmissionReview(subId, { asg = null, onExit } = {}) {
    let sub = state.data.submissions.find((s) => s.id === subId);
    let exam = state.data.exams.find((e) => e.id === sub?.examId);
    if (!sub || sub.isSummary || !exam || exam.isSummary) {
      try {
        const detail = await api.getSubmissionDetail(subId);
        if (detail?.submission) sub = detail.submission;
        if (detail?.exam) exam = detail.exam;
      } catch (err) {
        showToast(err.message || 'Không thể tải chi tiết bài nộp.', 'error');
        return;
      }
    }
    if (!sub || !exam) {
      showToast('Không tìm thấy đề gốc của bài nộp này.', 'error');
      return;
    }
    state.inRunner = true;
    await examRunner.openReview({
      exam: sub.examSnapshot || exam,
      answers: sub.answers,
      result: sub.result,
      submissionId: sub.id,
      canRegradeEssay: true,
      studentName: sub.studentName,
      studentClass: sub.studentClass,
      elapsedSeconds: sub.elapsedSeconds,
      assignment: { title: sub.assignmentTitle, decorTheme: asg?.decorTheme || sub.decorTheme || '' },
      onExit: onExit || (() => {
        state.inRunner = false;
        render();
      }),
    });
  }

  async function refresh() {
    try {
      const res = await api.adminOverview();
      fullExamCache.clear();
      state.data = {
        ...res,
        exams: res.exams || [],
        students: res.students || [],
        assignments: res.assignments || [],
        submissions: res.submissions || [],
        posts: res.posts || [],
        tuition: res.tuition || null,
        tutoring: res.tutoring || { students: [] },
        k12Progress: res.k12Progress || null,
        analytics: res.analytics || null,
        modelsSummary: res.modelsSummary || [],
      };
      if (!state.k12Month) {
        state.k12Month = getK12DefaultMonthKey(state.data.k12Progress);
      }
      onExamsLoaded?.(state.data.exams);
      if (!state.inRunner) render();
    } catch (err) {
      showToast(err.message || 'Không thể tải dữ liệu quản trị.', 'error');
    }
  }

  function getKnownClasses() {
    const set = new Set();
    (state.data.students || []).forEach((s) => {
      if (s.className && s.className.trim()) set.add(s.className.trim());
    });
    (state.data.posts || []).forEach((p) => {
      (p.targetClasses || []).forEach((c) => {
        if (c && c.trim()) set.add(c.trim());
      });
    });
    Object.keys(state.data.tuition?.classRateHistory || {}).forEach((c) => {
      if (c && c.trim()) set.add(c.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }

  function filterAdminPosts(posts) {
    const clsFilter = state.feedClassFilter;
    const q = state.feedSearch.trim().toLowerCase();
    return posts.filter((p) => {
      if (clsFilter === '__all_classes__') {
        if (!p.targetAll) return false;
      } else if (clsFilter !== 'all') {
        if (!p.targetAll && !(p.targetClasses || []).includes(clsFilter)) return false;
      }
      if (q) {
        const attNames = (p.attachments || [])
          .map((a) => `${a.title || ''} ${a.fileName || ''} ${a.url || ''}`)
          .join(' ');
        const hay = `${p.title || ''} ${p.content || ''} ${attNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function render() {
    state.inRunner = false;
    setHeaderStatus('');

    if (state.editingExam) {
      renderExamEditor();
      return;
    }

    const {
      exams,
      students,
      assignments,
      submissions,
      posts,
      notifications = [],
      notificationSettings = null,
      pushStats = null,
      tuition,
      tutoring,
      k12Progress,
      analytics,
      modelsSummary,
      storageMode,
      storageError,
    } = state.data;
    const isCloud = storageMode === 'supabase';
    const unpaidCurCount = countMonthUnpaid(students, tuition);
    const pendingNotifCount = notifications.filter((n) => n.status === 'scheduled' || n.status === 'draft').length;
    const tutoringCount = Array.isArray(tutoring?.students) ? tutoring.students.length : 0;

    rootEl.innerHTML = `
      <div class="role-hero teacher-hero">
        <div>
          <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:12px;">
            <div class="hero-eyebrow" style="margin-bottom:0;">Bảng điều khiển Giáo viên</div>
            <button type="button" id="btnOpenStorageHero" class="hero-eyebrow hero-eyebrow-btn" title="${escapeAttr(storageError || 'Bấm để xem & quản lý dung lượng bộ nhớ Supabase')}" style="margin-bottom:0; background:${isCloud ? 'rgba(16, 185, 129, 0.22)' : storageError ? 'rgba(225, 29, 72, 0.28)' : 'rgba(255,255,255,0.12)'}; border-color:${isCloud ? 'rgba(110, 231, 183, 0.5)' : storageError ? 'rgba(254, 205, 211, 0.6)' : 'rgba(255,255,255,0.2)'};">
              ${isCloud ? '● Supabase Cloud • Quản lý bộ nhớ' : storageError ? '⚠ Lỗi Supabase • Kiểm tra bộ nhớ' : '○ Lưu trữ cục bộ • Quản lý bộ nhớ'}
            </button>
          </div>
          <h1 style="margin-bottom:0;">Xin chào thầy Hoàng!</h1>
        </div>
        <div class="kpi-strip">
          <div class="kpi-box"><div class="kpi-num">${posts.length}</div><div class="kpi-lbl">Bài giảng &amp; Tin</div></div>
          <div class="kpi-box"><div class="kpi-num">${exams.length}</div><div class="kpi-lbl">Đề thi</div></div>
          <div class="kpi-box"><div class="kpi-num">${students.length}</div><div class="kpi-lbl">Học sinh</div></div>
          <div class="kpi-box"><div class="kpi-num">${submissions.length}</div><div class="kpi-lbl">Lượt nộp bài</div></div>
        </div>
      </div>

      <div class="teacher-subtabs-wrap">
        <div class="subtab-bar teacher-subtabs is-icon-expand" role="tablist" aria-label="Quản lý lớp học">
          <button
            class="subtab-btn ${state.subTab === 'feed' ? 'active' : ''}"
            data-subtab="feed"
            data-tooltip="Bảng tin (${posts.length})"
            aria-label="Bảng tin"
          >
            <span class="subtab-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/>
                <path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/>
              </svg>
            </span>
            <span class="subtab-lbl">Bảng tin</span>
            <span class="badge badge-neutral subtab-count">${posts.length}</span>
          </button>

          <button
            class="subtab-btn ${state.subTab === 'exams' ? 'active' : ''}"
            data-subtab="exams"
            data-tooltip="Ngân hàng đề thi (${exams.length})"
            aria-label="Ngân hàng đề thi"
          >
            <span class="subtab-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
            </span>
            <span class="subtab-lbl">Ngân hàng đề thi</span>
            <span class="badge badge-neutral subtab-count">${exams.length}</span>
          </button>

          <button
            class="subtab-btn ${state.subTab === 'assignments' ? 'active' : ''}"
            data-subtab="assignments"
            data-tooltip="Bài tập (${assignments.length})"
            aria-label="Bài tập"
          >
            <span class="subtab-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>
              </svg>
            </span>
            <span class="subtab-lbl">Bài tập</span>
            <span class="badge badge-neutral subtab-count">${assignments.length}</span>
          </button>

          <button
            class="subtab-btn ${state.subTab === 'tuition' ? 'active' : ''}"
            data-subtab="tuition"
            data-tooltip="Học phí (${unpaidCurCount > 0 ? `${unpaidCurCount} chưa nộp` : 'Đủ'})"
            aria-label="Học phí"
          >
            <span class="subtab-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>
              </svg>
              ${unpaidCurCount > 0 ? `<span class="subtab-mini-dot" aria-hidden="true">${unpaidCurCount}</span>` : ''}
            </span>
            <span class="subtab-lbl">Học phí</span>
            <span class="badge ${unpaidCurCount > 0 ? 'badge-warning' : 'badge-success'} subtab-count">${unpaidCurCount > 0 ? `${unpaidCurCount} chưa nộp` : 'Đủ'}</span>
          </button>

          <button
            class="subtab-btn ${state.subTab === 'tutoring' ? 'active' : ''}"
            data-subtab="tutoring"
            data-tooltip="Học kèm (${tutoringCount})"
            aria-label="Học kèm"
          >
            <span class="subtab-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
                <path d="M9 16l2 2 4-4"/>
              </svg>
            </span>
            <span class="subtab-lbl">Học kèm</span>
            <span class="badge badge-neutral subtab-count">${tutoringCount}</span>
          </button>

          <button
            class="subtab-btn ${state.subTab === 'k12-progress' ? 'active' : ''}"
            data-subtab="k12-progress"
            data-tooltip="Tiến độ K12"
            aria-label="Tiến độ K12"
          >
            <span class="subtab-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9"/>
                <circle cx="12" cy="12" r="5"/>
                <circle cx="12" cy="12" r="1.5" fill="currentColor"/>
              </svg>
            </span>
            <span class="subtab-lbl">Tiến độ K12</span>
          </button>

          <button
            class="subtab-btn ${state.subTab === 'analytics' ? 'active' : ''}"
            data-subtab="analytics"
            data-tooltip="Thống kê"
            aria-label="Thống kê"
          >
            <span class="subtab-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
              </svg>
            </span>
            <span class="subtab-lbl">Thống kê</span>
          </button>

          <button
            class="subtab-btn ${state.subTab === 'notifications' ? 'active' : ''}"
            data-subtab="notifications"
            data-tooltip="Thông báo (${notifications.length})"
            aria-label="Thông báo"
          >
            <span class="subtab-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
              </svg>
              ${pendingNotifCount > 0 ? `<span class="subtab-mini-dot" aria-hidden="true">${pendingNotifCount}</span>` : ''}
            </span>
            <span class="subtab-lbl">Thông báo</span>
            <span class="badge ${pendingNotifCount > 0 ? 'badge-p1' : 'badge-neutral'} subtab-count">${pendingNotifCount > 0 ? `${pendingNotifCount} chờ` : notifications.length}</span>
          </button>

          <button
            class="subtab-btn ${state.subTab === 'students' ? 'active' : ''}"
            data-subtab="students"
            data-tooltip="Tài khoản học sinh (${students.length})"
            aria-label="Tài khoản học sinh"
          >
            <span class="subtab-ico">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
            </span>
            <span class="subtab-lbl">Tài khoản học sinh</span>
            <span class="badge badge-neutral subtab-count">${students.length}</span>
          </button>
        </div>
      </div>

      <div id="teacherSubContent">
        ${state.subTab === 'feed' ? renderFeedSection() : ''}
        ${state.subTab === 'exams' ? renderExamsSection() : ''}
        ${state.subTab === 'tuition' ? renderTuitionAdminSection({ students, classes: getKnownClasses(), tuition, state }) : ''}
        ${state.subTab === 'tutoring' ? renderTutoringAdminSection({ tutoring, state }) : ''}
        ${state.subTab === 'k12-progress' ? renderK12ProgressAdminSection({ k12Progress, state }) : ''}
        ${state.subTab === 'assignments' ? renderMergedHomeworkSection() : ''}
        ${state.subTab === 'analytics' ? renderAnalyticsAdminSection({ students, classes: getKnownClasses(), modelsSummary, analytics, state }) : ''}
        ${state.subTab === 'notifications' ? renderNotificationsAdminSection({ notifications, notificationSettings, posts, assignments, classes: getKnownClasses(), pushStats, state }) : ''}
        ${state.subTab === 'students' ? renderStudentsSection() : ''}
      </div>
    `;

    bindDashboardEvents();
    attachJellyTabs(rootEl.querySelector('.teacher-subtabs'), {
      key: 'teacher-subtabs',
      itemSelector: '.subtab-btn',
    });
    renderMath(rootEl);
  }

  // =========================================================
  // SUB-TAB 0: CLASSROOM NEWSFEED & MATERIALS
  // =========================================================
  function renderFeedSection() {
    const posts = state.data.posts || [];
    const classes = getKnownClasses();
    const filtered = filterAdminPosts(posts);

    return `
      <div class="section-toolbar">
        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
          <button
            type="button"
            class="feed-post-icon-btn"
            id="btnNewPost"
            aria-label="Đăng bài giảng / tài liệu"
            data-tooltip="Đăng bài giảng / tài liệu"
          >
            <svg class="feed-post-icon-svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path class="fpi-tray" d="M21 15v4a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 19v-4"/>
              <g class="fpi-arrow">
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </g>
            </svg>
          </button>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
          <select id="selFeedClassFilter" class="input-control" style="width:auto; min-width:170px;">
            <option value="all" ${state.feedClassFilter === 'all' ? 'selected' : ''}>Tất cả bài đăng (${posts.length})</option>
            <option value="__all_classes__" ${state.feedClassFilter === '__all_classes__' ? 'selected' : ''}>Gửi tất cả các lớp</option>
            ${classes
              .map(
                (c) =>
                  `<option value="${escapeAttr(c)}" ${state.feedClassFilter === c ? 'selected' : ''}>Lớp ${escapeHtml(c)}</option>`
              )
              .join('')}
          </select>
          <input
            id="inpTeacherFeedSearch"
            type="search"
            class="input-control"
            style="width:230px;"
            placeholder="Tìm bài viết, tài liệu..."
            value="${escapeAttr(state.feedSearch)}"
          />
        </div>
      </div>

      <div id="teacherFeedList">
        ${renderFeedList({
          posts: filtered,
          isAdmin: true,
          assignments: state.data.assignments || [],
          exams: state.data.exams || [],
          students: state.data.students || [],
          submissions: state.data.submissions || [],
          limit: state.feedSearch.trim() ? 0 : state.feedLimit,
          emptyTitle: posts.length ? 'Không tìm thấy bài viết phù hợp' : 'Chưa có bài đăng nào trong lớp học',
          emptyText: posts.length
            ? 'Thử chọn lớp khác hoặc đổi từ khóa tìm kiếm.'
            : 'Nhấn <strong>"Đăng bài giảng / tài liệu"</strong> để đăng video YouTube, handout PDF, hình ảnh hoặc đường link cho học sinh.',
        })}
      </div>
    `;
  }

  // =========================================================
  // SUB-TAB 1: EXAMS MANAGEMENT
  // =========================================================
  function filterAdminExams(exams) {
    const q = state.examSearch.trim().toLowerCase();
    if (!q) return exams;
    return exams.filter((ex) => {
      const hay = `${ex.title || ''} ${ex.code || ''} ${ex.subject || ''} ${ex.description || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function renderExamsListHtml(filtered) {
    const visible = state.examSearch.trim() ? filtered : filtered.slice(0, state.examLimit);
    const remaining = Math.max(0, filtered.length - visible.length);
    if (filtered.length === 0) {
      return `<div class="card panel-card" style="text-align:center; padding:40px; color:var(--text-muted);">
        ${
          state.examSearch.trim()
            ? 'Không tìm thấy đề thi nào khớp từ khóa tìm kiếm.'
            : 'Chưa có đề thi nào. Nhấn <strong>"Nạp đề LaTeX"</strong> hoặc <strong>"+ Tạo đề thủ công"</strong> để bắt đầu.'
        }
      </div>`;
    }
    return `
      ${visible
        .map((ex) => {
          const p1n = ex.partCounts?.part1 ?? (ex.part1?.length || 0);
          const p2n = ex.partCounts?.part2 ?? (ex.part2?.length || 0);
          const p3n = ex.partCounts?.part3 ?? (ex.part3?.length || 0);
          const p4n = ex.partCounts?.part4 ?? (ex.part4?.length || 0);
          const totalQ = Number(ex.totalQuestions) || p1n + p2n + p3n + p4n;
          const missingNames = Array.isArray(ex.missingImageNames)
            ? ex.missingImageNames
            : ex.isSummary
              ? []
              : scanMissingImages(ex).uniqueNames;
          const isPresOnly = Boolean(ex.presentationOnly);
          const startNum = Math.max(1, Math.floor(Number(ex.startQuestionNumber) || 1));
          return `
            <article class="exam-card" style="cursor:default;">
              <div class="exam-card-top">
                <div>
                  <h3 class="exam-card-title">${escapeHtml(ex.title)}</h3>
                  ${ex.description ? `<p class="exam-card-desc">${escapeHtml(ex.description)}</p>` : ''}
                </div>
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; justify-content:flex-end;">
                  ${
                    isPresOnly
                      ? `<span class="badge badge-p2">Chỉ trình chiếu${startNum > 1 ? ` • Từ Câu ${startNum}` : ''}</span>`
                      : startNum > 1
                        ? `<span class="badge badge-neutral">Từ Câu ${startNum}</span>`
                        : ''
                  }
                  ${
                    missingNames.length > 0
                      ? `<span class="badge badge-warning" title="Thiếu ảnh: ${escapeAttr(missingNames.join(', '))}">⚠ Thiếu ${missingNames.length} ảnh</span>`
                      : ''
                  }
                  <span class="badge badge-p1">${escapeHtml(ex.code || 'MĐ')}</span>
                </div>
              </div>

              <div class="exam-card-badges">
                <span class="badge badge-p1">Phần I: ${p1n} câu</span>
                <span class="badge badge-p2">Phần II: ${p2n} câu</span>
                <span class="badge badge-p3">Phần III: ${p3n} câu</span>
                ${p4n > 0 ? `<span class="badge badge-neutral">Phần IV: ${p4n} câu</span>` : ''}
                <span class="badge badge-neutral">${escapeHtml(ex.subject || 'Chưa phân môn')} • ${ex.durationMinutes} phút • ${totalQ} câu</span>
              </div>

              <div class="exam-card-footer" style="justify-content:flex-end;">
                <div class="exam-card-icon-actions">
                  ${
                    isPresOnly
                      ? `
                        <button type="button" class="exam-act-icon-btn is-primary" data-present-exam-card="${ex.id}" data-tooltip="Trình chiếu" aria-label="Trình chiếu">
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
                          </svg>
                        </button>
                      `
                      : `
                        <button type="button" class="exam-act-icon-btn is-primary" data-assign-exam="${ex.id}" data-tooltip="Giao bài tập" aria-label="Giao bài tập">
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                          </svg>
                        </button>
                        <button type="button" class="exam-act-icon-btn is-secondary" data-present-exam-card="${ex.id}" data-tooltip="Trình chiếu" aria-label="Trình chiếu">
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
                          </svg>
                        </button>
                      `
                  }
                  <button type="button" class="exam-act-icon-btn is-secondary" data-export-exam-tex="${ex.id}" data-tooltip="Xuất file .tex" aria-label="Xuất file .tex">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><polyline points="9 15 12 18 15 15"/>
                    </svg>
                  </button>
                  <button type="button" class="exam-act-icon-btn is-secondary" data-edit-exam="${ex.id}" data-tooltip="Tinh chỉnh đề" aria-label="Tinh chỉnh đề">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>
                    </svg>
                  </button>
                  <button type="button" class="exam-act-icon-btn is-secondary" data-preview-exam="${ex.id}" data-tooltip="Xem trước" aria-label="Xem trước">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                    </svg>
                  </button>
                  <button type="button" class="exam-act-icon-btn is-danger" data-delete-exam="${ex.id}" data-tooltip="Xóa đề" aria-label="Xóa đề">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                    </svg>
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
      ${
        remaining > 0
          ? `
            <div class="list-load-more-wrap">
              <button type="button" class="btn btn-secondary list-load-more-btn" id="btnLoadMoreExams">
                Xem thêm đề thi (còn ${remaining} đề)
              </button>
            </div>
          `
          : ''
      }
    `;
  }

  function renderExamsSection() {
    const { exams } = state.data;
    const filtered = filterAdminExams(exams);
    return `
      <div class="section-toolbar">
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button class="btn btn-primary" id="btnImportLatex">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><polyline points="9 15 12 12 15 15"/>
            </svg>
            Nạp đề LaTeX
          </button>
          <button class="btn btn-secondary" id="btnImportWordPdf">Nạp file Word / PDF</button>
          <button class="btn btn-secondary" id="btnNewExam">+ Tạo đề thủ công</button>
        </div>
      </div>

      ${
        exams.length > 0
          ? `
            <div class="exam-bank-filter-bar">
              <input
                id="inpAdminExamSearch"
                type="search"
                class="input-control exam-bank-search"
                placeholder="Tìm nhanh theo tên đề, mã đề, môn học..."
                value="${escapeAttr(state.examSearch)}"
              />
              <span class="exam-bank-count-pill">${filtered.length}/${exams.length} đề thi</span>
            </div>
          `
          : ''
      }

      <div class="exam-list" id="adminExamList">
        ${renderExamsListHtml(filtered)}
      </div>
    `;
  }

  // =========================================================
  // VISUAL EXAM EDITOR (ADD / EDIT EXAM & QUESTIONS)
  // =========================================================
  function openNewExamEditor() {
    state.editingExam = {
      id: null, // null means create new
      title: 'Đề kiểm tra mới',
      subject: 'Toán học 12',
      code: 'MĐ ' + String(Math.floor(100 + Math.random() * 899)),
      durationMinutes: 45,
      description: '',
      scoring: {
        part1PerQuestion: 0.25,
        part2Progressive: [0, 0.1, 0.25, 0.5, 1.0],
        part3PerQuestion: 0.5,
      },
      part1: [
        {
          id: 'p1-' + Date.now().toString(36),
          topic: '',
          stem: '',
          options: [
            { key: 'A', text: '' },
            { key: 'B', text: '' },
            { key: 'C', text: '' },
            { key: 'D', text: '' },
          ],
          answer: 'A',
          explanation: '',
        },
      ],
      part2: [],
      part3: [],
      part4: [],
    };
    state.editorPartTab = 'part1';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function extractEditorMetaSnapshot(ex) {
    return {
      title: String(ex?.title || '').trim(),
      subject: String(ex?.subject || '').trim(),
      code: String(ex?.code || '').trim(),
      durationMinutes: Math.max(1, Number(ex?.durationMinutes) || 45),
      description: String(ex?.description || '').trim(),
      presentationOnly: Boolean(ex?.presentationOnly),
      startQuestionNumber: Math.max(1, Math.floor(Number(ex?.startQuestionNumber) || 1)),
      scoring: ex?.scoring || {
        part1PerQuestion: 0.25,
        part2Progressive: [0, 0.1, 0.25, 0.5, 1.0],
        part3PerQuestion: 0.5,
      },
    };
  }

  function stripTransientQuestionKeys(q) {
    if (!q || typeof q !== 'object') return q;
    const out = {};
    for (const [k, v] of Object.entries(q)) {
      if (k.startsWith('_')) continue;
      out[k] = v;
    }
    return out;
  }

  function canonicalQuestionJson(q) {
    return JSON.stringify(stripTransientQuestionKeys(q));
  }

  function buildEditorExamBaseline(ex) {
    const parts = {};
    for (const pk of ['part1', 'part2', 'part3', 'part4']) {
      const list = Array.isArray(ex?.[pk]) ? ex[pk] : [];
      const order = [];
      const hashes = new Map();
      list.forEach((q, idx) => {
        if (!q.id) q.id = `${pk}-${Date.now().toString(36)}-${idx}`;
        order.push(q.id);
        hashes.set(q.id, canonicalQuestionJson(q));
      });
      parts[pk] = { order, hashes };
    }
    return {
      meta: extractEditorMetaSnapshot(ex),
      parts,
    };
  }

  function computeEditorExamDelta(ex, baseline) {
    if (!ex || !baseline) return null;
    const curMeta = extractEditorMetaSnapshot(ex);
    const metaPatch = {};
    let metaChanged = false;
    for (const key of Object.keys(curMeta)) {
      if (JSON.stringify(curMeta[key]) !== JSON.stringify(baseline.meta[key])) {
        metaPatch[key] = curMeta[key];
        metaChanged = true;
      }
    }

    const partPatches = {};
    let changedQuestionsCount = 0;
    let partsChanged = false;
    for (const pk of ['part1', 'part2', 'part3', 'part4']) {
      const list = Array.isArray(ex[pk]) ? ex[pk] : [];
      const basePart = baseline.parts[pk] || { order: [], hashes: new Map() };
      const order = [];
      const changed = {};
      let partDirty = false;
      list.forEach((q, idx) => {
        if (!q.id) q.id = `${pk}-${Date.now().toString(36)}-${idx}`;
        order.push(q.id);
        const h = canonicalQuestionJson(q);
        if (basePart.hashes.get(q.id) !== h) {
          changed[q.id] = stripTransientQuestionKeys(q);
          partDirty = true;
          changedQuestionsCount += 1;
        }
      });
      const orderChanged =
        order.length !== basePart.order.length || order.some((id, i) => id !== basePart.order[i]);
      if (partDirty || orderChanged) {
        partPatches[pk] = { order, changed };
        partsChanged = true;
      }
    }

    return {
      hasChanges: metaChanged || partsChanged,
      metaChanged,
      partsChanged,
      changedQuestionsCount,
      payload: {
        ...(metaChanged ? { metadata: metaPatch } : {}),
        ...(partsChanged ? { partPatches } : {}),
      },
    };
  }

  async function openEditExamEditor(examId) {
    let found = null;
    try {
      found = await ensureFullExam(examId);
    } catch (err) {
      showToast(err.message || 'Không thể tải nội dung đề thi để tinh chỉnh.', 'error');
      return;
    }
    if (!found) return;
    state.editingExam = structuredClone(found);
    state.editingExam.part1 = state.editingExam.part1 || [];
    state.editingExam.part2 = state.editingExam.part2 || [];
    state.editingExam.part3 = state.editingExam.part3 || [];
    state.editingExam.part4 = state.editingExam.part4 || [];
    state.editingExam.scoring = state.editingExam.scoring || {
      part1PerQuestion: 0.25,
      part2Progressive: [0, 0.1, 0.25, 0.5, 1.0],
      part3PerQuestion: 0.5,
    };
    for (const pk of ['part1', 'part2', 'part3', 'part4']) {
      state.editingExam[pk].forEach((q, idx) => {
        if (!q.id) q.id = `${pk}-${Date.now().toString(36)}-${idx}`;
        normalizeQuestionForLatexEditor(q);
      });
    }
    state.editingBaseline = buildEditorExamBaseline(state.editingExam);
    state.editorPartTab =
      state.editingExam.part1.length > 0
        ? 'part1'
        : state.editingExam.part2.length > 0
          ? 'part2'
          : state.editingExam.part3.length > 0
            ? 'part3'
            : state.editingExam.part4.length > 0
              ? 'part4'
              : 'part1';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderEditorQuestionMediaBar(q, idx) {
    normalizeQuestionForLatexEditor(q);
    const imgs = extractQuestionImages(q);
    const missing = scanMissingImagesInQuestion(q);
    const hasFigTex = Boolean((q.figureTex || '').trim());
    return `
      <div class="ed-media-zone">
        <div class="ed-media-bar">
          <button type="button" class="btn btn-secondary btn-sm ed-img-add-btn" data-ed-add-img="${idx}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
            </svg>
            Chèn ảnh PNG / JPG (chọn nhiều ảnh)
          </button>
          <button type="button" class="btn btn-ghost btn-sm" data-ed-toggle-figtex="${idx}">
            ${hasFigTex ? 'Mã ảnh LaTeX (TikZ) đang mở' : '+ Thêm mã ảnh LaTeX (TikZ)'}
          </button>
          <span class="ed-media-hint">Hỗ trợ dán ảnh (Ctrl+V), chèn nhiều ảnh PNG/JPG hoặc mã TikZ song song</span>
        </div>
        ${
          missing.length > 0
            ? `
              <div class="ed-missing-chips">
                ${missing
                  .map(
                    (name) => `
                  <button type="button" class="ed-missing-chip" data-ed-fill-missing="${escapeAttr(name)}" title="Bấm để tải ảnh thay thế cho ${escapeAttr(name)}">
                    <span>⚠ Thiếu ảnh: <strong>${escapeHtml(name)}</strong></span>
                    <span class="ed-missing-chip-act">Tải ảnh lên</span>
                  </button>
                `
                  )
                  .join('')}
              </div>
            `
            : ''
        }
        ${
          imgs.length > 0
            ? `
              <div class="ed-img-thumbs">
                ${imgs
                  .map(
                    (im) => `
                  <div class="ed-img-thumb">
                    <img src="${escapeAttr(im.src)}" alt="${escapeAttr(im.alt)}" />
                    <button type="button" class="ed-img-del" data-ed-del-img-q="${idx}" data-ed-del-img-field="${escapeAttr(im.field)}" data-ed-del-img-idx="${im.localIdx}" title="Xóa ảnh này" aria-label="Xóa ảnh">✕</button>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
            : ''
        }
        <div class="ed-figtex-wrap ${hasFigTex || q._showFigTex ? '' : 'hidden'}" data-ed-figtex-box="${idx}">
          <label class="ed-figtex-lbl">Mã ảnh LaTeX (TikZ — dùng riêng hoặc song song với ảnh PNG/JPG, tự biên dịch khi lưu)</label>
          <textarea
            class="input-control ed-latex-ta"
            rows="4"
            data-field="figureTex"
            placeholder="\\begin{tikzpicture}&#10;  ...&#10;\\end{tikzpicture}"
          >${escapeHtml(q.figureTex || '')}</textarea>
        </div>
      </div>
    `;
  }

  function renderExamEditor() {
    const ex = state.editingExam;
    ex.part4 = ex.part4 || [];
    const isNew = !ex.id;
    const pTab = state.editorPartTab;
    const missingInfo = scanMissingImages(ex);

    rootEl.innerHTML = `
      <div class="exam-topbar">
        <div class="exam-topbar-left">
          <button type="button" class="icon-back-btn" id="btnCancelEditor" data-tooltip="Hủy &amp; Quay lại" aria-label="Hủy và quay lại">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
            </svg>
          </button>
          <div class="exam-topbar-info">
            <h2>${isNew ? 'Tạo đề thi mới (Chuẩn BGD 2025)' : `Tinh chỉnh đề thi: ${escapeHtml(ex.title)}`}</h2>
            <div class="exam-topbar-meta">
              <span>Phần I: <strong>${ex.part1.length}</strong> câu • Phần II: <strong>${ex.part2.length}</strong> câu • Phần III: <strong>${ex.part3.length}</strong> câu${ex.part4.length ? ` • Phần IV: <strong>${ex.part4.length}</strong> câu` : ''}</span>
            </div>
          </div>
        </div>
        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="exam-act-icon-btn is-secondary" id="btnExportEditingExamTex" data-tooltip="Xuất đề ra .tex" aria-label="Xuất đề ra .tex">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><polyline points="9 15 12 18 15 15"/>
            </svg>
          </button>
          <button class="btn btn-primary btn-sm" id="btnSaveExamEditor">Lưu đề thi</button>
        </div>
      </div>

      <div id="edSaveProgressWrap" class="hidden" style="margin-bottom:16px;"></div>

      ${
        missingInfo.uniqueNames.length > 0
          ? `
            <div class="ed-missing-banner">
              <div class="ed-missing-banner-top">
                <div>
                  <strong>⚠ Đề thi đang thiếu ${missingInfo.uniqueNames.length} ảnh minh họa (\\includegraphics)</strong>
                  <p>Bấm vào từng tên ảnh để chọn tệp, hoặc tải hàng loạt ảnh cùng lúc (tự khớp theo tên file như <code>im29.png</code>).</p>
                </div>
                <button type="button" class="btn btn-primary btn-sm" id="btnEdBulkUploadImgs">Tải nhiều ảnh tự khớp tên</button>
              </div>
              <div class="ed-missing-chips">
                ${missingInfo.uniqueNames
                  .map(
                    (name) => `
                  <button type="button" class="ed-missing-chip" data-ed-fill-missing="${escapeAttr(name)}">
                    <span><strong>${escapeHtml(name)}</strong></span>
                    <span class="ed-missing-chip-act">Chọn ảnh</span>
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
          : ''
      }

      <!-- Exam Metadata Form -->
      <div class="card panel-card" style="margin-bottom:20px;">
        <h3>Thông tin chung &amp; Thang điểm</h3>
        <div class="form-grid-3">
          <div class="form-group" style="grid-column: span 2;">
            <label>Tên đề thi *</label>
            <input class="input-control" id="edTitle" value="${escapeAttr(ex.title)}" />
          </div>
          <div class="form-group">
            <label>Mã đề</label>
            <input class="input-control" id="edCode" value="${escapeAttr(ex.code)}" />
          </div>
          <div class="form-group">
            <label>Môn học</label>
            <input class="input-control" id="edSubject" value="${escapeAttr(ex.subject)}" />
          </div>
          <div class="form-group">
            <label>Thời gian làm bài (phút)</label>
            <input class="input-control" type="number" min="1" max="240" id="edDuration" value="${ex.durationMinutes}" />
          </div>
          <div class="form-group">
            <label>Điểm mỗi câu Phần I / Phần III</label>
            <div style="display:flex; gap:8px;">
              <input class="input-control" type="number" step="0.05" id="edScoreP1" value="${ex.scoring.part1PerQuestion}" title="Điểm Phần I" />
              <input class="input-control" type="number" step="0.05" id="edScoreP3" value="${ex.scoring.part3PerQuestion}" title="Điểm Phần III" />
            </div>
          </div>
        </div>
        <div class="form-group">
          <label>Mô tả ngắn</label>
          <input class="input-control" id="edDesc" value="${escapeAttr(ex.description || '')}" />
        </div>
        <div class="imp-pres-bar" style="margin-bottom:0;">
          <label class="checkbox-pill" style="margin:0;">
            <input type="checkbox" id="edPresentationOnly" ${ex.presentationOnly ? 'checked' : ''} />
            <span>Chỉ để trình chiếu</span>
          </label>
          <div id="edStartNumWrap" class="imp-start-num-wrap ${ex.presentationOnly ? '' : 'hidden'}">
            <span>STT bắt đầu của Câu 1:</span>
            <input type="number" min="1" max="999" id="edStartNum" class="input-control input-compact" style="width:80px; text-align:center;" value="${Math.max(1, Math.floor(Number(ex.startQuestionNumber) || 1))}" />
          </div>
        </div>
      </div>

      <!-- Part Switcher -->
      <div class="section-toolbar">
        <div class="subtab-bar" style="margin-bottom:0;">
          <button class="subtab-btn ${pTab === 'part1' ? 'active' : ''}" data-ed-part="part1">
            Phần I (${ex.part1.length})
          </button>
          <button class="subtab-btn ${pTab === 'part2' ? 'active' : ''}" data-ed-part="part2">
            Phần II (${ex.part2.length})
          </button>
          <button class="subtab-btn ${pTab === 'part3' ? 'active' : ''}" data-ed-part="part3">
            Phần III (${ex.part3.length})
          </button>
          <button class="subtab-btn ${pTab === 'part4' ? 'active' : ''}" data-ed-part="part4">
            Phần IV (${ex.part4.length})
          </button>
        </div>
        <button class="btn btn-primary btn-sm" id="btnAddQuestion">+ Thêm câu hỏi vào ${pTab === 'part1' ? 'Phần I' : pTab === 'part2' ? 'Phần II' : pTab === 'part3' ? 'Phần III' : 'Phần IV'}</button>
      </div>

      <div id="editorQuestionsList">
        ${pTab === 'part1' ? renderEditorPart1(ex.part1) : ''}
        ${pTab === 'part2' ? renderEditorPart2(ex.part2) : ''}
        ${pTab === 'part3' ? renderEditorPart3(ex.part3) : ''}
        ${pTab === 'part4' ? renderEditorPart4(ex.part4) : ''}
      </div>
    `;

    bindEditorEvents();
    const qListEl = rootEl.querySelector('#editorQuestionsList');
    if (qListEl) renderMath?.(qListEl);
  }

  function readBalancedEditorArg(str, startIdx, openCh = '{', closeCh = '}') {
    let i = startIdx;
    while (i < str.length && /\s/.test(str[i])) i++;
    if (i >= str.length || str[i] !== openCh) return [null, startIdx];
    let depth = 0;
    const contentStart = i + 1;
    while (i < str.length) {
      if (str[i] === '\\' && i + 1 < str.length) {
        i += 2;
        continue;
      }
      if (str[i] === openCh) depth++;
      else if (str[i] === closeCh) {
        depth--;
        if (depth === 0) return [str.slice(contentStart, i), i + 1];
      }
      i++;
    }
    return [null, startIdx];
  }

  function formatEditorLatexFragmentForPreview(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    if (/<(?:table|div\s+class="tex-list|div\s+class="q-figure)/i.test(s)) {
      return sanitizeMathHtml(s);
    }

    const placeholders = [];
    const addPh = (html) => {
      placeholders.push(html);
      return `@@EDPH_${placeholders.length - 1}@@`;
    };

    s = s.replace(
      /\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/g,
      () => addPh('<div class="ed-tikz-preview-note">Hình vẽ TikZ — bấm <strong>Cập nhật tức thì</strong> để dựng hình vẽ sắc nét</div>')
    );

    s = s.replace(/\\begin\{tabular\}(?:\[[^\]]*\])?\{[^}]*\}([\s\S]*?)\\end\{tabular\}/g, (_, body) => {
      const cleaned = body.replace(/\\(?:hline|cline\{[^}]*\}|toprule|midrule|bottomrule)/g, '');
      const rows = cleaned
        .split(/\\\\/)
        .map((r) => r.trim())
        .filter(Boolean);
      if (!rows.length) return '';
      const htmlRows = rows.map((row, ri) => {
        const tag = ri === 0 ? 'th' : 'td';
        const cells = row
          .split('&')
          .map((c) => `<${tag}>${formatEditorLatexFragmentForPreview(c.trim())}</${tag}>`)
          .join('');
        return `<tr>${cells}</tr>`;
      });
      const tbl =
        htmlRows.length > 1
          ? `<div class="q-table-wrap"><table class="q-table"><thead>${htmlRows[0]}</thead><tbody>${htmlRows.slice(1).join('')}</tbody></table></div>`
          : `<div class="q-table-wrap"><table class="q-table"><tbody>${htmlRows.join('')}</tbody></table></div>`;
      return addPh(tbl);
    });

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
        const [inner, endPos] = readBalancedEditorArg(input, after, '{', '}');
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

    s = replaceCmd1(s, 'heva', (inn) => `\\left\\{\\begin{aligned}${inn}\\end{aligned}\\right.`);
    s = replaceCmd1(s, 'hoac', (inn) => `\\left[\\begin{aligned}${inn}\\end{aligned}\\right.`);
    s = s.replace(/\\vec\{([^}]+)\}/g, '\\overrightarrow{$1}');
    s = s.replace(/\\vec\s+([A-Za-z0-9])\b/g, '\\overrightarrow{$1}');

    // Normalize display math environments (align, align*, eqnarray, flalign, alignat, gather, multline, equation)
    s = s.replace(/\\begin\{(align|eqnarray|flalign)\*?\}([\s\S]*?)\\end\{\1\*?\}/g, (_, _env, body) => `$$\\begin{aligned}${body}\\end{aligned}$$`);
    s = s.replace(/\\begin\{(alignat)\*?\}([\s\S]*?)\\end\{\1\*?\}/g, (_, _env, body) => `$$\\begin{alignedat}${body}\\end{alignedat}$$`);
    s = s.replace(/\\begin\{(gather|multline)\*?\}([\s\S]*?)\\end\{\1\*?\}/g, (_, _env, body) => `$$\\begin{gathered}${body}\\end{gathered}$$`);
    s = s.replace(/\\begin\{(equation)\*?\}([\s\S]*?)\\end\{\1\*?\}/g, (_, _env, body) => `$$${body}$$`);

    // Protect math spans before HTML escaping and newline -> <br/> conversion
    const mathPh = [];
    const addMathPh = (m) => {
      mathPh.push(escapeHtml(m));
      return `@@EDMATH_${mathPh.length - 1}@@`;
    };
    s = s.replace(/\$\$[\s\S]*?\$\$/g, addMathPh);
    s = s.replace(/\\\[[\s\S]*?\\\]/g, addMathPh);
    s = s.replace(/\\\([\s\S]*?\\\)/g, addMathPh);
    s = s.replace(/(?<!\\)\$(?!\$)(?:\\.|[^$\\])+\$/g, addMathPh);

    s = escapeHtml(s);

    s = replaceCmd1(s, 'textbf', (inn) => `<strong>${inn}</strong>`);
    s = replaceCmd1(s, 'textit', (inn) => `<em>${inn}</em>`);
    s = replaceCmd1(s, 'underline', (inn) => `<u>${inn}</u>`);

    s = s.replace(/\\begin\{itemchoice\}([\s\S]*?)\\end\{itemchoice\}/g, (_, body) => {
      const parts = body.split(/\\itemch\b/).map((x) => x.trim()).filter(Boolean);
      const lbls = ['a', 'b', 'c', 'd'];
      return `<div class="tex-list is-enum">${parts
        .map((p, idx) => `<div class="tex-list-item"><span class="tex-list-lbl">${lbls[idx] || idx + 1})</span><div class="tex-list-body">${p}</div></div>`)
        .join('')}</div>`;
    });

    const listRe = /\\begin\{(itemize|enumerate|listEX)\}(?:\[([^\]]*)\])?(?:\[([^\]]*)\])?((?:(?!\\begin\{(?:itemize|enumerate|listEX)\})[\s\S])*?)\\end\{\1\}/g;
    for (let pass = 0; pass < 6; pass++) {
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
            return `<div class="tex-list-item"><span class="tex-list-lbl">${lbl}</span><div class="tex-list-body">${seg}</div></div>`;
          }
          return `<div class="tex-list-item"><span class="tex-list-lbl is-bullet">•</span><div class="tex-list-body">${seg}</div></div>`;
        });
        return `<div class="tex-list ${isEnum ? 'is-enum' : 'is-itemize'}">${htmlItems.join('')}</div>`;
      });
      if (!changed) break;
    }

    s = s.replace(/\\\\(?:\s*\[[^\]]*\])?/g, (m, offset, full) => {
      const before = full.slice(0, offset);
      const opens = (before.match(/\\begin\{(aligned|align\*?|alignat\*?|eqnarray\*?|gather\*?|gathered|array|matrix|pmatrix|bmatrix|vmatrix|cases|tabular|split|multline\*?)\}/g) || []).length;
      const closes = (before.match(/\\end\{(aligned|align\*?|alignat\*?|eqnarray\*?|gather\*?|gathered|array|matrix|pmatrix|bmatrix|vmatrix|cases|tabular|split|multline\*?)\}/g) || []).length;
      return opens > closes ? m : '<br/>';
    });
    s = s.replace(/\n{2,}/g, '<br/>').replace(/\n/g, '<br/>');

    mathPh.forEach((ph, idx) => {
      s = s.replace(`@@EDMATH_${idx}@@`, () => ph);
    });
    placeholders.forEach((ph, idx) => {
      s = s.replace(`@@EDPH_${idx}@@`, () => ph);
    });
    return sanitizeMathHtml(s.trim());
  }

  function renderEditorQuestionPreviewInnerHtml(part, q) {
    const stemSrc = typeof q.stemTex === 'string' && q.stemTex.trim() ? q.stemTex : q.stem || '';
    const stemHtml = formatEditorLatexFragmentForPreview(stemSrc);
    const hasFigHtml = Boolean(String(q.figureHtml || '').trim());
    const hasUncompiledFigTex = Boolean(String(q.figureTex || '').trim()) && !hasFigHtml;
    const figBlock = hasFigHtml
      ? `<div class="ed-prev-fig">${q.figureHtml}</div>`
      : hasUncompiledFigTex
        ? `<div class="ed-tikz-preview-note">Có mã ảnh TikZ — bấm <strong>Cập nhật tức thì</strong> để dựng ảnh thật</div>`
        : '';

    let bodyHtml = '';
    if (part === 'part1') {
      const opts = Array.isArray(q.options) ? q.options : [];
      bodyHtml = `
        <div class="ed-prev-mcq-grid">
          ${opts
            .map((opt) => {
              const isAns = opt.key === q.answer;
              return `
                <div class="ed-prev-mcq-opt ${isAns ? 'is-correct' : ''}">
                  <span class="ed-prev-opt-key">${escapeHtml(opt.key)}</span>
                  <div class="ed-prev-opt-val">${formatEditorLatexFragmentForPreview(opt.text || '') || '<em class="ed-prev-empty">(Trống)</em>'}</div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    } else if (part === 'part2') {
      const stmts = Array.isArray(q.statements) ? q.statements : [];
      bodyHtml = `
        <div class="ed-prev-tf-list">
          ${stmts
            .map(
              (st) => `
                <div class="ed-prev-tf-row">
                  <span class="ed-prev-tf-key">${escapeHtml(st.key)})</span>
                  <div class="ed-prev-tf-val">${formatEditorLatexFragmentForPreview(st.text || '') || '<em class="ed-prev-empty">(Trống)</em>'}</div>
                  <span class="ed-prev-tf-ans ${st.answer ? 'is-true' : 'is-false'}">${st.answer ? 'Đúng' : 'Sai'}</span>
                </div>
              `
            )
            .join('')}
        </div>
      `;
    } else if (part === 'part3') {
      bodyHtml = `
        <div class="ed-prev-short-ans">
          <span>Đáp số chuẩn:</span>
          <strong>${escapeHtml(q.answer || '—')}</strong>
        </div>
      `;
    } else if (part === 'part4' && String(q.answer || '').trim()) {
      bodyHtml = `
        <div class="ed-prev-short-ans is-essay">
          <span>Đáp số:</span>
          <div>${formatEditorLatexFragmentForPreview(q.answer || '')}</div>
        </div>
      `;
    }

    const expSrc = typeof q.explanationTex === 'string' && q.explanationTex.trim() ? q.explanationTex : q.explanation || '';
    const expHtml = expSrc
      ? `
        <div class="ed-prev-sol">
          <div class="ed-prev-sol-lbl">Lời giải / Hướng dẫn chấm</div>
          <div class="ed-prev-sol-body">${formatEditorLatexFragmentForPreview(expSrc)}</div>
        </div>
      `
      : '';

    return `
      <div class="ed-prev-stem q-stem">${stemHtml || '<em class="ed-prev-empty">Chưa nhập đề bài...</em>'}</div>
      ${figBlock}
      ${bodyHtml}
      ${expHtml}
    `;
  }

  function renderEditorQuestionPreviewBodyContent(part, q) {
    if (q?._showLatex) {
      return `<pre class="qb-raw-pre allow-select"><code>${escapeHtml(buildExLatexQuestion(part, q))}</code></pre>`;
    }
    return renderEditorQuestionPreviewInnerHtml(part, q);
  }

  function renderEditorQuestionPreviewBox(part, q, idx, displayNum) {
    const collapsed = Boolean(q._previewCollapsed);
    const showRaw = Boolean(q._showLatex);
    const hasExamId = Boolean(state.editingExam?.id);
    return `
      <div class="ed-q-preview-box ${collapsed ? 'is-collapsed' : ''}" data-ed-preview-box="${idx}">
        <div class="ed-q-preview-head">
          <div class="ed-q-preview-head-left">
            <span class="ed-q-preview-title" data-ed-preview-title="${idx}">${showRaw ? `Mã LaTeX · Câu ${displayNum}` : `Xem trước · Câu ${displayNum}`}</span>
            <span class="ed-q-preview-status" data-ed-preview-status="${idx}">Tự động hiển thị</span>
          </div>
          <div class="ed-q-preview-head-right">
            <button
              type="button"
              class="btn btn-primary btn-sm ed-q-instant-btn"
              data-ed-instant-update="${idx}"
              title="${hasExamId ? 'Cập nhật xem trước (gồm cả TikZ) và lưu tức thì câu này lên đề thi' : 'Cập nhật xem trước tức thì (gồm cả biên dịch TikZ)'}"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
              </svg>
              <span>${hasExamId ? 'Cập nhật tức thì' : 'Cập nhật preview'}</span>
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-sm ed-q-toggle-prev-btn"
              data-ed-toggle-preview="${idx}"
            >${collapsed ? 'Hiện' : 'Thu gọn'}</button>
          </div>
        </div>
        <div class="ed-q-preview-body ${collapsed ? 'hidden' : ''}" data-ed-preview-body="${idx}">
          ${renderEditorQuestionPreviewBodyContent(part, q)}
        </div>
      </div>
    `;
  }

  function renderEditorQuestionOrderControls(idx, total, startNum = 1, q = null) {
    const posOpts = Array.from({ length: total }, (_, i) =>
      `<option value="${i}" ${i === idx ? 'selected' : ''}>Vị trí ${startNum + i}</option>`
    ).join('');
    const showRaw = Boolean(q?._showLatex);
    return `
      <div class="ed-q-head-actions">
        ${
          total > 1
            ? `
              <select class="ed-q-pos-select" data-move-q-to="${idx}" title="Chuyển câu hỏi tới vị trí khác trong phần">
                ${posOpts}
              </select>
              <button type="button" class="btn btn-secondary btn-sm ed-q-move-btn" data-move-q-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Đưa lên trên" aria-label="Đưa câu hỏi lên trên">↑</button>
              <button type="button" class="btn btn-secondary btn-sm ed-q-move-btn" data-move-q-down="${idx}" ${idx === total - 1 ? 'disabled' : ''} title="Đưa xuống dưới" aria-label="Đưa câu hỏi xuống dưới">↓</button>
            `
            : ''
        }
        <button type="button" class="qb-icon-btn ${showRaw ? 'is-active' : ''}" data-ed-toggle-tex="${idx}" title="Xem / ẩn mã LaTeX gốc" aria-label="Mã LaTeX">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
        </button>
        <button type="button" class="qb-icon-btn" data-ed-copy-tex="${idx}" title="Copy mã LaTeX câu này" aria-label="Copy mã LaTeX">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>
        <button type="button" class="btn btn-secondary btn-sm ed-q-save-bank-btn" data-save-q-bank="${idx}" title="Lưu câu hỏi này vào Ngân hàng câu hỏi">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <ellipse cx="12" cy="5" rx="9" ry="3"/>
            <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
            <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>
          </svg>
          Lưu vào NHCH
        </button>
        <button type="button" class="btn btn-danger-outline btn-sm" data-del-q="${idx}">Xóa câu</button>
      </div>
    `;
  }

  function renderEditorPart1(list) {
    if (!list.length) {
      return `<div class="card panel-card" style="text-align:center; color:var(--text-muted); padding:32px;">Chưa có câu hỏi nào ở Phần I. Nhấn <strong>"+ Thêm câu hỏi"</strong> ở góc phải.</div>`;
    }
    const startNum = Math.max(1, Math.floor(Number(state.editingExam?.startQuestionNumber) || 1));
    return list
      .map((q, idx) => {
        normalizeQuestionForLatexEditor(q);
        return `
      <div class="card editor-q-card" data-q-idx="${idx}">
        <div class="editor-q-head">
          <span class="badge badge-p1">Phần I • Câu ${startNum + idx}</span>
          ${renderEditorQuestionOrderControls(idx, list.length, startNum, q)}
        </div>
        <div class="ed-q-split ${q._previewCollapsed ? 'is-prev-collapsed' : ''}" data-ed-split="${idx}">
          <div class="ed-q-edit-col">
            <div class="form-group">
              <label>Đề bài</label>
              <textarea class="input-control ed-latex-ta" rows="3" data-field="stemTex">${escapeHtml(q.stemTex)}</textarea>
              ${renderEditorQuestionMediaBar(q, idx)}
            </div>
            <div class="form-row-2">
              ${q.options
                .map(
                  (opt, oi) => `
                <div class="form-group" style="margin-bottom:8px;">
                  <label style="display:flex; justify-content:space-between;">
                    <span>Đáp án ${opt.key}</span>
                    <label style="display:inline-flex; align-items:center; gap:4px; cursor:pointer; font-weight:700; color:${q.answer === opt.key ? 'var(--success)' : 'var(--text-muted)'};">
                      <input type="radio" name="p1-ans-${idx}" value="${opt.key}" data-field="answer" ${q.answer === opt.key ? 'checked' : ''} />
                      Đáp án đúng
                    </label>
                  </label>
                  <input class="input-control ed-latex-inp" data-opt-idx="${oi}" value="${escapeAttr(opt.text)}" />
                </div>
              `
                )
                .join('')}
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label>Lời giải / Hướng dẫn chấm</label>
              <textarea class="input-control ed-latex-ta" rows="2" data-field="explanationTex">${escapeHtml(q.explanationTex || '')}</textarea>
            </div>
          </div>
          <div class="ed-q-prev-col">
            ${renderEditorQuestionPreviewBox('part1', q, idx, startNum + idx)}
          </div>
        </div>
      </div>
    `;
      })
      .join('');
  }

  function renderEditorPart2(list) {
    if (!list.length) {
      return `<div class="card panel-card" style="text-align:center; color:var(--text-muted); padding:32px;">Chưa có câu hỏi nào ở Phần II. Nhấn <strong>"+ Thêm câu hỏi"</strong> ở góc phải.</div>`;
    }
    const startNum = Math.max(1, Math.floor(Number(state.editingExam?.startQuestionNumber) || 1));
    return list
      .map((q, idx) => {
        normalizeQuestionForLatexEditor(q);
        return `
      <div class="card editor-q-card" data-q-idx="${idx}">
        <div class="editor-q-head">
          <span class="badge badge-p2">Phần II • Câu ${startNum + idx}</span>
          ${renderEditorQuestionOrderControls(idx, list.length, startNum, q)}
        </div>
        <div class="ed-q-split ${q._previewCollapsed ? 'is-prev-collapsed' : ''}" data-ed-split="${idx}">
          <div class="ed-q-edit-col">
            <div class="form-group">
              <label>Đề dẫn</label>
              <textarea class="input-control ed-latex-ta" rows="3" data-field="stemTex">${escapeHtml(q.stemTex)}</textarea>
              ${renderEditorQuestionMediaBar(q, idx)}
            </div>
            <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:12px;">
              ${q.statements
                .map(
                  (st, si) => `
                <div style="display:grid; grid-template-columns: 28px 1fr 112px; gap:8px; align-items:center;">
                  <strong style="color:var(--p2-text);">${st.key})</strong>
                  <input class="input-control ed-latex-inp" data-st-text="${si}" value="${escapeAttr(st.text)}" />
                  <select class="input-control" data-st-ans="${si}">
                    <option value="true" ${st.answer ? 'selected' : ''}>Đúng</option>
                    <option value="false" ${!st.answer ? 'selected' : ''}>Sai</option>
                  </select>
                </div>
              `
                )
                .join('')}
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label>Lời giải / Hướng dẫn chấm</label>
              <textarea class="input-control ed-latex-ta" rows="2" data-field="explanationTex">${escapeHtml(q.explanationTex || '')}</textarea>
            </div>
          </div>
          <div class="ed-q-prev-col">
            ${renderEditorQuestionPreviewBox('part2', q, idx, startNum + idx)}
          </div>
        </div>
      </div>
    `;
      })
      .join('');
  }

  function renderEditorPart3(list) {
    if (!list.length) {
      return `<div class="card panel-card" style="text-align:center; color:var(--text-muted); padding:32px;">Chưa có câu hỏi nào ở Phần III. Nhấn <strong>"+ Thêm câu hỏi"</strong> ở góc phải.</div>`;
    }
    const startNum = Math.max(1, Math.floor(Number(state.editingExam?.startQuestionNumber) || 1));
    return list
      .map((q, idx) => {
        normalizeQuestionForLatexEditor(q);
        return `
      <div class="card editor-q-card" data-q-idx="${idx}">
        <div class="editor-q-head">
          <span class="badge badge-p3">Phần III • Câu ${startNum + idx}</span>
          ${renderEditorQuestionOrderControls(idx, list.length, startNum, q)}
        </div>
        <div class="ed-q-split ${q._previewCollapsed ? 'is-prev-collapsed' : ''}" data-ed-split="${idx}">
          <div class="ed-q-edit-col">
            <div class="form-group">
              <label>Đề bài</label>
              <textarea class="input-control ed-latex-ta" rows="3" data-field="stemTex">${escapeHtml(q.stemTex)}</textarea>
              ${renderEditorQuestionMediaBar(q, idx)}
            </div>
            <div class="form-group">
              <label>Đáp án chuẩn (tối đa 4 ký tự, VD: -3 hoặc 4,5)</label>
              <input class="input-control" style="max-width:260px;" maxlength="4" data-field="answer" value="${escapeAttr(q.answer)}" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label>Lời giải / Hướng dẫn chấm</label>
              <textarea class="input-control ed-latex-ta" rows="2" data-field="explanationTex">${escapeHtml(q.explanationTex || '')}</textarea>
            </div>
          </div>
          <div class="ed-q-prev-col">
            ${renderEditorQuestionPreviewBox('part3', q, idx, startNum + idx)}
          </div>
        </div>
      </div>
    `;
      })
      .join('');
  }

  function renderEditorPart4(list) {
    if (!list.length) {
      return `<div class="card panel-card" style="text-align:center; color:var(--text-muted); padding:32px;">Chưa có câu hỏi tự luận nào ở Phần IV. Nhấn <strong>"+ Thêm câu hỏi"</strong> ở góc phải.</div>`;
    }
    const startNum = Math.max(1, Math.floor(Number(state.editingExam?.startQuestionNumber) || 1));
    return list
      .map((q, idx) => {
        normalizeQuestionForLatexEditor(q);
        return `
      <div class="card editor-q-card" data-q-idx="${idx}">
        <div class="editor-q-head">
          <span class="badge badge-neutral">Phần IV (Tự luận) • Câu ${startNum + idx}</span>
          ${renderEditorQuestionOrderControls(idx, list.length, startNum, q)}
        </div>
        <div class="ed-q-split ${q._previewCollapsed ? 'is-prev-collapsed' : ''}" data-ed-split="${idx}">
          <div class="ed-q-edit-col">
            <div class="form-group">
              <label>Đề bài</label>
              <textarea class="input-control ed-latex-ta" rows="4" data-field="stemTex">${escapeHtml(q.stemTex)}</textarea>
              ${renderEditorQuestionMediaBar(q, idx)}
            </div>
            <div class="form-row-2" style="display:grid; grid-template-columns:1fr 160px; gap:10px; align-items:end;">
              <div class="form-group">
                <label>Đáp số (hỗ trợ LaTeX, VD: $M(1;2;6)$)</label>
                <input class="input-control ed-latex-inp" data-field="answer" value="${escapeAttr(q.answer || '')}" placeholder="VD: $M(1;2;6)$ hoặc $x = 2$" />
              </div>
              <div class="form-group">
                <label>Điểm tối đa</label>
                <input class="input-control" type="number" step="0.25" min="0.25" max="10" data-field="maxPoints" value="${escapeAttr(q.maxPoints ?? 1)}" />
              </div>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label>Lời giải / Hướng dẫn chấm</label>
              <textarea class="input-control ed-latex-ta" rows="3" data-field="explanationTex">${escapeHtml(q.explanationTex || '')}</textarea>
            </div>
          </div>
          <div class="ed-q-prev-col">
            ${renderEditorQuestionPreviewBox('part4', q, idx, startNum + idx)}
          </div>
        </div>
      </div>
    `;
      })
      .join('');
  }

  function syncEditorMetadataFromDom() {
    const ex = state.editingExam;
    if (!ex) return;
    const titleEl = rootEl.querySelector('#edTitle');
    if (titleEl) ex.title = titleEl.value.trim();
    const codeEl = rootEl.querySelector('#edCode');
    if (codeEl) ex.code = codeEl.value.trim();
    const subEl = rootEl.querySelector('#edSubject');
    if (subEl) ex.subject = subEl.value.trim();
    const durEl = rootEl.querySelector('#edDuration');
    if (durEl) ex.durationMinutes = Math.max(1, Number(durEl.value) || 45);
    const descEl = rootEl.querySelector('#edDesc');
    if (descEl) ex.description = descEl.value.trim();
    const presOnlyEl = rootEl.querySelector('#edPresentationOnly');
    if (presOnlyEl) ex.presentationOnly = Boolean(presOnlyEl.checked);
    const startNumEl = rootEl.querySelector('#edStartNum');
    if (startNumEl) {
      ex.startQuestionNumber = ex.presentationOnly ? Math.max(1, Math.floor(Number(startNumEl.value) || 1)) : 1;
    }
    const sp1 = rootEl.querySelector('#edScoreP1');
    if (sp1) ex.scoring.part1PerQuestion = Number(sp1.value) || 0.25;
    const sp3 = rootEl.querySelector('#edScoreP3');
    if (sp3) ex.scoring.part3PerQuestion = Number(sp3.value) || 0.5;
  }

  function syncCurrentPartQuestionsFromDom() {
    const ex = state.editingExam;
    if (!ex) return;
    const part = state.editorPartTab;
    const list = ex[part];
    rootEl.querySelectorAll('.editor-q-card').forEach((card) => {
      const idx = Number(card.dataset.qIdx);
      const q = list[idx];
      if (!q) return;
      const topicEl = card.querySelector('[data-field="topic"]');
      const stemTexEl = card.querySelector('[data-field="stemTex"]');
      const figTexEl = card.querySelector('[data-field="figureTex"]');
      const expTexEl = card.querySelector('[data-field="explanationTex"]');
      if (topicEl && topicEl.value !== (q.topic ?? '')) q.topic = topicEl.value;
      if (stemTexEl && stemTexEl.value !== (q.stemTex ?? '')) {
        q.stemTex = stemTexEl.value;
        q.stem = stemTexEl.value;
      }
      if (figTexEl && figTexEl.value !== (q.figureTex ?? '')) q.figureTex = figTexEl.value;
      if (expTexEl && expTexEl.value !== (q.explanationTex ?? '')) {
        q.explanationTex = expTexEl.value;
        q.explanation = expTexEl.value;
      }

      if (part === 'part1') {
        card.querySelectorAll('[data-opt-idx]').forEach((inp) => {
          q.options[Number(inp.dataset.optIdx)].text = inp.value;
        });
        const checked = card.querySelector('input[data-field="answer"]:checked');
        if (checked) q.answer = checked.value;
      } else if (part === 'part2') {
        card.querySelectorAll('[data-st-text]').forEach((inp) => {
          q.statements[Number(inp.dataset.stText)].text = inp.value;
        });
        card.querySelectorAll('[data-st-ans]').forEach((sel) => {
          q.statements[Number(sel.dataset.stAns)].answer = sel.value === 'true';
        });
      } else if (part === 'part3' || part === 'part4') {
        const ansEl = card.querySelector('[data-field="answer"]');
        if (ansEl) q.answer = ansEl.value.trim();
        if (part === 'part4') {
          const mpEl = card.querySelector('[data-field="maxPoints"]');
          if (mpEl) {
            const parsedMp = Number(mpEl.value);
            q.maxPoints = Number.isFinite(parsedMp) && parsedMp > 0 ? parsedMp : 1;
          }
        }
      }
    });
  }

  function buildExLatexFromEditorQuestion(partKey, q) {
    return buildExLatexQuestion(partKey, q);
  }

  function getBankCurriculumChapters(gradeStr, customNodes) {
    const g = String(gradeStr || '');
    if (!g) return [];
    const override = customNodes?.treeOverrides?.[g];
    if (Array.isArray(override)) {
      return override.map((ch) => ({
        id: ch.id,
        title: ch.title,
        lessons: Array.isArray(ch.lessons) ? ch.lessons : [],
      }));
    }
    const baseGrade = MATH_CURRICULUM[g] || { chapters: [] };
    const customChs = (customNodes?.chapters || []).filter((c) => String(c.grade) === g);
    const customLs = (customNodes?.lessons || []).filter((l) => String(l.grade) === g);
    const chapters = (baseGrade.chapters || []).map((ch) => ({
      id: ch.id,
      title: ch.title,
      lessons: [
        ...(ch.lessons || []).map((l) => ({ id: l.id, code: l.code, title: l.title })),
        ...customLs.filter((l) => l.chapterId === ch.id).map((l) => ({ id: l.id, code: l.code, title: l.title })),
      ],
    }));
    customChs.forEach((cch) => {
      chapters.push({
        id: cch.id,
        title: cch.title,
        lessons: customLs
          .filter((l) => l.chapterId === cch.id)
          .map((l) => ({ id: l.id, code: l.code, title: l.title })),
      });
    });
    return chapters;
  }

  async function openSaveQuestionToBankModal(partKey, qIdx) {
    const list = state.editingExam?.[partKey];
    const q = Array.isArray(list) ? list[qIdx] : null;
    if (!q) return;

    const qtypeMap = {
      part1: { id: 'mcq', label: '1. Nhiều phương án', badgeCls: 'badge-p1' },
      part2: { id: 'tf', label: '2. Đúng sai', badgeCls: 'badge-p2' },
      part3: { id: 'short', label: '3. Trả lời ngắn', badgeCls: 'badge-p3' },
      part4: { id: 'essay', label: '4. Tự luận', badgeCls: 'badge-neutral' },
    };
    const qt = qtypeMap[partKey] || qtypeMap.part1;
    const exTex = buildExLatexFromEditorQuestion(partKey, q);
    const startNum = Math.max(1, Math.floor(Number(state.editingExam?.startQuestionNumber) || 1));
    const defaultSource = String(state.editingExam?.title || '').trim();

    let customNodes = state._bankCustomNodes || { chapters: [], lessons: [], treeOverrides: {} };
    try {
      const bankRes = await api.getLatexBank();
      if (bankRes?.customNodes) {
        customNodes = bankRes.customNodes;
        state._bankCustomNodes = customNodes;
      }
    } catch {
      // Fall back to default curriculum if network hiccups
    }

    const levelOptions = [
      { id: 'nb', num: '1', short: 'NB', label: 'Nhận biết', cls: 'lv-nb' },
      { id: 'th', num: '2', short: 'TH', label: 'Thông hiểu', cls: 'lv-th' },
      { id: 'vd', num: '3', short: 'VD', label: 'Vận dụng', cls: 'lv-vd' },
      { id: 'vdc', num: '4', short: 'VDC', label: 'Vận dụng cao', cls: 'lv-vdc' },
      { id: 'vdcc', num: '5', short: 'VDCC', label: 'VDC cực khó', cls: 'lv-vdcc' },
    ];

    openModal({
      title: `Lưu Câu ${startNum + qIdx} vào Ngân hàng câu hỏi`,
      bodyHtml: `
        <div class="ed-bank-modal">
          <div class="ed-bank-preview-box">
            <div class="ed-bank-preview-head">
              <span class="badge ${qt.badgeCls}">${qt.label}</span>
              <span class="ed-bank-preview-hint">Xem trước nội dung sẽ lưu</span>
            </div>
            <div class="ed-bank-preview-body" id="edBankPrevBody">
              ${sanitizeMathHtml(q.stem || q.stemTex || '<em style="color:var(--text-muted);">(Trống đề bài)</em>')}
            </div>
          </div>

          <div class="ed-bank-grid-3">
            <div class="form-group">
              <label for="edBankGrade">Khối *</label>
              <select id="edBankGrade" class="input-control">
                <option value="">-- Chọn khối --</option>
                <option value="12">Toán 12</option>
                <option value="11">Toán 11</option>
                <option value="10">Toán 10</option>
              </select>
            </div>
            <div class="form-group">
              <label for="edBankChapter">Chương *</label>
              <select id="edBankChapter" class="input-control" disabled>
                <option value="">-- Chọn chương --</option>
              </select>
            </div>
            <div class="form-group">
              <label for="edBankLesson">Nội dung *</label>
              <select id="edBankLesson" class="input-control" disabled>
                <option value="">-- Chọn nội dung --</option>
              </select>
            </div>
          </div>

          <div class="ed-bank-grid-2">
            <div class="form-group">
              <label>Mức độ *</label>
              <div class="ed-bank-pill-row" id="edBankLevelRow">
                ${levelOptions
                  .map(
                    (lv) => `
                  <button type="button" class="ed-bank-lv-btn ${lv.cls}" data-lv="${lv.id}" title="${lv.label}">
                    <span class="ed-lv-num">${lv.num}</span>
                    <span>${lv.short}</span>
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>
            <div class="form-group">
              <label>Loại câu hỏi</label>
              <div class="ed-bank-pill-row" id="edBankCtxRow">
                <button type="button" class="ed-bank-ctx-btn is-active" data-ctx="pure">Thuần tuý</button>
                <button type="button" class="ed-bank-ctx-btn" data-ctx="real">Thực tế</button>
              </div>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label for="edBankSource">Nguồn đề</label>
            <input id="edBankSource" class="input-control" type="text" value="${escapeAttr(defaultSource)}" placeholder="VD: Đề CK1 Toán 12 — THPT Hai Bà Trưng" maxlength="160" />
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-ghost" id="btnEdBankCancel">Hủy</button>
        <button type="button" class="btn btn-primary" id="btnEdBankSave">Lưu vào Ngân hàng câu hỏi</button>
      `,
      onMount: (m) => {
        const gradeSel = m.querySelector('#edBankGrade');
        const chSel = m.querySelector('#edBankChapter');
        const lsSel = m.querySelector('#edBankLesson');
        const srcInp = m.querySelector('#edBankSource');
        const saveBtn = m.querySelector('#btnEdBankSave');
        let pickedLevel = '';
        let pickedCtx = 'pure';

        // Typeset preview math
        const prevBody = m.querySelector('#edBankPrevBody');
        if (prevBody && window.MathJax?.typesetPromise) {
          window.MathJax.typesetPromise([prevBody]).catch(() => {});
        }

        function refreshChapters() {
          const g = gradeSel.value;
          const chapters = getBankCurriculumChapters(g, customNodes);
          if (!g || !chapters.length) {
            chSel.innerHTML = '<option value="">-- Chọn chương --</option>';
            chSel.disabled = true;
          } else {
            chSel.innerHTML =
              '<option value="">-- Chọn chương --</option>' +
              chapters.map((c) => `<option value="${escapeAttr(c.id)}">${escapeHtml(c.title)}</option>`).join('');
            chSel.disabled = false;
          }
          refreshLessons();
        }

        function refreshLessons() {
          const g = gradeSel.value;
          const chId = chSel.value;
          const chapters = getBankCurriculumChapters(g, customNodes);
          const ch = chapters.find((c) => c.id === chId);
          if (!ch || !ch.lessons.length) {
            lsSel.innerHTML = '<option value="">-- Chọn nội dung --</option>';
            lsSel.disabled = true;
          } else {
            lsSel.innerHTML =
              '<option value="">-- Chọn nội dung --</option>' +
              ch.lessons
                .map((l) => {
                  const lbl = l.code ? `${l.code}. ${l.title}` : l.title;
                  return `<option value="${escapeAttr(l.id)}">${escapeHtml(lbl)}</option>`;
                })
                .join('');
            lsSel.disabled = false;
          }
        }

        gradeSel.addEventListener('change', refreshChapters);
        chSel.addEventListener('change', refreshLessons);

        m.querySelectorAll('#edBankLevelRow [data-lv]').forEach((b) => {
          b.addEventListener('click', () => {
            pickedLevel = b.dataset.lv;
            m.querySelectorAll('#edBankLevelRow [data-lv]').forEach((x) =>
              x.classList.toggle('is-active', x.dataset.lv === pickedLevel)
            );
          });
        });

        m.querySelectorAll('#edBankCtxRow [data-ctx]').forEach((b) => {
          b.addEventListener('click', () => {
            pickedCtx = b.dataset.ctx;
            m.querySelectorAll('#edBankCtxRow [data-ctx]').forEach((x) =>
              x.classList.toggle('is-active', x.dataset.ctx === pickedCtx)
            );
          });
        });

        m.querySelector('#btnEdBankCancel')?.addEventListener('click', closeModal);

        saveBtn?.addEventListener('click', async () => {
          if (!gradeSel.value || !chSel.value || !lsSel.value) {
            showToast('Vui lòng chọn đủ Khối, Chương và Nội dung.', 'error');
            return;
          }
          if (!pickedLevel) {
            showToast('Vui lòng chọn Mức độ cho câu hỏi.', 'error');
            return;
          }

          saveBtn.disabled = true;
          saveBtn.textContent = 'Đang lưu...';
          try {
            // Preserve any existing figure HTML (uploaded image / compiled TikZ PNG)
            const existingFigHtml = extractQuestionImages(q.stem || '')
              .map((img) => img.rawHtml || '')
              .filter(Boolean)
              .join('');

            const payload = {
              grade: gradeSel.value,
              chapterId: chSel.value,
              lessonId: lsSel.value,
              context: pickedCtx,
              level: pickedLevel,
              qtype: qt.id,
              latex: exTex,
              source: srcInp.value.trim(),
            };

            // If question has embedded figures/images, also pass preview so images stay visible
            if (existingFigHtml) {
              const parsedRes = await api.parseLatexBankPreview({ latex: exTex, compileTikz: false });
              if (Array.isArray(parsedRes?.items) && parsedRes.items.length) {
                const p0 = parsedRes.items[0];
                payload.preview = {
                  ...(p0.preview || {}),
                  stem: `${p0.preview?.stem || ''}${existingFigHtml}`,
                };
                payload.answerSummary = p0.answerSummary || '';
                payload.hasSolution = Boolean(p0.hasSolution);
              }
            }

            await api.createLatexBankQuestions({ questions: [payload], skipDuplicates: false });
            showToast('Đã lưu câu hỏi vào Ngân hàng câu hỏi!', 'success');
            closeModal();
          } catch (err) {
            showToast(err.message || 'Không thể lưu vào Ngân hàng câu hỏi.', 'error');
            saveBtn.disabled = false;
            saveBtn.textContent = 'Lưu vào Ngân hàng câu hỏi';
          }
        });
      },
    });
  }

  function bindEditorEvents() {
    rootEl.querySelector('#btnCancelEditor')?.addEventListener('click', () => {
      state.editingExam = null;
      render();
    });

    rootEl.querySelectorAll('[data-ed-part]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncEditorMetadataFromDom();
        syncCurrentPartQuestionsFromDom();
        state.editorPartTab = btn.dataset.edPart;
        renderExamEditor();
      });
    });

    rootEl.querySelector('#btnAddQuestion')?.addEventListener('click', () => {
      syncEditorMetadataFromDom();
      syncCurrentPartQuestionsFromDom();
      const p = state.editorPartTab;
      const uid = `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      if (p === 'part1') {
        state.editingExam.part1.push({
          id: uid,
          topic: '',
          stem: '',
          options: [
            { key: 'A', text: '' },
            { key: 'B', text: '' },
            { key: 'C', text: '' },
            { key: 'D', text: '' },
          ],
          answer: 'A',
          explanation: '',
        });
      } else if (p === 'part2') {
        state.editingExam.part2.push({
          id: uid,
          topic: '',
          stem: '',
          statements: [
            { key: 'a', text: '', answer: true },
            { key: 'b', text: '', answer: false },
            { key: 'c', text: '', answer: true },
            { key: 'd', text: '', answer: false },
          ],
          explanation: '',
        });
      } else if (p === 'part3') {
        state.editingExam.part3.push({
          id: uid,
          topic: '',
          stem: '',
          answer: '0',
          explanation: '',
        });
      } else {
        state.editingExam.part4 = state.editingExam.part4 || [];
        state.editingExam.part4.push({
          id: uid,
          topic: '',
          stem: '',
          answer: '',
          maxPoints: 1,
          explanation: '',
        });
      }
      renderExamEditor();
    });

    rootEl.querySelectorAll('[data-save-q-bank]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncEditorMetadataFromDom();
        syncCurrentPartQuestionsFromDom();
        const idx = Number(btn.dataset.saveQBank);
        openSaveQuestionToBankModal(state.editorPartTab, idx);
      });
    });

    rootEl.querySelectorAll('[data-del-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncEditorMetadataFromDom();
        syncCurrentPartQuestionsFromDom();
        const idx = Number(btn.dataset.delQ);
        state.editingExam[state.editorPartTab].splice(idx, 1);
        renderExamEditor();
      });
    });

    // Reorder questions within the current part (↑ / ↓ / jump to position)
    const moveQuestionInPart = (fromIdx, toIdx) => {
      syncEditorMetadataFromDom();
      syncCurrentPartQuestionsFromDom();
      const list = state.editingExam?.[state.editorPartTab];
      if (!Array.isArray(list)) return;
      if (fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length || fromIdx === toIdx) return;
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      renderExamEditor();
      const targetCard = rootEl.querySelector(`.editor-q-card[data-q-idx="${toIdx}"]`);
      targetCard?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    rootEl.querySelectorAll('[data-move-q-up]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.moveQUp);
        moveQuestionInPart(idx, idx - 1);
      });
    });

    rootEl.querySelectorAll('[data-move-q-down]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.moveQDown);
        moveQuestionInPart(idx, idx + 1);
      });
    });

    rootEl.querySelectorAll('[data-move-q-to]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const fromIdx = Number(sel.dataset.moveQTo);
        const toIdx = Number(sel.value);
        moveQuestionInPart(fromIdx, toIdx);
      });
    });

    // Presentation-only toggle & start question number live sync in Editor
    const edPresChk = rootEl.querySelector('#edPresentationOnly');
    const edStartWrap = rootEl.querySelector('#edStartNumWrap');
    const edStartInp = rootEl.querySelector('#edStartNum');
    if (edPresChk && edStartWrap) {
      edPresChk.addEventListener('change', () => {
        syncEditorMetadataFromDom();
        syncCurrentPartQuestionsFromDom();
        state.editingExam.presentationOnly = edPresChk.checked;
        if (!edPresChk.checked) state.editingExam.startQuestionNumber = 1;
        renderExamEditor();
      });
    }
    if (edStartInp) {
      edStartInp.addEventListener('change', () => {
        syncEditorMetadataFromDom();
        syncCurrentPartQuestionsFromDom();
        renderExamEditor();
      });
    }

    // Helper: pick single/multi images from disk
    const pickImageFiles = ({ multiple = false } = {}) =>
      new Promise((resolve) => {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = 'image/*';
        inp.multiple = multiple;
        inp.onchange = () => resolve(Array.from(inp.files || []));
        inp.click();
      });

    // Insert image into a specific question
    rootEl.querySelectorAll('[data-ed-add-img]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        syncEditorMetadataFromDom();
        syncCurrentPartQuestionsFromDom();
        const idx = Number(btn.dataset.edAddImg);
        const q = state.editingExam?.[state.editorPartTab]?.[idx];
        if (!q) return;
        const files = await pickImageFiles({ multiple: true });
        if (!files.length) return;
        for (const f of files) {
          try {
            const url = await readImageFileAsDataUrl(f);
            appendImageToQuestion(q, url, f.name);
          } catch (err) {
            showToast(err.message || 'Không đọc được tệp ảnh.', 'error');
          }
        }
        renderExamEditor();
        showToast(`Đã chèn ${files.length} ảnh vào câu hỏi!`, 'success');
      });
    });

    // Remove an attached image from a question
    rootEl.querySelectorAll('[data-ed-del-img-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncEditorMetadataFromDom();
        syncCurrentPartQuestionsFromDom();
        const qIdx = Number(btn.dataset.edDelImgQ);
        const field = btn.dataset.edDelImgField;
        const localIdx = Number(btn.dataset.edDelImgIdx);
        const q = state.editingExam?.[state.editorPartTab]?.[qIdx];
        if (!q) return;
        if (removeImageFromQuestion(q, field, localIdx)) {
          renderExamEditor();
          showToast('Đã xóa ảnh khỏi câu hỏi.', 'info');
        }
      });
    });

    // Fill a specific missing \includegraphics{name} placeholder
    rootEl.querySelectorAll('[data-ed-fill-missing]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        syncEditorMetadataFromDom();
        syncCurrentPartQuestionsFromDom();
        const targetName = btn.dataset.edFillMissing;
        const files = await pickImageFiles({ multiple: false });
        if (!files.length) return;
        try {
          const url = await readImageFileAsDataUrl(files[0]);
          const count = replaceMissingImageInExam(state.editingExam, targetName, url);
          renderExamEditor();
          showToast(`Đã thay thế ảnh "${targetName}" (${count} vị trí)!`, 'success');
        } catch (err) {
          showToast(err.message || 'Không đọc được tệp ảnh.', 'error');
        }
      });
    });

    // Bulk upload images & auto-match by filename (e.g. im29.png -> im29)
    rootEl.querySelector('#btnEdBulkUploadImgs')?.addEventListener('click', async () => {
      syncEditorMetadataFromDom();
      syncCurrentPartQuestionsFromDom();
      const files = await pickImageFiles({ multiple: true });
      if (!files.length) return;
      const missingInfo = scanMissingImages(state.editingExam);
      const missingByKey = new Map(missingInfo.uniqueNames.map((n) => [normalizeImgKey(n), n]));
      let matchedFiles = 0;
      let totalReplaced = 0;
      for (const f of files) {
        const key = normalizeImgKey(f.name);
        const targetName = missingByKey.get(key);
        if (!targetName) continue;
        try {
          const url = await readImageFileAsDataUrl(f);
          const n = replaceMissingImageInExam(state.editingExam, targetName, url);
          if (n > 0) {
            matchedFiles++;
            totalReplaced += n;
          }
        } catch {
          // skip unreadable file
        }
      }
      renderExamEditor();
      if (matchedFiles > 0) {
        showToast(`Đã tự động khớp và chèn ${matchedFiles} ảnh (${totalReplaced} vị trí)!`, 'success');
      } else {
        showToast('Không có tệp nào trùng tên với ảnh đang thiếu. Hãy đặt tên file khớp (VD: im29.png) hoặc bấm trực tiếp từng tên ảnh.', 'warning');
      }
    });

    // Toggle Mã ảnh LaTeX (TikZ) textarea
    rootEl.querySelectorAll('[data-ed-toggle-figtex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncEditorMetadataFromDom();
        syncCurrentPartQuestionsFromDom();
        const idx = Number(btn.dataset.edToggleFigtex);
        const q = state.editingExam?.[state.editorPartTab]?.[idx];
        if (!q) return;
        q._showFigTex = !q._showFigTex;
        renderExamEditor();
      });
    });

    // Support Ctrl+V image paste directly into question stem textareas
    rootEl.querySelectorAll('.editor-q-card textarea[data-field="stemTex"]').forEach((ta) => {
      ta.addEventListener('paste', async (e) => {
        const items = Array.from(e.clipboardData?.items || []);
        const imgItem = items.find((it) => it.type && it.type.startsWith('image/'));
        if (!imgItem) return;
        e.preventDefault();
        const file = imgItem.getAsFile();
        if (!file) return;
        syncEditorMetadataFromDom();
        syncCurrentPartQuestionsFromDom();
        const card = ta.closest('.editor-q-card');
        const qIdx = Number(card?.dataset.qIdx);
        const q = state.editingExam?.[state.editorPartTab]?.[qIdx];
        if (!q) return;
        try {
          const url = await readImageFileAsDataUrl(file);
          appendImageToQuestion(q, url, 'Ảnh dán từ clipboard');
          renderExamEditor();
          showToast('Đã dán ảnh vào câu hỏi!', 'success');
        } catch (err) {
          showToast(err.message || 'Không thể dán ảnh.', 'error');
        }
      });
    });

    // Live per-question preview on typing/changing + Instant Update button per question
    const previewTimers = new Map();
    const syncSingleQuestionFromCard = (card, q, part) => {
      const stemTexEl = card.querySelector('[data-field="stemTex"]');
      const figTexEl = card.querySelector('[data-field="figureTex"]');
      const expTexEl = card.querySelector('[data-field="explanationTex"]');
      if (stemTexEl && stemTexEl.value !== (q.stemTex ?? '')) {
        q.stemTex = stemTexEl.value;
        q.stem = stemTexEl.value;
      }
      if (figTexEl && figTexEl.value !== (q.figureTex ?? '')) q.figureTex = figTexEl.value;
      if (expTexEl && expTexEl.value !== (q.explanationTex ?? '')) {
        q.explanationTex = expTexEl.value;
        q.explanation = expTexEl.value;
      }
      if (part === 'part1') {
        card.querySelectorAll('[data-opt-idx]').forEach((inp) => {
          q.options[Number(inp.dataset.optIdx)].text = inp.value;
        });
        const checked = card.querySelector('input[data-field="answer"]:checked');
        if (checked) q.answer = checked.value;
      } else if (part === 'part2') {
        card.querySelectorAll('[data-st-text]').forEach((inp) => {
          q.statements[Number(inp.dataset.stText)].text = inp.value;
        });
        card.querySelectorAll('[data-st-ans]').forEach((sel) => {
          q.statements[Number(sel.dataset.stAns)].answer = sel.value === 'true';
        });
      } else if (part === 'part3' || part === 'part4') {
        const ansEl = card.querySelector('[data-field="answer"]');
        if (ansEl) q.answer = ansEl.value.trim();
        if (part === 'part4') {
          const mpEl = card.querySelector('[data-field="maxPoints"]');
          if (mpEl) {
            const parsedMp = Number(mpEl.value);
            q.maxPoints = Number.isFinite(parsedMp) && parsedMp > 0 ? parsedMp : 1;
          }
        }
      }
    };

    const repaintCardPreview = (card, idx, statusTxt = '') => {
      const part = state.editorPartTab;
      const q = state.editingExam?.[part]?.[idx];
      if (!q) return;
      syncSingleQuestionFromCard(card, q, part);
      const bodyEl = card.querySelector(`[data-ed-preview-body="${idx}"]`);
      if (bodyEl && !bodyEl.classList.contains('hidden')) {
        bodyEl.innerHTML = renderEditorQuestionPreviewBodyContent(part, q);
        if (!q._showLatex) renderMath?.(bodyEl);
      }
      const stEl = card.querySelector(`[data-ed-preview-status="${idx}"]`);
      if (stEl && statusTxt) {
        stEl.textContent = statusTxt;
        stEl.classList.toggle('is-dirty', statusTxt.includes('Chưa lưu'));
        stEl.classList.toggle('is-saved', statusTxt.includes('✓'));
      }
    };

    rootEl.querySelectorAll('.editor-q-card').forEach((card) => {
      const idx = Number(card.dataset.qIdx);
      const onFieldMutate = () => {
        const prev = previewTimers.get(idx);
        if (prev) clearTimeout(prev);
        previewTimers.set(
          idx,
          setTimeout(() => {
            previewTimers.delete(idx);
            repaintCardPreview(card, idx, state.editingExam?.id ? 'Chưa lưu lên đề' : 'Đã cập nhật nhanh');
          }, 180)
        );
      };
      card.querySelectorAll('textarea, input[type="text"], input[type="number"], input:not([type])').forEach((el) => {
        el.addEventListener('input', onFieldMutate);
      });
      card.querySelectorAll('input[type="radio"], select[data-st-ans]').forEach((el) => {
        el.addEventListener('change', () => {
          if (el.type === 'radio') {
            card.querySelectorAll('input[data-field="answer"]').forEach((r) => {
              const lbl = r.closest('label');
              if (lbl) lbl.style.color = r.checked ? 'var(--success)' : 'var(--text-muted)';
            });
          }
          repaintCardPreview(card, idx, state.editingExam?.id ? 'Chưa lưu lên đề' : 'Đã cập nhật nhanh');
        });
      });
    });

    rootEl.querySelector('#btnExportEditingExamTex')?.addEventListener('click', () => {
      syncEditorMetadataFromDom();
      syncCurrentPartQuestionsFromDom();
      openExportExamTexModal({ exam: state.editingExam, uiHelpers });
    });

    // Per-question LaTeX view toggle (`</>`) & Copy button (same UX as Question Bank)
    rootEl.querySelectorAll('[data-ed-toggle-tex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.edToggleTex);
        const card = btn.closest('.editor-q-card');
        const part = state.editorPartTab;
        const q = state.editingExam?.[part]?.[idx];
        if (!q || !card) return;
        syncSingleQuestionFromCard(card, q, part);
        q._showLatex = !q._showLatex;
        btn.classList.toggle('is-active', q._showLatex);
        const splitEl = card.querySelector(`[data-ed-split="${idx}"]`);
        const box = card.querySelector(`[data-ed-preview-box="${idx}"]`);
        const bodyEl = card.querySelector(`[data-ed-preview-body="${idx}"]`);
        const togBtn = card.querySelector(`[data-ed-toggle-preview="${idx}"]`);
        const titleEl = card.querySelector(`[data-ed-preview-title="${idx}"]`);
        const startNum = Math.max(1, Math.floor(Number(state.editingExam?.startQuestionNumber) || 1));
        if (q._showLatex && q._previewCollapsed) {
          q._previewCollapsed = false;
          splitEl?.classList.remove('is-prev-collapsed');
          box?.classList.remove('is-collapsed');
          bodyEl?.classList.remove('hidden');
          if (togBtn) togBtn.textContent = 'Thu gọn';
        }
        if (titleEl) {
          titleEl.textContent = q._showLatex
            ? `Mã LaTeX · Câu ${startNum + idx}`
            : `Xem trước · Câu ${startNum + idx}`;
        }
        if (bodyEl && !bodyEl.classList.contains('hidden')) {
          bodyEl.innerHTML = renderEditorQuestionPreviewBodyContent(part, q);
          if (!q._showLatex) renderMath?.(bodyEl);
        }
      });
    });

    rootEl.querySelectorAll('[data-ed-copy-tex]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.edCopyTex);
        const card = btn.closest('.editor-q-card');
        const part = state.editorPartTab;
        const q = state.editingExam?.[part]?.[idx];
        if (!q || !card) return;
        syncSingleQuestionFromCard(card, q, part);
        const tex = buildExLatexQuestion(part, q);
        try {
          await navigator.clipboard.writeText(tex);
          showToast('Đã copy mã LaTeX câu hỏi!', 'success');
        } catch {
          showToast('Không thể copy tự động.', 'error');
        }
      });
    });

    rootEl.querySelectorAll('[data-ed-toggle-preview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.edTogglePreview);
        const card = btn.closest('.editor-q-card');
        const q = state.editingExam?.[state.editorPartTab]?.[idx];
        if (!q || !card) return;
        q._previewCollapsed = !q._previewCollapsed;
        const splitEl = card.querySelector(`[data-ed-split="${idx}"]`);
        const box = card.querySelector(`[data-ed-preview-box="${idx}"]`);
        const bodyEl = card.querySelector(`[data-ed-preview-body="${idx}"]`);
        splitEl?.classList.toggle('is-prev-collapsed', q._previewCollapsed);
        box?.classList.toggle('is-collapsed', q._previewCollapsed);
        bodyEl?.classList.toggle('hidden', q._previewCollapsed);
        btn.textContent = q._previewCollapsed ? 'Hiện' : 'Thu gọn';
        if (!q._previewCollapsed && bodyEl) {
          repaintCardPreview(card, idx);
        }
      });
    });

    rootEl.querySelectorAll('[data-ed-instant-update]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.edInstantUpdate);
        const card = btn.closest('.editor-q-card');
        const part = state.editorPartTab;
        const ex = state.editingExam;
        const q = ex?.[part]?.[idx];
        if (!q || !card) return;

        syncEditorMetadataFromDom();
        syncSingleQuestionFromCard(card, q, part);

        const prevHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<span>Đang cập nhật...</span>';
        const stEl = card.querySelector(`[data-ed-preview-status="${idx}"]`);
        if (stEl) {
          stEl.textContent = 'Đang biên dịch & lưu...';
          stEl.classList.remove('is-saved', 'is-dirty');
        }

        try {
          if (ex.id) {
            // Surgical single-question patch: sends & compiles ONLY this 1 question!
            const patchRes = await api.patchExam(ex.id, {
              singleQuestion: {
                part,
                index: idx,
                question: stripTransientQuestionKeys(q),
              },
            });
            let freshQ = patchRes?.question || null;
            if (freshQ && (patchRes?.pendingTikzBatchPdf || patchRes?.pendingTikzPdfs)) {
              const tmpWrap = { part1: [], part2: [], part3: [], part4: [] };
              tmpWrap[part] = [freshQ];
              const resolved = await resolveExamPendingTikzPdfs(
                tmpWrap,
                patchRes.pendingTikzBatchPdf,
                patchRes.pendingTikzPdfs
              );
              if (resolved) {
                freshQ = tmpWrap[part][0];
                await api.patchExam(ex.id, {
                  singleQuestion: { part, index: idx, question: stripTransientQuestionKeys(freshQ) },
                  _skipLatexCompile: true,
                });
              }
            }
            if (freshQ) {
              Object.assign(q, freshQ);
              normalizeQuestionForLatexEditor(q);
              if (state.editingBaseline?.parts?.[part]) {
                state.editingBaseline.parts[part].hashes.set(q.id, canonicalQuestionJson(q));
              }
            }
            if (patchRes?.summary) {
              const listIdx = state.data.exams.findIndex((e) => e.id === ex.id);
              if (listIdx >= 0) state.data.exams[listIdx] = patchRes.summary;
              fullExamCache.set(ex.id, structuredClone(ex));
              onExamsLoaded?.(state.data.exams);
            }
          } else {
            const prevRes = await api.previewExamQuestion({ part, question: q });
            if (prevRes?.question) {
              const tmpWrap = { part1: [], part2: [], part3: [], part4: [] };
              tmpWrap[part] = [prevRes.question];
              if (prevRes.pendingTikzBatchPdf || prevRes.pendingTikzPdfs) {
                await resolveExamPendingTikzPdfs(tmpWrap, prevRes.pendingTikzBatchPdf, prevRes.pendingTikzPdfs);
              }
              Object.assign(q, tmpWrap[part][0]);
              normalizeQuestionForLatexEditor(q);
            }
          }

          q._previewCollapsed = false;
          const splitEl = card.querySelector(`[data-ed-split="${idx}"]`);
          const box = card.querySelector(`[data-ed-preview-box="${idx}"]`);
          const bodyEl = card.querySelector(`[data-ed-preview-body="${idx}"]`);
          const togBtn = card.querySelector(`[data-ed-toggle-preview="${idx}"]`);
          splitEl?.classList.remove('is-prev-collapsed');
          box?.classList.remove('is-collapsed');
          bodyEl?.classList.remove('hidden');
          if (togBtn) togBtn.textContent = 'Thu gọn';
          if (bodyEl) {
            bodyEl.innerHTML = renderEditorQuestionPreviewBodyContent(part, q);
            if (!q._showLatex) renderMath?.(bodyEl);
          }
          if (stEl) {
            stEl.textContent = ex.id ? '✓ Đã cập nhật & lưu tức thì' : '✓ Đã cập nhật xem trước';
            stEl.classList.remove('is-dirty');
            stEl.classList.add('is-saved');
          }
          const startNum = Math.max(1, Math.floor(Number(ex?.startQuestionNumber) || 1));
          showToast(
            ex.id ? `Đã cập nhật và lưu tức thì Câu ${startNum + idx}!` : `Đã cập nhật xem trước Câu ${startNum + idx}!`,
            'success'
          );
        } catch (err) {
          if (stEl) {
            stEl.textContent = 'Lỗi cập nhật';
            stEl.classList.add('is-dirty');
          }
          showToast(err?.message || 'Không thể cập nhật câu hỏi.', 'error');
        } finally {
          btn.disabled = false;
          btn.innerHTML = prevHtml;
        }
      });
    });

    rootEl.querySelector('#btnSaveExamEditor')?.addEventListener('click', async () => {
      syncEditorMetadataFromDom();
      syncCurrentPartQuestionsFromDom();
      const ex = state.editingExam;
      if (!ex.title) {
        showToast('Vui lòng nhập tên đề thi.', 'error');
        rootEl.querySelector('#edTitle')?.focus();
        return;
      }
      const totalQ = ex.part1.length + ex.part2.length + ex.part3.length + (ex.part4?.length || 0);
      if (totalQ === 0) {
        showToast('Đề thi cần có ít nhất 1 câu hỏi.', 'error');
        return;
      }
      const saveBtn = rootEl.querySelector('#btnSaveExamEditor');
      const cancelBtn = rootEl.querySelector('#btnCancelEditor');
      const progWrap = rootEl.querySelector('#edSaveProgressWrap');
      // Fast Surgical Delta Save for existing exams (renaming or editing 1-2 questions completes in ~100ms!)
      if (ex.id && state.editingBaseline) {
        const delta = computeEditorExamDelta(ex, state.editingBaseline);
        if (delta && !delta.hasChanges) {
          state.editingExam = null;
          state.editingBaseline = null;
          showToast('Không có thay đổi mới cần lưu.', 'info');
          render();
          return;
        }
        if (delta) {
          const isQuickMetaOnly = delta.metaChanged && !delta.partsChanged;
          if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.textContent = 'Đang lưu...';
          }
          if (cancelBtn) cancelBtn.disabled = true;
          const prog = !isQuickMetaOnly ? createSaveProgressBar(progWrap) : null;
          if (prog) {
            prog.start([
              { at: 0, text: `Đang cập nhật ${delta.changedQuestionsCount || 1} mục thay đổi...` },
              { at: 50, text: 'Đang đồng bộ nhanh lên ngân hàng đề...' },
            ]);
          }
          try {
            const patchRes = await api.patchExam(ex.id, delta.payload);
            const updMap = patchRes?.updatedQuestions || {};
            for (const [pk, byId] of Object.entries(updMap)) {
              if (!Array.isArray(ex[pk]) || !byId) continue;
              ex[pk].forEach((qItem) => {
                if (qItem?.id && byId[qItem.id]) Object.assign(qItem, byId[qItem.id]);
              });
            }
            if (patchRes?.pendingTikzBatchPdf || patchRes?.pendingTikzPdfs) {
              prog?.setStage(80, 'Đang dựng ảnh độ nét cao cho hình vẽ TikZ mới...');
              const resolved = await resolveExamPendingTikzPdfs(
                ex,
                patchRes.pendingTikzBatchPdf,
                patchRes.pendingTikzPdfs
              );
              if (resolved) {
                const tikzFollowUp = {};
                for (const [pk, byId] of Object.entries(updMap)) {
                  const ids = Object.keys(byId || {});
                  if (!ids.length) continue;
                  const changedObj = {};
                  (ex[pk] || []).forEach((qItem) => {
                    if (ids.includes(qItem?.id)) changedObj[qItem.id] = stripTransientQuestionKeys(qItem);
                  });
                  tikzFollowUp[pk] = { order: (ex[pk] || []).map((x) => x.id), changed: changedObj };
                }
                if (Object.keys(tikzFollowUp).length) {
                  await api.patchExam(ex.id, { partPatches: tikzFollowUp, _skipLatexCompile: true });
                }
              }
            }
            if (patchRes?.summary) {
              const listIdx = state.data.exams.findIndex((e) => e.id === ex.id);
              if (listIdx >= 0) state.data.exams[listIdx] = patchRes.summary;
            }
            fullExamCache.set(ex.id, structuredClone(ex));
            onExamsLoaded?.(state.data.exams);
            if (prog) await prog.finish('✓ Đã lưu chỉnh sửa nhanh!');
            if (Array.isArray(patchRes?.warnings) && patchRes.warnings.length > 0) {
              showToast(`Đã lưu đề, nhưng có cảnh báo: ${patchRes.warnings[0]}`, 'error');
            } else {
              showToast(
                isQuickMetaOnly
                  ? 'Đã cập nhật thông tin đề thi tức thì!'
                  : `Đã lưu nhanh ${delta.changedQuestionsCount > 0 ? `${delta.changedQuestionsCount} câu thay đổi` : 'chỉnh sửa đề thi'}!`,
                'success'
              );
            }
            state.editingExam = null;
            state.editingBaseline = null;
            render();
            if (patchRes?.syncedSubmissions > 0) {
              refresh();
            }
            return;
          } catch (err) {
            prog?.fail(err?.message || 'Không thể lưu đề thi.');
            showToast(err.message, 'error');
            if (saveBtn) {
              saveBtn.disabled = false;
              saveBtn.textContent = 'Lưu đề thi';
            }
            if (cancelBtn) cancelBtn.disabled = false;
            return;
          }
        }
      }

      const prog = createSaveProgressBar(progWrap);
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Đang lưu...';
      }
      if (cancelBtn) cancelBtn.disabled = true;
      prog.start([
        { at: 0, text: `Đang kiểm tra & đóng gói đề thi (${totalQ} câu)...` },
        { at: 26, text: 'Đang biên dịch mã LaTeX / hình vẽ & đồng bộ máy chủ...' },
        { at: 64, text: 'Đang cập nhật ngân hàng đề thi...' },
      ]);
      try {
        let saveRes;
        let savedExam = null;
        if (ex.id) {
          saveRes = await api.updateExam(ex.id, ex);
          savedExam = saveRes?.exam || null;
        } else {
          saveRes = await api.createExams(ex);
          savedExam = saveRes?.exams?.[0] || null;
        }
        if (savedExam && (saveRes?.pendingTikzBatchPdf || saveRes?.pendingTikzPdfs)) {
          prog.setStage(80, 'Đang dựng ảnh độ nét cao cho hình vẽ TikZ...');
          const resolved = await resolveExamPendingTikzPdfs(
            savedExam,
            saveRes.pendingTikzBatchPdf,
            saveRes.pendingTikzPdfs
          );
          if (resolved) {
            prog.setStage(88, 'Đang lưu ảnh hình vẽ TikZ vào ngân hàng đề...');
            await api.updateExam(savedExam.id, { ...savedExam, _skipLatexCompile: true });
          }
        }
        prog.setStage(94, 'Đang tải lại danh sách ngân hàng đề...');
        await prog.finish(ex.id ? '✓ Đã lưu chỉnh sửa đề thi!' : '✓ Đã tạo đề thi mới thành công!');
        if (Array.isArray(saveRes?.warnings) && saveRes.warnings.length > 0) {
          showToast(`Đã lưu đề, nhưng có cảnh báo: ${saveRes.warnings[0]}`, 'error');
        } else {
          showToast(ex.id ? 'Đã lưu chỉnh sửa đề thi!' : 'Đã tạo đề thi mới thành công!', 'success');
        }
        state.editingExam = null;
        await refresh();
      } catch (err) {
        prog.fail(err?.message || 'Không thể lưu đề thi.');
        showToast(err.message, 'error');
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Lưu đề thi';
        }
        if (cancelBtn) cancelBtn.disabled = false;
      }
    });
  }

  // =========================================================
  // SUB-TAB 2: ASSIGNMENTS & DEADLINES
  // =========================================================
  function renderAssignmentsSection() {
    const { assignments, exams, students, submissions } = state.data;
    const examsById = new Map(exams.map((e) => [e.id, e]));

    const formatTargetLabel = (a, list) => {
      if (a.assignAll) return 'Tất cả các lớp';
      const clsSet = new Set();
      (a.targetClasses || []).forEach((c) => {
        const v = String(c || '').trim();
        if (v) clsSet.add(v);
      });
      (list || []).forEach((s) => {
        const v = String(s?.className || '').trim();
        if (v) clsSet.add(v);
      });
      const classes = Array.from(clsSet).sort((x, y) => x.localeCompare(y, 'vi'));
      if (classes.length > 0) return `Lớp ${classes.join(', ')}`;
      return list.length > 0 ? `${list.length} HS` : 'Chưa chọn';
    };

    return `
      <div class="asg-clean-toolbar">
        <div class="asg-clean-toolbar-left">
          <h3 style="margin:0;">Đợt giao bài &amp; Hạn nộp</h3>
          <span class="badge badge-p1">${assignments.length} đợt giao</span>
        </div>
        <button class="btn btn-primary btn-sm" id="btnNewAssignment">+ Giao bài tập mới</button>
      </div>

      <div class="asg-clean-list">
        ${
          assignments.length === 0
            ? `<div class="card panel-card" style="text-align:center; padding:40px; color:var(--text-muted);">
                Chưa có đợt giao bài nào. Nhấn <strong>"+ Giao bài tập mới"</strong> hoặc tích chọn bài tập khi đăng bài ở Bảng tin.
              </div>`
            : assignments
                .slice(0, state.asgLimit)
                .map((asg) => {
                  const isExternal = asg.submissionMode === 'external_link';
                  const exam = !isExternal ? examsById.get(asg.examId) : null;
                  const asgType = asg.assignmentType === 'test' ? 'test' : 'homework';
                  const dl = getDeadlineStatus(asg.dueAt, asg.openAt);
                  const targetStudents = getTargetStudentsForAssignment(asg, students);
                  const targetSummary = formatTargetLabel(asg, targetStudents);
                  const statusBadgeCls = !asg.dueAt && !dl.notOpen
                    ? 'badge-success'
                    : dl.expired
                      ? 'badge-danger'
                      : dl.notOpen
                        ? 'badge-neutral'
                        : dl.urgent
                          ? 'badge-warning'
                          : 'badge-success';
                  const statusLabel = !asg.dueAt && !dl.notOpen ? 'Không hạn nộp' : dl.label;
                  const pdfLinkHtml = asg.pdfAttachment?.url
                    ? `<a href="${escapeAttr(asg.pdfAttachment.url)}" target="_blank" rel="noopener noreferrer" class="asg-pdf-chip" title="${escapeAttr(asg.pdfAttachment.name || 'Tải file PDF')}">PDF</a>`
                    : '';

                  if (isExternal) {
                    const checks = asg.manualChecks && typeof asg.manualChecks === 'object' ? asg.manualChecks : {};
                    const checkedCount = targetStudents.filter((s) => Boolean(checks[s.id]?.checked)).length;
                    const metaBits = [
                      'Nộp qua Link',
                      asg.dueAt ? `Hạn: ${formatDateTimeVN(asg.dueAt)}` : 'Không hạn nộp',
                      `Đã tick: ${checkedCount}/${targetStudents.length} HS`,
                      targetSummary,
                    ];

                    return `
                      <article class="card asg-clean-card is-external-asg" data-asg-card="${escapeAttr(asg.id)}">
                        <div class="asg-clean-top">
                          <div class="asg-clean-title-row">
                            <span class="badge ${asgType === 'test' ? 'badge-danger' : 'badge-p1'}">
                              ${asgType === 'test' ? 'Bài kiểm tra' : 'Bài tập'}
                            </span>
                            <h3 class="asg-clean-title">${escapeHtml(asg.title)}</h3>
                            ${pdfLinkHtml}
                          </div>
                          <span class="badge ${statusBadgeCls}">${escapeHtml(statusLabel)}</span>
                        </div>
                        <div class="asg-clean-bottom">
                          <div class="asg-clean-meta">${metaBits.map((b) => `<span>${escapeHtml(b)}</span>`).join('<i class="asg-dot">·</i>')}</div>
                          <div class="asg-clean-actions">
                            <button class="btn btn-primary btn-sm" data-manual-check-asg="${escapeAttr(asg.id)}">
                              Tick nộp (${checkedCount}/${targetStudents.length})
                            </button>
                            <a class="feed-ico-btn is-edit" href="${escapeAttr(asg.externalUrl)}" target="_blank" rel="noopener noreferrer" title="Mở link" aria-label="Mở link">
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                                <polyline points="15 3 21 3 21 9"/>
                                <line x1="10" y1="14" x2="21" y2="3"/>
                              </svg>
                            </a>
                            <button type="button" class="feed-ico-btn is-edit" data-edit-asg="${escapeAttr(asg.id)}" title="Sửa bài tập" aria-label="Sửa bài tập">
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M12 20h9"/>
                                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>
                              </svg>
                            </button>
                            <button type="button" class="feed-ico-btn is-del" data-del-asg="${escapeAttr(asg.id)}" title="Xóa bài tập" aria-label="Xóa bài tập">
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M3 6h18"/>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
                                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                                <line x1="10" y1="11" x2="10" y2="17"/>
                                <line x1="14" y1="11" x2="14" y2="17"/>
                              </svg>
                            </button>
                          </div>
                        </div>
                      </article>
                    `;
                  }

                  const submittedStudentIds = new Set(
                    submissions.filter((s) => s.assignmentId === asg.id).map((s) => s.studentId)
                  );
                  const metaBits = [
                    asg.dueAt ? `Hạn: ${formatDateTimeVN(asg.dueAt)}` : 'Không hạn nộp',
                    `Đã nộp: ${submittedStudentIds.size}/${targetStudents.length} HS`,
                    asg.timedMode ? `${asg.durationMinutes || exam?.durationMinutes || 45} phút` : 'Tự lưu tiến độ',
                    targetSummary,
                  ];
                  return `
                    <article class="card asg-clean-card" data-asg-card="${escapeAttr(asg.id)}">
                      <div class="asg-clean-top">
                        <div class="asg-clean-title-row">
                          <span class="badge ${asgType === 'test' ? 'badge-danger' : 'badge-p1'}">
                            ${asgType === 'test' ? 'Bài kiểm tra' : 'Bài tập'}
                          </span>
                          <h3 class="asg-clean-title">${escapeHtml(asg.title)}</h3>
                          ${pdfLinkHtml}
                        </div>
                        <span class="badge ${statusBadgeCls}">${escapeHtml(statusLabel)}</span>
                      </div>
                      <div class="asg-clean-bottom">
                        <div class="asg-clean-meta">${metaBits.map((b) => `<span>${escapeHtml(b)}</span>`).join('<i class="asg-dot">·</i>')}</div>
                        <div class="asg-clean-actions">
                          <button class="btn btn-primary btn-sm" data-view-asg-subs="${escapeAttr(asg.id)}">
                            Xem bài nộp (${submittedStudentIds.size}/${targetStudents.length})
                          </button>
                          <button type="button" class="feed-ico-btn is-edit" data-edit-asg="${escapeAttr(asg.id)}" title="Sửa bài tập" aria-label="Sửa bài tập">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                              <path d="M12 20h9"/>
                              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>
                            </svg>
                          </button>
                          <button type="button" class="feed-ico-btn is-del" data-del-asg="${escapeAttr(asg.id)}" title="Xóa bài tập" aria-label="Xóa bài tập">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                              <path d="M3 6h18"/>
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
                              <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                              <line x1="10" y1="11" x2="10" y2="17"/>
                              <line x1="14" y1="11" x2="14" y2="17"/>
                            </svg>
                          </button>
                        </div>
                      </div>
                    </article>
                  `;
                })
                .join('')
        }
      </div>
      ${
        assignments.length > state.asgLimit
          ? `
            <div class="list-load-more-wrap">
              <button type="button" class="btn btn-secondary list-load-more-btn" id="btnLoadMoreAsgs">
                Xem thêm đợt giao bài (còn ${assignments.length - state.asgLimit} đợt)
              </button>
            </div>
          `
          : ''
      }
    `;
  }

  function openAssignmentSubmissionsModal(asgId) {
    const asg = state.data.assignments.find((a) => a.id === asgId);
    if (!asg) return;
    const students = state.data.students || [];
    const targetStudents = getTargetStudentsForAssignment(asg, students);
    const asgSubs = (state.data.submissions || [])
      .filter((s) => s.assignmentId === asg.id)
      .sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')));
    const submittedIds = new Set(asgSubs.map((s) => s.studentId));
    const unsubmitted = targetStudents.filter((s) => !submittedIds.has(s.id));

    const scores = asgSubs.map((s) => Number(s.result?.totalScore ?? 0));
    const avgScore = scores.length ? scores.reduce((acc, v) => acc + v, 0) / scores.length : 0;
    const maxScoreVal = scores.length ? Math.max(...scores) : 0;

    let tabFilter = 'submitted';
    let query = '';

    const summarizeSubParts = (sub) => {
      const r = sub.result || {};
      const segs = [];
      let wrongCount = 0;
      if (r.part1 && r.part1.total > 0) {
        segs.push(`P.I: ${r.part1.correct}/${r.part1.total}`);
        wrongCount += Math.max(0, r.part1.total - r.part1.correct);
      }
      if (r.part2 && r.part2.totalStatements > 0) {
        segs.push(`P.II: ${r.part2.totalStatementsRight}/${r.part2.totalStatements} ý`);
        wrongCount += Math.max(0, r.part2.totalStatements - r.part2.totalStatementsRight);
      }
      if (r.part3 && r.part3.total > 0) {
        segs.push(`P.III: ${r.part3.correct}/${r.part3.total}`);
        wrongCount += Math.max(0, r.part3.total - r.part3.correct);
      }
      if (r.part4 && (r.part4.total > 0 || Number(r.part4.max) > 0)) {
        segs.push(`P.IV: ${formatScoreVN(r.part4.score || 0)}/${formatScoreVN(r.part4.max || 0)}đ`);
      }
      return { text: segs.join(' · '), wrongCount };
    };

    openModal({
      title: `Bài nộp — ${asg.title}`,
      wide: true,
      bodyHtml: `
        <div class="subm-pop-stats">
          <div class="subm-pop-stat">
            <span>Đã nộp</span>
            <strong>${asgSubs.length}/${targetStudents.length} HS</strong>
          </div>
          <div class="subm-pop-stat">
            <span>Điểm trung bình</span>
            <strong>${asgSubs.length ? `${formatScoreVN(avgScore)} đ` : '—'}</strong>
          </div>
          <div class="subm-pop-stat">
            <span>Cao nhất</span>
            <strong>${asgSubs.length ? `${formatScoreVN(maxScoreVal)} đ` : '—'}</strong>
          </div>
        </div>

        <div class="mc-filter-bar" style="margin-top:12px;">
          <input id="submPopSearch" type="search" class="input-control input-compact" placeholder="Tìm tên hoặc lớp học sinh..." style="flex:1; min-width:180px;" />
          <div class="mc-pills">
            <button type="button" class="btn btn-sm btn-primary" data-subm-tab="submitted">Đã nộp (${asgSubs.length})</button>
            <button type="button" class="btn btn-sm btn-secondary" data-subm-tab="unsubmitted">Chưa nộp (${unsubmitted.length})</button>
          </div>
        </div>

        <div class="subm-pop-list" id="submPopList"></div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" id="submPopClose">Đóng</button>`,
      onMount: (m) => {
        const listEl = m.querySelector('#submPopList');

        const paintList = () => {
          if (tabFilter === 'unsubmitted') {
            const rows = unsubmitted.filter((s) => {
              if (!query) return true;
              return `${s.fullName} ${s.className || ''} ${s.username || ''}`.toLowerCase().includes(query);
            });
            if (!rows.length) {
              listEl.innerHTML = `<div class="mc-empty">${unsubmitted.length === 0 ? 'Tất cả học sinh được giao đều đã nộp bài!' : 'Không tìm thấy học sinh phù hợp.'}</div>`;
              return;
            }
            listEl.innerHTML = rows
              .map(
                (s) => `
                  <div class="subm-pop-row is-unsub">
                    <div class="subm-pop-row-main">
                      <strong>${escapeHtml(s.fullName)}</strong>
                      ${s.className ? `<span class="badge badge-neutral">Lớp ${escapeHtml(s.className)}</span>` : ''}
                      <span class="subm-pop-sub">@${escapeHtml(s.username)}</span>
                    </div>
                    <span class="badge badge-warning">Chưa nộp</span>
                  </div>
                `
              )
              .join('');
            return;
          }

          const rows = asgSubs.filter((s) => {
            if (!query) return true;
            return `${s.studentName} ${s.studentClass || ''} ${s.studentUsername || ''}`.toLowerCase().includes(query);
          });
          if (!rows.length) {
            listEl.innerHTML = `<div class="mc-empty">${asgSubs.length === 0 ? 'Chưa có học sinh nào nộp bài.' : 'Không tìm thấy bài nộp phù hợp.'}</div>`;
            return;
          }

          listEl.innerHTML = rows
            .map((sub) => {
              const score = Number(sub.result?.totalScore ?? 0);
              const maxS = Number(sub.result?.maxScore ?? 10);
              const pct = maxS > 0 ? score / maxS : 0;
              const scoreCls = pct >= 0.8 ? 'is-high' : pct >= 0.5 ? 'is-mid' : 'is-low';
              const { text: partInfo, wrongCount } = summarizeSubParts(sub);
              return `
                <button type="button" class="subm-pop-row is-clickable" data-pop-open-sub="${escapeAttr(sub.id)}">
                  <div class="subm-pop-row-main">
                    <div class="subm-pop-name-line">
                      <strong>${escapeHtml(sub.studentName)}</strong>
                      ${sub.studentClass ? `<span class="badge badge-neutral">Lớp ${escapeHtml(sub.studentClass)}</span>` : ''}
                      ${wrongCount > 0 ? `<span class="subm-pop-wrong-pill">Sai ${wrongCount}</span>` : `<span class="subm-pop-perfect-pill">Đúng hết</span>`}
                    </div>
                    <div class="subm-pop-meta">
                      ${partInfo ? `<span>${escapeHtml(partInfo)}</span><i>·</i>` : ''}
                      <span>Thời gian: ${escapeHtml(formatTime(sub.elapsedSeconds || 0))}</span>
                      <i>·</i>
                      <span>Nộp: ${escapeHtml(formatDateTimeVN(sub.submittedAt))}</span>
                    </div>
                  </div>
                  <div class="subm-pop-row-right">
                    <span class="subm-pop-score ${scoreCls}">${formatScoreVN(score)}/${formatScoreVN(maxS)}đ</span>
                    <span class="subm-pop-open-lbl">Xem chi tiết →</span>
                  </div>
                </button>
              `;
            })
            .join('');

          listEl.querySelectorAll('[data-pop-open-sub]').forEach((btn) => {
            btn.addEventListener('click', async () => {
              const subId = btn.dataset.popOpenSub;
              closeModal();
              await openAdminSubmissionReview(subId, {
                asg,
                onExit: () => {
                  state.inRunner = false;
                  render();
                  openAssignmentSubmissionsModal(asg.id);
                },
              });
            });
          });
        };

        paintList();

        m.querySelector('#submPopSearch')?.addEventListener('input', (e) => {
          query = e.target.value.trim().toLowerCase();
          paintList();
        });
        m.querySelectorAll('[data-subm-tab]').forEach((btn) => {
          btn.addEventListener('click', () => {
            tabFilter = btn.dataset.submTab;
            m.querySelectorAll('[data-subm-tab]').forEach((b) => {
              b.className = `btn btn-sm ${b === btn ? 'btn-primary' : 'btn-secondary'}`;
            });
            paintList();
          });
        });
        m.querySelector('#submPopClose')?.addEventListener('click', closeModal);
      },
    });
  }

  function openManualCheckModal(asgId) {
    const asg = state.data.assignments.find((a) => a.id === asgId);
    if (!asg) return;
    const students = state.data.students || [];
    const targets = getTargetStudentsForAssignment(asg, students);
    const classList = [...new Set(targets.map((s) => s.className).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
    let checks = { ...(asg.manualChecks && typeof asg.manualChecks === 'object' ? asg.manualChecks : {}) };
    let filterClass = 'all';
    let filterStatus = 'all'; // 'all' | 'checked' | 'unchecked'
    let searchTerm = '';
    let changedAny = false;

    const getFiltered = () =>
      targets.filter((s) => {
        if (filterClass !== 'all' && s.className !== filterClass) return false;
        const isDone = Boolean(checks[s.id]?.checked);
        if (filterStatus === 'checked' && !isDone) return false;
        if (filterStatus === 'unchecked' && isDone) return false;
        if (searchTerm) {
          const hay = `${s.fullName} ${s.username} ${s.className || ''}`.toLowerCase();
          if (!hay.includes(searchTerm)) return false;
        }
        return true;
      });

    openModal({
      title: `Kiểm tra nộp bài — ${asg.title}`,
      wide: true,
      bodyHtml: `
        <div class="mc-top-bar">
          <div class="mc-summary-left">
            <span class="badge badge-p1" id="mcProgressBadge">Đã nộp: 0/${targets.length} HS</span>
            ${asg.dueAt ? `<span class="badge badge-neutral">Hạn: ${escapeHtml(formatDateTimeVN(asg.dueAt))}</span>` : ''}
          </div>
          ${
            asg.externalUrl
              ? `<a class="btn btn-secondary btn-sm" href="${escapeAttr(asg.externalUrl)}" target="_blank" rel="noopener noreferrer">Mở link Google Form ↗</a>`
              : ''
          }
        </div>

        <div class="mc-filter-bar">
          <input id="mcSearchInp" type="search" class="input-control input-compact" placeholder="Tìm tên hoặc tài khoản học sinh..." style="flex:1; min-width:180px;" />
          <div class="mc-pills" id="mcStatusPills">
            <button type="button" class="btn btn-sm btn-primary" data-mc-status="all">Tất cả</button>
            <button type="button" class="btn btn-sm btn-secondary" data-mc-status="checked">Đã nộp</button>
            <button type="button" class="btn btn-sm btn-secondary" data-mc-status="unchecked">Chưa nộp</button>
          </div>
        </div>

        ${
          classList.length > 1
            ? `
              <div class="mc-pills" id="mcClassPills" style="margin-bottom:10px;">
                <button type="button" class="btn btn-sm btn-primary" data-mc-class="all">Tất cả lớp</button>
                ${classList.map((c) => `<button type="button" class="btn btn-sm btn-secondary" data-mc-class="${escapeAttr(c)}">Lớp ${escapeHtml(c)}</button>`).join('')}
              </div>
            `
            : ''
        }

        <div class="mc-list" id="mcStudentList"></div>
      `,
      footerHtml: `
        <div style="flex:1; display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-ghost btn-sm" id="mcCheckVisibleBtn">Tick tất cả đang hiện</button>
          <button type="button" class="btn btn-ghost btn-sm" id="mcUncheckVisibleBtn">Bỏ tick đang hiện</button>
        </div>
        <button type="button" class="btn btn-primary" id="mcCloseBtn">Xong</button>
      `,
      onMount: (m) => {
        const listEl = m.querySelector('#mcStudentList');
        const badgeEl = m.querySelector('#mcProgressBadge');

        function updateSummary() {
          const doneCount = targets.filter((s) => Boolean(checks[s.id]?.checked)).length;
          badgeEl.textContent = `Đã nộp: ${doneCount}/${targets.length} HS`;
          badgeEl.className = `badge ${targets.length > 0 && doneCount === targets.length ? 'badge-success' : 'badge-p1'}`;
        }

        function renderRows() {
          updateSummary();
          const rows = getFiltered();
          if (targets.length === 0) {
            listEl.innerHTML = `<div class="mc-empty">Chưa có học sinh nào thuộc đối tượng bài tập này.</div>`;
            return;
          }
          if (rows.length === 0) {
            listEl.innerHTML = `<div class="mc-empty">Không tìm thấy học sinh phù hợp bộ lọc.</div>`;
            return;
          }
          listEl.innerHTML = rows
            .map((s) => {
              const rec = checks[s.id];
              const isDone = Boolean(rec?.checked);
              const atStr = rec?.checkedAt ? formatDateTimeVN(rec.checkedAt) : '';
              return `
                <label class="mc-row ${isDone ? 'is-checked' : ''}" data-mc-row="${escapeAttr(s.id)}">
                  <input type="checkbox" class="mc-stu-chk" data-mc-sid="${escapeAttr(s.id)}" ${isDone ? 'checked' : ''} />
                  <div class="mc-row-info">
                    <div class="mc-row-name">
                      <strong>${escapeHtml(s.fullName)}</strong>
                      ${s.className ? `<span class="badge badge-neutral">Lớp ${escapeHtml(s.className)}</span>` : ''}
                    </div>
                    <div class="mc-row-sub">@${escapeHtml(s.username)}${atStr ? ` • Xác nhận: ${escapeHtml(atStr)}` : ''}</div>
                  </div>
                  <span class="badge ${isDone ? 'badge-success' : 'badge-warning'} mc-row-status">
                    ${isDone ? '✓ Đã nộp' : 'Chưa nộp'}
                  </span>
                </label>
              `;
            })
            .join('');

          listEl.querySelectorAll('.mc-stu-chk').forEach((chk) => {
            chk.addEventListener('change', async () => {
              const sid = chk.dataset.mcSid;
              const nextChecked = chk.checked;
              const prevRec = checks[sid];
              if (nextChecked) {
                checks[sid] = { checked: true, checkedAt: new Date().toISOString(), note: '' };
              } else {
                delete checks[sid];
              }
              const rowEl = chk.closest('.mc-row');
              if (rowEl) {
                rowEl.classList.toggle('is-checked', nextChecked);
                const statusEl = rowEl.querySelector('.mc-row-status');
                if (statusEl) {
                  statusEl.className = `badge ${nextChecked ? 'badge-success' : 'badge-warning'} mc-row-status`;
                  statusEl.textContent = nextChecked ? '✓ Đã nộp' : 'Chưa nộp';
                }
              }
              updateSummary();
              try {
                const res = await api.setAssignmentManualCheck(asg.id, { studentId: sid, checked: nextChecked });
                if (res?.assignment?.manualChecks) {
                  checks = { ...res.assignment.manualChecks };
                  asg.manualChecks = res.assignment.manualChecks;
                }
                changedAny = true;
              } catch (err) {
                if (prevRec) checks[sid] = prevRec;
                else delete checks[sid];
                chk.checked = !nextChecked;
                showToast(err.message || 'Không thể lưu trạng thái nộp bài.', 'error');
                renderRows();
              }
            });
          });
        }

        renderRows();

        m.querySelector('#mcSearchInp')?.addEventListener('input', (e) => {
          searchTerm = e.target.value.trim().toLowerCase();
          renderRows();
        });

        m.querySelectorAll('[data-mc-status]').forEach((btn) => {
          btn.addEventListener('click', () => {
            filterStatus = btn.dataset.mcStatus;
            m.querySelectorAll('[data-mc-status]').forEach((b) => {
              b.className = `btn btn-sm ${b === btn ? 'btn-primary' : 'btn-secondary'}`;
            });
            renderRows();
          });
        });

        m.querySelectorAll('[data-mc-class]').forEach((btn) => {
          btn.addEventListener('click', () => {
            filterClass = btn.dataset.mcClass;
            m.querySelectorAll('[data-mc-class]').forEach((b) => {
              b.className = `btn btn-sm ${b === btn ? 'btn-primary' : 'btn-secondary'}`;
            });
            renderRows();
          });
        });

        async function bulkSetVisible(nextChecked) {
          const visible = getFiltered();
          if (!visible.length) return;
          const updates = visible.map((s) => ({ studentId: s.id, checked: nextChecked }));
          try {
            const res = await api.setAssignmentManualCheck(asg.id, { updates });
            if (res?.assignment?.manualChecks) {
              checks = { ...res.assignment.manualChecks };
              asg.manualChecks = res.assignment.manualChecks;
            }
            changedAny = true;
            renderRows();
            showToast(
              nextChecked
                ? `Đã đánh dấu ${visible.length} học sinh đã nộp.`
                : `Đã bỏ đánh dấu ${visible.length} học sinh.`,
              'success'
            );
          } catch (err) {
            showToast(err.message || 'Lỗi cập nhật hàng loạt.', 'error');
          }
        }

        m.querySelector('#mcCheckVisibleBtn')?.addEventListener('click', () => bulkSetVisible(true));
        m.querySelector('#mcUncheckVisibleBtn')?.addEventListener('click', () => bulkSetVisible(false));
        m.querySelector('#mcCloseBtn')?.addEventListener('click', () => {
          closeModal();
          if (changedAny) render();
        });
      },
    });
  }

  function openAssignmentModal({ existing = null, preselectExamId = null } = {}) {
    const { exams, students } = state.data;
    const assignableExams = exams.filter(
      (e) => !e.presentationOnly || e.id === existing?.examId || e.id === preselectExamId
    );
    const initSubMode =
      existing?.submissionMode === 'external_link'
        ? 'external_link'
        : preselectExamId
          ? 'online'
          : assignableExams.length === 0
            ? 'external_link'
            : 'online';

    const classes = [...new Set(students.map((s) => s.className).filter(Boolean))];
    const selExamId = existing?.examId || preselectExamId || assignableExams[0]?.id || '';
    const selExam = assignableExams.find((e) => e.id === selExamId) || assignableExams[0] || null;
    const initType = existing?.assignmentType === 'test' ? 'test' : 'homework';
    const initTimed = initType === 'test' ? true : Boolean(existing?.timedMode);
    const initDuration = existing?.durationMinutes || selExam?.durationMinutes || 45;
    const assignAll = existing ? Boolean(existing.assignAll) : false;
    const chosenIds = new Set(
      existing
        ? getTargetStudentsForAssignment(existing, students).map((s) => s.id)
        : students.map((s) => s.id)
    );

    const openParts = existing?.openAt
      ? splitIsoToVnDateTime(existing.openAt)
      : defaultVnDateTime(0, '08:00');
    const dueParts = existing?.dueAt
      ? splitIsoToVnDateTime(existing.dueAt)
      : existing
        ? { date: '', time: '23:59' }
        : initSubMode === 'external_link'
          ? { date: '', time: '23:59' }
          : defaultVnDateTime(5, '23:59');
    const initNoDue = initType === 'homework' && Boolean(existing && !existing.dueAt);

    openModal({
      title: existing ? 'Chỉnh sửa đợt giao bài' : 'Giao bài tập / bài kiểm tra cho học sinh',
      wide: true,
      bodyHtml: `
        <div class="form-group">
          <label>Hình thức làm &amp; nộp bài *</label>
          <div class="asg-type-switch" id="asgSubModeSwitch">
            <label class="asg-type-opt is-compact ${initSubMode === 'online' ? 'active' : ''}">
              <input type="radio" name="asgSubMode" value="online" ${initSubMode === 'online' ? 'checked' : ''} ${existing ? 'disabled' : ''} />
              <strong>Làm bài Online</strong>
            </label>
            <label class="asg-type-opt is-compact ${initSubMode === 'external_link' ? 'active' : ''}">
              <input type="radio" name="asgSubMode" value="external_link" ${initSubMode === 'external_link' ? 'checked' : ''} ${existing ? 'disabled' : ''} />
              <strong>Nộp qua link</strong>
            </label>
          </div>
        </div>

        <div class="form-group">
          <label>Loại hình giao bài *</label>
          <div class="asg-type-switch" id="asgTypeSwitch">
            <label class="asg-type-opt is-compact ${initType === 'homework' ? 'active' : ''}">
              <input type="radio" name="asgType" value="homework" ${initType === 'homework' ? 'checked' : ''} />
              <strong>Bài tập</strong>
            </label>
            <label class="asg-type-opt is-compact ${initType === 'test' ? 'active' : ''}">
              <input type="radio" name="asgType" value="test" ${initType === 'test' ? 'checked' : ''} />
              <strong>Bài kiểm tra</strong>
            </label>
          </div>
        </div>

        <!-- External Link Mode Fields -->
        <div id="asgExternalFields" class="${initSubMode === 'external_link' ? '' : 'hidden'}">
          <div class="form-row-2">
            <div class="form-group">
              <label>Tiêu đề bài tập *</label>
              <input id="asgExtTitle" class="input-control" placeholder="VD: Bài tập tuần 1 — Nộp qua Google Form" value="${escapeAttr(existing?.title || '')}" />
            </div>
            <div class="form-group">
              <label>Nhãn nút nộp bài</label>
              <input id="asgExtLabel" class="input-control" placeholder="Nộp bài" value="${escapeAttr(existing?.externalLabel || '')}" />
            </div>
          </div>
          <div class="form-group">
            <label>Link nộp bài *</label>
            <input id="asgExtUrl" class="input-control" placeholder="https://docs.google.com/forms/d/e/..." value="${escapeAttr(existing?.externalUrl || '')}" />
          </div>
          <div class="form-group">
            <label>Hạn nộp (dd/mm/yyyy)</label>
            <div class="vn-datetime-pair" style="max-width:320px;">
              <input id="asgExtDueDate" type="text" class="input-control" placeholder="dd/mm/yyyy" maxlength="10" value="${escapeAttr(existing?.dueAt ? dueParts.date : '')}" />
              <input id="asgExtDueTime" type="text" class="input-control vn-time-input" placeholder="HH:mm" maxlength="5" value="${escapeAttr(dueParts.time || '23:59')}" />
            </div>
          </div>
        </div>

        <!-- Online Exam Mode Fields -->
        <div id="asgOnlineFields" class="${initSubMode === 'online' ? '' : 'hidden'}">
          ${
            assignableExams.length === 0
              ? `<div class="composer-att-empty" style="color:var(--danger); margin-bottom:12px;">Chưa có đề thi giao bài nào trong Ngân hàng đề thi (các bộ câu hỏi "Chỉ trình chiếu" không hiển thị tại đây). Thầy hãy tạo đề trước hoặc chọn hình thức Nộp qua Link / Google Form.</div>`
              : `
                <div class="form-row-2">
                  <div class="form-group">
                    <label>Chọn đề thi *</label>
                    <select id="asgExamId" class="input-control" ${existing ? 'disabled' : ''}>
                      ${assignableExams
                        .map(
                          (e) =>
                            `<option value="${e.id}" ${e.id === selExamId ? 'selected' : ''}>[${escapeHtml(e.code)}] ${escapeHtml(e.title)}</option>`
                        )
                        .join('')}
                    </select>
                  </div>
                  <div class="form-group">
                    <label>Tiêu đề hiển thị cho HS</label>
                    <input id="asgTitle" class="input-control" value="${escapeAttr(existing?.title || selExam?.title || '')}" />
                  </div>
                </div>

                <div class="form-row-2">
                  <div class="form-group" id="openAtGroup">
                    <label id="openAtLabel">
                      ${initType === 'test' ? 'Thời gian mở đề *' : 'Thời gian mở đề'}
                    </label>
                    <div class="vn-datetime-pair">
                      <input id="asgOpenDate" type="text" class="input-control" placeholder="dd/mm/yyyy" maxlength="10" value="${escapeAttr(existing?.openAt || initType === 'test' ? openParts.date : '')}" />
                      <input id="asgOpenTime" type="text" class="input-control vn-time-input" placeholder="HH:mm" maxlength="5" value="${escapeAttr(existing?.openAt || initType === 'test' ? openParts.time : '08:00')}" />
                    </div>
                  </div>

                  <div class="form-group">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
                      <label id="dueAtLabel" style="margin:0;">
                        ${initType === 'test' ? 'Thời gian nộp bài / đóng đề *' : 'Hạn nộp bài tập'}
                      </label>
                      <label class="asg-nodue-chk ${initType === 'test' ? 'hidden' : ''}" id="asgNoDueWrap">
                        <input type="checkbox" id="asgNoDue" ${initNoDue ? 'checked' : ''} />
                        <span>Không có hạn nộp</span>
                      </label>
                    </div>
                    <div class="vn-datetime-pair" id="asgDuePair" style="${initNoDue ? 'opacity:0.45; pointer-events:none;' : ''}">
                      <input id="asgDueDate" type="text" class="input-control" placeholder="dd/mm/yyyy" maxlength="10" value="${escapeAttr(initNoDue ? '' : dueParts.date)}" />
                      <input id="asgDueTime" type="text" class="input-control vn-time-input" placeholder="HH:mm" maxlength="5" value="${escapeAttr(dueParts.time || '23:59')}" />
                    </div>
                  </div>
                </div>

                <div class="asg-options-box">
                  <div class="asg-opt-row is-single-line">
                    <div class="asg-opt-left">
                      <label class="checkbox-pill" style="margin:0;">
                        <input type="checkbox" id="asgTimed" ${initTimed ? 'checked' : ''} ${initType === 'test' ? 'disabled' : ''} />
                        <span>Có đồng hồ đếm ngược</span>
                      </label>
                      <div id="asgDurationWrap" class="asg-duration-inline ${initTimed ? '' : 'hidden'}">
                        <span>Làm trong</span>
                        <input id="asgDurationMinutes" type="number" min="1" max="300" class="input-control input-compact" style="width:76px; text-align:center;" value="${initDuration}" />
                        <span>phút</span>
                      </div>
                    </div>
                    <label class="checkbox-pill" style="margin:0; flex-shrink:0;">
                      <input type="checkbox" id="asgShuffle" ${existing?.shuffle ? 'checked' : ''} />
                      <span>Trộn câu hỏi</span>
                    </label>
                  </div>
                  <div class="asg-timed-hint" id="asgTimedHint">
                    ${
                      initTimed
                        ? 'Đồng hồ đếm ngược sẽ chạy khi HS bắt đầu và tự động nộp bài khi hết giờ.'
                        : 'Không giới hạn đồng hồ — HS làm đến đâu hệ thống tự lưu đến đó, hôm sau quay lại làm tiếp được.'
                    }
                  </div>
                </div>

                <div class="form-group" style="margin-top:12px;">
                  <label>Họa tiết trang trí khi HS làm bài</label>
                  ${renderExamThemePickerHtml({ inputName: 'asgDecorTheme', selectedTheme: existing?.decorTheme || '' })}
                </div>
              `
          }
        </div>

        <div class="form-group" style="margin-top:12px;">
          <label>File đề PDF đính kèm</label>
          <div class="asg-pdf-picker" id="asgPdfPicker">
            <input type="file" id="asgPdfInput" accept="application/pdf,.pdf" class="hidden" />
            <button type="button" class="btn btn-secondary btn-sm" id="btnPickAsgPdf">Chọn file PDF</button>
            <div id="asgPdfChipWrap" class="asg-pdf-chip-wrap"></div>
          </div>
        </div>

        <div class="form-group" style="margin-top:12px;">
          <label>Ghi chú</label>
          <input id="asgNote" class="input-control" placeholder="" value="${escapeAttr(existing?.note || '')}" />
        </div>

        <div style="border-top:1px solid var(--border); padding-top:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
            <strong style="font-size:0.88rem;">Chọn học sinh được giao bài</strong>
            <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.84rem; font-weight:600; cursor:pointer;">
              <input type="checkbox" id="asgAssignAll" ${assignAll ? 'checked' : ''} />
              Giao tất cả học sinh (kể cả HS mới)
            </label>
          </div>

          <div id="asgStudentPicker" style="${assignAll ? 'opacity:0.45; pointer-events:none;' : ''}">
            ${
              classes.length > 0
                ? `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
                    <button type="button" class="btn btn-ghost btn-sm" data-pick-class="__all">Chọn hết</button>
                    <button type="button" class="btn btn-ghost btn-sm" data-pick-class="__none">Bỏ chọn</button>
                    ${classes.map((c) => `<button type="button" class="btn btn-secondary btn-sm" data-pick-class="${escapeAttr(c)}">Lớp ${escapeHtml(c)}</button>`).join('')}
                  </div>`
                : ''
            }
            <div class="student-pick-list">
              ${
                students.length === 0
                  ? `<div style="padding:12px; color:var(--text-muted); font-size:0.84rem;">Chưa có tài khoản học sinh nào. Hãy tạo tài khoản học sinh trước.</div>`
                  : students
                      .map(
                        (s) => `
                    <label class="student-pick-item" data-stu-class="${escapeAttr(s.className)}">
                      <input type="checkbox" class="asg-stu-chk" value="${s.id}" ${chosenIds.has(s.id) ? 'checked' : ''} />
                      <span><strong>${escapeHtml(s.fullName)}</strong> <span style="color:var(--text-muted);">(${escapeHtml(s.className)} • @${escapeHtml(s.username)})</span></span>
                    </label>
                  `
                      )
                      .join('')
              }
            </div>
          </div>

          ${
            !existing
              ? `
                <div class="ntf-hook-box">
                  <div class="ntf-hook-head">
                    <label class="ntf-inline-check">
                      <input type="checkbox" id="asgNotifyEnabled" />
                      <span><strong>Tạo thông báo nhắc hạn nộp bài</strong> cho học sinh</span>
                    </label>
                  </div>
                  <div class="ntf-hook-body hidden" id="asgNotifyBody">
                    <div class="ntf-hook-modes">
                      <label class="ntf-hook-pill is-selected"><input type="radio" name="asgNotifMode" value="before24" checked /><span>Trước hạn 24h</span></label>
                      <label class="ntf-hook-pill"><input type="radio" name="asgNotifMode" value="before12" /><span>Trước hạn 12h</span></label>
                      <label class="ntf-hook-pill"><input type="radio" name="asgNotifMode" value="now" /><span>Push ngay</span></label>
                      <label class="ntf-hook-pill"><input type="radio" name="asgNotifMode" value="schedule" /><span>Tự chọn giờ</span></label>
                      <label class="ntf-hook-pill"><input type="radio" name="asgNotifMode" value="draft" /><span>Lưu nháp (tự Push)</span></label>
                    </div>
                    <div class="vn-datetime-pair hidden" id="asgNotifCustomTime" style="margin-top:8px;">
                      <input id="asgNotifDate" type="text" class="input-control" placeholder="dd/mm/yyyy" maxlength="10" value="${escapeAttr(defaultVnDateTime(0, '19:00').date)}" />
                      <input id="asgNotifTime" type="text" class="input-control vn-time-input" placeholder="HH:mm" maxlength="5" value="19:00" />
                    </div>
                    <label class="ntf-inline-check" style="margin-top:8px;">
                      <input type="checkbox" id="asgNotifOnlyUnsub" checked />
                      <span>Chỉ gửi cho học sinh chưa nộp bài</span>
                    </label>
                  </div>
                </div>
              `
              : ''
          }
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" id="modalCancelAsg">Hủy</button>
        <button class="btn btn-primary" id="modalSaveAsg">${existing ? 'Lưu thay đổi' : 'Giao bài ngay'}</button>
      `,
      onMount: (modalEl) => {
        modalEl.querySelector('#modalCancelAsg').addEventListener('click', closeModal);

        const extFields = modalEl.querySelector('#asgExternalFields');
        const onlineFields = modalEl.querySelector('#asgOnlineFields');
        const examSel = modalEl.querySelector('#asgExamId');
        const titleInp = modalEl.querySelector('#asgTitle');
        const durInp = modalEl.querySelector('#asgDurationMinutes');
        const timedChk = modalEl.querySelector('#asgTimed');
        const durWrap = modalEl.querySelector('#asgDurationWrap');
        const openDateInp = modalEl.querySelector('#asgOpenDate');
        const openTimeInp = modalEl.querySelector('#asgOpenTime');
        const openLabel = modalEl.querySelector('#openAtLabel');
        const dueLabel = modalEl.querySelector('#dueAtLabel');
        const noDueWrap = modalEl.querySelector('#asgNoDueWrap');
        const noDueChk = modalEl.querySelector('#asgNoDue');
        const duePair = modalEl.querySelector('#asgDuePair');
        const dueDateInp = modalEl.querySelector('#asgDueDate');
        const dueTimeInp = modalEl.querySelector('#asgDueTime');
        const timedHint = modalEl.querySelector('#asgTimedHint');

        const syncTimedHint = () => {
          if (!timedHint || !timedChk) return;
          timedHint.textContent = timedChk.checked
            ? 'Đồng hồ đếm ngược sẽ chạy khi HS bắt đầu và tự động nộp bài khi hết giờ.'
            : 'Không giới hạn đồng hồ — HS làm đến đâu hệ thống tự lưu đến đó, hôm sau quay lại làm tiếp được.';
        };

        const syncNoDueUi = () => {
          if (!noDueChk || !duePair) return;
          const off = Boolean(noDueChk.checked);
          duePair.style.opacity = off ? '0.45' : '1';
          duePair.style.pointerEvents = off ? 'none' : 'auto';
          if (off && dueDateInp) {
            dueDateInp.value = '';
          } else if (!off && dueDateInp && !dueDateInp.value.trim()) {
            const defDue = defaultVnDateTime(5, '23:59');
            dueDateInp.value = defDue.date;
            if (dueTimeInp && !dueTimeInp.value.trim()) dueTimeInp.value = defDue.time;
          }
        };

        noDueChk?.addEventListener('change', syncNoDueUi);
        bindExamThemePicker(modalEl, 'asgDecorTheme');

        const getSubMode = () => modalEl.querySelector('input[name="asgSubMode"]:checked')?.value || initSubMode;

        modalEl.querySelectorAll('input[name="asgSubMode"]').forEach((rad) => {
          rad.addEventListener('change', () => {
            const mode = getSubMode();
            modalEl.querySelectorAll('#asgSubModeSwitch .asg-type-opt').forEach((lbl) => {
              lbl.classList.toggle('active', lbl.querySelector('input')?.value === mode);
            });
            extFields.classList.toggle('hidden', mode !== 'external_link');
            onlineFields.classList.toggle('hidden', mode !== 'online');
          });
        });

        function syncTypeUi(type) {
          modalEl.querySelectorAll('#asgTypeSwitch .asg-type-opt').forEach((lbl) => {
            const rad = lbl.querySelector('input[type="radio"]');
            lbl.classList.toggle('active', rad.value === type);
          });
          if (!timedChk || !durWrap || !openLabel || !dueLabel) return;
          if (type === 'test') {
            timedChk.checked = true;
            timedChk.disabled = true;
            durWrap.classList.remove('hidden');
            openLabel.textContent = 'Thời gian mở đề *';
            dueLabel.textContent = 'Thời gian nộp bài / đóng đề *';
            noDueWrap?.classList.add('hidden');
            if (noDueChk) {
              noDueChk.checked = false;
              syncNoDueUi();
            }
            if (openDateInp && !openDateInp.value.trim()) {
              const defOpen = defaultVnDateTime(0, '08:00');
              openDateInp.value = defOpen.date;
              if (openTimeInp) openTimeInp.value = defOpen.time;
            }
          } else {
            timedChk.disabled = false;
            durWrap.classList.toggle('hidden', !timedChk.checked);
            openLabel.textContent = 'Thời gian mở đề';
            dueLabel.textContent = 'Hạn nộp bài tập';
            noDueWrap?.classList.remove('hidden');
          }
          syncTimedHint();
        }

        modalEl.querySelectorAll('input[name="asgType"]').forEach((rad) => {
          rad.addEventListener('change', () => syncTypeUi(rad.value));
        });

        if (timedChk && durWrap) {
          timedChk.addEventListener('change', () => {
            durWrap.classList.toggle('hidden', !timedChk.checked);
            syncTimedHint();
          });
        }

        if (!existing && examSel && titleInp && durInp) {
          examSel.addEventListener('change', () => {
            const ex = exams.find((e) => e.id === examSel.value);
            if (ex) {
              titleInp.value = ex.title;
              durInp.value = ex.durationMinutes || 45;
            }
          });
        }

        const allChk = modalEl.querySelector('#asgAssignAll');
        let attachedPdf = existing?.pdfAttachment?.url ? { ...existing.pdfAttachment } : null;
        const pdfInp = modalEl.querySelector('#asgPdfInput');
        const pdfBtn = modalEl.querySelector('#btnPickAsgPdf');
        const pdfWrap = modalEl.querySelector('#asgPdfChipWrap');
        const renderPdfChip = () => {
          if (!pdfWrap) return;
          if (!attachedPdf) {
            pdfWrap.innerHTML = `<span class="asg-pdf-empty">Chưa gắn file PDF</span>`;
            return;
          }
          const kb = attachedPdf.size ? `${Math.max(1, Math.round(attachedPdf.size / 1024))} KB` : '';
          pdfWrap.innerHTML = `
            <span class="asg-pdf-selected">
              <a href="${escapeAttr(attachedPdf.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(attachedPdf.name || 'de-bai.pdf')}</a>
              ${kb ? `<small>(${kb})</small>` : ''}
              <button type="button" class="asg-pdf-rm" id="btnRemoveAsgPdf" aria-label="Gỡ file PDF">×</button>
            </span>
          `;
          pdfWrap.querySelector('#btnRemoveAsgPdf')?.addEventListener('click', () => {
            attachedPdf = null;
            renderPdfChip();
          });
        };
        renderPdfChip();
        pdfBtn?.addEventListener('click', () => pdfInp?.click());
        pdfInp?.addEventListener('change', async () => {
          const f = pdfInp.files?.[0];
          pdfInp.value = '';
          if (!f) return;
          if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') {
            showToast('Vui lòng chọn tệp định dạng PDF (.pdf).', 'error');
            return;
          }
          if (f.size > 20 * 1024 * 1024) {
            showToast('File PDF vượt quá giới hạn 20MB.', 'error');
            return;
          }
          const origTxt = pdfBtn.textContent;
          pdfBtn.disabled = true;
          pdfBtn.textContent = 'Đang tải PDF...';
          try {
            const b64 = await fileToBase64(f);
            const res = await api.uploadFile({
              name: f.name,
              mime: f.type || 'application/pdf',
              size: f.size,
              base64Data: b64,
            });
            const uploaded = res?.file;
            if (uploaded?.url) {
              attachedPdf = {
                fileId: uploaded.id || '',
                name: uploaded.name || f.name,
                size: uploaded.size || f.size,
                url: uploaded.url,
              };
              renderPdfChip();
              showToast(`Đã đính kèm file "${attachedPdf.name}"!`, 'success');
            }
          } catch (err) {
            showToast(err?.message || 'Không thể tải file PDF lên.', 'error');
          } finally {
            pdfBtn.disabled = false;
            pdfBtn.textContent = origTxt;
          }
        });

        const asgNtfEnabled = modalEl.querySelector('#asgNotifyEnabled');
        const asgNtfBody = modalEl.querySelector('#asgNotifyBody');
        const asgNtfCustom = modalEl.querySelector('#asgNotifCustomTime');
        asgNtfEnabled?.addEventListener('change', () => {
          asgNtfBody?.classList.toggle('hidden', !asgNtfEnabled.checked);
        });
        modalEl.querySelectorAll('input[name="asgNotifMode"]').forEach((r) => {
          r.addEventListener('change', () => {
            const val = modalEl.querySelector('input[name="asgNotifMode"]:checked')?.value || 'before24';
            modalEl.querySelectorAll('#asgNotifyBody .ntf-hook-pill').forEach((lbl) => {
              lbl.classList.toggle('is-selected', lbl.querySelector('input')?.value === val);
            });
            asgNtfCustom?.classList.toggle('hidden', val !== 'schedule');
          });
        });
        const picker = modalEl.querySelector('#asgStudentPicker');
        allChk.addEventListener('change', () => {
          picker.style.opacity = allChk.checked ? '0.45' : '1';
          picker.style.pointerEvents = allChk.checked ? 'none' : 'auto';
        });

        modalEl.querySelectorAll('[data-pick-class]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const cls = btn.dataset.pickClass;
            modalEl.querySelectorAll('.student-pick-item').forEach((row) => {
              const chk = row.querySelector('.asg-stu-chk');
              if (cls === '__all') chk.checked = true;
              else if (cls === '__none') chk.checked = false;
              else if (row.dataset.stuClass === cls) chk.checked = true;
            });
          });
        });

        modalEl.querySelector('#modalSaveAsg').addEventListener('click', async () => {
          const subMode = getSubMode();
          const asgType = modalEl.querySelector('input[name="asgType"]:checked')?.value || 'homework';
          const selectedStudentIds = Array.from(modalEl.querySelectorAll('.asg-stu-chk:checked')).map((c) => c.value);

          let payload;
          if (subMode === 'external_link') {
            const extTitle = modalEl.querySelector('#asgExtTitle').value.trim();
            const extUrl = modalEl.querySelector('#asgExtUrl').value.trim();
            if (!extTitle) {
              showToast('Vui lòng nhập tiêu đề bài tập.', 'error');
              return;
            }
            if (!extUrl) {
              showToast('Vui lòng nhập link nộp bài (Google Form / link ngoài).', 'error');
              return;
            }
            let dueAtIso = '';
            const extDueDateVal = modalEl.querySelector('#asgExtDueDate').value.trim();
            if (extDueDateVal) {
              try {
                dueAtIso = parseVnDateTimeToIso(
                  extDueDateVal,
                  modalEl.querySelector('#asgExtDueTime').value.trim() || '23:59',
                  'Hạn nộp bài tập'
                );
              } catch (err) {
                showToast(err.message, 'error');
                return;
              }
            }
            payload = {
              submissionMode: 'external_link',
              assignmentType: asgType,
              title: extTitle,
              externalUrl: extUrl,
              externalLabel: modalEl.querySelector('#asgExtLabel').value.trim(),
              dueAt: dueAtIso,
              note: modalEl.querySelector('#asgNote').value.trim(),
              pdfAttachment: attachedPdf,
              assignAll: allChk.checked,
              targetClasses: [],
              studentIds: selectedStudentIds,
            };
          } else {
            if (!examSel || !examSel.value) {
              showToast('Hãy tạo ít nhất 1 đề thi trước khi giao bài Online.', 'error');
              return;
            }
            let openAtIso = '';
            let dueAtIso = '';
            try {
              const openDateVal = openDateInp.value.trim();
              if (asgType === 'test' && !openDateVal) {
                throw new Error('Bài kiểm tra bắt buộc phải nhập Thời gian mở đề (dd/mm/yyyy).');
              }
              if (openDateVal) {
                openAtIso = parseVnDateTimeToIso(openDateVal, openTimeInp.value.trim() || '00:00', 'Thời gian mở đề');
              }
              const isNoDue = asgType === 'homework' && Boolean(noDueChk?.checked);
              const dueDateVal = isNoDue ? '' : modalEl.querySelector('#asgDueDate').value.trim();
              if (asgType === 'test' && !dueDateVal) {
                throw new Error('Bài kiểm tra bắt buộc phải nhập ngày nộp bài theo định dạng dd/mm/yyyy.');
              }
              if (dueDateVal) {
                dueAtIso = parseVnDateTimeToIso(
                  dueDateVal,
                  modalEl.querySelector('#asgDueTime').value.trim() || '23:59',
                  asgType === 'test' ? 'Thời gian nộp bài' : 'Hạn nộp bài tập'
                );
              }
              if (openAtIso && dueAtIso && new Date(dueAtIso) <= new Date(openAtIso)) {
                throw new Error('Thời gian nộp bài phải sau thời gian mở đề.');
              }
            } catch (err) {
              showToast(err.message, 'error');
              return;
            }

            const timedMode = asgType === 'test' ? true : timedChk.checked;
            const durationMinutes = Math.max(1, Number(durInp.value) || 45);
            payload = {
              submissionMode: 'online',
              examId: examSel.value,
              assignmentType: asgType,
              title: titleInp.value.trim(),
              openAt: openAtIso,
              dueAt: dueAtIso,
              note: modalEl.querySelector('#asgNote').value.trim(),
              timedMode,
              durationMinutes: timedMode ? durationMinutes : null,
              shuffle: modalEl.querySelector('#asgShuffle').checked,
              allowRetake: false,
              decorTheme: modalEl.querySelector('input[name="asgDecorTheme"]:checked')?.value || '',
              pdfAttachment: attachedPdf,
              assignAll: allChk.checked,
              targetClasses: [],
              studentIds: selectedStudentIds,
            };
          }

          if (!existing && asgNtfEnabled?.checked) {
            const nMode = modalEl.querySelector('input[name="asgNotifMode"]:checked')?.value || 'before24';
            const onlyUnsub = Boolean(modalEl.querySelector('#asgNotifOnlyUnsub')?.checked);
            if ((nMode === 'before24' || nMode === 'before12') && !payload.dueAt) {
              showToast('Bài không có hạn nộp — hãy chọn "Push ngay", "Tự chọn giờ" hoặc "Lưu nháp" cho thông báo.', 'warning');
              return;
            }
            if (nMode === 'before24' || nMode === 'before12') {
              payload.notifyConfig = {
                enabled: true,
                sendMode: 'schedule',
                remindBeforeHours: nMode === 'before24' ? 24 : 12,
                onlyUnsubmitted: onlyUnsub,
              };
            } else if (nMode === 'schedule') {
              const sIso = parseVnDateTimeToIso(
                modalEl.querySelector('#asgNotifDate')?.value.trim() || '',
                modalEl.querySelector('#asgNotifTime')?.value.trim() || ''
              );
              if (!sIso) {
                showToast('Ngày/giờ hẹn gửi thông báo chưa hợp lệ.', 'error');
                return;
              }
              payload.notifyConfig = {
                enabled: true,
                sendMode: 'schedule',
                scheduledAt: sIso,
                onlyUnsubmitted: onlyUnsub,
              };
            } else {
              payload.notifyConfig = {
                enabled: true,
                sendMode: nMode,
                onlyUnsubmitted: onlyUnsub,
              };
            }
          }

          try {
            if (existing) {
              await api.updateAssignment(existing.id, payload);
              showToast('Đã cập nhật đợt giao bài!', 'success');
            } else {
              await api.createAssignment(payload);
              showToast(
                asgType === 'test' ? 'Đã giao bài kiểm tra cho học sinh!' : 'Đã giao bài tập cho học sinh!',
                'success'
              );
            }
            closeModal();
            state.subTab = 'assignments';
            await refresh();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      },
    });
  }

  // =========================================================
  // SUB-TAB: MERGED HOMEWORK (ASSIGNMENTS + SUBMISSIONS)
  // =========================================================
  function renderMergedHomeworkSection() {
    return `
      <div class="stu-exam-merged">
        ${renderAssignmentsSection()}
      </div>
    `;
  }

  // =========================================================
  // SUB-TAB 3: STUDENT ACCOUNTS MANAGEMENT
  // =========================================================
  function renderStudentAvatarHtml(student) {
    const name = String(student?.fullName || student?.username || 'HS').trim();
    const parts = name.split(/\s+/).filter(Boolean);
    const initials =
      parts.length >= 2
        ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
        : (parts[0] || 'HS').slice(0, 2).toUpperCase();
    const rawUrl = String(student?.avatarUrl || '').trim();
    const displayUrl =
      rawUrl && rawUrl.startsWith('/assets/avatars/') && !rawUrl.includes('?')
        ? `${rawUrl}?v=20261126v`
        : rawUrl;
    if (displayUrl) {
      return `
        <span class="stu-acct-avatar has-img" title="${escapeAttr(name)}">
          <img
            src="${escapeAttr(displayUrl)}"
            alt="${escapeAttr(name)}"
            loading="lazy"
            onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='inline-flex';"
          />
          <span class="stu-acct-avatar-fallback" style="display:none;">${escapeHtml(initials)}</span>
        </span>
      `;
    }
    return `
      <span class="stu-acct-avatar" title="${escapeAttr(name)}">
        <span class="stu-acct-avatar-fallback">${escapeHtml(initials)}</span>
      </span>
    `;
  }

  function renderStudentsSection() {
    const { students, submissions } = state.data;
    const subCounts = new Map();
    submissions.forEach((s) => subCounts.set(s.studentId, (subCounts.get(s.studentId) || 0) + 1));

    return `
      <div class="section-toolbar">
        <p style="margin:0; font-size:0.88rem; color:var(--text-secondary);">
          Tạo tài khoản và cấp thông tin đăng nhập cho học sinh. Học sinh có thể tự cập nhật hồ sơ &amp; đổi mật khẩu sau khi đăng nhập.
        </p>
        <button class="btn btn-primary" id="btnNewStudent">+ Tạo tài khoản học sinh</button>
      </div>

      <div class="card stu-acct-card" style="overflow-x:auto;">
        <table class="data-table stu-acct-table">
          <thead>
            <tr>
              <th>Tên đăng nhập</th>
              <th>Họ và tên</th>
              <th>Lớp</th>
              <th>SBD / Mã HS</th>
              <th>Thông tin liên hệ</th>
              <th>Bài đã nộp</th>
              <th style="text-align:right;">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${
              students.length === 0
                ? `<tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted);">Chưa có học sinh nào.</td></tr>`
                : students
                    .map((s) => {
                      const hasExtraContact = Boolean((s.email || '').trim() || (s.phone || '').trim());
                      const hasCode = Boolean((s.studentCode || '').trim());
                      return `
                  <tr>
                    <td class="stu-col-user"><code class="username-pill">@${escapeHtml(s.username)}</code></td>
                    <td class="stu-col-name">
                      <div class="stu-acct-person">
                        ${renderStudentAvatarHtml(s)}
                        <div class="stu-acct-person-meta">
                          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <strong>${escapeHtml(s.fullName)}</strong>
                            ${s.isDemo ? `<span class="badge badge-p3">HS Demo</span>` : ''}
                          </div>
                          ${
                            s.startDate || s.createdAt
                              ? `<div style="font-size:0.75rem; color:var(--text-muted); margin-top:2px;">Vào học: ${escapeHtml(formatDateVNAdmin(s.startDate || (s.createdAt || '').slice(0, 10)))}</div>`
                              : ''
                          }
                        </div>
                      </div>
                    </td>
                    <td class="stu-col-class"><span class="badge badge-p1">${escapeHtml(s.className || '—')}</span></td>
                    <td class="stu-col-code ${hasCode ? '' : 'is-empty-cell'}">${escapeHtml(s.studentCode || '—')}</td>
                    <td class="stu-col-contact ${hasExtraContact ? '' : 'is-empty-cell'}" style="font-size:0.82rem; color:var(--text-secondary);">
                      ${s.email ? `<span>${escapeHtml(s.email)}</span>` : `<span class="stu-no-email-lbl">Chưa có email</span>`}
                      ${s.phone ? `<br/><span>${escapeHtml(s.phone)}</span>` : ''}
                    </td>
                    <td class="stu-col-subs"><span class="badge badge-neutral">${subCounts.get(s.id) || 0} bài</span></td>
                    <td class="stu-col-act" style="text-align:right; white-space:nowrap;">
                      <button class="btn btn-secondary btn-sm" data-edit-stu="${s.id}">Sửa / Đổi MK</button>
                      <button class="btn btn-danger-outline btn-sm" data-del-stu="${s.id}">Xóa</button>
                    </td>
                  </tr>
                `;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>
    `;
  }

  function openStudentModal(existing = null) {
    const knownClasses = getKnownClasses();
    const curClass = (existing?.className || '').trim();
    if (curClass && !knownClasses.includes(curClass)) {
      knownClasses.push(curClass);
      knownClasses.sort((a, b) => a.localeCompare(b, 'vi'));
    }
    const defaultStartIso = existing
      ? existing.startDate || (existing.createdAt || '').slice(0, 10) || ''
      : getTodayIsoLocal();

    openModal({
      title: existing ? `Chỉnh sửa tài khoản: @${existing.username}` : 'Tạo tài khoản học sinh mới',
      bodyHtml: `
        <div class="form-row-2">
          <div class="form-group">
            <label>Tên đăng nhập *</label>
            <input id="stuUsername" class="input-control" autocomplete="off" placeholder="Nhập tên đăng nhập" value="${escapeAttr(existing?.username || '')}" ${existing ? 'disabled' : ''} />
          </div>
          <div class="form-group">
            <label>${existing ? 'Đặt lại mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu khởi tạo *'}</label>
            <input id="stuPassword" class="input-control" type="text" autocomplete="off" placeholder="${existing ? 'Không đổi' : 'Mặc định: 123456'}" value="${existing ? '' : '123456'}" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label>Họ và tên *</label>
            <input id="stuFullName" class="input-control" placeholder="Nhập họ và tên" value="${escapeAttr(existing?.fullName || '')}" />
          </div>
          <div class="form-group">
            <label>Lớp</label>
            <select id="stuClassSelect" class="input-control">
              <option value="" ${!curClass ? 'selected' : ''}>-- Chọn lớp hiện có --</option>
              ${knownClasses
                .map(
                  (c) => `<option value="${escapeAttr(c)}" ${curClass === c ? 'selected' : ''}>Lớp ${escapeHtml(c)}</option>`
                )
                .join('')}
              <option value="__new__">+ Thêm lớp mới...</option>
            </select>
            <input id="stuClassNew" class="input-control hidden" style="margin-top:8px;" placeholder="Nhập tên lớp mới (VD: 12A1, 11/6...)" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label>Ngày bắt đầu học (dd/mm/yyyy) *</label>
            <input id="stuStartDate" type="text" class="input-control" placeholder="dd/mm/yyyy" maxlength="10" value="${escapeAttr(formatDateVNAdmin(defaultStartIso))}" />
          </div>
          <div class="form-group">
            <label>Ngày sinh (dd/mm/yyyy)</label>
            <input id="stuDob" type="text" class="input-control" placeholder="dd/mm/yyyy" maxlength="10" value="${escapeAttr(formatDateOnlyVN(existing?.dob || ''))}" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label>Số báo danh / Mã HS</label>
            <input id="stuCode" class="input-control" placeholder="Nhập mã HS" value="${escapeAttr(existing?.studentCode || '')}" />
          </div>
          <div class="form-group">
            <label>Số điện thoại</label>
            <input id="stuPhone" class="input-control" placeholder="Nhập số điện thoại" value="${escapeAttr(existing?.phone || '')}" />
          </div>
        </div>
        <div class="form-group" style="margin-bottom:12px;">
          <label>Email</label>
          <input id="stuEmail" type="email" class="input-control" placeholder="Nhập email" value="${escapeAttr(existing?.email || '')}" />
        </div>
        <div class="stu-demo-toggle-wrap">
          <label class="stu-demo-toggle-lbl">
            <input type="checkbox" id="stuIsDemo" ${existing?.isDemo ? 'checked' : ''} />
            <div>
              <strong>Đánh dấu là Học sinh Demo</strong>
              <small>Hệ thống chỉ có duy nhất 1 tài khoản HS Demo. Tích chọn sẽ tự động thay thế HS Demo cũ (nếu có) và cho phép chuyển nhanh sang góc nhìn HS ngay trong menu tài khoản.</small>
            </div>
          </label>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" id="modalCancelStu">Hủy</button>
        <button class="btn btn-primary" id="modalSaveStu">${existing ? 'Lưu thông tin' : 'Tạo tài khoản'}</button>
      `,
      onMount: (modalEl) => {
        const clsSel = modalEl.querySelector('#stuClassSelect');
        const clsNew = modalEl.querySelector('#stuClassNew');
        clsSel.addEventListener('change', () => {
          const isNew = clsSel.value === '__new__';
          clsNew.classList.toggle('hidden', !isNew);
          if (isNew) clsNew.focus();
        });

        modalEl.querySelector('#modalCancelStu').addEventListener('click', closeModal);
        modalEl.querySelector('#modalSaveStu').addEventListener('click', async () => {
          let dobIso = '';
          let startDateIso = '';
          try {
            dobIso = parseVnDateOnlyToIso(modalEl.querySelector('#stuDob').value, 'Ngày sinh');
            const rawStart = modalEl.querySelector('#stuStartDate').value.trim();
            if (rawStart) {
              startDateIso = parseVnDateOnlyToIso(rawStart, 'Ngày bắt đầu học');
            } else if (!existing) {
              startDateIso = getTodayIsoLocal();
            }
          } catch (err) {
            showToast(err.message, 'error');
            return;
          }

          let className = clsSel.value.trim();
          if (className === '__new__') {
            className = clsNew.value.trim();
            if (!className) {
              showToast('Vui lòng nhập tên lớp mới.', 'error');
              clsNew.focus();
              return;
            }
          }

          const payload = {
            username: modalEl.querySelector('#stuUsername').value.trim(),
            fullName: modalEl.querySelector('#stuFullName').value.trim(),
            className,
            startDate: startDateIso,
            studentCode: modalEl.querySelector('#stuCode').value.trim(),
            dob: dobIso,
            email: modalEl.querySelector('#stuEmail').value.trim(),
            phone: modalEl.querySelector('#stuPhone').value.trim(),
            isDemo: Boolean(modalEl.querySelector('#stuIsDemo')?.checked),
          };
          const pw = modalEl.querySelector('#stuPassword').value.trim();
          try {
            if (existing) {
              if (pw) payload.newPassword = pw;
              await api.updateStudent(existing.id, payload);
              showToast('Đã cập nhật tài khoản học sinh!', 'success');
            } else {
              payload.password = pw;
              await api.createStudent(payload);
              showToast(`Đã tạo tài khoản @${payload.username} cho ${payload.fullName}!`, 'success');
            }
            closeModal();
            await refresh();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      },
    });
  }

  // =========================================================
  // SUB-TAB 4: SUBMISSIONS & GRADES TRACKER
  // =========================================================
  function renderSubmissionsSection() {
    const { submissions, assignments } = state.data;
    const filtered = submissions.filter((s) => {
      if (state.subFilterAsg !== 'all' && s.assignmentId !== state.subFilterAsg) return false;
      if (state.subSearch) {
        const q = state.subSearch.toLowerCase();
        const hay = `${s.studentName} ${s.studentClass} ${s.studentUsername} ${s.assignmentTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return `
      <div class="section-toolbar">
        <div style="display:flex; gap:10px; flex-wrap:wrap; flex:1;">
          <select id="selSubFilterAsg" class="input-control" style="max-width:340px;">
            <option value="all">Tất cả đợt giao bài (${submissions.length})</option>
            ${assignments
              .map(
                (a) =>
                  `<option value="${a.id}" ${state.subFilterAsg === a.id ? 'selected' : ''}>${escapeHtml(a.title)}</option>`
              )
              .join('')}
          </select>
          <input id="inpSubSearch" class="input-control" style="max-width:260px;" placeholder="Tìm tên HS, lớp..." value="${escapeAttr(state.subSearch)}" />
        </div>
      </div>

      <div class="card" style="overflow-x:auto;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Học sinh</th>
              <th>Đợt giao / Đề thi</th>
              <th>Tổng điểm</th>
              <th>Chi tiết (P.I / P.II / P.III)</th>
              <th>Thời gian làm &amp; Nộp lúc</th>
              <th style="text-align:right;">Bài làm</th>
            </tr>
          </thead>
          <tbody>
            ${
              filtered.length === 0
                ? `<tr><td colspan="6" style="text-align:center; padding:32px; color:var(--text-muted);">Chưa có bài nộp nào phù hợp bộ lọc.</td></tr>`
                : filtered
                    .map((s) => {
                      const r = s.result || {};
                      return `
                        <tr>
                          <td>
                            <strong>${escapeHtml(s.studentName)}</strong>
                            <div style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(s.studentClass)} • @${escapeHtml(s.studentUsername)}</div>
                          </td>
                          <td>${escapeHtml(s.assignmentTitle)}</td>
                          <td>
                            <span class="badge badge-p1" style="font-size:0.86rem;">
                              ${formatScoreVN(r.totalScore ?? 0)}/${formatScoreVN(r.maxScore ?? 10)}đ
                            </span>
                          </td>
                          <td style="font-size:0.82rem; color:var(--text-secondary);">
                            P.I: <strong>${formatScoreVN(r.part1?.score ?? 0)}</strong> •
                            P.II: <strong>${formatScoreVN(r.part2?.score ?? 0)}</strong> •
                            P.III: <strong>${formatScoreVN(r.part3?.score ?? 0)}</strong>
                          </td>
                          <td style="font-size:0.82rem; color:var(--text-muted);">
                            ${formatTime(s.elapsedSeconds)}<br/>
                            ${escapeHtml(formatDateTimeVN(s.submittedAt))}
                          </td>
                          <td style="text-align:right;">
                            <button class="btn btn-secondary btn-sm" data-view-sub="${s.id}">Xem bài làm</button>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>
    `;
  }

  // =========================================================
  // EVENT BINDINGS FOR TEACHER DASHBOARD
  // =========================================================
  function bindDashboardEvents() {
    rootEl.querySelector('#btnOpenStorageHero')?.addEventListener('click', () => {
      uiHelpers.openStorageModal?.();
    });

    rootEl.querySelectorAll('[data-subtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.subTab = btn.dataset.subtab;
        render();
      });
    });

    // Feed tab events
    const wireAdminFeedList = (container) => {
      if (!container) return;
      bindFeedEvents(container, {
        uiHelpers,
        posts: state.data.posts || [],
        isAdmin: true,
        onTogglePin: async (postId) => {
          const post = (state.data.posts || []).find((p) => p.id === postId);
          if (!post) return;
          try {
            await api.updatePost(post.id, { pinned: !post.pinned });
            showToast(post.pinned ? 'Đã bỏ ghim bài viết.' : 'Đã ghim bài viết lên đầu.', 'success');
            await refresh();
          } catch (err) {
            showToast(err.message, 'error');
          }
        },
        onEdit: (postId) => {
          const post = (state.data.posts || []).find((p) => p.id === postId);
          if (!post) return;
          const linkedAsg = post.linkedAssignmentId
            ? (state.data.assignments || []).find((a) => a.id === post.linkedAssignmentId) || null
            : null;
          openPostComposerModal({
            existing: post,
            linkedAssignment: linkedAsg,
            classes: getKnownClasses(),
            exams: state.data.exams || [],
            uiHelpers,
            onSaved: refresh,
          });
        },
        onDelete: (postId) => {
          const post = (state.data.posts || []).find((p) => p.id === postId);
          if (!post) return;
          const hasLinkedAsg = Boolean(post.linkedAssignmentId);
          openModal({
            title: 'Xác nhận xóa bài viết',
            bodyHtml: `<p style="margin:0;">Thầy có chắc muốn xóa bài <strong>${escapeHtml(post.title || 'không tiêu đề')}</strong>${hasLinkedAsg ? ' cùng bài tập liên kết' : ''} và các tệp đính kèm không?</p>`,
            footerHtml: `
              <button class="btn btn-secondary" id="mCancelDelPost">Hủy</button>
              <button class="btn btn-danger-outline" id="mOkDelPost">Xóa bài viết</button>
            `,
            onMount: (m) => {
              m.querySelector('#mCancelDelPost').addEventListener('click', closeModal);
              m.querySelector('#mOkDelPost').addEventListener('click', async () => {
                closeModal();
                try {
                  await api.deletePost(post.id);
                  showToast('Đã xóa bài viết.', 'success');
                  await refresh();
                } catch (err) {
                  showToast(err.message, 'error');
                }
              });
            },
          });
        },
        onManualCheck: (asgId) => openManualCheckModal(asgId),
        onGotoAssignment: (asgId) => {
          state.subTab = 'assignments';
          render();
          const card = rootEl.querySelector(`[data-asg-card="${CSS.escape(asgId)}"]`);
          if (card) {
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            card.classList.add('is-flash-hl');
            setTimeout(() => card.classList.remove('is-flash-hl'), 1400);
          }
        },
        onViewSubs: (asgId) => {
          openAssignmentSubmissionsModal(asgId);
        },
        onLoadMore: () => {
          state.feedLimit += 10;
          const listEl = rootEl.querySelector('#teacherFeedList');
          if (!listEl) return;
          const filtered = filterAdminPosts(state.data.posts || []);
          listEl.innerHTML = renderFeedList({
            posts: filtered,
            isAdmin: true,
            assignments: state.data.assignments || [],
            exams: state.data.exams || [],
            students: state.data.students || [],
            submissions: state.data.submissions || [],
            limit: state.feedSearch.trim() ? 0 : state.feedLimit,
            emptyTitle: 'Không tìm thấy bài viết phù hợp',
            emptyText: 'Thử chọn lớp khác hoặc đổi từ khóa tìm kiếm.',
          });
          wireAdminFeedList(listEl);
          renderMath(listEl);
        },
      });
    };

    wireAdminFeedList(rootEl.querySelector('#teacherFeedList'));

    rootEl.querySelector('#btnNewPost')?.addEventListener('click', () => {
      openPostComposerModal({
        existing: null,
        linkedAssignment: null,
        classes: getKnownClasses(),
        exams: state.data.exams || [],
        uiHelpers,
        onSaved: refresh,
      });
    });

    rootEl.querySelector('#selFeedClassFilter')?.addEventListener('change', (e) => {
      state.feedClassFilter = e.target.value;
      render();
    });

    rootEl.querySelector('#inpTeacherFeedSearch')?.addEventListener('input', (e) => {
      state.feedSearch = e.target.value;
      const listEl = rootEl.querySelector('#teacherFeedList');
      if (!listEl) return;
      const posts = state.data.posts || [];
      const filtered = filterAdminPosts(posts);
      listEl.innerHTML = renderFeedList({
        posts: filtered,
        isAdmin: true,
        assignments: state.data.assignments || [],
        exams: state.data.exams || [],
        students: state.data.students || [],
        submissions: state.data.submissions || [],
        emptyTitle: 'Không tìm thấy bài viết phù hợp',
        emptyText: 'Thử chọn lớp khác hoặc đổi từ khóa tìm kiếm.',
      });
      wireAdminFeedList(listEl);
      renderMath(listEl);
    });

    // Exams tab events
    rootEl.querySelector('#btnImportLatex')?.addEventListener('click', () => openSmartImportModal('latex'));
    rootEl.querySelector('#btnImportWordPdf')?.addEventListener('click', () => openSmartImportModal('word'));
    rootEl.querySelector('#btnNewExam')?.addEventListener('click', openNewExamEditor);

    const bindExamCardActions = (scopeEl) => {
      if (!scopeEl) return;
      scopeEl.querySelectorAll('[data-export-exam-tex]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const exam = await ensureFullExam(btn.dataset.exportExamTex);
            if (!exam) return;
            openExportExamTexModal({ exam, uiHelpers });
          } catch (err) {
            showToast(err.message || 'Không thể tải đề thi để xuất .tex.', 'error');
          }
        });
      });

      scopeEl.querySelectorAll('[data-edit-exam]').forEach((btn) => {
        btn.addEventListener('click', () => openEditExamEditor(btn.dataset.editExam));
      });

      scopeEl.querySelectorAll('[data-assign-exam]').forEach((btn) => {
        btn.addEventListener('click', () => openAssignmentModal({ preselectExamId: btn.dataset.assignExam }));
      });

      scopeEl.querySelectorAll('[data-present-exam-card]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const exam = await ensureFullExam(btn.dataset.presentExamCard);
            if (!exam) return;
            onPresentExam?.(exam);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } catch (err) {
            showToast(err.message || 'Không thể tải đề trình chiếu.', 'error');
          }
        });
      });

      scopeEl.querySelectorAll('[data-preview-exam]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const exam = await ensureFullExam(btn.dataset.previewExam);
            if (!exam) return;
            state.inRunner = true;
            await examRunner.startTaking({
              exam,
              studentName: state.data.user?.fullName || 'Giáo viên',
              studentClass: 'Xem trước',
              isPreview: true,
              shuffle: false,
              timedMode: true,
              onExit: () => {
                state.inRunner = false;
                render();
              },
            });
          } catch (err) {
            showToast(err.message || 'Không thể tải đề xem trước.', 'error');
          }
        });
      });

      scopeEl.querySelectorAll('[data-delete-exam]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const exam = state.data.exams.find((e) => e.id === btn.dataset.deleteExam);
          if (!exam) return;
          openModal({
            title: 'Xác nhận xóa đề thi',
            bodyHtml: `<p style="margin:0;">Bạn có chắc chắn muốn xóa đề <strong>${escapeHtml(exam.title)}</strong>? Các đợt giao bài gắn với đề này cũng sẽ bị xóa.</p>`,
            footerHtml: `
              <button class="btn btn-secondary" id="mCancelDel">Hủy</button>
              <button class="btn btn-danger-outline" id="mOkDel">Xóa đề thi</button>
            `,
            onMount: (m) => {
              m.querySelector('#mCancelDel').addEventListener('click', closeModal);
              m.querySelector('#mOkDel').addEventListener('click', async () => {
                closeModal();
                try {
                  await api.deleteExam(exam.id);
                  fullExamCache.delete(exam.id);
                  showToast('Đã xóa đề thi.', 'success');
                  await refresh();
                } catch (err) {
                  showToast(err.message, 'error');
                }
              });
            },
          });
        });
      });

      scopeEl.querySelector('#btnLoadMoreExams')?.addEventListener('click', () => {
        state.examLimit += 15;
        const listEl = rootEl.querySelector('#adminExamList');
        if (!listEl) return;
        listEl.innerHTML = renderExamsListHtml(filterAdminExams(state.data.exams || []));
        bindExamCardActions(listEl);
      });
    };

    bindExamCardActions(rootEl.querySelector('#adminExamList'));

    rootEl.querySelector('#inpAdminExamSearch')?.addEventListener('input', (e) => {
      state.examSearch = e.target.value;
      const listEl = rootEl.querySelector('#adminExamList');
      if (!listEl) return;
      const filtered = filterAdminExams(state.data.exams || []);
      const countEl = rootEl.querySelector('.exam-bank-count-pill');
      if (countEl) countEl.textContent = `${filtered.length}/${(state.data.exams || []).length} đề thi`;
      listEl.innerHTML = renderExamsListHtml(filtered);
      bindExamCardActions(listEl);
    });

    // Assignments tab events
    rootEl.querySelector('#btnNewAssignment')?.addEventListener('click', () => openAssignmentModal());
    rootEl.querySelector('#btnLoadMoreAsgs')?.addEventListener('click', () => {
      state.asgLimit += 15;
      render();
    });
    rootEl.querySelectorAll('[data-manual-check-asg]').forEach((btn) => {
      btn.addEventListener('click', () => openManualCheckModal(btn.dataset.manualCheckAsg));
    });
    rootEl.querySelectorAll('[data-goto-post]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const postId = btn.dataset.gotoPost;
        const postIdx = (state.data.posts || []).findIndex((p) => p.id === postId);
        if (postIdx >= state.feedLimit) state.feedLimit = postIdx + 5;
        state.subTab = 'feed';
        state.feedClassFilter = 'all';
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
    rootEl.querySelectorAll('[data-edit-asg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const asg = state.data.assignments.find((a) => a.id === btn.dataset.editAsg);
        if (asg) openAssignmentModal({ existing: asg });
      });
    });
    rootEl.querySelectorAll('[data-view-asg-subs]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openAssignmentSubmissionsModal(btn.dataset.viewAsgSubs);
      });
    });
    rootEl.querySelectorAll('[data-del-asg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const asg = state.data.assignments.find((a) => a.id === btn.dataset.delAsg);
        if (!asg) return;
        openModal({
          title: 'Xác nhận xóa đợt giao bài',
          bodyHtml: `<p style="margin:0;">Thầy có chắc muốn xóa bài <strong>${escapeHtml(asg.title)}</strong> không?${asg.linkedPostId ? ' (Bài viết trên Bảng tin vẫn được giữ nguyên, chỉ gỡ phần bài tập liên kết.)' : ''}</p>`,
          footerHtml: `
            <button class="btn btn-secondary" id="mCancelDelAsg">Hủy</button>
            <button class="btn btn-danger-outline" id="mOkDelAsg">Xóa bài tập</button>
          `,
          onMount: (m) => {
            m.querySelector('#mCancelDelAsg').addEventListener('click', closeModal);
            m.querySelector('#mOkDelAsg').addEventListener('click', async () => {
              closeModal();
              try {
                await api.deleteAssignment(asg.id);
                showToast('Đã xóa đợt giao bài tập.', 'success');
                await refresh();
              } catch (err) {
                showToast(err.message, 'error');
              }
            });
          },
        });
      });
    });

    // Students tab events
    rootEl.querySelector('#btnNewStudent')?.addEventListener('click', () => openStudentModal(null));
    rootEl.querySelectorAll('[data-edit-stu]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const stu = state.data.students.find((s) => s.id === btn.dataset.editStu);
        if (stu) openStudentModal(stu);
      });
    });
    rootEl.querySelectorAll('[data-del-stu]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const stu = state.data.students.find((s) => s.id === btn.dataset.delStu);
        if (!stu) return;
        openModal({
          title: 'Xóa tài khoản học sinh',
          bodyHtml: `<p style="margin:0;">Xóa tài khoản <strong>@${escapeHtml(stu.username)} (${escapeHtml(stu.fullName)})</strong>?</p>`,
          footerHtml: `
            <button class="btn btn-secondary" id="mCancelDelS">Hủy</button>
            <button class="btn btn-danger-outline" id="mOkDelS">Xóa tài khoản</button>
          `,
          onMount: (m) => {
            m.querySelector('#mCancelDelS').addEventListener('click', closeModal);
            m.querySelector('#mOkDelS').addEventListener('click', async () => {
              closeModal();
              try {
                await api.deleteStudent(stu.id);
                showToast('Đã xóa tài khoản học sinh.', 'success');
                await refresh();
              } catch (err) {
                showToast(err.message, 'error');
              }
            });
          },
        });
      });
    });

    // Tuition tab events
    if (state.subTab === 'tuition') {
      bindTuitionAdminEvents({
        rootEl,
        students: state.data.students,
        classes: getKnownClasses(),
        tuition: state.data.tuition,
        state,
        uiHelpers,
        onSaveTuition: async (nextTuition, successMsg) => {
          try {
            const res = await api.saveTuition(nextTuition);
            state.data.tuition = res.tuition;
            if (successMsg) showToast(successMsg, 'success');
            render();
          } catch (err) {
            showToast(err.message || 'Không thể lưu dữ liệu học phí.', 'error');
          }
        },
        onRender: render,
      });
    }

    // Analytics tab events
    if (state.subTab === 'analytics') {
      bindAnalyticsAdminEvents({
        rootEl,
        students: state.data.students,
        modelsSummary: state.data.modelsSummary,
        analytics: state.data.analytics,
        state,
        uiHelpers,
        onRefresh: async () => {
          await refresh();
          showToast('Đã cập nhật dữ liệu thống kê mới nhất!', 'info');
        },
        onResetAnalytics: async () => {
          try {
            const res = await api.resetAnalytics();
            state.data.analytics = res.analytics;
            showToast('Đã đặt lại toàn bộ số liệu thống kê về 0.', 'success');
            render();
          } catch (err) {
            showToast(err.message || 'Không thể đặt lại thống kê.', 'error');
          }
        },
        onRender: render,
      });
    }

    // Tutoring (Học kèm) tab events
    if (state.subTab === 'tutoring') {
      bindTutoringAdminEvents({
        rootEl,
        tutoring: state.data.tutoring,
        state,
        uiHelpers,
        onSaveTutoring: async (nextTutoring, successMsg) => {
          try {
            const res = await api.saveTutoring(nextTutoring);
            state.data.tutoring = res.tutoring;
            if (successMsg) showToast(successMsg, 'success');
            render();
          } catch (err) {
            showToast(err.message || 'Không thể lưu dữ liệu học kèm.', 'error');
          }
        },
        onReRender: () => render(),
      });
    }

    // K12 Teaching Progress & KPI tab events
    if (state.subTab === 'k12-progress') {
      bindK12ProgressAdminEvents({
        rootEl,
        k12Progress: state.data.k12Progress,
        state,
        onSaveK12Progress: async (nextPayload, successMsg) => {
          try {
            const res = await api.saveK12Progress(nextPayload);
            state.data.k12Progress = res.k12Progress;
            if (successMsg) showToast(successMsg, 'success');
            render();
            return true;
          } catch (err) {
            showToast(err.message || 'Không thể lưu tiến độ Khối 12.', 'error');
            return false;
          }
        },
        onChangeView: () => render(),
        openModal,
        closeModal,
        showToast,
      });
    }

    // Notifications Manager tab events
    if (state.subTab === 'notifications') {
      bindNotificationsAdminEvents({
        rootEl,
        notifications: state.data.notifications || [],
        notificationSettings: state.data.notificationSettings || null,
        posts: state.data.posts || [],
        assignments: state.data.assignments || [],
        classes: getKnownClasses(),
        state,
        uiHelpers,
        render,
        refresh,
      });
    }

    // Submissions tab events
    rootEl.querySelector('#selSubFilterAsg')?.addEventListener('change', (e) => {
      state.subFilterAsg = e.target.value;
      render();
    });
    rootEl.querySelector('#inpSubSearch')?.addEventListener('input', (e) => {
      state.subSearch = e.target.value;
      render();
    });
    rootEl.querySelectorAll('[data-view-sub]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sub = state.data.submissions.find((s) => s.id === btn.dataset.viewSub);
        const asg = state.data.assignments.find((a) => a.id === sub?.assignmentId);
        await openAdminSubmissionReview(btn.dataset.viewSub, { asg });
      });
    });
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const comma = res.indexOf(',');
        resolve(comma >= 0 ? res.slice(comma + 1) : res);
      };
      reader.onerror = () => reject(new Error('Không thể đọc file vừa chọn.'));
      reader.readAsDataURL(file);
    });
  }

  function openSmartImportModal(initialMode = 'latex', options = null) {
    let mode = initialMode; // 'latex' | 'word' | 'pdf'
    let parsedResult = null; // { exam, warnings, sourceFormat }
    const onApplyExam = typeof options?.onApplyExam === 'function' ? options.onApplyExam : null;

    const renderBody = () => `
      <div class="import-mode-tabs">
        <button type="button" class="import-mode-btn ${mode === 'latex' ? 'active' : ''}" data-imp-mode="latex">
          LaTeX <span class="badge badge-p1">Chính</span>
        </button>
        <button type="button" class="import-mode-btn ${mode === 'word' ? 'active' : ''}" data-imp-mode="word">
          Word (.docx)
        </button>
        <button type="button" class="import-mode-btn ${mode === 'pdf' ? 'active' : ''}" data-imp-mode="pdf">
          PDF (.pdf)
        </button>
      </div>

      <div id="impPanelLatex" class="${mode === 'latex' ? '' : 'hidden'}">
        <div id="texDropzone" style="margin-bottom:10px;"></div>
        <div class="imp-tex-toolbar">
          <button
            type="button"
            class="imp-parse-icon-btn"
            id="btnRunParseTex"
            title="Phân tích mã LaTeX"
            aria-label="Phân tích mã LaTeX"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polygon points="6 4 20 12 6 20 6 4"/>
            </svg>
          </button>
        </div>
        <textarea id="texSourceArea" class="code-textarea" placeholder="Dán mã LaTeX có chứa \\begin{ex} ... \\end{ex} vào đây hoặc chọn file .tex..."></textarea>
      </div>

      <div id="impPanelWord" class="${mode === 'word' ? '' : 'hidden'}">
        <div class="import-tip">
          Hỗ trợ file <strong>Word (.docx)</strong> chứa công thức <strong>Microsoft Equation (OMML → tự chuyển LaTeX)</strong>
          và <strong>MathType</strong>. Tự nhận diện đáp án đúng qua chữ <u>gạch chân</u>, tô màu đỏ hoặc bảng đáp án cuối đề.
        </div>
        <div id="docxDropzone"></div>
      </div>

      <div id="impPanelPdf" class="${mode === 'pdf' ? '' : 'hidden'}">
        <div class="import-tip">
          Đọc mọi file <strong>PDF (.pdf)</strong> — kể cả đề xuất từ <strong>Word/MathType, LaTeX hoặc PDF ảnh scan</strong> — bằng <strong>Gemini Vision AI</strong>, tự chuyển sang mã LaTeX chuẩn và tự cắt hình vẽ sắc nét.
        </div>
        <div id="pdfDropzone"></div>
      </div>

      <div id="impStatusMsg" class="hidden" style="margin-top:12px;"></div>
      <div id="impPreviewBox" class="hidden" style="margin-top:14px;"></div>
    `;

    openModal({
      title: options?.title || 'Nạp đề thi vào ngân hàng (LaTeX / Word / PDF)',
      wide: true,
      bodyHtml: renderBody(),
      footerHtml: onApplyExam
        ? `
        <button class="btn btn-secondary" id="mCloseImp">Đóng</button>
        <button class="btn btn-primary hidden" id="mSaveParsedExam">${escapeHtml(options?.applyLabel || 'Nạp đè vào game này')}</button>
      `
        : `
        <button class="btn btn-secondary" id="mCloseImp">Đóng</button>
        <button class="btn btn-secondary hidden" id="mOpenParsedEditor">Mở trình tinh chỉnh để rà soát</button>
        <button class="btn btn-primary hidden" id="mSaveParsedExam">Lưu ngay vào ngân hàng</button>
      `,
      onMount: (m) => {
        const statusEl = m.querySelector('#impStatusMsg');
        const previewEl = m.querySelector('#impPreviewBox');
        const btnEditParsed = m.querySelector('#mOpenParsedEditor');
        const btnSaveParsed = m.querySelector('#mSaveParsedExam');

        function setStatus(html, type = 'info') {
          statusEl.className = `import-status ${type}`;
          statusEl.innerHTML = html;
          statusEl.classList.remove('hidden');
        }

        function showParsedPreview(res) {
          parsedResult = res;
          const ex = res.exam;
          const p1n = ex.part1?.length || 0;
          const p2n = ex.part2?.length || 0;
          const p3n = ex.part3?.length || 0;
          const p4n = ex.part4?.length || 0;
          const sampleQ = ex.part1?.[0] || ex.part2?.[0] || ex.part3?.[0] || ex.part4?.[0];
          const missingInfo = scanMissingImages(ex);
          const isPresOnly = Boolean(ex.presentationOnly);
          const startNumVal = Math.max(1, Math.floor(Number(ex.startQuestionNumber) || 1));
          const answerWarnRe = /(\\True|tạm đặt đáp án|chưa có đáp án|đáp án đúng|đáp số ngắn|chưa thấy đáp số|tạm đặt\s+[A0])/i;
          const visibleWarnings = (res.warnings || []).filter((w) => !(isPresOnly && answerWarnRe.test(String(w || ''))));

          previewEl.innerHTML = `
            <div class="import-preview-card">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap; margin-bottom:10px;">
                <div style="flex:1; min-width:220px;">
                  <label for="impExamTitleEdit" style="font-size:0.75rem; font-weight:700; color:var(--text-muted); display:block; margin-bottom:4px;">TÊN ĐỀ THI${onApplyExam ? '' : ' *'}</label>
                  <input id="impExamTitleEdit" class="input-control input-compact" value="${escapeAttr(ex.title || '')}" placeholder="Nhập tên đề thi..." ${onApplyExam ? '' : 'required'} />
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap; align-self:flex-end;">
                  <span class="badge badge-p1">Phần I: ${p1n} câu</span>
                  <span class="badge badge-p2">Phần II: ${p2n} câu</span>
                  <span class="badge badge-p3">Phần III: ${p3n} câu</span>
                  ${p4n > 0 ? `<span class="badge badge-neutral">Phần IV: ${p4n} câu</span>` : ''}
                  ${
                    res.latexSource
                      ? `<button type="button" class="btn btn-secondary btn-sm" id="btnCopyParsedLatex">Sao chép mã LaTeX</button>`
                      : ''
                  }
                </div>
              </div>

              <div class="imp-pres-bar">
                <label class="checkbox-pill" style="margin:0;">
                  <input type="checkbox" id="impPresentationOnly" ${isPresOnly ? 'checked' : ''} />
                  <span>Chỉ để trình chiếu</span>
                </label>
                <div id="impStartNumWrap" class="imp-start-num-wrap ${isPresOnly ? '' : 'hidden'}">
                  <span>STT bắt đầu của Câu 1:</span>
                  <input type="number" min="1" max="999" id="impStartNum" class="input-control input-compact" style="width:80px; text-align:center;" value="${startNumVal}" />
                </div>
              </div>

              ${
                missingInfo.uniqueNames.length > 0
                  ? `
                    <div class="ed-missing-banner is-compact">
                      <div class="ed-missing-banner-top">
                        <div>
                          <strong>⚠ Phát hiện ${missingInfo.uniqueNames.length} ảnh đang thiếu trong đề (\\includegraphics)</strong>
                          <p>Tải ảnh lên ngay tại đây để tự chèn trước khi lưu, hoặc bổ sung sau trong mục Tinh chỉnh đề.</p>
                        </div>
                        <button type="button" class="btn btn-primary btn-sm" id="btnImpBulkUploadImgs">Chọn nhiều ảnh tự khớp tên</button>
                      </div>
                      <div class="ed-missing-chips">
                        ${missingInfo.uniqueNames
                          .map(
                            (name) => `
                          <button type="button" class="ed-missing-chip" data-imp-fill-missing="${escapeAttr(name)}">
                            <span><strong>${escapeHtml(name)}</strong></span>
                            <span class="ed-missing-chip-act">Chọn ảnh</span>
                          </button>
                        `
                          )
                          .join('')}
                      </div>
                    </div>
                  `
                  : ''
              }

              ${
                visibleWarnings.length
                  ? `<div class="import-warn-box">
                      <strong>Lưu ý cần kiểm tra (${visibleWarnings.length}):</strong>
                      <ul>${visibleWarnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>
                    </div>`
                  : `<div style="font-size:0.83rem; color:var(--success); font-weight:600; margin-bottom:8px;">✓ Phân tích hoàn hảo — không có cảnh báo!</div>`
              }

              ${
                sampleQ
                  ? `<div class="import-sample-preview">
                      <div style="font-size:0.74rem; font-weight:700; color:var(--text-muted); margin-bottom:4px;">XEM TRƯỚC CÂU ĐẦU TIÊN (CÂU ${startNumVal}):</div>
                      <div style="font-size:0.88rem;">${sampleQ.stem}</div>
                    </div>`
                  : ''
              }
            </div>
          `;
          previewEl.classList.remove('hidden');
          if (btnEditParsed) btnEditParsed.classList.remove('hidden');
          if (btnSaveParsed) btnSaveParsed.classList.remove('hidden');
          previewEl.querySelector('#impPresentationOnly')?.addEventListener('change', (ev) => {
            const titleEl = previewEl.querySelector('#impExamTitleEdit');
            if (titleEl) res.exam.title = titleEl.value.trim();
            res.exam.presentationOnly = Boolean(ev.target.checked);
            if (!res.exam.presentationOnly) res.exam.startQuestionNumber = 1;
            showParsedPreview(res);
          });
          previewEl.querySelector('#impStartNum')?.addEventListener('input', (ev) => {
            res.exam.startQuestionNumber = Math.max(1, Math.floor(Number(ev.target.value) || 1));
          });
          previewEl.querySelector('#btnCopyParsedLatex')?.addEventListener('click', async () => {
            if (!res.latexSource) return;
            try {
              await navigator.clipboard.writeText(res.latexSource);
              showToast('Đã sao chép toàn bộ mã LaTeX (ex_test) vào bộ nhớ tạm!', 'success');
            } catch {
              showToast('Không thể sao chép tự động.', 'error');
            }
          });
          previewEl.querySelectorAll('[data-imp-fill-missing]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const targetName = btn.dataset.impFillMissing;
              const inp = document.createElement('input');
              inp.type = 'file';
              inp.accept = 'image/*';
              inp.onchange = async () => {
                const file = inp.files?.[0];
                if (!file) return;
                try {
                  const url = await readImageFileAsDataUrl(file);
                  const n = replaceMissingImageInExam(res.exam, targetName, url);
                  res.warnings = (res.warnings || []).filter((w) => !String(w).includes('\\includegraphics'));
                  showParsedPreview(res);
                  showToast(`Đã chèn ảnh "${targetName}" (${n} vị trí)!`, 'success');
                } catch (err) {
                  showToast(err.message || 'Không đọc được tệp ảnh.', 'error');
                }
              };
              inp.click();
            });
          });
          previewEl.querySelector('#btnImpBulkUploadImgs')?.addEventListener('click', () => {
            const inp = document.createElement('input');
            inp.type = 'file';
            inp.accept = 'image/*';
            inp.multiple = true;
            inp.onchange = async () => {
              const files = Array.from(inp.files || []);
              if (!files.length) return;
              const curMiss = scanMissingImages(res.exam);
              const byKey = new Map(curMiss.uniqueNames.map((n) => [normalizeImgKey(n), n]));
              let matched = 0;
              for (const f of files) {
                const target = byKey.get(normalizeImgKey(f.name));
                if (!target) continue;
                try {
                  const url = await readImageFileAsDataUrl(f);
                  if (replaceMissingImageInExam(res.exam, target, url) > 0) matched++;
                } catch {
                  // skip
                }
              }
              if (scanMissingImages(res.exam).uniqueNames.length === 0) {
                res.warnings = (res.warnings || []).filter((w) => !String(w).includes('\\includegraphics'));
              }
              showParsedPreview(res);
              showToast(
                matched > 0
                  ? `Đã khớp và chèn tự động ${matched} ảnh!`
                  : 'Chưa có ảnh nào trùng tên với ảnh đang thiếu. Hãy chọn từng chip tên ảnh bên dưới.',
                matched > 0 ? 'success' : 'warning'
              );
            };
            inp.click();
          });
          renderMath(previewEl);
          requestAnimationFrame(() => {
            previewEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        }

        // Switch import mode tabs
        m.querySelectorAll('[data-imp-mode]').forEach((btn) => {
          btn.addEventListener('click', () => {
            mode = btn.dataset.impMode;
            m.querySelectorAll('[data-imp-mode]').forEach((b) => b.classList.toggle('active', b === btn));
            m.querySelector('#impPanelLatex').classList.toggle('hidden', mode !== 'latex');
            m.querySelector('#impPanelWord').classList.toggle('hidden', mode !== 'word');
            m.querySelector('#impPanelPdf').classList.toggle('hidden', mode !== 'pdf');
          });
        });

        // === MODE 1: LATEX ex_test ===
        const texArea = m.querySelector('#texSourceArea');
        const texFileInp = m.querySelector('#inpTexFile');
        let lastTexFilename = '';

        async function resolvePendingTikzPdfs(res) {
          await resolveExamPendingTikzPdfs(
            res?.exam,
            res?.pendingTikzBatchPdf,
            res?.pendingTikzPdfs,
            (msg) => setStatus(msg, 'info')
          );
          if (res) {
            delete res.pendingTikzPdfs;
            delete res.pendingTikzBatchPdf;
          }
          return res;
        }

        async function parseTexNow() {
          const content = texArea.value.trim();
          if (!content) {
            setStatus('Vui lòng dán mã LaTeX (chứa môi trường <code>\\begin{ex}...\\end{ex}</code>) hoặc chọn file <code>.tex</code>.', 'error');
            return;
          }
          setStatus('Đang phân tích mã LaTeX ex_test & biên dịch hình vẽ TikZ...', 'info');
          try {
            const res = await api.parseExam({ format: 'latex', content, filename: lastTexFilename });
            await resolvePendingTikzPdfs(res);
            statusEl.classList.add('hidden');
            showParsedPreview(res);
          } catch (err) {
            setStatus(escapeHtml(err.message), 'error');
          }
        }

        mountAnimatedDropzone(m.querySelector('#texDropzone'), {
          inputId: 'inpTexFile',
          accept: '.tex,.txt',
          compact: true,
          idleTitle: 'Kéo thả file LaTeX (.tex) vào đây',
          dragTitle: 'Thả file .tex để phân tích ngay',
          subNote: '.tex / .txt',
          maxBytes: 10 * 1024 * 1024,
          onProcess: async (file) => {
            const text = await file.text();
            return { text, name: file.name };
          },
          onComplete: async ({ text, name }) => {
            lastTexFilename = name;
            texArea.value = text;
            await parseTexNow();
          },
          onError: (err) => setStatus(escapeHtml(err?.message || 'Không thể đọc file .tex.'), 'error'),
        });

        m.querySelector('#btnRunParseTex')?.addEventListener('click', parseTexNow);

        // === MODE 2: WORD (.docx) ===
        mountAnimatedDropzone(m.querySelector('#docxDropzone'), {
          inputId: 'inpDocxFile',
          accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          idleTitle: 'Kéo thả file Word (.docx) vào đây',
          dragTitle: 'Thả file Word để nạp đề',
          hintText: 'Mẹo MathType: Bấm "Toggle TeX" trong Word trước để công thức sắc nét 100%.',
          onProcess: async (file) => {
            if (!file.name.toLowerCase().endsWith('.docx')) {
              throw new Error('Hệ thống hỗ trợ file Word định dạng .docx (hãy Lưu dưới dạng .docx trong Word).');
            }
            statusEl.classList.add('hidden');
            const base64Data = await fileToBase64(file);
            const res = await api.parseExam({ format: 'docx', base64Data, filename: file.name });
            await resolvePendingTikzPdfs(res);
            return res;
          },
          onComplete: (res) => {
            statusEl.classList.add('hidden');
            showParsedPreview(res);
          },
          onError: (err) => {
            setStatus(escapeHtml(err?.message || 'Không thể đọc file Word.'), 'error');
          },
        });

        // === MODE 3: PDF (.pdf) via Gemini Vision AI ===
        m.querySelector('#btnImpOpenAiSettings')?.addEventListener('click', () => {
          uiHelpers.openAiSettingsModal?.();
        });

        mountAnimatedDropzone(m.querySelector('#pdfDropzone'), {
          inputId: 'inpPdfFile',
          accept: '.pdf,application/pdf',
          idleTitle: 'Kéo thả file PDF (.pdf) vào đây',
          dragTitle: 'Thả file PDF để Gemini AI đọc đề',
          subNote: '.pdf (tối đa 24 MB)',
          hintText: '',
          maxBytes: 24 * 1024 * 1024,
          onProcess: async (file) => {
            if (!file.name.toLowerCase().endsWith('.pdf')) {
              throw new Error('Vui lòng chọn file định dạng .pdf.');
            }
            setStatus('Đang đọc file PDF & chuyển công thức sang LaTeX bằng Gemini Vision AI (10–25 giây)...', 'info');
            const base64Data = await fileToBase64(file);
            const res = await api.parseExam({ format: 'pdf_base64', base64Data, filename: file.name });
            if (res?.exam && Array.isArray(res.pendingPdfFigures) && res.pendingPdfFigures.length > 0) {
              setStatus(`Đang cắt ảnh độ nét cao cho ${res.pendingPdfFigures.length} hình vẽ trong PDF...`, 'info');
              const figMap = await cropPdfFiguresFromFile(file, res.pendingPdfFigures);
              replaceTokensInExamOrDeck(res.exam, figMap);
            }
            await resolvePendingTikzPdfs(res);
            return res;
          },
          onComplete: (res) => {
            statusEl.classList.add('hidden');
            showParsedPreview(res);
          },
          onError: (err) => {
            const msg = escapeHtml(err?.message || 'Không thể đọc file PDF.');
            if (err?.code === 'MISSING_GEMINI_KEY') {
              setStatus(
                `${msg} <button type="button" class="btn btn-primary btn-sm" id="btnErrOpenAi" style="margin-left:8px;">Cài đặt Gemini AI ngay</button>`,
                'error'
              );
              statusEl.querySelector('#btnErrOpenAi')?.addEventListener('click', () => {
                uiHelpers.openAiSettingsModal?.();
              });
            } else {
              setStatus(msg, 'error');
            }
          },
        });

        // === FOOTER ACTIONS ===
        m.querySelector('#mCloseImp').addEventListener('click', closeModal);

        const syncImportMeta = () => {
          if (!parsedResult?.exam) return;
          const titleEl = m.querySelector('#impExamTitleEdit');
          if (titleEl) parsedResult.exam.title = titleEl.value.trim();
          const presChk = m.querySelector('#impPresentationOnly');
          if (presChk) parsedResult.exam.presentationOnly = Boolean(presChk.checked);
          const startInp = m.querySelector('#impStartNum');
          parsedResult.exam.startQuestionNumber = parsedResult.exam.presentationOnly
            ? Math.max(1, Math.floor(Number(startInp?.value || parsedResult.exam.startQuestionNumber) || 1))
            : 1;
        };

        btnEditParsed?.addEventListener('click', () => {
          if (!parsedResult?.exam) return;
          syncImportMeta();
          state.editingExam = { ...parsedResult.exam, part4: parsedResult.exam.part4 || [], id: null };
          state.editorPartTab =
            state.editingExam.part1.length > 0
              ? 'part1'
              : state.editingExam.part2.length > 0
                ? 'part2'
                : state.editingExam.part3.length > 0
                  ? 'part3'
                  : state.editingExam.part4.length > 0
                    ? 'part4'
                    : 'part1';
          closeModal();
          render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        btnSaveParsed?.addEventListener('click', async () => {
          if (!parsedResult?.exam || btnSaveParsed.disabled) return;
          syncImportMeta();
          const ex = parsedResult.exam;
          if (onApplyExam) {
            const totalQ =
              (ex.part1?.length || 0) +
              (ex.part2?.length || 0) +
              (ex.part3?.length || 0);
            let progWrap = m.querySelector('#impSaveProgressWrap');
            if (!progWrap) {
              progWrap = document.createElement('div');
              progWrap.id = 'impSaveProgressWrap';
              progWrap.style.marginTop = '12px';
              previewEl.insertAdjacentElement('afterend', progWrap);
            }
            const prog = createSaveProgressBar(progWrap);
            const closeBtn = m.querySelector('#mCloseImp');
            const origLabel = btnSaveParsed.textContent;
            btnSaveParsed.disabled = true;
            btnSaveParsed.textContent = 'Đang nạp...';
            if (closeBtn) closeBtn.disabled = true;

            prog.start([
              { at: 0, text: `Đang chuyển đổi ${totalQ} câu hỏi (Phần I, II, III)...` },
              { at: 55, text: 'Đang nạp bộ câu hỏi & hình vẽ vào game...' },
            ]);
            progWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

            try {
              const ok = await onApplyExam(ex, { setStatus, closeModal, prog });
              if (ok === false) {
                prog.fail('Không thể nạp đề này vào game.');
                btnSaveParsed.disabled = false;
                btnSaveParsed.textContent = origLabel;
                if (closeBtn) closeBtn.disabled = false;
                return;
              }
              await prog.finish(`✓ Đã nạp thành công ${totalQ} câu hỏi vào game!`);
              closeModal();
            } catch (err) {
              const errMsg = err?.message || 'Nạp đề vào game thất bại. Vui lòng thử lại.';
              prog.fail(errMsg);
              setStatus(escapeHtml(errMsg), 'error');
              btnSaveParsed.disabled = false;
              btnSaveParsed.textContent = origLabel;
              if (closeBtn) closeBtn.disabled = false;
            }
            return;
          }
          if (!ex.title || !ex.title.trim()) {
            showToast('Vui lòng nhập tên đề thi trước khi lưu.', 'error');
            const titleEl = m.querySelector('#impExamTitleEdit');
            if (titleEl) {
              titleEl.focus();
              titleEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
          }
          const totalQ =
            (ex.part1?.length || 0) +
            (ex.part2?.length || 0) +
            (ex.part3?.length || 0) +
            (ex.part4?.length || 0);
          let progWrap = m.querySelector('#impSaveProgressWrap');
          if (!progWrap) {
            progWrap = document.createElement('div');
            progWrap.id = 'impSaveProgressWrap';
            progWrap.style.marginTop = '12px';
            previewEl.insertAdjacentElement('afterend', progWrap);
          }
          const prog = createSaveProgressBar(progWrap);
          const closeBtn = m.querySelector('#mCloseImp');
          btnSaveParsed.disabled = true;
          btnSaveParsed.textContent = 'Đang lưu...';
          if (btnEditParsed) btnEditParsed.disabled = true;
          if (closeBtn) closeBtn.disabled = true;

          prog.start([
            { at: 0, text: `Đang kiểm tra & đóng gói đề "${ex.title}" (${totalQ} câu)...` },
            { at: 28, text: 'Đang tải lên & đồng bộ dữ liệu, hình vẽ vào hệ thống...' },
            { at: 66, text: 'Đang lưu vào ngân hàng đề thi...' },
          ]);
          progWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

          try {
            const createRes = await api.createExams(ex);
            const savedExam = createRes?.exams?.[0] || null;
            if (savedExam && (createRes?.pendingTikzBatchPdf || createRes?.pendingTikzPdfs)) {
              prog.setStage(78, 'Đang dựng ảnh độ nét cao cho hình vẽ TikZ...');
              const resolved = await resolveExamPendingTikzPdfs(
                savedExam,
                createRes.pendingTikzBatchPdf,
                createRes.pendingTikzPdfs
              );
              if (resolved) {
                prog.setStage(88, 'Đang đồng bộ ảnh hình vẽ vào ngân hàng...');
                await api.updateExam(savedExam.id, { ...savedExam, _skipLatexCompile: true });
              }
            }
            prog.setStage(94, 'Đang làm mới danh sách ngân hàng đề...');
            await refresh();
            await prog.finish(`✓ Đã lưu thành công "${ex.title}" vào ngân hàng!`);
            closeModal();
            showToast(`Đã nạp thành công đề "${ex.title}" vào ngân hàng!`, 'success');
          } catch (err) {
            prog.fail(err?.message || 'Lưu đề thất bại. Vui lòng thử lại.');
            setStatus(escapeHtml(err.message), 'error');
            btnSaveParsed.disabled = false;
            btnSaveParsed.textContent = 'Lưu ngay vào ngân hàng';
            if (btnEditParsed) btnEditParsed.disabled = false;
            if (closeBtn) closeBtn.disabled = false;
          }
        });
      },
    });
  }

  return {
    init: refresh,
    getExams: () => state.data.exams || [],
    openSmartImportModal,
    openNotificationTarget: async (ntf) => {
      examRunner.cleanup();
      state.editingExam = null;
      state.inRunner = false;
      state.subTab = 'assignments';
      await refresh();
      const asgId = ntf?.linkedAssignmentId || '';
      if (asgId) {
        openAssignmentSubmissionsModal(asgId);
      }
    },
    goHome: () => {
      examRunner.cleanup();
      state.editingExam = null;
      state.inRunner = false;
      state.subTab = 'feed';
      refresh();
    },
  };
}
