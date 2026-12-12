import { api } from './api.js?v=20261212b';
import { escapeHtml, escapeAttr } from './exam-engine.js?v=20261127p';
import { attachJellyTabs, scanAnimateUiPrimitives } from './ux-effects.js?v=20261125l';
import {
  OMR_TEMPLATES,
  OMR_TEMPLATE_LIST,
  OMR_PRESETS,
  cloneStructure,
  getStructureMaxPoints,
  getStructureTotalQuestions,
  gradeOmrSheet,
  formatScoreComma,
  normalizeTfString,
} from './omr-templates.js?v=20261211a';
import {
  detectFourCornersFromCanvas,
  scanImageCanvas,
  generateSampleFilledSheetCanvas,
} from './omr-engine.js?v=20261212g';

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const s = String(reader.result || '');
      const i = s.indexOf(',');
      resolve(i >= 0 ? s.slice(i + 1) : s);
    };
    reader.onerror = () => reject(new Error('Không đọc được tệp.'));
    reader.readAsDataURL(file);
  });
}

function loadImageFileToCanvas(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1800;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve(c);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Không mở được tệp ảnh.'));
    };
    img.src = url;
  });
}

function formatDateShortVN(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}

function downloadCsvFile(filename, rows) {
  const bom = '\uFEFF';
  const csv = rows
    .map((r) =>
      r
        .map((cell) => {
          const s = String(cell ?? '');
          return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(',')
    )
    .join('\r\n');
  const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}

function playScanBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1174, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.23);
  } catch {}
}

function computeExamAnalytics(exam) {
  const sheets = Array.isArray(exam?.sheets) ? exam.sheets : [];
  const st = cloneStructure(exam?.structure);
  const maxScore = getStructureMaxPoints(st) || 10;
  const scores = sheets.map((s) => Number(s?.grading?.totalScore || 0));
  const n = scores.length;
  const avg = n ? Math.round((scores.reduce((a, b) => a + b, 0) / n) * 100) / 100 : 0;
  const max = n ? Math.max(...scores) : 0;
  const min = n ? Math.min(...scores) : 0;
  const passThreshold = maxScore * 0.5;
  const passCount = scores.filter((s) => s >= passThreshold).length;
  const passPct = n ? Math.round((passCount / n) * 100) : 0;

  // Score distribution bins (0..maxScore)
  const binCount = maxScore <= 7.5 ? 7 : 10;
  const step = maxScore / binCount;
  const bins = Array.from({ length: binCount }, (_, idx) => {
    const lo = Math.round(idx * step * 10) / 10;
    const hi = Math.round((idx + 1) * step * 10) / 10;
    return { label: `${lo}-${hi}`, lo, hi, count: 0 };
  });
  scores.forEach((sc) => {
    let idx = Math.floor(sc / step);
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    bins[idx].count += 1;
  });

  // Per-question accuracy
  const questionStats = [];
  if (st.part1.enabled) {
    for (let i = 0; i < st.part1.count; i++) {
      let ok = 0;
      sheets.forEach((sh) => {
        if (sh?.grading?.part1?.details?.[i]?.correct) ok++;
      });
      questionStats.push({
        part: 1,
        label: `P1.C${i + 1}`,
        correct: ok,
        total: n,
        pct: n ? Math.round((ok / n) * 100) : 0,
      });
    }
  }
  if (st.part2.enabled) {
    for (let i = 0; i < st.part2.count; i++) {
      let fullOk = 0;
      let subSum = 0;
      sheets.forEach((sh) => {
        const sub = Number(sh?.grading?.part2?.details?.[i]?.subCorrect || 0);
        subSum += sub;
        if (sub === 4) fullOk++;
      });
      questionStats.push({
        part: 2,
        label: `P2.C${i + 1}`,
        correct: fullOk,
        total: n,
        pct: n ? Math.round((subSum / (n * 4)) * 100) : 0,
        note: 'TB 4 ý',
      });
    }
  }
  if (st.part3.enabled) {
    for (let i = 0; i < st.part3.count; i++) {
      let ok = 0;
      sheets.forEach((sh) => {
        if (sh?.grading?.part3?.details?.[i]?.correct) ok++;
      });
      questionStats.push({
        part: 3,
        label: `P3.C${i + 1}`,
        correct: ok,
        total: n,
        pct: n ? Math.round((ok / n) * 100) : 0,
      });
    }
  }

  return { n, avg, max, min, maxScore, passCount, passPct, bins, questionStats };
}

