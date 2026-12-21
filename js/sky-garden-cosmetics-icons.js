/**
 * Custom illustrated SVG icons for every Sky Garden cosmetic, house, biome,
 * sky effect, decor item, and 3D companion pet.
 */

const COSMETIC_ICON_ART = {
  // --- 5 House Styles ---
  house_cottage: {
    bg: 'linear-gradient(135deg,#fff7ed,#fed7aa)',
    svg: `
      <path d="M9 21l11-9 11 9" fill="#d97757" stroke="#9a3412" stroke-width="1.6" stroke-linejoin="round"/>
      <rect x="12" y="20" width="16" height="12" rx="1.5" fill="#fef9ec" stroke="#92400e" stroke-width="1.5"/>
      <path d="M18 32v-6a2 2 0 0 1 4 0v6" fill="#9a4a1a"/>
      <rect x="13.5" y="23" width="3" height="3" rx=".6" fill="#fde047" stroke="#92400e" stroke-width="1"/>
      <rect x="23.5" y="23" width="3" height="3" rx=".6" fill="#fde047" stroke="#92400e" stroke-width="1"/>
      <circle cx="20" cy="16.5" r="1.8" fill="#fef08a" stroke="#92400e" stroke-width="1"/>
    `,
  },
  house_mushroom: {
    bg: 'linear-gradient(135deg,#fef2f2,#fecaca)',
    svg: `
      <path d="M8 22c0-7.5 5.4-12 12-12s12 4.5 12 12H8z" fill="#ef4444" stroke="#b91c1c" stroke-width="1.5"/>
      <circle cx="15" cy="15.5" r="2.2" fill="#fff"/>
      <circle cx="23.5" cy="14" r="1.8" fill="#fff"/>
      <circle cx="26" cy="19" r="1.5" fill="#fff"/>
      <path d="M13 22h14l1 10H12l1-10z" fill="#fef9ec" stroke="#92400e" stroke-width="1.5"/>
      <circle cx="20" cy="27.5" r="3" fill="#9a4a1a"/>
      <circle cx="21.2" cy="27.5" r=".7" fill="#fde047"/>
    `,
  },
  house_teahouse: {
    bg: 'linear-gradient(135deg,#fef2f2,#fee2e2)',
    svg: `
      <path d="M7 22l13-6 13 6H7z" fill="#334155"/>
      <path d="M11 16l9-5 9 5H11z" fill="#475569"/>
      <rect x="12" y="22" width="16" height="10" fill="#fef3c7" stroke="#b91c1c" stroke-width="1.6"/>
      <line x1="20" y1="22" x2="20" y2="32" stroke="#92400e" stroke-width="1.2"/>
      <line x1="12" y1="27" x2="28" y2="27" stroke="#92400e" stroke-width="1.2"/>
      <line x1="10" y1="32" x2="30" y2="32" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  house_greenhouse: {
    bg: 'linear-gradient(135deg,#e0f2fe,#bae6fd)',
    svg: `
      <path d="M10 21a10 10 0 0 1 20 0v11H10V21z" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.7"/>
      <path d="M20 11v21M10 21h20M14.5 13v19M25.5 13v19" stroke="#38bdf8" stroke-width="1.2"/>
      <circle cx="16.5" cy="27" r="2.6" fill="#f472b6"/>
      <circle cx="23.5" cy="27" r="2.6" fill="#4ade80"/>
      <circle cx="20" cy="23.5" r="2.4" fill="#fde047"/>
    `,
  },
  house_castle: {
    bg: 'linear-gradient(135deg,#eef2ff,#c7d2fe)',
    svg: `
      <rect x="10" y="18" width="5" height="14" fill="#f8fafc" stroke="#4f46e5" stroke-width="1.3"/>
      <rect x="25" y="18" width="5" height="14" fill="#f8fafc" stroke="#4f46e5" stroke-width="1.3"/>
      <rect x="15" y="19" width="10" height="13" fill="#fff" stroke="#4f46e5" stroke-width="1.3"/>
      <path d="M9 18l3.5-6 3.5 6H9zM24 18l3.5-6 3.5 6H24zM14.5 19L20 11l5.5 8h-11z" fill="#4f46e5"/>
      <path d="M20 11V7l4 1.8L20 10" fill="#fbbf24" stroke="#ca8a04" stroke-width=".9"/>
      <path d="M18 32v-5a2 2 0 0 1 4 0v5" fill="#9a4a1a"/>
    `,
  },
  house_villa: {
    bg: 'linear-gradient(135deg,#e0f2fe,#fef3c7)',
    svg: `
      <rect x="8" y="19" width="16" height="13" rx="1" fill="#ffffff" stroke="#0284c7" stroke-width="1.3"/>
      <rect x="24" y="15" width="7" height="17" rx="1" fill="#f8fafc" stroke="#0284c7" stroke-width="1.3"/>
      <path d="M6.5 19L16 12.5 25.5 19H6.5z" fill="#d97757" stroke="#9a3412" stroke-width="1.2"/>
      <path d="M23 15l4.5-4.5L32 15h-9z" fill="#d97757" stroke="#9a3412" stroke-width="1.2"/>
      <path d="M13 32v-5a3 3 0 0 1 6 0v5" fill="#9a4a1a"/>
      <rect x="10.5" y="21.5" width="3" height="3.2" rx=".5" fill="#fde047" stroke="#0284c7" stroke-width=".9"/>
      <rect x="18.5" y="21.5" width="3" height="3.2" rx=".5" fill="#fde047" stroke="#0284c7" stroke-width=".9"/>
      <rect x="26" y="18.5" width="3" height="3.8" rx=".5" fill="#fde047" stroke="#0284c7" stroke-width=".9"/>
      <line x1="8" y1="25.5" x2="24" y2="25.5" stroke="#334155" stroke-width="1.2"/>
    `,
  },
  house_windmill: {
    bg: 'linear-gradient(135deg,#fffbeb,#fde68a)',
    svg: `
      <path d="M14 32l2-15h8l2 15H14z" fill="#fef9ec" stroke="#92400e" stroke-width="1.5"/>
      <path d="M14.5 17L20 11l5.5 6h-11z" fill="#d97757" stroke="#9a3412" stroke-width="1.3"/>
      <line x1="11" y1="12" x2="29" y2="26" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>
      <line x1="29" y1="12" x2="11" y2="26" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>
      <rect x="10.5" y="10.5" width="4" height="2.4" rx=".5" transform="rotate(38 12.5 11.7)" fill="#fef08a" stroke="#b45309" stroke-width=".8"/>
      <rect x="25.5" y="25" width="4" height="2.4" rx=".5" transform="rotate(38 27.5 26.2)" fill="#fef08a" stroke="#b45309" stroke-width=".8"/>
      <circle cx="20" cy="19" r="2.2" fill="#b45309"/>
      <path d="M18.3 32v-4.5a1.7 1.7 0 0 1 3.4 0V32" fill="#78350f"/>
    `,
  },
  house_treehouse: {
    bg: 'linear-gradient(135deg,#ecfccb,#bef264)',
    svg: `
      <path d="M16 33c1-5 1-8 .5-11h7c-.5 3-.5 6 .5 11H16z" fill="#92400e"/>
      <circle cx="13" cy="16" r="5.5" fill="#16a34a"/>
      <circle cx="27" cy="16" r="5.5" fill="#15803d"/>
      <circle cx="20" cy="12" r="6" fill="#22c55e"/>
      <rect x="14" y="16" width="12" height="8" rx="1.2" fill="#fef3c7" stroke="#78350f" stroke-width="1.4"/>
      <path d="M13 17l7-5 7 5H13z" fill="#b45309"/>
      <rect x="18" y="18.5" width="4" height="3.5" rx=".6" fill="#fde047" stroke="#92400e" stroke-width="1"/>
      <line x1="23.5" y1="24" x2="23.5" y2="32" stroke="#d97706" stroke-width="1.4" stroke-dasharray="2 1.5"/>
    `,
  },
  house_observatory: {
    bg: 'linear-gradient(135deg,#e0f2fe,#c7d2fe)',
    svg: `
      <rect x="11" y="21" width="18" height="11" rx="1.5" fill="#f8fafc" stroke="#334155" stroke-width="1.5"/>
      <path d="M11 21a9 9 0 0 1 18 0H11z" fill="#0284c7" stroke="#1e3a8a" stroke-width="1.5"/>
      <line x1="22" y1="15" x2="31" y2="9" stroke="#f59e0b" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="31.5" cy="8.6" r="1.7" fill="#fef08a"/>
      <circle cx="15" cy="26" r="2" fill="#fde047" stroke="#334155" stroke-width="1"/>
      <circle cx="25" cy="26" r="2" fill="#fde047" stroke="#334155" stroke-width="1"/>
    `,
  },
  house_lighthouse: {
    bg: 'linear-gradient(135deg,#ffe4e6,#bae6fd)',
    svg: `
      <path d="M14.5 32l2.2-17h6.6l2.2 17h-11z" fill="#ffffff" stroke="#9f1239" stroke-width="1.4"/>
      <polygon points="15.8,24 24.2,24 24.8,28 15.2,28" fill="#e11d48"/>
      <polygon points="16.5,17.5 23.5,17.5 23.9,21 16.1,21" fill="#e11d48"/>
      <rect x="16" y="11" width="8" height="4.5" rx=".8" fill="#fef08a" stroke="#9f1239" stroke-width="1.3"/>
      <path d="M15 11L20 7l5 4H15z" fill="#be123c"/>
      <path d="M24 12.5L34 9.5v6L24 14z" fill="#fde047" opacity=".75"/>
    `,
  },

  // --- 8 Sign Frames ---
  frame_wood: {
    bg: 'linear-gradient(135deg,#fffbeb,#fde68a)',
    svg: `
      <rect x="7" y="13" width="26" height="14" rx="3" fill="#fef3c7" stroke="#92400e" stroke-width="2.2"/>
      <circle cx="11" cy="20" r="1.4" fill="#b45309"/>
      <circle cx="29" cy="20" r="1.4" fill="#b45309"/>
      <line x1="15" y1="20" x2="25" y2="20" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  frame_vine: {
    bg: 'linear-gradient(135deg,#dcfce7,#bbf7d0)',
    svg: `
      <path d="M8 27V17a12 10 0 0 1 24 0v10H8z" fill="#fef9ec" stroke="#78350f" stroke-width="2.2"/>
      <path d="M7 24c2-8 6-13 13-13s11 5 13 13" fill="none" stroke="#16a34a" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="11" cy="14" r="2.2" fill="#fb7185"/>
      <circle cx="29" cy="14" r="2.2" fill="#fb7185"/>
      <circle cx="20" cy="11" r="2.1" fill="#fde047"/>
      <line x1="14" y1="21.5" x2="26" y2="21.5" stroke="#166534" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  frame_crystal: {
    bg: 'linear-gradient(135deg,#ecfeff,#a5f3fc)',
    svg: `
      <polygon points="10,13 30,13 34,20 30,27 10,27 6,20" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
      <polygon points="8,14 11,9 13,15" fill="#38bdf8"/>
      <polygon points="32,14 29,9 27,15" fill="#818cf8"/>
      <line x1="14.5" y1="20" x2="25.5" y2="20" stroke="#0369a1" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  frame_scroll: {
    bg: 'linear-gradient(135deg,#fef2f2,#fde68a)',
    svg: `
      <rect x="9" y="13" width="22" height="14" fill="#fef3c7" stroke="#92400e" stroke-width="1.6"/>
      <rect x="6" y="10.5" width="3.5" height="19" rx="1.6" fill="#7f1d1d"/>
      <rect x="30.5" y="10.5" width="3.5" height="19" rx="1.6" fill="#7f1d1d"/>
      <line x1="7.7" y1="29.5" x2="7.7" y2="33" stroke="#dc2626" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="32.3" y1="29.5" x2="32.3" y2="33" stroke="#dc2626" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="14" y1="20" x2="26" y2="20" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  frame_sakura: {
    bg: 'linear-gradient(135deg,#fdf2f8,#fbcfe8)',
    svg: `
      <rect x="7" y="13.5" width="26" height="13.5" rx="3" fill="#fff1f2" stroke="#be185d" stroke-width="2.1"/>
      <circle cx="10" cy="14" r="3" fill="#f472b6"/>
      <circle cx="13.5" cy="12" r="2.2" fill="#f9a8d4"/>
      <circle cx="30" cy="26" r="2.8" fill="#f472b6"/>
      <circle cx="26.5" cy="27.5" r="2" fill="#f9a8d4"/>
      <line x1="14.5" y1="20.2" x2="25.5" y2="20.2" stroke="#9d174d" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  frame_neon: {
    bg: 'linear-gradient(135deg,#0f172a,#312e81)',
    svg: `
      <rect x="7" y="13" width="26" height="14" rx="3.5" fill="#0f172a" stroke="#22d3ee" stroke-width="2.3"/>
      <rect x="9.5" y="15.5" width="21" height="9" rx="2" fill="none" stroke="#f472b6" stroke-width="1.1"/>
      <line x1="14" y1="20" x2="26" y2="20" stroke="#67e8f9" stroke-width="2.2" stroke-linecap="round"/>
    `,
  },
  frame_cloud: {
    bg: 'linear-gradient(135deg,#e0f2fe,#fef9c3)',
    svg: `
      <path d="M11 26h18a5 5 0 0 0 1-9.9 6.5 6.5 0 0 0-12.4-2A4.8 4.8 0 0 0 11 26z" fill="#ffffff" stroke="#38bdf8" stroke-width="1.8"/>
      <ellipse cx="20" cy="9" rx="5.5" ry="1.6" fill="none" stroke="#f59e0b" stroke-width="1.6"/>
      <line x1="14.5" y1="21" x2="25.5" y2="21" stroke="#0284c7" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  frame_gold_mythic: {
    bg: 'linear-gradient(135deg,#1e1b4b,#78350f)',
    svg: `
      <path d="M5 17l5 2-2 5-4-2zM35 17l-5 2 2 5 4-2z" fill="#fbbf24"/>
      <path d="M10 14h20v11l-10 4-10-4V14z" fill="#1e1b4b" stroke="#f59e0b" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M14.5 14l2-4.5 3.5 3 3.5-3 2 4.5z" fill="#facc15" stroke="#b45309" stroke-width="1"/>
      <circle cx="20" cy="14" r="1.4" fill="#ef4444"/>
      <line x1="14.5" y1="21" x2="25.5" y2="21" stroke="#fde047" stroke-width="2" stroke-linecap="round"/>
    `,
  },

  // --- 5 Island Themes ---
  theme_meadow: {
    bg: 'linear-gradient(135deg,#dcfce7,#86efac)',
    svg: `
      <ellipse cx="20" cy="26" rx="13" ry="6" fill="#22c55e"/>
      <path d="M12 24c2-4 5-6 8-6s6 2 8 6" fill="#4ade80"/>
      <circle cx="14" cy="22" r="2" fill="#fde047"/>
      <circle cx="25" cy="21" r="1.8" fill="#fff"/>
      <circle cx="28" cy="12" r="3.5" fill="#facc15"/>
    `,
  },
  theme_sakura: {
    bg: 'linear-gradient(135deg,#fdf2f8,#fbcfe8)',
    svg: `
      <ellipse cx="20" cy="28" rx="12" ry="4.5" fill="#86efac"/>
      <circle cx="20" cy="18" r="5" fill="#f472b6"/>
      <circle cx="15" cy="16" r="4" fill="#f9a8d4"/>
      <circle cx="25" cy="16" r="4" fill="#f9a8d4"/>
      <circle cx="20" cy="13" r="4" fill="#fbcfe8"/>
      <rect x="18.6" y="21" width="2.8" height="7" rx="1" fill="#78350f"/>
    `,
  },
  theme_autumn: {
    bg: 'linear-gradient(135deg,#fffbeb,#fed7aa)',
    svg: `
      <path d="M20 9l2.4 5.2 5.4-1.2-3 4.8 4.2 3.2-5.4.8.6 5.2L20 24l-4.2 3 .6-5.2-5.4-.8 4.2-3.2-3-4.8 5.4 1.2z" fill="#ea580c" stroke="#c2410c" stroke-width="1.2" stroke-linejoin="round"/>
      <line x1="20" y1="24" x2="20" y2="32" stroke="#9a3412" stroke-width="2" stroke-linecap="round"/>
    `,
  },
  theme_snow: {
    bg: 'linear-gradient(135deg,#f0f9ff,#bae6fd)',
    svg: `
      <ellipse cx="20" cy="29" rx="12" ry="4" fill="#fff"/>
      <path d="M20 10l-6 9h3.5l-4.5 7h14l-4.5-7H26l-6-9z" fill="#0f766e"/>
      <path d="M20 10l-3 4.5h6L20 10z" fill="#fff"/>
      <circle cx="11" cy="13" r="1.4" fill="#fff"/>
      <circle cx="29" cy="16" r="1.6" fill="#fff"/>
      <circle cx="13" cy="21" r="1.2" fill="#fff"/>
    `,
  },
  theme_galaxy: {
    bg: 'linear-gradient(135deg,#1e1b4b,#4c1d95)',
    svg: `
      <circle cx="20" cy="20" r="8" fill="#8b5cf6"/>
      <ellipse cx="20" cy="20" rx="14" ry="4.2" transform="rotate(-20 20 20)" fill="none" stroke="#38bdf8" stroke-width="2.2"/>
      <circle cx="11" cy="12" r="1.5" fill="#fde047"/>
      <circle cx="30" cy="27" r="1.8" fill="#f472b6"/>
      <circle cx="28" cy="11" r="1.2" fill="#fff"/>
    `,
  },

  // --- Sky Effects ---
  sky_none: {
    bg: 'linear-gradient(135deg,#e0f2fe,#bfdbfe)',
    svg: `
      <circle cx="16" cy="16" r="5" fill="#facc15"/>
      <path d="M16 26h13a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6-1.5A3.5 3.5 0 0 0 16 26z" fill="#fff"/>
    `,
  },
  sky_rainbow: {
    bg: 'linear-gradient(135deg,#fdf2f8,#e0f2fe)',
    svg: `
      <path d="M8 28a12 12 0 0 1 24 0" fill="none" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M10.8 28a9.2 9.2 0 0 1 18.4 0" fill="none" stroke="#facc15" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M13.6 28a6.4 6.4 0 0 1 12.8 0" fill="none" stroke="#22c55e" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M16.4 28a3.6 3.6 0 0 1 7.2 0" fill="none" stroke="#3b82f6" stroke-width="2.2" stroke-linecap="round"/>
    `,
  },
  sky_aurora: {
    bg: 'linear-gradient(135deg,#0f172a,#1e1b4b)',
    svg: `
      <path d="M6 24c4-9 9-9 14-3s10 5 14-6" fill="none" stroke="#34d399" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M7 20c5-8 10-7 14-2s9 3 13-6" fill="none" stroke="#a855f7" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
      <circle cx="12" cy="11" r="1.2" fill="#fff"/>
      <circle cx="28" cy="27" r="1.4" fill="#fde047"/>
    `,
  },

  // --- 6 Decor Items ---
  decor_swing: {
    bg: 'linear-gradient(135deg,#f5f3ff,#e9d5ff)',
    svg: `
      <path d="M11 31l4-20h10l4 20" fill="none" stroke="#78350f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="15" cy="11" r="2" fill="#f472b6"/>
      <circle cx="25" cy="11" r="2" fill="#f472b6"/>
      <line x1="17" y1="11" x2="17" y2="25" stroke="#b45309" stroke-width="1.3"/>
      <line x1="23" y1="11" x2="23" y2="25" stroke="#b45309" stroke-width="1.3"/>
      <rect x="15" y="24.5" width="10" height="3" rx="1.2" fill="#9a4a1a"/>
    `,
  },
  decor_campfire: {
    bg: 'linear-gradient(135deg,#fff7ed,#fed7aa)',
    svg: `
      <path d="M20 9c3.5 4.2 6 7.5 6 11.5a6 6 0 0 1-12 0c0-3 1.5-5.5 3-7.5.5 2 1.8 2.5 2.5 1.5C19.5 12.5 19.5 10.5 20 9z" fill="#f97316"/>
      <path d="M20 15.5c2 2.2 3 4 3 5.8a3 3 0 0 1-6 0c0-1.8 1-3.6 3-5.8z" fill="#fde047"/>
      <line x1="11" y1="29" x2="29" y2="25" stroke="#78350f" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="11" y1="25" x2="29" y2="29" stroke="#92400e" stroke-width="2.8" stroke-linecap="round"/>
    `,
  },
  decor_koi_pond: {
    bg: 'linear-gradient(135deg,#e0f2fe,#a5f3fc)',
    svg: `
      <ellipse cx="20" cy="22" rx="13" ry="8.5" fill="#0ea5e9" stroke="#64748b" stroke-width="2"/>
      <circle cx="14" cy="20" r="3" fill="#22c55e"/>
      <circle cx="14" cy="19.5" r="1.4" fill="#f472b6"/>
      <path d="M21 24c2.5-2 5.5-2 7-1-1.5 2-4.5 2.8-7 1z" fill="#fb923c"/>
      <path d="M18 17c2-1.5 4.5-1.5 6-.5-1.2 1.8-3.5 2-6 .5z" fill="#fff"/>
    `,
  },
  decor_telescope_deck: {
    bg: 'linear-gradient(135deg,#1e1b4b,#312e81)',
    svg: `
      <path d="M16 11a8 8 0 1 0 9 13 6 6 0 1 1-9-13z" fill="#fde047"/>
      <line x1="21" y1="22" x2="31" y2="14" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>
      <line x1="25" y1="19" x2="22" y2="30" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="25" y1="19" x2="29" y2="30" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round"/>
    `,
  },
  decor_gazebo: {
    bg: 'linear-gradient(135deg,#f0fdfa,#ccfbf1)',
    svg: `
      <path d="M9 17c3-5.5 7-7.5 11-7.5s8 2 11 7.5H9z" fill="#14b8a6" stroke="#0f766e" stroke-width="1.4"/>
      <line x1="12" y1="17" x2="12" y2="29" stroke="#64748b" stroke-width="1.8"/>
      <line x1="28" y1="17" x2="28" y2="29" stroke="#64748b" stroke-width="1.8"/>
      <line x1="9" y1="29" x2="31" y2="29" stroke="#475569" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="20" cy="20.5" r="2" fill="#fde047"/>
      <rect x="16.5" y="25" width="7" height="3.5" rx=".8" fill="#cbd5e1"/>
    `,
  },
  decor_balloon: {
    bg: 'linear-gradient(135deg,#fdf2f8,#e0f2fe)',
    svg: `
      <path d="M20 8c-5.5 0-9 3.8-9 8.8 0 4.5 3.5 7.2 5.5 9.2h7c2-2 5.5-4.7 5.5-9.2C29 11.8 25.5 8 20 8z" fill="#f472b6" stroke="#be185d" stroke-width="1.3"/>
      <path d="M20 8c-2.5 2-3.5 6-3.5 9s1.5 6.5 3.5 9c2-2.5 3.5-6 3.5-9s-1-7-3.5-9z" fill="#fde047"/>
      <rect x="17" y="28" width="6" height="4" rx="1" fill="#b45309"/>
      <line x1="17.5" y1="26" x2="18" y2="28" stroke="#78350f" stroke-width="1"/>
      <line x1="22.5" y1="26" x2="22" y2="28" stroke="#78350f" stroke-width="1"/>
    `,
  },

  // --- Pets & Guard Dog ---
  pet_none: {
    bg: 'linear-gradient(135deg,#ecfeff,#cffafe)',
    svg: `
      <ellipse cx="14.5" cy="17" rx="5.5" ry="4" transform="rotate(-24 14.5 17)" fill="#38bdf8"/>
      <ellipse cx="25.5" cy="17" rx="5.5" ry="4" transform="rotate(24 25.5 17)" fill="#38bdf8"/>
      <ellipse cx="15.5" cy="24" rx="4" ry="3" transform="rotate(20 15.5 24)" fill="#818cf8"/>
      <ellipse cx="24.5" cy="24" rx="4" ry="3" transform="rotate(-20 24.5 24)" fill="#818cf8"/>
      <rect x="19" y="14" width="2" height="12" rx="1" fill="#1e293b"/>
    `,
  },
  pet_fireflies: {
    bg: 'linear-gradient(135deg,#0f172a,#1e3a8a)',
    svg: `
      <circle cx="14" cy="15" r="4" fill="#fde047" opacity=".35"/>
      <circle cx="14" cy="15" r="2.2" fill="#fef08a"/>
      <circle cx="26" cy="18" r="5" fill="#a3e635" opacity=".35"/>
      <circle cx="26" cy="18" r="2.6" fill="#d9f99d"/>
      <circle cx="18" cy="27" r="3.5" fill="#fde047" opacity=".35"/>
      <circle cx="18" cy="27" r="1.9" fill="#fef08a"/>
    `,
  },
  pet_bunny: {
    bg: 'linear-gradient(135deg,#fdf2f8,#fce7f3)',
    svg: `
      <ellipse cx="15.5" cy="12.5" rx="2.6" ry="6.5" transform="rotate(-10 15.5 12.5)" fill="#fff" stroke="#cbd5e1" stroke-width="1.2"/>
      <ellipse cx="24.5" cy="12.5" rx="2.6" ry="6.5" transform="rotate(10 24.5 12.5)" fill="#fff" stroke="#cbd5e1" stroke-width="1.2"/>
      <ellipse cx="15.5" cy="13" rx="1.2" ry="4.2" transform="rotate(-10 15.5 13)" fill="#f9a8d4"/>
      <ellipse cx="24.5" cy="13" rx="1.2" ry="4.2" transform="rotate(10 24.5 13)" fill="#f9a8d4"/>
      <circle cx="20" cy="23.5" r="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.2"/>
      <circle cx="17" cy="22.5" r="1.3" fill="#1e293b"/>
      <circle cx="23" cy="22.5" r="1.3" fill="#1e293b"/>
      <ellipse cx="20" cy="25.2" rx="1.6" ry="1.1" fill="#f472b6"/>
    `,
  },
  pet_shiba: {
    bg: 'linear-gradient(135deg,#fff7ed,#fed7aa)',
    svg: `
      <path d="M11 16l2.5-6.5L18 14zM29 16l-2.5-6.5L22 14z" fill="#ea580c"/>
      <circle cx="20" cy="22" r="9" fill="#ea580c"/>
      <path d="M12.5 23.5c1.5-2.5 4.2-2.5 7.5-.5 3.3-2 6-2 7.5.5C26.5 28.5 23.5 31 20 31s-6.5-2.5-7.5-7.5z" fill="#fef3c7"/>
      <circle cx="16.5" cy="20.5" r="1.4" fill="#1e293b"/>
      <circle cx="23.5" cy="20.5" r="1.4" fill="#1e293b"/>
      <ellipse cx="20" cy="23.8" rx="1.9" ry="1.3" fill="#1e293b"/>
    `,
  },
  pet_corgi: {
    bg: 'linear-gradient(135deg,#fefce8,#fde68a)',
    svg: `
      <ellipse cx="12.5" cy="13.5" rx="3.4" ry="6.2" transform="rotate(-24 12.5 13.5)" fill="#f59e0b"/>
      <ellipse cx="27.5" cy="13.5" rx="3.4" ry="6.2" transform="rotate(24 27.5 13.5)" fill="#f59e0b"/>
      <ellipse cx="12.5" cy="14" rx="1.7" ry="3.8" transform="rotate(-24 12.5 14)" fill="#fda4af"/>
      <ellipse cx="27.5" cy="14" rx="1.7" ry="3.8" transform="rotate(24 27.5 14)" fill="#fda4af"/>
      <circle cx="20" cy="22.5" r="8.5" fill="#f59e0b"/>
      <path d="M18 14.5h4l2 15.5h-8z" fill="#fff"/>
      <circle cx="16.4" cy="21" r="1.3" fill="#1e293b"/>
      <circle cx="23.6" cy="21" r="1.3" fill="#1e293b"/>
      <ellipse cx="20" cy="24.5" rx="1.8" ry="1.2" fill="#1e293b"/>
    `,
  },
  pet_husky: {
    bg: 'linear-gradient(135deg,#f1f5f9,#cbd5e1)',
    svg: `
      <path d="M11 16l2.5-7L18 14zM29 16l-2.5-7L22 14z" fill="#334155"/>
      <circle cx="20" cy="22" r="9" fill="#475569"/>
      <path d="M13 22.5c0-3 2.5-5 4.8-3.8L20 20.5l2.2-1.8c2.3-1.2 4.8.8 4.8 3.8 0 4.5-3.2 8.2-7 8.2s-7-3.7-7-8.2z" fill="#fff"/>
      <circle cx="16.5" cy="20.8" r="1.5" fill="#38bdf8"/>
      <circle cx="23.5" cy="20.8" r="1.5" fill="#38bdf8"/>
      <ellipse cx="20" cy="24.2" rx="1.8" ry="1.3" fill="#0f172a"/>
    `,
  },
  pet_calico: {
    bg: 'linear-gradient(135deg,#fff7ed,#ffedd5)',
    svg: `
      <path d="M11 18l1-8 6 4z" fill="#f97316"/>
      <path d="M29 18l-1-8-6 4z" fill="#1e293b"/>
      <circle cx="20" cy="22.5" r="8.6" fill="#fff" stroke="#e2e8f0" stroke-width="1.1"/>
      <path d="M12.5 18a8.6 8.6 0 0 1 6.5-4v6.5z" fill="#f97316"/>
      <path d="M27.5 18a8.6 8.6 0 0 0-5.5-3.8v5.8z" fill="#1e293b"/>
      <circle cx="16.6" cy="22.2" r="1.3" fill="#1e293b"/>
      <circle cx="23.4" cy="22.2" r="1.3" fill="#1e293b"/>
      <polygon points="20,25.4 18.6,23.8 21.4,23.8" fill="#fb7185"/>
    `,
  },
  pet_ragdoll: {
    bg: 'linear-gradient(135deg,#f0f9ff,#e0f2fe)',
    svg: `
      <path d="M11 18l1.2-8 5.8 4zM29 18l-1.2-8-5.8 4z" fill="#78716c"/>
      <circle cx="20" cy="22.5" r="8.8" fill="#fffbeb" stroke="#e7e5e4" stroke-width="1.1"/>
      <ellipse cx="20" cy="22.5" rx="6" ry="4.5" fill="#a8a29e" opacity=".45"/>
      <circle cx="16.5" cy="21.8" r="1.7" fill="#0284c7"/>
      <circle cx="23.5" cy="21.8" r="1.7" fill="#0284c7"/>
      <circle cx="16" cy="21.2" r=".5" fill="#fff"/>
      <circle cx="23" cy="21.2" r=".5" fill="#fff"/>
      <polygon points="20,25.2 18.8,23.8 21.2,23.8" fill="#fda4af"/>
    `,
  },
  pet_fox: {
    bg: 'linear-gradient(135deg,#fef2f2,#fed7aa)',
    svg: `
      <path d="M10 17l2-8 6.5 5zM30 17l-2-8-6.5 5z" fill="#ea580c"/>
      <path d="M11 12l1-3 3 2.5zM29 12l-1-3-3 2.5z" fill="#1e293b"/>
      <path d="M10 20c0-4.5 4.5-7 10-7s10 2.5 10 7l-10 11L10 20z" fill="#ea580c"/>
      <path d="M10 20l6.2 2 3.8 9-10-11zM30 20l-6.2 2-3.8 9 10-11z" fill="#fff"/>
      <circle cx="16.2" cy="19.5" r="1.3" fill="#1e293b"/>
      <circle cx="23.8" cy="19.5" r="1.3" fill="#1e293b"/>
      <circle cx="20" cy="29.5" r="1.8" fill="#1e293b"/>
    `,
  },
  pet_horse: {
    bg: 'linear-gradient(135deg,#faf5ff,#f3e8ff)',
    svg: `
      <path d="M14 14l2-5 3 4zM24 14l2-4 1 5z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>
      <path d="M13 28c0-7 2-15 8-15 4 0 7 3 8 8l-2 4-5-1-2 6H13z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.3"/>
      <path d="M13 15c-2.5 2-3.5 6-2.5 10 2-1 3.2-3.5 3.8-6.5z" fill="#f59e0b"/>
      <circle cx="22.5" cy="18.2" r="1.3" fill="#1e293b"/>
      <circle cx="27" cy="22.5" r="1" fill="#94a3b8"/>
    `,
  },
  pet_dragon: {
    bg: 'linear-gradient(135deg,#064e3b,#059669)',
    svg: `
      <path d="M14 14l-3-6m3 3l-4-1M26 14l3-6m-3 3l4-1" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/>
      <path d="M10 26c4-3 6-2 10-2s6-1 10 2" fill="none" stroke="#fbbf24" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M13 15c0-3 3-5 7-5s7 2 7 5l-1 9c0 3-2.5 5-6 5s-6-2-6-5l-1-9z" fill="#10b981" stroke="#34d399" stroke-width="1.2"/>
      <circle cx="16.8" cy="18.2" r="1.8" fill="#fef08a"/>
      <circle cx="23.2" cy="18.2" r="1.8" fill="#fef08a"/>
      <circle cx="16.8" cy="18.2" r=".7" fill="#0f172a"/>
      <circle cx="23.2" cy="18.2" r=".7" fill="#0f172a"/>
      <path d="M17.5 28c1.5 2.6 2.5 4 2.5 5.2 1.2-1.4 2.2-2.6 2.5-5.2-1.2 1-3.8 1-5 0z" fill="#f97316"/>
      <path d="M18.8 28.4c.7 1.4 1.2 2.2 1.2 3 .6-.8 1.1-1.5 1.2-3-.6.5-1.8.5-2.4 0z" fill="#fef08a"/>
    `,
  },
  guard_dog: {
    bg: 'linear-gradient(135deg,#ecfdf5,#a7f3d0)',
    svg: `
      <path d="M20 7l10 4v8c0 6.2-4.2 10.6-10 13-5.8-2.4-10-6.8-10-13v-8l10-4z" fill="#10b981" stroke="#047857" stroke-width="1.4"/>
      <circle cx="20" cy="19" r="5.5" fill="#fef3c7"/>
      <path d="M15 16l1-4 3 2.5zM25 16l-1-4-3 2.5z" fill="#334155"/>
      <circle cx="18" cy="18.2" r="1" fill="#0f172a"/>
      <circle cx="22" cy="18.2" r="1" fill="#0f172a"/>
      <ellipse cx="20" cy="20.6" rx="1.3" ry=".9" fill="#0f172a"/>
    `,
  },
  // --- House Interior Items ---
  int_theme_nordic: {
    bg: 'linear-gradient(135deg,#fffbeb,#fef3c7)',
    svg: `<rect x="8" y="9" width="24" height="14" rx="3" fill="#fff" stroke="#d97706" stroke-width="1.4"/><rect x="8" y="23" width="24" height="8" rx="2" fill="#e6b882"/><line x1="15" y1="23" x2="15" y2="31" stroke="#b45309" stroke-width="1"/><line x1="25" y1="23" x2="25" y2="31" stroke="#b45309" stroke-width="1"/>`,
  },
  int_theme_walnut: {
    bg: 'linear-gradient(135deg,#fef3c7,#fed7aa)',
    svg: `<rect x="8" y="9" width="24" height="14" rx="3" fill="#fef7e6" stroke="#78350f" stroke-width="1.4"/><rect x="8" y="23" width="24" height="8" rx="2" fill="#7c3f1d"/><line x1="14" y1="9" x2="14" y2="23" stroke="#b45309" stroke-width="1.2"/><line x1="26" y1="9" x2="26" y2="23" stroke="#b45309" stroke-width="1.2"/>`,
  },
  int_theme_sakura: {
    bg: 'linear-gradient(135deg,#fdf2f8,#fbcfe8)',
    svg: `<rect x="8" y="9" width="24" height="14" rx="3" fill="#fff1f5" stroke="#ec4899" stroke-width="1.4"/><rect x="8" y="23" width="24" height="8" rx="2" fill="#f3c6a5"/><circle cx="20" cy="16" r="3.4" fill="#f472b6"/>`,
  },
  int_theme_galaxy: {
    bg: 'linear-gradient(135deg,#1e1b4b,#4338ca)',
    svg: `<rect x="8" y="9" width="24" height="22" rx="4" fill="#1e1b4b" stroke="#818cf8" stroke-width="1.4"/><circle cx="15" cy="15" r="1.5" fill="#fde047"/><circle cx="24" cy="14" r="1.2" fill="#38bdf8"/><circle cx="21" cy="22" r="1.6" fill="#c084fc"/><path d="M11 26h18" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  int_rug_cream: {
    bg: 'linear-gradient(135deg,#fffbeb,#fef3c7)',
    svg: `<ellipse cx="20" cy="21" rx="13" ry="8" fill="#fef3c7" stroke="#d97706" stroke-width="1.6"/><ellipse cx="20" cy="21" rx="8.5" ry="4.8" fill="none" stroke="#f59e0b" stroke-width="1.1" stroke-dasharray="2.5 2"/>`,
  },
  int_rug_geo: {
    bg: 'linear-gradient(135deg,#ecfdf5,#d1fae5)',
    svg: `<rect x="7" y="13" width="26" height="15" rx="3" fill="#10b981" stroke="#047857" stroke-width="1.4"/><polygon points="20,15 26,20.5 20,26 14,20.5" fill="#ecfdf5"/>`,
  },
  int_rug_cloud: {
    bg: 'linear-gradient(135deg,#f0f9ff,#bae6fd)',
    svg: `<path d="M12 26h16a5 5 0 0 0 1-9.9 6.5 6.5 0 0 0-12.5-1.4A4.8 4.8 0 0 0 12 26z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.3"/>`,
  },
  int_rug_star: {
    bg: 'linear-gradient(135deg,#eef2ff,#c7d2fe)',
    svg: `<rect x="7" y="13" width="26" height="15" rx="4" fill="#312e81" stroke="#6366f1" stroke-width="1.4"/><path d="M20 15.5l1.6 3.5 3.8.5-2.8 2.6.7 3.8L20 24l-3.3 1.9.7-3.8-2.8-2.6 3.8-.5z" fill="#fde047"/>`,
  },
  int_lamp_minimal: {
    bg: 'linear-gradient(135deg,#fffbeb,#fef3c7)',
    svg: `<path d="M14 15h12l-2-6h-8l-2 6z" fill="#fef3c7" stroke="#b45309" stroke-width="1.4"/><line x1="20" y1="15" x2="20" y2="29" stroke="#78350f" stroke-width="2.2"/><ellipse cx="20" cy="30" rx="6" ry="2" fill="#92400e"/>`,
  },
  int_lamp_arc: {
    bg: 'linear-gradient(135deg,#fefce8,#fde68a)',
    svg: `<path d="M13 30V17a7 7 0 0 1 14 0" fill="none" stroke="#b45309" stroke-width="2.2" stroke-linecap="round"/><path d="M23 17h8a4 4 0 0 1-8 0z" fill="#facc15" stroke="#b45309" stroke-width="1.3"/><rect x="9" y="29" width="8" height="2.6" rx="1.2" fill="#92400e"/>`,
  },
  int_lamp_moon: {
    bg: 'linear-gradient(135deg,#f0f9ff,#bae6fd)',
    svg: `<circle cx="20" cy="17" r="7.5" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.5"/><circle cx="17.5" cy="15" r="1.8" fill="#bae6fd"/><circle cx="22.5" cy="19" r="1.4" fill="#bae6fd"/><rect x="15" y="27" width="10" height="3" rx="1.5" fill="#475569"/>`,
  },
  int_lamp_neon: {
    bg: 'linear-gradient(135deg,#1e1b4b,#581c87)',
    svg: `<circle cx="20" cy="18" r="8" fill="none" stroke="#c084fc" stroke-width="2.8"/><circle cx="20" cy="18" r="5" fill="none" stroke="#38bdf8" stroke-width="1.5"/><line x1="20" y1="26" x2="20" y2="31" stroke="#cbd5e1" stroke-width="2"/>`,
  },
  int_art_math: {
    bg: 'linear-gradient(135deg,#f0f9ff,#e0f2fe)',
    svg: `<rect x="8" y="10" width="24" height="20" rx="2.5" fill="#fff" stroke="#0284c7" stroke-width="1.5"/><circle cx="17" cy="20" r="5" fill="none" stroke="#f59e0b" stroke-width="1.6"/><polygon points="22,14 28,25 16,25" fill="#38bdf8" opacity=".65"/>`,
  },
  int_art_sunset: {
    bg: 'linear-gradient(135deg,#fff7ed,#fed7aa)',
    svg: `<rect x="8" y="10" width="24" height="20" rx="2.5" fill="#fb923c" stroke="#9a3412" stroke-width="1.5"/><circle cx="20" cy="19" r="4.5" fill="#fef08a"/><path d="M9 24c4-2 8 1 11-1s7 2 11 0v6H9z" fill="#7c2d12" opacity=".5"/>`,
  },
  int_art_starmap: {
    bg: 'linear-gradient(135deg,#eef2ff,#c7d2fe)',
    svg: `<rect x="8" y="10" width="24" height="20" rx="2.5" fill="#1e1b4b" stroke="#6366f1" stroke-width="1.5"/><circle cx="20" cy="20" r="6.5" fill="none" stroke="#fde047" stroke-width="1.1"/><path d="M15 22l4-4 5 2 3-5" fill="none" stroke="#38bdf8" stroke-width="1.2"/><circle cx="19" cy="18" r="1.2" fill="#fde047"/>`,
  },
  int_art_sakura: {
    bg: 'linear-gradient(135deg,#fdf2f8,#fbcfe8)',
    svg: `<rect x="8" y="10" width="24" height="20" rx="2.5" fill="#fff7fa" stroke="#9f1239" stroke-width="1.5"/><path d="M10 25c6-5 12-7 19-9" stroke="#78350f" stroke-width="1.6" stroke-linecap="round"/><circle cx="17" cy="20" r="2.5" fill="#f472b6"/><circle cx="23" cy="17" r="2.8" fill="#fb7185"/><circle cx="26" cy="20" r="2" fill="#f9a8d4"/>`,
  },
  int_plant_cactus: {
    bg: 'linear-gradient(135deg,#f0fdf4,#dcfce7)',
    svg: `<rect x="17" y="12" width="6" height="12" rx="3" fill="#22c55e"/><path d="M17 18h-2a2 2 0 0 1-2-2v-2M23 17h2a2 2 0 0 0 2-2v-2" fill="none" stroke="#22c55e" stroke-width="2.5" stroke-linecap="round"/><path d="M14 24h12l-1.5 7h-9z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.2"/>`,
  },
  int_plant_monstera: {
    bg: 'linear-gradient(135deg,#ecfdf5,#bbf7d0)',
    svg: `<ellipse cx="16" cy="17" rx="5.5" ry="6.5" transform="rotate(-18 16 17)" fill="#16a34a"/><ellipse cx="24" cy="17" rx="5.5" ry="6.5" transform="rotate(18 24 17)" fill="#15803d"/><path d="M15 24h10l-1.4 7h-7.2z" fill="#f8fafc" stroke="#64748b" stroke-width="1.2"/>`,
  },
  int_plant_bonsai: {
    bg: 'linear-gradient(135deg,#fdf2f8,#fbcfe8)',
    svg: `<path d="M20 24c0-3-2-5-4-6m4 4c1-2 3-3 5-4" fill="none" stroke="#78350f" stroke-width="2.4" stroke-linecap="round"/><circle cx="15" cy="16" r="4" fill="#f472b6"/><circle cx="23" cy="15" r="4.5" fill="#fb7185"/><circle cx="20" cy="12" r="3.5" fill="#f9a8d4"/><rect x="13" y="24" width="14" height="6" rx="2" fill="#475569"/>`,
  },
  int_plant_crystal: {
    bg: 'linear-gradient(135deg,#ecfeff,#a5f3fc)',
    svg: `<circle cx="20" cy="20" r="10" fill="#e0f2fe" stroke="#06b6d4" stroke-width="1.5"/><polygon points="20,12 24,23 16,23" fill="#38bdf8"/><polygon points="15,17 18,24 13,24" fill="#a855f7"/><path d="M13 24c3 2 11 2 14 0" fill="#22c55e"/>`,
  },
};

export function renderCosmeticIcon(itemId, size = 40) {
  const art = COSMETIC_ICON_ART[itemId] || COSMETIC_ICON_ART.house_cottage;
  return `
    <span class="sg-cos-ico-badge" style="width:${size}px;height:${size}px;background:${art.bg};" aria-hidden="true">
      <svg viewBox="0 0 40 40" width="${size}" height="${size}" fill="none">${art.svg}</svg>
    </span>
  `;
}
