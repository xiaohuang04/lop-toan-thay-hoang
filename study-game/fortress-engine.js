/**
 * VỎ BỌC GAME 2 — PHÁO ĐÀI BĂNG GIÁ & RỒNG TUYẾT (MODULAR GAME SHELL)
 * - Dùng chung chuẩn bộ câu hỏi StudyGameCore: thêm/bớt câu tùy ý cho từng chặng
 * - Chặng 1 tự động dàn 1–10 tháp canh/đoạn tường (quá 10 tự chia đoạn); Chặng 3 tự chia đúng N lớp Giáp Băng
 * - Hỗ trợ hình TikZ (SVG + mã TikZ) và hình ảnh thường ở cả đề bài & lời giải
 * - HS trả lời sai tự sửa lại đến khi đúng; tự động lưu tiến độ từng câu + Chế độ Xem trước GV
 */
(function () {
  const CORE = window.StudyGameCore;
  const ART = window.FortressArt;
  const MATH = window.LiveMath;

  const CUSTOM_PACK_KEY = "edu_shell2_custom_pack_v1";
  const SAVE_PREFIX = "edu_shell2_progress_v1_";

  const SHELL_STAGE_META = {
    mcq: { id: "stage1", name: "Chặng 1: Trạm Tiền Đồn", partShort: "Phần I · Trắc nghiệm 4 phương án" },
    true_false: { id: "stage2", name: "Chặng 2: Tường Thành 4 Chốt", partShort: "Phần II · Đúng / Sai 4 ý" },
    short_answer: { id: "stage3", name: "Chặng 3: Hang Rồng Tuyết", partShort: "Phần III · Trả lời ngắn" },
  };

  const SHELL_DEFAULTS = {
    title: "PHÁO ĐÀI BĂNG GIÁ & RỒNG TUYẾT",
  };

  function resolveRawPack() {
    if (window.STUDY_GAME_PACK && Array.isArray(window.STUDY_GAME_PACK.questions)) {
      return window.STUDY_GAME_PACK;
    }
    return CORE.loadCustomPack(CUSTOM_PACK_KEY) || window.CHAPTER2_FORTRESS_DATA;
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
        tone(400, 0.045, "triangle", 0.04, 0);
        tone(600, 0.055, "sine", 0.04, 0.035);
      },
      chainPull: () => {
        for (let i = 0; i < 5; i++) tone(140 + i * 24, 0.075, "triangle", 0.045, i * 0.11);
      },
      gateJam: () => {
        tone(125, 0.14, "sawtooth", 0.055, 0);
        tone(88, 0.22, "sawtooth", 0.05, 0.09);
      },
      gateLift: () => {
        tone(196, 0.12, "triangle", 0.05, 0);
        tone(293.66, 0.14, "triangle", 0.055, 0.12);
        tone(440, 0.2, "sine", 0.06, 0.28);
        tone(587.33, 0.3, "sine", 0.065, 0.44);
      },
      iceCrack: () => {
        tone(160, 0.1, "sawtooth", 0.055, 0);
        tone(95, 0.2, "sawtooth", 0.055, 0.07);
      },
      beaconLit: () => {
        tone(523.25, 0.12, "sine", 0.055, 0);
        tone(659.25, 0.18, "sine", 0.06, 0.09);
      },
      bowFire: () => {
        tone(540, 0.08, "triangle", 0.045, 0);
        tone(310, 0.12, "sine", 0.04, 0.06);
      },
      ricochet: () => {
        tone(820, 0.07, "square", 0.03, 0);
        tone(220, 0.18, "sawtooth", 0.05, 0.07);
      },
      armorShatter: () => {
        tone(660, 0.08, "triangle", 0.055, 0);
        tone(523.25, 0.14, "sine", 0.06, 0.08);
        tone(783.99, 0.26, "sine", 0.065, 0.18);
      },
      stageOpen: () => {
        tone(261.63, 0.14, "triangle", 0.05, 0);
        tone(392.0, 0.18, "sine", 0.055, 0.11);
      },
    };
  })();

  const urlParams = new URLSearchParams(window.location.search);
  const isStudentLocked = urlParams.get("student") === "1";
  const initialTeacherMode = !isStudentLocked && (urlParams.get("gv") === "1" || urlParams.get("preview") === "1");

  function defaultState() {
    return {
      screen: "intro", // intro | stage_intro | play | victory
      currentIndex: 0,
      stageIntroId: PACK.stages[0]?.id || "stage1",
      progress: {},
      draftTf: {},
      draftSa: {},
      elapsedSec: 0,
      soundOn: true,
      lastSavedAt: null,
      teacherPreview: initialTeacherMode,
      animState: "idle",
      shakePane: false,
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
        shakePane: false,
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
        stageIntroId: state.stageIntroId,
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
      const el = document.getElementById("frSavedVal");
      if (el && state.lastSavedAt) el.textContent = formatClockHHMM(state.lastSavedAt);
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
        const el = document.getElementById("frClockVal");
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

  function triggerPaneShake() {
    state.shakePane = true;
    setTimeout(() => {
      state.shakePane = false;
      const el = document.querySelector(".fr-scene-pane");
      if (el) el.classList.remove("is-shaking");
    }, 450);
  }

  function restStateForQuestion(q) {
    const solved = Boolean(state.progress[q?.id]?.solved);
    if (!solved) return "idle";
    return q.type === "short_answer" ? "defeated" : "unlocked";
  }

  // =========================================================================
  // ACTIONS
  // =========================================================================
  function startOrResume() {
    clearAnimTimer();
    if (PACK.questions.length === 0) return;
    SFX.stageOpen();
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
    state.animState = restStateForQuestion(q);
    const hasStarted = Object.keys(state.progress).length > 0;
    if (targetIdx === 0 && !hasStarted) {
      state.stageIntroId = q.stageId;
      state.screen = "stage_intro";
    } else {
      state.screen = "play";
    }
    saveState();
    render();
  }

  function enterStageNow() {
    SFX.click();
    state.animState = restStateForQuestion(PACK.questions[state.currentIndex]);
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
      const el = document.getElementById("frSaveToast");
      if (el) el.remove();
    }, 2600);
  }

  function toggleTeacherPreview() {
    SFX.click();
    state.teacherPreview = !state.teacherPreview;
    if (state.teacherPreview && state.screen === "intro" && PACK.questions.length > 0) state.screen = "play";
    state.animState = restStateForQuestion(PACK.questions[state.currentIndex]);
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
    state.animState = restStateForQuestion(PACK.questions[nextIdx]);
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
    state.animState = restStateForQuestion(PACK.questions[idx]);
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
    PACK = CORE.buildPack(window.CHAPTER2_FORTRESS_DATA, SHELL_STAGE_META, SHELL_DEFAULTS);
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

  function pickMcqBanner(optionIdx) {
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
      SFX.beaconLit();
    } else {
      qp.wrongChoices.push(optionIdx);
      const letter = ["A", "B", "C", "D"][optionIdx] || String(optionIdx + 1);
      qp.lastFailMsg = `Phương án ${letter} chưa đúng. Hãy kiểm tra lại và chọn phương án khác.`;
      state.animState = "jammed";
      SFX.iceCrack();
      triggerPaneShake();
    }
    saveState();
    render();
  }

  function toggleTfDraft(qId, stmtIdx, val) {
    const qp = getQProgress(qId);
    if (qp.solved || state.animState === "pulling") return;
    SFX.snap();
    if (!state.draftTf[qId]) state.draftTf[qId] = [null, null, null, null];
    state.draftTf[qId][stmtIdx] = val;
    if (state.animState === "jammed") state.animState = "idle";
    saveState(false);
    render();
  }

  function liftPortcullisGate() {
    const q = PACK.questions[state.currentIndex];
    if (!q || state.animState === "pulling") return;
    const qp = getQProgress(q.id);
    if (qp.solved) return;

    const draft = state.draftTf[q.id] || [null, null, null, null];
    if (draft.slice(0, q.statements.length).some((v) => v === null)) return;

    clearAnimTimer();
    state.animState = "pulling";
    SFX.chainPull();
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
        SFX.gateLift();
      } else {
        qp.lastFailMsg = `Cổng thành kẹt chốt — mới khớp ${rightCount}/${q.statements.length} chốt. Hãy kiểm tra lại các ý rồi kéo cổng.`;
        state.animState = "jammed";
        SFX.gateJam();
        triggerPaneShake();
      }
      saveState();
      render();
    }, 640);
  }

  function fireDragonBallista() {
    const q = PACK.questions[state.currentIndex];
    if (!q || state.animState === "firing") return;
    const qp = getQProgress(q.id);
    if (qp.solved) return;

    const raw = (state.draftSa[q.id] || "").trim();
    if (!raw) return;

    clearAnimTimer();
    state.animState = "firing";
    SFX.bowFire();
    render();

    animTimer = setTimeout(() => {
      const ok = CORE.isShortAnswerMatch(raw, q.acceptedAnswers);
      qp.attempts += 1;
      if (qp.firstScore === null) qp.firstScore = ok ? q.points : 0;

      if (ok) {
        qp.solved = true;
        qp.lastFailMsg = "";
        state.animState = "shatter";
        SFX.armorShatter();
      } else {
        const pool = [0, 1, 2, 3].filter((v) => v !== (state.missVariant ?? -1));
        state.missVariant = pool[Math.floor(Math.random() * pool.length)];
        qp.lastFailMsg = `Mũi lao bật nảy — mã "${raw}" chưa chính xác. Tính lại và bắn tiếp.`;
        state.animState = "ricochet";
        SFX.ricochet();
        triggerPaneShake();
      }
      saveState();
      render();
    }, 460);
  }

  function goNextQuestion() {
    clearAnimTimer();
    SFX.click();
    const curQ = PACK.questions[state.currentIndex];
    if (!state.progress[curQ.id]?.solved && !state.teacherPreview) return;

    const nextIdx = state.currentIndex + 1;
    if (nextIdx >= PACK.questions.length) {
      SFX.gateLift();
      state.screen = "victory";
      saveState();
      render();
      return;
    }

    const nextQ = PACK.questions[nextIdx];
    state.currentIndex = nextIdx;
    state.animState = restStateForQuestion(nextQ);
    if (nextQ.stageId !== curQ.stageId) {
      SFX.stageOpen();
      state.stageIntroId = nextQ.stageId;
      state.screen = "stage_intro";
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
    SFX.stageOpen();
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
  function renderLeftRail(scores) {
    const curQ = PACK.questions[state.currentIndex];
    const activeStageId = state.screen === "play" && curQ ? curQ.stageId : null;

    const climbNodes = PACK.stages
      .map((s) => {
        const b = scores.byStage[s.id];
        const done = b.solved === b.total && b.total > 0;
        const cur = activeStageId === s.id;
        return `
          <div class="fr-rail-step ${done ? "is-done" : cur ? "is-cur" : ""}" title="${MATH.escapeHtml(s.name)} (${b.solved}/${b.total})">
            <span class="fr-rail-roman">${s.number === 1 ? "I" : s.number === 2 ? "II" : "III"}</span>
            <span class="fr-rail-frac">${b.solved}/${b.total}</span>
          </div>`;
      })
      .join("");

    return `
      <aside class="fr-rail">
        ${CORE.renderHubBackBtnHtml("dark")}
        <button class="fr-rail-home" data-act="go-intro" title="Trang đầu Pháo Đài">
          ${ART.icon("fortress", 20)}
          <span>G.2</span>
        </button>

        <div class="fr-rail-climb" aria-label="Tiến độ các chặng">
          ${climbNodes}
        </div>

        <div class="fr-rail-metrics">
          <div class="fr-rail-stat" title="Điểm lần thử đầu">
            <span class="fr-rs-k">ĐIỂM</span>
            <strong class="fr-rs-v is-jade">${scores.totalEarned.toFixed(1)}</strong>
          </div>
          <div class="fr-rail-stat" title="Số câu đã giải">
            <span class="fr-rs-k">XONG</span>
            <strong class="fr-rs-v">${scores.totalSolved}/${scores.totalQuestions}</strong>
          </div>
          <div class="fr-rail-stat" title="Thời gian ôn tập">
            <span class="fr-rs-k">GIỜ</span>
            <strong class="fr-rs-v fr-mono" id="frClockVal">${formatTime(state.elapsedSec)}</strong>
          </div>
          <div class="fr-rail-saved" title="Tự động lưu kết quả từng câu">
            <span>LƯU</span>
            <strong id="frSavedVal">${state.lastSavedAt ? formatClockHHMM(state.lastSavedAt) : "--:--"}</strong>
          </div>
        </div>

        <div class="fr-rail-tools">
          ${
            isStudentLocked
              ? ""
              : `<button class="fr-rail-btn ${state.teacherPreview ? "is-on" : ""}" data-act="toggle-preview" title="Chế độ Xem trước GV">
                  ${ART.icon("eye", 16)}
                  <span>GV</span>
                </button>`
          }
          ${
            state.screen === "play"
              ? `<button class="fr-rail-btn" data-act="save-pause" title="Lưu & Tạm nghỉ">
                  ${ART.icon("save", 16)}
                  <span>Lưu</span>
                </button>`
              : ""
          }
          <button class="fr-rail-btn" data-act="toggle-sound" title="${state.soundOn ? "Tắt âm" : "Bật âm"}">
            ${ART.icon(state.soundOn ? "soundOn" : "soundOff", 16)}
          </button>
          <button class="fr-rail-btn" data-act="reset" title="Làm lại từ đầu">
            ${ART.icon("refresh", 15)}
          </button>
        </div>
      </aside>
    `;
  }

  const STORY_INTRO_HTML =
    "Bạn vào vai <strong>Kỵ Sĩ Phá Băng</strong> dẫn đầu đoàn giải cứu tiến vào Pháo Đài Phương Bắc. Hãy thắp sáng đài lửa trên đại tường, phá cổng thành đóng băng và hạ gục <strong>Rồng Tuyết</strong> để đánh thức ngọn hải đăng sưởi ấm cả vùng đất.";

  function getStageBriefing(st) {
    if (st.type === "mcq") {
      return {
        text: "Bão tuyết đang che phủ toàn bộ Đại Tường Băng và các tháp canh đều đã tắt lửa. Hãy chọn đúng 1 trong 4 phương án để châm sáng lần lượt từng tháp canh, xua tan bão tuyết và mở đường tiến vào pháo đài.",
        cta: "Tiến lên Đại Tường Băng",
      };
    }
    if (st.type === "true_false") {
      return {
        text: "Cánh cổng sắt khổng lồ của pháo đài đang bị đóng băng chặt bởi 4 thanh chốt xích thép. Hãy chỉnh đúng trạng thái Đúng / Sai cho cả 4 chốt rồi quay tời kéo tung cánh cổng tiến vào hang sâu.",
        cta: "Tiến tới Cổng Thành",
      };
    }
    return {
      text: "<strong>Rồng Tuyết</strong> khổng lồ đang cuộn mình sau nhiều lớp Giáp Băng để phong ấn ngọn hải đăng. Hãy nạp chính xác mã tọa độ vào Nỏ Săn Rồng để phóng lao xuyên vỡ từng lớp giáp và giải cứu ngọn hải đăng!",
      cta: "Vào Hang Rồng Tuyết",
    };
  }

  function renderIntro(scores) {
    const hasProgress = scores.totalSolved > 0 || Object.keys(state.progress).length > 0;
    const firstUnsolvedIdx = PACK.questions.findIndex((q) => !state.progress[q.id]?.solved);
    const resumeQ = firstUnsolvedIdx >= 0 ? PACK.questions[firstUnsolvedIdx] : null;
    const resumeMeta =
      hasProgress && resumeQ
        ? `Tiếp tục từ ${getStageById(resumeQ.stageId).name} · Đã vượt qua ${scores.totalSolved}/${scores.totalQuestions} thử thách`
        : "";

    const routeCols = PACK.stages
      .map((s, idx) => {
        const b = scores.byStage[s.id];
        const prevDone =
          idx === 0 ||
          scores.byStage[PACK.stages[idx - 1].id].solved === scores.byStage[PACK.stages[idx - 1].id].total;
        const done = b.solved === b.total && b.total > 0;
        return `
          <div class="fr-route-col ${done ? "is-done" : prevDone ? "is-open" : "is-locked"}">
            <div class="fr-rc-top">
              <span class="fr-rc-num">CHẶNG 0${s.number}</span>
            </div>
            <h3 class="fr-rc-name">${MATH.escapeHtml(s.name)}</h3>
            <div class="fr-rc-foot">
              ${ART.icon(done ? "check" : prevDone ? "unlock" : "lock", 14)}
              <span>${done ? "Hoàn thành" : prevDone ? `${b.solved}/${b.total}` : "Đang khóa"}</span>
            </div>
          </div>
        `;
      })
      .join("");

    const subLine = [PACK.subtitle, resumeMeta].filter(Boolean).join(" — ");

    return `
      <div class="fr-poster-page">
        ${state.saveToast ? `<div class="fr-save-toast" id="frSaveToast">${ART.icon("check", 15)} Đã lưu kết quả. Lần sau mở lại em sẽ làm tiếp ngay vị trí này.</div>` : ""}
        <div class="fr-poster-banner">
          ${ART.expeditionPanoramaSvg(scores.totalSolved, scores.totalQuestions)}
          <div class="fr-poster-titlebar">
            <div>
              ${PACK.label ? `<div class="fr-kicker">${MATH.escapeHtml(PACK.label)}</div>` : ""}
              <h1 class="fr-poster-h1">${MATH.escapeHtml(PACK.title)}</h1>
              ${subLine ? `<p class="fr-poster-sub">${MATH.escapeHtml(subLine)}</p>` : ""}
            </div>
            <div class="fr-poster-actions">
              <button class="fr-btn fr-btn-navy fr-btn-lg" data-act="start">
                <span>${hasProgress ? "Tiếp tục leo Pháo Đài" : "Bắt đầu chinh phục"}</span>
                ${ART.icon("arrowRight", 16)}
              </button>
            </div>
          </div>
          <div class="fr-story-box">
            <div class="fr-story-row">${STORY_INTRO_HTML}</div>
          </div>
        </div>

        <div class="fr-route-grid" style="grid-template-columns: repeat(${Math.max(1, PACK.stages.length)}, minmax(0, 1fr))">
          ${routeCols}
        </div>
      </div>
    `;
  }

  function renderStageIntro() {
    const st = getStageById(state.stageIntroId);
    const ico = st.type === "mcq" ? "beacon" : st.type === "true_false" ? "gate" : "dragon";
    const br = getStageBriefing(st);
    return `
      <div class="fr-center-screen">
        <div class="fr-chapter-card">
          <div class="fr-cc-ico">${ART.icon(ico, 28)}</div>
          <div class="fr-kicker">CHẶNG 0${st.number} / 0${PACK.stages.length}</div>
          <h2 class="fr-cc-title">${MATH.escapeHtml(st.name)}</h2>
          <div class="fr-brief-box">
            <p class="fr-brief-line">${br.text}</p>
          </div>
          <button class="fr-btn fr-btn-navy" data-act="enter-stage">
            <span>${br.cta}</span>
            ${ART.icon("arrowRight", 16)}
          </button>
        </div>
      </div>
    `;
  }

  function renderTeacherStrip(q) {
    if (!state.teacherPreview || state.screen !== "play") return "";
    return `
      <div class="fr-gv-strip">
        <span class="fr-gv-badge">GV</span>
        <span class="fr-gv-idx">Câu <strong>${state.currentIndex + 1}</strong>/${PACK.questions.length}</span>
        <div class="fr-gv-tabs">
          ${PACK.stages
            .map((s) => `<button class="fr-gv-tab ${q.stageId === s.id ? "is-cur" : ""}" data-gv-stage="${s.id}">C.${s.number}</button>`)
            .join("")}
        </div>
        <div class="fr-gv-nav">
          ${q.figure?.tikz ? `<button class="fr-btn fr-btn-outline fr-btn-xs" data-open-tikz="${q.id}">${ART.icon("code", 13)} TikZ</button>` : ""}
          <button class="fr-btn fr-btn-outline fr-btn-xs" data-gv-step="-1" ${state.currentIndex <= 0 ? "disabled" : ""}>${ART.icon("arrowLeft", 13)} Trước</button>
          <button class="fr-btn fr-btn-outline fr-btn-xs" data-gv-step="1" ${state.currentIndex >= PACK.questions.length - 1 ? "disabled" : ""}>Sau ${ART.icon("arrowRight", 13)}</button>
        </div>
      </div>
    `;
  }

  function renderSplitChamber() {
    const q = PACK.questions[state.currentIndex];
    if (!q) return "";
    const qp = getQProgress(q.id);
    const st = getStageById(q.stageId);
    const qs = getStageQuestions(q.stageId);
    const qInStage = qs.findIndex((x) => x.id === q.id) + 1;

    let leftSceneHtml = "";
    let rightAnswerHtml = "";

    if (q.type === "mcq") {
      const solvedFlags = qs.map((x) => Boolean(state.progress[x.id]?.solved));
      const towerIdx = Math.max(0, qInStage - 1);
      leftSceneHtml = `
        ${ART.watchtowerPanoramaSvg(solvedFlags, towerIdx, qp.solved ? "unlocked" : state.animState)}
        <div class="fr-scene-footer-bar">
          <span>Phong hỏa đài đã thắp: <strong>${solvedFlags.filter(Boolean).length} / ${qs.length}</strong></span>
          <span>Tháp canh #${qInStage}</span>
        </div>
      `;
      rightAnswerHtml = renderMcqBannerStack(q, qp);
    } else if (q.type === "true_false") {
      const draft = state.draftTf[q.id] || [null, null, null, null];
      const allPicked = draft.slice(0, q.statements.length).every((v) => v !== null);
      const isBusy = state.animState === "pulling";
      const gateState = qp.solved ? (state.animState === "opening" ? "opening" : "unlocked") : state.animState;
      leftSceneHtml = `
        ${ART.fortressGatehouseSvg(draft, gateState, qp.lastMatchCount, qInStage, qs.length)}
        <div class="fr-scene-action-bar">
          ${
            !qp.solved
              ? `<button class="fr-btn fr-btn-vermilion fr-full" data-lift-gate="1" ${allPicked && !isBusy ? "" : "disabled"}>
                  ${ART.icon("chain", 16)}
                  <span>${isBusy ? "Đang quay tời kéo xích..." : "Quay tời nâng cổng thành"}</span>
                </button>`
              : `<div class="fr-unlocked-tag">${ART.icon("check", 15)} Cổng thành #${qInStage} đã kéo mở hoàn toàn</div>`
          }
        </div>
      `;
      rightAnswerHtml = renderTfLedger(q, qp);
    } else {
      const val = state.draftSa[q.id] || "";
      const isBusy = state.animState === "firing";
      const brokenCount = qs.filter((x) => state.progress[x.id]?.solved).length;
      const armorLeft = Math.max(0, qs.length - brokenCount);
      const bossState = qp.solved ? (state.animState === "shatter" ? "shatter" : "defeated") : state.animState;
      const keys = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "-", "0", "."];

      leftSceneHtml = `
        ${ART.dragonArenaSvg(armorLeft, qs.length, val, bossState, state.missVariant || 0)}
      `;
      rightAnswerHtml = `
        <div class="fr-ballista-console">
          <div class="fr-bal-row">
            <input
              id="frBossInput"
              class="fr-bal-input ${qp.solved ? "is-ok" : bossState === "ricochet" ? "is-fail" : ""}"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              placeholder="Nhập đáp số"
              value="${MATH.escapeHtml(val)}"
              data-sa-qid="${q.id}"
              ${qp.solved || isBusy ? "disabled" : ""}
            />
            ${
              !qp.solved
                ? `<button class="fr-btn fr-btn-vermilion" data-fire-sa="1" ${val.trim() && !isBusy ? "" : "disabled"}>
                    ${ART.icon("crosshair", 15)}
                    <span>${isBusy ? "Đang phóng..." : "Phóng lao"}</span>
                  </button>`
                : `<div class="fr-ans-pill">Đáp số: <strong>${MATH.escapeHtml(q.displayAnswer)}</strong></div>`
            }
          </div>
          ${
            !qp.solved
              ? `<div class="fr-keypad">
                  ${keys.map((k) => `<button type="button" class="fr-kp" data-pad-key="${k}" data-pad-qid="${q.id}" ${isBusy ? "disabled" : ""}>${k}</button>`).join("")}
                  <button type="button" class="fr-kp fr-kp-fn" data-pad-key="BACK" data-pad-qid="${q.id}" ${isBusy ? "disabled" : ""}>Xóa</button>
                  <button type="button" class="fr-kp fr-kp-fn" data-pad-key="CLEAR" data-pad-qid="${q.id}" ${isBusy ? "disabled" : ""}>Xóa hết</button>
                </div>`
              : ""
          }
        </div>
      `;
    }

    const figureHtml = CORE.renderFigureHtml(q, {
      plateClass: "fr-drafting-plate",
      tikzBtnClass: "fr-tikz-tag",
      teacherPreview: state.teacherPreview,
    });

    const failStrip =
      !qp.solved && qp.lastFailMsg
        ? `<div class="fr-fail-strip">${ART.icon("trap", 15)}<span>${MATH.escapeHtml(qp.lastFailMsg)}</span></div>`
        : "";

    const solvedStrip = qp.solved ? renderSolvedDossier(q, qp) : "";

    return `
      <div class="fr-split-workspace">
        <section class="fr-scene-pane ${state.shakePane ? "is-shaking" : ""}">
          ${leftSceneHtml}
        </section>

        <section class="fr-dossier-pane">
          ${renderTeacherStrip(q)}
          <div class="fr-dossier-head">
            <span class="fr-dh-stage">${MATH.escapeHtml(st.name)}</span>
            <span class="fr-dh-num">${qInStage} / ${qs.length}</span>
          </div>

          <div class="fr-q-body">${MATH.formatRichText(q.prompt)}</div>
          ${figureHtml}
          ${rightAnswerHtml}
          ${failStrip}
          ${solvedStrip}
        </section>
      </div>
    `;
  }

  function renderMcqBannerStack(q, qp) {
    const letters = ["A", "B", "C", "D", "E", "F"];
    return `
      <div class="fr-banner-stack">
        ${q.options
          .map((opt, idx) => {
            const cracked = qp.wrongChoices.includes(idx);
            const safe = qp.solved && idx === q.correctIndex;
            let cls = "fr-banner-opt";
            if (safe) cls += " is-safe";
            else if (cracked) cls += " is-cracked";
            else if (qp.solved) cls += " is-dim";
            return `
              <button class="${cls}" data-mcq-pick="${idx}" ${qp.solved || cracked ? "disabled" : ""}>
                <span class="fr-bo-key">${letters[idx] || idx + 1}</span>
                <span class="fr-bo-txt">${MATH.formatRichText(opt)}</span>
                ${safe ? `<span class="fr-bo-mark is-safe">${ART.icon("check", 14)}</span>` : ""}
                ${cracked ? `<span class="fr-bo-mark is-trap">Chưa đúng</span>` : ""}
              </button>`;
          })
          .join("")}
      </div>
    `;
  }

  function renderTfLedger(q, qp) {
    const draft = state.draftTf[q.id] || [null, null, null, null];
    const isBusy = state.animState === "pulling";
    return `
      <div class="fr-tf-ledger">
        ${q.statements
          .map((st, idx) => {
            const picked = draft[idx];
            return `
              <div class="fr-tfl-row ${qp.solved ? "is-done" : ""}">
                <div class="fr-tfl-main">
                  <span class="fr-tfl-k">${st.label})</span>
                  <div class="fr-tfl-v">${MATH.formatRichText(st.text)}</div>
                  <div class="fr-tfl-sw">
                    <button class="fr-sw ${picked === true ? "is-true" : ""}" data-tf-qid="${q.id}" data-tf-idx="${idx}" data-tf-val="true" ${qp.solved || isBusy ? "disabled" : ""}>Đ</button>
                    <button class="fr-sw ${picked === false ? "is-false" : ""}" data-tf-qid="${q.id}" data-tf-idx="${idx}" data-tf-val="false" ${qp.solved || isBusy ? "disabled" : ""}>S</button>
                  </div>
                </div>
                ${qp.solved && st.note ? `<div class="fr-tfl-note">${MATH.formatRichText(st.note)}</div>` : ""}
              </div>`;
          })
          .join("")}
      </div>
    `;
  }

  function renderSolvedDossier(q, qp) {
    const firstTryRight = Math.abs((qp.firstScore || 0) - q.points) < 1e-6;
    const headTxt = firstTryRight
      ? `Chính xác · +${q.points.toFixed(2)}đ`
      : `Đã vượt qua · Điểm lần đầu ${(qp.firstScore || 0).toFixed(2)}/${q.points.toFixed(2)}đ`;

    const nextLabel =
      state.currentIndex + 1 < PACK.questions.length
        ? PACK.questions[state.currentIndex + 1].stageId !== q.stageId
          ? "Sang Chặng tiếp theo"
          : "Câu tiếp theo"
        : "Xem tổng kết";

    const solBodyHtml = CORE.renderSolutionBodyHtml(q);

    return `
      <div class="fr-solved-box ${firstTryRight ? "is-clean" : ""}">
        <div class="fr-sb-head">
          <span class="fr-sb-title">${ART.icon("check", 15)} ${headTxt}</span>
        </div>

        ${
          solBodyHtml
            ? `<details class="fr-sol-acc" ${!firstTryRight ? "open" : ""}>
          <summary>Lời giải chi tiết</summary>
          <div class="fr-sol-body">${solBodyHtml}</div>
        </details>`
            : ""
        }

        <div class="fr-sb-foot">
          <button class="fr-btn fr-btn-navy" data-act="next-q">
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
      ? "Chúc mừng! Bạn đã hạ Rồng Tuyết & giải cứu ngọn hải đăng!"
      : "Xin chia buồn! Rồng Tuyết đã kịp hồi phục Giáp Băng...";
    const outcomeDesc = end.passed
      ? `Tỉ lệ chính xác ${end.pct}% (đạt mốc yêu cầu ${end.passRate}%) — toàn bộ Giáp Băng vỡ tan, ngọn hải đăng phương Bắc bừng sáng rực rỡ sưởi ấm cả vùng đất!`
      : `Tỉ lệ chính xác mới đạt ${end.pct}% (cần tối thiểu ${end.passRate}%) nên bão tuyết đã phủ kín trở lại ngọn hải đăng. Hãy ôn luyện kỹ hơn và quay lại chinh phục Pháo Đài nhé!`;
    return `
      <div class="fr-poster-page">
        <div class="fr-victory-sheet">
          <div class="fr-v-banner">
            <div>
              <div class="fr-kicker">${end.passed ? "CHIẾN THẮNG PHÁO ĐÀI" : "NHIỆM VỤ CHƯA ĐẠT"} · ĐẠT ${end.pct}% (YÊU CẦU ${end.passRate}%)</div>
              <h2 class="fr-poster-h1">${MATH.escapeHtml(PACK.title)}</h2>
              <p class="fr-poster-sub">Thời gian ${formatTime(state.elapsedSec)} · Hoàn thành ${scores.totalSolved}/${scores.totalQuestions} câu</p>
            </div>
            <div class="fr-v-score">${scores.totalEarned.toFixed(2)}<span>/${scores.totalMax.toFixed(2)}đ</span></div>
          </div>

          <div class="fr-outcome-box ${end.passed ? "is-win" : "is-fail"}">
            <h3 class="fr-outcome-h">${outcomeTitle}</h3>
            <p class="fr-outcome-p">${outcomeDesc}</p>
          </div>

          <div class="fr-route-grid" style="grid-template-columns: repeat(${Math.max(1, PACK.stages.length)}, minmax(0, 1fr))">
            ${PACK.stages
              .map((s) => {
                const b = scores.byStage[s.id];
                return `
                  <div class="fr-route-col is-done">
                    <div class="fr-rc-top"><span class="fr-rc-num">CHẶNG 0${s.number}</span><span class="fr-rc-pts">${b.earned.toFixed(2)}/${b.max.toFixed(2)}đ</span></div>
                    <h3 class="fr-rc-name">${MATH.escapeHtml(s.name)}</h3>
                    <p class="fr-rc-sub">Đúng ngay lần đầu: ${b.firstPerfect}/${b.total} câu</p>
                  </div>`;
              })
              .join("")}
          </div>

          <div class="fr-poster-actions">
            <button class="fr-btn fr-btn-navy" data-act="reset">${end.passed ? "Chơi lại từ đầu" : "Thử thách lại ngay"}</button>
            <button class="fr-btn fr-btn-outline" data-act="go-intro">Về trang đầu</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderPackModal() {
    const isCustom = Boolean(CORE.loadCustomPack(CUSTOM_PACK_KEY));
    return `
      <div class="fr-modal-bg" data-act="close-modals">
        <div class="fr-modal fr-modal-lg" onclick="event.stopPropagation()">
          <div class="fr-modal-top">
            <h3>Thiết lập tiêu đề & Nạp bộ câu hỏi (Vỏ Game 2)</h3>
            <button class="fr-btn fr-btn-outline fr-btn-xs" data-act="close-modals">Đóng</button>
          </div>
          <p class="fr-modal-sub">Tối đa đẹp nhất: 10–12 câu ABCD (quá 10 tự chia đoạn tường) · 8 câu Đúng/Sai · 12 câu TLN (giáp Rồng Tuyết tự chia theo số câu).</p>
          <div class="fr-meta-grid">
            <label class="fr-meta-field">
              <span>Môn / Khối lớp</span>
              <input id="frMetaGrade" type="text" value="${MATH.escapeHtml(PACK.grade)}" placeholder="VD: Toán 12, Toán 10..." />
            </label>
            <label class="fr-meta-field">
              <span>Tiêu đề Chương / Chủ đề</span>
              <input id="frMetaChapter" type="text" value="${MATH.escapeHtml(PACK.chapter)}" placeholder="VD: Chương II · Vectơ & Oxyz..." />
            </label>
            <label class="fr-meta-field fr-meta-full">
              <span>Mô tả ngắn (tùy chọn — bỏ trống sẽ tự ẩn)</span>
              <input id="frMetaSub" type="text" value="${MATH.escapeHtml(PACK.subtitle)}" placeholder="VD: Đề ôn tập cuối học kì I" />
            </label>
          </div>
          ${state.packError ? `<div class="fr-fail-strip" style="margin-bottom:10px">${MATH.escapeHtml(state.packError)}</div>` : ""}
          <textarea id="frPackJsonArea" class="fr-json-area" spellcheck="false">${MATH.escapeHtml(CORE.sampleTemplateJson())}</textarea>
          <div class="fr-modal-foot">
            <label class="fr-btn fr-btn-outline fr-btn-xs" style="cursor:pointer">
              Chọn file .json
              <input id="frPackFileInp" type="file" accept=".json,application/json" style="display:none" />
            </label>
            <button class="fr-btn fr-btn-outline fr-btn-xs" data-act="apply-meta-only">Chỉ lưu tiêu đề</button>
            ${isCustom ? `<button class="fr-btn fr-btn-outline fr-btn-xs" data-act="restore-pack">Khôi phục mẫu</button>` : ""}
            <button class="fr-btn fr-btn-navy fr-btn-xs" data-act="apply-pack">Áp dụng bộ JSON mới</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderTikzModal() {
    const q = PACK.questions.find((x) => x.id === state.showTikzModalFor);
    if (!q || !q.figure?.tikz) return "";
    return `
      <div class="fr-modal-bg" data-act="close-modals">
        <div class="fr-modal fr-modal-lg" onclick="event.stopPropagation()">
          <div class="fr-modal-top">
            <h3>Mã LaTeX TikZ — Câu ${PACK.questions.indexOf(q) + 1}</h3>
            <div class="fr-modal-btns">
              <button class="fr-btn fr-btn-navy fr-btn-xs" data-copy-tikz="${q.id}">${state.copiedTikz ? "Đã sao chép" : "Sao chép TikZ"}</button>
              <button class="fr-btn fr-btn-outline fr-btn-xs" data-act="close-modals">Đóng</button>
            </div>
          </div>
          <pre class="fr-code">${MATH.escapeHtml(q.figure.tikz)}</pre>
        </div>
      </div>
    `;
  }

  function renderResetConfirmModal() {
    return `
      <div class="fr-modal-bg" data-act="close-modals">
        <div class="fr-modal fr-confirm-modal" onclick="event.stopPropagation()">
          <div class="fr-confirm-bar"></div>
          <div class="fr-confirm-body">
            <div class="fr-confirm-ico">${ART.icon("refresh", 22)}</div>
            <h3 class="fr-confirm-title">Đặt lại hành trình leo Pháo Đài?</h3>
            <p class="fr-confirm-desc">Toàn bộ tiến độ tháp canh, cổng thành và giáp băng đã lưu sẽ được xóa để bắt đầu lại từ đầu.</p>
            <div class="fr-confirm-acts">
              <button class="fr-btn fr-btn-outline" data-act="close-modals">Giữ lại</button>
              <button class="fr-btn fr-btn-crimson" data-act="confirm-reset">Làm lại từ đầu</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    ensureTimer();
    const root = document.getElementById("fortressApp");
    if (!root) return;
    const scores = computeScores();

    let mainHtml = "";
    if (state.screen === "intro") mainHtml = renderIntro(scores);
    else if (state.screen === "stage_intro") mainHtml = renderStageIntro();
    else if (state.screen === "play") mainHtml = renderSplitChamber();
    else if (state.screen === "victory") mainHtml = renderVictory(scores);

    const modalHtml = state.showResetConfirm
      ? renderResetConfirmModal()
      : state.showPackModal
      ? renderPackModal()
      : state.showTikzModalFor
      ? renderTikzModal()
      : "";

    root.innerHTML = `
      <div class="fr-app-frame">
        ${renderLeftRail(scores)}
        <main class="fr-viewport">${mainHtml}</main>
      </div>
      ${modalHtml}
    `;

    MATH.renderMathIn(root);
    bindEvents(root);

    const bossInput = document.getElementById("frBossInput");
    if (bossInput && !bossInput.disabled) {
      bossInput.focus();
      bossInput.setSelectionRange(bossInput.value.length, bossInput.value.length);
    }
  }

  function syncBossLiveCode(val) {
    const el = document.getElementById("frBossCode");
    if (el) el.textContent = ((val || "").trim() || "----").slice(0, 8);
  }

  function bindEvents(root) {
    root.querySelectorAll("[data-act]").forEach((el) => {
      el.addEventListener("click", () => {
        const act = el.getAttribute("data-act");
        if (act === "start") startOrResume();
        else if (act === "enter-stage") enterStageNow();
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
          const grade = document.getElementById("frMetaGrade")?.value ?? "";
          const chapter = document.getElementById("frMetaChapter")?.value ?? "";
          const subtitle = document.getElementById("frMetaSub")?.value ?? "";
          applyPackMetaOnly({ grade, chapter, subtitle });
        } else if (act === "apply-pack") {
          const area = document.getElementById("frPackJsonArea");
          const grade = document.getElementById("frMetaGrade")?.value;
          const chapter = document.getElementById("frMetaChapter")?.value;
          const subtitle = document.getElementById("frMetaSub")?.value;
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

    const fileInp = document.getElementById("frPackFileInp");
    if (fileInp) {
      fileInp.addEventListener("change", () => {
        const file = fileInp.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const area = document.getElementById("frPackJsonArea");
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
      el.addEventListener("click", () => pickMcqBanner(Number(el.getAttribute("data-mcq-pick"))));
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
    root.querySelectorAll("[data-lift-gate]").forEach((el) => {
      el.addEventListener("click", () => liftPortcullisGate());
    });
    root.querySelectorAll("[data-fire-sa]").forEach((el) => {
      el.addEventListener("click", () => fireDragonBallista());
    });

    const bossInput = document.getElementById("frBossInput");
    if (bossInput) {
      const qId = bossInput.getAttribute("data-sa-qid");
      bossInput.addEventListener("input", () => {
        state.draftSa[qId] = bossInput.value;
        syncBossLiveCode(bossInput.value);
        saveState(false);
        const btn = root.querySelector("[data-fire-sa]");
        if (btn) btn.disabled = !bossInput.value.trim();
      });
      bossInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && bossInput.value.trim()) {
          e.preventDefault();
          fireDragonBallista();
        }
      });
    }

    root.querySelectorAll("[data-pad-key]").forEach((el) => {
      el.addEventListener("click", () => {
        if (state.animState === "firing") return;
        SFX.click();
        const key = el.getAttribute("data-pad-key");
        const qId = el.getAttribute("data-pad-qid");
        const cur = state.draftSa[qId] || "";
        if (key === "BACK") state.draftSa[qId] = cur.slice(0, -1);
        else if (key === "CLEAR") state.draftSa[qId] = "";
        else if (cur.length < 9) state.draftSa[qId] = cur + key;

        const inp = document.getElementById("frBossInput");
        if (inp) {
          inp.value = state.draftSa[qId];
          inp.focus();
        }
        syncBossLiveCode(state.draftSa[qId]);
        saveState(false);
        const btn = root.querySelector("[data-fire-sa]");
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
      const root = document.getElementById("fortressApp");
      if (root) MATH.renderMathIn(root);
    });
  }

  boot();
})();
