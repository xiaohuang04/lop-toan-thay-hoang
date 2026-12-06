/**
 * ORIENT EXPRESS NOIR DETECTIVE ARTWORK & MECHANISMS (100% VECTOR SVG, ZERO EMOJIS)
 * Chương III: Chuyến Tàu Phá Án Lúc Nửa Đêm — Pullman Forest Green & Manila Casefile
 */
window.TrainArt = (function () {
  const ICONS = {
    train: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="14" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><circle cx="8" cy="14" r="1" fill="currentColor"/><circle cx="16" cy="14" r="1" fill="currentColor"/><path d="M7 20l2-3M17 20l-2-3"/></svg>`,
    magnify: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>`,
    stamp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19h14"/><path d="M6 15h12v2H6z"/><path d="M10 15V9a2 2 0 1 1 4 0v6"/></svg>`,
    briefcase: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/></svg>`,
    trap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2.5 20h19L12 3z"/><path d="M12 10v4"/><circle cx="12" cy="17" r="0.8" fill="currentColor"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
    unlock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.9-1"/></svg>`,
    soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>`,
    soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.5 15a9 9 0 1 1-2.1-9.4L23 10"/></svg>`,
    arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
    save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>`,
    code: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  };

  function icon(name, size = 16, cls = "") {
    const svg = ICONS[name] || ICONS.train;
    return `<span class="tr-ico ${cls}" style="width:${size}px;height:${size}px" aria-hidden="true">${svg}</span>`;
  }

  /**
   * TOP PANORAMIC PULLMAN SLEEPER-CAR WINDOW STRIP
   * Shows the moonlit pine forest outside brass-framed train windows + active 3-Carriage schematic!
   */
  function carriageWindowStripSvg(stages, activeStageId, qInCar = 1, totalInCar = 8, carDoneMap = {}) {
    const list = Array.isArray(stages) && stages.length ? stages : [{ id: "car1", number: 1, name: "TOA 1 · HIỆN TRƯỜNG" }];
    const carW = 268;
    const gap = 36;
    const totalW = list.length * carW + (list.length - 1) * gap;
    const startX = Math.max(24, Math.round((930 - totalW) / 2));

    const couplers = list
      .slice(0, -1)
      .map((_, i) => {
        const cx = startX + (i + 1) * carW + i * gap;
        return `<line x1="${cx}" y1="74" x2="${cx + gap}" y2="74" stroke="#85714e" stroke-width="3"/>`;
      })
      .join("");

    const carsSvg = list
      .map((st, i) => {
        const x = startX + i * (carW + gap);
        const isCur = st.id === activeStageId;
        const isDone = Boolean(carDoneMap[st.id]);
        const stroke = isDone ? "#4ba382" : isCur ? "#d6a856" : "#445a51";
        const fill = isCur ? "#1e332b" : "#12211b";
        const winCol = isCur ? "#e8d29a" : isDone ? "#4ba382" : "#253b32";
        const shortName = st.name.toUpperCase().slice(0, 22);
        return `
          <g transform="translate(${x}, 46)">
            <rect x="0" y="0" width="268" height="46" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="${isCur ? "2" : "1.2"}"/>
            <rect x="14" y="10" width="24" height="14" rx="2" fill="${winCol}" fill-opacity="${isCur ? "0.85" : "0.35"}"/>
            <rect x="46" y="10" width="24" height="14" rx="2" fill="${winCol}" fill-opacity="${isCur ? "0.85" : "0.35"}"/>
            <rect x="78" y="10" width="24" height="14" rx="2" fill="${winCol}" fill-opacity="${isCur ? "0.85" : "0.35"}"/>
            <text x="112" y="21" fill="${isCur ? "#f2ead9" : "#89a398"}" font-size="10" font-weight="800" font-family="JetBrains Mono, monospace">${shortName}</text>
            <text x="112" y="36" fill="${isCur ? "#d6a856" : "#678076"}" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">${isDone ? "ĐÃ PHÁ XONG" : isCur ? `MANH MỐI ${qInCar}/${totalInCar}` : `${st.count || 0} CÂU`}</text>
            <circle cx="38" cy="49" r="5" fill="#0d1713" stroke="${stroke}" stroke-width="1.4"/>
            <circle cx="230" cy="49" r="5" fill="#0d1713" stroke="${stroke}" stroke-width="1.4"/>
          </g>
        `;
      })
      .join("");

    const locoX = startX + totalW + 18;

    const locoPos = Math.min(952, locoX);

    return `
    <div class="tr-window-strip">
      <svg class="tr-window-svg" viewBox="0 0 1040 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="1040" height="112" fill="#0d1814"/>
        <!-- Twinkling midnight stars -->
        <circle class="sg-anim-twinkle" style="animation-delay:0s" cx="110" cy="18" r="1.4" fill="#e6dcc3"/>
        <circle class="sg-anim-twinkle" style="animation-delay:0.9s" cx="290" cy="24" r="1.2" fill="#e6dcc3"/>
        <circle class="sg-anim-twinkle" style="animation-delay:1.8s" cx="470" cy="14" r="1.5" fill="#e6dcc3"/>
        <circle class="sg-anim-twinkle" style="animation-delay:0.4s" cx="680" cy="20" r="1.2" fill="#e6dcc3"/>
        <circle class="sg-anim-twinkle" style="animation-delay:1.4s" cx="845" cy="16" r="1.4" fill="#e6dcc3"/>
        <circle cx="964" cy="24" r="12" fill="#e6dcc3"/>
        <circle cx="970" cy="21" r="10.5" fill="#0d1814"/>
        <!-- Continuous parallax pine forest silhouette -->
        <g class="tr-forest-layer sg-anim-parallax" opacity="0.58">
          <polygon points="0,98 48,54 96,98 156,48 216,98 286,58 346,98 420,44 494,98 520,98 568,54 616,98 676,48 736,98 806,58 866,98 940,44 1014,98 1040,98 1088,54 1136,98 1196,48 1256,98 1326,58 1386,98 1460,44 1534,98 1560,98 1560,112 0,112" fill="#162922"/>
        </g>
        <line x1="0" y1="98" x2="1040" y2="98" stroke="#5f4e34" stroke-width="2"/>
        <!-- Looping moving train group (gentle rhythmic rail chug) -->
        <g class="sg-anim-train-chug">
          ${couplers}
          <line x1="${startX + totalW}" y1="74" x2="${locoX}" y2="74" stroke="#85714e" stroke-width="3"/>
          <g transform="translate(${locoPos}, 0)">
            <!-- Rising steam puffs from chimney -->
            <circle class="sg-anim-steam" style="animation-delay:0s" cx="34" cy="46" r="5" fill="#d8e3dc"/>
            <circle class="sg-anim-steam" style="animation-delay:0.9s" cx="34" cy="46" r="4.2" fill="#d8e3dc"/>
            <circle class="sg-anim-steam" style="animation-delay:1.8s" cx="34" cy="46" r="4.6" fill="#d8e3dc"/>
            <path d="M0 52 H44 L66 76 V92 H0 Z" fill="#1a2c25" stroke="#b5893d" stroke-width="1.5"/>
            <polygon class="sg-anim-beam" points="66,74 96,64 96,94 66,86" fill="#e8d29a"/>
          </g>
          ${carsSvg}
        </g>
      </svg>
    </div>`;
  }

  /**
   * TOA 2 — 4 DISTINCT MONOCHROME NOIR WITNESS SILHOUETTE PORTRAITS (a, b, c, d)
   */
  function witnessPortraitSvg(idx) {
    const personas = [
      // a: Kỹ sư kính tròn
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect width="48" height="48" rx="4" fill="#e5dcc8"/>
        <path d="M10 46 C10 35 38 35 38 46" fill="#23362e"/>
        <circle cx="24" cy="21" r="9.5" fill="#1c1915"/>
        <circle cx="20.5" cy="21" r="2.6" stroke="#f2ead9" stroke-width="1.3"/>
        <circle cx="27.5" cy="21" r="2.6" stroke="#f2ead9" stroke-width="1.3"/>
        <line x1="23.1" y1="21" x2="24.9" y2="21" stroke="#f2ead9" stroke-width="1.2"/>
      </svg>`,
      // b: Bà Bá Tước đội mũ vành
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect width="48" height="48" rx="4" fill="#e5dcc8"/>
        <path d="M11 46 C12 35 36 35 37 46" fill="#6e2626"/>
        <circle cx="24" cy="23" r="8.5" fill="#1c1915"/>
        <ellipse cx="24" cy="14.5" rx="15" ry="3.5" fill="#1c1915"/>
        <path d="M15 14.5 C16 8 32 8 33 14.5" fill="#1c1915"/>
      </svg>`,
      // c: Trưởng Tàu đội mũ kê-pi
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect width="48" height="48" rx="4" fill="#e5dcc8"/>
        <path d="M9 46 C10 34 38 34 39 46" fill="#1b2b36"/>
        <circle cx="24" cy="23" r="8.5" fill="#1c1915"/>
        <rect x="13" y="13" width="22" height="4" rx="1" fill="#1c1915"/>
        <polygon points="15,13 33,13 31,7 17,7" fill="#23362e"/>
        <circle cx="24" cy="10" r="1.5" fill="#b5893d"/>
      </svg>`,
      // d: Ký giả mũ phớt Fedora
      `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect width="48" height="48" rx="4" fill="#e5dcc8"/>
        <path d="M10 46 L16 34 H32 L38 46 Z" fill="#3a2f26"/>
        <circle cx="24" cy="23" r="8.5" fill="#1c1915"/>
        <line x1="10" y1="16" x2="38" y2="16" stroke="#1c1915" stroke-width="3" stroke-linecap="round"/>
        <path d="M15 16 L18 8 L24 10 L30 8 L33 16 Z" fill="#1c1915"/>
      </svg>`,
    ];
    return personas[idx % 4];
  }

  function witnessRoleName(idx) {
    return ["Kỹ sư toa máy", "Bà Bá tước", "Viên Trưởng tàu", "Nhà báo đêm"][idx % 4];
  }

  /**
   * TOA 3 — VINTAGE LEATHER & BRASS COMBINATION BRIEFCASE (POPS OPEN ON CORRECT CODE!)
   * codeValue: live string
   * animState: "idle" | "checking" | "jammed" | "opening" | "unlocked"
   */
  function detectiveBriefcaseHtml(codeValue, animState = "idle") {
    const shown = (codeValue || "").trim() || "----";
    const statusTxt =
      animState === "opening" || animState === "unlocked"
        ? "VALI ĐÃ BẬT MỞ"
        : animState === "checking"
        ? "ĐANG THỬ CHỐT..."
        : animState === "jammed"
        ? "KHÓA KẸT · SAI MÃ"
        : "VALI HỒ SƠ MẬT";

    const accent =
      animState === "opening" || animState === "unlocked"
        ? "#1f6f54"
        : animState === "jammed"
        ? "#9e2a2b"
        : "#b5893d";

    return `
    <div class="tr-case-rig is-${animState}">
      <svg class="tr-case-svg" viewBox="0 0 360 205" fill="none" aria-hidden="true">
        <!-- Briefcase Interior (Revealed as Top Lid Flips Up!) -->
        <g class="tr-case-inside">
          <rect x="26" y="42" width="308" height="146" rx="10" fill="#1a2621" stroke="#3b2c20" stroke-width="3"/>
          <!-- Secret dossier folder & red seal inside -->
          <rect x="50" y="58" width="260" height="114" rx="4" fill="#f2ead9" stroke="#b5893d" stroke-width="1.5"/>
          <line x1="72" y1="84" x2="220" y2="84" stroke="#8c7d65" stroke-width="2"/>
          <line x1="72" y1="100" x2="268" y2="100" stroke="#c2b59b" stroke-width="1.5"/>
          <line x1="72" y1="114" x2="244" y2="114" stroke="#c2b59b" stroke-width="1.5"/>
          <line x1="72" y1="128" x2="196" y2="128" stroke="#c2b59b" stroke-width="1.5"/>
          <!-- Green verification wax seal inside -->
          <circle cx="268" cy="138" r="19" fill="#1f6f54" fill-opacity="0.16" stroke="#1f6f54" stroke-width="2"/>
          <text x="268" y="142" text-anchor="middle" fill="#1f6f54" font-size="9" font-weight="800" font-family="JetBrains Mono, monospace">MỞ</text>
        </g>

        <!-- Bottom Leather Case Body -->
        <g class="tr-case-lower">
          <rect x="24" y="102" width="312" height="90" rx="10" fill="#3a281d" stroke="#1f140d" stroke-width="2.5"/>
          <!-- Corner leather reinforcement patches -->
          <path d="M24 166 V182 A10 10 0 0 0 34 192 H52" stroke="#b5893d" stroke-width="3" fill="none"/>
          <path d="M336 166 V182 A10 10 0 0 1 326 192 H308" stroke="#b5893d" stroke-width="3" fill="none"/>
          <!-- Status engraved brass plate -->
          <rect x="108" y="142" width="144" height="26" rx="3" fill="#241811" stroke="${accent}" stroke-width="1.5"/>
          <text x="180" y="159" text-anchor="middle" fill="${accent}" font-size="10" font-weight="800" font-family="JetBrains Mono, monospace" letter-spacing="0.06em">${statusTxt}</text>
        </g>

        <!-- Top Hinged Mahogany Leather Lid (Lifts open upward!) -->
        <g class="tr-case-lid">
          <!-- Brass Handle -->
          <path d="M138 42 V22 C138 14 222 14 222 22 V42" stroke="#b5893d" stroke-width="7" fill="none" stroke-linecap="round"/>
          <path d="M138 42 V22 C138 14 222 14 222 22 V42" stroke="#2e1f16" stroke-width="3" fill="none" stroke-linecap="round"/>
          <!-- Main Upper Flap -->
          <rect x="24" y="40" width="312" height="68" rx="10" fill="#473123" stroke="#1f140d" stroke-width="2.5"/>
          <line x1="26" y1="102" x2="334" y2="102" stroke="#1f140d" stroke-width="2.5"/>
          <!-- Brass Combination Display Window on Lid -->
          <rect x="122" y="54" width="116" height="34" rx="4" fill="#17110d" stroke="${accent}" stroke-width="1.8"/>
          <text id="trCaseCode" x="180" y="77" text-anchor="middle" fill="${animState === "jammed" ? "#e87c72" : animState === "opening" || animState === "unlocked" ? "#7de0ba" : "#f2ead9"}" font-size="19" font-weight="800" font-family="JetBrains Mono, monospace" letter-spacing="0.14em">${shown.slice(0, 8)}</text>

          <!-- Left & Right Brass Snap Latches (pop upward when unlocked!) -->
          <g class="tr-latch tr-latch-l">
            <rect x="64" y="88" width="28" height="32" rx="3" fill="#c79c4c" stroke="#2b1e12" stroke-width="1.8"/>
            <rect x="72" y="96" width="12" height="14" rx="1.5" fill="#2b1e12"/>
          </g>
          <g class="tr-latch tr-latch-r">
            <rect x="268" y="88" width="28" height="32" rx="3" fill="#c79c4c" stroke="#2b1e12" stroke-width="1.8"/>
            <rect x="276" y="96" width="12" height="14" rx="1.5" fill="#2b1e12"/>
          </g>
        </g>
      </svg>
    </div>`;
  }

  return {
    icon,
    carriageWindowStripSvg,
    witnessPortraitSvg,
    witnessRoleName,
    detectiveBriefcaseHtml,
  };
})();
