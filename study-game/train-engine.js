/**
 * VỎ BỌC GAME 3 — CHUYẾN TÀU PHÁ ÁN LÚC NỬA ĐÊM (MODULAR GAME SHELL)
 * - Dùng chung chuẩn bộ câu hỏi StudyGameCore: thêm/bớt câu tùy ý cho từng toa
 * - Tự động ẩn toa trống; hỗ trợ hình TikZ (SVG + mã TikZ) và hình ảnh thường ở cả đề bài & lời giải
 * - HS trả lời sai tự sửa lại đến khi đúng; tự động lưu tiến độ từng câu + Chế độ Xem trước GV
 */
(function () {
  const CORE = window.StudyGameCore;
  const ART = window.TrainArt;
  const MATH = window.LiveMath;

  const CUSTOM_PACK_KEY = "edu_shell3_custom_pack_v1";
  const SAVE_PREFIX = "edu_shell3_progress_v1_";

  const SHELL_STAGE_META = {
    mcq: { id: "car1", name: "Toa 1: Hiện Trường Vật Chứng", partShort: "Phần I · Trắc nghiệm 4 phương án" },
    true_false: { id: "car2", name: "Toa 2: Đối Chất 4 Nhân Chứng", partShort: "Phần II · Đúng / Sai 4 ý" },
    short_answer: { id: "car3", name: "Toa 3: Vali Hồ Sơ Mật", partShort: "Phần III · Trả lời ngắn" },
  };

  const SHELL_DEFAULTS = {
    title: "CHUYẾN TÀU PHÁ ÁN LÚC NỬA ĐÊM",
  };

  function resolveRawPack() {
    if (window.STUDY_GAME_PACK && Array.isArray(window.STUDY_GAME_PACK.questions)) {
      return window.STUDY_GAME_PACK;
    }
    return CORE.loadCustomPack(CUSTOM_PACK_KEY) || window.CHAPTER3_TRAIN_DATA;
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
    function tone(freq, dur, type = "sine", vol = 0.06, delay = 0) {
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
        gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (_) {}
    }
    return {
      click: () => tone(300, 0.04, "triangle", 0.04),
      typeClick: () => tone(520, 0.035, "square", 0.025),
      stampFail: () => {
        tone(130, 0.12, "sawtooth", 0.06, 0);
        tone(90, 0.18, "sawtooth", 0.055, 0.08);
      },
      stampOk: () => {
        tone(440, 0.1, "triangle", 0.055, 0);
        tone(587.33, 0.18, "sine", 0.06, 0.08);
      },
      latchPop: () => {
        tone(420, 0.07, "triangle", 0.055, 0);
        tone(640, 0.09, "triangle", 0.06, 0.09);
        tone(523.25, 0.18, "sine", 0.065, 0.22);
        tone(659.25, 0.28, "sine", 0.065, 0.34);
      },
      trainBell: () => {
        tone(392, 0.14, "sine", 0.05, 0);
        tone(493.88, 0.22, "sine", 0.055, 0.12);
      },
    };
  })();

  const urlParams = new URLSearchParams(window.location.search);
  const isStudentLocked = urlParams.get("student") === "1";
  const initialTeacherMode = !isStudentLocked && (urlParams.get("gv") === "1" || urlParams.get("preview") === "1");

  function defaultState() {
    return {
      screen: "intro", // intro | car_intro | play | victory
      currentIndex: 0,
      carIntroId: PACK.stages[0]?.id || "car1",
      progress: {},
      draftTf: {},
      draftSa: {},
      elapsedSec: 0,
      soundOn: true,
      lastSavedAt: null,
      teacherPreview: initialTeacherMode,
      animState: "idle",
      shakeDesk: false,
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
        shakeDesk: false,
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
        carIntroId: state.carIntroId,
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
      const el = document.getElementById("trSavedLbl");
      if (el && state.lastSavedAt) el.textContent = `Lưu ${formatClockHHMM(state.lastSavedAt)}`;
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
        const el = document.getElementById("trClockVal");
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

  function triggerDeskShake() {
    state.shakeDesk = true;
    setTimeout(() => {
      state.shakeDesk = false;
      const el = document.querySelector(".tr-folder");
      if (el) el.classList.remove("is-shaking");
    }, 440);
  }

  function restAnimFor(q) {
    return state.progress[q?.id]?.solved ? "unlocked" : "idle";
  }

  // =========================================================================
  // ACTIONS
  // =========================================================================
  function startOrResume() {
    clearAnimTimer();
    if (PACK.questions.length === 0) return;
    SFX.trainBell();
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
    state.animState = restAnimFor(q);
    const hasStarted = Object.keys(state.progress).length > 0;
    if (targetIdx === 0 && !hasStarted) {
      state.carIntroId = q.stageId;
      state.screen = "car_intro";
    } else {
      state.screen = "play";
    }
    saveState();
    render();
  }

  function enterCarNow() {
    SFX.click();
    state.animState = restAnimFor(PACK.questions[state.currentIndex]);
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
      const el = document.getElementById("trSaveToast");
      if (el) el.remove();
    }, 2600);
  }

  function toggleTeacherPreview() {
    SFX.click();
    state.teacherPreview = !state.teacherPreview;
    if (state.teacherPreview && state.screen === "intro" && PACK.questions.length > 0) state.screen = "play";
    state.animState = restAnimFor(PACK.questions[state.currentIndex]);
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
    state.animState = restAnimFor(PACK.questions[nextIdx]);
    saveState(false);
    render();
  }

  function teacherJumpCar(stageId) {
    if (!state.teacherPreview) return;
    const idx = PACK.questions.findIndex((q) => q.stageId === stageId);
    if (idx === -1) return;
    clearAnimTimer();
    SFX.click();
    state.currentIndex = idx;
    state.screen = "play";
    state.animState = restAnimFor(PACK.questions[idx]);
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
    PACK = CORE.buildPack(window.CHAPTER3_TRAIN_DATA, SHELL_STAGE_META, SHELL_DEFAULTS);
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

  function pickEvidence(optionIdx) {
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
      state.animState = "unlocked";
      SFX.stampOk();
    } else {
      qp.wrongChoices.push(optionIdx);
      const letter = ["A", "B", "C", "D"][optionIdx] || String(optionIdx + 1);
      qp.lastFailMsg = `Vật chứng ${letter} chưa chính xác. Hãy xem lại các vật chứng còn lại.`;
      state.animState = "jammed";
      SFX.stampFail();
      triggerDeskShake();
    }
    saveState();
    render();
  }

  function toggleWitness(qId, idx, val) {
    const qp = getQProgress(qId);
    if (qp.solved || state.animState === "checking") return;
    SFX.typeClick();
    if (!state.draftTf[qId]) state.draftTf[qId] = [null, null, null, null];
    state.draftTf[qId][idx] = val;
    if (state.animState === "jammed") state.animState = "idle";
    saveState(false);
    render();
  }

  function verifyWitnesses() {
    const q = PACK.questions[state.currentIndex];
    if (!q || state.animState === "checking") return;
    const qp = getQProgress(q.id);
    if (qp.solved) return;

    const draft = state.draftTf[q.id] || [null, null, null, null];
    if (draft.slice(0, q.statements.length).some((v) => v === null)) return;

    clearAnimTimer();
    state.animState = "checking";
    SFX.click();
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
        state.animState = "unlocked";
        SFX.stampOk();
      } else {
        qp.lastFailMsg = `Lời khai còn mâu thuẫn — mới đối chất khớp ${rightCount}/${q.statements.length} nhân chứng. Rà soát lại rồi đóng dấu lại.`;
        state.animState = "jammed";
        SFX.stampFail();
        triggerDeskShake();
      }
      saveState();
      render();
    }, 360);
  }

  function unlockBriefcase() {
    const q = PACK.questions[state.currentIndex];
    if (!q || state.animState === "checking") return;
    const qp = getQProgress(q.id);
    if (qp.solved) return;

    const raw = (state.draftSa[q.id] || "").trim();
    if (!raw) return;

    clearAnimTimer();
    state.animState = "checking";
    SFX.typeClick();
    render();

    animTimer = setTimeout(() => {
      const ok = CORE.isShortAnswerMatch(raw, q.acceptedAnswers);
      qp.attempts += 1;
      if (qp.firstScore === null) qp.firstScore = ok ? q.points : 0;

      if (ok) {
        qp.solved = true;
        qp.lastFailMsg = "";
        state.animState = "opening";
        SFX.latchPop();
      } else {
        qp.lastFailMsg = `Kẹp khóa vali kẹt cứng — mã "${raw}" chưa khớp. Tính lại và thử mã khác.`;
        state.animState = "jammed";
        SFX.stampFail();
        triggerDeskShake();
      }
      saveState();
      render();
    }, 420);
  }

  function goNextQuestion() {
    clearAnimTimer();
    SFX.click();
    const curQ = PACK.questions[state.currentIndex];
    if (!state.progress[curQ.id]?.solved && !state.teacherPreview) return;

    const nextIdx = state.currentIndex + 1;
    if (nextIdx >= PACK.questions.length) {
      SFX.trainBell();
      state.screen = "victory";
      saveState();
      render();
      return;
    }

    const nextQ = PACK.questions[nextIdx];
    state.currentIndex = nextIdx;
    state.animState = restAnimFor(nextQ);
    if (nextQ.stageId !== curQ.stageId) {
      SFX.trainBell();
      state.carIntroId = nextQ.stageId;
      state.screen = "car_intro";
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
    SFX.trainBell();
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
  function renderWindowHeader(scores) {
    const curQ = PACK.questions[state.currentIndex] || PACK.questions[0];
    const st = curQ ? getStageById(curQ.stageId) : PACK.stages[0];
    const carQs = st ? getStageQuestions(st.id) : [];
    const qInCar = curQ ? carQs.findIndex((x) => x.id === curQ.id) + 1 : 1;
    const carDoneMap = {};
    PACK.stages.forEach((s) => {
      const b = scores.byStage[s.id];
      carDoneMap[s.id] = b && b.solved === b.total && b.total > 0;
    });
    const activeStageId = state.screen === "intro" ? "" : st?.id || "";
    return ART.carriageWindowStripSvg(PACK.stages, activeStageId, qInCar, carQs.length, carDoneMap);
  }

  const STORY_INTRO_HTML =
    "Bạn vào vai <strong>Thám Tử Tốc Hành</strong> đang có mặt trên chuyến tàu đêm xuyên lục địa. Hãy lần lượt điều tra qua 3 toa tàu bị phong tỏa để truy tìm kẻ gian và thu hồi <strong>Bản Mật Lệnh Hoàng Gia</strong> trước khi tàu cập ga cuối.";

  function getStageBriefing(st) {
    if (st.type === "mcq") {
      return {
        text: "Hiện trường tại Toa Hành Khách còn vương lại nhiều vật chứng thật giả lẫn lộn do kẻ trộm cố tình đánh lạc hướng. Hãy soi xét kỹ và chọn đúng 1 trong 4 manh mối chuẩn xác để lần theo dấu vết thủ phạm.",
        cta: "Khám nghiệm Toa Hành Khách",
      };
    }
    if (st.type === "true_false") {
      return {
        text: "Tại Toa Đối Chất, 4 nhân chứng đang đưa ra những lời khai mâu thuẫn nhau. Hãy xác định chính xác từng lời khai Đúng / Sai rồi đóng dấu hồ sơ để vạch trần kẻ nói dối.",
        cta: "Vào Toa Đối Chất",
      };
    }
    return {
      text: "Chiếc <strong>Vali Da</strong> chứa Bản Mật Lệnh Hoàng Gia đã được tìm thấy ở Toa Bưu Chính nhưng bị khóa chặt bằng mã số. Hãy tính đúng mã khóa để bật tung chiếc vali và thu hồi nguyên vẹn bản mật lệnh!",
      cta: "Mở khóa Vali Mật",
    };
  }

  function renderIntro(scores) {
    const hasProgress = scores.totalSolved > 0 || Object.keys(state.progress).length > 0;
    const firstUnsolvedIdx = PACK.questions.findIndex((q) => !state.progress[q.id]?.solved);
    const resumeQ = firstUnsolvedIdx >= 0 ? PACK.questions[firstUnsolvedIdx] : null;
    const resumeText =
      hasProgress && resumeQ
        ? `Đang điều tra tại ${getStageById(resumeQ.stageId).name} · Đã giải ${scores.totalSolved}/${scores.totalQuestions} hồ sơ`
        : "";

    const carRows = PACK.stages
      .map((s, idx) => {
        const b = scores.byStage[s.id];
        const prevDone =
          idx === 0 ||
          scores.byStage[PACK.stages[idx - 1].id].solved === scores.byStage[PACK.stages[idx - 1].id].total;
        const done = b.solved === b.total && b.total > 0;
        return `
          <div class="tr-car-ticket ${done ? "is-done" : prevDone ? "is-open" : "is-locked"}">
            <span class="tr-ct-no">TOA 0${s.number}</span>
            <div class="tr-ct-mid">
              <strong>${MATH.escapeHtml(s.name)}</strong>
            </div>
            <span class="tr-ct-st">${done ? "Xong" : prevDone ? `${b.solved}/${b.total}` : "Khóa"}</span>
          </div>`;
      })
      .join("");

    return `
      <div class="tr-desk-wrap">
        ${state.saveToast ? `<div class="tr-save-toast" id="trSaveToast">${ART.icon("check", 15)} Đã lưu hồ sơ. Lần sau mở lại sẽ tiếp tục đúng câu đang dở.</div>` : ""}
        <article class="tr-folder tr-folder-intro">
          <div class="tr-folder-tab">HỒ SƠ CHUYẾN TÀU</div>
          <div class="tr-intro-inner">
            <div class="tr-case-stamp">MẬT</div>
            ${PACK.label ? `<div class="tr-kicker">${MATH.escapeHtml(PACK.label)}</div>` : ""}
            <h1 class="tr-case-title">${MATH.escapeHtml(PACK.title)}</h1>
            ${PACK.subtitle ? `<p class="tr-case-sub">${MATH.escapeHtml(PACK.subtitle)}</p>` : ""}
            <div class="tr-story-box">
              <div class="tr-story-row">${STORY_INTRO_HTML}</div>
            </div>
            ${resumeText ? `<p class="tr-case-meta">${MATH.escapeHtml(resumeText)}</p>` : ""}

            <div class="tr-ticket-list">${carRows}</div>

            <div class="tr-intro-btns">
              <button class="tr-btn tr-btn-forest tr-btn-lg" data-act="start">
                <span>${hasProgress ? "Tiếp tục phá án" : "Lên tàu điều tra"}</span>
                ${ART.icon("arrowRight", 16)}
              </button>
            </div>
          </div>
        </article>
      </div>
    `;
  }

  function renderCarIntro() {
    const st = getStageById(state.carIntroId);
    const ico = st.type === "mcq" ? "magnify" : st.type === "true_false" ? "stamp" : "briefcase";
    const br = getStageBriefing(st);
    return `
      <div class="tr-desk-wrap">
        <article class="tr-folder tr-folder-splash">
          <div class="tr-folder-tab">TOA 0${st.number} / 0${PACK.stages.length}</div>
          <div class="tr-splash-body">
            <div class="tr-splash-ico">${ART.icon(ico, 28)}</div>
            <h2 class="tr-splash-h2">${MATH.escapeHtml(st.name)}</h2>
            <div class="tr-brief-box">
              <p class="tr-brief-line">${br.text}</p>
            </div>
            <button class="tr-btn tr-btn-forest" data-act="enter-car">
              <span>${br.cta}</span>
              ${ART.icon("arrowRight", 16)}
            </button>
          </div>
        </article>
      </div>
    `;
  }

  function renderCaseDesk() {
    const q = PACK.questions[state.currentIndex];
    if (!q) return "";
    const qp = getQProgress(q.id);
    const st = getStageById(q.stageId);
    const qs = getStageQuestions(q.stageId);
    const qInCar = qs.findIndex((x) => x.id === q.id) + 1;

    let mechHtml = "";
    if (q.type === "mcq") mechHtml = renderCar1Evidence(q, qp, qInCar);
    else if (q.type === "true_false") mechHtml = renderCar2Witnesses(q, qp);
    else mechHtml = renderCar3Briefcase(q, qp);

    const figureHtml = CORE.renderFigureHtml(q, {
      plateClass: "tr-tikz-plate",
      tikzBtnClass: "tr-tikz-btn",
      teacherPreview: state.teacherPreview,
    });

    const failStrip =
      !qp.solved && qp.lastFailMsg
        ? `<div class="tr-fail-stamp">${ART.icon("trap", 15)}<span>${MATH.escapeHtml(qp.lastFailMsg)}</span></div>`
        : "";

    const solvedHtml = qp.solved ? renderSolvedFile(q, qp) : "";

    return `
      <div class="tr-desk-wrap">
        <article class="tr-folder ${state.shakeDesk ? "is-shaking" : ""}">
          <div class="tr-folder-tab-row">
            <span class="tr-folder-tab">${MATH.escapeHtml(st.name)} · CÂU ${qInCar}/${qs.length}</span>
            <span class="tr-file-code">HỒ SƠ #${String(state.currentIndex + 1).padStart(2, "0")}</span>
          </div>

          <div class="tr-paper-sheet ${figureHtml ? "has-tikz" : ""}">
            <div class="tr-prompt-txt">${MATH.formatRichText(q.prompt)}</div>
            ${figureHtml}
          </div>

          <div class="tr-desk-mech">${mechHtml}</div>
          ${failStrip}
          ${solvedHtml}
        </article>
      </div>
    `;
  }

  function renderCar1Evidence(q, qp, qNum) {
    const letters = ["A", "B", "C", "D", "E", "F"];
    return `
      <div class="tr-evidence-grid">
        ${q.options
          .map((opt, idx) => {
            const fake = qp.wrongChoices.includes(idx);
            const verified = qp.solved && idx === q.correctIndex;
            let cls = "tr-ev-card";
            if (verified) cls += " is-verified";
            else if (fake) cls += " is-fake";
            else if (qp.solved) cls += " is-dim";
            return `
              <button class="${cls}" data-mcq-pick="${idx}" ${qp.solved || fake ? "disabled" : ""}>
                <div class="tr-ev-top">
                  <span class="tr-ev-tag">VẬT CHỨNG ${String(qNum).padStart(2, "0")}${letters[idx] || idx + 1}</span>
                  <span class="tr-ev-letter">${letters[idx] || idx + 1}</span>
                </div>
                <div class="tr-ev-val">${MATH.formatRichText(opt)}</div>
                ${fake ? `<span class="tr-ink-stamp is-red">LOẠI</span>` : ""}
                ${verified ? `<span class="tr-ink-stamp is-green">XÁC THỰC</span>` : ""}
              </button>`;
          })
          .join("")}
      </div>
    `;
  }

  function renderCar2Witnesses(q, qp) {
    const draft = state.draftTf[q.id] || [null, null, null, null];
    const allPicked = draft.slice(0, q.statements.length).every((v) => v !== null);
    const isBusy = state.animState === "checking";

    const cards = q.statements
      .map((st, idx) => {
        const picked = draft[idx];
        return `
          <div class="tr-witness-card ${qp.solved ? "is-cleared" : ""}">
            <div class="tr-w-head">
              <div class="tr-w-avatar">${ART.witnessPortraitSvg(idx)}</div>
              <div class="tr-w-meta">
                <span class="tr-w-id">NHÂN CHỨNG ${st.label.toUpperCase()}</span>
                <strong>${ART.witnessRoleName(idx)}</strong>
              </div>
              <div class="tr-w-sw">
                <button class="tr-w-btn ${picked === true ? "is-true" : ""}" data-tf-qid="${q.id}" data-tf-idx="${idx}" data-tf-val="true" ${qp.solved || isBusy ? "disabled" : ""}>Thật (Đ)</button>
                <button class="tr-w-btn ${picked === false ? "is-false" : ""}" data-tf-qid="${q.id}" data-tf-idx="${idx}" data-tf-val="false" ${qp.solved || isBusy ? "disabled" : ""}>Dối (S)</button>
              </div>
            </div>
            <div class="tr-w-quote">${MATH.formatRichText(st.text)}</div>
            ${qp.solved && st.note ? `<div class="tr-w-note">${MATH.formatRichText(st.note)}</div>` : ""}
          </div>`;
      })
      .join("");

    return `
      <div class="tr-witness-grid">${cards}</div>
      ${
        !qp.solved
          ? `<div class="tr-verdict-row">
              <button class="tr-btn tr-btn-burgundy" data-verify-tf="1" ${allPicked && !isBusy ? "" : "disabled"}>
                ${ART.icon("stamp", 16)}
                <span>${isBusy ? "Đang đối chất..." : "Đóng dấu kết luận đối chất"}</span>
              </button>
            </div>`
          : ""
      }
    `;
  }

  function renderCar3Briefcase(q, qp) {
    const val = state.draftSa[q.id] || "";
    const isBusy = state.animState === "checking";
    const caseState = qp.solved ? (state.animState === "opening" ? "opening" : "unlocked") : state.animState;
    const keys = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "-", "0", "."];

    return `
      <div class="tr-case-layout">
        <div class="tr-case-vis">${ART.detectiveBriefcaseHtml(val, caseState)}</div>
        <div class="tr-case-ctrl">
          <div class="tr-case-input-row">
            <input
              id="trCaseInput"
              class="tr-case-input ${qp.solved ? "is-ok" : caseState === "jammed" ? "is-fail" : ""}"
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
                ? `<button class="tr-btn tr-btn-burgundy" data-unlock-sa="1" ${val.trim() && !isBusy ? "" : "disabled"}>
                    ${ART.icon("unlock", 15)}
                    <span>${isBusy ? "Đang mở..." : "Mở vali"}</span>
                  </button>`
                : `<div class="tr-case-ans">Mật mã: <strong>${MATH.escapeHtml(q.displayAnswer)}</strong></div>`
            }
          </div>
          ${
            !qp.solved
              ? `<div class="tr-pad">
                  ${keys.map((k) => `<button type="button" class="tr-pk" data-pad-key="${k}" data-pad-qid="${q.id}" ${isBusy ? "disabled" : ""}>${k}</button>`).join("")}
                  <button type="button" class="tr-pk tr-pk-fn" data-pad-key="BACK" data-pad-qid="${q.id}" ${isBusy ? "disabled" : ""}>Xóa</button>
                  <button type="button" class="tr-pk tr-pk-fn" data-pad-key="CLEAR" data-pad-qid="${q.id}" ${isBusy ? "disabled" : ""}>Xóa hết</button>
                </div>`
              : ""
          }
        </div>
      </div>
    `;
  }

  function renderSolvedFile(q, qp) {
    const clean = Math.abs((qp.firstScore || 0) - q.points) < 1e-6;
    const title = clean
      ? `Chính xác · +${q.points.toFixed(2)}đ`
      : `Đã mở khóa · Điểm lần đầu ${(qp.firstScore || 0).toFixed(2)}/${q.points.toFixed(2)}đ`;

    const nextLabel =
      state.currentIndex + 1 < PACK.questions.length
        ? PACK.questions[state.currentIndex + 1].stageId !== q.stageId
          ? "Sang Toa tiếp theo"
          : "Câu tiếp theo"
        : "Kết luận hồ sơ";

    const solBodyHtml = CORE.renderSolutionBodyHtml(q);

    return `
      <div class="tr-solved-note ${clean ? "is-clean" : ""}">
        <div class="tr-sn-head">
          <span class="tr-sn-title">${ART.icon("check", 15)} ${title}</span>
        </div>

        ${
          solBodyHtml
            ? `<details class="tr-sol-acc" ${!clean ? "open" : ""}>
          <summary>Lời giải chi tiết</summary>
          <div class="tr-sol-v">${solBodyHtml}</div>
        </details>`
            : ""
        }

        <div class="tr-sn-foot">
          <button class="tr-btn tr-btn-forest" data-act="next-q">
            <span>${nextLabel}</span>
            ${ART.icon("arrowRight", 15)}
          </button>
        </div>
      </div>
    `;
  }

  function renderVictory(scores) {
    const end = CORE.evaluateEnding(scores, PACK.passRate);
    const outcomeTitle = end.passed
      ? "Chúc mừng! Bạn đã phá án & thu hồi Bản Mật Lệnh Hoàng Gia!"
      : "Xin chia buồn! Tên trộm đã kịp tẩu thoát khỏi ga cuối...";
    const outcomeDesc = end.passed
      ? `Tỉ lệ suy luận chính xác ${end.pct}% (đạt mốc ${end.passRate}%) — vali mật đã mở tung và thủ phạm bị bắt giữ ngay trước khi chuyến tàu đêm cập bến!`
      : `Tỉ lệ chính xác mới đạt ${end.pct}% (yêu cầu tối thiểu ${end.passRate}%), thủ phạm đã lợi dụng lúc hồ sơ còn sai sót để trốn thoát. Hãy lật lại hồ sơ và điều tra lần nữa nhé!`;
    return `
      <div class="tr-desk-wrap">
        <article class="tr-folder">
          <div class="tr-folder-tab">${end.passed ? "PHÁ ÁN THÀNH CÔNG" : "HỒ SƠ CHƯA KHÉP"} · ${end.pct}% / ${end.passRate}%</div>
          <div class="tr-v-head">
            <div>
              ${PACK.label ? `<div class="tr-kicker">${MATH.escapeHtml(PACK.label)}</div>` : ""}
              <h2 class="tr-case-title" style="margin:4px 0">${MATH.escapeHtml(PACK.title)}</h2>
              <p class="tr-case-sub">Thời gian ${formatTime(state.elapsedSec)} · Hoàn thành ${scores.totalSolved}/${scores.totalQuestions} câu</p>
            </div>
            <div class="tr-v-score">${scores.totalEarned.toFixed(2)}<span>/${scores.totalMax.toFixed(2)}đ</span></div>
          </div>

          <div class="tr-outcome-box ${end.passed ? "is-win" : "is-fail"}">
            <h3 class="tr-outcome-h">${outcomeTitle}</h3>
            <p class="tr-outcome-p">${outcomeDesc}</p>
          </div>

          <div class="tr-v-grid" style="grid-template-columns: repeat(${Math.max(1, PACK.stages.length)}, minmax(0, 1fr))">
            ${PACK.stages
              .map((s) => {
                const b = scores.byStage[s.id];
                return `
                  <div class="tr-v-cell">
                    <div class="tr-vc-k">${MATH.escapeHtml(s.name)}</div>
                    <div class="tr-vc-v">${b.earned.toFixed(2)}<span>/${b.max.toFixed(2)}đ</span></div>
                    <div class="tr-vc-s">Đúng lần đầu: ${b.firstPerfect}/${b.total}</div>
                  </div>`;
              })
              .join("")}
          </div>

          <div class="tr-intro-btns">
            <button class="tr-btn tr-btn-forest" data-act="reset">${end.passed ? "Chơi lại từ đầu" : "Điều tra lại ngay"}</button>
            <button class="tr-btn tr-btn-paper" data-act="go-intro">Về trang đầu</button>
          </div>
        </article>
      </div>
    `;
  }

  function renderBottomTicketBar(scores) {
    const q = PACK.questions[state.currentIndex];
    const gvControls =
      state.teacherPreview && state.screen === "play" && q
        ? `<div class="tr-bar-gv">
            <span class="tr-gv-pill">GV · ${state.currentIndex + 1}/${PACK.questions.length}</span>
            ${PACK.stages
              .map((s) => `<button class="tr-bar-tab ${q.stageId === s.id ? "is-cur" : ""}" data-gv-car="${s.id}">T${s.number}</button>`)
              .join("")}
            ${q.figure?.tikz ? `<button class="tr-bar-btn" data-open-tikz="${q.id}">${ART.icon("code", 13)} TikZ</button>` : ""}
            <button class="tr-bar-btn" data-gv-step="-1" ${state.currentIndex <= 0 ? "disabled" : ""}>${ART.icon("arrowLeft", 13)} Trước</button>
            <button class="tr-bar-btn" data-gv-step="1" ${state.currentIndex >= PACK.questions.length - 1 ? "disabled" : ""}>Sau ${ART.icon("arrowRight", 13)}</button>
          </div>`
        : "";

    return `
      <footer class="tr-ticket-bar">
        <div class="tr-bar-left">
          ${CORE.renderHubBackBtnHtml("dark")}
          <button class="tr-bar-home" data-act="go-intro" title="Về bìa hồ sơ">
            ${ART.icon("train", 15)}
            <span>TÀU ĐÊM</span>
          </button>
          <span class="tr-bar-sep"></span>
          <span class="tr-bar-stat">Điểm <strong class="is-jade">${scores.totalEarned.toFixed(2)}/${scores.totalMax.toFixed(2)}</strong></span>
          <span class="tr-bar-sep"></span>
          <span class="tr-bar-stat">Xong <strong>${scores.totalSolved}/${scores.totalQuestions}</strong></span>
          <span class="tr-bar-sep tr-hide-sm"></span>
          <span class="tr-bar-mono tr-hide-sm" id="trClockVal">${formatTime(state.elapsedSec)}</span>
          <span class="tr-bar-saved tr-hide-md" id="trSavedLbl">${state.lastSavedAt ? `Lưu ${formatClockHHMM(state.lastSavedAt)}` : "Tự lưu"}</span>
        </div>

        ${gvControls}

        <div class="tr-bar-right">
          ${
            isStudentLocked
              ? ""
              : `<button class="tr-bar-btn ${state.teacherPreview ? "is-on" : ""}" data-act="toggle-preview" title="Chế độ Xem trước GV">
                  ${ART.icon("eye", 14)}
                  <span>GV</span>
                </button>`
          }
          ${
            state.screen === "play"
              ? `<button class="tr-bar-btn" data-act="save-pause" title="Lưu kết quả & Tạm nghỉ">
                  ${ART.icon("save", 14)}
                  <span class="tr-hide-sm">Tạm nghỉ</span>
                </button>`
              : ""
          }
          <button class="tr-bar-btn" data-act="toggle-sound" title="${state.soundOn ? "Tắt âm" : "Bật âm"}">
            ${ART.icon(state.soundOn ? "soundOn" : "soundOff", 14)}
          </button>
          <button class="tr-bar-btn" data-act="reset" title="Làm lại từ đầu">
            ${ART.icon("refresh", 13)}
          </button>
        </div>
      </footer>
    `;
  }

  function renderPackModal() {
    const isCustom = Boolean(CORE.loadCustomPack(CUSTOM_PACK_KEY));
    return `
      <div class="tr-modal-bg" data-act="close-modals">
        <div class="tr-modal tr-modal-lg" onclick="event.stopPropagation()">
          <div class="tr-modal-top">
            <h3>Thiết lập tiêu đề & Nạp bộ câu hỏi (Vỏ Game 3)</h3>
            <button class="tr-btn tr-btn-paper tr-btn-xs" data-act="close-modals">Đóng</button>
          </div>
          <p class="tr-modal-sub">Môn / Lớp và Tiêu đề Chương có thể nhập riêng cho từng bài tập. Tối đa khuyến nghị: 25 ABCD · 10 Đúng/Sai · 20 TLN.</p>
          <div class="tr-meta-grid">
            <label class="tr-meta-field">
              <span>Môn / Khối lớp</span>
              <input id="trMetaGrade" type="text" value="${MATH.escapeHtml(PACK.grade)}" placeholder="VD: Toán 10, Toán 12..." />
            </label>
            <label class="tr-meta-field">
              <span>Tiêu đề Chương / Chủ đề</span>
              <input id="trMetaChapter" type="text" value="${MATH.escapeHtml(PACK.chapter)}" placeholder="VD: Chương I · Mệnh đề & Tập hợp..." />
            </label>
            <label class="tr-meta-field tr-meta-full">
              <span>Mô tả ngắn (tùy chọn — bỏ trống sẽ tự ẩn)</span>
              <input id="trMetaSub" type="text" value="${MATH.escapeHtml(PACK.subtitle)}" placeholder="VD: Đề ôn tập cuối học kì I" />
            </label>
          </div>
          ${state.packError ? `<div class="tr-fail-stamp" style="margin:0 0 10px">${MATH.escapeHtml(state.packError)}</div>` : ""}
          <textarea id="trPackJsonArea" class="tr-json-area" spellcheck="false">${MATH.escapeHtml(CORE.sampleTemplateJson())}</textarea>
          <div class="tr-modal-foot">
            <label class="tr-btn tr-btn-paper tr-btn-xs" style="cursor:pointer">
              Chọn file .json
              <input id="trPackFileInp" type="file" accept=".json,application/json" style="display:none" />
            </label>
            <button class="tr-btn tr-btn-paper tr-btn-xs" data-act="apply-meta-only">Chỉ lưu tiêu đề</button>
            ${isCustom ? `<button class="tr-btn tr-btn-paper tr-btn-xs" data-act="restore-pack">Khôi phục mẫu</button>` : ""}
            <button class="tr-btn tr-btn-forest tr-btn-xs" data-act="apply-pack">Áp dụng bộ JSON mới</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderTikzModal() {
    const q = PACK.questions.find((x) => x.id === state.showTikzModalFor);
    if (!q || !q.figure?.tikz) return "";
    return `
      <div class="tr-modal-bg" data-act="close-modals">
        <div class="tr-modal tr-modal-lg" onclick="event.stopPropagation()">
          <div class="tr-modal-top">
            <h3>Mã LaTeX TikZ — Câu ${PACK.questions.indexOf(q) + 1}</h3>
            <div class="tr-modal-btns">
              <button class="tr-btn tr-btn-forest tr-btn-xs" data-copy-tikz="${q.id}">${state.copiedTikz ? "Đã sao chép" : "Sao chép TikZ"}</button>
              <button class="tr-btn tr-btn-paper tr-btn-xs" data-act="close-modals">Đóng</button>
            </div>
          </div>
          <pre class="tr-code">${MATH.escapeHtml(q.figure.tikz)}</pre>
        </div>
      </div>
    `;
  }

  function renderResetConfirmModal() {
    return `
      <div class="tr-modal-bg" data-act="close-modals">
        <div class="tr-modal tr-confirm-modal" onclick="event.stopPropagation()">
          <div class="tr-confirm-tab">XÁC NHẬN HỒ SƠ</div>
          <div class="tr-confirm-body">
            <div class="tr-confirm-ico">${ART.icon("refresh", 22)}</div>
            <h3 class="tr-confirm-title">Niêm phong lại hồ sơ từ đầu?</h3>
            <p class="tr-confirm-desc">Các vật chứng, lời khai và mật mã đã giải ở chuyến tàu này sẽ được xóa để điều tra lại từ đầu.</p>
            <div class="tr-confirm-acts">
              <button class="tr-btn tr-btn-paper" data-act="close-modals">Quay lại</button>
              <button class="tr-btn tr-btn-wax" data-act="confirm-reset">Làm lại từ đầu</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    ensureTimer();
    const root = document.getElementById("trainApp");
    if (!root) return;
    const scores = computeScores();

    let bodyHtml = "";
    if (state.screen === "intro") bodyHtml = renderIntro(scores);
    else if (state.screen === "car_intro") bodyHtml = renderCarIntro();
    else if (state.screen === "play") bodyHtml = renderCaseDesk();
    else if (state.screen === "victory") bodyHtml = renderVictory(scores);

    const modalHtml = state.showResetConfirm
      ? renderResetConfirmModal()
      : state.showPackModal
      ? renderPackModal()
      : state.showTikzModalFor
      ? renderTikzModal()
      : "";

    root.innerHTML = `
      <div class="tr-shell">
        ${renderWindowHeader(scores)}
        <main class="tr-main">${bodyHtml}</main>
        ${renderBottomTicketBar(scores)}
      </div>
      ${modalHtml}
    `;

    MATH.renderMathIn(root);
    bindEvents(root);

    const inp = document.getElementById("trCaseInput");
    if (inp && !inp.disabled) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  }

  function syncCaseLiveCode(val) {
    const el = document.getElementById("trCaseCode");
    if (el) el.textContent = ((val || "").trim() || "----").slice(0, 8);
  }

  function bindEvents(root) {
    root.querySelectorAll("[data-act]").forEach((el) => {
      el.addEventListener("click", () => {
        const act = el.getAttribute("data-act");
        if (act === "start") startOrResume();
        else if (act === "enter-car") enterCarNow();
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
          const grade = document.getElementById("trMetaGrade")?.value ?? "";
          const chapter = document.getElementById("trMetaChapter")?.value ?? "";
          const subtitle = document.getElementById("trMetaSub")?.value ?? "";
          applyPackMetaOnly({ grade, chapter, subtitle });
        } else if (act === "apply-pack") {
          const area = document.getElementById("trPackJsonArea");
          const grade = document.getElementById("trMetaGrade")?.value;
          const chapter = document.getElementById("trMetaChapter")?.value;
          const subtitle = document.getElementById("trMetaSub")?.value;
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

    const fileInp = document.getElementById("trPackFileInp");
    if (fileInp) {
      fileInp.addEventListener("change", () => {
        const file = fileInp.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const area = document.getElementById("trPackJsonArea");
          if (area) area.value = String(reader.result || "");
        };
        reader.readAsText(file, "utf-8");
      });
    }

    root.querySelectorAll("[data-gv-step]").forEach((el) => {
      el.addEventListener("click", () => teacherStep(Number(el.getAttribute("data-gv-step"))));
    });
    root.querySelectorAll("[data-gv-car]").forEach((el) => {
      el.addEventListener("click", () => teacherJumpCar(el.getAttribute("data-gv-car")));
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
      el.addEventListener("click", () => pickEvidence(Number(el.getAttribute("data-mcq-pick"))));
    });
    root.querySelectorAll("[data-tf-qid]").forEach((el) => {
      el.addEventListener("click", () => {
        toggleWitness(
          el.getAttribute("data-tf-qid"),
          Number(el.getAttribute("data-tf-idx")),
          el.getAttribute("data-tf-val") === "true"
        );
      });
    });
    root.querySelectorAll("[data-verify-tf]").forEach((el) => {
      el.addEventListener("click", () => verifyWitnesses());
    });
    root.querySelectorAll("[data-unlock-sa]").forEach((el) => {
      el.addEventListener("click", () => unlockBriefcase());
    });

    const inp = document.getElementById("trCaseInput");
    if (inp) {
      const qId = inp.getAttribute("data-sa-qid");
      inp.addEventListener("input", () => {
        state.draftSa[qId] = inp.value;
        syncCaseLiveCode(inp.value);
        saveState(false);
        const btn = root.querySelector("[data-unlock-sa]");
        if (btn) btn.disabled = !inp.value.trim();
      });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && inp.value.trim()) {
          e.preventDefault();
          unlockBriefcase();
        }
      });
    }

    root.querySelectorAll("[data-pad-key]").forEach((el) => {
      el.addEventListener("click", () => {
        if (state.animState === "checking") return;
        SFX.typeClick();
        const key = el.getAttribute("data-pad-key");
        const qId = el.getAttribute("data-pad-qid");
        const cur = state.draftSa[qId] || "";
        if (key === "BACK") state.draftSa[qId] = cur.slice(0, -1);
        else if (key === "CLEAR") state.draftSa[qId] = "";
        else if (cur.length < 9) state.draftSa[qId] = cur + key;

        const field = document.getElementById("trCaseInput");
        if (field) {
          field.value = state.draftSa[qId];
          field.focus();
        }
        syncCaseLiveCode(state.draftSa[qId]);
        saveState(false);
        const btn = root.querySelector("[data-unlock-sa]");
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
      const root = document.getElementById("trainApp");
      if (root) MATH.renderMathIn(root);
    });
  }

  boot();
})();
