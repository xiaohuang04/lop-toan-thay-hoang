/**
 * ARCHITECTURAL VECTOR MECHANISMS & MINIMALIST ICONS (ZERO EMOJIS, ZERO NEON AI GLOW)
 * Bí Mật Ngôi Đền Cổ Tự — Vỏ Game 1 (Editorial / Industrial Craft)
 */
window.TempleArt = (function () {
  const ICONS = {
    door: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V9a7 7 0 0 1 14 0v12"/><path d="M3 21h18"/><circle cx="15" cy="13.5" r="1" fill="currentColor"/></svg>`,
    stone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 15h16"/></svg>`,
    rune: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>`,
    vault: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="4"/><path d="M12 8v8M8 12h8"/></svg>`,
    trap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2.5 20h19L12 3z"/><path d="M12 10v4"/><circle cx="12" cy="17" r="0.8" fill="currentColor"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
    unlock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.9-1"/></svg>`,
    soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>`,
    soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.5 15a9 9 0 1 1-2.1-9.4L23 10"/></svg>`,
    arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
    rotate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.6-6.4"/><polyline points="21 3 21 9 15 9"/></svg>`,
    save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    relic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 19 9 12 22 5 9 12 2"/><line x1="5" y1="9" x2="19" y2="9"/><line x1="12" y1="2" x2="12" y2="22"/></svg>`,
  };

  function icon(name, size = 16, cls = "") {
    const svg = ICONS[name] || ICONS.relic;
    return `<span class="tp-ico ${cls}" style="width:${size}px;height:${size}px" aria-hidden="true">${svg}</span>`;
  }

  /**
   * Subtle Architectural Blueprint Grid Backdrop (Matte, Refined, Zero Cartoon Clutter)
   */
  function architecturalBackdropSvg() {
    return `
    <svg class="tp-backdrop-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern id="tpMicroGrid" width="64" height="64" patternUnits="userSpaceOnUse">
          <path d="M 64 0 L 0 0 0 64" fill="none" stroke="#ffffff" stroke-opacity="0.028" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="1600" height="900" fill="#111110"/>
      <rect width="1600" height="900" fill="url(#tpMicroGrid)"/>
      <!-- Architectural temple compass lines -->
      <g stroke="#c89b54" stroke-opacity="0.08" fill="none" stroke-width="1">
        <circle cx="800" cy="450" r="360"/>
        <circle cx="800" cy="450" r="520" stroke-dasharray="4 10"/>
        <line x1="800" y1="0" x2="800" y2="900"/>
        <line x1="0" y1="450" x2="1600" y2="450"/>
      </g>
    </svg>`;
  }

  /**
   * Architectural Medallion for Intro & Victory
   */
  function emblemSvg(unlocked = false) {
    const col = unlocked ? "#2f9e77" : "#c89b54";
    return `
    <svg class="tp-emblem-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle class="sg-anim-spin-rev" cx="60" cy="60" r="54" stroke="${col}" stroke-width="1.5" stroke-dasharray="14 6 3 6" stroke-opacity="0.5"/>
      <circle class="sg-anim-spin-slow" cx="60" cy="60" r="44" stroke="${col}" stroke-width="1.2" stroke-dasharray="3 5" stroke-opacity="0.6"/>
      <path d="M38 82 V55 C38 41 82 41 82 55 V82" stroke="${col}" stroke-width="2" fill="#191817"/>
      <line x1="30" y1="82" x2="90" y2="82" stroke="${col}" stroke-width="2"/>
      <g class="sg-anim-pulse-glow">
        <polygon points="60,48 70,62 60,76 50,62" fill="${col}" fill-opacity="0.24" stroke="${col}" stroke-width="1.6"/>
        <circle cx="60" cy="62" r="3" fill="${col}"/>
      </g>
      <circle class="sg-anim-spark" style="animation-delay:0s" cx="46" cy="70" r="1.4" fill="${col}"/>
      <circle class="sg-anim-spark" style="animation-delay:1.3s" cx="74" cy="72" r="1.3" fill="${col}"/>
      <circle class="sg-anim-spark" style="animation-delay:2.5s" cx="60" cy="54" r="1.2" fill="${col}"/>
    </svg>`;
  }

  /**
   * PHẦN I — STONE SLAB FRACTURE / ENGRAVED RUNE OVERLAY
   */
  function stoneSlabSvg(state) {
    if (state === "cracked") {
      return `
      <svg class="tp-slab-svg is-cracked" viewBox="0 0 360 110" preserveAspectRatio="none" aria-hidden="true">
        <path class="tp-crack-line" d="M185 0 L170 28 L194 52 L162 80 L176 110" fill="none" stroke="#d14d41" stroke-width="2.4" stroke-linecap="square"/>
        <path class="tp-crack-line" d="M170 28 L126 36 L104 20" fill="none" stroke="#d14d41" stroke-width="1.6" stroke-opacity="0.8"/>
        <path class="tp-crack-line" d="M194 52 L242 46 L272 64" fill="none" stroke="#d14d41" stroke-width="1.6" stroke-opacity="0.8"/>
        <path class="tp-crack-line" d="M162 80 L122 96" fill="none" stroke="#d14d41" stroke-width="1.4" stroke-opacity="0.65"/>
      </svg>`;
    }
    if (state === "safe") {
      return `
      <svg class="tp-slab-svg is-safe" viewBox="0 0 360 110" preserveAspectRatio="none" aria-hidden="true">
        <path d="M12 12 H32 M12 12 V28 M348 12 H328 M348 12 V28 M12 98 H32 M12 98 V82 M348 98 H328 M348 98 V82" stroke="#2f9e77" stroke-width="2.2" stroke-linecap="square"/>
      </svg>`;
    }
    return `
    <svg class="tp-slab-svg is-idle" viewBox="0 0 360 110" preserveAspectRatio="none" aria-hidden="true">
      <path d="M12 12 H24 M12 12 V22 M348 12 H336 M348 12 V22 M12 98 H24 M12 98 V88 M348 98 H336 M348 98 V88" stroke="#c89b54" stroke-opacity="0.28" stroke-width="1.4"/>
    </svg>`;
  }

  /**
   * PHẦN II — PRECISION ARCHITECTURAL ASTROLABE / RUNE WHEEL (4 QUADRANTS)
   */
  function runeWheelSvg(draft, animState = "idle", matchCount = null) {
    const slots = [
      { idx: 0, lbl: "a", cx: 140, cy: 52 },
      { idx: 1, lbl: "b", cx: 228, cy: 140 },
      { idx: 2, lbl: "c", cx: 140, cy: 228 },
      { idx: 3, lbl: "d", cx: 52, cy: 140 },
    ];

    const accent =
      animState === "unlocked"
        ? "#2f9e77"
        : animState === "jammed"
        ? "#d14d41"
        : "#c89b54";

    const slotHtml = slots
      .map((s) => {
        const val = draft[s.idx];
        const filled = val !== null && val !== undefined;
        let fill = "#141413";
        let stroke = "#3a3732";
        let glyphCol = "#6b665e";
        let glyph = "–";

        if (filled) {
          if (animState === "unlocked") {
            fill = "#16352a";
            stroke = "#2f9e77";
            glyphCol = "#a7f3d0";
          } else if (animState === "jammed") {
            fill = "#331917";
            stroke = "#d14d41";
            glyphCol = "#fca5a5";
          } else {
            fill = val ? "#162e26" : "#301a18";
            stroke = val ? "#2f9e77" : "#c75d52";
            glyphCol = val ? "#9ae6c9" : "#f5b5ae";
          }
          glyph = val ? "Đ" : "S";
        }

        return `
          <g transform="translate(${s.cx}, ${s.cy})">
            <rect x="-21" y="-21" width="42" height="42" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
            <text x="0" y="-5" text-anchor="middle" fill="#a8a296" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">${s.lbl}</text>
            <text x="0" y="13" text-anchor="middle" fill="${glyphCol}" font-size="15" font-weight="800" font-family="Be Vietnam Pro, sans-serif">${glyph}</text>
          </g>
        `;
      })
      .join("");

    const centerVal =
      animState === "unlocked"
        ? "4/4"
        : animState === "spinning"
        ? "···"
        : animState === "jammed" && matchCount !== null
        ? `${matchCount}/4`
        : `${draft.filter((v) => v !== null).length}/4`;

    const centerSub =
      animState === "unlocked"
        ? "KHỚP KHÓA"
        : animState === "spinning"
        ? "ĐANG XOAY"
        : animState === "jammed"
        ? "BỊ KẸT"
        : "CHỐT RÁP";

    return `
    <svg class="tp-rune-wheel is-${animState}" viewBox="0 0 280 280" fill="none" aria-hidden="true">
      <!-- Recessed stone socket -->
      <circle cx="140" cy="140" r="130" fill="#131312" stroke="#2c2a27" stroke-width="2"/>
      <!-- 4 fixed brass locking pins at cardinal points -->
      <g fill="${accent}">
        <rect x="137" y="4" width="6" height="14" rx="1"/>
        <rect x="262" y="137" width="14" height="6" rx="1"/>
        <rect x="137" y="262" width="6" height="14" rx="1"/>
        <rect x="4" y="137" width="14" height="6" rx="1"/>
      </g>

      <!-- Counter-rotating outer index ring -->
      <g class="tp-rw-outer-gear">
        <circle cx="140" cy="140" r="115" fill="#1a1917" stroke="${accent}" stroke-width="2" stroke-opacity="0.75"/>
        <circle cx="140" cy="140" r="107" fill="none" stroke="${accent}" stroke-width="1.2" stroke-dasharray="2 8" stroke-opacity="0.55"/>
      </g>

      <!-- Rotating main rotor with 4 slotted keys -->
      <g class="tp-rw-disc">
        <circle cx="140" cy="140" r="97" fill="#1f1e1c" stroke="${accent}" stroke-width="1.6"/>
        <line x1="140" y1="73" x2="140" y2="207" stroke="${accent}" stroke-opacity="0.3" stroke-width="2"/>
        <line x1="73" y1="140" x2="207" y2="140" stroke="${accent}" stroke-opacity="0.3" stroke-width="2"/>
        ${slotHtml}
      </g>

      <!-- Center spindle -->
      <circle cx="140" cy="140" r="32" fill="#141413" stroke="${accent}" stroke-width="2"/>
      <text x="140" y="139" text-anchor="middle" fill="#f3f0e6" font-size="16" font-weight="800" font-family="JetBrains Mono, monospace">${centerVal}</text>
      <text x="140" y="153" text-anchor="middle" fill="${accent}" font-size="8" font-weight="700" font-family="Be Vietnam Pro, sans-serif" letter-spacing="0.08em">${centerSub}</text>
    </svg>`;
  }

  /**
   * PHẦN III — REALISTIC ARCHITECTURAL 3D STEEL SAFE / VAULT DOOR
   * - Recessed heavy outer steel frame + 2 physical cylindrical brass hinges on left
   * - Real deep perspective dark steel vault chamber inside with illuminated brass relic cylinder
   * - Thick extruded 3D door leaf (front face + 18px machined steel thickness edge + back face)
   * - Smooth 3-stage CSS keyframe choreography: Handwheel spins -> 4 Steel Bolts retract -> Door swings open 108deg!
   */
  function vaultDoorHtml(codeValue, animState = "idle") {
    const shown = (codeValue || "").trim() || "----";
    const accent =
      animState === "unlocked"
        ? "#2f9e77"
        : animState === "jammed"
        ? "#d14d41"
        : "#c89b54";

    const statusText =
      animState === "unlocked"
        ? "ĐÃ MỞ CHỐT"
        : animState === "spinning"
        ? "ĐANG XOAY..."
        : animState === "jammed"
        ? "KẸT KHÓA"
        : "ĐÃ KHÓA";

    return `
    <div class="tp-safe-rig is-${animState}">
      <!-- Fixed Heavy Outer Steel Vault Frame -->
      <div class="tp-safe-outer-frame">
        <!-- Deep Perspective Interior Chamber (Visible when 3D door swings open) -->
        <div class="tp-safe-cavity">
          <svg class="tp-cavity-svg" viewBox="0 0 228 228" fill="none" aria-hidden="true">
            <!-- 3D Recessed Interior Steel Walls -->
            <rect width="228" height="228" fill="#0c0c0b"/>
            <!-- Back wall -->
            <rect x="34" y="34" width="160" height="160" fill="#151412" stroke="#2a2723" stroke-width="1.5"/>
            <!-- Perspective corner lines -->
            <line x1="0" y1="0" x2="34" y2="34" stroke="#2c2925" stroke-width="1.5"/>
            <line x1="228" y1="0" x2="194" y2="34" stroke="#2c2925" stroke-width="1.5"/>
            <line x1="0" y1="228" x2="34" y2="194" stroke="#2c2925" stroke-width="1.5"/>
            <line x1="228" y1="228" x2="194" y2="194" stroke="#2c2925" stroke-width="1.5"/>
            <!-- Interior steel shelf -->
            <polygon points="34,158 194,158 214,178 14,178" fill="#1d1b18" stroke="#35312b" stroke-width="1.2"/>
            <!-- Subtle warm spotlight cone from vault ceiling -->
            <polygon class="tp-cavity-beam" points="92,34 136,34 166,158 62,158" fill="#c89b54" fill-opacity="0.12"/>
            <!-- Physical Relic Artifact (Brass Geometric Octahedron on Pedestal) -->
            <g class="tp-cavity-artifact" transform="translate(114, 112)">
              <ellipse cx="0" cy="44" rx="34" ry="7" fill="#090908" opacity="0.8"/>
              <rect x="-26" y="34" width="52" height="10" rx="2" fill="#26231e" stroke="#c89b54" stroke-width="1.2"/>
              <polygon points="0,-32 24,2 0,32 -24,2" fill="#202b24" stroke="#c89b54" stroke-width="2"/>
              <polygon points="0,-32 24,2 0,6" fill="#2f9e77" fill-opacity="0.38"/>
              <polygon points="0,-32 -24,2 0,6" fill="#c89b54" fill-opacity="0.22"/>
              <line x1="-24" y1="2" x2="24" y2="2" stroke="#e5c88c" stroke-width="1.2"/>
              <line x1="0" y1="-32" x2="0" y2="32" stroke="#e5c88c" stroke-width="1.2" stroke-opacity="0.6"/>
            </g>
            <!-- Bolt receiver holes in right wall -->
            <rect x="210" y="64" width="8" height="20" rx="2" fill="#080807" stroke="#33302b"/>
            <rect x="210" y="144" width="8" height="20" rx="2" fill="#080807" stroke="#33302b"/>
          </svg>
        </div>

        <!-- 3D Thick Hinged Steel Door Assembly -->
        <div class="tp-safe-door-3d">
          <!-- Front Steel Face -->
          <div class="tp-safe-face-front">
            <svg class="tp-safe-door-svg" viewBox="0 0 228 228" fill="none" aria-hidden="true">
              <!-- Matte Brushed Gunmetal Door Plate -->
              <rect x="2" y="2" width="224" height="224" rx="10" fill="#1e1e1c" stroke="#3e3b36" stroke-width="2.5"/>
              <rect x="10" y="10" width="208" height="208" rx="6" fill="none" stroke="#2c2a26" stroke-width="1.2"/>

              <!-- Corner Hex Rivets -->
              <circle cx="20" cy="20" r="3" fill="#3a3732" stroke="#57524a" stroke-width="1"/>
              <circle cx="208" cy="20" r="3" fill="#3a3732" stroke="#57524a" stroke-width="1"/>
              <circle cx="20" cy="208" r="3" fill="#3a3732" stroke="#57524a" stroke-width="1"/>
              <circle cx="208" cy="208" r="3" fill="#3a3732" stroke="#57524a" stroke-width="1"/>

              <!-- 4 Heavy Retractable Steel Locking Bolts -->
              <g class="tp-safe-bolts-left">
                <rect x="-4" y="64" width="20" height="14" rx="2" fill="#8b8478" stroke="#111110" stroke-width="1.2"/>
                <rect x="-4" y="150" width="20" height="14" rx="2" fill="#8b8478" stroke="#111110" stroke-width="1.2"/>
              </g>
              <g class="tp-safe-bolts-right">
                <rect x="212" y="64" width="20" height="14" rx="2" fill="#8b8478" stroke="#111110" stroke-width="1.2"/>
                <rect x="212" y="150" width="20" height="14" rx="2" fill="#8b8478" stroke="#111110" stroke-width="1.2"/>
              </g>

              <!-- Minimalist Recessed Digital Code Display -->
              <rect x="44" y="22" width="140" height="32" rx="4" fill="#0d0d0c" stroke="${accent}" stroke-width="1.5"/>
              <text id="tpSafeLiveCode" x="114" y="43" text-anchor="middle" fill="${animState === "jammed" ? "#e87c72" : animState === "unlocked" ? "#6ee7b7" : "#ebe5d5"}" font-size="18" font-weight="700" font-family="JetBrains Mono, monospace" letter-spacing="0.14em">${shown.slice(0, 9)}</text>

              <!-- Status Indicator LED + Label -->
              <circle cx="82" cy="66" r="3.2" fill="${accent}"/>
              <text x="92" y="69.5" fill="${accent}" font-size="8.5" font-weight="700" font-family="JetBrains Mono, monospace" letter-spacing="0.08em">${statusText}</text>

              <!-- Recessed Wheel Housing + Precision 5-Spoke Handwheel -->
              <circle cx="114" cy="140" r="54" fill="#131312" stroke="#33302b" stroke-width="2"/>
              <g transform="translate(114, 140)">
                <g class="tp-safe-wheel">
                  <circle cx="0" cy="0" r="44" fill="none" stroke="#c89b54" stroke-width="5.5"/>
                  <circle cx="0" cy="0" r="35" fill="none" stroke="#47433c" stroke-width="1.2" stroke-dasharray="4 6"/>
                  <g stroke="#c89b54" stroke-width="5" stroke-linecap="round">
                    <line x1="0" y1="-41" x2="0" y2="0"/>
                    <line x1="39" y1="-13" x2="0" y2="0"/>
                    <line x1="24" y1="33" x2="0" y2="0"/>
                    <line x1="-24" y1="33" x2="0" y2="0"/>
                    <line x1="-39" y1="-13" x2="0" y2="0"/>
                  </g>
                  <!-- Center Brass Hub -->
                  <circle cx="0" cy="0" r="13" fill="#242320" stroke="#c89b54" stroke-width="3"/>
                  <circle cx="0" cy="0" r="4" fill="${accent}"/>
                </g>
              </g>
            </svg>
          </div>

          <!-- Real 3D Extruded Right Side Edge of Heavy Steel Door (18px thick!) -->
          <div class="tp-safe-face-edge">
            <span class="tp-edge-bolt b1"></span>
            <span class="tp-edge-bolt b2"></span>
          </div>

          <!-- Inner Back Steel Face -->
          <div class="tp-safe-face-back"></div>
        </div>

        <!-- Two Physical External Cylindrical Hinges on Left Edge -->
        <div class="tp-safe-hinge h-top"></div>
        <div class="tp-safe-hinge h-bot"></div>
      </div>
    </div>`;
  }

  return {
    icon,
    architecturalBackdropSvg,
    emblemSvg,
    stoneSlabSvg,
    runeWheelSvg,
    vaultDoorHtml,
  };
})();