export function createOmrGraderController({ uiHelpers }) {
  const { showToast, openModal, closeModal } = uiHelpers;

  let mountEl = null;
  let cameraStream = null;
  let scanTimerId = 0;
  let autoAdvanceTimerId = 0;
  let detectLoopCanvas = null;
  let pendingSavePromise = null;
  let isScanningNow = false;
  let resizeHandler = null;

  function loadSavedAdvanceDelay() {
    try {
      const v = localStorage.getItem('omr_scan_advance_delay');
      if (v === 'manual' || v === '1' || v === '3' || v === '5') return v;
    } catch {}
    return '3';
  }

  function formatDelayShortLabel(delayVal) {
    if (delayVal === 'manual') return 'Tự chuyển';
    return `${delayVal} giây`;
  }

  const state = {
    loading: false,
    examsSummary: [],
    presets: [
      { id: 'ktdk', name: OMR_PRESETS.ktdk.label, builtin: true, structure: cloneStructure(OMR_PRESETS.ktdk.structure) },
      { id: 'tn', name: OMR_PRESETS.tn.label, builtin: true, structure: cloneStructure(OMR_PRESETS.tn.structure) },
    ],
    activeExamId: '',
    activeExam: null, // full exam with answerKeys & sheets
    // Desktop tab inside active exam: 'stats' | 'keys' | 'review' | 'info'
    desktopTab: 'stats',
    // Mobile TN Maker screen stack: 'list' | 'create' | 'hub' | 'keys' | 'key-edit' | 'scan' | 'review' | 'review-detail' | 'stats' | 'info'
    mobileScreen: 'list',
    // Create exam draft
    createDraft: null,
    // Answer key editor draft
    editingKeyCode: '',
    editingKeyOrigCode: '',
    editingKeyTab: 'answers', // 'code' | 'answers'
    editingKeyDraft: null, // { part1, part2, part3 }
    // Review selection & search
    selectedSheetId: '',
    reviewSearch: '',
    reviewSort: 'newest', // 'newest' | 'sbd' | 'score_desc' | 'score_asc'
    editingSheet: false,
    editingSheetTab: 'answers', // 'sbd' | 'code' | 'answers'
    editingSheetDraft: null, // { sbd, examCode, studentName, part1, part2, part3 }
    // Camera scanner state
    cameraError: '',
    cameraLocked: false,
    cameraAutoSnap: true,
    scanAdvanceDelay: loadSavedAdvanceDelay(), // 'manual' | '1' | '3' | '5'
    cameraSettingsOpen: false,
    lockStreak: 0,
    lastScanResult: null,
    sampleCounter: 0,
    zoomedSheetImg: '',
  };

  function isNativeMobileViewport() {
    return window.innerWidth <= 860;
  }

  function isMobileUiActive() {
    return isNativeMobileViewport();
  }

  function formatStructureBrief(structure) {
    const st = cloneStructure(structure);
    const parts = [];
    if (st.part1.enabled && st.part1.count > 0) parts.push(`${st.part1.count} P1 (${formatScoreComma(st.part1.totalPoints)}đ)`);
    if (st.part2.enabled && st.part2.count > 0) {
      const p2Pts = Math.round(st.part2.count * (st.part2.scores[3] || 1) * 100) / 100;
      parts.push(`${st.part2.count} ĐS (${formatScoreComma(p2Pts)}đ)`);
    }
    if (st.part3.enabled && st.part3.count > 0) parts.push(`${st.part3.count} TLN (${formatScoreComma(st.part3.totalPoints)}đ)`);
    return parts.length ? parts.join(' · ') : 'Chưa bật phần nào';
  }

  function makeNewCreateDraft() {
    const first = state.presets[0] || { id: 'ktdk', structure: OMR_PRESETS.ktdk.structure };
    return {
      title: '',
      className: '',
      templateId: 'bgd2025_3d',
      presetId: first.id,
      structure: cloneStructure(first.structure),
      savingPresetInline: false,
      newPresetName: '',
    };
  }

  function clearAutoAdvanceTimer() {
    if (autoAdvanceTimerId) {
      clearTimeout(autoAdvanceTimerId);
      autoAdvanceTimerId = 0;
    }
  }

  function stopCamera() {
    clearAutoAdvanceTimer();
    if (scanTimerId) {
      clearTimeout(scanTimerId);
      scanTimerId = 0;
    }
    if (cameraStream) {
      try {
        cameraStream.getTracks().forEach((t) => t.stop());
      } catch {}
      cameraStream = null;
    }
    state.cameraLocked = false;
    state.lockStreak = 0;
    state.cameraSettingsOpen = false;
    isScanningNow = false;
  }

  async function loadExamList({ autoSelect = true } = {}) {
    state.loading = true;
    render();
    try {
      const res = await api.getOmrExams();
      state.examsSummary = Array.isArray(res.exams) ? res.exams : [];
      if (Array.isArray(res.presets) && res.presets.length > 0) {
        state.presets = res.presets;
      }
      if (autoSelect && state.examsSummary.length > 0) {
        const keep = state.examsSummary.some((e) => e.id === state.activeExamId);
        const targetId = keep ? state.activeExamId : state.examsSummary[0].id;
        await loadExamDetail(targetId, { skipRender: true });
      } else if (state.examsSummary.length === 0) {
        state.activeExamId = '';
        state.activeExam = null;
      }
    } catch (err) {
      showToast(err.message || 'Không tải được danh sách bài chấm phiếu.', 'error');
    } finally {
      state.loading = false;
      render();
    }
  }

  async function loadExamDetail(examId, { skipRender = false } = {}) {
    if (!examId) return;
    try {
      const res = await api.getOmrExam(examId);
      state.activeExam = res.exam || null;
      state.activeExamId = state.activeExam?.id || '';
      const sheets = state.activeExam?.sheets || [];
      if (!sheets.some((s) => s.id === state.selectedSheetId)) {
        state.selectedSheetId = sheets[0]?.id || '';
      }
      const codes = Object.keys(state.activeExam?.answerKeys || {}).sort();
      if (!codes.includes(state.editingKeyCode)) {
        state.editingKeyCode = codes[0] || '';
      }
      if (!skipRender) render();
    } catch (err) {
      showToast(err.message || 'Không tải được chi tiết bài kiểm tra.', 'error');
    }
  }

  function syncSummaryFromActiveExam() {
    const ex = state.activeExam;
    if (!ex) return;
    const sheets = Array.isArray(ex.sheets) ? ex.sheets : [];
    const scores = sheets.map((s) => Number(s?.grading?.totalScore || 0));
    const summary = {
      id: ex.id,
      title: ex.title,
      className: ex.className || '',
      templateId: ex.templateId,
      presetId: ex.presetId,
      structure: ex.structure,
      createdAt: ex.createdAt,
      updatedAt: ex.updatedAt,
      answerKeyCodes: Object.keys(ex.answerKeys || {}).sort(),
      sheetCount: sheets.length,
      avgScore: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : null,
    };
    const idx = state.examsSummary.findIndex((x) => x.id === ex.id);
    if (idx >= 0) state.examsSummary[idx] = summary;
    else state.examsSummary.unshift(summary);
  }

  function regradeAllSheetsLocally(exam) {
    if (!exam || !Array.isArray(exam.sheets)) return;
    const keys = exam.answerKeys || {};
    exam.sheets.forEach((sh) => {
      const code = String(sh.examCode || '').trim();
      const keyObj = keys[code] || keys[code.replace(/[^0-9]/g, '')] || null;
      sh.grading = gradeOmrSheet(sh.detected || {}, keyObj, exam.structure);
    });
  }

  function openKeyEditorForCode(code) {
    const ex = state.activeExam;
    if (!ex) return;
    const tpl = OMR_TEMPLATES[ex.templateId] || OMR_TEMPLATES.bgd2025_3d;
    const st = cloneStructure(ex.structure);
    const existing = code ? ex.answerKeys?.[code] : null;
    const defCode = code || (tpl.madeDigits === 4 ? '0101' : '101');
    const p1 = Array.from({ length: st.part1.count }, (_, i) => existing?.part1?.[i] || '');
    const p2 = Array.from({ length: st.part2.count }, (_, i) => normalizeTfString(existing?.part2?.[i] || ''));
    const p3 = Array.from({ length: st.part3.count }, (_, i) => String(existing?.part3?.[i] ?? ''));
    state.editingKeyCode = defCode;
    state.editingKeyOrigCode = code || '';
    state.editingKeyDraft = { part1: p1, part2: p2, part3: p3 };
    state.editingKeyTab = code ? 'answers' : 'code';
    if (isMobileUiActive()) {
      state.mobileScreen = 'key-edit';
    }
    render();
  }

  async function saveKeyEditorDraft() {
    const ex = state.activeExam;
    if (!ex || !state.editingKeyDraft) return;
    const tpl = OMR_TEMPLATES[ex.templateId] || OMR_TEMPLATES.bgd2025_3d;
    let code = String(state.editingKeyCode || '').replace(/[^0-9A-Za-z]/g, '');
    if (!code) {
      showToast('Vui lòng nhập hoặc chọn Mã đề.', 'warning');
      return;
    }
    if (/^\d+$/.test(code) && code.length < tpl.madeDigits) {
      code = code.padStart(tpl.madeDigits, '0');
    }
    const nextKeys = { ...(ex.answerKeys || {}) };
    if (state.editingKeyOrigCode && state.editingKeyOrigCode !== code) {
      delete nextKeys[state.editingKeyOrigCode];
    }
    nextKeys[code] = {
      part1: [...state.editingKeyDraft.part1],
      part2: [...state.editingKeyDraft.part2],
      part3: [...state.editingKeyDraft.part3],
    };
    const nextExam = { ...ex, answerKeys: nextKeys };
    regradeAllSheetsLocally(nextExam);
    try {
      const res = await api.updateOmrExam(ex.id, { answerKeys: nextKeys, sheets: nextExam.sheets });
      state.activeExam = res.exam;
      state.editingKeyCode = code;
      state.editingKeyOrigCode = code;
      syncSummaryFromActiveExam();
      showToast(`Đã lưu đáp án mã đề ${code}.`, 'success');
      if (isMobileUiActive()) {
        state.mobileScreen = 'keys';
        state.editingKeyDraft = null;
      }
      render();
    } catch (err) {
      showToast(err.message || 'Không lưu được đáp án.', 'error');
    }
  }

  async function handleImportExcelFile(file) {
    const ex = state.activeExam;
    if (!ex || !file) return;
    try {
      const b64 = await fileToBase64(file);
      const res = await api.importOmrExcel(ex.id, { dataBase64: b64, filename: file.name });
      state.activeExam = res.exam;
      regradeAllSheetsLocally(state.activeExam);
      if ((state.activeExam.sheets || []).length > 0) {
        await api.updateOmrExam(ex.id, { sheets: state.activeExam.sheets });
      }
      syncSummaryFromActiveExam();
      const codes = res.importedCodes || [];
      if (codes.length && !state.editingKeyCode) {
        state.editingKeyCode = codes[0];
      }
      showToast(`Đã nhập ${codes.length} mã đề (${codes.join(', ')}) từ Excel!`, 'success');
      render();
    } catch (err) {
      showToast(err.message || 'Lỗi nhập file Excel đáp án.', 'error');
    }
  }

  function downloadSampleExcelCsv() {
    const ex = state.activeExam;
    const st = cloneStructure(ex?.structure);
    const tpl = OMR_TEMPLATES[ex?.templateId || 'bgd2025_3d'] || OMR_TEMPLATES.bgd2025_3d;
    const codes = tpl.madeDigits === 4 ? ['0101', '0102', '0103', '0104'] : ['101', '102', '103', '104'];
    const rows = [['Câu\\Mã Đề', ...codes]];
    const opts = ['A', 'B', 'C', 'D'];
    if (st.part1.enabled) {
      for (let i = 0; i < st.part1.count; i++) {
        rows.push([String(i + 1), ...codes.map((_, ci) => opts[(i + ci) % 4])]);
      }
    }
    if (st.part2.enabled) {
      const tfs = ['ĐSĐS', 'SSĐĐ', 'ĐĐSĐ', 'SĐĐS'];
      for (let i = 0; i < st.part2.count; i++) {
        rows.push([String(i + 1), ...codes.map((_, ci) => tfs[(i + ci) % 4])]);
      }
    }
    if (st.part3.enabled) {
      const vals = ['12', '4,5', '-3', '0,25', '50', '21'];
      for (let i = 0; i < st.part3.count; i++) {
        rows.push([String(i + 1), ...codes.map((_, ci) => vals[(i + ci) % vals.length])]);
      }
    }
    downloadCsvFile(`mau-dap-an-${tpl.madeDigits}so.csv`, rows);
    showToast('Đã tải file mẫu đáp án (mở được trực tiếp bằng Excel).', 'success');
  }

  function exportScoresCsv() {
    const ex = state.activeExam;
    if (!ex) return;
    const sheets = Array.isArray(ex.sheets) ? ex.sheets : [];
    const rows = [['STT', 'Số báo danh', 'Họ và tên', 'Mã đề', 'Đúng P1', 'Điểm P1', 'Điểm P2', 'Đúng P3', 'Điểm P3', 'Tổng điểm']];
    sheets.forEach((sh, idx) => {
      const g = sh.grading || {};
      rows.push([
        String(idx + 1),
        sh.sbd || '',
        sh.studentName || '',
        sh.examCode || '',
        `${g.part1?.correct || 0}/${g.part1?.total || 0}`,
        formatScoreComma(g.part1?.score || 0),
        formatScoreComma(g.part2?.score || 0),
        `${g.part3?.correct || 0}/${g.part3?.total || 0}`,
        formatScoreComma(g.part3?.score || 0),
        formatScoreComma(g.totalScore || 0),
      ]);
    });
    const safeTitle = (ex.title || 'bang-diem').replace(/[^0-9A-Za-zÀ-ỹ_-]+/g, '-');
    downloadCsvFile(`ket-qua-${safeTitle}.csv`, rows);
    showToast(`Đã xuất bảng điểm (${sheets.length} bài) ra file Excel (.csv).`, 'success');
  }

  function renderCameraResultCardHtml(last) {
    if (!last) return '';
    const isManual = state.scanAdvanceDelay === 'manual';
    const delaySec = isManual ? 0 : Number(state.scanAdvanceDelay) || 3;
    const saveStateText = last._saving ? 'Đang lưu...' : 'Đã lưu ✓';
    return `
      <div class="omr-cam-result-toast" data-scan-uid="${escapeAttr(last._uid || last.id || '')}">
        <div class="omr-crt-info">
          ${last.nameStripDataUrl ? `<img src="${escapeAttr(last.nameStripDataUrl)}" class="omr-crt-nameimg" alt="Tên HS" />` : ''}
          <div style="flex:1;min-width:0;">
            <div class="omr-crt-top-line">
              <span class="omr-crt-sbd">SBD ${escapeHtml(last.sbd)} · MĐ ${escapeHtml(last.examCode)}</span>
              <span class="omr-crt-save-badge ${last._saving ? 'is-saving' : 'is-saved'}" id="omrCrtSaveBadge">${saveStateText}</span>
            </div>
            <div class="omr-crt-score">${formatScoreComma(last.grading?.totalScore || 0)} điểm</div>
          </div>
        </div>
        ${
          !isManual
            ? `<div class="omr-cam-countdown-track"><div class="omr-cam-countdown-bar" style="animation-duration:${delaySec}s;"></div></div>`
            : ''
        }
        <div class="omr-crt-acts">
          <button type="button" class="btn btn-sm btn-secondary" id="btnOmrCamViewLast">Xem bài</button>
          <button type="button" class="btn btn-sm btn-primary" id="btnOmrCamNext">${isManual ? 'Chấm tiếp' : `Chấm ngay (${delaySec}s)`}</button>
        </div>
      </div>
    `;
  }

  function updateCameraResultSlotInPlace() {
    const slot = mountEl?.querySelector('#omrCamResultSlot');
    if (!slot) return;
    slot.innerHTML = renderCameraResultCardHtml(state.lastScanResult);
    slot.querySelector('#btnOmrCamNext')?.addEventListener('click', dismissScanResultAndResume);
    slot.querySelector('#btnOmrCamViewLast')?.addEventListener('click', openLastScannedSheetDetail);
  }

  function dismissScanResultAndResume() {
    clearAutoAdvanceTimer();
    state.lastScanResult = null;
    state.cameraLocked = false;
    state.lockStreak = 0;
    updateCameraResultSlotInPlace();
    updateCameraStatusDom();
    if (cameraStream && !scanTimerId) {
      scheduleCameraDetectLoop();
    }
  }

  async function openLastScannedSheetDetail() {
    clearAutoAdvanceTimer();
    if (pendingSavePromise) {
      try {
        await pendingSavePromise;
      } catch {}
    }
    const targetId = state.lastScanResult?.id || state.selectedSheetId;
    if (targetId) {
      state.selectedSheetId = targetId;
      state.lastScanResult = null;
      state.mobileScreen = 'review-detail';
      render();
    }
  }

  async function processScannedCanvas(srcCanvas, { preDetectedCorners = null } = {}) {
    const ex = state.activeExam;
    if (!ex || isScanningNow) return null;
    isScanningNow = true;
    const isLiveCamScreen = isMobileUiActive() && state.mobileScreen === 'scan';
    try {
      const res = scanImageCanvas(srcCanvas, ex.templateId, ex.structure, ex.answerKeys || {}, { preDetectedCorners });
      if (!res.ok) {
        showToast(res.error || 'Chưa nhận diện được phiếu.', 'warning');
        return null;
      }

      playScanBeep();
      try {
        navigator.vibrate?.(55);
      } catch {}

      const payload = {
        sbd: res.sbd,
        examCode: res.examCode,
        detected: res.detected,
        grading: res.grading,
        nameStripDataUrl: res.nameStripDataUrl,
        annotatedImageDataUrl: res.annotatedImageDataUrl,
      };

      // Fast path on mobile live camera: show score INSTANTLY in-place without restarting camera or blocking on network!
      if (isLiveCamScreen) {
        const uid = `scan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        const optimistic = { ...payload, id: '', _uid: uid, _saving: true };
        state.lastScanResult = optimistic;
        state.cameraSettingsOpen = false;
        const setSheet = mountEl?.querySelector('#omrCamSettingsSheet');
        if (setSheet) setSheet.classList.remove('is-open');
        updateCameraResultSlotInPlace();

        clearAutoAdvanceTimer();
        if (state.scanAdvanceDelay !== 'manual') {
          const delayMs = Math.max(1, Number(state.scanAdvanceDelay) || 3) * 1000;
          autoAdvanceTimerId = setTimeout(() => {
            autoAdvanceTimerId = 0;
            if (state.mobileScreen === 'scan' && state.lastScanResult?._uid === uid) {
              dismissScanResultAndResume();
            }
          }, delayMs);
        }

        const saveReq = api
          .saveOmrSheet(ex.id, payload)
          .then((saved) => {
            state.activeExam = saved.exam;
            state.selectedSheetId = saved.sheet?.id || state.selectedSheetId;
            syncSummaryFromActiveExam();
            if (state.lastScanResult && state.lastScanResult._uid === uid) {
              state.lastScanResult = { ...saved.sheet, _uid: uid, _saving: false };
              const badge = mountEl?.querySelector('#omrCrtSaveBadge');
              if (badge) {
                badge.textContent = 'Đã lưu ✓';
                badge.classList.remove('is-saving');
                badge.classList.add('is-saved');
              }
            }
            return saved.sheet;
          })
          .catch((err) => {
            showToast(err.message || 'Không lưu được kết quả chấm.', 'error');
            return null;
          })
          .finally(() => {
            if (pendingSavePromise === saveReq) pendingSavePromise = null;
          });
        pendingSavePromise = saveReq;
        return optimistic;
      }

      // Desktop / non-camera upload path
      try {
        const saved = await api.saveOmrSheet(ex.id, payload);
        state.activeExam = saved.exam;
        state.selectedSheetId = saved.sheet?.id || '';
        state.lastScanResult = saved.sheet;
        syncSummaryFromActiveExam();
        showToast(
          `Đã chấm: SBD ${res.sbd} · MĐ ${res.examCode} · ${formatScoreComma(res.grading.totalScore)} điểm`,
          'success'
        );
        render();
        return saved.sheet;
      } catch (err) {
        showToast(err.message || 'Không lưu được kết quả chấm.', 'error');
        return null;
      }
    } finally {
      isScanningNow = false;
    }
  }

  async function runSampleSheetScan() {
    const ex = state.activeExam;
    if (!ex) return;
    const canvas = generateSampleFilledSheetCanvas(
      ex.templateId,
      ex.structure,
      ex.answerKeys || {},
      state.sampleCounter++
    );
    await processScannedCanvas(canvas);
  }

  async function startLiveCamera() {
    stopCamera();
    state.cameraError = '';
    const videoEl = mountEl?.querySelector('#omrCamVideo');
    if (!videoEl) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      state.cameraError = 'Trình duyệt không hỗ trợ camera trực tiếp. Dùng nút "Tải ảnh" hoặc "Chấm thử" bên dưới.';
      updateCameraStatusDom();
      return;
    }
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      videoEl.srcObject = cameraStream;
      await videoEl.play();
      scheduleCameraDetectLoop();
    } catch (err) {
      state.cameraError =
        'Chưa mở được camera (máy tính không có webcam hoặc chưa cấp quyền). Bạn có thể dùng nút "Tải ảnh" ngay bên dưới!';
      updateCameraStatusDom();
    }
  }

  function captureVisibleVideoCanvas(videoEl, maxWidth = 900, reuseCanvas = null) {
    const vw = videoEl?.videoWidth || 0;
    const vh = videoEl?.videoHeight || 0;
    if (!vw || !vh) return null;
    const rect = videoEl.getBoundingClientRect();
    const dw = rect.width || vw;
    const dh = rect.height || vh;
    const videoRatio = vw / vh;
    const dispRatio = dw / dh;
    let sx = 0;
    let sy = 0;
    let sw = vw;
    let sh = vh;
    if (videoRatio > dispRatio) {
      sw = Math.round(vh * dispRatio);
      sx = Math.round((vw - sw) / 2);
    } else if (videoRatio < dispRatio) {
      sh = Math.round(vw / dispRatio);
      sy = Math.round((vh - sh) / 2);
    }
    const outScale = maxWidth && sw > maxWidth ? maxWidth / sw : 1;
    const outW = Math.max(1, Math.round(sw * outScale));
    const outH = Math.max(1, Math.round(sh * outScale));
    const c = reuseCanvas || document.createElement('canvas');
    if (c.width !== outW || c.height !== outH) {
      c.width = outW;
      c.height = outH;
    }
    c.getContext('2d', { willReadFrequently: true }).drawImage(videoEl, sx, sy, sw, sh, 0, 0, outW, outH);
    return c;
  }

  function updateCameraStatusDom() {
    const errEl = mountEl?.querySelector('#omrCamError');
    if (errEl) {
      errEl.textContent = state.cameraError || '';
      errEl.classList.toggle('hidden', !state.cameraError);
    }
    mountEl?.querySelectorAll('.omr-cam-corner').forEach((el) => {
      el.classList.toggle('is-locked', state.cameraLocked);
    });
    const guide = mountEl?.querySelector('.omr-cam-sheet-guide');
    if (guide) guide.classList.toggle('is-locked', state.cameraLocked);
    const badge = mountEl?.querySelector('#omrCamLockBadge');
    if (badge) {
      badge.textContent = state.cameraLocked ? 'Đã khóa 4 góc phiếu' : 'Căn 4 ô vuông đen vào 4 góc trắng';
      badge.classList.toggle('is-locked', state.cameraLocked);
    }
  }

  function scheduleCameraDetectLoop() {
    if (!cameraStream) return;
    if (scanTimerId) {
      clearTimeout(scanTimerId);
      scanTimerId = 0;
    }
    scanTimerId = setTimeout(async () => {
      scanTimerId = 0;
      const videoEl = mountEl?.querySelector('#omrCamVideo');
      if (!videoEl || !cameraStream || videoEl.readyState < 2 || !videoEl.videoWidth) {
        scheduleCameraDetectLoop();
        return;
      }
      // Pause detection while showing last result card or settings sheet
      if (state.lastScanResult || state.cameraSettingsOpen || isScanningNow) {
        return;
      }
      if (!detectLoopCanvas) detectLoopCanvas = document.createElement('canvas');
      const smallC = captureVisibleVideoCanvas(videoEl, 320, detectLoopCanvas);
      if (!smallC) {
        scheduleCameraDetectLoop();
        return;
      }
      const corners = detectFourCornersFromCanvas(smallC);
      if (corners) {
        state.cameraLocked = true;
        state.lockStreak += 1;
        updateCameraStatusDom();
        if (state.cameraAutoSnap && state.lockStreak >= 2 && !state.lastScanResult) {
          state.lockStreak = 0;
          // Capture crisp 900px frame and scale already-detected corners -> skip 2nd corner search!
          const fullC = captureVisibleVideoCanvas(videoEl, 900);
          if (fullC) {
            const sx = fullC.width / smallC.width;
            const sy = fullC.height / smallC.height;
            const scaledCorners = {
              tl: { x: corners.tl.x * sx, y: corners.tl.y * sy },
              tr: { x: corners.tr.x * sx, y: corners.tr.y * sy },
              bl: { x: corners.bl.x * sx, y: corners.bl.y * sy },
              br: { x: corners.br.x * sx, y: corners.br.y * sy },
              confidence: corners.confidence,
            };
            await processScannedCanvas(fullC, { preDetectedCorners: scaledCorners });
            if (state.lastScanResult) return;
          }
        }
      } else {
        state.cameraLocked = false;
        state.lockStreak = 0;
        updateCameraStatusDom();
      }
      scheduleCameraDetectLoop();
    }, 105);
  }

  async function captureCameraFrameNow() {
    if (state.lastScanResult) {
      dismissScanResultAndResume();
      return;
    }
    const videoEl = mountEl?.querySelector('#omrCamVideo');
    if (!videoEl || !videoEl.videoWidth) {
      showToast('Camera chưa sẵn sàng. Hãy dùng nút "Tải ảnh".', 'warning');
      return;
    }
    const c = captureVisibleVideoCanvas(videoEl, 900);
    if (!c) return;
    await processScannedCanvas(c);
  }

  function getFilteredSortedSheets(exam) {
    const sheets = [...(exam?.sheets || [])];
    const q = state.reviewSearch.trim().toLowerCase();
    const filtered = q
      ? sheets.filter(
          (s) =>
            String(s.sbd || '').toLowerCase().includes(q) ||
            String(s.examCode || '').toLowerCase().includes(q) ||
            String(s.studentName || '').toLowerCase().includes(q)
        )
      : sheets;
    if (state.reviewSort === 'sbd') {
      filtered.sort((a, b) => String(a.sbd || '').localeCompare(String(b.sbd || '')));
    } else if (state.reviewSort === 'score_desc') {
      filtered.sort((a, b) => Number(b.grading?.totalScore || 0) - Number(a.grading?.totalScore || 0));
    } else if (state.reviewSort === 'score_asc') {
      filtered.sort((a, b) => Number(a.grading?.totalScore || 0) - Number(b.grading?.totalScore || 0));
    }
    return filtered;
  }

  // =========================================================
  // SHARED SUB-RENDERERS: CREATE FORM, KEY EDITOR, STATS, REVIEW
  // =========================================================
  function renderStructurePartsEditorHtml(structure) {
    const st = cloneStructure(structure);
    const maxPts = getStructureMaxPoints(st);
    const totalQs = getStructureTotalQuestions(st);
    return `
      <!-- Phần 1 -->
      <div class="omr-part-box ${st.part1.enabled ? '' : 'is-off'}" data-omr-part="1">
        <div class="omr-part-box-head">
          <strong>Phần 1 — Trắc nghiệm nhiều lựa chọn</strong>
          <label class="omr-switch toggle-switch">
            <input type="checkbox" id="chkOmrP1" data-aui-skip="1" ${st.part1.enabled ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
        <div class="omr-part-collapse">
          <div class="omr-part-collapse-inner">
            <div class="omr-part-inputs">
              <label><span>Số câu (tối đa 40)</span><input type="number" id="inpOmrP1Count" class="input-control" min="0" max="40" value="${st.part1.count}" /></label>
              <label><span>Tổng điểm</span><input type="number" id="inpOmrP1Pts" class="input-control" min="0" max="10" step="0.25" value="${st.part1.totalPoints}" /></label>
            </div>
          </div>
        </div>
      </div>

      <!-- Phần 2 -->
      <div class="omr-part-box ${st.part2.enabled ? '' : 'is-off'}" data-omr-part="2">
        <div class="omr-part-box-head">
          <strong>Phần 2 — Trắc nghiệm Đúng / Sai</strong>
          <label class="omr-switch toggle-switch">
            <input type="checkbox" id="chkOmrP2" data-aui-skip="1" ${st.part2.enabled ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
        <div class="omr-part-collapse">
          <div class="omr-part-collapse-inner">
            <div class="omr-part-inputs">
              <label><span>Số câu (≤8)</span><input type="number" id="inpOmrP2Count" class="input-control" min="0" max="8" value="${st.part2.count}" /></label>
              <label><span>Đúng 1 ý</span><input type="number" id="inpOmrP2S1" class="input-control" step="0.05" value="${st.part2.scores[0]}" /></label>
              <label><span>Đúng 2 ý</span><input type="number" id="inpOmrP2S2" class="input-control" step="0.05" value="${st.part2.scores[1]}" /></label>
              <label><span>Đúng 3 ý</span><input type="number" id="inpOmrP2S3" class="input-control" step="0.05" value="${st.part2.scores[2]}" /></label>
              <label><span>Đúng 4 ý</span><input type="number" id="inpOmrP2S4" class="input-control" step="0.05" value="${st.part2.scores[3]}" /></label>
            </div>
          </div>
        </div>
      </div>

      <!-- Phần 3 -->
      <div class="omr-part-box ${st.part3.enabled ? '' : 'is-off'}" data-omr-part="3">
        <div class="omr-part-box-head">
          <strong>Phần 3 — Trả lời ngắn</strong>
          <label class="omr-switch toggle-switch">
            <input type="checkbox" id="chkOmrP3" data-aui-skip="1" ${st.part3.enabled ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
        <div class="omr-part-collapse">
          <div class="omr-part-collapse-inner">
            <div class="omr-part-inputs">
              <label><span>Số câu (tối đa 6)</span><input type="number" id="inpOmrP3Count" class="input-control" min="0" max="6" value="${st.part3.count}" /></label>
              <label><span>Tổng điểm</span><input type="number" id="inpOmrP3Pts" class="input-control" min="0" max="10" step="0.25" value="${st.part3.totalPoints}" /></label>
            </div>
          </div>
        </div>
      </div>

      <div class="omr-struct-summary">
        <span>Tổng số câu: <strong id="omrStructTotalQs">${totalQs}</strong></span>
        <span>Hệ điểm: <strong id="omrStructMaxPts">${formatScoreComma(maxPts)} điểm</strong></span>
      </div>
    `;
  }

  function renderCreateFormBody(draft, { isMobile = false, showSavePresetBtn = true } = {}) {
    const presets = state.presets || [];
    const matchedPreset = presets.some((p) => p.id === draft.presetId) ? draft.presetId : 'custom';

    return `
      <div class="omr-create-form ${isMobile ? 'is-mob' : ''}">
        <div class="omr-field-group">
          <label for="inpOmrTitle">Tên bài kiểm tra</label>
          <input id="inpOmrTitle" class="input-control" type="text" value="${escapeAttr(draft.title)}" placeholder="VD: Kiểm tra GK1 - Toán 12" autocomplete="off" />
        </div>

        <div class="omr-form-2col">
          <div class="omr-field-group">
            <label for="selOmrTemplate">Mẫu phiếu chấm</label>
            <select id="selOmrTemplate" class="input-control">
              ${OMR_TEMPLATE_LIST.map(
                (t) =>
                  `<option value="${escapeAttr(t.id)}" ${draft.templateId === t.id ? 'selected' : ''}>${escapeHtml(t.name)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="omr-field-group">
            <label for="inpOmrClass">Lớp học (tùy chọn)</label>
            <input id="inpOmrClass" class="input-control" type="text" value="${escapeAttr(draft.className)}" placeholder="VD: 12A1" autocomplete="off" />
          </div>
        </div>

        <div class="omr-field-group">
          <div class="omr-preset-label-row">
            <label for="selOmrPreset" style="margin:0;">Cấu trúc câu hỏi mẫu</label>
            <button type="button" class="omr-link-btn" id="btnOmrOpenPresetMgrInline">Quản lý mẫu (${presets.length})</button>
          </div>
          <div class="omr-preset-select-row">
            <select id="selOmrPreset" class="input-control">
              ${presets
                .map(
                  (p) =>
                    `<option value="${escapeAttr(p.id)}" ${matchedPreset === p.id ? 'selected' : ''}>${escapeHtml(p.name)} — ${escapeHtml(formatStructureBrief(p.structure))}</option>`
                )
                .join('')}
              <option value="custom" ${matchedPreset === 'custom' ? 'selected' : ''}>+ Tùy chỉnh cấu trúc mới...</option>
            </select>
            ${
              showSavePresetBtn
                ? `<button type="button" class="btn btn-secondary btn-sm omr-save-preset-trigger" id="btnOmrToggleSavePreset" title="Lưu cấu trúc đang chỉnh làm mẫu dùng lại lần sau">Lưu mẫu</button>`
                : ''
            }
          </div>
          <div class="omr-inline-save-wrap ${draft.savingPresetInline ? 'is-open' : ''}" id="omrInlineSaveWrap">
            <div class="omr-inline-save-inner">
              <div class="omr-inline-save-preset">
                <input id="inpOmrNewPresetName" class="input-control" type="text" value="${escapeAttr(draft.newPresetName || '')}" placeholder="Nhập tên mẫu mới (VD: KT 15 phút - 10 câu)" autocomplete="off" />
                <button type="button" class="btn btn-primary btn-sm" id="btnOmrConfirmSavePreset">Lưu</button>
                <button type="button" class="btn btn-ghost btn-sm" id="btnOmrCancelSavePreset">Hủy</button>
              </div>
            </div>
          </div>
        </div>

        ${renderStructurePartsEditorHtml(draft.structure)}
      </div>
    `;
  }

  function openSheetEditor(sh) {
    const ex = state.activeExam;
    if (!ex || !sh) return;
    const st = cloneStructure(ex.structure);
    const det = sh.detected || {};
    state.editingSheet = true;
    state.editingSheetTab = 'answers';
    state.editingSheetDraft = {
      sbd: String(sh.sbd || ''),
      examCode: String(sh.examCode || ''),
      studentName: String(sh.studentName || ''),
      part1: Array.from({ length: st.part1.count }, (_, i) => String(det.part1?.[i] || '').toUpperCase()),
      part2: Array.from({ length: st.part2.count }, (_, i) => normalizeTfString(det.part2?.[i] || '')),
      part3: Array.from({ length: st.part3.count }, (_, i) => String(det.part3?.[i] ?? '')),
    };
    if (isMobileUiActive()) {
      state.mobileScreen = 'sheet-edit';
    }
    render();
  }

  function closeSheetEditor() {
    state.editingSheet = false;
    state.editingSheetDraft = null;
    if (isMobileUiActive() && state.mobileScreen === 'sheet-edit') {
      state.mobileScreen = 'review-detail';
    }
    render();
  }

  async function saveSheetEditorDraft() {
    const ex = state.activeExam;
    const sh = (ex?.sheets || []).find((s) => s.id === state.selectedSheetId);
    const draft = state.editingSheetDraft;
    if (!ex || !sh || !draft) return;
    const st = cloneStructure(ex.structure);
    const sbd = String(draft.sbd || '').trim();
    const examCode = String(draft.examCode || '').trim();
    const studentName = String(draft.studentName || '').trim();
    const detected = {
      sbd,
      examCode,
      part1: [...draft.part1],
      part2: draft.part2.map((x) => normalizeTfString(x)),
      part3: draft.part3.map((x) => String(x ?? '').trim()),
    };
    const keyObj = ex.answerKeys?.[examCode] || ex.answerKeys?.[examCode.replace(/[^0-9]/g, '')] || null;
    const grading = gradeOmrSheet(detected, keyObj, st);
    try {
      const res = await api.updateOmrSheet(ex.id, sh.id, { sbd, examCode, studentName, detected, grading });
      state.activeExam = res.exam;
      state.editingSheet = false;
      state.editingSheetDraft = null;
      syncSummaryFromActiveExam();
      if (isMobileUiActive()) {
        state.mobileScreen = 'review-detail';
      }
      showToast(`Đã cập nhật & chấm lại: ${formatScoreComma(grading.totalScore)} điểm.`, 'success');
      render();
    } catch (err) {
      showToast(err.message || 'Không lưu được chỉnh sửa.', 'error');
    }
  }

  function renderDigitBubbleMatrixHtml({ value, digitCount, attrCol, attrVal, inputId, label }) {
    const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    const raw = String(value || '').replace(/[^0-9]/g, '');
    const padded = raw.padStart(digitCount, '-').slice(-digitCount);
    const compact = digitCount >= 7;

    return `
      <div class="omr-digit-matrix-wrap ${compact ? 'is-compact' : ''}">
        <div class="omr-digit-direct-row">
          <label for="${escapeAttr(inputId)}">${escapeHtml(label)}</label>
          <input id="${escapeAttr(inputId)}" class="omr-digit-direct-inp" type="text" maxlength="${digitCount}" value="${escapeAttr(value || '')}" placeholder="${'0'.repeat(digitCount)}" />
        </div>
        <div class="omr-digit-matrix">
          ${digits
            .map(
              (d) => `
            <div class="omr-dm-row">
              <span class="omr-dm-lbl">${d}</span>
              ${Array.from({ length: digitCount }, (_, col) => {
                const isSel = padded[col] === d;
                return `<button type="button" class="omr-bub ${compact ? 'is-sm' : ''} ${isSel ? 'is-on' : ''}" ${attrCol}="${col}" ${attrVal}="${d}">${d}</button>`;
              }).join('')}
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderUnifiedAnswersGridHtml({ structure, draft, targetPrefix, isMobile = false }) {
    const st = cloneStructure(structure);
    // targetPrefix: 'key' or 'sh'

    // Helper: split indices into vertical columns (column-first top-to-bottom numbering!)
    const splitIntoVerticalCols = (count, maxPerCol) => {
      const cols = [];
      for (let start = 0; start < count; start += maxPerCol) {
        const col = [];
        for (let i = start; i < Math.min(count, start + maxPerCol); i++) col.push(i);
        cols.push(col);
      }
      return cols;
    };

    const renderP1Row = (i) => {
      const cur = String(draft.part1?.[i] || '').toUpperCase();
      return `
        <div class="omr-ans-row">
          <span class="omr-q-circle">${i + 1}</span>
          <div class="omr-ans-bubs">
            ${['A', 'B', 'C', 'D']
              .map(
                (opt) =>
                  `<button type="button" class="omr-bub ${cur === opt ? 'is-on' : ''}" data-omr-ed="${targetPrefix}" data-omr-p1="${i}" data-omr-val="${opt}">${opt}</button>`
              )
              .join('')}
          </div>
        </div>
      `;
    };

    const renderP2QuestionRows = (qIdx) => {
      const tfStr = normalizeTfString(draft.part2?.[qIdx] || '');
      return ['a', 'b', 'c', 'd']
        .map((sub, sIdx) => {
          const ch = tfStr[sIdx] || '-';
          return `
            <div class="omr-ans-row">
              <span class="omr-q-circle">${qIdx + 1}${sub}</span>
              <div class="omr-ans-bubs">
                <button type="button" class="omr-bub is-tf-true ${ch === 'Đ' ? 'is-on' : ''}" data-omr-ed="${targetPrefix}" data-omr-p2q="${qIdx}" data-omr-p2s="${sIdx}" data-omr-val="Đ">Đ</button>
                <button type="button" class="omr-bub is-tf-false ${ch === 'S' ? 'is-on' : ''}" data-omr-ed="${targetPrefix}" data-omr-p2q="${qIdx}" data-omr-p2s="${sIdx}" data-omr-val="S">S</button>
              </div>
            </div>
          `;
        })
        .join('');
    };

    const renderP3Row = (i) => {
      const val = draft.part3?.[i] ?? '';
      return `
        <div class="omr-ans-row">
          <span class="omr-q-circle">${i + 1}</span>
          <input type="text" class="omr-p3-pill-inp" maxlength="6" data-omr-ed="${targetPrefix}" data-omr-p3="${i}" value="${escapeAttr(val)}" placeholder="____" />
        </div>
      `;
    };

    // Part 1 layout: centered single column on mobile; vertical columns (6/col for <=12, 10/col for >12) on laptop
    let p1Html = '';
    if (st.part1.enabled && st.part1.count > 0) {
      if (isMobile) {
        p1Html = `
          <div class="omr-ans-section">
            <div class="omr-ans-sec-head">Phần 1</div>
            <div class="omr-ans-col">${Array.from({ length: st.part1.count }, (_, i) => renderP1Row(i)).join('')}</div>
          </div>
        `;
      } else {
        const perCol = st.part1.count <= 12 ? Math.ceil(st.part1.count / 2) : 10;
        const cols = splitIntoVerticalCols(st.part1.count, Math.max(1, perCol));
        p1Html = `
          <div class="omr-ans-section">
            <div class="omr-ans-sec-head is-desk">Phần 1 (${st.part1.count} câu)</div>
            <div class="omr-vcols-wrap">
              ${cols
                .map(
                  (col) => `
                <div class="omr-vcol-card">
                  ${col.map((i) => renderP1Row(i)).join('')}
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `;
      }
    }

    // Part 2 layout: centered vertical rows on mobile; 1 vertical card per Câu (a,b,c,d top-to-bottom) on laptop!
    let p2Html = '';
    if (st.part2.enabled && st.part2.count > 0) {
      if (isMobile) {
        p2Html = `
          <div class="omr-ans-section">
            <div class="omr-ans-sec-head">Phần 2</div>
            <div class="omr-ans-p2-mob">
              ${Array.from({ length: st.part2.count }, (_, qIdx) => `<div class="omr-ans-p2-group">${renderP2QuestionRows(qIdx)}</div>`).join('')}
            </div>
          </div>
        `;
      } else {
        p2Html = `
          <div class="omr-ans-section">
            <div class="omr-ans-sec-head is-desk">Phần 2 — Đúng / Sai (${st.part2.count} câu)</div>
            <div class="omr-vcols-wrap is-p2">
              ${Array.from({ length: st.part2.count }, (_, qIdx) => `
                <div class="omr-vcol-card is-p2-card">
                  <div class="omr-vcol-card-title">Câu ${qIdx + 1}</div>
                  ${renderP2QuestionRows(qIdx)}
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }
    }

    // Part 3 layout: centered vertical column on mobile; vertical 2-column split on laptop
    let p3Html = '';
    if (st.part3.enabled && st.part3.count > 0) {
      if (isMobile) {
        p3Html = `
          <div class="omr-ans-section">
            <div class="omr-ans-sec-head">Phần 3</div>
            <div class="omr-ans-col">${Array.from({ length: st.part3.count }, (_, i) => renderP3Row(i)).join('')}</div>
          </div>
        `;
      } else {
        const perCol = Math.ceil(st.part3.count / 2);
        const cols = splitIntoVerticalCols(st.part3.count, Math.max(1, perCol));
        p3Html = `
          <div class="omr-ans-section">
            <div class="omr-ans-sec-head is-desk">Phần 3 — Trả lời ngắn (${st.part3.count} câu)</div>
            <div class="omr-vcols-wrap is-p3">
              ${cols
                .map(
                  (col) => `
                <div class="omr-vcol-card">
                  ${col.map((i) => renderP3Row(i)).join('')}
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `;
      }
    }

    return `<div class="omr-unified-answers ${isMobile ? 'is-mob' : 'is-desk'}">${p1Html}${p2Html}${p3Html}</div>`;
  }

  function renderBubbleKeyEditor(exam, { isMobile = false } = {}) {
    const tpl = OMR_TEMPLATES[exam.templateId] || OMR_TEMPLATES.bgd2025_3d;
    const draft = state.editingKeyDraft;
    if (!draft) return '';

    const codeGridHtml = renderDigitBubbleMatrixHtml({
      value: state.editingKeyCode,
      digitCount: tpl.madeDigits,
      attrCol: 'data-omr-code-col',
      attrVal: 'data-omr-code-val',
      inputId: 'inpOmrKeyCodeDirect',
      label: `Mã đề (${tpl.madeDigits} số)`,
    });

    const answersHtml = renderUnifiedAnswersGridHtml({
      structure: exam.structure,
      draft,
      targetPrefix: 'key',
      isMobile,
    });

    if (isMobile) {
      return `
        <div class="omr-mob-key-tabs cols-2">
          <button type="button" class="${state.editingKeyTab === 'code' ? 'active' : ''}" data-omr-keytab="code">MÃ ĐỀ (${escapeHtml(state.editingKeyCode || '...')})</button>
          <button type="button" class="${state.editingKeyTab === 'answers' ? 'active' : ''}" data-omr-keytab="answers">ĐÁP ÁN</button>
        </div>
        <div class="omr-mob-scroll-body is-clean-white" id="omrEditorScroll">
          ${state.editingKeyTab === 'code' ? codeGridHtml : answersHtml}
        </div>
      `;
    }

    return `
      <div class="omr-desk-key-editor">
        <div class="omr-desk-key-head">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <strong>Đang sửa Mã đề:</strong>
            <input id="inpOmrKeyCodeDirect" class="input-control" type="text" maxlength="${tpl.madeDigits}" value="${escapeAttr(state.editingKeyCode)}" style="width:96px;font-family:'JetBrains Mono',monospace;font-weight:700;text-align:center;" />
          </div>
          <div style="display:flex;gap:8px;">
            ${
              state.editingKeyOrigCode
                ? `<button type="button" class="btn btn-ghost btn-sm" id="btnOmrDeleteKey" style="color:#dc2626;">Xóa mã đề</button>`
                : ''
            }
            <button type="button" class="btn btn-primary btn-sm" id="btnOmrSaveKey">Lưu đáp án</button>
          </div>
        </div>
        ${answersHtml}
      </div>
    `;
  }

  function renderSheetSummaryCard(sh) {
    const g = sh?.grading || {};
    const p1 = g.part1 || { correct: 0, total: 0, score: 0 };
    const p2 = g.part2 || { total: 0, score: 0, details: [] };
    const p3 = g.part3 || { correct: 0, total: 0, score: 0 };

    return `
      <div class="omr-score-card">
        <div class="omr-score-card-top">
          <div class="omr-score-meta">
            <div><span class="omr-sc-lbl">Số báo danh</span> <strong>${escapeHtml(sh.sbd || 'Chưa rõ')}</strong></div>
            <div><span class="omr-sc-lbl">Mã đề</span> <strong>${escapeHtml(sh.examCode || '---')}</strong>${g.hasKey === false ? ' <span class="omr-nokey-tag">Chưa có đáp án mã này</span>' : ''}</div>
            ${sh.studentName ? `<div><span class="omr-sc-lbl">Họ tên</span> <strong>${escapeHtml(sh.studentName)}</strong></div>` : ''}
          </div>
          <div class="omr-score-big">
            <div class="omr-score-big-lbl">TỔNG ĐIỂM</div>
            <div class="omr-score-big-val">${escapeHtml(formatScoreComma(g.totalScore || 0))}</div>
          </div>
        </div>
        <div class="omr-score-breakdown">
          ${
            p1.total > 0
              ? `<div class="omr-sb-row"><span class="omr-sb-tag">P1</span><span class="omr-sb-mid">${p1.correct}/${p1.total} câu đúng</span><strong class="omr-sb-pts">${formatScoreComma(p1.score)}</strong></div>`
              : ''
          }
          ${
            p2.total > 0
              ? `<div class="omr-sb-row"><span class="omr-sb-tag">P2</span><span class="omr-sb-mid omr-p2-chips">${(p2.details || [])
                  .map(
                    (d) =>
                      `<span class="omr-p2-chip ${d.subCorrect === 4 ? 'is-full' : d.subCorrect >= 2 ? 'is-mid' : 'is-low'}">${d.subCorrect}/4</span>`
                  )
                  .join('')}</span><strong class="omr-sb-pts">${formatScoreComma(p2.score)}</strong></div>`
              : ''
          }
          ${
            p3.total > 0
              ? `<div class="omr-sb-row"><span class="omr-sb-tag">P3</span><span class="omr-sb-mid">${p3.correct}/${p3.total} câu đúng</span><strong class="omr-sb-pts">${formatScoreComma(p3.score)}</strong></div>`
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderSheetInlineEditor(exam, sh, { isMobile = false } = {}) {
    const tpl = OMR_TEMPLATES[exam.templateId] || OMR_TEMPLATES.bgd2025_3d;
    const draft = state.editingSheetDraft;
    if (!draft) return '';
    const codes = Object.keys(exam.answerKeys || {}).sort();

    if (isMobile) {
      const sbdGridHtml = renderDigitBubbleMatrixHtml({
        value: draft.sbd,
        digitCount: tpl.sbdDigits,
        attrCol: 'data-omr-sh-sbd-col',
        attrVal: 'data-omr-sh-sbd-val',
        inputId: 'inpEditShSbd',
        label: `Số báo danh (${tpl.sbdDigits} số)`,
      });
      const codeGridHtml = renderDigitBubbleMatrixHtml({
        value: draft.examCode,
        digitCount: tpl.madeDigits,
        attrCol: 'data-omr-sh-code-col',
        attrVal: 'data-omr-sh-code-val',
        inputId: 'inpEditShCode',
        label: `Mã đề (${tpl.madeDigits} số)`,
      });
      const answersHtml = renderUnifiedAnswersGridHtml({
        structure: exam.structure,
        draft,
        targetPrefix: 'sh',
        isMobile: true,
      });

      return `
        <div class="omr-mob-key-tabs cols-3">
          <button type="button" class="${state.editingSheetTab === 'sbd' ? 'active' : ''}" data-omr-shtab="sbd">SỐ BÁO DANH</button>
          <button type="button" class="${state.editingSheetTab === 'code' ? 'active' : ''}" data-omr-shtab="code">MÃ ĐỀ</button>
          <button type="button" class="${state.editingSheetTab === 'answers' ? 'active' : ''}" data-omr-shtab="answers">ĐÁP ÁN</button>
        </div>
        <div class="omr-mob-scroll-body is-clean-white" id="omrEditorScroll">
          ${state.editingSheetTab === 'sbd' ? sbdGridHtml : state.editingSheetTab === 'code' ? codeGridHtml : answersHtml}
        </div>
      `;
    }

    // Laptop unified bubble editor (clean vertical columns, ZERO overflowing dropdowns!)
    const answersHtml = renderUnifiedAnswersGridHtml({
      structure: exam.structure,
      draft,
      targetPrefix: 'sh',
      isMobile: false,
    });
    return `
      <div class="omr-desk-key-editor">
        <div class="omr-desk-key-head">
          <strong>Chỉnh sửa bài làm (tự động chấm lại)</strong>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-ghost btn-sm" id="btnCancelEditSheet">Hủy</button>
            <button type="button" class="btn btn-primary btn-sm" id="btnSaveEditSheet">Lưu &amp; Chấm lại</button>
          </div>
        </div>
        <div class="omr-sheet-meta-inputs">
          <label class="omr-field-group">
            <span>Số báo danh</span>
            <input id="inpEditShSbd" class="input-control mono" maxlength="${tpl.sbdDigits}" value="${escapeAttr(draft.sbd || '')}" />
          </label>
          <label class="omr-field-group">
            <span>Mã đề</span>
            <input id="inpEditShCode" class="input-control mono" list="omrCodesDatalist" maxlength="${tpl.madeDigits}" value="${escapeAttr(draft.examCode || '')}" />
            <datalist id="omrCodesDatalist">${codes.map((c) => `<option value="${escapeAttr(c)}"></option>`).join('')}</datalist>
          </label>
          <label class="omr-field-group">
            <span>Tên học sinh (tùy chọn)</span>
            <input id="inpEditShName" class="input-control" value="${escapeAttr(draft.studentName || '')}" placeholder="Nhập tên nếu muốn xuất bảng điểm" />
          </label>
        </div>
        ${answersHtml}
      </div>
    `;
  }

  function renderAnalyticsPanel(exam, { isMobile = false } = {}) {
    const stats = computeExamAnalytics(exam);
    const maxBin = Math.max(1, ...stats.bins.map((b) => b.count));

    if (stats.n === 0) {
      return `
        <div class="omr-empty-box">
          <h4>Chưa có bài chấm nào</h4>
          <p>Quét phiếu trên điện thoại hoặc tải ảnh phiếu từ máy để xem phổ điểm và phân tích câu hỏi.</p>
        </div>
      `;
    }

    return `
      <div class="omr-stats-wrap ${isMobile ? 'is-mob' : ''}">
        <div class="omr-kpi-grid">
          <div class="omr-kpi-card"><div class="omr-kpi-val">${stats.n}</div><div class="omr-kpi-lbl">Bài đã chấm</div></div>
          <div class="omr-kpi-card is-blue"><div class="omr-kpi-val">${formatScoreComma(stats.avg)}</div><div class="omr-kpi-lbl">Điểm TB / ${formatScoreComma(stats.maxScore)}</div></div>
          <div class="omr-kpi-card is-green"><div class="omr-kpi-val">${formatScoreComma(stats.max)}</div><div class="omr-kpi-lbl">Cao nhất</div></div>
          <div class="omr-kpi-card is-rose"><div class="omr-kpi-val">${formatScoreComma(stats.min)}</div><div class="omr-kpi-lbl">Thấp nhất</div></div>
          <div class="omr-kpi-card"><div class="omr-kpi-val">${stats.passPct}%</div><div class="omr-kpi-lbl">Đạt (≥ ${formatScoreComma(stats.maxScore * 0.5)}đ)</div></div>
        </div>

        <div class="omr-chart-card">
          <div class="omr-chart-head">
            <strong>Phổ điểm</strong>
            <span>Thang ${formatScoreComma(stats.maxScore)} điểm</span>
          </div>
          <div class="omr-bar-chart">
            ${stats.bins
              .map((b) => {
                const pct = Math.round((b.count / maxBin) * 100);
                return `
                  <div class="omr-bar-col">
                    <span class="omr-bar-num">${b.count || ''}</span>
                    <div class="omr-bar-track"><div class="omr-bar-fill" style="height:${pct}%;"></div></div>
                    <span class="omr-bar-lbl">${escapeHtml(b.label)}</span>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="omr-chart-card">
          <div class="omr-chart-head">
            <strong>Tỉ lệ làm đúng từng câu</strong>
            <span>Câu sai nhiều nổi bật màu đỏ</span>
          </div>
          <div class="omr-qacc-grid">
            ${stats.questionStats
              .map((q) => {
                const tone = q.pct >= 75 ? 'is-high' : q.pct >= 45 ? 'is-mid' : 'is-low';
                return `
                  <div class="omr-qacc-item ${tone}">
                    <div class="omr-qacc-top">
                      <strong>${escapeHtml(q.label)}</strong>
                      <span>${q.pct}%</span>
                    </div>
                    <div class="omr-qacc-bar"><i style="width:${q.pct}%;"></i></div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        ${
          !isMobile
            ? `
          <div class="omr-chart-card">
            <div class="omr-chart-head">
              <strong>Bảng điểm chi tiết (${stats.n} bài)</strong>
              <button type="button" class="btn btn-secondary btn-sm" id="btnOmrExportCsv">Xuất Excel (.csv)</button>
            </div>
            <div class="omr-table-scroll">
              <table class="omr-score-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Họ tên (ảnh cắt phiếu)</th>
                    <th>SBD</th>
                    <th>Mã đề</th>
                    <th>P1</th>
                    <th>P2</th>
                    <th>P3</th>
                    <th>Tổng điểm</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  ${(exam.sheets || [])
                    .map((sh, idx) => {
                      const g = sh.grading || {};
                      return `
                        <tr>
                          <td>${idx + 1}</td>
                          <td>
                            <div class="omr-tbl-namecell">
                              ${sh.nameStripDataUrl ? `<img src="${escapeAttr(sh.nameStripDataUrl)}" class="omr-name-strip-mini" alt="Tên HS" />` : ''}
                              ${sh.studentName ? `<span>${escapeHtml(sh.studentName)}</span>` : ''}
                            </div>
                          </td>
                          <td class="mono">${escapeHtml(sh.sbd || '-')}</td>
                          <td class="mono">${escapeHtml(sh.examCode || '-')}</td>
                          <td class="mono">${formatScoreComma(g.part1?.score || 0)}</td>
                          <td class="mono">${formatScoreComma(g.part2?.score || 0)}</td>
                          <td class="mono">${formatScoreComma(g.part3?.score || 0)}</td>
                          <td class="mono omr-tbl-total">${formatScoreComma(g.totalScore || 0)}</td>
                          <td>
                            <button type="button" class="btn btn-ghost btn-sm" data-omr-open-review="${escapeAttr(sh.id)}">Xem / Sửa</button>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  // =========================================================
  // RENDER: MOBILE TN MAKER APP SHELL (390px phone or Phone Preview)
  // =========================================================
  function renderMobileAppHtml() {
    const ex = state.activeExam;
    const screen = state.mobileScreen;

    // Screen: Exam List ("Kiểm tra")
    if (screen === 'list') {
      return `
        <div class="omr-mob-shell">
          <div class="omr-mob-header">
            <span class="omr-mob-title">Chấm phiếu trắc nghiệm</span>
            <div style="display:flex;gap:4px;">
              <button type="button" class="omr-mob-hdr-btn" id="btnOmrManagePresets" title="Quản lý mẫu cấu trúc" aria-label="Quản lý mẫu cấu trúc">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
              </button>
              <button type="button" class="omr-mob-hdr-btn" id="btnOmrMobRefresh" title="Làm mới" aria-label="Làm mới">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
              </button>
            </div>
          </div>
          <div class="omr-mob-body">
            ${
              state.examsSummary.length === 0
                ? `<div class="omr-empty-box" style="margin-top:30px;"><h4>Chưa có bài kiểm tra</h4><p>Bấm nút <strong>+</strong> góc dưới bên phải để tạo bài chấm mới (KTĐK hoặc TN).</p></div>`
                : state.examsSummary
                    .map((item) => {
                      const tpl = OMR_TEMPLATES[item.templateId] || OMR_TEMPLATES.bgd2025_3d;
                      const totalQ = getStructureTotalQuestions(item.structure);
                      return `
                        <button type="button" class="omr-mob-exam-card" data-omr-mob-open="${escapeAttr(item.id)}">
                          <div class="omr-mec-left">
                            <div class="omr-mec-top">
                              <strong>${escapeHtml(item.title)}</strong>
                              ${item.className ? `<span class="omr-mec-cls">${escapeHtml(item.className)}</span>` : ''}
                            </div>
                            <div class="omr-mec-sub">
                              <span>${escapeHtml(tpl.shortName)}</span>
                              <span>${formatDateShortVN(item.createdAt)}</span>
                              <span>${item.sheetCount || 0} bài</span>
                            </div>
                          </div>
                          <div class="omr-mec-right">
                            <span class="omr-mec-qlbl">Số câu</span>
                            <strong>${totalQ}</strong>
                          </div>
                        </button>
                      `;
                    })
                    .join('')
            }
          </div>
          <button type="button" class="omr-mob-fab" id="btnOmrMobCreate" title="Tạo bài mới" aria-label="Tạo bài mới">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
        </div>
      `;
    }

    // Screen: Create New Exam
    if (screen === 'create') {
      const draft = state.createDraft || makeNewCreateDraft();
      state.createDraft = draft;
      return `
        <div class="omr-mob-shell">
          <div class="omr-mob-header">
            <button type="button" class="omr-mob-hdr-btn" data-omr-mob-nav="list" aria-label="Quay lại">‹</button>
            <span class="omr-mob-title">Tạo bài mới</span>
            <span style="width:32px;"></span>
          </div>
          <div class="omr-mob-body">
            ${renderCreateFormBody(draft, { isMobile: true })}
            <div class="omr-mob-form-actions">
              <button type="button" class="btn btn-ghost" data-omr-mob-nav="list">HUỶ</button>
              <button type="button" class="btn btn-primary" id="btnOmrCreateConfirm">TẠO BÀI</button>
            </div>
          </div>
        </div>
      `;
    }

    if (!ex) {
      state.mobileScreen = 'list';
      return renderMobileAppHtml();
    }

    const tpl = OMR_TEMPLATES[ex.templateId] || OMR_TEMPLATES.bgd2025_3d;
    const keyCodes = Object.keys(ex.answerKeys || {}).sort();
    const sheetCount = (ex.sheets || []).length;

    // Screen: Exam Hub ("Bài thi" — exact TN Maker 5-row menu!)
    if (screen === 'hub') {
      return `
        <div class="omr-mob-shell">
          <div class="omr-mob-header">
            <button type="button" class="omr-mob-hdr-btn" data-omr-mob-nav="list" aria-label="Quay lại">‹</button>
            <span class="omr-mob-title">Bài thi</span>
            <span style="width:32px;"></span>
          </div>
          <div class="omr-mob-body">
            <div class="omr-mob-hub-banner">
              <div class="omr-mhb-title">${escapeHtml(ex.title)}</div>
              <div class="omr-mhb-meta">${escapeHtml(tpl.name)} · ${getStructureTotalQuestions(ex.structure)} câu · ${formatScoreComma(getStructureMaxPoints(ex.structure))}đ</div>
            </div>

            <div class="omr-mob-menu-list">
              <button type="button" class="omr-mob-menu-item" data-omr-mob-nav="keys">
                <span class="omr-mmi-ico is-amber">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>
                </span>
                <span class="omr-mmi-text"><strong>Đáp án</strong><small>${keyCodes.length} mã đề</small></span>
                <span class="omr-mmi-chev">›</span>
              </button>

              <button type="button" class="omr-mob-menu-item" data-omr-mob-nav="scan">
                <span class="omr-mmi-ico is-blue">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                </span>
                <span class="omr-mmi-text"><strong>Chấm bài</strong><small>Quét camera phiếu trắc nghiệm</small></span>
                <span class="omr-mmi-chev">›</span>
              </button>

              <button type="button" class="omr-mob-menu-item" data-omr-mob-nav="review">
                <span class="omr-mmi-ico is-emerald">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                </span>
                <span class="omr-mmi-text"><strong>Xem lại</strong><small>${sheetCount} bài đã chấm</small></span>
                <span class="omr-mmi-chev">›</span>
              </button>

              <button type="button" class="omr-mob-menu-item" data-omr-mob-nav="stats">
                <span class="omr-mmi-ico is-indigo">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                </span>
                <span class="omr-mmi-text"><strong>Thống kê</strong><small>Phổ điểm &amp; tỉ lệ câu đúng</small></span>
                <span class="omr-mmi-chev">›</span>
              </button>

              <button type="button" class="omr-mob-menu-item" data-omr-mob-nav="info">
                <span class="omr-mmi-ico is-slate">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                </span>
                <span class="omr-mmi-text"><strong>Thông tin</strong><small>Cấu trúc đề &amp; mẫu phiếu</small></span>
                <span class="omr-mmi-chev">›</span>
              </button>
            </div>
          </div>
        </div>
      `;
    }

    // Screen: Answer Keys List
    if (screen === 'keys') {
      return `
        <div class="omr-mob-shell">
          <div class="omr-mob-header">
            <button type="button" class="omr-mob-hdr-btn" data-omr-mob-nav="hub" aria-label="Quay lại">‹</button>
            <span class="omr-mob-title">Đáp án</span>
            <div style="display:flex;gap:4px;">
              <button type="button" class="omr-mob-hdr-btn" id="btnOmrImportExcel" title="Nhập Excel đáp án">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              </button>
              <button type="button" class="omr-mob-hdr-btn" id="btnOmrAddKey" title="Thêm mã đề">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              </button>
            </div>
          </div>
          <div class="omr-mob-body">
            <div class="omr-mob-key-actions">
              <button type="button" class="btn btn-primary btn-sm" id="btnOmrImportExcelInline" style="flex:1;">Nhập file Excel (.xlsx)</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btnOmrDownloadSample">File mẫu</button>
            </div>
            ${
              keyCodes.length === 0
                ? `<div class="omr-empty-box"><h4>Chưa có đáp án</h4><p>Bấm <strong>Nhập file Excel</strong> để nạp nhanh toàn bộ mã đề, hoặc bấm <strong>+</strong> để nhập tay.</p></div>`
                : `<div class="omr-mob-code-list">
                    ${keyCodes
                      .map(
                        (code) => `
                      <button type="button" class="omr-mob-code-row" data-omr-edit-key="${escapeAttr(code)}">
                        <span>Mã đề</span>
                        <strong>${escapeHtml(code)}</strong>
                      </button>
                    `
                      )
                      .join('')}
                  </div>`
            }
          </div>
        </div>
      `;
    }

    // Screen: Edit Single Answer Key (TN Maker MÃ ĐỀ | ĐÁP ÁN tabs)
    if (screen === 'key-edit') {
      return `
        <div class="omr-mob-shell">
          <div class="omr-mob-header">
            <button type="button" class="omr-mob-hdr-btn" data-omr-mob-nav="keys" aria-label="Quay lại">‹</button>
            <span class="omr-mob-title">Mã đề ${escapeHtml(state.editingKeyCode || '')}</span>
            <button type="button" class="omr-mob-hdr-btn" id="btnOmrSaveKey" title="Lưu đáp án">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
            </button>
          </div>
          ${renderBubbleKeyEditor(ex, { isMobile: true })}
        </div>
      `;
    }

    // Screen: Live Mobile Camera Scanner (exact TN Maker 4-corner white boxes!)
    if (screen === 'scan') {
      const last = state.lastScanResult;
      return `
        <div class="omr-mob-shell is-camera">
          <div class="omr-cam-stage">
            <video id="omrCamVideo" class="omr-cam-video" playsinline muted autoplay></video>
            <div class="omr-cam-overlay">
              <div class="omr-cam-top-bar">
                <button type="button" class="omr-cam-pill-btn" data-omr-mob-nav="hub">‹ Thoát</button>
                <span class="omr-cam-tpl-pill">${escapeHtml(tpl.shortName)}</span>
                <button type="button" class="omr-cam-pill-btn ${state.cameraAutoSnap ? 'is-on' : ''}" id="btnOmrToggleAutoSnap">
                  ${state.cameraAutoSnap ? 'Tự chụp: Bật' : 'Tự chụp: Tắt'}
                </button>
              </div>

              <!-- 4 Corner Target Boxes matching TN Maker 00:28 -->
              <div class="omr-cam-frame-box">
                <div class="omr-cam-sheet-guide ${state.cameraLocked ? 'is-locked' : ''}">
                  <span class="omr-cam-corner is-tl ${state.cameraLocked ? 'is-locked' : ''}"></span>
                  <span class="omr-cam-corner is-tr ${state.cameraLocked ? 'is-locked' : ''}"></span>
                  <span class="omr-cam-corner is-bl ${state.cameraLocked ? 'is-locked' : ''}"></span>
                  <span class="omr-cam-corner is-br ${state.cameraLocked ? 'is-locked' : ''}"></span>
                  <div class="omr-cam-guide-chip ${state.cameraLocked ? 'is-locked' : ''}" id="omrCamLockBadge">
                    Căn 4 ô vuông đen vào 4 góc trắng
                  </div>
                  <div class="omr-cam-error-chip ${state.cameraError ? '' : 'hidden'}" id="omrCamError">${escapeHtml(state.cameraError)}</div>
                </div>
              </div>

              <div id="omrCamResultSlot">${renderCameraResultCardHtml(last)}</div>

              <div class="omr-cam-settings-sheet ${state.cameraSettingsOpen ? 'is-open' : ''}" id="omrCamSettingsSheet">
                <div class="omr-cs-head">
                  <strong>Thời gian chuyển giữa các bài</strong>
                  <button type="button" class="omr-cs-close" id="btnOmrCloseCamSettings" aria-label="Đóng">✕</button>
                </div>
                <div class="omr-cam-delay-pills">
                  ${[
                    { val: 'manual', label: 'Tự chuyển' },
                    { val: '1', label: '1 giây' },
                    { val: '3', label: '3 giây' },
                    { val: '5', label: '5 giây' },
                  ]
                    .map(
                      (opt) => `
                    <button type="button" class="omr-delay-pill ${state.scanAdvanceDelay === opt.val ? 'active' : ''}" data-omr-delay="${opt.val}">
                      ${opt.label}
                    </button>
                  `
                    )
                    .join('')}
                </div>
              </div>

              <div class="omr-cam-bottom-bar">
                <button type="button" class="omr-cam-side-btn" id="btnOmrUploadPhoto">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                  <span>Tải ảnh</span>
                </button>
                <button type="button" class="omr-cam-shutter" id="btnOmrCamShutter" title="Chụp &amp; chấm ngay" aria-label="Chụp và chấm ngay"></button>
                <button type="button" class="omr-cam-side-btn ${state.cameraSettingsOpen ? 'is-active' : ''}" id="btnOmrCamSettings" aria-label="Cài đặt tốc độ chấm">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="3"/>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                  </svg>
                  <span id="omrCamDelayLbl">${formatDelayShortLabel(state.scanAdvanceDelay)}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // Screen: Review List ("Xem lại" — cropped handwritten name strips!)
    if (screen === 'review') {
      const sheets = getFilteredSortedSheets(ex);
      return `
        <div class="omr-mob-shell">
          <div class="omr-mob-header">
            <button type="button" class="omr-mob-hdr-btn" data-omr-mob-nav="hub" aria-label="Quay lại">‹</button>
            <span class="omr-mob-title">Xem lại (${sheets.length})</span>
            <button type="button" class="omr-mob-hdr-btn" id="btnOmrExportCsv" title="Xuất bảng điểm">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            </button>
          </div>
          <div class="omr-mob-body">
            <div class="omr-mob-review-tools">
              <input id="inpOmrRevSearch" class="input-control" type="search" value="${escapeAttr(state.reviewSearch)}" placeholder="Tìm SBD, mã đề..." />
              <select id="selOmrRevSort" class="input-control" style="max-width:130px;">
                <option value="newest" ${state.reviewSort === 'newest' ? 'selected' : ''}>Mới nhất</option>
                <option value="sbd" ${state.reviewSort === 'sbd' ? 'selected' : ''}>Theo SBD</option>
                <option value="score_desc" ${state.reviewSort === 'score_desc' ? 'selected' : ''}>Điểm cao → thấp</option>
                <option value="score_asc" ${state.reviewSort === 'score_asc' ? 'selected' : ''}>Điểm thấp → cao</option>
              </select>
            </div>

            ${
              sheets.length === 0
                ? `<div class="omr-empty-box"><h4>Chưa có bài chấm nào</h4><p>Vào mục <strong>Chấm bài</strong> để quét phiếu bằng camera hoặc tải ảnh phiếu lên.</p></div>`
                : `<div class="omr-mob-sheet-list">
                    ${sheets
                      .map(
                        (sh) => `
                      <button type="button" class="omr-mob-sheet-row" data-omr-mob-sheet="${escapeAttr(sh.id)}">
                        <div class="omr-msr-name">
                          ${
                            sh.nameStripDataUrl
                              ? `<img src="${escapeAttr(sh.nameStripDataUrl)}" alt="Họ tên thí sinh" />`
                              : `<span class="omr-msr-fallback">${escapeHtml(sh.studentName || 'Phiếu đã chấm')}</span>`
                          }
                        </div>
                        <div class="omr-msr-score">
                          <span class="omr-msr-sbd">${escapeHtml(sh.sbd || '---')}</span>
                          <strong class="omr-msr-pts">${formatScoreComma(sh.grading?.totalScore || 0)}</strong>
                        </div>
                      </button>
                    `
                      )
                      .join('')}
                  </div>`
            }
          </div>
        </div>
      `;
    }

    // Screen: Mobile Edit Single Graded Sheet (EXACT TN Maker 3-tab editor: SỐ BÁO DANH | MÃ ĐỀ | ĐÁP ÁN!)
    if (screen === 'sheet-edit') {
      const sh = (ex.sheets || []).find((s) => s.id === state.selectedSheetId);
      if (!sh || !state.editingSheetDraft) {
        state.mobileScreen = 'review-detail';
        return renderMobileAppHtml();
      }
      return `
        <div class="omr-mob-shell">
          <div class="omr-mob-header">
            <button type="button" class="omr-mob-hdr-btn" id="btnCancelEditSheet" aria-label="Quay lại">‹</button>
            <span class="omr-mob-title">Sửa bài · ${escapeHtml(state.editingSheetDraft.sbd || 'HS')}</span>
            <button type="button" class="omr-mob-hdr-btn" id="btnSaveEditSheet" title="Lưu và chấm lại">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
            </button>
          </div>
          ${renderSheetInlineEditor(ex, sh, { isMobile: true })}
        </div>
      `;
    }

    // Screen: Review Sheet Detail ("Chi tiết" — exact TN Maker 00:34!)
    if (screen === 'review-detail') {
      const sheets = getFilteredSortedSheets(ex);
      const curIdx = sheets.findIndex((s) => s.id === state.selectedSheetId);
      const sh = sheets[curIdx] || sheets[0] || null;
      if (!sh) {
        state.mobileScreen = 'review';
        return renderMobileAppHtml();
      }
      return `
        <div class="omr-mob-shell">
          <div class="omr-mob-header">
            <button type="button" class="omr-mob-hdr-btn" data-omr-mob-nav="review" aria-label="Quay lại">‹</button>
            <span class="omr-mob-title">Chi tiết (${curIdx + 1}/${sheets.length})</span>
            <div style="display:flex;gap:4px;">
              <button type="button" class="omr-mob-hdr-btn" id="btnOmrToggleEditSheet" title="Chỉnh sửa bài">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              </button>
              <button type="button" class="omr-mob-hdr-btn" id="btnOmrDeleteSheet" title="Xóa bài này">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
              </button>
            </div>
          </div>
          <div class="omr-mob-body">
            <div class="omr-detail-pager">
              <button type="button" class="btn btn-ghost btn-sm" id="btnOmrPrevSheet" ${curIdx <= 0 ? 'disabled' : ''}>‹ Bài trước</button>
              <button type="button" class="btn btn-ghost btn-sm" id="btnOmrNextSheet" ${curIdx >= sheets.length - 1 ? 'disabled' : ''}>Bài sau ›</button>
            </div>
            ${renderSheetSummaryCard(sh)}
            ${
              sh.annotatedImageDataUrl
                ? `<div class="omr-annotated-wrap"><img src="${escapeAttr(sh.annotatedImageDataUrl)}" class="omr-annotated-img" id="imgOmrAnnotated" alt="Phiếu đã chấm" /></div>`
                : ''
            }
          </div>
        </div>
      `;
    }

    // Screen: Mobile Analytics
    if (screen === 'stats') {
      return `
        <div class="omr-mob-shell">
          <div class="omr-mob-header">
            <button type="button" class="omr-mob-hdr-btn" data-omr-mob-nav="hub" aria-label="Quay lại">‹</button>
            <span class="omr-mob-title">Thống kê</span>
            <button type="button" class="omr-mob-hdr-btn" id="btnOmrExportCsv" title="Xuất Excel">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            </button>
          </div>
          <div class="omr-mob-body">
            ${renderAnalyticsPanel(ex, { isMobile: true })}
          </div>
        </div>
      `;
    }

    // Screen: Mobile Info & Settings
    return `
      <div class="omr-mob-shell">
        <div class="omr-mob-header">
          <button type="button" class="omr-mob-hdr-btn" data-omr-mob-nav="hub" aria-label="Quay lại">‹</button>
          <span class="omr-mob-title">Thông tin bài thi</span>
          <span style="width:32px;"></span>
        </div>
        <div class="omr-mob-body">
          ${renderInfoPanel(ex, { isMobile: true })}
        </div>
      </div>
    `;
  }

  function renderInfoPanel(exam) {
    const draft = {
      title: exam.title,
      className: exam.className || '',
      templateId: exam.templateId || 'bgd2025_3d',
      presetId: exam.presetId || 'custom',
      structure: cloneStructure(exam.structure),
    };
    return `
      <div class="omr-info-panel">
        ${renderCreateFormBody(draft, { isMobile: false })}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;flex-wrap:wrap;">
          <button type="button" class="btn btn-danger btn-sm" id="btnOmrDeleteExam">Xóa bài kiểm tra này</button>
          <button type="button" class="btn btn-primary" id="btnOmrSaveExamInfo">Lưu thay đổi cấu trúc</button>
        </div>
      </div>
    `;
  }

  // =========================================================
  // RENDER: LAPTOP WORKSPACE (Management, Keys, Review, Analytics — NO Camera!)
  // =========================================================
  function renderDesktopHtml() {
    const ex = state.activeExam;
    const keyCodes = Object.keys(ex?.answerKeys || {}).sort();
    const sheets = ex ? getFilteredSortedSheets(ex) : [];
    const activeSheet = sheets.find((s) => s.id === state.selectedSheetId) || sheets[0] || null;
    const tpl = ex ? OMR_TEMPLATES[ex.templateId] || OMR_TEMPLATES.bgd2025_3d : null;

    return `
      <div class="omr-desk-shell">
        <div class="omr-desk-topbar">
          <div class="omr-dt-left">
            <h2 class="omr-dt-title">CHẤM PHIẾU TRẮC NGHIỆM</h2>
          </div>
          <div class="omr-dt-right">
            <button
              type="button"
              class="omr-icon-btn"
              id="btnOmrManagePresets"
              data-tooltip="Mẫu cấu trúc (${state.presets.length})"
              aria-label="Quản lý mẫu cấu trúc"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 2 7 12 12 22 7 12 2"/>
                <polyline points="2 17 12 22 22 17"/>
                <polyline points="2 12 12 17 22 12"/>
              </svg>
              <span class="omr-icon-badge" id="omrPresetCountBadge">${state.presets.length}</span>
            </button>
            <button
              type="button"
              class="omr-icon-btn is-primary"
              id="btnOmrDeskCreate"
              data-tooltip="Tạo bài chấm phiếu mới"
              aria-label="Tạo bài chấm phiếu mới"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="omr-desk-grid">
            <!-- Left Exam Sidebar -->
            <aside class="omr-desk-sidebar">
              <div class="omr-sb-head">
                <strong>Danh sách bài kiểm tra (${state.examsSummary.length})</strong>
              </div>
              <div class="omr-sb-list">
                ${
                  state.examsSummary.length === 0
                    ? `<div class="omr-sb-empty">Chưa có bài kiểm tra nào. Bấm <strong>+ Tạo bài mới</strong> để bắt đầu.</div>`
                    : state.examsSummary
                        .map((item) => {
                          const t = OMR_TEMPLATES[item.templateId] || OMR_TEMPLATES.bgd2025_3d;
                          const isAct = item.id === state.activeExamId;
                          return `
                            <button type="button" class="omr-sb-item ${isAct ? 'active' : ''}" data-omr-desk-select="${escapeAttr(item.id)}">
                              <div class="omr-sbi-title">${escapeHtml(item.title)}</div>
                              <div class="omr-sbi-meta">
                                <span>${escapeHtml(t.shortName)}</span>
                                ${item.className ? `<span>${escapeHtml(item.className)}</span>` : ''}
                              </div>
                              <div class="omr-sbi-foot">
                                <span>${item.answerKeyCodes?.length || 0} mã đề · ${item.sheetCount || 0} bài</span>
                                ${item.avgScore !== null && item.avgScore !== undefined ? `<strong>TB ${formatScoreComma(item.avgScore)}</strong>` : ''}
                              </div>
                            </button>
                          `;
                        })
                        .join('')
                }
              </div>
            </aside>

            <!-- Right Main Workspace -->
            <section class="omr-desk-main">
              ${
                !ex
                  ? `
                <div class="omr-empty-box" style="margin:48px auto;">
                  <h4>Chọn hoặc tạo bài kiểm tra</h4>
                  <p>Hỗ trợ chuẩn 2 mẫu phiếu BGD-2025 (Mã đề 3 số &amp; 4 số), nhập đáp án nhanh từ file Excel và đồng bộ kết quả quét từ điện thoại.</p>
                  <button type="button" class="btn btn-primary" id="btnOmrDeskCreateEmpty">+ Tạo bài kiểm tra mới</button>
                </div>
              `
                  : `
                <div class="omr-dm-header">
                  <div>
                    <h3>${escapeHtml(ex.title)} ${ex.className ? `<span class="omr-dm-cls">${escapeHtml(ex.className)}</span>` : ''}</h3>
                    <div class="omr-dm-meta">
                      <span>${escapeHtml(tpl.name)}</span>
                      <span>·</span>
                      <span>${getStructureTotalQuestions(ex.structure)} câu (${formatScoreComma(getStructureMaxPoints(ex.structure))} điểm)</span>
                      <span>·</span>
                      <span>${keyCodes.length} mã đề</span>
                      <span>·</span>
                      <span>${(ex.sheets || []).length} bài đã chấm</span>
                    </div>
                  </div>
                  <div class="omr-dm-tabs" id="omrDeskTabs" role="tablist">
                    <button
                      type="button"
                      class="omr-dtab ${state.desktopTab === 'stats' ? 'active' : ''}"
                      data-omr-dtab="stats"
                      data-tooltip="Thống kê"
                      aria-label="Thống kê"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="20" x2="18" y2="10"/>
                        <line x1="12" y1="20" x2="12" y2="4"/>
                        <line x1="6" y1="20" x2="6" y2="14"/>
                      </svg>
                    </button>
                    <button
                      type="button"
                      class="omr-dtab ${state.desktopTab === 'keys' ? 'active' : ''}"
                      data-omr-dtab="keys"
                      data-tooltip="Đáp án (${keyCodes.length} mã đề)"
                      aria-label="Đáp án"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M9 11l3 3L22 4"/>
                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                      </svg>
                      ${keyCodes.length > 0 ? `<span class="omr-dtab-cnt">${keyCodes.length}</span>` : ''}
                    </button>
                    <button
                      type="button"
                      class="omr-dtab ${state.desktopTab === 'review' ? 'active' : ''}"
                      data-omr-dtab="review"
                      data-tooltip="Xem lại &amp; Sửa (${(ex.sheets || []).length} bài)"
                      aria-label="Xem lại và sửa bài"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                        <polyline points="14 2 14 8 20 8"/>
                        <path d="M9 15l2 2 4-4"/>
                      </svg>
                      ${(ex.sheets || []).length > 0 ? `<span class="omr-dtab-cnt">${(ex.sheets || []).length}</span>` : ''}
                    </button>
                    <button
                      type="button"
                      class="omr-dtab ${state.desktopTab === 'info' ? 'active' : ''}"
                      data-omr-dtab="info"
                      data-tooltip="Thông tin &amp; Cấu trúc đề"
                      aria-label="Thông tin bài kiểm tra"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="4" y1="21" x2="4" y2="14"/>
                        <line x1="4" y1="10" x2="4" y2="3"/>
                        <line x1="12" y1="21" x2="12" y2="12"/>
                        <line x1="12" y1="8" x2="12" y2="3"/>
                        <line x1="20" y1="21" x2="20" y2="16"/>
                        <line x1="20" y1="12" x2="20" y2="3"/>
                        <line x1="1" y1="14" x2="7" y2="14"/>
                        <line x1="9" y1="8" x2="15" y2="8"/>
                        <line x1="17" y1="16" x2="23" y2="16"/>
                      </svg>
                    </button>
                  </div>
                </div>

                <div class="omr-dm-body">
                  ${state.desktopTab === 'stats' ? renderAnalyticsPanel(ex, { isMobile: false }) : ''}

                  ${
                    state.desktopTab === 'keys'
                      ? `
                    <div class="omr-desk-keys-wrap">
                      <div class="omr-dk-toolbar">
                        <div class="omr-dk-codes">
                          ${keyCodes
                            .map(
                              (code) =>
                                `<button type="button" class="omr-code-pill ${state.editingKeyCode === code && state.editingKeyDraft ? 'active' : ''}" data-omr-edit-key="${escapeAttr(code)}">Mã đề ${escapeHtml(code)}</button>`
                            )
                            .join('')}
                          <button type="button" class="omr-code-pill is-add" id="btnOmrAddKey">+ Thêm mã đề</button>
                        </div>
                        <div class="omr-dk-actions">
                          <button type="button" class="btn btn-primary btn-sm" id="btnOmrImportExcel">Nhập đáp án từ Excel (.xlsx)</button>
                          <button type="button" class="btn btn-secondary btn-sm" id="btnOmrDownloadSample">Tải file mẫu</button>
                        </div>
                      </div>
                      ${
                        state.editingKeyDraft
                          ? renderBubbleKeyEditor(ex, { isMobile: false })
                          : keyCodes.length > 0
                            ? `<div class="omr-empty-box"><p>Chọn một <strong>Mã đề</strong> ở phía trên để xem hoặc chỉnh sửa từng câu, hoặc bấm <strong>Nhập đáp án từ Excel</strong>.</p></div>`
                            : `<div class="omr-empty-box"><h4>Chưa có đáp án nào</h4><p>Nhập trực tiếp file Excel mẫu SmartTest / TN Maker (<code>Câu\\Mã Đề</code>) hoặc bấm <strong>+ Thêm mã đề</strong> để tạo tay.</p></div>`
                      }
                    </div>
                  `
                      : ''
                  }

                  ${
                    state.desktopTab === 'review'
                      ? `
                    <div class="omr-desk-review-split">
                      <div class="omr-dr-left">
                        <div class="omr-dr-tools">
                          <input id="inpOmrRevSearch" class="input-control" type="search" value="${escapeAttr(state.reviewSearch)}" placeholder="Tìm SBD, mã đề..." />
                          <select id="selOmrRevSort" class="input-control input-compact" style="max-width:124px;">
                            <option value="newest" ${state.reviewSort === 'newest' ? 'selected' : ''}>Mới nhất</option>
                            <option value="sbd" ${state.reviewSort === 'sbd' ? 'selected' : ''}>SBD</option>
                            <option value="score_desc" ${state.reviewSort === 'score_desc' ? 'selected' : ''}>Điểm cao</option>
                            <option value="score_asc" ${state.reviewSort === 'score_asc' ? 'selected' : ''}>Điểm thấp</option>
                          </select>
                          <button
                            type="button"
                            class="omr-icon-btn"
                            id="btnOmrUploadPhoto"
                            data-tooltip="Tải ảnh phiếu từ máy"
                            aria-label="Tải ảnh phiếu từ máy"
                          >
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                              <polyline points="17 8 12 3 7 8"/>
                              <line x1="12" y1="3" x2="12" y2="15"/>
                            </svg>
                          </button>
                        </div>
                        <div class="omr-mob-sheet-list">
                          ${
                            sheets.length === 0
                              ? `<div class="omr-sb-empty">Chưa có bài chấm nào. Quét bằng điện thoại hoặc tải ảnh phiếu lên.</div>`
                              : sheets
                                  .map(
                                    (sh) => `
                                  <button type="button" class="omr-mob-sheet-row ${activeSheet && sh.id === activeSheet.id ? 'active' : ''}" data-omr-desk-sheet="${escapeAttr(sh.id)}">
                                    <div class="omr-msr-name">
                                      ${
                                        sh.nameStripDataUrl
                                          ? `<img src="${escapeAttr(sh.nameStripDataUrl)}" alt="Tên HS" />`
                                          : `<span class="omr-msr-fallback">${escapeHtml(sh.studentName || 'Phiếu đã chấm')}</span>`
                                      }
                                    </div>
                                    <div class="omr-msr-score">
                                      <span class="omr-msr-sbd">${escapeHtml(sh.sbd || '---')}</span>
                                      <strong class="omr-msr-pts">${formatScoreComma(sh.grading?.totalScore || 0)}</strong>
                                    </div>
                                  </button>
                                `
                                  )
                                  .join('')
                          }
                        </div>
                      </div>

                      <div class="omr-dr-right">
                        ${
                          !activeSheet
                            ? `<div class="omr-empty-box"><p>Chọn một bài đã chấm ở cột bên trái để xem ảnh phiếu và chỉnh sửa điểm.</p></div>`
                            : `
                          <div class="omr-dr-detail-bar">
                            <strong>Chi tiết bài làm</strong>
                            <div style="display:flex;gap:8px;align-items:center;">
                              <button
                                type="button"
                                class="omr-icon-btn ${state.editingSheet ? 'is-active' : ''}"
                                id="btnOmrToggleEditSheet"
                                data-tooltip="${state.editingSheet ? 'Đóng chỉnh sửa' : 'Chỉnh sửa đáp án / SBD'}"
                                aria-label="${state.editingSheet ? 'Đóng chỉnh sửa' : 'Chỉnh sửa đáp án / SBD'}"
                              >
                                ${
                                  state.editingSheet
                                    ? `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`
                                    : `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`
                                }
                              </button>
                              <button
                                type="button"
                                class="omr-icon-btn is-danger"
                                id="btnOmrDeleteSheet"
                                data-tooltip="Xóa bài này"
                                aria-label="Xóa bài này"
                              >
                                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                  <polyline points="3 6 5 6 21 6"/>
                                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                                  <path d="M10 11v6"/>
                                  <path d="M14 11v6"/>
                                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                                </svg>
                              </button>
                            </div>
                          </div>
                          ${state.editingSheet ? renderSheetInlineEditor(ex, activeSheet) : renderSheetSummaryCard(activeSheet)}
                          ${
                            activeSheet.annotatedImageDataUrl
                              ? `<div class="omr-annotated-wrap"><img src="${escapeAttr(activeSheet.annotatedImageDataUrl)}" class="omr-annotated-img" id="imgOmrAnnotated" alt="Phiếu đã chấm" /></div>`
                              : ''
                          }
                        `
                        }
                      </div>
                    </div>
                  `
                      : ''
                  }

                  ${state.desktopTab === 'info' ? renderInfoPanel(ex) : ''}
                </div>
              `
              }
            </section>
        </div>
      </div>
    `;
  }

  function render() {
    if (!mountEl) return;
    const prevEditorScroll = mountEl.querySelector('#omrEditorScroll')?.scrollTop || 0;
    const isScanScreen = isMobileUiActive() && state.mobileScreen === 'scan';
    if (!isScanScreen) {
      stopCamera();
    }

    // Auto-select first key into desktop editor when entering keys tab
    if (!isMobileUiActive() && state.desktopTab === 'keys' && state.activeExam && !state.editingKeyDraft) {
      const codes = Object.keys(state.activeExam.answerKeys || {}).sort();
      if (codes.length > 0) {
        const pick = codes.includes(state.editingKeyCode) ? state.editingKeyCode : codes[0];
        const st = cloneStructure(state.activeExam.structure);
        const existing = state.activeExam.answerKeys[pick];
        state.editingKeyCode = pick;
        state.editingKeyOrigCode = pick;
        state.editingKeyDraft = {
          part1: Array.from({ length: st.part1.count }, (_, i) => existing?.part1?.[i] || ''),
          part2: Array.from({ length: st.part2.count }, (_, i) => normalizeTfString(existing?.part2?.[i] || '')),
          part3: Array.from({ length: st.part3.count }, (_, i) => String(existing?.part3?.[i] ?? '')),
        };
      }
    }

    mountEl.innerHTML = `
      <div class="omr-root">
        ${isNativeMobileViewport() ? renderMobileAppHtml() : renderDesktopHtml()}
        ${
          state.zoomedSheetImg
            ? `
          <div class="omr-zoom-backdrop" id="omrZoomBackdrop">
            <button type="button" class="omr-zoom-close" id="btnOmrZoomClose">✕ Đóng</button>
            <img src="${escapeAttr(state.zoomedSheetImg)}" class="omr-zoom-img" alt="Phóng to phiếu chấm" />
          </div>
        `
            : ''
        }
      </div>
    `;

    bindEvents();

    const newEdScroll = mountEl.querySelector('#omrEditorScroll');
    if (newEdScroll && prevEditorScroll > 0) {
      newEdScroll.scrollTop = prevEditorScroll;
    }

    if (isScanScreen) {
      startLiveCamera();
    }
  }

  function readStructureInputsIntoTarget(containerEl, targetStruct) {
    const st = cloneStructure(targetStruct);
    const p1Chk = containerEl.querySelector('#chkOmrP1');
    if (p1Chk) st.part1.enabled = p1Chk.checked;
    const p1Cnt = containerEl.querySelector('#inpOmrP1Count');
    if (p1Cnt) st.part1.count = Math.max(0, Math.min(40, parseInt(p1Cnt.value || '0', 10) || 0));
    const p1Pts = containerEl.querySelector('#inpOmrP1Pts');
    if (p1Pts) st.part1.totalPoints = Math.max(0, parseFloat(p1Pts.value || '0') || 0);

    const p2Chk = containerEl.querySelector('#chkOmrP2');
    if (p2Chk) st.part2.enabled = p2Chk.checked;
    const p2Cnt = containerEl.querySelector('#inpOmrP2Count');
    if (p2Cnt) st.part2.count = Math.max(0, Math.min(8, parseInt(p2Cnt.value || '0', 10) || 0));
    const p2S1 = containerEl.querySelector('#inpOmrP2S1');
    if (p2S1) {
      st.part2.scores = [
        parseFloat(p2S1.value || '0') || 0,
        parseFloat(containerEl.querySelector('#inpOmrP2S2')?.value || '0') || 0,
        parseFloat(containerEl.querySelector('#inpOmrP2S3')?.value || '0') || 0,
        parseFloat(containerEl.querySelector('#inpOmrP2S4')?.value || '0') || 0,
      ];
    }

    const p3Chk = containerEl.querySelector('#chkOmrP3');
    if (p3Chk) st.part3.enabled = p3Chk.checked;
    const p3Cnt = containerEl.querySelector('#inpOmrP3Count');
    if (p3Cnt) st.part3.count = Math.max(0, Math.min(6, parseInt(p3Cnt.value || '0', 10) || 0));
    const p3Pts = containerEl.querySelector('#inpOmrP3Pts');
    if (p3Pts) st.part3.totalPoints = Math.max(0, parseFloat(p3Pts.value || '0') || 0);
    return st;
  }

  function readCreateFormIntoDraft(containerEl, draft) {
    if (!containerEl || !draft) return draft;
    const titleEl = containerEl.querySelector('#inpOmrTitle');
    if (titleEl) draft.title = titleEl.value.trim();
    const clsEl = containerEl.querySelector('#inpOmrClass');
    if (clsEl) draft.className = clsEl.value.trim();
    const tplEl = containerEl.querySelector('#selOmrTemplate');
    if (tplEl) draft.templateId = tplEl.value || 'bgd2025_3d';
    const npEl = containerEl.querySelector('#inpOmrNewPresetName');
    if (npEl) draft.newPresetName = npEl.value;
    draft.structure = readStructureInputsIntoTarget(containerEl, draft.structure);
    return draft;
  }

  function syncStructureSummaryDom(containerEl, structure) {
    if (!containerEl || !structure) return;
    const st = cloneStructure(structure);
    const totalEl = containerEl.querySelector('#omrStructTotalQs');
    const ptsEl = containerEl.querySelector('#omrStructMaxPts');
    if (totalEl) totalEl.textContent = String(getStructureTotalQuestions(st));
    if (ptsEl) ptsEl.textContent = `${formatScoreComma(getStructureMaxPoints(st))} điểm`;
  }

  function applyStructureToDom(containerEl, structure) {
    if (!containerEl || !structure) return;
    const st = cloneStructure(structure);
    const setVal = (sel, val) => {
      const el = containerEl.querySelector(sel);
      if (el) el.value = String(val);
    };
    const setPart = (num, enabled) => {
      const chk = containerEl.querySelector(`#chkOmrP${num}`);
      if (chk) chk.checked = Boolean(enabled);
      const box = containerEl.querySelector(`[data-omr-part="${num}"]`);
      if (box) box.classList.toggle('is-off', !enabled);
    };
    setPart(1, st.part1.enabled);
    setPart(2, st.part2.enabled);
    setPart(3, st.part3.enabled);
    setVal('#inpOmrP1Count', st.part1.count);
    setVal('#inpOmrP1Pts', st.part1.totalPoints);
    setVal('#inpOmrP2Count', st.part2.count);
    setVal('#inpOmrP2S1', st.part2.scores[0]);
    setVal('#inpOmrP2S2', st.part2.scores[1]);
    setVal('#inpOmrP2S3', st.part2.scores[2]);
    setVal('#inpOmrP2S4', st.part2.scores[3]);
    setVal('#inpOmrP3Count', st.part3.count);
    setVal('#inpOmrP3Pts', st.part3.totalPoints);
    syncStructureSummaryDom(containerEl, st);
  }

  function syncTopbarPresetBadge() {
    const cnt = state.presets.length;
    const mgrBtn = mountEl?.querySelector('#btnOmrManagePresets');
    if (mgrBtn && !isMobileUiActive()) {
      mgrBtn.setAttribute('data-tooltip', `Mẫu cấu trúc (${cnt})`);
      const badge = mgrBtn.querySelector('#omrPresetCountBadge');
      if (badge) badge.textContent = String(cnt);
    }
  }

  function bindCreateFormControls(containerEl, draft, onRebuild, { onMutate = null } = {}) {
    let syncingPresetSelect = false;

    const setPresetSelectSmooth = (val) => {
      const sel = containerEl.querySelector('#selOmrPreset');
      if (!sel || sel.value === val) return;
      syncingPresetSelect = true;
      sel.value = val;
      sel.dispatchEvent(new Event('change'));
      syncingPresetSelect = false;
    };

    const syncInlineSaveDrawer = (open) => {
      draft.savingPresetInline = Boolean(open);
      const wrap = containerEl.querySelector('#omrInlineSaveWrap');
      if (wrap) wrap.classList.toggle('is-open', draft.savingPresetInline);
      if (draft.savingPresetInline) {
        const inp = containerEl.querySelector('#inpOmrNewPresetName');
        if (inp) {
          if (!inp.value.trim()) {
            const pts = formatScoreComma(getStructureMaxPoints(draft.structure));
            draft.newPresetName = `Mẫu tùy chỉnh (${pts} điểm)`;
            inp.value = draft.newPresetName;
          }
          setTimeout(() => {
            inp.focus();
            inp.select();
          }, 90);
        }
      }
    };

    containerEl.querySelector('#selOmrPreset')?.addEventListener('change', (e) => {
      if (syncingPresetSelect) return;
      readCreateFormIntoDraft(containerEl, draft);
      const pid = e.target.value;
      if (pid === 'custom') {
        draft.presetId = 'custom';
      } else {
        const found = state.presets.find((p) => p.id === pid);
        if (found) {
          draft.presetId = found.id;
          draft.structure = cloneStructure(found.structure);
          applyStructureToDom(containerEl, draft.structure);
        }
      }
      if (onMutate) onMutate(draft);
    });

    containerEl.querySelector('#btnOmrOpenPresetMgrInline')?.addEventListener('click', () => {
      readCreateFormIntoDraft(containerEl, draft);
      openPresetManagerModal({ onDone: () => onRebuild() });
    });

    containerEl.querySelector('#btnOmrToggleSavePreset')?.addEventListener('click', () => {
      readCreateFormIntoDraft(containerEl, draft);
      syncInlineSaveDrawer(!draft.savingPresetInline);
    });

    containerEl.querySelector('#btnOmrCancelSavePreset')?.addEventListener('click', () => {
      syncInlineSaveDrawer(false);
    });

    containerEl.querySelector('#btnOmrConfirmSavePreset')?.addEventListener('click', async () => {
      readCreateFormIntoDraft(containerEl, draft);
      const name = String(draft.newPresetName || '').trim();
      if (!name) {
        showToast('Vui lòng nhập tên mẫu cấu trúc.', 'warning');
        containerEl.querySelector('#inpOmrNewPresetName')?.focus();
        return;
      }
      const newPreset = {
        id: `preset-${Date.now().toString(36)}`,
        name,
        builtin: false,
        structure: cloneStructure(draft.structure),
      };
      try {
        const res = await api.saveOmrPresets([...state.presets, newPreset]);
        state.presets = res.presets || [...state.presets, newPreset];
        draft.presetId = newPreset.id;
        draft.newPresetName = '';
        const inp = containerEl.querySelector('#inpOmrNewPresetName');
        if (inp) inp.value = '';
        syncInlineSaveDrawer(false);

        // Insert new option into #selOmrPreset cleanly in-place so Animate UI Combobox updates smoothly!
        const sel = containerEl.querySelector('#selOmrPreset');
        if (sel) {
          const opt = document.createElement('option');
          opt.value = newPreset.id;
          opt.textContent = `${newPreset.name} — ${formatStructureBrief(newPreset.structure)}`;
          const customOpt = sel.querySelector('option[value="custom"]');
          if (customOpt) sel.insertBefore(opt, customOpt);
          else sel.appendChild(opt);
          setPresetSelectSmooth(newPreset.id);
        }
        const mgrInline = containerEl.querySelector('#btnOmrOpenPresetMgrInline');
        if (mgrInline) mgrInline.textContent = `Quản lý mẫu (${state.presets.length})`;
        syncTopbarPresetBadge();
        showToast(`Đã lưu mẫu cấu trúc "${name}".`, 'success');
        if (onMutate) onMutate(draft);
      } catch (err) {
        showToast(err.message || 'Không lưu được mẫu cấu trúc.', 'error');
      }
    });

    [1, 2, 3].forEach((partNum) => {
      const chk = containerEl.querySelector(`#chkOmrP${partNum}`);
      chk?.addEventListener('change', () => {
        const box = containerEl.querySelector(`[data-omr-part="${partNum}"]`);
        if (box) box.classList.toggle('is-off', !chk.checked);
        readCreateFormIntoDraft(containerEl, draft);
        draft.presetId = 'custom';
        setPresetSelectSmooth('custom');
        syncStructureSummaryDom(containerEl, draft.structure);
        if (onMutate) onMutate(draft);
      });
    });

    ['#inpOmrP1Count', '#inpOmrP1Pts', '#inpOmrP2Count', '#inpOmrP2S1', '#inpOmrP2S2', '#inpOmrP2S3', '#inpOmrP2S4', '#inpOmrP3Count', '#inpOmrP3Pts'].forEach((sel) => {
      const el = containerEl.querySelector(sel);
      if (!el) return;
      const handleNum = () => {
        readCreateFormIntoDraft(containerEl, draft);
        draft.presetId = 'custom';
        setPresetSelectSmooth('custom');
        syncStructureSummaryDom(containerEl, draft.structure);
        if (onMutate) onMutate(draft);
      };
      el.addEventListener('input', handleNum);
      el.addEventListener('change', handleNum);
    });
  }

  function openPresetManagerModal({ onDone = null } = {}) {
    let editingPreset = null; // null | { id, name, builtin, structure, isNew }

    const renderManager = () => {
      if (editingPreset) {
        openModal({
          title: editingPreset.isNew ? 'Thêm mẫu cấu trúc đề mới' : 'Chỉnh sửa mẫu cấu trúc đề',
          bodyHtml: `
            <div class="omr-create-form">
              <div class="omr-field-group">
                <label for="inpOmrMgrPresetName">Tên mẫu cấu trúc</label>
                <input id="inpOmrMgrPresetName" class="input-control" type="text" value="${escapeAttr(editingPreset.name)}" placeholder="VD: KT 15 phút (10 P1)" autocomplete="off" />
              </div>
              ${renderStructurePartsEditorHtml(editingPreset.structure)}
            </div>
          `,
          footerHtml: `
            <button type="button" class="btn btn-ghost" id="btnBackPresetList">‹ Quay lại</button>
            <button type="button" class="btn btn-primary" id="btnSaveMgrPreset">Lưu mẫu cấu trúc</button>
          `,
          onMount: (modalEl) => {
            scanAnimateUiPrimitives(modalEl);
            const syncLocal = () => {
              const nm = modalEl.querySelector('#inpOmrMgrPresetName')?.value;
              if (nm !== undefined) editingPreset.name = nm;
              editingPreset.structure = readStructureInputsIntoTarget(modalEl, editingPreset.structure);
              syncStructureSummaryDom(modalEl, editingPreset.structure);
            };
            [1, 2, 3].forEach((partNum) => {
              const chk = modalEl.querySelector(`#chkOmrP${partNum}`);
              chk?.addEventListener('change', () => {
                const box = modalEl.querySelector(`[data-omr-part="${partNum}"]`);
                if (box) box.classList.toggle('is-off', !chk.checked);
                syncLocal();
              });
            });
            ['#inpOmrP1Count', '#inpOmrP1Pts', '#inpOmrP2Count', '#inpOmrP2S1', '#inpOmrP2S2', '#inpOmrP2S3', '#inpOmrP2S4', '#inpOmrP3Count', '#inpOmrP3Pts'].forEach((sel) => {
              const el = modalEl.querySelector(sel);
              if (!el) return;
              el.addEventListener('input', syncLocal);
              el.addEventListener('change', syncLocal);
            });
            modalEl.querySelector('#btnBackPresetList')?.addEventListener('click', () => {
              editingPreset = null;
              renderManager();
            });
            modalEl.querySelector('#btnSaveMgrPreset')?.addEventListener('click', async () => {
              syncLocal();
              const cleanName = String(editingPreset.name || '').trim();
              if (!cleanName) {
                showToast('Vui lòng nhập tên mẫu cấu trúc.', 'warning');
                modalEl.querySelector('#inpOmrMgrPresetName')?.focus();
                return;
              }
              const nextList = state.presets.map((p) => ({ ...p }));
              if (editingPreset.isNew) {
                nextList.push({
                  id: `preset-${Date.now().toString(36)}`,
                  name: cleanName,
                  builtin: false,
                  structure: cloneStructure(editingPreset.structure),
                });
              } else {
                const idx = nextList.findIndex((p) => p.id === editingPreset.id);
                if (idx >= 0) {
                  nextList[idx] = {
                    ...nextList[idx],
                    name: cleanName,
                    structure: cloneStructure(editingPreset.structure),
                  };
                }
              }
              try {
                const res = await api.saveOmrPresets(nextList);
                state.presets = res.presets || nextList;
                editingPreset = null;
                showToast(`Đã lưu mẫu "${cleanName}".`, 'success');
                render();
                renderManager();
              } catch (err) {
                showToast(err.message || 'Không lưu được mẫu cấu trúc.', 'error');
              }
            });
          },
        });
        return;
      }

      openModal({
        title: `Quản lý mẫu cấu trúc đề (${state.presets.length})`,
        bodyHtml: `
          <div class="omr-preset-mgr-list">
            ${state.presets
              .map((p) => {
                const pts = formatScoreComma(getStructureMaxPoints(p.structure));
                const totalQ = getStructureTotalQuestions(p.structure);
                return `
                  <div class="omr-pm-row">
                    <div class="omr-pm-info">
                      <div class="omr-pm-title">
                        <strong>${escapeHtml(p.name)}</strong>
                        <span class="omr-pm-pts">${pts}đ · ${totalQ} câu</span>
                      </div>
                      <div class="omr-pm-desc">${escapeHtml(formatStructureBrief(p.structure))}</div>
                    </div>
                    <div class="omr-pm-acts">
                      <button type="button" class="btn btn-ghost btn-sm" data-pm-edit="${escapeAttr(p.id)}">Sửa</button>
                      ${
                        state.presets.length > 1
                          ? `<button type="button" class="btn btn-ghost btn-sm" style="color:#dc2626;" data-pm-del="${escapeAttr(p.id)}">Xóa</button>`
                          : ''
                      }
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" id="btnAddNewPresetMgr">+ Thêm mẫu mới</button>
          <button type="button" class="btn btn-primary" id="btnClosePresetMgr">Xong</button>
        `,
        onMount: (modalEl) => {
          modalEl.querySelector('#btnClosePresetMgr')?.addEventListener('click', () => {
            closeModal();
            if (onDone) onDone();
            else render();
          });
          modalEl.querySelector('#btnAddNewPresetMgr')?.addEventListener('click', () => {
            editingPreset = {
              id: '',
              name: '',
              builtin: false,
              isNew: true,
              structure: cloneStructure(OMR_PRESETS.ktdk.structure),
            };
            renderManager();
          });
          modalEl.querySelectorAll('[data-pm-edit]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const found = state.presets.find((p) => p.id === btn.dataset.pmEdit);
              if (!found) return;
              editingPreset = {
                id: found.id,
                name: found.name,
                builtin: Boolean(found.builtin),
                isNew: false,
                structure: cloneStructure(found.structure),
              };
              renderManager();
            });
          });
          modalEl.querySelectorAll('[data-pm-del]').forEach((btn) => {
            btn.addEventListener('click', async () => {
              const targetId = btn.dataset.pmDel;
              if (state.presets.length <= 1) return;
              const nextList = state.presets.filter((p) => p.id !== targetId);
              try {
                const res = await api.saveOmrPresets(nextList);
                state.presets = res.presets || nextList;
                showToast('Đã xóa mẫu cấu trúc.', 'info');
                render();
                renderManager();
              } catch (err) {
                showToast(err.message || 'Không xóa được mẫu cấu trúc.', 'error');
              }
            });
          });
        },
      });
    };

    renderManager();
  }

  function openDesktopCreateModal() {
    const draft = makeNewCreateDraft();
    const mountModalBody = () => {
      const prevScroll = document.getElementById('modalBody')?.scrollTop || 0;
      openModal({
        title: 'Tạo bài chấm phiếu mới',
        bodyHtml: renderCreateFormBody(draft, { isMobile: false }),
        footerHtml: `
          <button type="button" class="btn btn-ghost" id="btnCancelOmrCreateModal">Hủy</button>
          <button type="button" class="btn btn-primary" id="btnSubmitOmrCreateModal">Tạo bài kiểm tra</button>
        `,
        onMount: (modalEl) => {
          const mb = document.getElementById('modalBody');
          if (mb && prevScroll > 0) mb.scrollTop = prevScroll;
          scanAnimateUiPrimitives(modalEl);
          bindCreateFormControls(modalEl, draft, mountModalBody);
          modalEl.querySelector('#btnCancelOmrCreateModal')?.addEventListener('click', closeModal);
          modalEl.querySelector('#btnSubmitOmrCreateModal')?.addEventListener('click', async () => {
            readCreateFormIntoDraft(modalEl, draft);
            if (!draft.title) {
              showToast('Vui lòng nhập tên bài kiểm tra.', 'warning');
              modalEl.querySelector('#inpOmrTitle')?.focus();
              return;
            }
            try {
              const res = await api.createOmrExam(draft);
              state.activeExam = res.exam;
              state.activeExamId = res.exam.id;
              state.editingKeyDraft = null;
              state.desktopTab = 'keys';
              syncSummaryFromActiveExam();
              closeModal();
              showToast('Đã tạo bài chấm mới! Hãy nhập file Excel đáp án hoặc tạo mã đề.', 'success');
              render();
            } catch (err) {
              showToast(err.message || 'Không tạo được bài kiểm tra.', 'error');
            }
          });
        },
      });
    };
    mountModalBody();
  }

  function triggerExcelFilePicker() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.xlsx,.csv';
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (f) await handleImportExcelFile(f);
    };
    inp.click();
  }

  function triggerSheetPhotoPicker() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f) return;
      try {
        const canvas = await loadImageFileToCanvas(f);
        await processScannedCanvas(canvas);
      } catch (err) {
        showToast(err.message || 'Không đọc được ảnh phiếu.', 'error');
      }
    };
    inp.click();
  }

  function bindEvents() {
    if (!mountEl) return;

    // Desktop Sidebar select exam & Create
    mountEl.querySelectorAll('[data-omr-desk-select]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.omrDeskSelect;
        if (!id || id === state.activeExamId) return;
        state.editingKeyDraft = null;
        state.editingSheet = false;
        await loadExamDetail(id);
      });
    });
    mountEl.querySelector('#btnOmrDeskCreate')?.addEventListener('click', openDesktopCreateModal);
    mountEl.querySelector('#btnOmrDeskCreateEmpty')?.addEventListener('click', openDesktopCreateModal);
    mountEl.querySelector('#btnOmrManagePresets')?.addEventListener('click', () => openPresetManagerModal());

    // Desktop tabs (Jelly sliding pill from ux-effects.js!)
    const deskTabsEl = mountEl.querySelector('#omrDeskTabs');
    if (deskTabsEl) {
      attachJellyTabs(deskTabsEl, {
        key: 'omr-desk-tabs',
        itemSelector: '.omr-dtab',
        activeClass: 'active',
      });
    }
    mountEl.querySelectorAll('[data-omr-dtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.desktopTab = btn.dataset.omrDtab;
        state.editingSheet = false;
        render();
      });
    });

    // Mobile navigation
    mountEl.querySelector('#btnOmrMobRefresh')?.addEventListener('click', () => loadExamList({ autoSelect: false }));
    mountEl.querySelector('#btnOmrMobCreate')?.addEventListener('click', () => {
      state.createDraft = makeNewCreateDraft();
      state.mobileScreen = 'create';
      render();
    });
    mountEl.querySelectorAll('[data-omr-mob-open]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.omrMobOpen;
        await loadExamDetail(id, { skipRender: true });
        state.mobileScreen = 'hub';
        state.editingSheet = false;
        state.lastScanResult = null;
        render();
      });
    });
    mountEl.querySelectorAll('[data-omr-mob-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.omrMobNav;
        state.mobileScreen = target;
        state.editingSheet = false;
        if (target !== 'scan') state.lastScanResult = null;
        if (target !== 'key-edit') state.editingKeyDraft = null;
        render();
      });
    });

    // Mobile create form
    if (isMobileUiActive() && state.mobileScreen === 'create' && state.createDraft) {
      bindCreateFormControls(mountEl, state.createDraft, () => render());
      mountEl.querySelector('#btnOmrCreateConfirm')?.addEventListener('click', async () => {
        readCreateFormIntoDraft(mountEl, state.createDraft);
        if (!state.createDraft.title) {
          showToast('Vui lòng nhập tên bài kiểm tra.', 'warning');
          return;
        }
        try {
          const res = await api.createOmrExam(state.createDraft);
          state.activeExam = res.exam;
          state.activeExamId = res.exam.id;
          syncSummaryFromActiveExam();
          state.createDraft = null;
          state.mobileScreen = 'hub';
          showToast('Tạo bài thi thành công!', 'success');
          render();
        } catch (err) {
          showToast(err.message || 'Không tạo được bài thi.', 'error');
        }
      });
    }

    // Answer keys list & Excel import
    mountEl.querySelector('#btnOmrImportExcel')?.addEventListener('click', triggerExcelFilePicker);
    mountEl.querySelector('#btnOmrImportExcelInline')?.addEventListener('click', triggerExcelFilePicker);
    mountEl.querySelector('#btnOmrDownloadSample')?.addEventListener('click', downloadSampleExcelCsv);
    mountEl.querySelector('#btnOmrAddKey')?.addEventListener('click', () => openKeyEditorForCode(''));
    mountEl.querySelectorAll('[data-omr-edit-key]').forEach((btn) => {
      btn.addEventListener('click', () => openKeyEditorForCode(btn.dataset.omrEditKey));
    });

    // Unified Bubble Editor controls (shared by both Answer Key & Student Sheet editors!)
    mountEl.querySelectorAll('[data-omr-keytab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.editingKeyTab = btn.dataset.omrKeytab;
        render();
      });
    });
    mountEl.querySelectorAll('[data-omr-shtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.editingSheetTab = btn.dataset.omrShtab;
        render();
      });
    });
    mountEl.querySelector('#inpOmrKeyCodeDirect')?.addEventListener('input', (e) => {
      state.editingKeyCode = e.target.value.replace(/[^0-9A-Za-z]/g, '');
    });
    mountEl.querySelectorAll('[data-omr-code-col]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tpl = OMR_TEMPLATES[state.activeExam?.templateId] || OMR_TEMPLATES.bgd2025_3d;
        const col = Number(btn.dataset.omrCodeCol);
        const val = btn.dataset.omrCodeVal;
        const chars = String(state.editingKeyCode || '').padStart(tpl.madeDigits, '0').slice(-tpl.madeDigits).split('');
        chars[col] = val;
        state.editingKeyCode = chars.join('');
        render();
      });
    });

    // Student sheet SBD & MaDe inputs / bubble matrices
    mountEl.querySelector('#inpEditShSbd')?.addEventListener('input', (e) => {
      if (state.editingSheetDraft) state.editingSheetDraft.sbd = e.target.value.trim();
    });
    mountEl.querySelector('#inpEditShCode')?.addEventListener('input', (e) => {
      if (state.editingSheetDraft) state.editingSheetDraft.examCode = e.target.value.trim();
    });
    mountEl.querySelector('#inpEditShName')?.addEventListener('input', (e) => {
      if (state.editingSheetDraft) state.editingSheetDraft.studentName = e.target.value;
    });
    mountEl.querySelectorAll('[data-omr-sh-sbd-col]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.editingSheetDraft) return;
        const tpl = OMR_TEMPLATES[state.activeExam?.templateId] || OMR_TEMPLATES.bgd2025_3d;
        const col = Number(btn.dataset.omrShSbdCol);
        const val = btn.dataset.omrShSbdVal;
        const chars = String(state.editingSheetDraft.sbd || '').replace(/[^0-9]/g, '').padStart(tpl.sbdDigits, '0').slice(-tpl.sbdDigits).split('');
        chars[col] = val;
        state.editingSheetDraft.sbd = chars.join('');
        render();
      });
    });
    mountEl.querySelectorAll('[data-omr-sh-code-col]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.editingSheetDraft) return;
        const tpl = OMR_TEMPLATES[state.activeExam?.templateId] || OMR_TEMPLATES.bgd2025_3d;
        const col = Number(btn.dataset.omrShCodeCol);
        const val = btn.dataset.omrShCodeVal;
        const chars = String(state.editingSheetDraft.examCode || '').replace(/[^0-9]/g, '').padStart(tpl.madeDigits, '0').slice(-tpl.madeDigits).split('');
        chars[col] = val;
        state.editingSheetDraft.examCode = chars.join('');
        render();
      });
    });

    // Shared P1 / P2 / P3 answer bubble events (routes cleanly to editingKeyDraft or editingSheetDraft)
    const resolveTargetDraft = (prefix) => (prefix === 'sh' ? state.editingSheetDraft : state.editingKeyDraft);

    mountEl.querySelectorAll('[data-omr-p1]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const draft = resolveTargetDraft(btn.dataset.omrEd);
        const idx = Number(btn.dataset.omrP1);
        const val = btn.dataset.omrVal;
        if (!draft) return;
        draft.part1[idx] = draft.part1[idx] === val ? '' : val;
        render();
      });
    });
    mountEl.querySelectorAll('[data-omr-p2q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const draft = resolveTargetDraft(btn.dataset.omrEd);
        const qIdx = Number(btn.dataset.omrP2q);
        const sIdx = Number(btn.dataset.omrP2s);
        const val = btn.dataset.omrVal;
        if (!draft) return;
        const arr = normalizeTfString(draft.part2[qIdx] || '').split('');
        arr[sIdx] = arr[sIdx] === val ? '-' : val;
        draft.part2[qIdx] = arr.join('');
        render();
      });
    });
    mountEl.querySelectorAll('[data-omr-p3]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const draft = resolveTargetDraft(inp.dataset.omrEd);
        const idx = Number(inp.dataset.omrP3);
        if (draft) draft.part3[idx] = inp.value.trim();
      });
    });
    mountEl.querySelector('#btnOmrSaveKey')?.addEventListener('click', saveKeyEditorDraft);
    mountEl.querySelector('#btnOmrDeleteKey')?.addEventListener('click', async () => {
      const ex = state.activeExam;
      const code = state.editingKeyOrigCode;
      if (!ex || !code) return;
      const nextKeys = { ...(ex.answerKeys || {}) };
      delete nextKeys[code];
      const nextExam = { ...ex, answerKeys: nextKeys };
      regradeAllSheetsLocally(nextExam);
      try {
        const res = await api.updateOmrExam(ex.id, { answerKeys: nextKeys, sheets: nextExam.sheets });
        state.activeExam = res.exam;
        state.editingKeyDraft = null;
        state.editingKeyCode = '';
        syncSummaryFromActiveExam();
        showToast(`Đã xóa mã đề ${code}.`, 'info');
        render();
      } catch (err) {
        showToast(err.message || 'Không xóa được mã đề.', 'error');
      }
    });

    // Camera & Photo Scan controls (all in-place to avoid restarting camera stream!)
    mountEl.querySelector('#btnOmrToggleAutoSnap')?.addEventListener('click', (e) => {
      state.cameraAutoSnap = !state.cameraAutoSnap;
      const btn = e.currentTarget;
      btn.classList.toggle('is-on', state.cameraAutoSnap);
      btn.textContent = state.cameraAutoSnap ? 'Tự chụp: Bật' : 'Tự chụp: Tắt';
      if (state.cameraAutoSnap && cameraStream && !state.lastScanResult && !state.cameraSettingsOpen && !scanTimerId) {
        scheduleCameraDetectLoop();
      }
    });
    mountEl.querySelector('#btnOmrCamShutter')?.addEventListener('click', captureCameraFrameNow);
    mountEl.querySelector('#btnOmrUploadPhoto')?.addEventListener('click', triggerSheetPhotoPicker);
    mountEl.querySelector('#btnOmrCamNext')?.addEventListener('click', dismissScanResultAndResume);
    mountEl.querySelector('#btnOmrCamViewLast')?.addEventListener('click', openLastScannedSheetDetail);

    const syncCamSettingsSheet = (open) => {
      state.cameraSettingsOpen = Boolean(open);
      const sheet = mountEl?.querySelector('#omrCamSettingsSheet');
      const gearBtn = mountEl?.querySelector('#btnOmrCamSettings');
      if (sheet) sheet.classList.toggle('is-open', state.cameraSettingsOpen);
      if (gearBtn) gearBtn.classList.toggle('is-active', state.cameraSettingsOpen);
      if (!state.cameraSettingsOpen && cameraStream && !state.lastScanResult && !scanTimerId) {
        scheduleCameraDetectLoop();
      }
    };
    mountEl.querySelector('#btnOmrCamSettings')?.addEventListener('click', () => {
      syncCamSettingsSheet(!state.cameraSettingsOpen);
    });
    mountEl.querySelector('#btnOmrCloseCamSettings')?.addEventListener('click', () => {
      syncCamSettingsSheet(false);
    });
    mountEl.querySelectorAll('[data-omr-delay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.omrDelay || '3';
        state.scanAdvanceDelay = val;
        try {
          localStorage.setItem('omr_scan_advance_delay', val);
        } catch {}
        mountEl.querySelectorAll('[data-omr-delay]').forEach((b) => {
          b.classList.toggle('active', b.dataset.omrDelay === val);
        });
        const lbl = mountEl.querySelector('#omrCamDelayLbl');
        if (lbl) lbl.textContent = formatDelayShortLabel(val);
        syncCamSettingsSheet(false);
        showToast(
          val === 'manual' ? 'Đã đặt: Tự bấm chuyển bài tiếp theo.' : `Đã đặt: Tự động sang bài tiếp sau ${val} giây.`,
          'info'
        );
      });
    });

    // Review list & detail
    mountEl.querySelector('#inpOmrRevSearch')?.addEventListener('input', (e) => {
      state.reviewSearch = e.target.value;
      render();
      const el = mountEl.querySelector('#inpOmrRevSearch');
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
    mountEl.querySelector('#selOmrRevSort')?.addEventListener('change', (e) => {
      state.reviewSort = e.target.value;
      render();
    });
    mountEl.querySelectorAll('[data-omr-mob-sheet]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedSheetId = btn.dataset.omrMobSheet;
        state.editingSheet = false;
        state.mobileScreen = 'review-detail';
        render();
      });
    });
    mountEl.querySelectorAll('[data-omr-desk-sheet]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedSheetId = btn.dataset.omrDeskSheet;
        state.editingSheet = false;
        render();
      });
    });
    mountEl.querySelectorAll('[data-omr-open-review]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedSheetId = btn.dataset.omrOpenReview;
        state.desktopTab = 'review';
        state.editingSheet = false;
        render();
      });
    });
    mountEl.querySelector('#btnOmrPrevSheet')?.addEventListener('click', () => {
      const sheets = getFilteredSortedSheets(state.activeExam);
      const idx = sheets.findIndex((s) => s.id === state.selectedSheetId);
      if (idx > 0) {
        state.selectedSheetId = sheets[idx - 1].id;
        state.editingSheet = false;
        render();
      }
    });
    mountEl.querySelector('#btnOmrNextSheet')?.addEventListener('click', () => {
      const sheets = getFilteredSortedSheets(state.activeExam);
      const idx = sheets.findIndex((s) => s.id === state.selectedSheetId);
      if (idx >= 0 && idx < sheets.length - 1) {
        state.selectedSheetId = sheets[idx + 1].id;
        state.editingSheet = false;
        render();
      }
    });
    mountEl.querySelector('#btnOmrToggleEditSheet')?.addEventListener('click', () => {
      if (state.editingSheet) {
        closeSheetEditor();
      } else {
        const sh = (state.activeExam?.sheets || []).find((s) => s.id === state.selectedSheetId);
        if (sh) openSheetEditor(sh);
      }
    });
    mountEl.querySelector('#btnCancelEditSheet')?.addEventListener('click', closeSheetEditor);
    mountEl.querySelector('#btnSaveEditSheet')?.addEventListener('click', saveSheetEditorDraft);
    mountEl.querySelector('#btnOmrDeleteSheet')?.addEventListener('click', async () => {
      const ex = state.activeExam;
      const sh = (ex?.sheets || []).find((s) => s.id === state.selectedSheetId);
      if (!ex || !sh) return;
      try {
        const res = await api.deleteOmrSheet(ex.id, sh.id);
        state.activeExam = res.exam;
        state.editingSheet = false;
        const rest = state.activeExam.sheets || [];
        state.selectedSheetId = rest[0]?.id || '';
        syncSummaryFromActiveExam();
        if (isMobileUiActive() && rest.length === 0) state.mobileScreen = 'review';
        showToast('Đã xóa bài chấm.', 'info');
        render();
      } catch (err) {
        showToast(err.message || 'Không xóa được bài chấm.', 'error');
      }
    });

    // Zoom annotated image
    mountEl.querySelector('#imgOmrAnnotated')?.addEventListener('click', (e) => {
      state.zoomedSheetImg = e.currentTarget.getAttribute('src') || '';
      render();
    });
    mountEl.querySelector('#btnOmrZoomClose')?.addEventListener('click', () => {
      state.zoomedSheetImg = '';
      render();
    });
    mountEl.querySelector('#omrZoomBackdrop')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        state.zoomedSheetImg = '';
        render();
      }
    });

    // Export CSV
    mountEl.querySelector('#btnOmrExportCsv')?.addEventListener('click', exportScoresCsv);

    // Info panel editing & deleting exam
    if ((state.desktopTab === 'info' && !isMobileUiActive()) || (isMobileUiActive() && state.mobileScreen === 'info')) {
      const ex = state.activeExam;
      if (ex) {
        const infoDraft = {
          title: ex.title,
          className: ex.className || '',
          templateId: ex.templateId || 'bgd2025_3d',
          presetId: ex.presetId || 'custom',
          structure: cloneStructure(ex.structure),
        };
        bindCreateFormControls(mountEl, infoDraft, () => render(), {
          onMutate: (d) => {
            ex.title = d.title || ex.title;
            ex.className = d.className;
            ex.templateId = d.templateId;
            ex.presetId = d.presetId;
            ex.structure = cloneStructure(d.structure);
          },
        });
        mountEl.querySelector('#btnOmrSaveExamInfo')?.addEventListener('click', async () => {
          readCreateFormIntoDraft(mountEl, infoDraft);
          if (!infoDraft.title) {
            showToast('Vui lòng nhập tên bài kiểm tra.', 'warning');
            return;
          }
          const nextExam = { ...ex, ...infoDraft };
          regradeAllSheetsLocally(nextExam);
          try {
            const res = await api.updateOmrExam(ex.id, {
              title: infoDraft.title,
              className: infoDraft.className,
              templateId: infoDraft.templateId,
              presetId: infoDraft.presetId,
              structure: infoDraft.structure,
              sheets: nextExam.sheets,
            });
            state.activeExam = res.exam;
            syncSummaryFromActiveExam();
            showToast('Đã lưu thông tin & cập nhật điểm theo cấu trúc mới.', 'success');
            render();
          } catch (err) {
            showToast(err.message || 'Không lưu được thông tin bài thi.', 'error');
          }
        });
        mountEl.querySelector('#btnOmrDeleteExam')?.addEventListener('click', () => {
          openModal({
            title: 'Xóa bài chấm phiếu',
            bodyHtml: `<p style="margin:0;">Xóa bài kiểm tra <strong>${escapeHtml(ex.title)}</strong> cùng toàn bộ đáp án và ${(ex.sheets || []).length} bài đã chấm?</p>`,
            footerHtml: `
              <button type="button" class="btn btn-ghost" id="btnCancelDelOmrEx">Hủy</button>
              <button type="button" class="btn btn-danger" id="btnConfirmDelOmrEx">Xóa bài</button>
            `,
            onMount: (modalEl) => {
              modalEl.querySelector('#btnCancelDelOmrEx')?.addEventListener('click', closeModal);
              modalEl.querySelector('#btnConfirmDelOmrEx')?.addEventListener('click', async () => {
                try {
                  await api.deleteOmrExam(ex.id);
                  state.examsSummary = state.examsSummary.filter((x) => x.id !== ex.id);
                  state.activeExam = null;
                  state.activeExamId = '';
                  state.mobileScreen = 'list';
                  closeModal();
                  showToast('Đã xóa bài kiểm tra.', 'info');
                  await loadExamList({ autoSelect: !isMobileUiActive() });
                } catch (err) {
                  showToast(err.message || 'Không xóa được bài kiểm tra.', 'error');
                }
              });
            },
          });
        });
      }
    }
  }

  return {
    mount(containerEl) {
      mountEl = containerEl;
      if (resizeHandler) window.removeEventListener('resize', resizeHandler);
      let wasMobile = isNativeMobileViewport();
      resizeHandler = () => {
        const nowMobile = isNativeMobileViewport();
        if (nowMobile !== wasMobile) {
          wasMobile = nowMobile;
          render();
        }
      };
      window.addEventListener('resize', resizeHandler, { passive: true });
      loadExamList({ autoSelect: !isNativeMobileViewport() });
    },
    cleanup() {
      stopCamera();
      if (resizeHandler) {
        window.removeEventListener('resize', resizeHandler);
        resizeHandler = null;
      }
    },
  };
}
