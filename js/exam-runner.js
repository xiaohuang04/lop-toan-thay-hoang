import {
  escapeHtml,
  escapeAttr,
  sanitizeMathHtml,
  formatScoreVN,
  formatTime,
  formatDateTimeVN,
  formatShortAnswerSlots,
  prepareExamInstance,
  gradeExam,
} from './exam-engine.js?v=20261219b';
import { api } from './api.js?v=20261219b';
import { renderFlipClockHtml, updateFlipClock } from './ux-effects.js?v=20261125l';
import {
  EXAM_THEMES,
  normalizeExamTheme,
  getExamThemeMeta,
  syncExamBodyTheme,
  hasCustomTfIcons,
  renderExamThemeIcon,
  renderExamCornerArt,
  renderExamCardCharm,
  renderExamPartCharm,
  renderExamMcqBadge,
  renderExamTfBtnContent,
  renderExamPart2Legend,
  renderExamPageBackdrop,
  renderExamMarginAmbience,
} from './exam-themes.js?v=20261221e';

export function createExamRunner({ rootEl, uiHelpers }) {
  const { showToast, openModal, closeModal, renderMath, setHeaderStatus } = uiHelpers;

  let timerId = null;
  let strictHandlers = null;
  let violationModalOpen = false;
  let enteredFullscreenOnce = false;
  let lastKeepAliveMs = 0;
  let isSubmitting = false;
  let draftSaveTimer = null;
  let draftSaveDirty = false;
  let draftSaving = false;
  let draftUnloadHandler = null;
  let lastDraftSavedAt = '';

  const KEEP_ALIVE_INTERVAL_MS = 5 * 60 * 1000;
  const DRAFT_LS_PREFIX = 'edulab_asg_draft_v1_';

  function isOutsideCronWindowVN(nowMs = Date.now()) {
    const vn = new Date(nowMs + 7 * 3600000);
    const minsOfDay = vn.getUTCHours() * 60 + vn.getUTCMinutes();
    // External cron-job.org covers 06:40 - 23:50 (UTC+7).
    // Overlap by 5 mins on each edge (23:45 - 06:45) so Render never sleeps during handoff.
    return minsOfDay >= 23 * 60 + 45 || minsOfDay < 6 * 60 + 45;
  }

  function maybeSendAfterHoursKeepAlive() {
    if (state.mode !== 'taking' || state.isPreview) return;
    const now = Date.now();
    if (!isOutsideCronWindowVN(now)) return;
    if (now - lastKeepAliveMs < KEEP_ALIVE_INTERVAL_MS) return;
    lastKeepAliveMs = now;
    fetch('/api/health', { method: 'GET', cache: 'no-store' }).catch(() => {});
  }

  const state = {
    mode: 'idle', // 'taking' | 'review'
    exam: null,
    assignment: null,
    studentName: '',
    studentClass: '',
    isPreview: false,
    strictTestMode: false,
    violations: 0,
    shuffle: false,
    timedMode: true,
    answers: { part1: {}, part2: {}, part3: {}, part4Image: '', part4Images: [] },
    flagged: new Set(),
    filter: 'all',
    secondsLeft: 0,
    initialDurationSeconds: 0,
    warned5Min: false,
    elapsedSeconds: 0,
    result: null,
    submissionId: '',
    canRegradeEssay: false,
    showSolutions: true,
    onSubmitPersist: null,
    onSaveDraft: null,
    onExit: null,
    onRetry: null,
    studentId: '',
    themeOverride: null,
    themeMuted: false,
  };

  function canQuickSwitchTheme() {
    const h = window.location.hostname;
    return Boolean(state.isPreview || h === 'localhost' || h === '127.0.0.1');
  }

  function compressEssayImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type?.startsWith('image/')) {
        reject(new Error('Vui lòng chọn đúng tệp ảnh (JPG, PNG, WEBP).'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh này.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Ảnh bị lỗi hoặc không được trình duyệt hỗ trợ.'));
        img.onload = () => {
          const maxDim = 1480;
          let w = img.naturalWidth || img.width || 1200;
          let h = img.naturalHeight || img.height || 1200;
          if (w > maxDim || h > maxDim) {
            const scale = maxDim / Math.max(w, h);
            w = Math.max(1, Math.round(w * scale));
            h = Math.max(1, Math.round(h * scale));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  let aiWaitTimerId = null;
  function showAiGradingOverlay(titleText = 'Đang chấm Phần IV (Tự luận) bằng AI...') {
    hideAiGradingOverlay();
    let secs = 0;
    const ov = document.createElement('div');
    ov.id = 'aiEssayGradingOverlay';
    ov.className = 'ai-grade-overlay';
    ov.innerHTML = `
      <div class="ai-grade-card">
        <div class="ai-grade-spinner" aria-hidden="true"></div>
        <h3>${escapeHtml(titleText)}</h3>
        <p>Hệ thống đang đọc ảnh bài làm và chấm điểm chi tiết theo % hướng giải (ưu tiên <strong>Gemini 4 Hydrogen</strong>). Vui lòng đợi trong giây lát, không đóng trang.</p>
        <div class="ai-grade-elapsed">Thời gian chờ: <strong id="aiGradeSec">0s</strong></div>
      </div>
    `;
    document.body.appendChild(ov);
    aiWaitTimerId = setInterval(() => {
      secs += 1;
      const el = document.getElementById('aiGradeSec');
      if (el) el.textContent = `${secs}s`;
    }, 1000);
  }

  function hideAiGradingOverlay() {
    if (aiWaitTimerId) {
      clearInterval(aiWaitTimerId);
      aiWaitTimerId = null;
    }
    document.getElementById('aiEssayGradingOverlay')?.remove();
  }

  function openEssayImageLightbox(srcUrl) {
    if (!srcUrl) return;
    openModal({
      title: 'Ảnh bài làm Phần IV (Tự luận)',
      wide: true,
      bodyHtml: `<div style="text-align:center; max-height:76vh; overflow:auto;"><img src="${escapeAttr(srcUrl)}" alt="Ảnh bài làm tự luận" style="max-width:100%; height:auto; border-radius:12px; box-shadow:0 6px 24px rgba(15,23,42,0.14);" /></div>`,
      footerHtml: `<button type="button" class="btn btn-primary" id="btnCloseEssayZoom">Đóng</button>`,
      onMount: (m) => m.querySelector('#btnCloseEssayZoom')?.addEventListener('click', closeModal),
    });
  }

  function getDraftStorageKey() {
    const asgId = state.assignment?.id || '';
    const stuKey = state.studentId || state.studentName || '';
    return asgId ? `${DRAFT_LS_PREFIX}${asgId}_${stuKey}` : '';
  }

  function clearLocalDraft() {
    const k = getDraftStorageKey();
    if (!k) return;
    try {
      localStorage.removeItem(k);
    } catch {}
  }

  function readLocalDraft() {
    const k = getDraftStorageKey();
    if (!k) return null;
    try {
      const raw = localStorage.getItem(k);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }

  function getPart4Images(ans = state.answers) {
    if (!ans || typeof ans !== 'object') return [];
    if (Array.isArray(ans.part4Images) && ans.part4Images.length > 0) {
      return ans.part4Images.filter((u) => typeof u === 'string' && u.trim()).slice(0, 2);
    }
    if (typeof ans.part4Image === 'string' && ans.part4Image.trim()) {
      return [ans.part4Image.trim()];
    }
    return [];
  }

  function setPart4Images(imgs) {
    const clean = (Array.isArray(imgs) ? imgs : [])
      .filter((u) => typeof u === 'string' && u.trim())
      .slice(0, 2);
    state.answers.part4Images = clean;
    state.answers.part4Image = clean[0] || '';
  }

  function buildDraftPayload() {
    const { done, total } = countAnswered();
    const p4Imgs = getPart4Images(state.answers);
    return {
      answers: {
        part1: { ...(state.answers.part1 || {}) },
        part2: JSON.parse(JSON.stringify(state.answers.part2 || {})),
        part3: { ...(state.answers.part3 || {}) },
        part4Image: p4Imgs[0] || '',
        part4Images: p4Imgs,
      },
      flagged: Array.from(state.flagged || []),
      answeredCount: done,
      totalCount: total,
      elapsedSeconds: state.elapsedSeconds || 0,
      examSnapshot: state.shuffle ? state.exam : null,
      updatedAt: new Date().toISOString(),
    };
  }

  function updateDraftStatusUi(statusText, statusCls = '') {
    const el = rootEl.querySelector('#draftSaveStatus');
    if (!el) return;
    el.className = `draft-save-status ${statusCls}`.trim();
    el.textContent = statusText;
  }

  function formatShortClockHHMM(isoStr) {
    try {
      const d = isoStr ? new Date(isoStr) : new Date();
      if (Number.isNaN(d.getTime())) return '';
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      return `${hh}:${mm}`;
    } catch {
      return '';
    }
  }

  function persistLocalDraftNow() {
    if (state.timedMode || state.isPreview || !state.assignment?.id) return null;
    const payload = buildDraftPayload();
    const k = getDraftStorageKey();
    if (k) {
      try {
        localStorage.setItem(k, JSON.stringify(payload));
      } catch {}
    }
    return payload;
  }

  async function flushDraftSave({ silent = true } = {}) {
    if (draftSaveTimer) {
      clearTimeout(draftSaveTimer);
      draftSaveTimer = null;
    }
    if (state.mode !== 'taking' || state.timedMode || state.isPreview || typeof state.onSaveDraft !== 'function') {
      return true;
    }
    const payload = persistLocalDraftNow();
    if (!payload) return true;
    draftSaveDirty = false;
    draftSaving = true;
    updateDraftStatusUi('Đang lưu tiến độ...', 'is-saving');
    try {
      const res = await state.onSaveDraft(payload);
      lastDraftSavedAt = res?.draft?.updatedAt || payload.updatedAt;
      const hm = formatShortClockHHMM(lastDraftSavedAt);
      updateDraftStatusUi(hm ? `✓ Đã tự động lưu lúc ${hm}` : '✓ Đã tự động lưu', 'is-saved');
      return true;
    } catch {
      draftSaveDirty = true;
      updateDraftStatusUi('Đã lưu tạm trên máy (đang chờ đồng bộ)', 'is-warn');
      if (!silent) {
        showToast('Chưa đồng bộ được lên máy chủ, tiến độ đã được lưu tạm trên thiết bị này.', 'warning');
      }
      return false;
    } finally {
      draftSaving = false;
    }
  }

  function scheduleDraftAutoSave() {
    if (state.mode !== 'taking' || state.timedMode || state.isPreview || typeof state.onSaveDraft !== 'function') {
      return;
    }
    persistLocalDraftNow();
    draftSaveDirty = true;
    updateDraftStatusUi('Đang lưu tiến độ...', 'is-saving');
    if (draftSaveTimer) clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(() => {
      draftSaveTimer = null;
      flushDraftSave({ silent: true });
    }, 650);
  }

  function teardownDraftAutoSave() {
    if (draftSaveTimer) {
      clearTimeout(draftSaveTimer);
      draftSaveTimer = null;
    }
    if (draftUnloadHandler) {
      window.removeEventListener('beforeunload', draftUnloadHandler);
      window.removeEventListener('pagehide', draftUnloadHandler);
      draftUnloadHandler = null;
    }
    draftSaveDirty = false;
    draftSaving = false;
  }

  function setupDraftUnloadGuard() {
    teardownDraftAutoSave();
    if (state.timedMode || state.isPreview || !state.assignment?.id) return;
    draftUnloadHandler = () => {
      if (state.mode !== 'taking' || state.timedMode || state.isPreview) return;
      const payload = persistLocalDraftNow();
      if (!payload || !draftSaveDirty) return;
      try {
        const token = localStorage.getItem('edulab_2025_auth_token') || '';
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        fetch(`/api/student/assignments/${encodeURIComponent(state.assignment.id)}/draft`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
          keepalive: true,
        }).catch(() => {});
      } catch {}
    };
    window.addEventListener('beforeunload', draftUnloadHandler);
    window.addEventListener('pagehide', draftUnloadHandler);
  }

  let banner5MinTimerId = null;

  function dismiss5MinBanner() {
    if (banner5MinTimerId) {
      clearTimeout(banner5MinTimerId);
      banner5MinTimerId = null;
    }
    const existing = document.getElementById('exam5MinBanner');
    if (existing) {
      existing.classList.remove('is-show');
      setTimeout(() => existing.remove(), 260);
    }
  }

  function show5MinWarningBanner() {
    dismiss5MinBanner();
    const { done, total } = countAnswered();
    const unanswered = Math.max(0, total - done);

    const el = document.createElement('div');
    el.id = 'exam5MinBanner';
    el.className = 'exam-5min-banner';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `
      <div class="exam-5min-icon" aria-hidden="true">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>
        </svg>
      </div>
      <div class="exam-5min-body">
        <div class="exam-5min-title">Còn 5 phút làm bài</div>
        <div class="exam-5min-sub">
          ${
            unanswered > 0
              ? `Còn <strong>${unanswered} câu</strong> chưa hoàn thành.`
              : 'Bạn đã làm đủ các câu — hãy kiểm tra lại trước khi nộp.'
          }
        </div>
      </div>
      <button type="button" class="exam-5min-close" id="btn5MinClose" aria-label="Đóng thông báo">×</button>
      <div class="exam-5min-bar"><span class="exam-5min-bar-fill"></span></div>
    `;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-show'));

    el.querySelector('#btn5MinClose')?.addEventListener('click', dismiss5MinBanner);
    banner5MinTimerId = setTimeout(dismiss5MinBanner, 5000);
  }

  function clearTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    dismiss5MinBanner();
  }

  function teardownStrictMode(exitFs = true) {
    document.body.classList.remove('test-lock-active');
    violationModalOpen = false;
    enteredFullscreenOnce = false;
    if (strictHandlers) {
      document.removeEventListener('fullscreenchange', strictHandlers.onFsChange);
      document.removeEventListener('visibilitychange', strictHandlers.onVisChange);
      window.removeEventListener('beforeunload', strictHandlers.onBeforeUnload);
      strictHandlers = null;
    }
    if (exitFs && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function handleStrictViolation(reasonText) {
    if (state.mode !== 'taking' || !state.strictTestMode) return;
    if (violationModalOpen) return;

    state.violations++;
    if (state.violations >= 2) {
      showToast('Bạn đã thoát chế độ toàn màn hình quá số lần cho phép — Hệ thống tự động nộp bài!', 'error');
      finalizeSubmission();
      return;
    }

    violationModalOpen = true;
    openModal({
      title: 'CẢNH BÁO: Thoát chế độ kiểm tra = NỘP BÀI!',
      dismissible: false,
      bodyHtml: `
        <p style="margin-top:0; color:var(--danger); font-weight:700;">
          ${escapeHtml(reasonText)}
        </p>
        <p style="margin-bottom:0; font-size:0.9rem;">
          Trong chế độ <strong>Bài kiểm tra</strong>, học sinh không được phép thoát toàn màn hình hoặc chuyển sang cửa sổ khác.
          Nếu thoát ra (hoặc vi phạm thêm 1 lần nữa), hệ thống sẽ <strong>TỰ ĐỘNG NỘP BÀI NGAY LẬP TỨC</strong>!
        </p>
      `,
      footerHtml: `
        <button class="btn btn-danger-outline" id="btnStrictExitSubmit">Thoát &amp; Nộp bài ngay</button>
        <button class="btn btn-primary" id="btnStrictResumeFs">Quay lại toàn màn hình (Làm tiếp)</button>
      `,
      onMount: (m) => {
        m.querySelector('#btnStrictExitSubmit').addEventListener('click', () => {
          violationModalOpen = false;
          closeModal();
          finalizeSubmission();
        });
        m.querySelector('#btnStrictResumeFs').addEventListener('click', () => {
          violationModalOpen = false;
          closeModal();
          if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
          }
        });
      },
    });
  }

  function setupStrictMode() {
    teardownStrictMode(false);
    document.body.classList.add('test-lock-active');
    enteredFullscreenOnce = Boolean(document.fullscreenElement);

    const onFsChange = () => {
      if (state.mode !== 'taking' || !state.strictTestMode) return;
      if (document.fullscreenElement) {
        enteredFullscreenOnce = true;
        return;
      }
      if (enteredFullscreenOnce) {
        handleStrictViolation('Bạn vừa thoát khỏi chế độ toàn màn hình!');
      }
    };

    const onVisChange = () => {
      if (state.mode !== 'taking' || !state.strictTestMode) return;
      if (document.hidden) {
        handleStrictViolation('Bạn vừa rời khỏi trang làm bài / chuyển sang tab khác!');
      }
    };

    const onBeforeUnload = (e) => {
      if (state.mode === 'taking' && state.strictTestMode) {
        e.preventDefault();
        e.returnValue = 'Thoát khỏi trang sẽ làm gián đoạn bài kiểm tra!';
      }
    };

    strictHandlers = { onFsChange, onVisChange, onBeforeUnload };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('visibilitychange', onVisChange);
    window.addEventListener('beforeunload', onBeforeUnload);
  }

  const BACK_ICON_SVG = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="19" y1="12" x2="5" y2="12"/>
      <polyline points="12 19 5 12 12 5"/>
    </svg>
  `;

  function countAnswered() {
    const ex = state.exam;
    if (!ex) return { done: 0, total: 0, totalAll: 0 };
    let done = 0;
    (ex.part1 || []).forEach((q) => {
      if (state.answers.part1[q.id]) done++;
    });
    (ex.part2 || []).forEach((q) => {
      const m = state.answers.part2[q.id] || {};
      if (Object.keys(m).length === 4) done++;
    });
    (ex.part3 || []).forEach((q) => {
      if ((state.answers.part3[q.id] || '').trim() !== '') done++;
    });
    const total = (ex.part1?.length || 0) + (ex.part2?.length || 0) + (ex.part3?.length || 0);
    const totalAll = total + (ex.part4?.length || 0);
    return { done, total, totalAll };
  }

  function getPart2AnswerCount(qId) {
    return Object.keys(state.answers.part2[qId] || {}).length;
  }

  function startTaking({
    exam,
    assignment = null,
    studentId = '',
    studentName = 'Thí sinh',
    studentClass = '',
    isPreview = false,
    strictTestMode = false,
    shuffle = false,
    timedMode = true,
    durationMinutes = null,
    initialDraft = null,
    onSaveDraft = null,
    onSubmitPersist = null,
    onExit = null,
  }) {
    clearTimer();
    teardownStrictMode(false);
    teardownDraftAutoSave();
    state.mode = 'taking';
    state.assignment = assignment;
    state.studentId = studentId || '';
    state.studentName = studentName;
    state.studentClass = studentClass;
    state.isPreview = isPreview;
    state.themeOverride = null;
    state.themeMuted = false;
    state.strictTestMode = Boolean(strictTestMode && !isPreview);
    state.violations = 0;
    state.shuffle = shuffle;
    state.timedMode = Boolean(timedMode);
    state.onSaveDraft = !state.timedMode && !isPreview ? onSaveDraft : null;

    // Pick newest draft between server draft & local backup for untimed homework
    let activeDraft = null;
    if (!state.timedMode && !isPreview) {
      const localDraft = readLocalDraft();
      const srvTime = initialDraft?.updatedAt ? Date.parse(initialDraft.updatedAt) || 0 : 0;
      const locTime = localDraft?.updatedAt ? Date.parse(localDraft.updatedAt) || 0 : 0;
      if (initialDraft && localDraft) {
        activeDraft = locTime > srvTime ? localDraft : initialDraft;
      } else {
        activeDraft = initialDraft || localDraft || null;
      }
    }

    if (activeDraft?.examSnapshot && typeof activeDraft.examSnapshot === 'object' && state.shuffle) {
      state.exam = activeDraft.examSnapshot;
    } else {
      state.exam = prepareExamInstance(exam, { shuffle });
    }

    const restoredP4Imgs = getPart4Images(activeDraft?.answers);
    state.answers = {
      part1: { ...(activeDraft?.answers?.part1 || {}) },
      part2: JSON.parse(JSON.stringify(activeDraft?.answers?.part2 || {})),
      part3: { ...(activeDraft?.answers?.part3 || {}) },
      part4Image: restoredP4Imgs[0] || '',
      part4Images: restoredP4Imgs,
    };
    state.submissionId = '';
    state.canRegradeEssay = false;
    state.flagged = new Set(Array.isArray(activeDraft?.flagged) ? activeDraft.flagged : []);
    state.filter = 'all';
    state.result = null;
    state.showSolutions = true;
    state.elapsedSeconds = Math.max(0, Number(activeDraft?.elapsedSeconds || 0));
    lastDraftSavedAt = activeDraft?.updatedAt || '';
    const mins = Number(durationMinutes) || Number(assignment?.durationMinutes) || Number(state.exam.durationMinutes) || 45;
    state.secondsLeft = mins * 60;
    state.initialDurationSeconds = mins * 60;
    state.warned5Min = false;
    state.onSubmitPersist = onSubmitPersist;
    state.onExit = onExit;
    state.onRetry = null;
    lastKeepAliveMs = Date.now();
    isSubmitting = false;

    setHeaderStatus('');
    if (state.strictTestMode) {
      setupStrictMode();
    }
    if (!state.timedMode && !isPreview) {
      setupDraftUnloadGuard();
    }

    timerId = setInterval(() => {
      state.elapsedSeconds++;
      maybeSendAfterHoursKeepAlive();
      if (state.timedMode) {
        state.secondsLeft--;
        updateTimerDom();
        if (
          !state.warned5Min &&
          state.initialDurationSeconds > 300 &&
          state.secondsLeft <= 300 &&
          state.secondsLeft > 0
        ) {
          state.warned5Min = true;
          show5MinWarningBanner();
        }
        if (state.secondsLeft <= 0) {
          clearTimer();
          showToast('Đã hết thời gian làm bài! Hệ thống tự động nộp bài.', 'error');
          finalizeSubmission();
        }
      }
    }, 1000);

    render(false);
    if (activeDraft) {
      const { done, total } = countAnswered();
      if (done > 0) {
        showToast(`Đã khôi phục tiến độ đang làm dở (${done}/${total} câu).`, 'info');
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openReview({
    exam,
    answers,
    result = null,
    submissionId = '',
    canRegradeEssay = false,
    studentName = 'Thí sinh',
    studentClass = '',
    elapsedSeconds = 0,
    assignment = null,
    onExit = null,
    onRetry = null,
  }) {
    clearTimer();
    state.mode = 'review';
    state.exam = exam;
    state.assignment = assignment;
    state.studentName = studentName;
    state.studentClass = studentClass;
    state.submissionId = submissionId || '';
    state.canRegradeEssay = Boolean(canRegradeEssay);
    state.themeOverride = null;
    state.themeMuted = false;
    const revP4Imgs = getPart4Images(answers);
    state.answers = answers
      ? { ...answers, part4Image: revP4Imgs[0] || '', part4Images: revP4Imgs }
      : { part1: {}, part2: {}, part3: {}, part4Image: '', part4Images: [] };
    state.result = result && result.part1 ? result : gradeExam(exam, state.answers);
    state.elapsedSeconds = elapsedSeconds || 0;
    state.filter = 'all';
    state.showSolutions = true;
    state.onExit = onExit;
    state.onRetry = onRetry;

    setHeaderStatus('');
    render(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateTimerDom() {
    const clockEl = rootEl.querySelector('#examClock');
    const secVal = state.timedMode ? state.secondsLeft : state.elapsedSeconds;
    const isWarn = Boolean(state.timedMode && state.secondsLeft <= 300);
    if (clockEl) {
      updateFlipClock(clockEl, secVal, { warnUnder: state.timedMode ? 300 : 0 });
    }
    const timerCard = rootEl.querySelector('.timer-card');
    if (timerCard) timerCard.classList.toggle('is-warn', isWarn);
    const floatValEl = rootEl.querySelector('#examFloatTimerVal');
    const floatBtn = rootEl.querySelector('#examFloatTimer');
    if (floatValEl) floatValEl.textContent = formatTime(secVal);
    if (floatBtn) floatBtn.classList.toggle('is-warn', isWarn);
  }

  function render(isReview) {
    const ex = state.exam;
    const { done, total, totalAll } = countAnswered();
    const res = state.result;
    const startNum = Math.max(1, Math.floor(Number(ex.startQuestionNumber) || 1));

    const p1ResultMap = new Map(res ? res.part1.details.map((d) => [d.id, d]) : []);
    const p2ResultMap = new Map(res ? res.part2.details.map((d) => [d.id, d]) : []);
    const p3ResultMap = new Map(res ? res.part3.details.map((d) => [d.id, d]) : []);
    const p4ResultMap = new Map(res?.part4?.details ? res.part4.details.map((d) => [d.id, d]) : []);

    const p4List = Array.isArray(ex.part4) ? ex.part4 : [];
    const showP1 = state.filter === 'all' || state.filter === 'part1' || state.filter === 'flagged';
    const showP2 = state.filter === 'all' || state.filter === 'part2' || state.filter === 'flagged';
    const showP3 = state.filter === 'all' || state.filter === 'part3' || state.filter === 'flagged';
    const showP4 = state.filter === 'all' || state.filter === 'part4' || state.filter === 'flagged';

    const filterFn = (q) => (state.filter === 'flagged' ? state.flagged.has(q.id) : true);
    const visibleP1 = showP1 ? (ex.part1 || []).map((q, i) => ({ q, i })).filter(({ q }) => filterFn(q)) : [];
    const visibleP2 = showP2 ? (ex.part2 || []).map((q, i) => ({ q, i })).filter(({ q }) => filterFn(q)) : [];
    const visibleP3 = showP3 ? (ex.part3 || []).map((q, i) => ({ q, i })).filter(({ q }) => filterFn(q)) : [];
    const visibleP4 = showP4 ? p4List.map((q, i) => ({ q, i })).filter(({ q }) => filterFn(q)) : [];

    const scoring = ex.scoring || {
      part1PerQuestion: 0.25,
      part2Progressive: [0, 0.1, 0.25, 0.5, 1.0],
      part3PerQuestion: 0.5,
    };

    const configuredTheme = normalizeExamTheme(
      state.themeOverride !== null
        ? state.themeOverride
        : state.assignment?.decorTheme || state.exam?.decorTheme || ''
    );
    const decorTheme = state.themeMuted ? '' : configuredTheme;
    const showThemeSwitch = Boolean(configuredTheme);
    const showQuickThemeBar = canQuickSwitchTheme();
    syncExamBodyTheme(decorTheme);

    rootEl.innerHTML = `
      <div class="exam-theme-shell ${decorTheme ? `is-themed exam-theme-${decorTheme}` : ''}">
      ${decorTheme ? renderExamPageBackdrop(decorTheme) : ''}
      ${decorTheme ? renderExamMarginAmbience(decorTheme) : ''}
      ${isReview ? renderResultHero(res, decorTheme) : ''}

      ${
        !isReview && state.strictTestMode
          ? `
            <div class="test-lock-banner">
              <span>Chế độ Bài kiểm tra toàn màn hình — Không thể thoát ra ngoài (thoát toàn màn hình hoặc chuyển tab = tự động nộp bài).</span>
              <button class="btn btn-danger-outline btn-sm" id="btnReenterFs">Bật toàn màn hình</button>
            </div>
          `
          : ''
      }

      <div class="exam-topbar">
        ${decorTheme ? renderExamCornerArt(decorTheme) : ''}
        <div class="exam-topbar-left">
          ${
            isReview
              ? `<button type="button" class="icon-back-btn is-primary" id="btnBackRunner" aria-label="Quay lại">${BACK_ICON_SVG}</button>`
              : `<button type="button" class="icon-back-btn ${state.strictTestMode ? 'is-danger' : ''}" id="btnExitExam" aria-label="${state.strictTestMode ? 'Thoát và nộp bài' : 'Quay lại'}">${BACK_ICON_SVG}</button>`
          }
          <div class="exam-topbar-info">
            <h2>${escapeHtml(state.assignment?.title || ex.title)}</h2>
            ${
              state.isPreview || showThemeSwitch
                ? `<div class="exam-topbar-meta">
                    ${state.isPreview ? `<span class="badge badge-warning">Chế độ xem trước của Giáo viên</span>` : ''}
                    ${
                      showThemeSwitch
                        ? `<button type="button" role="switch" aria-checked="${decorTheme ? 'true' : 'false'}" id="btnToggleExamTheme" class="et-mode-switch ${decorTheme ? 'is-on' : 'is-off'}">
                            <span class="et-switch-track" aria-hidden="true"><span class="et-switch-knob"></span></span>
                            <span class="et-switch-txt">${decorTheme ? 'Chủ đề' : 'Giao diện gốc'}</span>
                          </button>`
                        : ''
                    }
                  </div>`
                : ''
            }
          </div>
        </div>
        ${
          isReview
            ? `
              <div class="exam-topbar-actions">
                <button class="btn btn-secondary btn-sm" id="btnToggleSolutions">
                  ${state.showSolutions ? 'Ẩn lời giải' : 'Hiện lời giải'}
                </button>
                ${state.onRetry ? `<button class="btn btn-secondary btn-sm" id="btnRetryExam">Làm lại</button>` : ''}
              </div>
            `
            : ''
        }
      </div>

      ${
        showQuickThemeBar
          ? `
            <div class="et-quick-bar" aria-label="Thử nhanh chủ đề trang trí">
              <span class="et-quick-label">Thử nhanh theme:</span>
              <div class="et-quick-pills">
                ${EXAM_THEMES.map(
                  (t) => `
                    <button
                      type="button"
                      class="et-quick-btn ${decorTheme === t.id ? 'is-active' : ''}"
                      data-quick-theme="${escapeAttr(t.id)}"
                      style="--et-swatch:${t.swatch}; --et-soft:${t.soft};"
                    >
                      ${renderExamThemeIcon(t.id, 13)}
                      <span>${escapeHtml(t.shortLabel)}</span>
                    </button>
                  `
                ).join('')}
              </div>
            </div>
          `
          : ''
      }

      <div class="exam-room-layout">
        <div>
          <div class="section-filter-bar">
            <button class="filter-chip ${state.filter === 'all' ? 'active' : ''}" data-filter="all">
              Tất cả (${totalAll} câu)
            </button>
            ${
              (ex.part1?.length || 0) > 0 || p4List.length === 0
                ? `<button class="filter-chip ${state.filter === 'part1' ? 'active' : ''}" data-filter="part1">
                    Phần I (${ex.part1?.length || 0})
                  </button>`
                : ''
            }
            ${
              (ex.part2?.length || 0) > 0 || p4List.length === 0
                ? `<button class="filter-chip ${state.filter === 'part2' ? 'active' : ''}" data-filter="part2">
                    Phần II (${ex.part2?.length || 0})
                  </button>`
                : ''
            }
            ${
              (ex.part3?.length || 0) > 0 || p4List.length === 0
                ? `<button class="filter-chip ${state.filter === 'part3' ? 'active' : ''}" data-filter="part3">
                    Phần III (${ex.part3?.length || 0})
                  </button>`
                : ''
            }
            ${
              p4List.length > 0
                ? `<button class="filter-chip ${state.filter === 'part4' ? 'active' : ''}" data-filter="part4">
                    Phần IV (${p4List.length})
                  </button>`
                : ''
            }
            ${
              !isReview
                ? `<button class="filter-chip ${state.filter === 'flagged' ? 'active' : ''}" data-filter="flagged">
                    Đã đánh dấu (<span id="flaggedCountChip">${state.flagged.size}</span>)
                  </button>`
                : ''
            }
          </div>

          <div id="questionStream">
            ${
              visibleP1.length + visibleP2.length + visibleP3.length + visibleP4.length === 0
                ? `<div class="card panel-card" style="text-align:center; padding:40px; color:var(--text-muted);">
                    Chưa có câu hỏi nào trong bộ lọc này.
                  </div>`
                : ''
            }

            ${
              visibleP1.length > 0
                ? `
                  <div class="part-banner part-1">
                    <div class="part-banner-title" style="margin-bottom:0;">PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn</div>
                    ${decorTheme ? renderExamPartCharm(decorTheme, 1) : ''}
                  </div>
                  ${visibleP1.map(({ q, i }) => renderPart1Card(q, i, isReview, p1ResultMap.get(q.id), startNum, decorTheme)).join('')}
                `
                : ''
            }

            ${
              visibleP2.length > 0
                ? `
                  <div class="part-banner part-2">
                    <div class="part-banner-head-wrap">
                      <div class="part-banner-title" style="margin-bottom:0;">PHẦN II. Câu trắc nghiệm đúng sai</div>
                      ${decorTheme ? renderExamPart2Legend(decorTheme) : ''}
                    </div>
                    ${decorTheme ? renderExamPartCharm(decorTheme, 2) : ''}
                  </div>
                  ${visibleP2.map(({ q, i }) => renderPart2Card(q, i, isReview, p2ResultMap.get(q.id), startNum, decorTheme)).join('')}
                `
                : ''
            }

            ${
              visibleP3.length > 0
                ? `
                  <div class="part-banner part-3">
                    <div class="part-banner-title" style="margin-bottom:0;">PHẦN III. Câu trắc nghiệm trả lời ngắn</div>
                    ${decorTheme ? renderExamPartCharm(decorTheme, 3) : ''}
                  </div>
                  ${visibleP3.map(({ q, i }) => renderPart3Card(q, i, isReview, p3ResultMap.get(q.id), startNum, decorTheme)).join('')}
                `
                : ''
            }

            ${
              visibleP4.length > 0
                ? `
                  <div class="part-banner part-4">
                    <div class="part-banner-title" style="margin-bottom:0;">PHẦN IV. Câu hỏi tự luận</div>
                    ${decorTheme ? renderExamPartCharm(decorTheme, 4) : ''}
                  </div>
                  ${isReview ? renderPart4ReviewUploadSummary(res) : ''}
                  ${visibleP4.map(({ q, i }) => renderPart4Card(q, i, isReview, p4ResultMap.get(q.id), startNum, decorTheme)).join('')}
                  ${!isReview ? renderPart4UploadCard(p4List.length) : ''}
                `
                : ''
            }
          </div>
        </div>

        <aside class="exam-sidebar">
          ${
            !isReview
              ? `
                <div class="card timer-card ${!isReview && state.timedMode && state.secondsLeft <= 300 ? 'is-warn' : ''} ${!state.timedMode ? 'is-untimed' : ''}">
                  ${
                    state.timedMode
                      ? `
                        <div class="timer-label">Thời gian còn lại</div>
                        <div class="timer-clock-wrap">
                          ${renderFlipClockHtml(state.secondsLeft, {
                            id: 'examClock',
                            warnUnder: 300,
                          })}
                        </div>
                      `
                      : `
                        <div class="untimed-head">
                          <span class="untimed-pill">Không giới hạn thời gian</span>
                          ${
                            !state.isPreview
                              ? `<div class="draft-save-status ${lastDraftSavedAt ? 'is-saved' : ''}" id="draftSaveStatus">${lastDraftSavedAt ? `✓ Đã tự động lưu lúc ${formatShortClockHHMM(lastDraftSavedAt)}` : 'Làm đến đâu tự lưu đến đó'}</div>`
                              : `<div class="draft-save-status">Chế độ xem trước</div>`
                          }
                        </div>
                      `
                  }
                  ${
                    total > 0
                      ? `
                        <div class="progress-track">
                          <div class="progress-fill" id="progressFill" style="width:${Math.round((done / total) * 100)}%"></div>
                        </div>
                        <div class="progress-meta">
                          <span>Đã hoàn thành</span>
                          <span id="progressCountText">${done} / ${total} câu</span>
                        </div>
                      `
                      : `
                        <div class="progress-meta" style="margin-top:10px;">
                          <span>Tổng số câu tự luận</span>
                          <span>${p4List.length} câu</span>
                        </div>
                      `
                  }
                  <button class="btn btn-primary" id="btnSubmitExam" style="width:100%; margin-top:16px;">
                    ${state.isPreview ? (total > 0 ? 'Kết thúc xem trước & Chấm thử' : 'Xem lời giải tất cả câu') : 'Nộp bài'}
                  </button>
                  ${
                    !state.timedMode && !state.isPreview
                      ? `
                        <button type="button" class="btn btn-secondary" id="btnSavePauseExam" style="width:100%; margin-top:8px;">
                          Lưu &amp; Tạm nghỉ
                        </button>
                      `
                      : ''
                  }
                </div>
              `
              : ''
          }

          <div class="card omr-card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px;">
              <strong style="font-size:0.9rem; display:inline-flex; align-items:center; gap:6px;">
                ${decorTheme ? renderExamPartCharm(decorTheme, 2) : ''}
                <span>${isReview ? 'Bản đồ kết quả' : 'Phiếu trả lời nhanh'}</span>
              </strong>
              <span class="badge badge-neutral">${totalAll} câu</span>
            </div>

            ${
              (ex.part1 || []).length > 0
                ? `
                  <div class="omr-part-title">Phần I (${ex.part1.length} câu)</div>
                  <div class="omr-grid">
                    ${ex.part1
                      .map((q, i) => `<button class="omr-cell ${getOmrCellClass('part1', q.id, isReview, p1ResultMap.get(q.id))}" data-jump="q-${q.id}" data-omr="${q.id}">${startNum + i}</button>`)
                      .join('')}
                  </div>
                `
                : ''
            }

            ${
              (ex.part2 || []).length > 0
                ? `
                  <div class="omr-part-title">Phần II (${ex.part2.length} câu)</div>
                  <div class="omr-grid omr-grid-wide">
                    ${ex.part2
                      .map((q, i) => `<button class="omr-cell ${getOmrCellClass('part2', q.id, isReview, p2ResultMap.get(q.id))}" data-jump="q-${q.id}" data-omr="${q.id}">II.${startNum + i}</button>`)
                      .join('')}
                  </div>
                `
                : ''
            }

            ${
              (ex.part3 || []).length > 0
                ? `
                  <div class="omr-part-title">Phần III (${ex.part3.length} câu)</div>
                  <div class="omr-grid omr-grid-wide">
                    ${ex.part3
                      .map((q, i) => `<button class="omr-cell ${getOmrCellClass('part3', q.id, isReview, p3ResultMap.get(q.id))}" data-jump="q-${q.id}" data-omr="${q.id}">III.${startNum + i}</button>`)
                      .join('')}
                  </div>
                `
                : ''
            }

            ${
              p4List.length > 0
                ? `
                  <div class="omr-part-title">Phần IV (${p4List.length} câu)</div>
                  <div class="omr-grid omr-grid-wide">
                    ${p4List
                      .map((q, i) => `<button class="omr-cell ${getOmrCellClass('part4', q.id, isReview, p4ResultMap.get(q.id))}" data-jump="q-${q.id}" data-omr="${q.id}">IV.${startNum + i}</button>`)
                      .join('')}
                  </div>
                `
                : ''
            }

            <div class="omr-legend">
              ${
                isReview
                  ? `
                    <span class="legend-item"><span class="legend-dot" style="background:var(--success);border-color:var(--success);"></span>Đúng trọn vẹn</span>
                    <span class="legend-item"><span class="legend-dot" style="background:var(--warning);border-color:var(--warning);"></span>Đúng một phần</span>
                    <span class="legend-item"><span class="legend-dot" style="background:var(--danger);border-color:var(--danger);"></span>Sai / Bỏ trống</span>
                  `
                  : `
                    <span class="legend-item"><span class="legend-dot done"></span>Đã làm</span>
                    <span class="legend-item"><span class="legend-dot part"></span>Đang làm dở</span>
                    <span class="legend-item"><span class="legend-dot"></span>Chưa làm</span>
                    <span class="legend-item"><span class="legend-dot flag"></span>Đánh dấu</span>
                  `
              }
            </div>
          </div>
        </aside>
      </div>

      ${
        !isReview
          ? `
            <button
              type="button"
              class="exam-float-timer ${state.timedMode && state.secondsLeft <= 300 ? 'is-warn' : ''}"
              id="examFloatTimer"
              title="Chạm để chuyển xuống phiếu trả lời và nút Nộp bài"
              aria-label="${state.timedMode ? 'Đồng hồ làm bài' : 'Tiến độ làm bài'}"
            >
              ${
                state.timedMode
                  ? `
                    <svg class="exam-float-timer-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>
                    </svg>
                    <span class="exam-float-timer-val" id="examFloatTimerVal">${formatTime(state.secondsLeft)}</span>
                    <span class="exam-float-timer-sep" aria-hidden="true">•</span>
                  `
                  : `<span class="exam-float-timer-val" style="font-size:0.78rem;">Tự lưu</span><span class="exam-float-timer-sep" aria-hidden="true">•</span>`
              }
              <span class="exam-float-timer-prog" id="examFloatTimerProg">${done}/${total}</span>
            </button>
          `
          : ''
      }
      </div>
    `;

    bindEvents(isReview, configuredTheme);
    renderMath(rootEl);
  }

  function renderResultHero(res, decorTheme = '') {
    if (!res) return '';
    const hasP4 = Boolean(res.part4 && Number(res.part4.total || 0) > 0);
    if (res.maxScore === 0 && hasP4) return '';
    const p4StatusTxt = !hasP4
      ? ''
      : res.part4.gradedByAi
        ? `AI chấm (${res.part4.modelUsed || 'Gemini'})`
        : res.part4.status === 'pending_ai'
          ? 'Chờ AI chấm lại'
          : 'Chưa nộp ảnh';
    return `
      <div class="result-hero">
        ${decorTheme ? renderExamCornerArt(decorTheme) : ''}
        <div class="score-ring" style="--score-pct:${res.percent}%">
          <div class="score-ring-inner">
            <div class="score-big">${formatScoreVN(res.totalScore)}</div>
            <div class="score-denom">/ ${formatScoreVN(res.maxScore)} điểm</div>
          </div>
        </div>
        <div class="result-hero-body">
          <div class="result-hero-badges">
            <span class="badge badge-success">Đã chấm điểm</span>
            <span class="badge badge-neutral">Thời gian làm: ${formatTime(state.elapsedSeconds)}</span>
            ${hasP4 && res.part4.gradedByAi ? `<span class="badge badge-p2">Phần IV chấm bởi ${escapeHtml(res.part4.modelUsed || 'Gemini AI')}</span>` : ''}
          </div>
          <h2 class="result-hero-title">
            Kết quả bài làm — ${escapeHtml(state.studentName)}
          </h2>
          <div class="result-breakdown ${hasP4 ? 'has-p4' : ''}">
            ${
              res.part1.total > 0
                ? `<div class="rb-card">
                    <div class="rb-label">PHẦN I</div>
                    <div class="rb-score" style="color:var(--p1-text)">${formatScoreVN(res.part1.score)} / ${formatScoreVN(res.part1.max)}đ</div>
                    <div class="rb-detail">Đúng ${res.part1.correct}/${res.part1.total} câu</div>
                  </div>`
                : ''
            }
            ${
              res.part2.total > 0
                ? `<div class="rb-card">
                    <div class="rb-label">PHẦN II</div>
                    <div class="rb-score" style="color:var(--p2-text)">${formatScoreVN(res.part2.score)} / ${formatScoreVN(res.part2.max)}đ</div>
                    <div class="rb-detail">Đúng ${res.part2.totalStatementsRight}/${res.part2.totalStatements} ý (${res.part2.fullCorrect} câu trọn điểm)</div>
                  </div>`
                : ''
            }
            ${
              res.part3.total > 0
                ? `<div class="rb-card">
                    <div class="rb-label">PHẦN III</div>
                    <div class="rb-score" style="color:var(--p3-text)">${formatScoreVN(res.part3.score)} / ${formatScoreVN(res.part3.max)}đ</div>
                    <div class="rb-detail">Đúng ${res.part3.correct}/${res.part3.total} câu</div>
                  </div>`
                : ''
            }
            ${
              hasP4
                ? `<div class="rb-card is-p4">
                    <div class="rb-label">PHẦN IV (TỰ LUẬN)</div>
                    <div class="rb-score" style="color:#b45309">${formatScoreVN(res.part4.score)} / ${formatScoreVN(res.part4.max)}đ</div>
                    <div class="rb-detail">${escapeHtml(p4StatusTxt)}</div>
                  </div>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderPart1Card(q, index, isReview, detail, startNum = 1, decorTheme = '') {
    const selected = state.answers.part1[q.id] || null;
    const isFlagged = state.flagged.has(q.id);
    const reviewCls = isReview ? (detail?.isCorrect ? 'review-correct' : 'review-wrong') : '';
    return `
      <article class="q-card ${isFlagged && !isReview ? 'is-flagged' : ''} ${reviewCls}" id="q-${q.id}">
        ${decorTheme ? renderExamCardCharm(decorTheme, index) : ''}
        <div class="q-head">
          <div class="q-head-left">
            <span class="q-number">Câu ${startNum + index}</span>
            <span class="badge badge-p1">Phần I</span>
          </div>
          ${
            isReview && detail
              ? `<span class="badge ${detail.isCorrect ? 'badge-success' : 'badge-danger'}">
                  ${detail.isCorrect ? `Đúng (+${formatScoreVN(detail.earned)}đ)` : `Sai • Đáp án: ${detail.correctAns}`}
                </span>`
              : `<button class="flag-btn ${isFlagged ? 'flagged' : ''}" data-flag="${q.id}">⚑ ${isFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}</button>`
          }
        </div>
        <div class="q-stem">${sanitizeMathHtml(q.stem || '')}</div>
        ${q.figureHtml ? `<div class="q-figures-wrap">${q.figureHtml}</div>` : ''}
        <div class="mcq-grid">
          ${q.options
            .map((opt) => {
              let cls = '';
              if (!isReview) {
                if (selected === opt.key) cls = 'selected';
              } else {
                if (opt.key === q.answer) cls = 'opt-correct';
                else if (selected === opt.key && selected !== q.answer) cls = 'opt-wrong';
              }
              return `
                <button class="mcq-option ${cls}" data-p1-q="${q.id}" data-p1-opt="${opt.key}" ${isReview ? 'disabled' : ''}>
                  ${renderExamMcqBadge(decorTheme, opt.key)}
                  <span>${sanitizeMathHtml(opt.text || '')}</span>
                </button>
              `;
            })
            .join('')}
        </div>
        ${isReview && state.showSolutions && q.explanation ? renderSolutionBox(q.explanation) : ''}
      </article>
    `;
  }

  function renderPart2Card(q, index, isReview, detail, startNum = 1, decorTheme = '') {
    const userMap = state.answers.part2[q.id] || {};
    const isFlagged = state.flagged.has(q.id);
    let reviewCls = '';
    if (isReview && detail) {
      if (detail.rightCount === 4) reviewCls = 'review-correct';
      else if (detail.rightCount > 0) reviewCls = 'review-partial';
      else reviewCls = 'review-wrong';
    }
    return `
      <article class="q-card ${isFlagged && !isReview ? 'is-flagged' : ''} ${reviewCls}" id="q-${q.id}">
        ${decorTheme ? renderExamCardCharm(decorTheme, index + 1) : ''}
        <div class="q-head">
          <div class="q-head-left">
            <span class="q-number" style="background:var(--p2-bg);color:var(--p2-text);border-color:var(--p2-border);">Câu ${startNum + index}</span>
            <span class="badge badge-p2">Phần II</span>
          </div>
          ${
            isReview && detail
              ? `<span class="badge ${detail.rightCount === 4 ? 'badge-success' : detail.rightCount > 0 ? 'badge-warning' : 'badge-danger'}">
                  Đúng ${detail.rightCount}/4 ý (+${formatScoreVN(detail.earned)}đ)
                </span>`
              : `<button class="flag-btn ${isFlagged ? 'flagged' : ''}" data-flag="${q.id}">⚑ ${isFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}</button>`
          }
        </div>
        <div class="q-stem">${sanitizeMathHtml(q.stem || '')}</div>
        ${q.figureHtml ? `<div class="q-figures-wrap">${q.figureHtml}</div>` : ''}
        <div class="tf-list">
          ${q.statements
            .map((st, si) => {
              const uVal = userMap[st.key];
              const stRes = isReview && detail ? detail.statementResults[si] : null;
              const rowCls = stRes ? (stRes.isRight ? 'tf-correct' : 'tf-wrong') : '';
              return `
                <div class="tf-row ${rowCls}">
                  <div class="tf-text">
                    <span class="tf-label">${st.key})</span>
                    <span>${sanitizeMathHtml(st.text || '')}</span>
                    ${
                      stRes
                        ? `<span class="tf-key-note" style="color:${stRes.isRight ? 'var(--success)' : 'var(--danger)'}">
                            [${stRes.isRight ? '✓ Chính xác' : `✗ Đáp án đúng: ${st.answer ? 'Đúng' : 'Sai'}`}]
                          </span>`
                        : ''
                    }
                  </div>
                  <div class="tf-controls">
                    <button class="tf-btn ${hasCustomTfIcons(decorTheme) ? 'is-theme-ico' : ''} ${uVal === true ? 'active-true' : ''}" data-p2-q="${q.id}" data-p2-st="${st.key}" data-p2-val="true" title="Đúng" aria-label="Đúng" ${isReview ? 'disabled' : ''}>${renderExamTfBtnContent(decorTheme, true)}</button>
                    <button class="tf-btn ${hasCustomTfIcons(decorTheme) ? 'is-theme-ico' : ''} ${uVal === false ? 'active-false' : ''}" data-p2-q="${q.id}" data-p2-st="${st.key}" data-p2-val="false" title="Sai" aria-label="Sai" ${isReview ? 'disabled' : ''}>${renderExamTfBtnContent(decorTheme, false)}</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
        ${isReview && state.showSolutions && q.explanation ? renderSolutionBox(q.explanation) : ''}
      </article>
    `;
  }

  function renderPart3Card(q, index, isReview, detail, startNum = 1, decorTheme = '') {
    const val = state.answers.part3[q.id] || '';
    const slots = formatShortAnswerSlots(val);
    const isFlagged = state.flagged.has(q.id);
    const reviewCls = isReview ? (detail?.isCorrect ? 'review-correct' : 'review-wrong') : '';
    return `
      <article class="q-card ${isFlagged && !isReview ? 'is-flagged' : ''} ${reviewCls}" id="q-${q.id}">
        ${decorTheme ? renderExamCardCharm(decorTheme, index + 2) : ''}
        <div class="q-head">
          <div class="q-head-left">
            <span class="q-number" style="background:var(--p3-bg);color:var(--p3-text);border-color:var(--p3-border);">Câu ${startNum + index}</span>
            <span class="badge badge-p3">Phần III</span>
          </div>
          ${
            isReview && detail
              ? `<span class="badge ${detail.isCorrect ? 'badge-success' : 'badge-danger'}">
                  ${detail.isCorrect ? `Đúng (+${formatScoreVN(detail.earned)}đ)` : `Sai • Đáp số đúng: ${detail.correctAns}`}
                </span>`
              : `<button class="flag-btn ${isFlagged ? 'flagged' : ''}" data-flag="${q.id}">⚑ ${isFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}</button>`
          }
        </div>
        <div class="q-stem">${sanitizeMathHtml(q.stem || '')}</div>
        ${q.figureHtml ? `<div class="q-figures-wrap">${q.figureHtml}</div>` : ''}
        ${
          isReview
            ? `
              <div class="sa-box-wrap is-review">
                <div class="sa-slots ${detail?.isCorrect ? 'is-correct' : 'is-wrong'}" id="slots-${q.id}">
                  ${slots.map((ch) => `<div class="sa-slot ${ch ? '' : 'empty'}">${ch || '·'}</div>`).join('')}
                </div>
                <div class="sa-review-ans">
                  Đáp án đúng: <strong class="sa-review-ans-val">${escapeHtml(q.answer)}</strong>
                </div>
              </div>
            `
            : `
              <div class="sa-box-wrap is-direct-slots">
                <span class="sa-direct-label">Kết quả</span>
                <div class="sa-slots is-unified" id="slots-${q.id}" data-p3-unified="${q.id}">
                  <input
                    type="text"
                    inputmode="text"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    maxlength="4"
                    class="sa-slots-overlay-input"
                    value="${escapeAttr(val)}"
                    aria-label="Nhập đáp án câu ${startNum + index}"
                  />
                  ${slots
                    .map(
                      (ch, si) =>
                        `<div class="sa-slot ${ch ? 'is-filled' : 'empty'} ${si === Math.min(val.length, 3) ? 'is-caret' : ''}" data-slot-cell="${si}">${escapeHtml(ch)}</div>`
                    )
                    .join('')}
                </div>
              </div>
            `
        }
        ${isReview && state.showSolutions && q.explanation ? renderSolutionBox(q.explanation) : ''}
      </article>
    `;
  }

  function renderPart4UploadCard(p4Count) {
    const imgs = getPart4Images(state.answers);
    const renderSlot = (slotIdx) => {
      const imgUrl = imgs[slotIdx] || '';
      const slotLabel = slotIdx === 0 ? 'Ảnh 1' : 'Ảnh 2';
      if (imgUrl) {
        return `
          <div class="p4-slot-card is-filled" data-p4-slot="${slotIdx}">
            <div class="p4-slot-top">
              <span class="p4-slot-badge">${slotLabel}</span>
              <div class="p4-slot-acts">
                <button type="button" class="btn btn-secondary btn-xs" data-p4-zoom="${slotIdx}">Phóng to</button>
                <button type="button" class="btn btn-secondary btn-xs" data-p4-change="${slotIdx}">Đổi</button>
                <button type="button" class="btn btn-danger-outline btn-xs" data-p4-remove="${slotIdx}">Xóa</button>
              </div>
            </div>
            <div class="p4-slot-img-box" data-p4-zoom="${slotIdx}" title="Bấm để phóng to ${slotLabel}">
              <img src="${escapeAttr(imgUrl)}" alt="${slotLabel} bài làm Phần IV" class="p4-slot-img" />
            </div>
          </div>
        `;
      }
      return `
        <button type="button" class="p4-drop-btn p4-slot-drop" data-p4-pick="${slotIdx}">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2.5"/>
            <circle cx="8.5" cy="10.5" r="1.5"/>
            <path d="M21 15l-5-5L5 19"/>
          </svg>
          <strong>${slotIdx === 0 ? 'Chọn hoặc chụp Ảnh 1' : 'Thêm Ảnh 2 (nếu bài dài)'}</strong>
          <span>${slotIdx === 0 ? 'Hỗ trợ chọn 1 hoặc 2 ảnh cùng lúc' : 'Tối đa 2 ảnh cho toàn bộ Phần IV'}</span>
        </button>
      `;
    };

    return `
      <div class="card p4-upload-card" id="p4UploadCard">
        <div class="p4-upload-head">
          <div>
            <div class="p4-upload-title">Ảnh bài làm Phần IV (Tự luận)</div>
            <div class="p4-upload-sub">
              Chụp hoặc tải lên <strong>tối đa 2 ảnh</strong> chứa bài làm của cả ${p4Count} câu tự luận. Chỉ cần ghi vắn tắt kết quả &amp; các bước chính — câu dài làm đúng tới đâu AI chấm điểm theo % tới đó.
            </div>
          </div>
          <span class="badge ${imgs.length > 0 ? 'badge-success' : 'badge-warning'}">${imgs.length > 0 ? `Đã tải ${imgs.length}/2 ảnh` : 'Tối đa 2 ảnh'}</span>
        </div>
        <input type="file" id="p4FileInput" accept="image/*" multiple style="display:none;" />
        <div class="p4-slots-grid">
          ${renderSlot(0)}
          ${renderSlot(1)}
        </div>
      </div>
    `;
  }

  function renderPart4ReviewUploadSummary(res) {
    const imgs = getPart4Images(state.answers);
    const p4 = res?.part4 || {};
    const showRegrade = Boolean(state.submissionId && imgs.length > 0 && (state.canRegradeEssay || p4.status === 'pending_ai'));
    return `
      <div class="card p4-review-photo-card">
        <div class="p4-review-photo-head">
          <div>
            <strong>Bài làm Phần IV đã nộp ${imgs.length > 0 ? `(${imgs.length} ảnh)` : ''}</strong>
            ${p4.overallNote ? `<div class="p4-review-overall">${sanitizeMathHtml(p4.overallNote)}</div>` : ''}
          </div>
          ${
            showRegrade
              ? `<button type="button" class="btn btn-primary btn-sm" id="btnRegradePart4Ai">Chấm lại Phần IV bằng AI</button>`
              : ''
          }
        </div>
        ${
          imgs.length > 0
            ? `<div class="p4-review-grid ${imgs.length > 1 ? 'is-two' : 'is-one'}">
                 ${imgs
                   .map(
                     (url, i) => `
                   <div class="p4-review-slot">
                     <div class="p4-slot-top">
                       <span class="p4-slot-badge">Ảnh ${i + 1}</span>
                       <button type="button" class="btn btn-secondary btn-xs" data-p4-zoom="${i}">Phóng to</button>
                     </div>
                     <div class="p4-slot-img-box" data-p4-zoom="${i}" title="Bấm để phóng to Ảnh ${i + 1}">
                       <img src="${escapeAttr(url)}" alt="Ảnh ${i + 1} bài làm tự luận" class="p4-slot-img" />
                     </div>
                   </div>
                 `
                   )
                   .join('')}
               </div>`
            : `<div class="p4-review-noimg">Học sinh chưa tải ảnh bài làm Phần IV.</div>`
        }
      </div>
    `;
  }

  function renderPart4Card(q, index, isReview, detail, startNum = 1, decorTheme = '') {
    const isFlagged = state.flagged.has(q.id);
    const hasSolOrAns = Boolean((q.explanation || '').trim() || (q.answer || '').trim());
    const qMax = Number(detail?.max ?? q.maxPoints ?? 1) || 1;
    const pct = Number(detail?.percent ?? 0);
    const earned = Number(detail?.earned ?? 0);
    let reviewCls = '';
    if (isReview && detail) {
      if (pct >= 80) reviewCls = 'review-correct';
      else if (pct > 0) reviewCls = 'review-partial';
      else reviewCls = 'review-wrong';
    }
    const solContent = `
      ${q.answer ? `<div style="margin-bottom:${q.explanation ? '8px' : '0'};"><strong>Đáp số:</strong> ${sanitizeMathHtml(q.answer)}</div>` : ''}
      ${sanitizeMathHtml(q.explanation || '')}
    `;
    return `
      <article class="q-card ${isFlagged && !isReview ? 'is-flagged' : ''} ${reviewCls}" id="q-${q.id}">
        ${decorTheme ? renderExamCardCharm(decorTheme, index + 3) : ''}
        <div class="q-head">
          <div class="q-head-left">
            <span class="q-number q-number-p4">Câu ${startNum + index}</span>
            <span class="badge badge-p4">Phần IV • ${formatScoreVN(qMax)}đ</span>
          </div>
          ${
            isReview && detail
              ? `<span class="badge ${pct >= 80 ? 'badge-success' : pct > 0 ? 'badge-warning' : 'badge-danger'}">
                  Đạt ${pct}% (+${formatScoreVN(earned)}/${formatScoreVN(qMax)}đ)
                </span>`
              : isReview
                ? `<span class="badge badge-neutral">Tự luận</span>`
                : `<button class="flag-btn ${isFlagged ? 'flagged' : ''}" data-flag="${q.id}">⚑ ${isFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}</button>`
          }
        </div>
        <div class="q-stem">${sanitizeMathHtml(q.stem || '')}</div>
        ${q.figureHtml ? `<div class="q-figures-wrap">${q.figureHtml}</div>` : ''}
        ${
          isReview && detail && (detail.studentSummary || detail.feedback)
            ? `
              <div class="p4-ai-feedback">
                <div class="p4-ai-fb-head">Nhận xét chấm điểm AI (${pct}% • ${formatScoreVN(earned)}/${formatScoreVN(qMax)}đ)</div>
                ${detail.studentSummary ? `<div class="p4-ai-fb-row"><strong>Bài làm nhận diện:</strong> ${sanitizeMathHtml(detail.studentSummary)}</div>` : ''}
                ${detail.feedback ? `<div class="p4-ai-fb-row"><strong>Đánh giá:</strong> ${sanitizeMathHtml(detail.feedback)}</div>` : ''}
              </div>
            `
            : ''
        }
        ${
          !isReview && state.isPreview && hasSolOrAns
            ? `
              <details class="p4-preview-sol">
                <summary>Xem đáp số &amp; lời giải chi tiết</summary>
                <div class="p4-preview-sol-body">${solContent}</div>
              </details>
            `
            : ''
        }
        ${isReview && state.showSolutions && hasSolOrAns ? renderSolutionBox(solContent) : ''}
      </article>
    `;
  }

  function renderSolutionBox(explanation) {
    return `
      <div class="solution-box">
        <div class="solution-title">Lời giải chi tiết</div>
        <div>${sanitizeMathHtml(explanation || '')}</div>
      </div>
    `;
  }

  function getOmrCellClass(part, qId, isReview, detail) {
    const classes = [];
    if (isReview && detail) {
      if (part === 'part2') {
        if (detail.rightCount === 4) classes.push('res-correct');
        else if (detail.rightCount > 0) classes.push('res-partial');
        else classes.push('res-wrong');
      } else if (part === 'part4') {
        const pct = Number(detail.percent || 0);
        if (pct >= 80) classes.push('res-correct');
        else if (pct > 0) classes.push('res-partial');
        else classes.push('res-wrong');
      } else {
        classes.push(detail.isCorrect ? 'res-correct' : 'res-wrong');
      }
      return classes.join(' ');
    }
    if (part === 'part1' && state.answers.part1[qId]) classes.push('answered');
    if (part === 'part2') {
      const cnt = getPart2AnswerCount(qId);
      if (cnt === 4) classes.push('answered');
      else if (cnt > 0) classes.push('partial');
    }
    if (part === 'part3' && (state.answers.part3[qId] || '').trim() !== '') classes.push('answered');
    if (part === 'part4' && getPart4Images(state.answers).length > 0) classes.push('answered');
    if (state.flagged.has(qId)) classes.push('flagged');
    return classes.join(' ');
  }

  function bindEvents(isReview, configuredTheme = '') {
    rootEl.querySelectorAll('[data-quick-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sy = window.scrollY;
        state.themeOverride = btn.dataset.quickTheme || '';
        state.themeMuted = false;
        render(isReview);
        window.scrollTo(0, sy);
      });
    });

    rootEl.querySelector('#btnToggleExamTheme')?.addEventListener('click', (ev) => {
      const btn = ev.currentTarget;
      if (btn.dataset.toggling === '1') return;
      btn.dataset.toggling = '1';
      const nextMuted = !state.themeMuted;
      const nextOn = !nextMuted;
      btn.classList.toggle('is-on', nextOn);
      btn.classList.toggle('is-off', !nextOn);
      btn.setAttribute('aria-checked', nextOn ? 'true' : 'false');
      const txtEl = btn.querySelector('.et-switch-txt');
      if (txtEl) txtEl.textContent = nextOn ? 'Chủ đề' : 'Giao diện gốc';
      syncExamBodyTheme(nextOn ? configuredTheme : '');
      setTimeout(() => {
        const sy = window.scrollY;
        state.themeMuted = nextMuted;
        render(isReview);
        window.scrollTo(0, sy);
      }, 210);
    });

    rootEl.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = btn.dataset.filter;
        render(isReview);
      });
    });

    rootEl.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.jump;
        let el = document.getElementById(targetId);
        if (!el && state.filter !== 'all') {
          state.filter = 'all';
          render(isReview);
          el = document.getElementById(targetId);
        }
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    if (isReview) {
      rootEl.querySelector('#btnToggleSolutions')?.addEventListener('click', () => {
        state.showSolutions = !state.showSolutions;
        render(true);
      });
      rootEl.querySelector('#btnRetryExam')?.addEventListener('click', () => state.onRetry?.());
      rootEl.querySelector('#btnBackRunner')?.addEventListener('click', () => {
        clearTimer();
        syncExamBodyTheme('');
        state.onExit?.();
      });
      rootEl.querySelectorAll('[data-p4-zoom]').forEach((el) => {
        el.addEventListener('click', () => {
          const imgs = getPart4Images(state.answers);
          const idx = Number(el.dataset.p4Zoom) || 0;
          if (imgs[idx]) openEssayImageLightbox(imgs[idx]);
        });
      });
      rootEl.querySelector('#btnRegradePart4Ai')?.addEventListener('click', async () => {
        if (!state.submissionId) return;
        showAiGradingOverlay('Đang chấm lại Phần IV (Tự luận) bằng AI...');
        try {
          const out = await api.regradeSubmissionEssay(state.submissionId);
          hideAiGradingOverlay();
          if (out?.submission?.result) {
            state.result = out.submission.result;
            showToast(`Đã chấm xong Phần IV! Điểm mới: ${formatScoreVN(state.result.totalScore)} / ${formatScoreVN(state.result.maxScore)}đ`, 'success');
            render(true);
          }
        } catch (err) {
          hideAiGradingOverlay();
          showToast(err?.message || 'Không thể chấm lại Phần IV bằng AI.', 'error');
        }
      });
      return;
    }

    // Part IV Multi-Image Upload Bindings (up to 2 side-by-side images)
    const p4FileInp = rootEl.querySelector('#p4FileInput');
    let pendingP4Slot = -1;
    const triggerPickP4 = (slotIdx = -1) => {
      pendingP4Slot = slotIdx;
      p4FileInp?.click();
    };
    rootEl.querySelectorAll('[data-p4-pick]').forEach((btn) => {
      btn.addEventListener('click', () => triggerPickP4(Number(btn.dataset.p4Pick)));
    });
    rootEl.querySelectorAll('[data-p4-change]').forEach((btn) => {
      btn.addEventListener('click', () => triggerPickP4(Number(btn.dataset.p4Change)));
    });
    rootEl.querySelectorAll('[data-p4-zoom]').forEach((el) => {
      el.addEventListener('click', () => {
        const imgs = getPart4Images(state.answers);
        const idx = Number(el.dataset.p4Zoom) || 0;
        if (imgs[idx]) openEssayImageLightbox(imgs[idx]);
      });
    });
    rootEl.querySelectorAll('[data-p4-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.p4Remove);
        const imgs = [...getPart4Images(state.answers)];
        if (idx >= 0 && idx < imgs.length) {
          imgs.splice(idx, 1);
          setPart4Images(imgs);
          scheduleDraftAutoSave();
          render(false);
        }
      });
    });
    p4FileInp?.addEventListener('change', async () => {
      const files = Array.from(p4FileInp.files || []).slice(0, 2);
      p4FileInp.value = '';
      if (!files.length) return;
      try {
        const imgs = [...getPart4Images(state.answers)];
        const compressed = [];
        for (const f of files) {
          compressed.push(await compressEssayImageFile(f));
        }
        if (compressed.length === 2) {
          setPart4Images(compressed);
        } else if (pendingP4Slot >= 0 && pendingP4Slot < imgs.length) {
          imgs[pendingP4Slot] = compressed[0];
          setPart4Images(imgs);
        } else if (imgs.length < 2) {
          imgs.push(compressed[0]);
          setPart4Images(imgs);
        } else {
          imgs[1] = compressed[0];
          setPart4Images(imgs);
        }
        const totalNow = getPart4Images(state.answers).length;
        scheduleDraftAutoSave();
        showToast(`Đã tải ${totalNow}/2 ảnh bài làm Phần IV!`, 'success');
        render(false);
        rootEl.querySelector('#p4UploadCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch (err) {
        showToast(err?.message || 'Không thể xử lý ảnh bài làm.', 'error');
      }
    });

    rootEl.querySelectorAll('[data-p1-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qId = btn.dataset.p1Q;
        state.answers.part1[qId] = btn.dataset.p1Opt;
        btn.closest('.q-card').querySelectorAll('[data-p1-q]').forEach((b) => b.classList.toggle('selected', b === btn));
        syncProgressAndOmr('part1', qId);
      });
    });

    rootEl.querySelectorAll('[data-p2-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qId = btn.dataset.p2Q;
        const stKey = btn.dataset.p2St;
        const val = btn.dataset.p2Val === 'true';
        if (!state.answers.part2[qId]) state.answers.part2[qId] = {};
        state.answers.part2[qId][stKey] = val;
        const row = btn.closest('.tf-row');
        row.querySelector('[data-p2-val="true"]').classList.toggle('active-true', val === true);
        row.querySelector('[data-p2-val="false"]').classList.toggle('active-false', val === false);
        syncProgressAndOmr('part2', qId);
      });
    });

    rootEl.querySelectorAll('[data-p3-unified]').forEach((wrap) => {
      const qId = wrap.dataset.p3Unified;
      const inp = wrap.querySelector('.sa-slots-overlay-input');
      const cells = [...wrap.querySelectorAll('[data-slot-cell]')];
      if (!inp || !cells.length) return;

      const syncCells = (rawVal) => {
        const cleaned = String(rawVal || '')
          .replace(/\./g, ',')
          .replace(/[^0-9,\-]/g, '')
          .slice(0, 4);
        if (inp.value !== cleaned) inp.value = cleaned;
        const slots = formatShortAnswerSlots(cleaned);
        const caretIdx = Math.min(cleaned.length, 3);
        cells.forEach((cell, i) => {
          const ch = slots[i] || '';
          cell.textContent = ch;
          cell.classList.toggle('is-filled', Boolean(ch));
          cell.classList.toggle('empty', !ch);
          cell.classList.toggle('is-caret', i === caretIdx);
        });
        state.answers.part3[qId] = cleaned;
        syncProgressAndOmr('part3', qId);
      };

      const snapCursorToEnd = () => {
        const len = inp.value.length;
        try {
          inp.setSelectionRange(len, len);
        } catch {}
      };

      inp.addEventListener('focus', snapCursorToEnd);
      inp.addEventListener('click', snapCursorToEnd);
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'Home') {
          e.preventDefault();
          snapCursorToEnd();
        }
      });
      inp.addEventListener('input', () => {
        syncCells(inp.value);
        snapCursorToEnd();
      });
    });

    rootEl.querySelectorAll('[data-flag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qId = btn.dataset.flag;
        if (state.flagged.has(qId)) state.flagged.delete(qId);
        else state.flagged.add(qId);
        const isFlagged = state.flagged.has(qId);
        btn.classList.toggle('flagged', isFlagged);
        btn.textContent = isFlagged ? '⚑ Đã đánh dấu' : '⚑ Đánh dấu';
        btn.closest('.q-card')?.classList.toggle('is-flagged', isFlagged);
        const chipCnt = rootEl.querySelector('#flaggedCountChip');
        if (chipCnt) chipCnt.textContent = String(state.flagged.size);
        rootEl.querySelector(`[data-omr="${qId}"]`)?.classList.toggle('flagged', isFlagged);
        scheduleDraftAutoSave();
      });
    });

    const handleSaveAndPause = async () => {
      const btn = rootEl.querySelector('#btnSavePauseExam');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Đang lưu tiến độ...';
      }
      await flushDraftSave({ silent: false });
      clearTimer();
      teardownStrictMode(true);
      teardownDraftAutoSave();
      syncExamBodyTheme('');
      showToast('Đã lưu tiến độ bài làm! Bạn có thể quay lại làm tiếp bất cứ lúc nào.', 'success');
      state.onExit?.();
    };

    rootEl.querySelector('#btnSavePauseExam')?.addEventListener('click', handleSaveAndPause);

    rootEl.querySelector('#btnSubmitExam')?.addEventListener('click', () => {
      const { total } = countAnswered();
      if (state.isPreview && total === 0) {
        finalizeSubmission();
        return;
      }
      openSubmitConfirmModal();
    });
    rootEl.querySelector('#btnExitExam')?.addEventListener('click', () => {
      if (state.isPreview) {
        clearTimer();
        teardownStrictMode(true);
        syncExamBodyTheme('');
        state.onExit?.();
        return;
      }
      if (!state.timedMode) {
        handleSaveAndPause();
        return;
      }
      openExitConfirmModal();
    });
    rootEl.querySelector('#examFloatTimer')?.addEventListener('click', () => {
      rootEl.querySelector('.exam-sidebar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    rootEl.querySelector('#btnReenterFs')?.addEventListener('click', () => {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    });
  }

  function syncProgressAndOmr(part, qId) {
    const { done, total } = countAnswered();
    const fill = rootEl.querySelector('#progressFill');
    const txt = rootEl.querySelector('#progressCountText');
    const floatProg = rootEl.querySelector('#examFloatTimerProg');
    if (fill) fill.style.width = `${total ? Math.round((done / total) * 100) : 0}%`;
    if (txt) txt.textContent = `${done} / ${total} câu`;
    if (floatProg) floatProg.textContent = `${done}/${total}`;
    const omrBtn = rootEl.querySelector(`[data-omr="${qId}"]`);
    if (omrBtn) omrBtn.className = `omr-cell ${getOmrCellClass(part, qId, false, null)}`;
    scheduleDraftAutoSave();
  }

  function openSubmitConfirmModal() {
    const { done, total } = countAnswered();
    const unanswered = total - done;
    const p4Len = state.exam?.part4?.length || 0;
    const hasP4Img = getPart4Images(state.answers).length > 0;
    openModal({
      title: 'Xác nhận nộp bài thi',
      bodyHtml: `
        <p style="margin-top:0;">Bạn có chắc chắn muốn kết thúc và nộp bài ngay bây giờ?</p>
        ${
          total > 0
            ? `<div style="display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin:14px 0;">
                 <div class="rb-card" style="text-align:center;"><div class="rb-label">ĐÃ HOÀN THÀNH</div><div class="rb-score" style="color:var(--primary)">${done}/${total}</div></div>
                 <div class="rb-card" style="text-align:center;"><div class="rb-label">CHƯA XONG</div><div class="rb-score" style="color:${unanswered > 0 ? 'var(--danger)' : 'var(--success)'}">${unanswered}</div></div>
                 <div class="rb-card" style="text-align:center;"><div class="rb-label">ĐÃ ĐÁNH DẤU</div><div class="rb-score" style="color:var(--warning)">${state.flagged.size}</div></div>
               </div>`
            : ''
        }
        ${
          p4Len > 0
            ? hasP4Img
              ? `<div class="p4-confirm-box is-ok">
                   <strong>Phần IV (Tự luận • ${p4Len} câu):</strong> Đã tải 1 ảnh bài làm. Sau khi nộp, hệ thống cần khoảng <strong>10–30 giây</strong> để Gemini AI (ưu tiên Hydrogen) chấm điểm chi tiết.
                 </div>`
              : `<div class="p4-confirm-box is-warn">
                   <strong>Lưu ý Phần IV (${p4Len} câu tự luận):</strong> Bạn <strong>chưa tải ảnh bài làm</strong>. Nếu nộp ngay lúc này, Phần IV sẽ nhận 0 điểm.
                 </div>`
            : ''
        }
      `,
      footerHtml: `
        <button class="btn btn-secondary" id="modalContinueExam">Quay lại làm tiếp</button>
        <button class="btn btn-primary" id="modalConfirmSubmit">Nộp bài &amp; Chấm điểm</button>
      `,
      onMount: (modalEl) => {
        modalEl.querySelector('#modalContinueExam').addEventListener('click', closeModal);
        modalEl.querySelector('#modalConfirmSubmit').addEventListener('click', () => {
          closeModal();
          finalizeSubmission();
        });
      },
    });
  }

  function openExitConfirmModal() {
    if (state.strictTestMode) {
      openModal({
        title: 'Cảnh báo: Thoát = Nộp bài ngay!',
        dismissible: false,
        bodyHtml: `
          <p style="margin:0; color:var(--danger); font-weight:700;">
            Trong chế độ Bài kiểm tra, bạn không thể thoát ngang giữa chừng!
          </p>
          <p style="margin:10px 0 0; font-size:0.9rem;">
            Nếu xác nhận thoát khỏi phòng kiểm tra lúc này, hệ thống sẽ <strong>TỰ ĐỘNG NỘP BÀI NGAY LẬP TỨC</strong> theo những câu bạn đã làm.
          </p>
        `,
        footerHtml: `
          <button class="btn btn-primary" id="modalStay">Quay lại làm tiếp</button>
          <button class="btn btn-danger-outline" id="modalLeaveSubmit">Thoát &amp; Nộp bài ngay</button>
        `,
        onMount: (modalEl) => {
          modalEl.querySelector('#modalStay').addEventListener('click', () => {
            closeModal();
            if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
              document.documentElement.requestFullscreen().catch(() => {});
            }
          });
          modalEl.querySelector('#modalLeaveSubmit').addEventListener('click', () => {
            closeModal();
            finalizeSubmission();
          });
        },
      });
      return;
    }

    openModal({
      title: 'Thoát khỏi phòng thi?',
      bodyHtml: `<p style="margin:0;">Bài làm hiện tại chưa được nộp. Nếu thoát ra, các lựa chọn hiện tại sẽ không được lưu.</p>`,
      footerHtml: `
        <button class="btn btn-secondary" id="modalStay">Ở lại làm bài</button>
        <button class="btn btn-danger-outline" id="modalLeave">Thoát</button>
      `,
      onMount: (modalEl) => {
        modalEl.querySelector('#modalStay').addEventListener('click', closeModal);
        modalEl.querySelector('#modalLeave').addEventListener('click', () => {
          closeModal();
          clearTimer();
          teardownStrictMode(true);
          syncExamBodyTheme('');
          state.onExit?.();
        });
      },
    });
  }

  async function finalizeSubmission() {
    if (isSubmitting) return;
    isSubmitting = true;
    clearTimer();
    teardownStrictMode(true);
    const submitBtn = rootEl.querySelector('#btnSubmitExam');
    const prevBtnText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Đang gửi bài nộp...';
    }

    let res = gradeExam(state.exam, state.answers);
    const p4Imgs = getPart4Images(state.answers);
    const hasEssayToGrade = Boolean((state.exam?.part4?.length || 0) > 0 && p4Imgs.length > 0);
    if (hasEssayToGrade) {
      showAiGradingOverlay('Đang nộp bài & chấm Phần IV bằng Gemini AI...');
    }

    if (typeof state.onSubmitPersist === 'function') {
      const payload = {
        answers: state.answers,
        result: res,
        elapsedSeconds: state.elapsedSeconds,
        examSnapshot: state.shuffle ? state.exam : null,
      };
      const retryDelays = hasEssayToGrade ? [3000] : [2500, 5000];
      let lastErr = null;
      let persistedOut = null;
      for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
        try {
          persistedOut = await state.onSubmitPersist(payload);
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          const status = Number(err?.status || 0);
          const isClientErr = status >= 400 && status < 500;
          if (isClientErr || attempt >= retryDelays.length) break;
          showToast(`Đang kết nối lại máy chủ để lưu bài nộp (thử lại lần ${attempt + 1})...`, 'info');
          await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        }
      }
      hideAiGradingOverlay();
      if (lastErr) {
        isSubmitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = prevBtnText || 'Nộp bài thi';
        }
        showToast(lastErr.message || 'Không thể lưu bài nộp lên máy chủ. Vui lòng bấm Nộp bài lại.', 'error');
        return;
      }
      if (persistedOut?.submission?.result) {
        res = persistedOut.submission.result;
        state.submissionId = persistedOut.submission.id || '';
      }
      if (persistedOut?.essayWarning) {
        showToast(persistedOut.essayWarning, 'warning');
      }
    } else if (state.isPreview && hasEssayToGrade) {
      // Teacher preview mode: grade Part IV live via Gemini 4 Hydrogen without creating a student submission!
      try {
        const prevOut = await api.gradeEssayPreview({
          part4: state.exam.part4,
          part4Image: p4Imgs[0] || '',
          part4Images: p4Imgs,
        });
        if (prevOut?.part4) {
          res.part4 = prevOut.part4;
          const newTot = Math.round(((res.part1?.score || 0) + (res.part2?.score || 0) + (res.part3?.score || 0) + (res.part4.score || 0)) * 100) / 100;
          const newMax = Math.round(((res.part1?.max || 0) + (res.part2?.max || 0) + (res.part3?.max || 0) + (res.part4.max || 0)) * 100) / 100;
          res.totalScore = newTot;
          res.maxScore = newMax;
          res.percent = newMax > 0 ? Math.round((newTot / newMax) * 100) : 0;
        }
      } catch (err) {
        showToast(err?.message || 'Không thể chấm thử Phần IV bằng AI.', 'warning');
      } finally {
        hideAiGradingOverlay();
      }
    } else {
      hideAiGradingOverlay();
    }
    isSubmitting = false;
    teardownDraftAutoSave();
    clearLocalDraft();
    state.result = res;
    state.mode = 'review';
    state.strictTestMode = false;
    state.filter = 'all';
    setHeaderStatus('');
    showToast(`Đã nộp bài! Điểm số: ${formatScoreVN(res.totalScore)} / ${formatScoreVN(res.maxScore)}`, 'success');
    render(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return {
    startTaking,
    openReview,
    cleanup: () => {
      clearTimer();
      teardownStrictMode(true);
      teardownDraftAutoSave();
      syncExamBodyTheme('');
    },
    isTaking: () => state.mode === 'taking' && timerId !== null,
  };
}
