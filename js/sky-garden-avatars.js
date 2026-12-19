/**
 * Bespoke minimalist SVG Avatar Illustrations for all 30 Sky Garden species.
 * Crisp at any resolution (viewBox 0 0 40 40), zero external image dependencies.
 */

const SPECIES_AVATARS = {
  // 1. Cỏ Bốn Lá May Mắn
  clover: {
    bg: 'linear-gradient(135deg,#dcfce7,#86efac)',
    svg: `<path d="M20 34V22" stroke="#15803d" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="15.5" cy="15.5" r="5.2" fill="#22c55e"/><circle cx="24.5" cy="15.5" r="5.2" fill="#16a34a"/>
      <circle cx="15.5" cy="23.2" r="5.2" fill="#16a34a"/><circle cx="24.5" cy="23.2" r="5.2" fill="#22c55e"/>
      <circle cx="20" cy="19.3" r="2.2" fill="#fde047"/>`,
  },
  // 2. Hướng Dương Mặt Trời
  sunflower: {
    bg: 'linear-gradient(135deg,#fef9c3,#fde047)',
    svg: `<path d="M20 35v-9" stroke="#15803d" stroke-width="2.4" stroke-linecap="round"/>
      <g fill="#f59e0b">${[0,30,60,90,120,150,180,210,240,270,300,330].map(a=>`<ellipse cx="20" cy="9.2" rx="2.3" ry="5" transform="rotate(${a} 20 18.5)"/>`).join('')}</g>
      <circle cx="20" cy="18.5" r="5.8" fill="#78350f"/><circle cx="18.5" cy="17" r="1.4" fill="#b45309"/>`,
  },
  // 3. Cúc Họa Mi Mây
  daisy: {
    bg: 'linear-gradient(135deg,#e0f2fe,#bae6fd)',
    svg: `<path d="M20 35v-9" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round"/>
      <g fill="#ffffff">${[0,36,72,108,144,180,216,252,288,324].map(a=>`<ellipse cx="20" cy="10" rx="2.2" ry="5.5" transform="rotate(${a} 20 19)"/>`).join('')}</g>
      <circle cx="20" cy="19" r="4.5" fill="#fbbf24"/>`,
  },
  // 4. Xương Rồng Nở Hoa
  cactus: {
    bg: 'linear-gradient(135deg,#dcfce7,#bbf7d0)',
    svg: `<rect x="16" y="13" width="8" height="21" rx="4" fill="#16a34a"/>
      <path d="M16 24h-3a3 3 0 0 1-3-3v-4a2.2 2.2 0 0 1 4.4 0v2.6H16" fill="#22c55e"/>
      <path d="M24 22h3a3 3 0 0 0 3-3v-3a2.2 2.2 0 0 0-4.4 0v1.6H24" fill="#22c55e"/>
      <circle cx="20" cy="11" r="3.4" fill="#f43f5e"/><circle cx="17" cy="12" r="2.2" fill="#fb7185"/><circle cx="23" cy="12" r="2.2" fill="#fb7185"/>
      <circle cx="20" cy="11" r="1.3" fill="#fde047"/>`,
  },
  // 5. Dâu Tây Mây Đỏ
  strawberry: {
    bg: 'linear-gradient(135deg,#fee2e2,#fecaca)',
    svg: `<path d="M20 33c-6.5-2.5-10-9.5-9-15 1-5 5-6 9-5 4-1 8 0 9 5 1 5.5-2.5 12.5-9 15z" fill="#ef4444"/>
      <path d="M14 13c2.5-2.8 5-3 6-5 1 2 3.5 2.2 6 5-2.5.8-4.5.3-6-1.2-1.5 1.5-3.5 2-6 1.2z" fill="#16a34a"/>
      <g fill="#fef08a"><circle cx="16" cy="19" r="1"/><circle cx="20" cy="18" r="1"/><circle cx="24" cy="19" r="1"/><circle cx="18" cy="24" r="1"/><circle cx="22" cy="24" r="1"/><circle cx="20" cy="28" r="1"/></g>`,
  },
  // 6. Cây Cam Ngọt Nắng Mai
  orange_tree: {
    bg: 'linear-gradient(135deg,#ffedd5,#fed7aa)',
    svg: `<circle cx="20" cy="22" r="11" fill="#f97316"/>
      <circle cx="16.2" cy="18" r="3.2" fill="#fb923c" opacity="0.65"/>
      <path d="M20 11V8" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M20.5 10.5c3.5-3.2 7.5-2.8 8.5 0-3.2 2.4-6.4 2.2-8.5 0z" fill="#16a34a"/>`,
  },
  // 7. Cây Táo Đỏ Vườn Mây
  apple_red: {
    bg: 'linear-gradient(135deg,#fee2e2,#fca5a5)',
    svg: `<path d="M20 14c-3.5-2.5-9.5-.5-10 5.5-.5 6.8 4.5 13.5 8 13.5 1.2 0 1.6-.6 2-.6s.8.6 2 .6c3.5 0 8.5-6.7 8-13.5-.5-6-6.5-8-10-5.5z" fill="#dc2626"/>
      <path d="M20 13.5c0-3 1.5-5 3-6" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M19.5 11.5c-2.5-2.8-5.5-3-6.8-1 2.2 2.2 4.6 2.5 6.8 1z" fill="#22c55e"/>
      <ellipse cx="15" cy="19.5" rx="1.6" ry="3.2" fill="#ffffff" opacity="0.32" transform="rotate(-18 15 19.5)"/>`,
  },
  // 8. Trúc Mây Thanh Nhã
  bamboo_cloud: {
    bg: 'linear-gradient(135deg,#d1fae5,#6ee7b7)',
    svg: `<rect x="13" y="10" width="4.2" height="23" rx="2" fill="#059669"/>
      <rect x="22" y="7" width="4.6" height="26" rx="2" fill="#10b981"/>
      <path d="M12.5 17.5h5.2M12.5 25h5.2M21.5 14.5h5.6M21.5 22.5h5.6" stroke="#a7f3d0" stroke-width="1.6"/>
      <path d="M26.5 12c3.8-2.2 6.5-1.5 7 1-3 2-5.4 1.5-7-1zM13 14c-3.5-2-6-1.3-6.5 1 2.8 1.8 5 1.3 6.5-1z" fill="#047857"/>`,
  },
  // 9. Tulip Cầu Vồng
  tulip: {
    bg: 'linear-gradient(135deg,#ffe4e6,#fed7aa)',
    svg: `<path d="M20 35v-11" stroke="#16a34a" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M20 31c-4-1-6.5-3.5-7-6.5 3.5.5 5.8 2.5 7 6.5z" fill="#22c55e"/>
      <path d="M12 14c0 6.8 3.6 11 8 11s8-4.2 8-11l-4 3.5L20 10l-4 7.5L12 14z" fill="#f43f5e"/>
      <path d="M16 17.5L20 10l4 7.5c-1.2 4.5-6.8 4.5-8 0z" fill="#fb923c"/>
      <path d="M18.2 14.5L20 10l1.8 4.5z" fill="#fde047"/>`,
  },
  // 10. Oải Hương Hoàng Hôn
  lavender: {
    bg: 'linear-gradient(135deg,#ede9fe,#ddd6fe)',
    svg: `<path d="M20 34V12M14 34l2.5-14M26 34l-2.5-14" stroke="#16a34a" stroke-width="1.9" stroke-linecap="round"/>
      <g fill="#7c3aed"><circle cx="20" cy="10" r="2.6"/><circle cx="18.2" cy="14" r="2.4"/><circle cx="21.8" cy="14" r="2.4"/><circle cx="18.2" cy="18" r="2.3"/><circle cx="21.8" cy="18" r="2.3"/></g>
      <g fill="#a78bfa"><circle cx="16.2" cy="18" r="2"/><circle cx="23.8" cy="18" r="2"/><circle cx="15.5" cy="22" r="2"/><circle cx="24.5" cy="22" r="2"/></g>`,
  },
  // 11. Đào Tiên Mây Trắng
  peach: {
    bg: 'linear-gradient(135deg,#fce7f3,#fbcfe8)',
    svg: `<path d="M20 33c-7-3-10.5-9-9.5-14.5C11.5 13 16 11.5 20 14.5c4-3 8.5-1.5 9.5 4C30.5 24 27 30 20 33z" fill="#f472b6"/>
      <path d="M20 14.5c2 4 1.5 11-1 16.5" stroke="#fb7185" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <path d="M20 13.5c2.5-3.8 6-4.2 8-2.2-2.6 2.8-5.4 3.4-8 2.2z" fill="#22c55e"/>
      <circle cx="15.5" cy="19" r="2.5" fill="#fbcfe8" opacity="0.6"/>`,
  },
  // 12. Sen Tuyết Băng Giá
  lotus_snow: {
    bg: 'linear-gradient(135deg,#e0f2fe,#bae6fd)',
    svg: `<ellipse cx="20" cy="28.5" rx="11" ry="3.4" fill="#38bdf8" opacity="0.45"/>
      <path d="M20 10c3.4 4.8 4 11 0 16-4-5-3.4-11.2 0-16z" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.2"/>
      <path d="M12 14c4.5 2.5 7 7.5 6.5 12.5-4.8-1.8-7.6-6.8-6.5-12.5z" fill="#7dd3fc"/>
      <path d="M28 14c-4.5 2.5-7 7.5-6.5 12.5 4.8-1.8 7.6-6.8 6.5-12.5z" fill="#7dd3fc"/>
      <circle cx="20" cy="21" r="2.2" fill="#0284c7"/>`,
  },
  // 13. Cây Xoài Cát Hoàng Kim
  mango_gold: {
    bg: 'linear-gradient(135deg,#fef3c7,#fde68a)',
    svg: `<path d="M23 11c5 1 7.5 7 5 14-2.5 7-9 9.5-13.5 7.5-4-1.8-4.5-6.5-1.5-10.5 3-4 4-12 10-11z" fill="#f59e0b"/>
      <path d="M21 15c2.5 1.5 3.5 6 1.5 10" stroke="#fde047" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.7"/>
      <path d="M22.5 11.2c2-3.2 5.2-3.8 7-2.2-2.2 2.4-4.6 3-7 2.2z" fill="#16a34a"/>`,
  },
  // 14. Cây Anh Đào Trái Mọng
  cherry_tree: {
    bg: 'linear-gradient(135deg,#ffe4e6,#fecdd3)',
    svg: `<path d="M14.5 24c1-6.5 4-11 7.5-14 2 4.5 3.8 9 4.5 14" stroke="#15803d" stroke-width="2.1" fill="none" stroke-linecap="round"/>
      <path d="M22 10c3-2 6-1.5 7 .6-2.5 1.8-5 1.6-7-.6z" fill="#22c55e"/>
      <circle cx="14" cy="26.5" r="5.5" fill="#e11d48"/><circle cx="26" cy="26.5" r="5.5" fill="#be123c"/>
      <circle cx="12.2" cy="24.8" r="1.4" fill="#fda4af"/><circle cx="24.2" cy="24.8" r="1.4" fill="#fda4af"/>`,
  },
  // 15. Giàn Nho Tím Mây Trời
  grape_vine: {
    bg: 'linear-gradient(135deg,#f3e8ff,#e9d5ff)',
    svg: `<path d="M20 9v4" stroke="#15803d" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M20 11.5c3-2.5 6-2.2 7.2-.2-2.5 1.8-5 1.8-7.2.2z" fill="#22c55e"/>
      <g fill="#7e22ce"><circle cx="15" cy="16.5" r="3.4"/><circle cx="20" cy="16.5" r="3.4"/><circle cx="25" cy="16.5" r="3.4"/>
      <circle cx="17.2" cy="22" r="3.4"/><circle cx="22.8" cy="22" r="3.4"/><circle cx="20" cy="27.8" r="3.4"/></g>
      <circle cx="19" cy="15.5" r="1" fill="#d8b4fe"/><circle cx="21.8" cy="21" r="1" fill="#d8b4fe"/>`,
  },
  // 16. Cẩm Tú Cầu Sương Mai
  hydrangea: {
    bg: 'linear-gradient(135deg,#dbeafe,#e0e7ff)',
    svg: `<path d="M20 34v-7" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="15" cy="17" r="4.8" fill="#60a5fa"/><circle cx="25" cy="17" r="4.8" fill="#818cf8"/>
      <circle cx="20" cy="13.5" r="4.8" fill="#93c5fd"/><circle cx="16.5" cy="23" r="4.6" fill="#a5b4fc"/>
      <circle cx="23.5" cy="23" r="4.6" fill="#60a5fa"/><circle cx="20" cy="18.5" r="4.5" fill="#bfdbfe"/>
      <circle cx="20" cy="18.5" r="1.5" fill="#ffffff"/>`,
  },
  // 17. Bonsai Anh Đào Ánh Trăng
  sakura_bonsai: {
    bg: 'linear-gradient(135deg,#fce7f3,#f5d0fe)',
    svg: `<path d="M18 33c0-5 4-7 4-11s-4-4-4-7" stroke="#7c2d12" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <rect x="12" y="31" width="16" height="4" rx="1.6" fill="#9a3412"/>
      <ellipse cx="14.5" cy="19" rx="6.5" ry="4" fill="#f472b6"/><ellipse cx="25" cy="16.5" rx="7" ry="4.4" fill="#ec4899"/>
      <ellipse cx="19" cy="12" rx="6.5" ry="4" fill="#fbcfe8"/>`,
  },
  // 18. Hoa Hồng Pha Lê
  crystal_rose: {
    bg: 'linear-gradient(135deg,#fae8ff,#e0f2fe)',
    svg: `<path d="M20 34v-9" stroke="#0f766e" stroke-width="2.2" stroke-linecap="round"/>
      <polygon points="20,8 28,15 25,25 15,25 12,15" fill="#c026d3"/>
      <polygon points="20,10 25,16 20,23 15,16" fill="#f0abfc"/>
      <polygon points="20,13 22.5,16.5 20,20 17.5,16.5" fill="#38bdf8"/>`,
  },
  // 19. Nấm Đèn Lồng Đom Đóm
  lantern_shroom: {
    bg: 'linear-gradient(135deg,#cffafe,#e0e7ff)',
    svg: `<rect x="17" y="21" width="6" height="12" rx="2.5" fill="#e0f2fe" stroke="#0891b2" stroke-width="1.2"/>
      <path d="M9 22c0-7.5 4.8-12 11-12s11 4.5 11 12H9z" fill="#06b6d4"/>
      <circle cx="15" cy="17" r="2" fill="#a5f3fc"/><circle cx="21" cy="14" r="2.2" fill="#fef08a"/><circle cx="25.5" cy="18.5" r="1.6" fill="#a5f3fc"/>`,
  },
  // 20. Thanh Long Ruột Đỏ
  dragon_fruit: {
    bg: 'linear-gradient(135deg,#fce7f3,#dcfce7)',
    svg: `<ellipse cx="20" cy="22" rx="8.5" ry="10.5" fill="#db2777"/>
      <path d="M12 17l-3.5-2.5 3.8-1.5M28 17l3.5-2.5-3.8-1.5M12.5 25l-3.5 1.5 3.5 1.8M27.5 25l3.5 1.5-3.5 1.8M20 11.5L18 7l4 1.5 2-2.5-1 5.5" fill="#16a34a"/>
      <ellipse cx="17.2" cy="20" rx="1.6" ry="3.5" fill="#f9a8d4" opacity="0.5"/>`,
  },
  // 21. Cây Lựu Ngọc Bảo
  pomegranate: {
    bg: 'linear-gradient(135deg,#ffe4e6,#fecdd3)',
    svg: `<path d="M16 12l1.5-4 2.5 2.5L22.5 8 24 12z" fill="#9f1239"/>
      <circle cx="20" cy="22.5" r="10.5" fill="#be123c"/>
      <circle cx="16.5" cy="19" r="2.5" fill="#fda4af" opacity="0.5"/>
      <g fill="#fecdd3"><circle cx="22" cy="23" r="1.4"/><circle cx="24.5" cy="25.5" r="1.2"/><circle cx="20.5" cy="26.5" r="1.3"/></g>`,
  },
  // 22. Lan Hồ Điệp Ánh Trăng
  moon_orchid: {
    bg: 'linear-gradient(135deg,#f3e8ff,#e0e7ff)',
    svg: `<path d="M20 34V22" stroke="#16a34a" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="13.5" cy="17.5" rx="6" ry="4.5" fill="#ffffff" stroke="#c084fc" stroke-width="1.2"/>
      <ellipse cx="26.5" cy="17.5" rx="6" ry="4.5" fill="#ffffff" stroke="#c084fc" stroke-width="1.2"/>
      <ellipse cx="20" cy="12" rx="4.5" ry="5" fill="#f5f3ff" stroke="#c084fc" stroke-width="1.2"/>
      <ellipse cx="20" cy="23" rx="4" ry="4.5" fill="#e9d5ff"/>
      <circle cx="20" cy="18" r="3" fill="#a855f7"/>`,
  },
  // 23. Cây Ngân Hà Tinh Vân
  galaxy_tree: {
    bg: 'linear-gradient(135deg,#312e81,#1e40af)',
    svg: `<rect x="18" y="22" width="4" height="11" rx="1.6" fill="#818cf8"/>
      <circle cx="20" cy="17" r="7.5" fill="#6366f1"/>
      <ellipse cx="20" cy="17" rx="13" ry="3.8" fill="none" stroke="#fde047" stroke-width="1.8" transform="rotate(-20 20 17)"/>
      <circle cx="28" cy="14" r="2" fill="#38bdf8"/><circle cx="13" cy="12" r="1.2" fill="#ffffff"/>`,
  },
  // 24. Hoa Phượng Hoàng Lửa
  phoenix_bloom: {
    bg: 'linear-gradient(135deg,#ffedd5,#fecaca)',
    svg: `<path d="M20 8c3.5 5 5 11 0 17-5-6-3.5-12 0-17z" fill="#ef4444"/>
      <path d="M10 14c6 1.5 9 6 9 13-5.5-2.5-9.5-7.5-9-13z" fill="#f97316"/>
      <path d="M30 14c-6 1.5-9 6-9 13 5.5-2.5 9.5-7.5 9-13z" fill="#f97316"/>
      <circle cx="20" cy="21" r="4" fill="#fde047"/>`,
  },
  // 25. Cây Táo Vàng Huyền Thoại
  golden_apple: {
    bg: 'linear-gradient(135deg,#fef3c7,#fbbf24)',
    svg: `<path d="M20 14c-3.5-2.5-9.5-.5-10 5.5-.5 6.8 4.5 13.5 8 13.5 1.2 0 1.6-.6 2-.6s.8.6 2 .6c3.5 0 8.5-6.7 8-13.5-.5-6-6.5-8-10-5.5z" fill="#f59e0b" stroke="#b45309" stroke-width="1.1"/>
      <path d="M20 13.5c0-3 1.5-5 3-6" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M15 19l1.2-2.6L17.4 19l2.6 1.2-2.6 1.2-1.2 2.6-1.2-2.6-2.6-1.2z" fill="#fef9c3"/>`,
  },
  // 26. Dưa Hoàng Kim Tinh Tú
  star_melon: {
    bg: 'linear-gradient(135deg,#fef3c7,#d9f99d)',
    svg: `<circle cx="20" cy="22" r="10.5" fill="#f59e0b"/>
      <path d="M20 11.5c-4.5 4-4.5 17 0 21M20 11.5c4.5 4 4.5 17 0 21" stroke="#fef08a" stroke-width="1.6" fill="none"/>
      <path d="M20 11.5c0-2.5 2-4 4-4" stroke="#15803d" stroke-width="2" fill="none" stroke-linecap="round"/>
      <polygon points="20,17 21.4,20 24.6,20.4 22.2,22.5 22.8,25.6 20,24 17.2,25.6 17.8,22.5 15.4,20.4 18.6,20" fill="#fef9c3"/>`,
  },
  // 27. Tùng La Hán Cổ Thụ
  pine_ancient: {
    bg: 'linear-gradient(135deg,#d1fae5,#a7f3d0)',
    svg: `<path d="M20 33c0-5-3-7-2-12s4-4 3-7" stroke="#78350f" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="14" cy="21" rx="7" ry="3.2" fill="#065f46"/><ellipse cx="26" cy="17.5" rx="7.2" ry="3.4" fill="#047857"/>
      <ellipse cx="20" cy="12" rx="8" ry="3.6" fill="#10b981"/>`,
  },
  // 28. Cây Tri Thức Vĩnh Cửu
  eternal_wisdom: {
    bg: 'linear-gradient(135deg,#fce7f3,#dbeafe,#fef3c7)',
    svg: `<rect x="18" y="21" width="4" height="12" rx="1.6" fill="#d97706"/>
      <circle cx="20" cy="17" r="7.5" fill="#ec4899"/>
      <circle cx="14.5" cy="18.5" r="4.5" fill="#38bdf8" opacity="0.88"/><circle cx="25.5" cy="18.5" r="4.5" fill="#a855f7" opacity="0.88"/>
      <polygon points="20,5 24,9.5 20,14 16,9.5" fill="#fde047" stroke="#b45309" stroke-width="1"/>`,
  },
  // 29. Liên Hoa Tinh Tú
  starlight_lotus: {
    bg: 'linear-gradient(135deg,#f3e8ff,#fce7f3,#e0f2fe)',
    svg: `<circle cx="20" cy="19" r="13" fill="none" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="3 2.5"/>
      <path d="M20 8c3.6 5.5 4 12 0 18-4-6-3.6-12.5 0-18z" fill="#a855f7"/>
      <path d="M11 14c5 2.2 8 7.5 7.5 13-5.2-1.8-8.5-7-7.5-13z" fill="#f472b6"/>
      <path d="M29 14c-5 2.2-8 7.5-7.5 13 5.2-1.8 8.5-7 7.5-13z" fill="#38bdf8"/>
      <circle cx="20" cy="20" r="3" fill="#fde047"/>`,
  },
  // 30. Cây Tiên Quả Thiên Đường
  ambrosia_tree: {
    bg: 'linear-gradient(135deg,#fce7f3,#e0f2fe,#fef9c3)',
    svg: `<ellipse cx="20" cy="20" rx="14" ry="5" fill="none" stroke="#f59e0b" stroke-width="1.5" transform="rotate(-18 20 20)"/>
      <path d="M20 32c-6.5-2.5-9.5-8.5-8.5-14 1-5 5-7 8.5-4.5 3.5-2.5 7.5-.5 8.5 4.5 1 5.5-2 11.5-8.5 14z" fill="url(#sgAmbGrad)"/>
      <defs><linearGradient id="sgAmbGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f472b6"/><stop offset="50%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#fde047"/></linearGradient></defs>
      <path d="M20 13.5l1.5-3.5 1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5z" fill="#ffffff"/>`,
  },
};

export function renderPlantAvatar(speciesOrId, size = 36, extraCls = '') {
  const id = typeof speciesOrId === 'string' ? speciesOrId : speciesOrId?.speciesId || speciesOrId?.id || 'clover';
  const spec = SPECIES_AVATARS[id] || SPECIES_AVATARS.clover;
  return `<span class="sg-plant-av ${extraCls}" style="width:${size}px;height:${size}px;background:${spec.bg};" aria-hidden="true">
    <svg width="${Math.round(size * 0.88)}" height="${Math.round(size * 0.88)}" viewBox="0 0 40 40" fill="none">${spec.svg}</svg>
  </span>`;
}
