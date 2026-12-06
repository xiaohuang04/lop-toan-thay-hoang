/**
 * Custom-drawn geometric monoline SVG icons & vector illustrations
 * matching "Lớp toán thầy Hoàng" (edu-exam-2025).
 * STRICT ZERO-EMOJI POLICY: Every icon and game illustration is pure custom SVG.
 */
window.LiveIcons = (function () {
  const PATHS = {
    play: '<polygon points="6 4 20 12 6 20 6 4"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2.5"/>',
    next: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    xCircle: '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
    bulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.74V16a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-1.26A7 7 0 0 0 12 2z"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/>',
    barChart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3z"/><path d="M20 14v3h-3"/><path d="M14 20h7"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    fullscreen: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
    radio: '<circle cx="12" cy="12" r="2.2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49"/><path d="M7.76 16.24a6 6 0 0 1 0-8.49"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/>',
    fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    refresh: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    externalLink: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    arrowUp: '<polyline points="18 15 12 9 6 15"/>',
    arrowDown: '<polyline points="6 9 12 15 18 9"/>',
    trendUp: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    trendDown: '<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
    note: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    award: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    moveVertical: '<polyline points="8 18 12 22 16 18"/><polyline points="8 6 12 2 16 6"/><line x1="12" y1="2" x2="12" y2="22"/>',
    handClick: '<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v6"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    alertCircle: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    graduation: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',

    // --- Custom Vector Icons for the 4 Game Modes (hand-crafted 24x24 paths) ---
    classicBolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    // Bomb Defusal: Electronic timer module with 3 top terminals & digital screen
    bombModule: '<rect x="3" y="6" width="18" height="15" rx="3"/><line x1="7" y1="3" x2="7" y2="6"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="17" y1="3" x2="17" y2="6"/><rect x="7" y="10" width="10" height="5" rx="1"/><line x1="7" y1="18" x2="11" y2="18"/><circle cx="16.5" cy="18" r="1"/>',
    // Wire Cutter Pliers
    wireCutter: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><line x1="8.1" y1="15.9" x2="19" y2="5"/><line x1="15.9" y1="15.9" x2="5" y2="5"/>',
    // Shield / Squad Armor
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    shieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>',
    // Math Impostor: Geometric incognito visor & radar hood
    impostorVisor: '<path d="M4 19v-2a8 8 0 0 1 16 0v2"/><rect x="6" y="10" width="12" height="4.5" rx="2.2"/><line x1="12" y1="3" x2="12" y2="5"/><circle cx="12" cy="2.5" r="1"/>',
    // Reactor Core
    reactor: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="9" stroke-dasharray="4 3"/><line x1="12" y1="3" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="21"/><line x1="3" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="21" y2="12"/>',
    // Radar Clue Sweep
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><line x1="12" y1="12" x2="18.3" y2="5.7"/><circle cx="15" cy="9" r="1"/>',
    // Vote Ballot
    voteBox: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    // Sabotage Warning Triangle
    sabotage: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    // Glass Bridge: Perspective 2-track glass tiles
    glassBridge: '<polygon points="6 3 18 3 21 21 3 21"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="5" y1="9" x2="19" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/>',
    // Debate / Megaphone / Discussion waves
    debate: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="13" y2="13"/>',
    // Hammer / Tempered glass test
    hammer: '<path d="M15 12l-8.5 8.5c-.83.83-2.17.83-3 0 0 0 0 0 0 0a2.12 2.12 0 0 1 0-3L12 9"/><path d="M17.64 15L22 10.64"/><path d="M20.91 11.7l-1.25-1.25c-.6-.6-.93-1.4-.93-2.25v-.86L16.01 4.6a5.56 5.56 0 0 0-3.94-1.64H9l.92.82A6.18 6.18 0 0 1 12 8.4v1.56l2 2h2.47l2.26 1.91"/>',
    // Push friend icon (Glass Bridge Pha 2)
    pushHand: '<path d="M4 12h11"/><polyline points="11 7 16 12 11 17"/><circle cx="19" cy="7" r="2.2"/><path d="M16.5 19v-2.2a2.5 2.5 0 0 1 2.5-2.5h1.5"/>',
    // Random Rescue Spin Wheel icon (Glass Bridge Mid-game)
    rescueWheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="3" x2="12" y2="9"/><line x1="12" y1="15" x2="12" y2="21"/><line x1="3" y1="12" x2="9" y2="12"/><line x1="15" y1="12" x2="21" y2="12"/>',
    // Treasure Chest mode icons
    treasureChest: '<path d="M3 10h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9z"/><path d="M3 10l2-5a2 2 0 0 1 1.85-1.25h10.3A2 2 0 0 1 19 5l2 5"/><rect x="10" y="9" width="4" height="5" rx="1"/>',
    magicCard: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><polygon points="12 7 15.5 12 12 17 8.5 12"/>',
    thiefMask: '<path d="M2 11c2-3 5-4 10-4s8 1 10 4c-1 4-4 6-7 6-1.5 0-2.5-.8-3-1.6-.5.8-1.5 1.6-3 1.6-3 0-6-2-7-6z"/><circle cx="8" cy="12" r="1.4"/><circle cx="16" cy="12" r="1.4"/>',
    swapArrows: '<polyline points="17 2 21 6 17 10"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 22 3 18 7 14"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    cursedMine: '<circle cx="12" cy="12" r="6"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/><line x1="4.9" y1="4.9" x2="7.7" y2="7.7"/><line x1="16.3" y1="16.3" x2="19.1" y2="19.1"/><line x1="19.1" y1="4.9" x2="16.3" y2="7.7"/><line x1="7.7" y1="16.3" x2="4.9" y2="19.1"/>',
    sparkles: '<path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z"/>',
  };

  function icon(name, size = 18, cls = "") {
    const p = PATHS[name] || PATHS.check;
    return `<svg class="lg-ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  }

  // Custom vector crack overlay for shattered Glass Bridge tiles
  function glassCrackSvg() {
    return `
      <svg class="glass-crack-svg" viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="96,68 42,18 14,26"/>
        <polyline points="96,68 154,16 186,32"/>
        <polyline points="96,68 168,94 192,122"/>
        <polyline points="96,68 58,118 22,130"/>
        <polyline points="96,68 108,128"/>
        <polyline points="68,42 88,24"/>
        <polyline points="128,42 146,56"/>
        <polygon points="88,60 108,58 104,78 84,74" fill="currentColor" fill-opacity="0.16"/>
      </svg>
    `;
  }

  // Custom vector shattered glass shard particles
  function glassShardsSvg() {
    return `
      <svg class="gb-shards-svg" viewBox="0 0 220 150" fill="none" aria-hidden="true">
        <polygon class="gb-shard s1" points="48,40 72,32 64,62" fill="#e0f2fe" stroke="#94a3b8" stroke-width="1.4"/>
        <polygon class="gb-shard s2" points="102,26 128,44 106,58" fill="#bae6fd" stroke="#64748b" stroke-width="1.4"/>
        <polygon class="gb-shard s3" points="146,36 176,48 152,70" fill="#e0f2fe" stroke="#94a3b8" stroke-width="1.4"/>
        <polygon class="gb-shard s4" points="64,78 96,72 82,108" fill="#f0f9ff" stroke="#94a3b8" stroke-width="1.4"/>
        <polygon class="gb-shard s5" points="118,68 152,82 130,112" fill="#bae6fd" stroke="#64748b" stroke-width="1.4"/>
        <polygon class="gb-shard s6" points="32,88 54,104 38,128" fill="#e0f2fe" stroke="#94a3b8" stroke-width="1.4"/>
        <polygon class="gb-shard s7" points="164,86 194,100 172,124" fill="#f0f9ff" stroke="#94a3b8" stroke-width="1.4"/>
      </svg>
    `;
  }

  // Custom vector Steel Impact Mallet for Glass Bridge sequential testing
  function steelHammerSvg() {
    return `
      <svg class="gb-hammer-svg" viewBox="0 0 110 92" fill="none" aria-hidden="true">
        <g>
          <!-- Handle -->
          <rect x="48" y="28" width="54" height="12" rx="6" transform="rotate(14 48 28)" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
          <rect x="74" y="34" width="24" height="10" rx="5" transform="rotate(14 74 34)" fill="#2563eb"/>
          <!-- Steel Mallet Head -->
          <rect x="18" y="10" width="34" height="50" rx="7" transform="rotate(14 18 10)" fill="#475569" stroke="#0f172a" stroke-width="2.5"/>
          <rect x="23" y="15" width="10" height="40" rx="3" transform="rotate(14 23 15)" fill="#94a3b8" fill-opacity="0.55"/>
          <!-- Striking Face -->
          <rect x="12" y="54" width="36" height="9" rx="3" transform="rotate(14 12 54)" fill="#f59e0b" stroke="#92400e" stroke-width="2"/>
        </g>
      </svg>
    `;
  }

  // Custom vector bomb wire graphic (intact or severed with spark gap)
  function wireSvg(hexColor, isCut = false) {
    if (!isCut) {
      return `
        <svg class="bomb-wire-svg" viewBox="0 0 260 36" fill="none" aria-hidden="true">
          <rect x="2" y="9" width="14" height="18" rx="3" fill="#334155"/>
          <rect x="244" y="9" width="14" height="18" rx="3" fill="#334155"/>
          <path d="M16 18 C 78 6, 182 30, 244 18" stroke="${hexColor}" stroke-width="8" stroke-linecap="round"/>
          <path d="M16 16 C 78 4, 182 28, 244 16" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `;
    }
    return `
      <svg class="bomb-wire-svg is-cut" viewBox="0 0 260 36" fill="none" aria-hidden="true">
        <rect x="2" y="9" width="14" height="18" rx="3" fill="#334155"/>
        <rect x="244" y="9" width="14" height="18" rx="3" fill="#334155"/>
        <path d="M16 18 C 52 10, 84 12, 108 25" stroke="${hexColor}" stroke-width="8" stroke-linecap="round"/>
        <path d="M152 11 C 180 24, 212 24, 244 18" stroke="${hexColor}" stroke-width="8" stroke-linecap="round"/>
        <line x1="124" y1="8" x2="136" y2="28" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="136" y1="8" x2="124" y2="28" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/>
      </svg>
    `;
  }

  // Color-coded initials avatar badge matching edu-exam-2025 (.u408-av style)
  const AVATAR_PALETTES = [
    { id: "blue", bg: "#dbeafe", fg: "#1d4ed8", border: "#93c5fd" },
    { id: "indigo", bg: "#e0e7ff", fg: "#4338ca", border: "#a5b4fc" },
    { id: "purple", bg: "#ede9fe", fg: "#6d28d9", border: "#c4b5fd" },
    { id: "teal", bg: "#ccfbf1", fg: "#0f766e", border: "#5eead4" },
    { id: "emerald", bg: "#d1fae5", fg: "#047857", border: "#6ee7b7" },
    { id: "amber", bg: "#fef3c7", fg: "#b45309", border: "#fcd34d" },
    { id: "rose", bg: "#ffe4e6", fg: "#be123c", border: "#fda4af" },
    { id: "sky", bg: "#e0f2fe", fg: "#0369a1", border: "#7dd3fc" },
  ];

  function initialsFromName(name) {
    const parts = String(name || "HS").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "HS";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function paletteFor(keyOrName) {
    const byId = AVATAR_PALETTES.find((p) => p.id === keyOrName);
    if (byId) return byId;
    let hash = 0;
    const s = String(keyOrName || "");
    for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
    return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
  }

  const PAWN_SOLID_COLORS = {
    blue: { main: "#2563eb", dark: "#1e3a8a", light: "#93c5fd" },
    indigo: { main: "#4f46e5", dark: "#312e81", light: "#a5b4fc" },
    purple: { main: "#7c3aed", dark: "#4c1d95", light: "#c4b5fd" },
    teal: { main: "#0d9488", dark: "#134e4a", light: "#5eead4" },
    emerald: { main: "#059669", dark: "#064e3b", light: "#6ee7b7" },
    amber: { main: "#d97706", dark: "#78350f", light: "#fcd34d" },
    rose: { main: "#e11d48", dark: "#881337", light: "#fda4af" },
    sky: { main: "#0284c7", dark: "#0c4a6e", light: "#7dd3fc" },
  };

  // Custom 3D Monopoly-style Pawn token (round head + flared conical body + 3D elliptical base)
  function monopolyPawnSvg(name, avatarId, width = 34) {
    const pal = paletteFor(avatarId || name);
    const col = PAWN_SOLID_COLORS[pal.id] || PAWN_SOLID_COLORS.blue;
    const txt = initialsFromName(name);
    const h = Math.round(width * 1.24);
    return `
      <svg class="gb-pawn-svg" width="${width}" height="${h}" viewBox="0 0 40 50" fill="none" aria-hidden="true">
        <!-- Cast shadow on glass -->
        <ellipse cx="20" cy="45" rx="15" ry="4" fill="#020617" fill-opacity="0.34"/>
        <!-- 3D Base Rim -->
        <ellipse cx="20" cy="42" rx="14" ry="4.8" fill="${col.dark}" stroke="#0f172a" stroke-width="1.6"/>
        <!-- Flared Bell Body -->
        <path d="M7 41 C8 29, 13 23, 15 19 L25 19 C27 23, 32 29, 33 41 C29 44.5, 11 44.5, 7 41 Z" fill="${col.main}" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
        <!-- Glossy Body Highlight -->
        <path d="M11 39 C12 30, 15 24, 16.5 20.5" stroke="${col.light}" stroke-width="2.4" stroke-linecap="round" stroke-opacity="0.72"/>
        <!-- Collar Ring -->
        <ellipse cx="20" cy="19" rx="6.2" ry="2.1" fill="${col.dark}" stroke="#0f172a" stroke-width="1.3"/>
        <!-- Spherical Head -->
        <circle cx="20" cy="11.5" r="7.5" fill="${col.main}" stroke="#0f172a" stroke-width="1.6"/>
        <circle cx="17.5" cy="9" r="2.3" fill="#ffffff" fill-opacity="0.65"/>
        <!-- Student Initials on Chest -->
        <text x="20" y="36.5" text-anchor="middle" fill="#ffffff" font-size="9.5" font-weight="800" font-family="Be Vietnam Pro, sans-serif">${txt}</text>
      </svg>
    `;
  }

  // Full-bleed illustrated Cliffside Canyon World Backdrop SVG for Glass Bridge
  function cliffCanyonBackdropSvg() {
    return `
      <svg class="gb-canyon-bg-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="gbSkyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0f172a"/>
            <stop offset="36%" stop-color="#1e293b"/>
            <stop offset="68%" stop-color="#334155"/>
            <stop offset="88%" stop-color="#7c2d12"/>
            <stop offset="100%" stop-color="#090d16"/>
          </linearGradient>
          <linearGradient id="gbMistGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f97316" stop-opacity="0.18"/>
            <stop offset="45%" stop-color="#38bdf8" stop-opacity="0.1"/>
            <stop offset="100%" stop-color="#020617" stop-opacity="0.95"/>
          </linearGradient>
          <linearGradient id="gbCliffLeft" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#334155"/>
            <stop offset="55%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#090d16"/>
          </linearGradient>
          <linearGradient id="gbCliffRight" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#334155"/>
            <stop offset="55%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#090d16"/>
          </linearGradient>
        </defs>

        <!-- Sky -->
        <rect width="1600" height="900" fill="url(#gbSkyGrad)"/>

        <!-- Distant Sunset Glow -->
        <circle cx="800" cy="520" r="260" fill="#fb923c" fill-opacity="0.16"/>
        <circle cx="800" cy="520" r="140" fill="#fde68a" fill-opacity="0.12"/>

        <!-- Distant Mountain Range 1 -->
        <polygon points="0,560 180,340 350,470 540,290 730,450 920,310 1120,460 1310,320 1490,440 1600,370 1600,900 0,900" fill="#1e293b" fill-opacity="0.78"/>
        <!-- Distant Mountain Range 2 -->
        <polygon points="0,620 240,430 430,560 650,390 830,545 1040,405 1240,555 1440,430 1600,520 1600,900 0,900" fill="#0f172a" fill-opacity="0.86"/>

        <!-- Canyon Chasm Mist -->
        <rect x="0" y="470" width="1600" height="430" fill="url(#gbMistGrad)"/>
        <ellipse cx="520" cy="720" rx="360" ry="48" fill="#cbd5e1" fill-opacity="0.06"/>
        <ellipse cx="1080" cy="760" rx="420" ry="56" fill="#cbd5e1" fill-opacity="0.06"/>

        <!-- Rugged Left Cliff Face -->
        <polygon points="0,240 95,265 155,360 140,465 215,515 190,635 235,760 210,900 0,900" fill="url(#gbCliffLeft)" stroke="#0f172a" stroke-width="3"/>
        <polygon points="0,505 215,515 182,548 0,540" fill="#475569"/>
        <polyline points="42,320 98,390 74,495 142,580 118,730" stroke="#64748b" stroke-width="2" stroke-opacity="0.4" fill="none"/>

        <!-- Rugged Right Cliff Face -->
        <polygon points="1600,230 1495,260 1440,365 1455,465 1385,515 1412,640 1368,765 1395,900 1600,900" fill="url(#gbCliffRight)" stroke="#0f172a" stroke-width="3"/>
        <polygon points="1600,505 1385,515 1418,548 1600,540" fill="#475569"/>
        <polyline points="1548,315 1495,395 1520,500 1458,590 1482,735" stroke="#64748b" stroke-width="2" stroke-opacity="0.4" fill="none"/>
      </svg>
    `;
  }

  // =========================================================================
  // MYSTICAL ANCIENT TREASURE VAULT — BACKDROP, 3D CHESTS & 6 TAROT CARDS
  // =========================================================================
  const TREASURE_CARDS = [
    {
      id: "bonus_gold",
      title: "Thẻ Thưởng Cổ Ngữ",
      rarity: "Phổ biến",
      rarityKey: "gold",
      tag: "+5 / +10 / +15 điểm",
      shortDesc: "Cộng thẳng điểm cổ ngữ vàng vào tổng điểm tích lũy của em.",
      detailDesc: "Mở ra cổ ngữ Đồng (+5đ), Bạc (+10đ) hoặc Hoàng Kim (+15đ) cộng trực tiếp vào bảng điểm!",
    },
    {
      id: "double_pts",
      title: "Thẻ Phép Nhân Đôi",
      rarity: "Khá",
      rarityKey: "emerald",
      tag: "x2 điểm câu này",
      shortDesc: "Nhân đôi điểm tốc độ vừa đạt được ở câu hiện tại (tối đa 40.0đ).",
      detailDesc: "Giải càng nhanh càng lời lớn: nhân đôi trọn vẹn số điểm tốc độ câu vừa trả lời đúng!",
    },
    {
      id: "shield",
      title: "Thẻ Khiên Huyền Bí",
      rarity: "Khá",
      rarityKey: "sapphire",
      tag: "Chặn 1 đòn lật kèo",
      shortDesc: "Tích trữ 1 lớp Khiên tự động chặn cướp điểm, hoán đổi hoặc hóa giải Thẻ Mìn thành +5đ!",
      detailDesc: "Bảo hộ tối thượng: tự động đỡ 1 lần bị cướp, bị hoán đổi, hoặc biến Thẻ Mìn thành +5.0 điểm!",
    },
    {
      id: "steal_top1",
      title: "Thẻ Đạo Chích Bóng Đêm",
      rarity: "Hiếm",
      rarityKey: "crimson",
      tag: "Cướp 20% điểm Top 1",
      shortDesc: "Hút 20% điểm của người đang Top 1 (câu cuối 15%). Nếu chính mình là Top 1 → +15.0đ!",
      detailDesc: "Ra tay từ bóng tối: cướp 20% điểm của hạng Nhất (15% ở câu cuối). Chính Top 1 bốc sẽ được +15đ Độc Tôn!",
    },
    {
      id: "swap_top",
      title: "Thẻ Hoán Đổi Định Mệnh",
      rarity: "Rất hiếm",
      rarityKey: "arcane",
      tag: "Tráo điểm với Top 5",
      shortDesc: "Tráo toàn bộ tổng điểm với 1 bạn ngẫu nhiên trong Top 5! (Tắt ở câu cuối).",
      detailDesc: "Cú lật kèo chấn động cả lớp: đổi sạch tổng điểm với 1 đối thủ trong Top 5. Tắt ở câu hỏi cuối cùng!",
    },
    {
      id: "cursed_mine",
      title: "Thẻ Mìn Nguyền Rủa",
      rarity: "Bẫy ma mị",
      rarityKey: "cursed",
      tag: "Mất điểm câu này",
      shortDesc: "Nổ làm mất điểm vừa kiếm ở câu này (không trừ âm điểm cũ; có Khiên sẽ hóa giải!).",
      detailDesc: "Cạm bẫy cổ đại: điểm câu vừa làm về 0, nhưng tổng điểm tích lũy trước đó vẫn được bảo toàn!",
    },
  ];

  function mysticVaultBackdropSvg() {
    return `
      <svg class="tc-vault-bg-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="tcVaultGlow" cx="50%" cy="38%" r="64%">
            <stop offset="0%" stop-color="#3b1d6e"/>
            <stop offset="38%" stop-color="#1e113a"/>
            <stop offset="76%" stop-color="#0d081d"/>
            <stop offset="100%" stop-color="#05030b"/>
          </radialGradient>
          <radialGradient id="tcTorchL" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.58"/>
            <stop offset="45%" stop-color="#d97706" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#d97706" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="tcCrystalGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#34d399" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="#34d399" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="tcFloorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1a1033" stop-opacity="0.88"/>
            <stop offset="100%" stop-color="#05030a" stop-opacity="0.98"/>
          </linearGradient>
        </defs>

        <!-- Obsidian Mystic Vault Cavern -->
        <rect width="1600" height="900" fill="url(#tcVaultGlow)"/>

        <!-- Ornate Stone Vault Arches -->
        <path d="M120 900 V310 Q800 -60 1480 310 V900" fill="none" stroke="#4c1d95" stroke-width="5" stroke-opacity="0.4"/>
        <path d="M260 900 V350 Q800 50 1340 350 V900" fill="none" stroke="#f59e0b" stroke-width="2" stroke-opacity="0.22" stroke-dasharray="10 8"/>
        <path d="M410 900 V400 Q800 170 1190 400 V900" fill="none" stroke="#7c3aed" stroke-width="2" stroke-opacity="0.28"/>

        <!-- Stone Pillars Left & Right -->
        <polygon points="0,0 175,0 145,900 0,900" fill="#0b0618" stroke="#2e1065" stroke-width="2"/>
        <polygon points="1600,0 1425,0 1455,900 1600,900" fill="#0b0618" stroke="#2e1065" stroke-width="2"/>
        <line x1="110" y1="0" x2="90" y2="900" stroke="#4c1d95" stroke-width="2" stroke-opacity="0.32"/>
        <line x1="1490" y1="0" x2="1510" y2="900" stroke="#4c1d95" stroke-width="2" stroke-opacity="0.32"/>

        <!-- Flickering Torch Halos -->
        <circle cx="195" cy="310" r="190" fill="url(#tcTorchL)"/>
        <circle cx="1405" cy="310" r="190" fill="url(#tcTorchL)"/>
        <!-- Torch Sconces -->
        <path d="M170 335 L205 335 L195 385 L180 385 Z" fill="#334155" stroke="#f59e0b" stroke-width="1.5"/>
        <path d="M188 282 C202 302, 206 322, 188 334 C170 322, 174 302, 188 282 Z" fill="#fbbf24"/>
        <path d="M188 298 C196 310, 198 322, 188 330 C178 322, 180 310, 188 298 Z" fill="#fef3c7"/>

        <path d="M1395 335 L1430 335 L1420 385 L1405 385 Z" fill="#334155" stroke="#f59e0b" stroke-width="1.5"/>
        <path d="M1412 282 C1426 302, 1430 322, 1412 334 C1394 322, 1398 302, 1412 282 Z" fill="#fbbf24"/>
        <path d="M1412 298 C1420 310, 1422 322, 1412 330 C1402 322, 1404 310, 1412 298 Z" fill="#fef3c7"/>

        <!-- Vault Floor & Arcane Geometric Seal -->
        <polygon points="0,635 1600,635 1600,900 0,900" fill="url(#tcFloorGrad)"/>
        <line x1="0" y1="635" x2="1600" y2="635" stroke="#a855f7" stroke-width="2" stroke-opacity="0.32"/>
        <ellipse cx="800" cy="760" rx="520" ry="96" fill="none" stroke="#f59e0b" stroke-width="2" stroke-opacity="0.28"/>
        <ellipse cx="800" cy="760" rx="390" ry="68" fill="none" stroke="#a855f7" stroke-width="1.6" stroke-opacity="0.34" stroke-dasharray="14 10"/>
        <polygon points="800,680 1090,760 800,840 510,760" fill="none" stroke="#fbbf24" stroke-width="1.5" stroke-opacity="0.24"/>

        <!-- Glowing Mystic Crystal Clusters -->
        <circle cx="290" cy="650" r="110" fill="url(#tcCrystalGlow)"/>
        <polygon points="260,685 278,595 296,685" fill="#10b981" fill-opacity="0.55" stroke="#6ee7b7" stroke-width="1.5"/>
        <polygon points="292,690 316,620 330,690" fill="#059669" fill-opacity="0.5" stroke="#34d399" stroke-width="1.4"/>

        <circle cx="1310" cy="650" r="110" fill="url(#tcCrystalGlow)"/>
        <polygon points="1305,685 1322,595 1340,685" fill="#10b981" fill-opacity="0.55" stroke="#6ee7b7" stroke-width="1.5"/>
        <polygon points="1272,690 1292,622 1308,690" fill="#059669" fill-opacity="0.5" stroke="#34d399" stroke-width="1.4"/>

        <!-- Floating Magic Dust Motes -->
        <circle cx="380" cy="210" r="3" fill="#fde68a" fill-opacity="0.72"/>
        <circle cx="540" cy="145" r="2.5" fill="#c4b5fd" fill-opacity="0.65"/>
        <circle cx="710" cy="260" r="2" fill="#fbbf24" fill-opacity="0.6"/>
        <circle cx="920" cy="180" r="3.2" fill="#fde68a" fill-opacity="0.7"/>
        <circle cx="1140" cy="240" r="2.5" fill="#6ee7b7" fill-opacity="0.62"/>
        <circle cx="1260" cy="150" r="2.2" fill="#fbbf24" fill-opacity="0.65"/>
        <circle cx="460" cy="480" r="2.5" fill="#fbbf24" fill-opacity="0.5"/>
        <circle cx="1110" cy="460" r="2.8" fill="#c4b5fd" fill-opacity="0.55"/>
      </svg>
    `;
  }

  function mysticCardArtSvg(cardId, tier = "") {
    if (cardId === "bonus_gold") {
      const accent = tier === "gold" ? "#fbbf24" : tier === "silver" ? "#e2e8f0" : "#f59e0b";
      const valText = tier === "gold" ? "+15" : tier === "silver" ? "+10" : "+5";
      return `
        <svg class="tc-card-art-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="46" stroke="${accent}" stroke-width="2" stroke-dasharray="6 5" stroke-opacity="0.6"/>
          <polygon points="60,16 96,60 60,104 24,60" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-width="2.5"/>
          <circle cx="60" cy="60" r="28" fill="#1e1b4b" stroke="${accent}" stroke-width="2.6"/>
          <text x="60" y="67" text-anchor="middle" fill="${accent}" font-size="22" font-weight="800" font-family="JetBrains Mono, monospace">${valText}</text>
        </svg>
      `;
    }
    if (cardId === "double_pts") {
      return `
        <svg class="tc-card-art-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="46" stroke="#34d399" stroke-width="2" stroke-opacity="0.5"/>
          <path d="M36 22 H84 L64 58 L84 98 H36 L56 58 Z" fill="#10b981" fill-opacity="0.2" stroke="#6ee7b7" stroke-width="2.5" stroke-linejoin="round"/>
          <circle cx="60" cy="60" r="24" fill="#064e3b" stroke="#fbbf24" stroke-width="2.6"/>
          <text x="60" y="68" text-anchor="middle" fill="#fde68a" font-size="24" font-weight="800" font-family="JetBrains Mono, monospace">x2</text>
        </svg>
      `;
    }
    if (cardId === "shield") {
      return `
        <svg class="tc-card-art-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="46" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="5 5" stroke-opacity="0.55"/>
          <path d="M60 16 L96 32 V58 C96 84 79 98 60 106 C41 98 24 84 24 58 V32 Z" fill="#0284c7" fill-opacity="0.26" stroke="#7dd3fc" stroke-width="3" stroke-linejoin="round"/>
          <path d="M60 28 L84 39 V58 C84 75 73 86 60 92 C47 86 36 75 36 58 V39 Z" fill="#0c4a6e" stroke="#38bdf8" stroke-width="2"/>
          <polyline points="47,60 56,70 75,49" stroke="#e0f2fe" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;
    }
    if (cardId === "steal_top1") {
      return `
        <svg class="tc-card-art-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="46" stroke="#fb7185" stroke-width="2" stroke-opacity="0.45"/>
          <path d="M26 92 L92 26" stroke="#fda4af" stroke-width="3" stroke-linecap="round"/>
          <path d="M94 92 L28 26" stroke="#fda4af" stroke-width="3" stroke-linecap="round"/>
          <path d="M18 54 C28 38, 44 34, 60 34 C76 34, 92 38, 102 54 C96 74, 82 82, 68 82 C64 82, 62 77, 60 72 C58 77, 56 82, 52 82 C38 82, 24 74, 18 54 Z" fill="#4c0519" stroke="#fb7185" stroke-width="2.8"/>
          <ellipse cx="43" cy="56" rx="8" ry="4.5" fill="#fecdd3"/>
          <ellipse cx="77" cy="56" rx="8" ry="4.5" fill="#fecdd3"/>
        </svg>
      `;
    }
    if (cardId === "swap_top") {
      return `
        <svg class="tc-card-art-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="46" stroke="#c084fc" stroke-width="2" stroke-dasharray="8 6" stroke-opacity="0.65"/>
          <circle cx="42" cy="48" r="18" fill="#581c87" fill-opacity="0.55" stroke="#e9d5ff" stroke-width="2.4"/>
          <circle cx="78" cy="72" r="18" fill="#312e81" fill-opacity="0.55" stroke="#a5b4fc" stroke-width="2.4"/>
          <path d="M36 32 C54 16, 84 22, 92 44" stroke="#f0abfc" stroke-width="3.2" stroke-linecap="round"/>
          <polyline points="84,41 92,45 96,36" stroke="#f0abfc" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M84 88 C66 104, 36 98, 28 76" stroke="#a5b4fc" stroke-width="3.2" stroke-linecap="round"/>
          <polyline points="36,79 28,75 24,84" stroke="#a5b4fc" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;
    }
    // cursed_mine
    return `
      <svg class="tc-card-art-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <circle cx="60" cy="60" r="46" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 5" stroke-opacity="0.6"/>
        <line x1="60" y1="14" x2="60" y2="106" stroke="#f87171" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="14" y1="60" x2="106" y2="60" stroke="#f87171" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="28" y1="28" x2="92" y2="92" stroke="#f87171" stroke-width="3" stroke-linecap="round"/>
        <line x1="92" y1="28" x2="28" y2="92" stroke="#f87171" stroke-width="3" stroke-linecap="round"/>
        <circle cx="60" cy="60" r="28" fill="#180710" stroke="#ef4444" stroke-width="3.2"/>
        <polygon points="60,41 74,72 46,72" fill="#ef4444" fill-opacity="0.28" stroke="#fca5a5" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="60" y1="50" x2="60" y2="61" stroke="#fff1f2" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="60" cy="66.5" r="1.8" fill="#fff1f2"/>
      </svg>
    `;
  }

  function renderMysticCardHtml(cardData, opts = {}) {
    const meta = TREASURE_CARDS.find((c) => c.id === cardData.id) || TREASURE_CARDS[0];
    const rarityCls = `rarity-${meta.rarityKey}`;
    const sizeCls = opts.compact ? "is-compact" : opts.showcase ? "is-showcase" : "";
    const tagTxt = cardData.badgeText || cardData.tag || meta.tag;
    const descTxt = cardData.resultText || cardData.detailDesc || meta.shortDesc;
    const tier = cardData.tier || (cardData.bonus >= 15 ? "gold" : cardData.bonus >= 10 ? "silver" : "bronze");

    return `
      <article class="tc-mystic-card ${rarityCls} ${sizeCls}">
        <div class="tc-card-filigree" aria-hidden="true"></div>
        <div class="tc-card-top">
          <span class="tc-card-rarity">${meta.rarity}</span>
          <span class="tc-card-tag">${tagTxt}</span>
        </div>
        <div class="tc-card-emblem-wrap">
          ${mysticCardArtSvg(meta.id, tier)}
        </div>
        <div class="tc-card-title">${cardData.title || meta.title}</div>
        <div class="tc-card-desc">${descTxt}</div>
      </article>
    `;
  }

  // Multi-layer 3D Treasure Chest (hinged lid flips backward in 3D + glowing interior beam!)
  function treasureChest3dHtml(chestIdx, variant = "gold", opts = {}) {
    const labels = { gold: "Rương Hoàng Kim", violet: "Rương Ma Pháp", emerald: "Rương Cổ Ngọc" };
    const stateCls = opts.isOpen ? "is-open" : opts.isOpening ? "is-shaking" : opts.isDimmed ? "is-dimmed" : "";
    const interactiveAttr = opts.interactive ? `data-open-chest="${chestIdx}" role="button" tabindex="0"` : "";
    return `
      <div class="tc-chest-3d variant-${variant} ${stateCls} ${opts.interactive ? "is-clickable" : ""}" ${interactiveAttr}>
        <div class="tc-chest-halo" aria-hidden="true"></div>
        <div class="tc-chest-beam" aria-hidden="true"></div>
        <div class="tc-chest-sparks" aria-hidden="true">
          <span class="tc-spark sp1"></span>
          <span class="tc-spark sp2"></span>
          <span class="tc-spark sp3"></span>
          <span class="tc-spark sp4"></span>
        </div>
        <div class="tc-chest-stage">
          <!-- Hinged 3D Arched Chest Lid -->
          <div class="tc-chest-lid-wrap">
            <svg class="tc-chest-lid-svg" viewBox="0 0 180 68" fill="none" aria-hidden="true">
              <path d="M14 64 L22 18 Q90 -6 158 18 L166 64 Z" class="tc-wood-lid" stroke-width="3"/>
              <path d="M22 18 Q90 -4 158 18" class="tc-metal-trim" stroke-width="4" fill="none"/>
              <rect x="44" y="10" width="12" height="54" rx="2" class="tc-metal-band"/>
              <rect x="124" y="10" width="12" height="54" rx="2" class="tc-metal-band"/>
              <rect x="10" y="56" width="160" height="10" rx="3" class="tc-metal-band"/>
              <polygon points="90,22 102,38 90,54 78,38" class="tc-gem-sigil"/>
            </svg>
          </div>
          <!-- Glowing Chest Interior Cavity (visible when lid opens) -->
          <div class="tc-chest-cavity" aria-hidden="true"></div>
          <!-- Chest Base Body -->
          <div class="tc-chest-body-wrap">
            <svg class="tc-chest-body-svg" viewBox="0 0 180 86" fill="none" aria-hidden="true">
              <path d="M14 4 H166 L158 76 Q156 82 148 82 H32 Q24 82 22 76 Z" class="tc-wood-body" stroke-width="3"/>
              <rect x="44" y="4" width="12" height="78" class="tc-metal-band"/>
              <rect x="124" y="4" width="12" height="78" class="tc-metal-band"/>
              <rect x="12" y="2" width="156" height="10" rx="3" class="tc-metal-band"/>
              <!-- Ornate Lockplate -->
              <rect x="75" y="10" width="30" height="34" rx="6" class="tc-lock-plate" stroke-width="2.2"/>
              <circle cx="90" cy="24" r="4.5" fill="#090414"/>
              <path d="M88 26 L92 26 L93 36 L87 36 Z" fill="#090414"/>
            </svg>
          </div>
        </div>
        ${opts.hideLabel ? "" : `<div class="tc-chest-label">${opts.label || labels[variant] || `Rương #${chestIdx + 1}`}</div>`}
      </div>
    `;
  }

  function avatarBadge(name, avatarId, size = 28) {
    const pal = paletteFor(avatarId || name);
    const txt = initialsFromName(name);
    const fs = Math.max(10, Math.round(size * 0.4));
    return `<span class="lg-avatar" style="width:${size}px;height:${size}px;font-size:${fs}px;background:${pal.bg};color:${pal.fg};border-color:${pal.border};">${txt}</span>`;
  }

  const GAME_MODES = {
    classic: {
      id: "classic",
      title: "Đấu Trường Tốc Độ",
      badge: "Cổ điển 10–20đ",
      icon: "classicBolt",
      accent: "blue",
      desc: "Mỗi học sinh tự giải trên điện thoại, tính điểm tốc độ 10.0–20.0 và bục vinh danh Top 3.",
    },
    bomb_defusal: {
      id: "bomb_defusal",
      title: "Gỡ Bom Mảnh Ghép",
      badge: "Phối hợp nhóm 4",
      icon: "bombModule",
      accent: "amber",
      desc: "Chia đội 4 người: mỗi máy chỉ giữ Đề bài, Mã dây màu hoặc Kìm cắt dây — buộc cả nhóm chụm đầu giải mã!",
    },
    math_impostor: {
      id: "math_impostor",
      title: "Ma Sói Toán Học",
      badge: "Suy luận & Phá hoại",
      icon: "impostorVisor",
      accent: "purple",
      desc: "Mật vụ bí mật trà trộn phá lò phản ứng Toán học. Cả lớp vừa giải đề vừa soi manh mối để bỏ phiếu trục xuất!",
    },
    glass_bridge: {
      id: "glass_bridge",
      title: "Cầu Kính Sinh Tử",
      badge: "Sinh tồn & Đẩy bạn",
      icon: "glassBridge",
      accent: "teal",
      desc: "Pha 1 chọn kín → Pha 2 tranh luận, tự nhảy ô & đẩy bạn (1 lần/trận) → Pha 3 búa gõ thử vỡ từng ô kính + Vòng Quay Hồi Sinh!",
    },
    treasure_chest: {
      id: "treasure_chest",
      title: "Rương Kho Báu Lật Kèo",
      badge: "Mở Rương 3D • Thẻ Ma Mị",
      icon: "treasureChest",
      accent: "amber",
      desc: "Lớp đông ngồi tại chỗ: giải đúng để mở 1 trong 3 Rương 3D rút Thẻ bài ma mị (x2, Khiên, Cướp Top 1, Hoán Đổi, Mìn)!",
    },
  };

  return {
    icon,
    glassCrackSvg,
    glassShardsSvg,
    steelHammerSvg,
    monopolyPawnSvg,
    cliffCanyonBackdropSvg,
    mysticVaultBackdropSvg,
    mysticCardArtSvg,
    renderMysticCardHtml,
    treasureChest3dHtml,
    TREASURE_CARDS,
    wireSvg,
    avatarBadge,
    AVATAR_PALETTES,
    initialsFromName,
    GAME_MODES,
  };
})();
