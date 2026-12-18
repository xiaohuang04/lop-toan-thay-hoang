/**
 * VỎ BỌC GAME 1 — NGÔI ĐỀN CỔ TỰ (MODULAR GAME SHELL)
 * - Dùng chung chuẩn bộ câu hỏi StudyGameCore: thêm/bớt câu tùy ý ở cả 3 dạng (ABCD, Đúng/Sai, Trả lời ngắn)
 * - Tự động bỏ qua Cửa không có câu hỏi; hỗ trợ hình TikZ (SVG + mã TikZ) và hình ảnh thường ở cả đề & lời giải
 * - HS trả lời sai không lộ đáp án đúng, phải tự sửa lại cho đến khi mở được khóa
 * - Tự động lưu tiến độ từng câu + Chế độ Xem trước GV (Trước/Sau, Mã TikZ, Nạp bộ đề JSON)
 */
(function () {
  const CORE = window.StudyGameCore;
  const ART = window.TempleArt;
  const MATH = window.LiveMath;

  const CUSTOM_PACK_KEY = "edu_shell1_custom_pack_v1";
  const SAVE_PREFIX = "edu_shell1_progress_v1_";

  const SHELL_STAGE_META = {
    mcq: { id: "door1", name: "Cửa 1: Hành Lang Phiến Đá", partShort: "Phần I · Trắc nghiệm 4 phương án" },
    true_false: { id: "door2", name: "Cửa 2: Bảng Xoay 4 Cổ Ngữ", partShort: "Phần II · Đúng / Sai 4 ý" },
    short_answer: { id: "door3", name: "Cửa 3: Két Sắt Mật Mã", partShort: "Phần III · Trả lời ngắn" },
  };

  const SHELL_DEFAULTS = {
    title: "BÍ MẬT NGÔI ĐỀN CỔ TỰ",
  };

  function resolveRawPack() {
    if (window.STUDY_GAME_PACK && Array.isArray(window.STUDY_GAME_PACK.questions)) {
      return window.STUDY_GAME_PACK;
    }
    return CORE.loadCustomPack(CUSTOM_PACK_KEY) || window.CHAPTER1_TEMPLE_DATA;
  }

  let PACK = CORE.buildPack(resolveRawPack(), SHELL_STAGE_META, SHELL_DEFAULTS);
  CORE.syncDocumentTitle(PACK);
  function progressKey() {
    return `${SAVE_PREFIX}${PACK.packId}_${PACK.questions.length}`;
  }

  const SFX = (function () {
    let ctx = null;
    function getCtx() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    }
    function tone(freq, dur, type = "sine", vol = 0.065, delay = 0) {
      if (!state.soundOn) return;
      const c = getCtx();
      if (!c) return;
      try {
        const now = c.currentTime + delay;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(vol, now + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (_) {}
    }
    return {
      click: () => tone(310, 0.045, "triangle", 0.04),
      snap: () => {
        tone(390, 0.05, "triangle", 0.045, 0);
        tone(580, 0.06, "sine", 0.04, 0.035);
      },
      spinGear: () => {
        for (let i = 0; i < 6; i++) tone(165 + i * 22, 0.065, "triangle", 0.04, i * 0.095);
      },
      jamClank: () => {
        tone(135, 0.14, "sawtooth", 0.06, 0);
        tone(98, 0.22, "sawtooth", 0.055, 0.09);
      },
      stoneCrack: () => {
        tone(150, 0.11, "sawtooth", 0.06, 0);
        tone(90, 0.24, "sawtooth", 0.06, 0.075);
      },
      safeAscend: () => {
        tone(493.88, 0.12, "sine", 0.06, 0);
        tone(659.25, 0.18, "sine", 0.065, 0.09);
      },
      vaultOpen: () => {
        tone(220, 0.1, "triangle", 0.06, 0);
        tone(293.66, 0.12, "triangle", 0.06, 0.08);
        tone(440, 0.16, "sine", 0.065, 0.22);
        tone(587.33, 0.34, "sine", 0.07, 0.36);
      },
      doorOpen: () => {
        tone(246.94, 0.16, "triangle", 0.055, 0);
        tone(369.99, 0.2, "sine", 0.06, 0.11);
      },
    };
  })();

  const urlParams = new URLSearchParams(window.location.search);
  const isStudentLocked = urlParams.get("student") === "1";
  const initialTeacherMode = !isStudentLocked && (urlParams.get("gv") === "1" || urlParams.get("preview") === "1");

  function defaultState() {
    return {
      screen: "intro", // intro | door_intro | play | victory
      currentIndex: 0,
      doorIntroId: PACK.stages[0]?.id || "door1",
      progress: {}, // { [qId]: { firstScore, attempts, wrongChoices:[], solved:bool, lastMatchCount:null, lastFailMsg:"" } }
      draftTf: {},
      draftSa: {},
      elapsedSec: 0,
      soundOn: true,
      lastSavedAt: null,
      teacherPreview: initialTeacherMode,
      animState: "idle",
      shakeCard: false,
      saveToast: false,
      showPackModal: false,
      showResetConfirm: false,
      packError: "",
      showTikzModalFor: null,
      copiedTikz: false,
    };
  }

  let state = loadState();
  let timerHandle = null;
  let animTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(progressKey());
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const maxIdx = Math.max(0, PACK.questions.length - 1);
      return {
        ...defaultState(),
        ...parsed,
        currentIndex: Math.min(parsed.currentIndex || 0, maxIdx),
        teacherPreview: initialTeacherMode || Boolean(parsed.teacherPreview),
        animState: "idle",
        shakeCard: false,
        saveToast: false,
        showPackModal: false,
        packError: "",
        showTikzModalFor: null,
        copiedTikz: false,
      };
    } catch (_) {
      return defaultState();
    }
  }

  function formatClockHHMM(iso) {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    } catch (_) {
      return "";
    }
  }

  function saveState(touchTimestamp = true, syncOpts = {}) {
    try {
      if (touchTimestamp) state.lastSavedAt = new Date().toISOString();
      const uid = typeof CORE.getActiveUserId === "function" ? CORE.getActiveUserId() : "";
      const toSave = {
        ...(uid ? { _userId: uid } : {}),
        screen: state.screen,
        currentIndex: state.currentIndex,
        doorIntroId: state.doorIntroId,
        progress: state.progress,
        draftTf: state.draftTf,
        draftSa: state.draftSa,
        elapsedSec: state.elapsedSec,
        soundOn: state.soundOn,
        lastSavedAt: state.lastSavedAt,
        teacherPreview: state.teacherPreview,
      };
      localStorage.setItem(progressKey(), JSON.stringify(toSave));
      CORE.syncProgressToServer(toSave, { immediate: Boolean(touchTimestamp), ...syncOpts });
      const savedEl = document.getElementById("tpSavedLabel");
      if (savedEl && state.lastSavedAt) savedEl.textContent = `Đã lưu ${formatClockHHMM(state.lastSavedAt)}`;
    } catch (_) {}
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  function getStageById(stageId) {
    return PACK.stages.find((s) => s.id === stageId) || PACK.stages[0];
  }

  function getStageQuestions(stageId) {
    return PACK.questions.filter((q) => q.stageId === stageId);
  }

  function getQProgress(qId) {
    if (!state.progress[qId]) {
      state.progress[qId] = {
        firstScore: null,
        attempts: 0,
        wrongChoices: [],
        solved: false,
        lastMatchCount: null,
        lastFailMsg: "",
      };
    }
    return state.progress[qId];
  }

  function computeScores() {
    const byStage = {};
    PACK.stages.forEach((s) => {
      byStage[s.id] = { earned: 0, max: 0, solved: 0, total: 0, firstPerfect: 0 };
    });
    let totalEarned = 0;
    let totalMax = 0;
    let totalSolved = 0;

    for (const q of PACK.questions) {
      const b = byStage[q.stageId];
      if (!b) continue;
      b.max += q.points;
      b.total += 1;
      totalMax += q.points;

      const p = state.progress[q.id];
      if (p) {
        if (p.firstScore !== null && p.firstScore !== undefined) {
          b.earned += p.firstScore;
          totalEarned += p.firstScore;
          if (Math.abs(p.firstScore - q.points) < 1e-6) b.firstPerfect += 1;
        }
        if (p.solved) {
          b.solved += 1;
          totalSolved += 1;
        }
      }
    }

    return {
      byStage,
      totalEarned: Math.round(totalEarned * 100) / 100,
      totalMax: Math.round(totalMax * 100) / 100,
      totalSolved,
      totalQuestions: PACK.questions.length,
    };
  }

  function ensureTimer() {
    if (timerHandle) return;
    timerHandle = setInterval(() => {
      if (state.screen === "play") {
        state.elapsedSec += 1;
        const el = document.getElementById("tpClockVal");
        if (el) el.textContent = formatTime(state.elapsedSec);
        if (state.elapsedSec % 10 === 0) saveState(false);
      }
    }, 1000);
  }

  function clearAnimTimer() {
    if (animTimer) {
      clearTimeout(animTimer);
      animTimer = null;
    }
  }

  function triggerCardShake() {
    state.shakeCard = true;
    setTimeout(() => {
      state.shakeCard = false;
      const card = document.querySelector(".tp-stage-card");
      if (card) card.classList.remove("is-shaking");
    }, 460);
  }

  // =========================================================================
  // ACTIONS
  // =========================================================================
  function startOrResume() {
    clearAnimTimer();
    if (PACK.questions.length === 0) return;
    SFX.doorOpen();
    const firstUnsolved = PACK.questions.findIndex((q) => !state.progress[q.id]?.solved);
    if (firstUnsolved === -1 && !state.teacherPreview) {
      state.screen = "victory";
      saveState();
      render();
      return;
    }
    const targetIdx = firstUnsolved === -1 ? 0 : firstUnsolved;
    state.currentIndex = targetIdx;
    const q = PACK.questions[targetIdx];
    state.animState = state.progress[q.id]?.solved ? "unlocked" : "idle";
    const hasStartedAny = Object.keys(state.progress).length > 0;
    if (targetIdx === 0 && !hasStartedAny) {
      state.doorIntroId = q.stageId;
      state.screen = "door_intro";
    } else {
      state.screen = "play";
    }
    saveState();
    render();
  }

  function enterDoorNow() {
    SFX.click();
    const q = PACK.questions[state.currentIndex];
    state.animState = state.progress[q?.id]?.solved ? "unlocked" : "idle";
    state.screen = "play";
    saveState();
    render();
  }

  function saveAndPause() {
    clearAnimTimer();
    SFX.click();
    saveState(true);
    state.saveToast = true;
    state.screen = "intro";
    render();
    setTimeout(() => {
      state.saveToast = false;
      const el = document.getElementById("tpSaveToast");
      if (el) el.remove();
    }, 2600);
  }

  function toggleTeacherPreview() {
    SFX.click();
    state.teacherPreview = !state.teacherPreview;
    if (state.teacherPreview && state.screen === "intro" && PACK.questions.length > 0) {
      state.screen = "play";
    }
    const q = PACK.questions[state.currentIndex];
    state.animState = state.progress[q?.id]?.solved ? "unlocked" : "idle";
    saveState(false);
    render();
  }

  function teacherStep(delta) {
    if (!state.teacherPreview) return;
    const nextIdx = state.currentIndex + delta;
    if (nextIdx < 0 || nextIdx >= PACK.questions.length) return;
    clearAnimTimer();
    SFX.click();
    state.currentIndex = nextIdx;
    state.screen = "play";
    const q = PACK.questions[nextIdx];
    state.animState = state.progress[q.id]?.solved ? "unlocked" : "idle";
    saveState(false);
    render();
  }

  function teacherJumpStage(stageId) {
    if (!state.teacherPreview) return;
    const idx = PACK.questions.findIndex((q) => q.stageId === stageId);
    if (idx === -1) return;
    clearAnimTimer();
    SFX.click();
    state.currentIndex = idx;
    state.screen = "play";
    const q = PACK.questions[idx];
    state.animState = state.progress[q.id]?.solved ? "unlocked" : "idle";
    saveState(false);
    render();
  }

  function applyCustomJsonPack(rawText, metaOverrides = {}) {
    try {
      const parsed = JSON.parse(rawText);
      if (metaOverrides.grade !== undefined) parsed.grade = metaOverrides.grade;
      if (metaOverrides.chapter !== undefined) parsed.chapter = metaOverrides.chapter;
      if (metaOverrides.subtitle !== undefined) parsed.subtitle = metaOverrides.subtitle;
      const built = CORE.buildPack(parsed, SHELL_STAGE_META, SHELL_DEFAULTS);
      if (built.questions.length === 0) {
        state.packError = "Bộ JSON chưa có câu hỏi hợp lệ nào (cần mảng questions).";
        render();
        return;
      }
      CORE.saveCustomPack(CUSTOM_PACK_KEY, parsed);
      PACK = built;
      CORE.syncDocumentTitle(PACK);
      const keepSound = state.soundOn;
      const keepPreview = state.teacherPreview;
      state = loadState();
      state.soundOn = keepSound;
      state.teacherPreview = keepPreview;
      state.screen = "intro";
      state.showPackModal = false;
      render();
    } catch (err) {
      state.packError = `Lỗi đọc JSON: ${err.message}`;
      render();
    }
  }

  function applyPackMetaOnly(metaOverrides) {
    const raw = { ...resolveRawPack(), ...metaOverrides };
    CORE.saveCustomPack(CUSTOM_PACK_KEY, raw);
    PACK = CORE.buildPack(raw, SHELL_STAGE_META, SHELL_DEFAULTS);
    CORE.syncDocumentTitle(PACK);
    state.showPackModal = false;
    state.packError = "";
    render();
  }

  function restoreDefaultPack() {
    CORE.clearCustomPack(CUSTOM_PACK_KEY);
    PACK = CORE.buildPack(window.CHAPTER1_TEMPLE_DATA, SHELL_STAGE_META, SHELL_DEFAULTS);
    CORE.syncDocumentTitle(PACK);
    const keepSound = state.soundOn;
    const keepPreview = state.teacherPreview;
    state = loadState();
    state.soundOn = keepSound;
    state.teacherPreview = keepPreview;
    state.screen = "intro";
    state.showPackModal = false;
    render();
  }

  function pickMcqStone(optionIdx) {
    const q = PACK.questions[state.currentIndex];
    if (!q) return;
    const qp = getQProgress(q.id);
    if (qp.solved || qp.wrongChoices.includes(optionIdx)) return;

    const ok = optionIdx === q.correctIndex;
    qp.attempts += 1;
    if (qp.firstScore === null) qp.firstScore = ok ? q.points : 0;

    if (ok) {
      qp.solved = true;
      qp.lastFailMsg = "";
      state.animState = "opening";
      SFX.safeAscend();
    } else {
      qp.wrongChoices.push(optionIdx);
      const letter = ["A", "B", "C", "D"][optionIdx] || String(optionIdx + 1);
      qp.lastFailMsg = `Phiến đá ${letter} chưa đúng. Hãy kiểm tra lại và chọn phiến đá khác.`;
      state.animState = "jammed";
      SFX.stoneCrack();
      triggerCardShake();
    }
    saveState();
    render();
  }

  function toggleTfDraft(qId, stmtIdx, val) {
    const qp = getQProgress(qId);
    if (qp.solved || state.animState === "spinning") return;
    SFX.snap();
    if (!state.draftTf[qId]) state.draftTf[qId] = [null, null, null, null];
    state.draftTf[qId][stmtIdx] = val;
    if (state.animState === "jammed") state.animState = "idle";
    saveState(false);
    render();
  }

  function spinTrueFalseWheel() {
    const q = PACK.questions[state.currentIndex];
    if (!q || state.animState === "spinning") return;
    const qp = getQProgress(q.id);
    if (qp.solved) return;

    const draft = state.draftTf[q.id] || [null, null, null, null];
    if (draft.slice(0, q.statements.length).some((v) => v === null)) return;

    clearAnimTimer();
    state.animState = "spinning";
    SFX.spinGear();
    render();

    animTimer = setTimeout(() => {
      const checks = q.statements.map((st, i) => draft[i] === st.answer);
      const rightCount = checks.filter(Boolean).length;
      const earnedNow = (CORE.TF_SCORE_TABLE[rightCount] || 0) * q.points;
      qp.attempts += 1;
      qp.lastMatchCount = rightCount;

      if (qp.firstScore === null) qp.firstScore = Math.round(earnedNow * 100) / 100;

      if (rightCount === q.statements.length) {
        qp.solved = true;
        qp.lastFailMsg = "";
        state.animState = "opening";
        SFX.vaultOpen();
      } else {
        qp.lastFailMsg = `Khóa kẹt — mới khớp ${rightCount}/${q.statements.length} chốt. Rà soát lại rồi xoay tiếp.`;
        state.animState = "jammed";
        SFX.jamClank();
        triggerCardShake();
      }
      saveState();
      render();
    }, 680);
  }

  function spinVaultLock() {
    const q = PACK.questions[state.currentIndex];
    if (!q || state.animState === "spinning") return;
    const qp = getQProgress(q.id);
    if (qp.solved) return;

    const raw = (state.draftSa[q.id] || "").trim();
    if (!raw) return;

    clearAnimTimer();
    state.animState = "spinning";
    SFX.spinGear();
    render();

    animTimer = setTimeout(() => {
      const ok = CORE.isShortAnswerMatch(raw, q.acceptedAnswers);
      qp.attempts += 1;
      if (qp.firstScore === null) qp.firstScore = ok ? q.points : 0;

      if (ok) {
        qp.solved = true;
        qp.lastFailMsg = "";
        state.animState = "opening";
        SFX.vaultOpen();
      } else {
        qp.lastFailMsg = `Két khóa kẹt — mã "${raw}" chưa chính xác. Tính lại và nhập mã mới.`;
        state.animState = "jammed";
        SFX.jamClank();
        triggerCardShake();
      }
      saveState();
      render();
    }, 640);
  }

  function goNextQuestion() {
    clearAnimTimer();
    SFX.click();
    const curQ = PACK.questions[state.currentIndex];
    if (!state.progress[curQ.id]?.solved && !state.teacherPreview) return;

    const nextIdx = state.currentIndex + 1;
    if (nextIdx >= PACK.questions.length) {
      SFX.doorOpen();
      state.screen = "victory";
      saveState();
      render();
      return;
    }

    const nextQ = PACK.questions[nextIdx];
    state.currentIndex = nextIdx;
    state.animState = state.progress[nextQ.id]?.solved ? "unlocked" : "idle";
    if (nextQ.stageId !== curQ.stageId) {
      SFX.doorOpen();
      state.doorIntroId = nextQ.stageId;
      state.screen = "door_intro";
    } else {
      state.screen = "play";
    }
    saveState();
    render();
  }

  function requestResetConfirm() {
    SFX.click();
    state.showResetConfirm = true;
    state.showPackModal = false;
    state.showTikzModalFor = null;
    render();
  }

  function resetAllProgress() {
    clearAnimTimer();
    SFX.doorOpen();
    const keepSound = state.soundOn;
    const keepPreview = state.teacherPreview;
    state = defaultState();
    state.soundOn = keepSound;
    state.teacherPreview = keepPreview;
    saveState(true, { reset: true });
    render();
  }

  // =========================================================================
  // RENDERING
  // =========================================================================
  function renderTopBar(scores) {
    const savedStr = state.lastSavedAt ? `Đã lưu ${formatClockHHMM(state.lastSavedAt)}` : "Tự động lưu";
    return `
      <header class="tp-topbar">
        <div class="tp-top-left">
          ${CORE.renderHubBackBtnHtml("dark")}
          <button class="tp-brand" data-act="go-intro">
            <span class="tp-brand-mark">${ART.icon("door", 16)}</span>
            <span class="tp-brand-text">
              ${PACK.label ? `<strong>${MATH.escapeHtml(PACK.label)}</strong>` : ""}
              <span>${MATH.escapeHtml(PACK.title)}</span>
            </span>
          </button>
        </div>

        <div class="tp-top-stats">
          <span class="tp-stat">
            <span class="tp-stat-k">Điểm</span>
            <strong class="tp-stat-v is-jade">${scores.totalEarned.toFixed(2)}/${scores.totalMax.toFixed(2)}</strong>
          </span>
          <span class="tp-divider"></span>
          <span class="tp-stat">
            <span class="tp-stat-k">Tiến độ</span>
            <strong class="tp-stat-v">${scores.totalSolved}/${scores.totalQuestions}</strong>
          </span>
          <span class="tp-divider"></span>
          <span class="tp-stat tp-stat-mono" id="tpClockVal">${formatTime(state.elapsedSec)}</span>
          <span class="tp-divider tp-hide-sm"></span>
          <span class="tp-saved-dot tp-hide-sm" id="tpSavedLabel">${savedStr}</span>
        </div>

        <div class="tp-top-right">
          ${
            isStudentLocked
              ? ""
              : `<button class="tp-tool-btn ${state.teacherPreview ? "is-active" : ""}" data-act="toggle-preview" title="Bật/tắt chế độ Xem trước của Giáo viên">
                  ${ART.icon("eye", 15)}
                  <span>Xem trước GV</span>
                </button>`
          }
          ${
            state.screen === "play"
              ? `<button class="tp-tool-btn" data-act="save-pause" title="Lưu kết quả hiện tại để lát làm tiếp">
                  ${ART.icon("save", 15)}
                  <span class="tp-hide-sm">Tạm nghỉ</span>
                </button>`
              : ""
          }
          <button class="tp-tool-btn tp-icon-only" data-act="toggle-sound" title="${state.soundOn ? "Tắt âm" : "Bật âm"}">
            ${ART.icon(state.soundOn ? "soundOn" : "soundOff", 15)}
          </button>
          <button class="tp-tool-btn tp-icon-only" data-act="reset" title="Làm lại từ đầu">
            ${ART.icon("refresh", 14)}
          </button>
        </div>
      </header>
    `;
  }

  function renderTeacherBar() {
    if (!state.teacherPreview || state.screen !== "play") return "";
    const q = PACK.questions[state.currentIndex];
    const st = getStageById(q.stageId);
    return `
      <div class="tp-gv-bar">
        <div class="tp-gv-left">
          <span class="tp-gv-tag">XEM TRƯỚC GV</span>
          <span class="tp-gv-pos">Câu <strong>${state.currentIndex + 1}</strong> / ${PACK.questions.length} · ${MATH.escapeHtml(st.name)}</span>
        </div>
        <div class="tp-gv-doors">
          ${PACK.stages
            .map((s) => `<button class="tp-gv-tab ${q.stageId === s.id ? "is-cur" : ""}" data-gv-stage="${s.id}">Cửa ${s.number}</button>`)
            .join("")}
        </div>
        <div class="tp-gv-nav">
          ${q.figure?.tikz ? `<button class="tp-btn tp-btn-line tp-btn-sm" data-open-tikz="${q.id}">Mã TikZ</button>` : ""}
          <button class="tp-btn tp-btn-line tp-btn-sm" data-gv-step="-1" ${state.currentIndex <= 0 ? "disabled" : ""}>
            ${ART.icon("arrowLeft", 14)}
            <span>Trước</span>
          </button>
          <button class="tp-btn tp-btn-line tp-btn-sm" data-gv-step="1" ${state.currentIndex >= PACK.questions.length - 1 ? "disabled" : ""}>
            <span>Sau</span>
            ${ART.icon("arrowRight", 14)}
          </button>
        </div>
      </div>
    `;
  }

  const STORY_INTRO_HTML =
    "Bạn vào vai <strong>Nhà Thám Hiểm Cổ Vật</strong> lạc sâu trong khu đền đá ngầm nghìn năm. Hãy giải mở 3 cánh cửa cổ tự liên tiếp để thu hồi <strong>Báu Vật Ánh Sáng</strong> và tìm lối thoát ra ngoài trước khi trần đá khép lại.";

  function getStageBriefing(st) {
    if (st.type === "mcq") {
      return {
        text: "Trước mắt bạn là hành lang ngầm phủ đầy những phiến đá khắc cổ tự, trong đó chỉ có một lối đi an toàn. Hãy chọn đúng 1 trong 4 phiến đá để bước qua hành lang mà không làm sập sàn đá.",
        cta: "Bước vào Hành Lang",
      };
    }
    if (st.type === "true_false") {
      return {
        text: "Cánh cửa đá khổng lồ đang chặn kín lối đi vì 4 phiến cổ ngữ bị xoay lệch khóa. Hãy xoay chính xác trạng thái Đúng / Sai cho cả 4 phiến cổ ngữ để nhấc thanh chốt đá nặng ngàn cân.",
        cta: "Tiến tới Bảng Cổ Ngữ",
      };
    }
    return {
      text: "Bạn đã đứng trước <strong>Két Sắt Hoàng Kim</strong> cất giữ Báu Vật Ánh Sáng. Hãy tính và nhập chính xác mật số cổ đại để mở tung ổ khóa, mang báu vật ra khỏi ngôi đền!",
      cta: "Mở Két Sắt Mật Mã",
    };
  }

  function renderIntro(scores) {
    const hasProgress = scores.totalSolved > 0 || Object.keys(state.progress).length > 0;
    const firstUnsolvedIdx = PACK.questions.findIndex((q) => !state.progress[q.id]?.solved);
    const resumeQ = firstUnsolvedIdx >= 0 ? PACK.questions[firstUnsolvedIdx] : null;
    const resumeHint =
      hasProgress && resumeQ
        ? `Đang dừng tại ${getStageById(resumeQ.stageId).name} · Đã vượt qua ${scores.totalSolved}/${scores.totalQuestions} thử thách`
        : "";

    const doorRows = PACK.stages
      .map((s, idx) => {
        const b = scores.byStage[s.id];
        const prevDone =
          idx === 0 ||
          scores.byStage[PACK.stages[idx - 1].id].solved === scores.byStage[PACK.stages[idx - 1].id].total;
        const done = b.solved === b.total && b.total > 0;
        const statusLbl = done ? "Hoàn tất" : prevDone ? `${b.solved}/${b.total}` : "Khóa";
        return `
          <div class="tp-door-row ${done ? "is-done" : prevDone ? "is-open" : "is-locked"}">
            <span class="tp-door-num">0${s.number}</span>
            <div class="tp-door-info">
              <div class="tp-door-name">${MATH.escapeHtml(s.name)}</div>
            </div>
            <span class="tp-door-st">${ART.icon(done ? "check" : prevDone ? "unlock" : "lock", 14)} ${statusLbl}</span>
          </div>
        `;
      })
      .join("");

    return `
      <section class="tp-intro">
        ${state.saveToast ? `<div class="tp-save-toast" id="tpSaveToast">${ART.icon("check", 15)} Đã lưu tiến độ. Lần sau mở lại em sẽ làm tiếp ngay chỗ này.</div>` : ""}
        <div class="tp-intro-grid">
          <div class="tp-intro-left">
            ${PACK.label ? `<div class="tp-kicker">${MATH.escapeHtml(PACK.label)}</div>` : ""}
            <h1 class="tp-title">${MATH.escapeHtml(PACK.title)}</h1>
            ${PACK.subtitle ? `<p class="tp-subtitle">${MATH.escapeHtml(PACK.subtitle)}</p>` : ""}
            <div class="tp-story-box">
              <div class="tp-story-row">${STORY_INTRO_HTML}</div>
            </div>
            ${resumeHint ? `<p class="tp-resume-meta">${MATH.escapeHtml(resumeHint)}</p>` : ""}
            <div class="tp-cta-row">
              <button class="tp-btn tp-btn-brass" data-act="start">
                <span>${hasProgress ? "Tiếp tục hành trình" : "Bắt đầu hành trình"}</span>
                ${ART.icon("arrowRight", 16)}
              </button>
            </div>
          </div>
          <div class="tp-intro-right">
            <div class="tp-emblem-box">${ART.emblemSvg(scores.totalSolved === scores.totalQuestions && scores.totalQuestions > 0)}</div>
            <div class="tp-door-list">${doorRows}</div>
          </div>
        </div>
      </section>
    `;
  }

  function renderDoorIntro() {
    const st = getStageById(state.doorIntroId);
    const ico = st.type === "mcq" ? "stone" : st.type === "true_false" ? "rune" : "vault";
    const br = getStageBriefing(st);
    return `
      <section class="tp-splash">
        <div class="tp-splash-card">
          <div class="tp-splash-icon">${ART.icon(ico, 28)}</div>
          <div class="tp-kicker">CỬA 0${st.number} / 0${PACK.stages.length}</div>
          <h2 class="tp-splash-title">${MATH.escapeHtml(st.name)}</h2>
          <div class="tp-brief-box">
            <p class="tp-brief-line">${br.text}</p>
          </div>
          <button class="tp-btn tp-btn-brass" data-act="enter-door">
            <span>${br.cta}</span>
            ${ART.icon("arrowRight", 16)}
          </button>
        </div>
      </section>
    `;
  }

  function renderChamber() {
    const q = PACK.questions[state.currentIndex];
    if (!q) return "";
    const qp = getQProgress(q.id);
    const st = getStageById(q.stageId);
    const stQs = getStageQuestions(q.stageId);
    const qInStage = stQs.findIndex((x) => x.id === q.id) + 1;

    let mechHtml = "";
    if (q.type === "mcq") mechHtml = renderPart1Stones(q, qp);
    else if (q.type === "true_false") mechHtml = renderPart2Wheel(q, qp);
    else mechHtml = renderPart3Vault(q, qp);

    const figureHtml = CORE.renderFigureHtml(q, {
      plateClass: "tp-figure-plate",
      tikzBtnClass: "tp-tikz-btn",
      teacherPreview: state.teacherPreview,
    });

    const failBanner =
      !qp.solved && qp.lastFailMsg
        ? `<div class="tp-alert-rust">${ART.icon("trap", 16)}<span>${MATH.escapeHtml(qp.lastFailMsg)}</span></div>`
        : "";

    const solvedPanel = qp.solved ? renderSolvedPanel(q, qp) : "";

    return `
      <section class="tp-chamber">
        ${renderTeacherBar()}
        <div class="tp-stage-card ${state.shakeCard ? "is-shaking" : ""}">
          <div class="tp-stage-head">
            <span class="tp-stage-loc">${MATH.escapeHtml(st.name)}</span>
            <span class="tp-stage-count">${qInStage} / ${stQs.length}</span>
          </div>

          <div class="tp-problem-sheet ${figureHtml ? "has-figure" : ""}">
            <div class="tp-problem-text">${MATH.formatRichText(q.prompt)}</div>
            ${figureHtml}
          </div>

          <div class="tp-mech-area">${mechHtml}</div>
          ${failBanner}
          ${solvedPanel}
        </div>
      </section>
    `;
  }

  function renderPart1Stones(q, qp) {
    const letters = ["A", "B", "C", "D", "E", "F"];
    return `
      <div class="tp-slab-grid">
        ${q.options
          .map((opt, idx) => {
            const isCracked = qp.wrongChoices.includes(idx);
            const isSafe = qp.solved && idx === q.correctIndex;
            const slabState = isSafe ? "safe" : isCracked ? "cracked" : "idle";
            let cls = "tp-slab";
            if (isSafe) cls += " is-safe";
            else if (isCracked) cls += " is-cracked";
            else if (qp.solved) cls += " is-muted";

            return `
              <button class="${cls}" data-mcq-pick="${idx}" ${qp.solved || isCracked ? "disabled" : ""}>
                ${ART.stoneSlabSvg(slabState)}
                <div class="tp-slab-body">
                  <span class="tp-slab-key">${letters[idx] || idx + 1}</span>
                  <span class="tp-slab-val">${MATH.formatRichText(opt)}</span>
                </div>
              </button>`;
          })
          .join("")}
      </div>
    `;
  }

  function renderPart2Wheel(q, qp) {
    const draft = state.draftTf[q.id] || [null, null, null, null];
    const allPicked = draft.slice(0, q.statements.length).every((v) => v !== null);
    const isBusy = state.animState === "spinning";
    const wheelState = qp.solved ? "unlocked" : state.animState;

    const rows = q.statements
      .map((st, idx) => {
        const picked = draft[idx];
        return `
          <div class="tp-tf-item ${qp.solved ? "is-done" : ""}">
            <div class="tp-tf-top">
              <span class="tp-tf-lbl">${st.label})</span>
              <div class="tp-tf-txt">${MATH.formatRichText(st.text)}</div>
              <div class="tp-tf-seg">
                <button class="tp-seg-btn ${picked === true ? "is-on-true" : ""}" data-tf-qid="${q.id}" data-tf-idx="${idx}" data-tf-val="true" ${qp.solved || isBusy ? "disabled" : ""}>Đ</button>
                <button class="tp-seg-btn ${picked === false ? "is-on-false" : ""}" data-tf-qid="${q.id}" data-tf-idx="${idx}" data-tf-val="false" ${qp.solved || isBusy ? "disabled" : ""}>S</button>
              </div>
            </div>
            ${qp.solved && st.note ? `<div class="tp-tf-exp">${MATH.formatRichText(st.note)}</div>` : ""}
          </div>`;
      })
      .join("");

    return `
      <div class="tp-wheel-split">
        <div class="tp-wheel-box">
          ${ART.runeWheelSvg(draft, wheelState, qp.lastMatchCount)}
          ${
            !qp.solved
              ? `<button class="tp-btn tp-btn-brass tp-full" data-spin-tf="1" ${allPicked && !isBusy ? "" : "disabled"}>
                  ${ART.icon("rotate", 15)}
                  <span>${isBusy ? "Đang xoay..." : "Xoay cổ ngữ"}</span>
                </button>`
              : ""
          }
        </div>
        <div class="tp-tf-stack">${rows}</div>
      </div>
    `;
  }

  function renderPart3Vault(q, qp) {
    const val = state.draftSa[q.id] || "";
    const isBusy = state.animState === "spinning";
    const vaultState = qp.solved ? (state.animState === "opening" ? "opening" : "unlocked") : state.animState;
    const keys = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "-", "0", "."];

    return `
      <div class="tp-vault-split">
        <div class="tp-vault-visual">
          ${ART.vaultDoorHtml(val, vaultState)}
        </div>
        <div class="tp-vault-panel">
          <div class="tp-vault-row">
            <input
              id="tpVaultInput"
              class="tp-vault-field ${qp.solved ? "is-ok" : vaultState === "jammed" ? "is-fail" : ""}"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              placeholder="Nhập mật mã"
              value="${MATH.escapeHtml(val)}"
              data-sa-qid="${q.id}"
              ${qp.solved || isBusy ? "disabled" : ""}
            />
            ${
              !qp.solved
                ? `<button class="tp-btn tp-btn-brass" data-spin-sa="1" ${val.trim() && !isBusy ? "" : "disabled"}>
                    ${ART.icon("rotate", 15)}
                    <span>${isBusy ? "Đang xoay..." : "Xoay két"}</span>
                  </button>`
                : `<div class="tp-vault-ok-code">Đáp số: <strong>${MATH.escapeHtml(q.displayAnswer)}</strong></div>`
            }
          </div>
          ${
            !qp.solved
              ? `<div class="tp-pad" aria-label="Bàn phím số">
                  ${keys.map((k) => `<button type="button" class="tp-pad-k" data-pad-key="${k}" data-pad-qid="${q.id}" ${isBusy ? "disabled" : ""}>${k}</button>`).join("")}
                  <button type="button" class="tp-pad-k tp-pad-fn" data-pad-key="BACK" data-pad-qid="${q.id}" ${isBusy ? "disabled" : ""}>Xóa</button>
                  <button type="button" class="tp-pad-k tp-pad-fn" data-pad-key="CLEAR" data-pad-qid="${q.id}" ${isBusy ? "disabled" : ""}>Xóa hết</button>
                </div>`
              : ""
          }
        </div>
      </div>
    `;
  }

  function renderSolvedPanel(q, qp) {
    const clean = Math.abs((qp.firstScore || 0) - q.points) < 1e-6;
    const headTxt = clean
      ? `Chính xác · +${q.points.toFixed(2)}đ`
      : `Đã mở khóa · Điểm lần đầu ${(qp.firstScore || 0).toFixed(2)}/${q.points.toFixed(2)}đ`;

    const nextLabel =
      state.currentIndex + 1 < PACK.questions.length
        ? PACK.questions[state.currentIndex + 1].stageId !== q.stageId
          ? "Sang Cửa tiếp theo"
          : "Câu tiếp theo"
        : "Xem kết quả";

    const solBodyHtml = CORE.renderSolutionBodyHtml(q);

    return `
      <div class="tp-solved-card ${clean ? "is-jade" : "is-brass"}">
        <div class="tp-solved-top">
          <div class="tp-solved-title">
            ${ART.icon("check", 16)}
            <span>${headTxt}</span>
          </div>
        </div>

        ${
          solBodyHtml
            ? `<details class="tp-sol-details" ${!clean ? "open" : ""}>
          <summary>Lời giải chi tiết</summary>
          <div class="tp-sol-v">${solBodyHtml}</div>
        </details>`
            : ""
        }

        <div class="tp-solved-foot">
          <button class="tp-btn tp-btn-brass" data-act="next-q">
            <span>${nextLabel}</span>
            ${ART.icon("arrowRight", 16)}
          </button>
        </div>
      </div>
    `;
  }

  function renderVictory(scores) {
    const end = CORE.evaluateEnding(scores, PACK.passRate);
    const outcomeTitle = end.passed
      ? "Chúc mừng! Bạn đã thu hồi Báu Vật Ánh Sáng!"
      : "Xin chia buồn! Ngôi đền đã khép lại trước khi chạm Báu Vật...";
    const outcomeDesc = end.passed
      ? `Với tỉ lệ chính xác ${end.pct}% (đạt mốc yêu cầu ${end.passRate}%), bạn đã mở tung két sắt cổ đại, thu hồi Báu Vật Ánh Sáng và thoát khỏi ngôi đền an toàn!`
      : `Bạn đã vượt qua các cửa nhưng tỉ lệ chính xác mới đạt ${end.pct}% (chưa đạt mốc ${end.passRate}%), trần đá kịp khép lại trước khi thu hồi Báu Vật. Hãy ôn lại bài và thám hiểm lần nữa nhé!`;
    return `
      <section class="tp-victory">
        <div class="tp-v-head">
          <div class="tp-emblem-sm">${ART.emblemSvg(end.passed)}</div>
          <div class="tp-kicker">${end.passed ? "NHIỆM VỤ HOÀN THÀNH" : "NHIỆM VỤ CHƯA ĐẠT"} · ĐẠT ${end.pct}% (YÊU CẦU ${end.passRate}%)</div>
          <div class="tp-outcome-box ${end.passed ? "is-win" : "is-fail"}">
            <h2 class="tp-outcome-h">${outcomeTitle}</h2>
            <p class="tp-outcome-p">${outcomeDesc}</p>
          </div>
          <div class="tp-v-score">${scores.totalEarned.toFixed(2)}<span> / ${scores.totalMax.toFixed(2)}đ</span></div>
          <div class="tp-v-meta">Thời gian ${formatTime(state.elapsedSec)} · Hoàn thành ${scores.totalSolved}/${scores.totalQuestions} câu</div>
        </div>

        <div class="tp-v-grid" style="grid-template-columns: repeat(${Math.max(1, PACK.stages.length)}, minmax(0, 1fr))">
          ${PACK.stages
            .map((s) => {
              const b = scores.byStage[s.id];
              return `
                <div class="tp-v-cell">
                  <div class="tp-v-ck">${MATH.escapeHtml(s.name)}</div>
                  <div class="tp-v-cv">${b.earned.toFixed(2)}<span>/${b.max.toFixed(2)}đ</span></div>
                  <div class="tp-v-cs">Đúng lần đầu ${b.firstPerfect}/${b.total}</div>
                </div>`;
            })
            .join("")}
        </div>

        <div class="tp-cta-row" style="justify-content:center">
          <button class="tp-btn tp-btn-brass" data-act="reset">${end.passed ? "Chơi lại từ đầu" : "Thử thách lại ngay"}</button>
          <button class="tp-btn tp-btn-line" data-act="go-intro">Về trang đầu</button>
        </div>
      </section>
    `;
  }

  function renderPackModal() {
    const isCustom = Boolean(CORE.loadCustomPack(CUSTOM_PACK_KEY));
    return `
      <div class="tp-modal-bg" data-act="close-modals">
        <div class="tp-modal tp-modal-lg" onclick="event.stopPropagation()">
          <div class="tp-modal-top">
            <h3>Thiết lập tiêu đề & Nạp bộ câu hỏi (Vỏ Game 1)</h3>
            <button class="tp-btn tp-btn-line tp-btn-sm" data-act="close-modals">Đóng</button>
          </div>
          <p class="tp-modal-sub">Môn / Lớp và Tiêu đề Chương có thể nhập riêng cho từng bài tập. Tối đa khuyến nghị: 30 ABCD · 12 Đúng/Sai · 20 TLN.</p>
          <div class="tp-meta-grid">
            <label class="tp-meta-field">
              <span>Môn / Khối lớp</span>
              <input id="tpMetaGrade" type="text" value="${MATH.escapeHtml(PACK.grade)}" placeholder="VD: Toán 12, Toán 10..." />
            </label>
            <label class="tp-meta-field">
              <span>Tiêu đề Chương / Chủ đề</span>
              <input id="tpMetaChapter" type="text" value="${MATH.escapeHtml(PACK.chapter)}" placeholder="VD: Chương I · Ứng dụng đạo hàm..." />
            </label>
            <label class="tp-meta-field tp-meta-full">
              <span>Mô tả ngắn (tùy chọn — bỏ trống sẽ tự ẩn)</span>
              <input id="tpMetaSub" type="text" value="${MATH.escapeHtml(PACK.subtitle)}" placeholder="VD: Đề ôn tập cuối học kì I" />
            </label>
          </div>
          ${state.packError ? `<div class="tp-alert-rust" style="margin:0 0 10px">${MATH.escapeHtml(state.packError)}</div>` : ""}
          <textarea id="tpPackJsonArea" class="tp-json-area" spellcheck="false">${MATH.escapeHtml(CORE.sampleTemplateJson())}</textarea>
          <div class="tp-modal-foot">
            <label class="tp-btn tp-btn-line tp-btn-sm" style="cursor:pointer">
              Chọn file .json
              <input id="tpPackFileInp" type="file" accept=".json,application/json" style="display:none" />
            </label>
            <button class="tp-btn tp-btn-line tp-btn-sm" data-act="apply-meta-only">Chỉ lưu tiêu đề</button>
            ${isCustom ? `<button class="tp-btn tp-btn-line tp-btn-sm" data-act="restore-pack">Khôi phục mẫu</button>` : ""}
            <button class="tp-btn tp-btn-brass tp-btn-sm" data-act="apply-pack">Áp dụng bộ JSON mới</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderTikzModal() {
    const q = PACK.questions.find((x) => x.id === state.showTikzModalFor);
    if (!q || !q.figure?.tikz) return "";
    return `
      <div class="tp-modal-bg" data-act="close-modals">
        <div class="tp-modal tp-modal-lg" onclick="event.stopPropagation()">
          <div class="tp-modal-top">
            <h3>Mã LaTeX TikZ — Câu ${PACK.questions.indexOf(q) + 1}</h3>
            <div style="display:flex;gap:6px">
              <button class="tp-btn tp-btn-brass tp-btn-sm" data-copy-tikz="${q.id}">${state.copiedTikz ? "Đã sao chép" : "Sao chép TikZ"}</button>
              <button class="tp-btn tp-btn-line tp-btn-sm" data-act="close-modals">Đóng</button>
            </div>
          </div>
          <pre class="tp-code">${MATH.escapeHtml(q.figure.tikz)}</pre>
        </div>
      </div>
    `;
  }

  function renderResetConfirmModal() {
    return `
      <div class="tp-modal-bg" data-act="close-modals">
        <div class="tp-modal tp-confirm-modal" onclick="event.stopPropagation()">
          <div class="tp-confirm-bar"></div>
          <div class="tp-confirm-body">
            <div class="tp-confirm-ico">${ART.icon("refresh", 22)}</div>
            <h3 class="tp-confirm-title">Khởi động lại hành trình?</h3>
            <p class="tp-confirm-desc">Toàn bộ tiến độ mở khóa và điểm đã lưu ở bộ câu hỏi này sẽ được đặt lại về ban đầu.</p>
            <div class="tp-confirm-acts">
              <button class="tp-btn tp-btn-line" data-act="close-modals">Giữ lại</button>
              <button class="tp-btn tp-btn-rust" data-act="confirm-reset">Làm lại từ đầu</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    ensureTimer();
    const root = document.getElementById("templeApp");
    if (!root) return;
    const scores = computeScores();

    let bodyHtml = "";
    if (state.screen === "intro") bodyHtml = renderIntro(scores);
    else if (state.screen === "door_intro") bodyHtml = renderDoorIntro();
    else if (state.screen === "play") bodyHtml = renderChamber();
    else if (state.screen === "victory") bodyHtml = renderVictory(scores);

    const modalHtml = state.showResetConfirm
      ? renderResetConfirmModal()
      : state.showPackModal
      ? renderPackModal()
      : state.showTikzModalFor
      ? renderTikzModal()
      : "";

    root.innerHTML = `
      ${ART.architecturalBackdropSvg()}
      <div class="tp-shell">
        ${renderTopBar(scores)}
        <main class="tp-main">${bodyHtml}</main>
      </div>
      ${modalHtml}
    `;

    MATH.renderMathIn(root);
    bindEvents(root);

    const vaultInput = document.getElementById("tpVaultInput");
    if (vaultInput && !vaultInput.disabled) {
      vaultInput.focus();
      vaultInput.setSelectionRange(vaultInput.value.length, vaultInput.value.length);
    }
  }

  function syncSafeLiveDisplay(val) {
    const liveEl = document.getElementById("tpSafeLiveCode");
    if (liveEl) liveEl.textContent = ((val || "").trim() || "----").slice(0, 9);
  }

  function bindEvents(root) {
    root.querySelectorAll("[data-act]").forEach((el) => {
      el.addEventListener("click", () => {
        const act = el.getAttribute("data-act");
        if (act === "start") startOrResume();
        else if (act === "enter-door") enterDoorNow();
        else if (act === "next-q") goNextQuestion();
        else if (act === "save-pause") saveAndPause();
        else if (act === "toggle-preview") toggleTeacherPreview();
        else if (act === "go-intro") {
          SFX.click();
          state.screen = "intro";
          saveState(false);
          render();
        } else if (act === "open-pack") {
          SFX.click();
          state.packError = "";
          state.showPackModal = true;
          state.showTikzModalFor = null;
          render();
        } else if (act === "apply-meta-only") {
          const grade = document.getElementById("tpMetaGrade")?.value ?? "";
          const chapter = document.getElementById("tpMetaChapter")?.value ?? "";
          const subtitle = document.getElementById("tpMetaSub")?.value ?? "";
          applyPackMetaOnly({ grade, chapter, subtitle });
        } else if (act === "apply-pack") {
          const area = document.getElementById("tpPackJsonArea");
          const grade = document.getElementById("tpMetaGrade")?.value;
          const chapter = document.getElementById("tpMetaChapter")?.value;
          const subtitle = document.getElementById("tpMetaSub")?.value;
          if (area) applyCustomJsonPack(area.value, { grade, chapter, subtitle });
        } else if (act === "restore-pack") {
          restoreDefaultPack();
        } else if (act === "close-modals") {
          state.showPackModal = false;
          state.showResetConfirm = false;
          state.showTikzModalFor = null;
          state.copiedTikz = false;
          render();
        } else if (act === "toggle-sound") {
          state.soundOn = !state.soundOn;
          if (state.soundOn) SFX.click();
          saveState(false);
          render();
        } else if (act === "reset") {
          requestResetConfirm();
        } else if (act === "confirm-reset") {
          resetAllProgress();
        }
      });
    });

    const fileInp = document.getElementById("tpPackFileInp");
    if (fileInp) {
      fileInp.addEventListener("change", () => {
        const file = fileInp.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const area = document.getElementById("tpPackJsonArea");
          if (area) area.value = String(reader.result || "");
        };
        reader.readAsText(file, "utf-8");
      });
    }

    root.querySelectorAll("[data-gv-step]").forEach((el) => {
      el.addEventListener("click", () => teacherStep(Number(el.getAttribute("data-gv-step"))));
    });
    root.querySelectorAll("[data-gv-stage]").forEach((el) => {
      el.addEventListener("click", () => teacherJumpStage(el.getAttribute("data-gv-stage")));
    });
    root.querySelectorAll("[data-open-tikz]").forEach((el) => {
      el.addEventListener("click", () => {
        SFX.click();
        state.showTikzModalFor = el.getAttribute("data-open-tikz");
        state.copiedTikz = false;
        render();
      });
    });
    root.querySelectorAll("[data-copy-tikz]").forEach((el) => {
      el.addEventListener("click", () => {
        const q = PACK.questions.find((x) => x.id === el.getAttribute("data-copy-tikz"));
        if (q?.figure?.tikz && navigator.clipboard) navigator.clipboard.writeText(q.figure.tikz).catch(() => {});
        state.copiedTikz = true;
        render();
      });
    });
    root.querySelectorAll("[data-mcq-pick]").forEach((el) => {
      el.addEventListener("click", () => pickMcqStone(Number(el.getAttribute("data-mcq-pick"))));
    });
    root.querySelectorAll("[data-tf-qid]").forEach((el) => {
      el.addEventListener("click", () => {
        toggleTfDraft(
          el.getAttribute("data-tf-qid"),
          Number(el.getAttribute("data-tf-idx")),
          el.getAttribute("data-tf-val") === "true"
        );
      });
    });
    root.querySelectorAll("[data-spin-tf]").forEach((el) => {
      el.addEventListener("click", () => spinTrueFalseWheel());
    });
    root.querySelectorAll("[data-spin-sa]").forEach((el) => {
      el.addEventListener("click", () => spinVaultLock());
    });

    const vaultInput = document.getElementById("tpVaultInput");
    if (vaultInput) {
      const qId = vaultInput.getAttribute("data-sa-qid");
      vaultInput.addEventListener("input", () => {
        state.draftSa[qId] = vaultInput.value;
        syncSafeLiveDisplay(vaultInput.value);
        saveState(false);
        const btn = root.querySelector("[data-spin-sa]");
        if (btn) btn.disabled = !vaultInput.value.trim();
      });
      vaultInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && vaultInput.value.trim()) {
          e.preventDefault();
          spinVaultLock();
        }
      });
    }

    root.querySelectorAll("[data-pad-key]").forEach((el) => {
      el.addEventListener("click", () => {
        if (state.animState === "spinning") return;
        SFX.click();
        const key = el.getAttribute("data-pad-key");
        const qId = el.getAttribute("data-pad-qid");
        const cur = state.draftSa[qId] || "";
        if (key === "BACK") state.draftSa[qId] = cur.slice(0, -1);
        else if (key === "CLEAR") state.draftSa[qId] = "";
        else if (cur.length < 9) state.draftSa[qId] = cur + key;

        const inp = document.getElementById("tpVaultInput");
        if (inp) {
          inp.value = state.draftSa[qId];
          inp.focus();
        }
        syncSafeLiveDisplay(state.draftSa[qId]);
        saveState(false);
        const btn = root.querySelector("[data-spin-sa]");
        if (btn) btn.disabled = !state.draftSa[qId].trim();
      });
    });
  }

  async function boot() {
    CORE.registerBackHook((opts) => saveState(true, opts));
    const remotePack = await CORE.fetchRemotePackIfRequested();
    if (remotePack) {
      PACK = CORE.buildPack(remotePack, SHELL_STAGE_META, SHELL_DEFAULTS);
      CORE.syncDocumentTitle(PACK);
      CORE.hydrateProgressIfNeeded(progressKey());
      state = loadState();
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render);
    else render();
    window.addEventListener("load", () => {
      const root = document.getElementById("templeApp");
      if (root) MATH.renderMathIn(root);
    });
  }

  boot();
})();
