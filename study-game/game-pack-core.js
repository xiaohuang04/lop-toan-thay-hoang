/**
 * SHARED STUDY GAME PACK CORE — KHO VỎ BỌC GAME TỰ ÔN TẬP
 * Cho phép dùng chung 1 định dạng bộ câu hỏi JSON cho cả 3 vỏ bọc game:
 *  - Thêm/bớt câu hỏi tùy ý cho từng phần (trắc nghiệm ABCD, Đúng/Sai, Trả lời ngắn)
 *  - Tự động bỏ qua chặng/cửa nếu phần đó có 0 câu hỏi
 *  - Hỗ trợ hình vẽ TikZ (svg + mã tikz gốc) hoặc hình ảnh thường (imageUrl) ở cả đề bài & lời giải
 *  - Hỗ trợ nạp trực tiếp bộ câu hỏi JSON mới (file .json hoặc dán JSON) cho từng game
 */
window.StudyGameCore = (function () {
  const DEFAULT_POINTS = {
    mcq: 0.25,
    true_false: 1.0,
    short_answer: 0.5,
  };

  const TF_SCORE_TABLE = [0, 0.1, 0.25, 0.5, 1.0];

  function normalizeFigure(rawQ) {
    const f = rawQ.figure && typeof rawQ.figure === "object" ? rawQ.figure : {};
    const svg = f.svg || rawQ.svg || "";
    const imageUrl = f.imageUrl || rawQ.imageUrl || rawQ.image || "";
    const imageAlt = f.imageAlt || rawQ.imageAlt || "Hình minh họa câu hỏi";
    const tikz = f.tikz || rawQ.tikz || "";
    if (!svg && !imageUrl && !tikz) return null;
    return { svg, imageUrl, imageAlt, tikz };
  }

  function normalizeQuestion(rawQ, idx) {
    const type = ["mcq", "true_false", "short_answer"].includes(rawQ.type) ? rawQ.type : "mcq";
    const id = String(rawQ.id || `q-${idx + 1}`);
    const points =
      typeof rawQ.points === "number" && rawQ.points > 0
        ? rawQ.points
        : DEFAULT_POINTS[type];

    const base = {
      id,
      type,
      points,
      prompt: String(rawQ.prompt || ""),
      figure: normalizeFigure(rawQ),
      solution: String(rawQ.solution || ""),
      solutionImageUrl: String(rawQ.solutionImageUrl || ""),
      solutionSvg: String(rawQ.solutionSvg || ""),
    };

    if (type === "mcq") {
      base.options = Array.isArray(rawQ.options) ? rawQ.options.map(String) : ["", "", "", ""];
      base.correctIndex = Number.isInteger(rawQ.correctIndex) ? rawQ.correctIndex : 0;
    } else if (type === "true_false") {
      const labels = ["a", "b", "c", "d"];
      base.statements = (Array.isArray(rawQ.statements) ? rawQ.statements : []).slice(0, 4).map((st, i) => ({
        label: String(st.label || labels[i] || String.fromCharCode(97 + i)),
        text: String(st.text || ""),
        answer: Boolean(st.answer),
        note: String(st.note || ""),
      }));
    } else {
      const accepted = Array.isArray(rawQ.acceptedAnswers)
        ? rawQ.acceptedAnswers.map(String)
        : rawQ.answer !== undefined
        ? [String(rawQ.answer)]
        : [];
      base.acceptedAnswers = accepted;
      base.displayAnswer = String(rawQ.displayAnswer ?? accepted[0] ?? "");
    }
    return base;
  }

  /**
   * Build ordered stage list dynamically from any question pack!
   * Empty stages (0 questions of that type) are omitted cleanly.
   * Supports independent grade (Toán lớp mấy) & chapter (Tiêu đề chương) metadata,
   * plus URL query overrides (?grade=...&chapter=...&title=...&subtitle=...) for future Game Tab embedding.
   */
  function readUrlMetaOverrides() {
    try {
      const p = new URLSearchParams(window.location.search);
      return {
        grade: p.get("grade"),
        chapter: p.get("chapter"),
        title: p.get("title"),
        subtitle: p.get("subtitle"),
        pass: p.get("pass"),
      };
    } catch (_) {
      return { grade: null, chapter: null, title: null, subtitle: null, pass: null };
    }
  }

  function composePackLabel(grade, chapter, fallbackLabel) {
    const parts = [grade, chapter].map((s) => String(s || "").trim()).filter(Boolean);
    if (parts.length > 0) return parts.join(" · ");
    return String(fallbackLabel || "").trim();
  }

  function buildPack(rawPack, shellStageMeta, shellDefaults = {}) {
    const rawQuestions = Array.isArray(rawPack?.questions) ? rawPack.questions : [];
    const normalized = rawQuestions.map((q, i) => normalizeQuestion(q, i));
    const urlMeta = readUrlMetaOverrides();

    const typeOrder = ["mcq", "true_false", "short_answer"];
    const orderedQuestions = [];
    const activeStages = [];

    typeOrder.forEach((t) => {
      const qsOfType = normalized.filter((q) => q.type === t);
      if (qsOfType.length === 0) return;
      const meta = shellStageMeta[t];
      const stageId = meta.id;
      const maxPoints = qsOfType.reduce((acc, q) => acc + q.points, 0);
      activeStages.push({
        id: stageId,
        number: activeStages.length + 1,
        type: t,
        name: meta.name,
        partLabel: `${meta.partShort} (${qsOfType.length} câu)`,
        count: qsOfType.length,
        maxPoints: Math.round(maxPoints * 100) / 100,
      });
      qsOfType.forEach((q) => {
        orderedQuestions.push({ ...q, stageId });
      });
    });

    const grade = String(urlMeta.grade !== null ? urlMeta.grade : rawPack?.grade ?? "").trim();
    const chapter = String(urlMeta.chapter !== null ? urlMeta.chapter : rawPack?.chapter ?? "").trim();
    const label = composePackLabel(grade, chapter, rawPack?.label || rawPack?.chapterLabel || "");
    const title = String(
      urlMeta.title !== null && urlMeta.title.trim()
        ? urlMeta.title
        : rawPack?.title && String(rawPack.title).trim()
        ? rawPack.title
        : shellDefaults.title || "BÀI TẬP ÔN TẬP"
    ).trim();
    const subtitle = String(urlMeta.subtitle !== null ? urlMeta.subtitle : rawPack?.subtitle ?? "").trim();

    const rawPass = urlMeta.pass !== null ? Number(urlMeta.pass) : Number(rawPack?.passRate ?? 70);
    const passRate = Number.isFinite(rawPass) ? Math.max(0, Math.min(100, Math.round(rawPass))) : 70;

    return {
      packId: String(rawPack?.packId || rawPack?.chapterId || "custom-pack"),
      grade,
      chapter,
      label,
      title,
      subtitle,
      passRate,
      stages: activeStages,
      questions: orderedQuestions,
    };
  }

  function syncDocumentTitle(pack) {
    if (!pack) return;
    const parts = [pack.title, pack.label].filter(Boolean);
    if (parts.length > 0) document.title = parts.join(" — ");
  }

  function loadCustomPack(storageKey) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        return parsed;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  function saveCustomPack(storageKey, packObj) {
    localStorage.setItem(storageKey, JSON.stringify(packObj));
  }

  function clearCustomPack(storageKey) {
    localStorage.removeItem(storageKey);
  }

  /**
   * Render question figure (supports inline TikZ SVG, normal imageUrl, or TikZ code tag)
   */
  function renderFigureHtml(q, opts = {}) {
    if (!q || !q.figure) return "";
    const { svg, imageUrl, imageAlt, tikz } = q.figure;
    const cls = opts.plateClass || "sg-figure-plate";
    const tikzBtnCls = opts.tikzBtnClass || "sg-tikz-btn";
    const showTikzBtn = false;

    let mediaHtml = "";
    if (svg) {
      mediaHtml = svg;
    } else if (imageUrl) {
      mediaHtml = `<img class="sg-fig-img" src="${window.LiveMath.escapeHtml(imageUrl)}" alt="${window.LiveMath.escapeHtml(imageAlt)}" loading="lazy" />`;
    } else if (tikz) {
      mediaHtml = `<div class="sg-tikz-placeholder">Đã đính kèm mã TikZ (${showTikzBtn ? "bấm nút TikZ để xem" : "chưa có ảnh/SVG hiển thị"})</div>`;
    }
    if (!mediaHtml) return "";

    return `
      <div class="${cls}">
        ${mediaHtml}
        ${showTikzBtn ? `<button class="${tikzBtnCls}" data-open-tikz="${q.id}" title="Xem / sao chép mã TikZ">TikZ</button>` : ""}
      </div>
    `;
  }

  /**
   * Check whether a question has any authored solution content (text, SVG, or image).
   */
  function hasSolution(q) {
    if (!q) return false;
    return !!(
      String(q.solution || "").trim() ||
      String(q.solutionSvg || "").trim() ||
      String(q.solutionImageUrl || "").trim()
    );
  }

  /**
   * Render solution block (supports LaTeX text + optional solutionImageUrl / solutionSvg).
   * Returns "" when the question has no solution so callers can omit the solution box cleanly.
   */
  function renderSolutionBodyHtml(q) {
    if (!q) return "";
    const parts = [];
    const solText = String(q.solution || "").trim();
    const solSvg = String(q.solutionSvg || "").trim();
    const solImg = String(q.solutionImageUrl || "").trim();
    if (solText) {
      parts.push(`<div>${window.LiveMath.formatRichText(solText)}</div>`);
    }
    if (solSvg) {
      parts.push(`<div class="sg-sol-media">${solSvg}</div>`);
    }
    if (solImg) {
      parts.push(`<div class="sg-sol-media"><img class="sg-fig-img" src="${window.LiveMath.escapeHtml(solImg)}" alt="Hình lời giải" loading="lazy" /></div>`);
    }
    return parts.join("");
  }

  /**
   * Clean template JSON teachers can copy/edit and import directly into ANY of the 3 shells!
   */
  function sampleTemplateJson() {
    return JSON.stringify(
      {
        packId: "bai-tap-moi-01",
        grade: "Toán 12",
        chapter: "Chương I · Tên chuyên đề",
        title: "",
        subtitle: "",
        questions: [
          {
            id: "q1",
            type: "mcq",
            prompt: "Nội dung câu trắc nghiệm có công thức $y = x^3 - 3x + 1$...",
            figure: {
              imageUrl: "",
              svg: "",
              tikz: "",
            },
            options: ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
            correctIndex: 0,
            solution: "Lời giải chi tiết bằng $LaTeX$...",
            solutionImageUrl: "",
          },
          {
            id: "q2",
            type: "true_false",
            prompt: "Cho hàm số $f(x) = ...$. Xét tính Đúng/Sai:",
            figure: { imageUrl: "", svg: "", tikz: "" },
            statements: [
              { label: "a", text: "Mệnh đề a...", answer: true, note: "Giải thích ý a" },
              { label: "b", text: "Mệnh đề b...", answer: false, note: "Giải thích ý b" },
              { label: "c", text: "Mệnh đề c...", answer: true, note: "Giải thích ý c" },
              { label: "d", text: "Mệnh đề d...", answer: false, note: "Giải thích ý d" },
            ],
            solution: "Lời giải tổng hợp...",
            solutionImageUrl: "",
          },
          {
            id: "q3",
            type: "short_answer",
            prompt: "Tìm giá trị $x$ thỏa mãn $2x - 6 = 0$.",
            figure: { imageUrl: "", svg: "", tikz: "" },
            acceptedAnswers: ["3"],
            displayAnswer: "3",
            solution: "Ta có $2x = 6 \\Leftrightarrow x = 3$.",
            solutionImageUrl: "",
          },
        ],
      },
      null,
      2
    );
  }

  function normalizeNumberInput(raw) {
    return String(raw ?? "")
      .trim()
      .replace(/\s+/g, "")
      .replace(/,/g, ".")
      .replace(/^\+/, "");
  }

  function isShortAnswerMatch(userRaw, acceptedList) {
    const norm = normalizeNumberInput(userRaw);
    if (!norm) return false;
    const numUser = Number(norm);
    return (acceptedList || []).some((acc) => {
      const normAcc = normalizeNumberInput(acc);
      if (norm.toLowerCase() === normAcc.toLowerCase()) return true;
      const numAcc = Number(normAcc);
      if (!Number.isNaN(numUser) && !Number.isNaN(numAcc)) {
        return Math.abs(numUser - numAcc) < 1e-6;
      }
      return false;
    });
  }

  function extractClassGrade(clsName) {
    const m = String(clsName || "").match(/(10|11|12)/);
    return m ? m[1] : "";
  }

  function normalizeVis(raw) {
    if (raw && typeof raw === "object") {
      return {
        grades: Array.from(new Set((raw.grades || []).map(String).filter((x) => ["10", "11", "12"].includes(x)))).sort(),
        classes: Array.from(new Set((raw.classes || []).map((x) => String(x).trim()).filter(Boolean))).sort(),
        excludedClasses: Array.from(new Set((raw.excludedClasses || []).map((x) => String(x).trim()).filter(Boolean))).sort(),
      };
    }
    return { grades: [], classes: [], excludedClasses: [] };
  }

  function isVisClassOn(vis, cls) {
    if (vis.excludedClasses.includes(cls)) return false;
    if (vis.classes.includes(cls)) return true;
    const g = extractClassGrade(cls);
    return Boolean(g && vis.grades.includes(g));
  }

  function formatVisShort(vis) {
    if (!vis.grades.length && !vis.classes.length) return "Đang ẩn";
    const parts = [];
    if (vis.grades.length === 3 && !vis.excludedClasses.length) parts.push("Tất cả khối");
    else vis.grades.forEach((g) => parts.push("Khối " + g));
    vis.classes.forEach((c) => {
      const g = extractClassGrade(c);
      if (!g || !vis.grades.includes(g)) parts.push(c);
    });
    let s = parts.join(", ");
    if (vis.excludedClasses.length) s += ` (trừ ${vis.excludedClasses.join(", ")})`;
    return s;
  }

  function mountInGameVisibilityWidget(game, knownClasses) {
    if (typeof document === "undefined" || !game || !game.id) return;
    if (document.getElementById("sgVisDock")) return;

    const style = document.createElement("style");
    style.textContent = `
      .sg-vis-dock { position: fixed; right: 16px; bottom: 62px; z-index: 9500; font-family: 'Be Vietnam Pro', system-ui, sans-serif; }
      .sg-vis-fab { display: inline-flex; align-items: center; gap: 8px; padding: 8px 13px; border-radius: 999px; border: 1.5px solid #2563eb; background: #ffffff; color: #0f172a; font-size: 12.5px; font-weight: 700; cursor: pointer; box-shadow: 0 6px 20px rgba(15,23,42,0.18); }
      .sg-vis-fab:hover { background: #eff6ff; }
      .sg-vis-dot { width: 8px; height: 8px; border-radius: 50%; background: #10b981; }
      .sg-vis-dot.is-off { background: #94a3b8; }
      .sg-vis-pop { position: absolute; right: 0; bottom: 46px; width: 340px; max-width: calc(100vw - 32px); background: #ffffff; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 14px; padding: 14px; box-shadow: 0 14px 36px rgba(15,23,42,0.24); display: none; }
      .sg-vis-pop.is-open { display: block; }
      .sg-vis-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; font-size: 13px; font-weight: 800; color: #0f172a; }
      .sg-vis-close { border: none; background: #f1f5f9; color: #475569; border-radius: 7px; padding: 4px 8px; font-size: 12px; font-weight: 700; cursor: pointer; }
      .sg-vis-lbl { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; color: #64748b; margin: 10px 0 6px; }
      .sg-vis-chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .sg-vis-chip { padding: 5px 10px; border-radius: 999px; border: 1.5px solid #cbd5e1; background: #ffffff; color: #475569; font-size: 12px; font-weight: 700; cursor: pointer; }
      .sg-vis-chip.is-on { background: #eff6ff; border-color: #2563eb; color: #1d4ed8; }
      .sg-vis-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 12px; padding-top: 10px; border-top: 1px solid #e2e8f0; }
      .sg-vis-status { font-size: 11.5px; font-weight: 600; color: #059669; }
      .sg-vis-mini { padding: 5px 9px; border-radius: 7px; border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; font-size: 11.5px; font-weight: 700; cursor: pointer; }
    `;
    document.head.appendChild(style);

    let vis = normalizeVis(game.visibility);
    let open = false;
    let statusText = "";

    const dock = document.createElement("div");
    dock.id = "sgVisDock";
    dock.className = "sg-vis-dock";
    document.body.appendChild(dock);

    async function persistVis(nextVis) {
      vis = normalizeVis(nextVis);
      statusText = "Đang lưu...";
      renderDock();
      try {
        const headers = { "Content-Type": "application/json" };
        const tok = localStorage.getItem("edulab_2025_auth_token") || "";
        if (tok) headers["Authorization"] = `Bearer ${tok}`;
        const res = await fetch(`/api/admin/study-games/${encodeURIComponent(game.id)}/visibility`, {
          method: "PUT",
          headers,
          body: JSON.stringify({ visibility: vis }),
        });
        if (!res.ok) throw new Error("Lưu thất bại");
        statusText = "Đã lưu hiển thị!";
        try {
          localStorage.setItem("edulab_study_game_vis_ping", String(Date.now()));
        } catch (_) {}
      } catch (_) {
        statusText = "Lỗi khi lưu";
      }
      renderDock();
    }

    function renderDock() {
      const hasAny = vis.grades.length > 0 || vis.classes.length > 0;
      const gradeBtns = ["12", "11", "10"]
        .map((g) => `<button type="button" class="sg-vis-chip ${vis.grades.includes(g) ? "is-on" : ""}" data-sg-g="${g}">Khối ${g}</button>`)
        .join("");
      const clsBtns = (knownClasses || [])
        .map((c) => {
          const safeC = String(c).split('"').join("&quot;");
          const onCls = isVisClassOn(vis, c) ? "is-on" : "";
          return `<button type="button" class="sg-vis-chip ${onCls}" data-sg-c="${safeC}">${c}</button>`;
        })
        .join("");
      const clsSection = clsBtns ? `<div class="sg-vis-lbl">Theo Lớp cụ thể</div><div class="sg-vis-chips">${clsBtns}</div>` : "";

      dock.innerHTML = `
        <div class="sg-vis-pop ${open ? "is-open" : ""}">
          <div class="sg-vis-head">
            <span>Hiển thị game cho Lớp / Khối</span>
            <button type="button" class="sg-vis-close" data-sg-close>Đóng</button>
          </div>
          <div class="sg-vis-lbl">Theo Khối</div>
          <div class="sg-vis-chips">${gradeBtns}</div>
          ${clsSection}
          <div class="sg-vis-foot">
            <span class="sg-vis-status">${statusText}</span>
            <div style="display:flex;gap:5px;">
              <button type="button" class="sg-vis-mini" data-sg-all="1">Mở hết</button>
              <button type="button" class="sg-vis-mini" data-sg-all="0">Ẩn hết</button>
            </div>
          </div>
        </div>
        <button type="button" class="sg-vis-fab" data-sg-toggle>
          <span class="sg-vis-dot ${hasAny ? "" : "is-off"}"></span>
          <span>Hiển thị: ${formatVisShort(vis)}</span>
        </button>
      `;

      dock.querySelector("[data-sg-toggle]")?.addEventListener("click", () => {
        open = !open;
        renderDock();
      });
      dock.querySelector("[data-sg-close]")?.addEventListener("click", () => {
        open = false;
        renderDock();
      });
      dock.querySelectorAll("[data-sg-g]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const g = btn.getAttribute("data-sg-g");
          const on = !vis.grades.includes(g);
          const next = { grades: [...vis.grades], classes: [...vis.classes], excludedClasses: [...vis.excludedClasses] };
          if (on) {
            next.grades.push(g);
            next.excludedClasses = next.excludedClasses.filter((c) => extractClassGrade(c) !== g);
          } else {
            next.grades = next.grades.filter((x) => x !== g);
            next.classes = next.classes.filter((c) => extractClassGrade(c) !== g);
            next.excludedClasses = next.excludedClasses.filter((c) => extractClassGrade(c) !== g);
          }
          persistVis(next);
        });
      });
      dock.querySelectorAll("[data-sg-c]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const c = btn.getAttribute("data-sg-c");
          const g = extractClassGrade(c);
          const on = !isVisClassOn(vis, c);
          const next = { grades: [...vis.grades], classes: [...vis.classes], excludedClasses: [...vis.excludedClasses] };
          if (on) {
            next.excludedClasses = next.excludedClasses.filter((x) => x !== c);
            if (!g || !next.grades.includes(g)) next.classes.push(c);
          } else {
            next.classes = next.classes.filter((x) => x !== c);
            if (g && next.grades.includes(g)) next.excludedClasses.push(c);
          }
          persistVis(next);
        });
      });
      dock.querySelectorAll("[data-sg-all]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const on = btn.getAttribute("data-sg-all") === "1";
          persistVis(on ? { grades: ["10", "11", "12"], classes: [], excludedClasses: [] } : { grades: [], classes: [], excludedClasses: [] });
        });
      });
    }

    renderDock();
  }

  let remoteContext = null;
  let lastSyncedSig = "";
  let syncTimer = null;
  let syncRetryTimer = null;
  let syncRetryAttempt = 0;
  let syncInFlight = false;
  let pendingSyncItem = null;
  let onlineRetryBound = false;

  function getActiveUserId() {
    return remoteContext && remoteContext.userId ? String(remoteContext.userId) : "";
  }

  function readPreservedUnlocksLocal(uid, gameId) {
    if (!uid || !gameId) return [];
    try {
      const raw = localStorage.getItem(`edu_sg_unlocked_v1_${uid}_${gameId}`);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.map(String).filter(Boolean) : [];
    } catch (_) {
      return [];
    }
  }

  function writePreservedUnlocksLocal(uid, gameId, ids) {
    if (!uid || !gameId) return [];
    const prev = readPreservedUnlocksLocal(uid, gameId);
    const merged = Array.from(new Set([...prev, ...(ids || []).map(String).filter(Boolean)]));
    try {
      localStorage.setItem(`edu_sg_unlocked_v1_${uid}_${gameId}`, JSON.stringify(merged));
    } catch (_) {}
    return merged;
  }

  function mergeProgressMaps(remoteMap, localMap, remoteSolvedIds) {
    const out = {};
    const rMap = remoteMap && typeof remoteMap === "object" ? remoteMap : {};
    const lMap = localMap && typeof localMap === "object" ? localMap : {};
    const rSolvedSet = new Set((remoteSolvedIds || []).map(String));
    const allKeys = new Set([...Object.keys(rMap), ...Object.keys(lMap), ...rSolvedSet]);

    for (const qid of allKeys) {
      const re = rMap[qid] && typeof rMap[qid] === "object" ? rMap[qid] : null;
      const le = lMap[qid] && typeof lMap[qid] === "object" ? lMap[qid] : null;
      const rSolved = Boolean(re?.solved || rSolvedSet.has(qid));
      const lSolved = Boolean(le?.solved);
      const solved = rSolved || lSolved;
      const firstScore =
        re && re.firstScore !== null && re.firstScore !== undefined
          ? re.firstScore
          : le && le.firstScore !== null && le.firstScore !== undefined
          ? le.firstScore
          : null;
      const rAtt = Number(re?.attempts) || 0;
      const lAtt = Number(le?.attempts) || 0;
      const wrongChoices = Array.from(
        new Set([...(Array.isArray(re?.wrongChoices) ? re.wrongChoices : []), ...(Array.isArray(le?.wrongChoices) ? le.wrongChoices : [])])
      );
      out[qid] = {
        ...(le || {}),
        ...(re || {}),
        firstScore,
        attempts: Math.max(rAtt, lAtt, solved ? 1 : 0),
        wrongChoices,
        solved,
        lastMatchCount: solved ? (le?.lastMatchCount ?? re?.lastMatchCount ?? null) : (le?.lastMatchCount ?? re?.lastMatchCount ?? null),
        lastFailMsg: solved ? "" : (le?.lastFailMsg || re?.lastFailMsg || ""),
      };
    }
    return out;
  }

  function hydrateProgressIfNeeded(storageKey) {
    if (!remoteContext || !storageKey) return;
    const { gameId, userId, studentProgress } = remoteContext;
    if (!userId || !gameId) return;
    const sp = studentProgress || {};
    const remoteUnlocked = Array.isArray(sp.unlockedIds) ? sp.unlockedIds.map(String) : [];
    const remoteSolved = Array.isArray(sp.solvedIds) ? sp.solvedIds.map(String) : [];
    const remoteMap = sp.progressMap && typeof sp.progressMap === "object" ? sp.progressMap : {};
    writePreservedUnlocksLocal(userId, gameId, [...remoteUnlocked, ...remoteSolved]);

    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : null;
      const localOwner = parsed && parsed._userId ? String(parsed._userId) : "";
      const isDifferentUser = Boolean(localOwner && localOwner !== userId);
      const hasRemoteData = remoteSolved.length > 0 || Object.keys(remoteMap).length > 0;
      let recoveredPayload = null;

      if (!parsed || isDifferentUser) {
        if (hasRemoteData) {
          const mergedProg = mergeProgressMaps(remoteMap, {}, remoteSolved);
          const hydrated = {
            _userId: userId,
            progress: mergedProg,
            currentIndex: Number(sp.currentIndex) || 0,
            elapsedSec: Number(sp.elapsedSec) || 0,
            lastSavedAt: Date.now(),
            soundOn: true,
            teacherPreview: false,
          };
          localStorage.setItem(storageKey, JSON.stringify(hydrated));
        } else if (isDifferentUser) {
          localStorage.removeItem(storageKey);
        }
      } else {
        // Same user (or legacy local payload without _userId): merge remote + local monotonically
        const localProg = parsed.progress && typeof parsed.progress === "object" ? parsed.progress : {};
        const mergedProg = mergeProgressMaps(remoteMap, localProg, remoteSolved);
        const mergedSolvedIds = Object.entries(mergedProg)
          .filter(([, v]) => v && v.solved)
          .map(([k]) => String(k));
        const mergedState = {
          ...parsed,
          _userId: userId,
          progress: mergedProg,
          currentIndex: Math.max(Number(parsed.currentIndex) || 0, Number(sp.currentIndex) || 0),
          elapsedSec: Math.max(Number(parsed.elapsedSec) || 0, Number(sp.elapsedSec) || 0),
        };
        localStorage.setItem(storageKey, JSON.stringify(mergedState));
        // If local had unsynced solved questions beyond server (e.g. saved during a network blip), push them up immediately!
        const remoteSet = new Set(remoteSolved);
        const hasExtraLocal = mergedSolvedIds.some((id) => !remoteSet.has(id));
        if (hasExtraLocal) {
          recoveredPayload = mergedState;
        }
      }

      // Also store user-scoped quick summary for Kho game hub
      const curRaw = localStorage.getItem(storageKey);
      const curParsed = curRaw ? JSON.parse(curRaw) : null;
      const curProg = curParsed?.progress || {};
      const curSolvedIds = Object.entries(curProg)
        .filter(([, v]) => v && v.solved)
        .map(([k]) => String(k));
      const mergedUnlocks = writePreservedUnlocksLocal(userId, gameId, [...remoteUnlocked, ...remoteSolved, ...curSolvedIds]);
      localStorage.setItem(
        `edu_sg_user_prog_v1_${userId}_${gameId}`,
        JSON.stringify({
          solvedIds: curSolvedIds,
          solvedCount: curSolvedIds.length,
          unlockedIds: mergedUnlocks,
          unlockedCount: Math.max(mergedUnlocks.length, Number(sp.unlockedCount) || 0),
          totalCount: Number(sp.totalCount) || 0,
          updatedAt: Date.now(),
        })
      );

      if (recoveredPayload) {
        syncProgressToServer(recoveredPayload, { immediate: true });
      }
    } catch (_) {}
  }

  function flushSyncQueue() {
    if (syncInFlight || !pendingSyncItem) return;
    const item = pendingSyncItem;
    pendingSyncItem = null;
    const { gameId, payload, sig, beacon } = item;

    const headers = { "Content-Type": "application/json" };
    try {
      const tok = localStorage.getItem("edulab_2025_auth_token") || "";
      if (tok) headers["Authorization"] = `Bearer ${tok}`;
    } catch (_) {}

    const reqOpts = {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    };
    if (beacon) {
      reqOpts.keepalive = true;
    }

    syncInFlight = true;
    fetch(`/api/study-games/${encodeURIComponent(gameId)}/progress`, reqOpts)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        lastSyncedSig = sig;
        syncRetryAttempt = 0;
        if (syncRetryTimer) {
          clearTimeout(syncRetryTimer);
          syncRetryTimer = null;
        }
        return res.json().catch(() => null);
      })
      .then((data) => {
        if (data && data.seedReward && typeof document !== "undefined") {
          const id = "sgSeedRewardBanner";
          if (!document.getElementById(id)) {
            const el = document.createElement("div");
            el.id = id;
            el.style.cssText =
              "position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:9999;background:linear-gradient(135deg,#0f172a,#1e3a8a);color:#fef08a;border:1.5px solid rgba(253,224,71,0.7);padding:11px 18px;border-radius:14px;box-shadow:0 14px 36px rgba(0,0,0,0.45);font-family:'Be Vietnam Pro',sans-serif;font-size:14px;font-weight:700;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 24px);";
            el.innerHTML = `<span>🎁 Hoàn thành game! Bạn nhận được <strong>1 Hộp Hạt Giống</strong> vào Khu Vườn Trên Mây!</span>`;
            document.body.appendChild(el);
            setTimeout(() => el.remove(), 6500);
          }
        }
      })
      .catch(() => {
        // Re-queue failed sync (unless a newer payload already arrived) and retry with backoff
        if (!pendingSyncItem) {
          pendingSyncItem = { ...item, beacon: false };
        }
        if (syncRetryAttempt < 5 && !syncRetryTimer) {
          const delays = [1500, 3500, 7000, 12000, 20000];
          const delay = delays[Math.min(syncRetryAttempt, delays.length - 1)];
          syncRetryAttempt += 1;
          syncRetryTimer = setTimeout(() => {
            syncRetryTimer = null;
            flushSyncQueue();
          }, delay);
        }
      })
      .finally(() => {
        syncInFlight = false;
        if (pendingSyncItem && !syncRetryTimer) {
          flushSyncQueue();
        }
      });
  }

  function ensureOnlineRetryListener() {
    if (onlineRetryBound || typeof window === "undefined") return;
    onlineRetryBound = true;
    window.addEventListener("online", () => {
      if (pendingSyncItem) {
        syncRetryAttempt = 0;
        if (syncRetryTimer) {
          clearTimeout(syncRetryTimer);
          syncRetryTimer = null;
        }
        flushSyncQueue();
      }
    });
  }

  function syncProgressToServer(toSave, opts = {}) {
    if (!remoteContext || !remoteContext.gameId) return;
    ensureOnlineRetryListener();
    const { gameId, userId } = remoteContext;
    const progMap = toSave && typeof toSave.progress === "object" ? toSave.progress : {};
    const solvedIds = Object.entries(progMap)
      .filter(([, v]) => v && v.solved)
      .map(([k]) => String(k));
    const isReset = Boolean(opts.reset);
    const mergedUnlocks = userId ? writePreservedUnlocksLocal(userId, gameId, solvedIds) : solvedIds;

    // Stamp user-scoped quick summary for Kho game hub
    if (userId) {
      try {
        localStorage.setItem(
          `edu_sg_user_prog_v1_${userId}_${gameId}`,
          JSON.stringify({
            solvedIds,
            solvedCount: solvedIds.length,
            unlockedIds: mergedUnlocks,
            unlockedCount: Math.max(mergedUnlocks.length, Number(remoteContext.studentProgress?.unlockedCount) || 0),
            totalCount: Number(remoteContext.studentProgress?.totalCount) || 0,
            updatedAt: Date.now(),
          })
        );
      } catch (_) {}
    }

    const attemptedCount = Object.values(progMap).filter((v) => v && (v.attempts > 0 || v.firstScore !== null)).length;
    const sig = `${solvedIds.join(",")}|${attemptedCount}|${mergedUnlocks.length}|${Number(toSave?.currentIndex) || 0}|${isReset ? 1 : 0}`;
    if (!opts.immediate && !opts.beacon && sig === lastSyncedSig && !pendingSyncItem) return;

    const payload = {
      solvedIds,
      unlockedIds: mergedUnlocks,
      progressMap: progMap,
      currentIndex: Number(toSave?.currentIndex) || 0,
      elapsedSec: Number(toSave?.elapsedSec) || 0,
      reset: isReset,
    };

    const enqueueAndSend = () => {
      pendingSyncItem = { gameId, payload, sig, beacon: Boolean(opts.beacon) };
      if (opts.beacon) {
        // On pagehide/back navigation, send immediately with keepalive even if a previous request was still running
        try {
          const headers = { "Content-Type": "application/json" };
          const tok = localStorage.getItem("edulab_2025_auth_token") || "";
          if (tok) headers["Authorization"] = `Bearer ${tok}`;
          fetch(`/api/study-games/${encodeURIComponent(gameId)}/progress`, {
            method: "POST",
            headers,
            keepalive: true,
            body: JSON.stringify(payload),
          }).catch(() => {});
        } catch (_) {}
        return;
      }
      if (syncRetryTimer) {
        clearTimeout(syncRetryTimer);
        syncRetryTimer = null;
      }
      syncRetryAttempt = 0;
      flushSyncQueue();
    };

    if (syncTimer) clearTimeout(syncTimer);
    if (opts.immediate || opts.beacon) {
      enqueueAndSend();
    } else {
      syncTimer = setTimeout(enqueueAndSend, 320);
    }
  }

  async function fetchRemotePackIfRequested() {
    let gameId = "";
    try {
      const params = new URLSearchParams(window.location.search);
      gameId = params.get("gameId") || "";
      if (!gameId) return null;
      const headers = {};
      const tok = localStorage.getItem("edulab_2025_auth_token") || "";
      if (tok) headers["Authorization"] = `Bearer ${tok}`;

      let data = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await fetch(`/api/study-games/${encodeURIComponent(gameId)}`, { headers });
          if (res.ok) {
            data = await res.json();
            break;
          }
          if (res.status < 500) break;
        } catch (_) {}
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, attempt === 0 ? 700 : 1600));
        }
      }

      if (data && data.game && Array.isArray(data.game.questions) && data.game.questions.length > 0) {
        remoteContext = {
          gameId: data.game.id || gameId,
          userId: String(data.userId || ""),
          packId: String(data.game.packId || ""),
          studentProgress: data.studentProgress || null,
        };
        if (params.get("gv") === "1" && Array.isArray(data.classes)) {
          mountInGameVisibilityWidget(data.game, data.classes);
        }
        return data.game;
      }
    } catch (_) {}
    // Fallback: keep gameId bound so progress still syncs to server once connectivity recovers
    if (gameId && !remoteContext) {
      remoteContext = {
        gameId,
        userId: "",
        packId: "",
        studentProgress: null,
      };
    }
    return null;
  }

  function evaluateEnding(scores, passRate) {
    const req = Number.isFinite(Number(passRate)) ? Math.max(0, Math.min(100, Math.round(Number(passRate)))) : 70;
    const pct = scores && scores.totalMax > 0 ? Math.round((scores.totalEarned / scores.totalMax) * 100) : 100;
    return {
      pct,
      passRate: req,
      passed: pct >= req,
    };
  }

  // =========================================================================
  // SHARED HUB BACK BUTTON & MOBILE-FIRST STANDARD (Applies to all shells)
  // Standard for current shells (01-07) & future shells (08+):
  //  1. Same-tab navigation from /kho-game (no separate popup tab)
  //  2. Compact 34x34 back-arrow icon inside the shell's existing nav bar (0px extra height)
  //  3. Auto-save before returning to /kho-game (both on Back click & mobile pagehide)
  //  4. Mobile-first layout: no horizontal overflow, touch-action: manipulation,
  //     >=44px touch targets, 16px inputs (no iOS auto-zoom), safe-area padding
  // =========================================================================
  let backSaveHook = null;
  let coreNavBound = false;

  function injectCoreMobileAndNavStyles() {
    if (typeof document === "undefined" || document.getElementById("sgCoreSharedStyle")) return;
    const style = document.createElement("style");
    style.id = "sgCoreSharedStyle";
    style.textContent = `
      html, body {
        max-width: 100%;
        overflow-x: hidden;
        -webkit-tap-highlight-color: transparent;
      }
      button, a, [role="button"] {
        touch-action: manipulation;
      }
      .katex-display {
        max-width: 100%;
        overflow-x: auto;
        overflow-y: hidden;
        padding: 2px 0;
        -webkit-overflow-scrolling: touch;
      }
      .sg-nav-lead {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        flex-shrink: 1;
      }
      .sg-hub-back-btn {
        width: 34px;
        height: 34px;
        border-radius: 9px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        cursor: pointer;
        padding: 0;
        transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
      }
      .sg-hub-back-btn:active {
        transform: scale(0.94);
      }
      .sg-hub-back-btn.is-dark {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: #f8fafc;
      }
      .sg-hub-back-btn.is-dark:hover {
        background: rgba(255, 255, 255, 0.18);
        border-color: rgba(255, 255, 255, 0.36);
      }
      .sg-hub-back-btn.is-light {
        background: rgba(15, 23, 42, 0.05);
        border: 1px solid rgba(15, 23, 42, 0.18);
        color: #1e293b;
      }
      .sg-hub-back-btn.is-light:hover {
        background: rgba(15, 23, 42, 0.11);
        border-color: rgba(15, 23, 42, 0.32);
      }
      @media (max-width: 640px) {
        .sg-hub-back-btn {
          width: 32px;
          height: 32px;
          border-radius: 8px;
        }
        input, textarea, select {
          font-size: 16px !important;
        }
        .sg-vis-dock {
          bottom: calc(12px + env(safe-area-inset-bottom, 0px));
          right: 12px;
        }
        .sg-vis-pop {
          width: min(310px, calc(100vw - 24px));
        }
      }

      /* =====================================================================
         SHARED AMBIENT LOOPING INTRO ANIMATIONS (Shells 01-07 & future 08+)
         ===================================================================== */
      @keyframes sgSpinSlow {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      @keyframes sgSpinRev {
        from { transform: rotate(360deg); }
        to { transform: rotate(0deg); }
      }
      @keyframes sgBob {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-4.5px); }
      }
      @keyframes sgTrainChug {
        0%, 100% { transform: translateY(0px); }
        25% { transform: translateY(-1.4px); }
        50% { transform: translateY(0.5px); }
        75% { transform: translateY(-1.1px); }
      }
      @keyframes sgPulseGlow {
        0%, 100% { opacity: 0.68; transform: scale(1); }
        50% { opacity: 1; transform: scale(1.07); }
      }
      @keyframes sgPulseSoft {
        0%, 100% { opacity: 0.42; }
        50% { opacity: 0.88; }
      }
      @keyframes sgFlicker {
        0%, 100% { opacity: 0.92; transform: scaleY(1) scaleX(1); }
        30% { opacity: 1; transform: scaleY(1.14) scaleX(0.94); }
        65% { opacity: 0.82; transform: scaleY(0.92) scaleX(1.05); }
      }
      @keyframes sgDashFlow {
        from { stroke-dashoffset: 36; }
        to { stroke-dashoffset: 0; }
      }
      @keyframes sgSnowFall {
        0% { transform: translate(0px, -18px); opacity: 0; }
        12% { opacity: 0.88; }
        85% { opacity: 0.78; }
        100% { transform: translate(-44px, 290px); opacity: 0; }
      }
      @keyframes sgCloudDrift {
        0% { transform: translateX(-30px); opacity: 0.35; }
        50% { transform: translateX(35px); opacity: 0.62; }
        100% { transform: translateX(-30px); opacity: 0.35; }
      }
      @keyframes sgBubbleUp {
        0% { transform: translateY(10px) scale(0.75); opacity: 0; }
        20% { opacity: 0.85; }
        85% { opacity: 0.55; }
        100% { transform: translateY(-28px) scale(1.15); opacity: 0; }
      }
      @keyframes sgSteamRise {
        0% { transform: translate(0px, 0px) scale(0.7); opacity: 0; }
        20% { opacity: 0.55; }
        100% { transform: translate(-46px, -26px) scale(1.65); opacity: 0; }
      }
      @keyframes sgTwinkle {
        0%, 100% { opacity: 0.25; transform: scale(0.85); }
        50% { opacity: 1; transform: scale(1.2); }
      }
      @keyframes sgBeamPulse {
        0%, 100% { opacity: 0.14; }
        50% { opacity: 0.34; }
      }
      @keyframes sgParallaxLeft {
        from { transform: translateX(0px); }
        to { transform: translateX(-520px); }
      }
      @keyframes sgSway {
        0%, 100% { transform: translateY(0px) rotate(-2deg); }
        50% { transform: translateY(-3.5px) rotate(2deg); }
      }
      @keyframes sgDrip {
        0% { transform: translateY(0px); opacity: 0; }
        15% { opacity: 0.95; }
        80% { transform: translateY(18px); opacity: 0.9; }
        100% { transform: translateY(22px); opacity: 0; }
      }
      @keyframes sgFloatSpark {
        0% { transform: translateY(14px); opacity: 0; }
        25% { opacity: 0.85; }
        80% { opacity: 0.65; }
        100% { transform: translateY(-22px); opacity: 0; }
      }

      .sg-anim-spin-slow { transform-box: fill-box; transform-origin: center; animation: sgSpinSlow 24s linear infinite; }
      .sg-anim-spin-rev { transform-box: fill-box; transform-origin: center; animation: sgSpinRev 32s linear infinite; }
      .sg-anim-bob { animation: sgBob 3.8s ease-in-out infinite; }
      .sg-anim-train-chug { animation: sgTrainChug 1.35s ease-in-out infinite; }
      .sg-anim-pulse-glow { transform-box: fill-box; transform-origin: center; animation: sgPulseGlow 3.2s ease-in-out infinite; }
      .sg-anim-pulse-soft { animation: sgPulseSoft 3.6s ease-in-out infinite; }
      .sg-anim-flicker { transform-box: fill-box; transform-origin: center bottom; animation: sgFlicker 1.4s ease-in-out infinite; }
      .sg-anim-dash { animation: sgDashFlow 2.6s linear infinite; }
      .sg-anim-snow { animation: sgSnowFall 6.5s linear infinite; }
      .sg-anim-cloud { animation: sgCloudDrift 14s ease-in-out infinite; }
      .sg-anim-bubble { transform-box: fill-box; transform-origin: center; animation: sgBubbleUp 3.2s ease-out infinite; }
      .sg-anim-steam { transform-box: fill-box; transform-origin: center; animation: sgSteamRise 2.8s ease-out infinite; }
      .sg-anim-twinkle { transform-box: fill-box; transform-origin: center; animation: sgTwinkle 2.8s ease-in-out infinite; }
      .sg-anim-beam { animation: sgBeamPulse 3.0s ease-in-out infinite; }
      .sg-anim-parallax { animation: sgParallaxLeft 18s linear infinite; }
      .sg-anim-sway { transform-box: fill-box; transform-origin: center; animation: sgSway 4.2s ease-in-out infinite; }
      .sg-anim-drip { animation: sgDrip 2.4s ease-in infinite; }
      .sg-anim-spark { animation: sgFloatSpark 3.8s ease-out infinite; }

      @media (prefers-reduced-motion: reduce) {
        [class*="sg-anim-"] { animation: none !important; }
      }

      /* Parsed LaTeX rich HTML inside prompt & solution (tex-list, q-figure, tikz-figure) */
      .q-figure {
        margin: 10px 0;
        display: flex;
        justify-content: center;
        align-items: center;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 10px;
        overflow-x: auto;
      }
      .q-figure .tikz-figure,
      .q-figure img {
        max-width: 100%;
        height: auto;
        display: block;
      }
      .tex-list {
        margin: 8px 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .tex-list-item {
        display: flex;
        align-items: flex-start;
        gap: 8px;
      }
      .tex-list-lbl {
        font-weight: 700;
        flex-shrink: 0;
        min-width: 18px;
      }
      .tex-list-body {
        min-width: 0;
        flex: 1;
      }
      .sg-fig-img,
      .sg-sol-media img,
      .sg-sol-media svg {
        max-width: 100%;
        height: auto;
      }
      .katex-display {
        overflow-x: auto;
        overflow-y: hidden;
        max-width: 100%;
        padding: 4px 0;
        -webkit-overflow-scrolling: touch;
      }
      button, input {
        touch-action: manipulation;
      }
      @media (max-width: 640px) {
        html, body { overflow-x: clip; }
        .q-figure { padding: 8px; }
      }
    `;
    document.head.appendChild(style);
  }

  function shouldShowHubBackBtn() {
    try {
      const p = new URLSearchParams(window.location.search);
      if (p.has("gameId") || p.has("student") || p.has("gv") || p.get("from") === "hub") return true;
      if (document.referrer && document.referrer.includes("/kho-game")) return true;
    } catch (_) {}
    return true;
  }

  function renderHubBackBtnHtml(tone = "dark") {
    injectCoreMobileAndNavStyles();
    if (!shouldShowHubBackBtn()) return "";
    const cls = tone === "light" ? "is-light" : "is-dark";
    return `<button type="button" class="sg-hub-back-btn ${cls}" data-sg-back-hub="1" title="Quay lại Kho game" aria-label="Quay lại Kho game"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg></button>`;
  }

  function navigateBackToHub() {
    try {
      if (typeof backSaveHook === "function") backSaveHook({ beacon: true });
    } catch (_) {}
    window.location.href = "/kho-game";
  }

  function ensureCoreNavListeners() {
    if (coreNavBound || typeof document === "undefined") return;
    coreNavBound = true;
    injectCoreMobileAndNavStyles();
    document.addEventListener("click", (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest("[data-sg-back-hub]") : null;
      if (!btn) return;
      ev.preventDefault();
      ev.stopPropagation();
      navigateBackToHub();
    });
    window.addEventListener("pagehide", () => {
      try {
        if (typeof backSaveHook === "function") backSaveHook({ beacon: true });
      } catch (_) {}
    });
  }

  function registerBackHook(fn) {
    backSaveHook = typeof fn === "function" ? fn : null;
    ensureCoreNavListeners();
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", ensureCoreNavListeners);
    } else {
      ensureCoreNavListeners();
    }
  }

  return {
    TF_SCORE_TABLE,
    buildPack,
    syncDocumentTitle,
    evaluateEnding,
    fetchRemotePackIfRequested,
    getActiveUserId,
    hydrateProgressIfNeeded,
    syncProgressToServer,
    renderHubBackBtnHtml,
    registerBackHook,
    navigateBackToHub,
    loadCustomPack,
    saveCustomPack,
    clearCustomPack,
    renderFigureHtml,
    hasSolution,
    renderSolutionBodyHtml,
    sampleTemplateJson,
    normalizeNumberInput,
    isShortAnswerMatch,
  };
})();
