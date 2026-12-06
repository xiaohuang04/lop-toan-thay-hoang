/**
 * NORDIC ALPINE ILLUSTRATED SCENES & CARTOGRAPHY ART (100% VECTOR SVG, ZERO EMOJIS)
 * Chương II: Pháo Đài Băng Giá & Rồng Tuyết — Daylight Snow & Fjord Navy Palette
 * Completely distinct visual identity & layout from Chương I!
 */
window.FortressArt = (function () {
  const ICONS = {
    fortress: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V9h16v12"/><path d="M4 9V5h3v2h3V5h4v2h3V5h3v4"/><path d="M9 21v-6a3 3 0 0 1 6 0v6"/></svg>`,
    beacon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 9 9h6l-3-6z"/><path d="M8 9h8l1.5 12h-11L8 9z"/><line x1="5" y1="21" x2="19" y2="21"/></svg>`,
    gate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="1"/><line x1="8" y1="4" x2="8" y2="21"/><line x1="12" y1="4" x2="12" y2="21"/><line x1="16" y1="4" x2="16" y2="21"/><line x1="3" y1="11" x2="21" y2="11"/></svg>`,
    dragon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 20 8 17 20 12 17 7 20 4 8 12 2"/><path d="M9 10h6M12 10v7"/></svg>`,
    trap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2.5 20h19L12 3z"/><path d="M12 10v4"/><circle cx="12" cy="17" r="0.8" fill="currentColor"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
    unlock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.9-1"/></svg>`,
    soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>`,
    soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.5 15a9 9 0 1 1-2.1-9.4L23 10"/></svg>`,
    arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
    save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>`,
    code: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    crosshair: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>`,
    chain: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>`,
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>`,
  };

  function icon(name, size = 16, cls = "") {
    const svg = ICONS[name] || ICONS.fortress;
    return `<span class="fr-ico ${cls}" style="width:${size}px;height:${size}px" aria-hidden="true">${svg}</span>`;
  }

  /**
   * FULL-WIDTH NORDIC MOUNTAIN EXPEDITION HERO BANNER (INTRO POSTER)
   */
  function expeditionPanoramaSvg(solvedTotal, totalQuestions) {
    const pct = totalQuestions > 0 ? solvedTotal / totalQuestions : 0;
    const beacon1 = pct >= 0.05;
    const beacon2 = pct >= 0.4;
    const beacon3 = pct >= 0.6;
    const beaconBoss = pct >= 1;

    const snowFlakes = [
      [85, 2.2, 0.0, 5.8], [165, 1.8, 1.4, 6.6], [250, 2.5, 2.8, 5.4],
      [340, 1.7, 0.7, 7.2], [430, 2.3, 3.6, 6.0], [520, 1.9, 2.1, 6.8],
      [610, 2.4, 4.4, 5.6], [705, 1.8, 1.0, 6.4], [795, 2.2, 3.1, 5.9],
      [890, 2.0, 5.0, 6.5], [975, 2.4, 1.9, 5.5], [1055, 1.8, 3.9, 6.9],
    ]
      .map(
        ([x, r, delay, dur]) =>
          `<circle class="sg-anim-snow" style="animation-delay:-${delay}s;animation-duration:${dur}s" cx="${x}" cy="0" r="${r}" fill="#ffffff" fill-opacity="0.86"/>`
      )
      .join("");

    return `
    <svg class="fr-hero-svg" viewBox="0 0 1100 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <!-- Crisp Nordic Daylight Sky -->
      <rect width="1100" height="280" fill="#dce6f0"/>
      <!-- Soft pulsing winter sun halo -->
      <circle class="sg-anim-pulse-soft" cx="880" cy="68" r="52" fill="#ffffff" fill-opacity="0.45"/>
      <circle cx="880" cy="68" r="34" fill="#f7fafc"/>
      <!-- Drifting mist clouds -->
      <g class="sg-anim-cloud">
        <ellipse cx="260" cy="62" rx="92" ry="14" fill="#f1f6fb" fill-opacity="0.65"/>
        <ellipse cx="670" cy="48" rx="115" ry="16" fill="#f1f6fb" fill-opacity="0.55"/>
      </g>
      <!-- Distant pale mountain range -->
      <polygon points="0,280 0,180 140,108 270,162 430,82 590,154 760,64 930,136 1100,90 1100,280" fill="#c5d4e3"/>
      <!-- Mid mountain ridge with shaded facets (Banner Saga cut-paper style!) -->
      <polygon points="0,280 0,210 190,138 350,190 540,118 710,178 900,98 1100,168 1100,280" fill="#9fb4c9"/>
      <polygon points="190,138 255,215 350,190" fill="#88a1b9"/>
      <polygon points="540,118 615,205 710,178" fill="#88a1b9"/>
      <polygon points="900,98 975,190 1100,168" fill="#88a1b9"/>

      <!-- Winding Great Ice Wall climbing from Left Watchtower -> Fortress Gate -> Dragon Peak -->
      <path d="M 70 232 Q 260 196 420 182 T 730 148 T 940 112" fill="none" stroke="#182a3d" stroke-width="7" stroke-linecap="round"/>
      <path class="sg-anim-dash" d="M 70 232 Q 260 196 420 182 T 730 148 T 940 112" fill="none" stroke="#e2ecf5" stroke-width="2" stroke-dasharray="10 8"/>

      <!-- Stage 1: Watchtower on Ridge -->
      <g transform="translate(190, 168)">
        <rect x="-14" y="0" width="28" height="38" fill="#182a3d"/>
        <rect x="-18" y="-6" width="36" height="8" fill="#243c54"/>
        ${beacon1 ? `<polygon class="sg-anim-flicker" points="0,-26 8,-8 -8,-8" fill="#c94a38"/>` : `<circle class="sg-anim-pulse-soft" cx="0" cy="-12" r="3.2" fill="#e2ecf5"/>`}
      </g>
      <!-- Stage 2: Mid Citadel Gatehouse -->
      <g transform="translate(540, 124)">
        <rect x="-26" y="0" width="52" height="44" fill="#182a3d"/>
        <path d="M-10 44 V24 A10 10 0 0 1 10 24 V44" fill="#dce6f0"/>
        <rect x="-32" y="-8" width="16" height="14" fill="#243c54"/>
        <rect x="16" y="-8" width="16" height="14" fill="#243c54"/>
        ${beacon2 ? `<polygon class="sg-anim-flicker" style="animation-delay:0.35s" points="0,-26 9,-6 -9,-6" fill="#c94a38"/>` : ""}
      </g>
      <!-- Stage 3: High Snow Dragon Peak Citadel -->
      <g transform="translate(900, 62)">
        <polygon points="0,0 32,38 -32,38" fill="#102030"/>
        <rect x="-22" y="34" width="44" height="36" fill="#182a3d"/>
        <polygon class="sg-anim-pulse-glow" points="0,12 10,28 0,36 -10,28" fill="${beaconBoss ? "#1e7a5f" : "#68a8db"}"/>
        ${beacon3 ? `<polygon class="sg-anim-flicker" style="animation-delay:0.7s" points="0,-20 7,-2 -7,-2" fill="#c94a38"/>` : ""}
      </g>

      <!-- Foreground crisp dark fjord cliff -->
      <polygon points="0,280 0,242 290,226 620,252 920,218 1100,236 1100,280" fill="#102030"/>
      <!-- Ambient looping Nordic snowfall -->
      <g>${snowFlakes}</g>
    </svg>`;
  }

  /**
   * CHẶNG 1 — DYNAMIC ALPINE WATCHTOWER PANORAMA (ADAPTS TO 1..10 TOWERS PER WALL SEGMENT!)
   * Supports arbitrary MCQ counts: 1..10 render evenly along the ridge; >10 auto-paginate into 10-tower wall segments.
   */
  function watchtowerPanoramaSvg(solvedFlags, currentTowerIdx, animState) {
    const total = Math.max(1, solvedFlags.length);
    const MAX_PER_SEGMENT = 10;
    const segIdx = Math.floor(Math.max(0, currentTowerIdx) / MAX_PER_SEGMENT);
    const startIdx = segIdx * MAX_PER_SEGMENT;
    const endIdx = Math.min(total, startIdx + MAX_PER_SEGMENT);
    const visibleCount = Math.max(1, endIdx - startIdx);

    const coords = Array.from({ length: visibleCount }, (_, localI) => {
      const t = visibleCount === 1 ? 0.5 : localI / (visibleCount - 1);
      return {
        globalIdx: startIdx + localI,
        x: Math.round(54 + t * 454),
        y: Math.round(318 - t * 194),
      };
    });

    const wallPoints =
      coords.length === 1
        ? `30,${coords[0].y + 26} ${coords[0].x},${coords[0].y + 18} 530,${coords[0].y + 10}`
        : coords.map((c) => `${c.x},${c.y + 18}`).join(" ");

    const towerW = visibleCount >= 9 ? 26 : 30;
    const halfW = Math.round(towerW / 2);

    const towersHtml = coords
      .map((c) => {
        const isLit = Boolean(solvedFlags[c.globalIdx]);
        const isCur = c.globalIdx === currentTowerIdx;
        const bodyFill = isLit ? "#102030" : isCur ? "#1e3750" : "#3a5066";
        const capFill = isLit ? "#1e7a5f" : isCur ? "#c94a38" : "#4d647a";
        return `
          <g class="fr-wt ${isCur ? "is-cur" : ""} ${isLit ? "is-lit" : ""}" transform="translate(${c.x}, ${c.y})">
            <rect x="${-halfW}" y="-12" width="${towerW}" height="36" rx="2" fill="${bodyFill}" stroke="#dce6f0" stroke-width="1.2"/>
            <rect x="${-halfW - 3}" y="-18" width="${towerW + 6}" height="8" rx="1" fill="${capFill}"/>
            <text x="0" y="10" text-anchor="middle" fill="#eef4fa" font-size="10.5" font-weight="800" font-family="JetBrains Mono, monospace">${c.globalIdx + 1}</text>
            ${
              isLit
                ? `<g class="fr-beacon-flame">
                    <polygon points="0,-42 9,-22 0,-18 -9,-22" fill="#c94a38"/>
                    <polygon points="0,-34 4.5,-22 0,-19 -4.5,-22" fill="#f6c667"/>
                  </g>`
                : isCur
                ? `<circle cx="0" cy="-29" r="5" fill="none" stroke="#c94a38" stroke-width="2"/>
                   <circle cx="0" cy="-29" r="2" fill="#c94a38"/>`
                : ""
            }
          </g>`;
      })
      .join("");

    const curC = coords.find((c) => c.globalIdx === currentTowerIdx) || coords[0];
    const segNote = total > MAX_PER_SEGMENT ? ` · ĐOẠN ${segIdx + 1}` : "";
    const bannerTxt =
      animState === "unlocked"
        ? `PHONG HỎA ĐÀI #${currentTowerIdx + 1} ĐÃ RỰC SÁNG`
        : animState === "jammed"
        ? `CHƯA MỞ ĐƯỢC THÁP #${currentTowerIdx + 1}`
        : `THÁP CANH #${currentTowerIdx + 1} / ${total}`;

    return `
    <div class="fr-scene-canvas is-${animState}">
      <div class="fr-scene-caption">
        <span class="fr-scene-k">CHẶNG I · ĐẠI TƯỜNG BĂNG${segNote}</span>
        <span class="fr-scene-v">${bannerTxt}</span>
      </div>
      <svg class="fr-scene-svg" viewBox="0 0 560 400" fill="none" aria-hidden="true">
        <rect width="560" height="400" fill="#dbe5ef"/>
        <g stroke="#b8c9da" stroke-width="1" stroke-dasharray="3 6">
          <line x1="0" y1="100" x2="560" y2="100"/>
          <line x1="0" y1="200" x2="560" y2="200"/>
          <line x1="0" y1="300" x2="560" y2="300"/>
        </g>
        <circle cx="96" cy="76" r="28" fill="#f5f9fc"/>
        <polygon points="0,400 0,250 130,152 240,210 385,96 560,54 560,400" fill="#bfd0e0"/>
        <polygon points="130,152 185,235 240,210" fill="#a7bccf"/>
        <polygon points="385,96 450,192 560,155 560,54" fill="#a7bccf"/>
        <polygon points="0,400 0,342 560,124 560,400" fill="#eef4f9" stroke="#9db2c6" stroke-width="1.5"/>
        <polygon points="0,400 0,378 560,215 560,400" fill="#182b3e"/>
        <polyline points="${wallPoints}" stroke="#102030" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
        <polyline points="${wallPoints}" stroke="#7f97ae" stroke-width="2" stroke-dasharray="8 6"/>
        <line x1="${curC.x}" y1="20" x2="${curC.x}" y2="${curC.y - 44}" stroke="#c94a38" stroke-opacity="0.35" stroke-width="1.2" stroke-dasharray="3 4"/>
        ${towersHtml}
      </svg>
    </div>`;
  }

  /**
   * CHẶNG 2 — FULL-HEIGHT MONUMENTAL FORTIFICATION GATEHOUSE & CHAIN-WINCH PORTCULLIS (SVG)
   */
  function fortressGatehouseSvg(draft, animState = "idle", matchCount = null, qNum = 1, totalInStage = 4) {
    const boltY = [152, 198, 244, 290];
    const labels = ["a", "b", "c", "d"];
    const statusCol =
      animState === "opening" || animState === "unlocked"
        ? "#1e7a5f"
        : animState === "jammed"
        ? "#c94a38"
        : "#102030";

    const boltsHtml = labels
      .map((lbl, idx) => {
        const val = draft[idx];
        const filled = val !== null && val !== undefined;
        const y = boltY[idx];
        const col = !filled
          ? "#5e7388"
          : animState === "opening" || animState === "unlocked"
          ? "#1e7a5f"
          : animState === "jammed"
          ? "#c94a38"
          : val
          ? "#1e7a5f"
          : "#c94a38";
        const tag = !filled ? "–" : val ? "Đ" : "S";

        return `
          <g class="fr-g-bolt">
            <rect x="130" y="${y - 8}" width="260" height="16" rx="2" fill="#1d2f42" stroke="${col}" stroke-width="2"/>
            <!-- Sliding horizontal locking pins -->
            <rect class="fr-pin-l" x="112" y="${y - 6}" width="32" height="12" rx="1.5" fill="${col}"/>
            <rect class="fr-pin-r" x="376" y="${y - 6}" width="32" height="12" rx="1.5" fill="${col}"/>
            <!-- Center inscribed plate -->
            <rect x="224" y="${y - 12}" width="72" height="24" rx="3" fill="#0f1d2b" stroke="${col}" stroke-width="1.8"/>
            <text x="246" y="${y + 4.5}" text-anchor="middle" fill="#9fb5ca" font-size="12" font-weight="700" font-family="JetBrains Mono, monospace">${lbl}:</text>
            <text x="272" y="${y + 5}" text-anchor="middle" fill="${filled ? "#ffffff" : "#5e7388"}" font-size="14" font-weight="800" font-family="Be Vietnam Pro, sans-serif">${tag}</text>
          </g>`;
      })
      .join("");

    const bannerTxt =
      animState === "opening" || animState === "unlocked"
        ? `CỔNG THÀNH #${qNum} ĐÃ KÉO MỞ`
        : animState === "pulling"
        ? "ĐANG QUAY TỜI KÉO XÍCH..."
        : animState === "jammed" && matchCount !== null
        ? `KẸT CHỐT · MỚI KHỚP ${matchCount}/4`
        : `CÀI CHỐT: ${draft.filter((v) => v !== null).length}/4`;

    return `
    <div class="fr-scene-canvas fr-gate-rig is-${animState}">
      <div class="fr-scene-caption">
        <span class="fr-scene-k">CHẶNG II · CỔNG THÀNH #${qNum}/${totalInStage}</span>
        <span class="fr-scene-v" style="color:${statusCol}">${bannerTxt}</span>
      </div>
      <svg class="fr-scene-svg" viewBox="0 0 520 400" fill="none" aria-hidden="true">
        <defs>
          <clipPath id="frBigGateClip">
            <path d="M140 364 V166 C140 88 380 88 380 166 V364 Z"/>
          </clipPath>
        </defs>

        <!-- Pale winter sky behind fortress battlements -->
        <rect width="520" height="400" fill="#dbe5ef"/>
        <!-- Snow mountains flanking the fortress -->
        <polygon points="0,400 0,160 95,95 160,170 160,400" fill="#bfd0e0"/>
        <polygon points="360,400 360,165 440,86 520,148 520,400" fill="#bfd0e0"/>

        <!-- Monumental Stone Fortress Facade -->
        <rect x="64" y="42" width="392" height="322" fill="#23374b" stroke="#102030" stroke-width="2.5"/>
        <!-- Top crenellations / battlements -->
        <path d="M64 42 V22 H112 V42 H164 V22 H218 V42 H302 V22 H356 V42 H408 V22 H456 V42" fill="#23374b" stroke="#102030" stroke-width="2.5"/>
        <!-- Left & Right Stone Masonry Lines -->
        <g stroke="#172737" stroke-width="1.5">
          <line x1="64" y1="110" x2="140" y2="110"/><line x1="64" y1="176" x2="140" y2="176"/>
          <line x1="64" y1="242" x2="140" y2="242"/><line x1="64" y1="308" x2="140" y2="308"/>
          <line x1="380" y1="110" x2="456" y2="110"/><line x1="380" y1="176" x2="456" y2="176"/>
          <line x1="380" y1="242" x2="456" y2="242"/><line x1="380" y1="308" x2="456" y2="308"/>
        </g>

        <!-- Dual Pulley Wheels at top of Gatehouse -->
        <g class="fr-pulley-l" transform="translate(178, 72)">
          <circle cx="0" cy="0" r="16" fill="#102030" stroke="#9fb5ca" stroke-width="2.5"/>
          <line x1="-12" y1="0" x2="12" y2="0" stroke="#9fb5ca" stroke-width="2"/>
          <line x1="0" y1="-12" x2="0" y2="12" stroke="#9fb5ca" stroke-width="2"/>
        </g>
        <g class="fr-pulley-r" transform="translate(342, 72)">
          <circle cx="0" cy="0" r="16" fill="#102030" stroke="#9fb5ca" stroke-width="2.5"/>
          <line x1="-12" y1="0" x2="12" y2="0" stroke="#9fb5ca" stroke-width="2"/>
          <line x1="0" y1="-12" x2="0" y2="12" stroke="#9fb5ca" stroke-width="2"/>
        </g>

        <!-- Recessed Citadel Tunnel + Sliding Portcullis -->
        <g clip-path="url(#frBigGateClip)">
          <rect x="140" y="88" width="240" height="276" fill="#0d1924"/>
          <!-- Deep snow-lit inner courtyard visible when portcullis lifts! -->
          <path d="M196 364 V206 C196 154 324 154 324 206 V364 Z" fill="#dbe5ef"/>
          <polygon points="196,364 324,364 380,364 324,316 196,316 140,364" fill="#c2d2e2"/>
          <!-- Inner citadel spire silhouette -->
          <polygon points="260,174 282,220 238,220" fill="#1e7a5f"/>
          <rect x="248" y="220" width="24" height="96" fill="#182a3d"/>

          <!-- HEAVY SLIDING IRON PORTCULLIS GRATE -->
          <g class="fr-portcullis-grate">
            <rect x="140" y="88" width="240" height="276" fill="#162433" fill-opacity="0.96"/>
            <!-- Heavy vertical steel bars -->
            <g stroke="#3d556e" stroke-width="6">
              <line x1="176" y1="88" x2="176" y2="364"/>
              <line x1="218" y1="88" x2="218" y2="364"/>
              <line x1="260" y1="88" x2="260" y2="364"/>
              <line x1="302" y1="88" x2="302" y2="364"/>
              <line x1="344" y1="88" x2="344" y2="364"/>
            </g>
            <!-- Iron bottom spikes -->
            <polygon points="170,352 176,368 182,352 212,352 218,368 224,352 254,352 260,368 266,352 296,352 302,368 308,352 338,352 344,368 350,352" fill="#6f879e"/>
            <!-- 4 Interactive Cross-Bolt Locks -->
            ${boltsHtml}
          </g>
        </g>

        <!-- Stone arch rim -->
        <path d="M140 364 V166 C140 88 380 88 380 166 V364" stroke="${statusCol}" stroke-width="4" fill="none"/>
        <!-- Snow ground foreground -->
        <rect x="0" y="364" width="520" height="36" fill="#eef4f9"/>
        <line x1="0" y1="364" x2="520" y2="364" stroke="#102030" stroke-width="3"/>
      </svg>
    </div>`;
  }

  /**
   * CHẶNG 3 — FULL-HEIGHT ICE CAVERN & GEOMETRIC SNOW DRAGON BOSS ARENA (SVG)
   */
  function dragonArenaSvg(armorLeft, totalArmor, codeValue, animState = "idle", missVariant = 0) {
    const shown = (codeValue || "").trim() || "----";
    const statusCol =
      animState === "shatter" || animState === "defeated"
        ? "#1e7a5f"
        : animState === "ricochet"
        ? "#c94a38"
        : "#102030";

    const segs = Array.from({ length: totalArmor }, (_, i) => {
      const intact = i < armorLeft;
      return `<span class="fr-hp-seg ${intact ? "is-on" : ""}"></span>`;
    }).join("");

    const bannerTxt =
      armorLeft <= 0
        ? "RỒNG TUYẾT ĐÃ BẠI · HẢI ĐĂNG BỪNG SÁNG"
        : animState === "firing"
        ? "ĐANG PHÓNG LAO TỌA ĐỘ..."
        : animState === "ricochet"
        ? "LỆCH TỌA ĐỘ · MŨI LAO BẬT NẢY"
        : animState === "shatter"
        ? `PHÁ VỠ 1 LỚP GIÁP · CÒN ${armorLeft}/${totalArmor}`
        : `GIÁP BĂNG RỒNG TUYẾT: ${armorLeft}/${totalArmor}`;

    return `
    <div class="fr-scene-canvas fr-boss-rig is-${animState} miss-v${missVariant}">
      <div class="fr-scene-caption">
        <span class="fr-scene-k">CHẶNG III · HANG RỒNG TUYẾT</span>
        <span class="fr-scene-v" style="color:${statusCol}">${bannerTxt}</span>
      </div>

      <div class="fr-hp-strip">
        <span class="fr-hp-lbl">GIÁP BĂNG</span>
        <div class="fr-hp-cells" style="grid-template-columns: repeat(${Math.max(1, totalArmor)}, 1fr)">${segs}</div>
      </div>

      <svg class="fr-scene-svg" viewBox="0 0 520 400" fill="none" aria-hidden="true">
        <!-- High-contrast Nordic Ice Cavern Backdrop -->
        <rect width="520" height="400" fill="#d8e3ee"/>
        <!-- Glacial Stalactites from Cavern Ceiling -->
        <polygon points="0,0 130,0 74,78 36,36 0,68" fill="#182b3e"/>
        <polygon points="380,0 520,0 520,72 468,38 424,84" fill="#182b3e"/>
        <!-- Jagged Ice Crags Background -->
        <polygon points="0,400 0,224 124,148 212,262 310,262 408,142 520,232 520,400" fill="#b4c7da"/>
        <polygon points="0,400 0,312 162,276 364,276 520,316 520,400" fill="#102030"/>

        <!-- GEOMETRIC SNOW DRAGON (Balanced size matching Stage 1 & 2 canvas) -->
        <g transform="translate(260, 168) scale(0.84) translate(-260, -150)">
        <g class="fr-dragon-body">
          <!-- Spread Angular Wings -->
          <polygon points="260,152 68,54 44,146 138,186" fill="#233a52" stroke="#102030" stroke-width="2"/>
          <polygon points="260,152 108,118 138,186" fill="#324f6d"/>
          <polygon points="260,152 452,54 476,146 382,186" fill="#233a52" stroke="#102030" stroke-width="2"/>
          <polygon points="260,152 412,118 382,186" fill="#324f6d"/>

          <!-- Crown Horns -->
          <polygon points="232,96 190,26 248,80" fill="#102030" stroke="#7ea2c4" stroke-width="1.5"/>
          <polygon points="288,96 330,26 272,80" fill="#102030" stroke="#7ea2c4" stroke-width="1.5"/>

          <!-- Faceted Dragon Skull -->
          <polygon points="260,64 316,112 296,192 260,222 224,192 204,112" fill="#182b3e" stroke="#102030" stroke-width="2.5"/>
          <polygon points="260,64 286,128 260,222 234,128" fill="#29445f"/>
          <!-- Eyes -->
          <polygon points="222,126 246,136 228,144" fill="${animState === "ricochet" ? "#c94a38" : armorLeft <= 0 ? "#53687d" : "#eef6fd"}"/>
          <polygon points="298,126 274,136 292,144" fill="${animState === "ricochet" ? "#c94a38" : armorLeft <= 0 ? "#53687d" : "#eef6fd"}"/>

          <!-- Hexagonal Ice Armor Core Displaying Live Code -->
          <g class="fr-dragon-shield">
            <polygon points="260,178 320,202 320,242 260,266 200,242 200,202" fill="#f4f8fc" stroke="${statusCol}" stroke-width="3"/>
            <text id="frBossCode" x="260" y="229" text-anchor="middle" fill="${statusCol}" font-size="22" font-weight="800" font-family="JetBrains Mono, monospace">${shown.slice(0, 8)}</text>
          </g>
        </g>

        <!-- Shattering Ice Shards on Hit -->
        <g class="fr-ice-shards">
          <polygon points="238,200 258,190 250,218" fill="#1e7a5f"/>
          <polygon points="274,204 298,194 288,224" fill="#102030"/>
          <polygon points="218,228 238,218 230,248" fill="#68a8db"/>
          <polygon points="282,232 304,224 294,252" fill="#1e7a5f"/>
        </g>
        </g>

        <!-- Heavy Siege Crossbow / Ballista at Bottom -->
        <g transform="translate(260, 352)">
          <!-- Bow arms -->
          <path d="M-70 8 Q 0 -22 70 8" fill="none" stroke="#9fb5ca" stroke-width="4.4" stroke-linecap="round"/>
          <!-- Bowstring -->
          <line x1="-66" y1="8" x2="0" y2="20" stroke="#eef4f9" stroke-width="1.6"/>
          <line x1="66" y1="8" x2="0" y2="20" stroke="#eef4f9" stroke-width="1.6"/>
          <!-- Base rail -->
          <rect x="-8" y="-12" width="16" height="42" rx="2" fill="#2c445c" stroke="#9fb5ca" stroke-width="1.5"/>
        </g>

        <!-- Launching Coordinate Bolt -->
        <g class="fr-bolt-projectile">
          <line x1="260" y1="364" x2="260" y2="308" stroke="#c94a38" stroke-width="4" stroke-linecap="round"/>
          <polygon points="260,296 251,314 269,314" fill="#c94a38"/>
        </g>
      </svg>
    </div>`;
  }

  return {
    icon,
    expeditionPanoramaSvg,
    watchtowerPanoramaSvg,
    fortressGatehouseSvg,
    dragonArenaSvg,
  };
})();
