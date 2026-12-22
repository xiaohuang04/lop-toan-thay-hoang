// =========================================================================
// FESTIVE & CREATIVE EXAM DECORATION THEMES (ALL 15 IMMERSIVE THEMES)
// Full-screen backdrops, custom card surfaces, sculpted A-B-C-D badges,
// iconic Part II Đúng/Sai controls, and animated flat-vector SVG art while
// keeping question text & LaTeX formulas 100% crisp and effortless to read.
// =========================================================================

export const EXAM_THEMES = [
  {
    id: '',
    label: 'Mặc định',
    shortLabel: 'Mặc định',
    swatch: '#2563eb',
    soft: '#eff6ff',
    desc: 'Giao diện tiêu chuẩn, không họa tiết',
  },
  // ---- 6 Chủ đề Ngày lễ ----
  {
    id: 'noel',
    label: 'Giáng Sinh (Noel)',
    shortLabel: 'Noel',
    swatch: '#0284c7',
    accent2: '#dc2626',
    soft: '#e0f2fe',
    desc: 'Băng tuyết, cây thông, kẹo gậy & bông tuyết pha lê',
  },
  {
    id: 'tet',
    label: 'Tết Nguyên Đán',
    shortLabel: 'Tết Nguyên Đán',
    swatch: '#dc2626',
    accent2: '#f59e0b',
    soft: '#fef2f2',
    desc: 'Sắc đỏ Tết, bao lì xì, hộp mứt, bánh chưng & câu đối',
  },
  {
    id: 'midautumn',
    label: 'Tết Trung Thu',
    shortLabel: 'Trung Thu',
    swatch: '#c81e1e',
    accent2: '#f59e0b',
    soft: '#fff7ed',
    desc: 'Sắc đỏ lễ hội, đầu lân, lồng đèn, đèn ông sao & bánh trung thu',
  },
  {
    id: 'halloween',
    label: 'Halloween',
    shortLabel: 'Halloween',
    swatch: '#6d28d9',
    accent2: '#ea580c',
    soft: '#f5f3ff',
    desc: 'Đầu lâu, bí ngô mặt quỷ, mặt quỷ tím, mũ phù thủy & dơi',
  },
  {
    id: 'valentine',
    label: 'Valentine',
    shortLabel: 'Valentine',
    swatch: '#e11d48',
    accent2: '#db2777',
    soft: '#fdf2f8',
    desc: 'Trái tim, hộp socola, hộp quà thắt nơ & thư tình',
  },
  {
    id: 'teachersday',
    label: 'Ngày Nhà Giáo 20/11',
    shortLabel: '20/11',
    swatch: '#15803d',
    accent2: '#e11d48',
    soft: '#f0fdf4',
    desc: 'Tri ân 20/11: bảng xanh phấn trắng, hoa hồng đỏ, bút máy & mũ cử nhân',
  },
  // ---- 9 Chủ đề Sáng tạo ----
  {
    id: 'superhero',
    label: 'Siêu Nhân',
    shortLabel: 'Siêu Nhân',
    swatch: '#1d4ed8',
    accent2: '#dc2626',
    soft: '#eff6ff',
    desc: 'Khiên siêu anh hùng, tia chớp năng lượng, mặt nạ & huy hiệu',
  },
  {
    id: 'japan',
    label: 'Nhật Bản',
    shortLabel: 'Nhật Bản',
    swatch: '#3730a3',
    accent2: '#ec4899',
    soft: '#fdf2f8',
    desc: 'Cổng Torii, núi Phú Sĩ, hoa anh đào Sakura & quạt Sensu',
  },
  {
    id: 'china',
    label: 'Trung Quốc Cổ Phong',
    shortLabel: 'Trung Quốc',
    swatch: '#b91c1c',
    accent2: '#d97706',
    soft: '#fef2f2',
    desc: 'Cung đình đỏ son & vàng kim, đèn lồng, mái đình, gấu trúc & ấm trà',
  },
  {
    id: 'space',
    label: 'Vũ Trụ',
    shortLabel: 'Vũ Trụ',
    swatch: '#4f46e5',
    accent2: '#06b6d4',
    soft: '#eef2ff',
    desc: 'Tên lửa, Sao Thổ có vành đai, mũ phi hành gia & ngân hà sâu thẳm',
  },
  {
    id: 'ocean',
    label: 'Đại Dương',
    shortLabel: 'Đại Dương',
    swatch: '#0284c7',
    accent2: '#14b8a6',
    soft: '#f0f9ff',
    desc: 'Cá voi xanh, vỏ sò ngọc trai, sao biển san hô & bong bóng biển',
  },
  {
    id: 'cyberpunk',
    label: 'Gaming Sci-Fi HUD',
    shortLabel: 'Gaming',
    swatch: '#06b6d4',
    accent2: '#6366f1',
    soft: '#ecfeff',
    desc: 'Giao diện HUD E-Sports khoa học, radar lượng tử, tay cầm & tai nghe LED',
  },
  {
    id: 'botanical',
    label: 'Rừng Xanh',
    shortLabel: 'Rừng Xanh',
    swatch: '#15803d',
    accent2: '#65a30d',
    soft: '#f0fdf4',
    desc: 'Lá Monstera nhiệt đới, chậu sen đá, nấm đỏ rừng & bướm vỗ cánh',
  },
  {
    id: 'magic',
    label: 'Học Viện Phép Thuật',
    shortLabel: 'Phép Thuật',
    swatch: '#7e22ce',
    accent2: '#ca8a04',
    soft: '#faf5ff',
    desc: 'Cú đưa thư, đũa phép sao vàng, lọ thuốc sủi bọt & sách ma pháp',
  },
  {
    id: 'coffee',
    label: 'Quán Cà Phê Chill',
    shortLabel: 'Cà Phê',
    swatch: '#92400e',
    accent2: '#d97706',
    soft: '#fffbeb',
    desc: 'Ly Latte bốc khói ấm, bánh sừng bò Croissant, hạt cà phê & trà matcha',
  },
];

export const EXAM_THEME_IDS = new Set(EXAM_THEMES.map((t) => t.id));

export function normalizeExamTheme(raw) {
  const key = String(raw || '').trim().toLowerCase();
  return EXAM_THEME_IDS.has(key) ? key : '';
}

export function getExamThemeMeta(raw) {
  const id = normalizeExamTheme(raw);
  return EXAM_THEMES.find((t) => t.id === id) || EXAM_THEMES[0];
}

// =========================================================================
// FULL-SCREEN IMMERSIVE HELPERS (ALL 15 THEMES ENABLED!)
// =========================================================================
export function syncExamBodyTheme(themeId) {
  if (typeof document === 'undefined' || !document.body) return;
  const id = normalizeExamTheme(themeId);
  Array.from(document.body.classList).forEach((cls) => {
    if (cls.startsWith('exam-page-theme-')) document.body.classList.remove(cls);
  });
  if (id) {
    document.body.classList.add(`exam-page-theme-${id}`);
  }
}

export function hasCustomTfIcons(themeId) {
  return Boolean(normalizeExamTheme(themeId));
}

// =========================================================================
// CUSTOM SCULPTED A-B-C-D OPTION BADGES (ALL 15 THEMES!)
// Uses uniform classes: .mcq-letter.is-et-badge.is-badge-<id>
// with .et-shape-fill, .et-shape-accent, .et-shape-inner & .et-mcq-key
// =========================================================================
export function renderExamMcqBadge(themeId, key) {
  const id = normalizeExamTheme(themeId);
  if (!id) return `<span class="mcq-letter">${key}</span>`;

  let shapeSvg = '';

  if (id === 'noel') {
    // 6-Point Crystalline Snowflake Medallion!
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <g class="et-shape-accent" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <line x1="20" y1="2.2" x2="20" y2="37.8"/>
          <line x1="4.6" y1="11.1" x2="35.4" y2="28.9"/>
          <line x1="35.4" y1="11.1" x2="4.6" y2="28.9"/>
          <!-- 6 crystal forked tips -->
          <polyline points="17.2,5.6 20,8.2 22.8,5.6"/>
          <polyline points="17.2,34.4 20,31.8 22.8,34.4"/>
          <polyline points="6.2,14.8 9.8,14.1 9,10.5"/>
          <polyline points="33.8,25.2 30.2,25.9 31,29.5"/>
          <polyline points="31,10.5 30.2,14.1 33.8,14.8"/>
          <polyline points="9,29.5 9.8,25.9 6.2,25.2"/>
        </g>
        <!-- Crisp central ice-crystal hexagon core -->
        <polygon class="et-shape-fill" points="20,8.8 29.7,14.4 29.7,25.6 20,31.2 10.3,25.6 10.3,14.4" stroke-width="1.6" stroke-linejoin="round"/>
      </svg>
    `;
  } else if (id === 'tet') {
    // Ornate Octagonal Lucky Coin / Lì Xì Medallion
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <polygon class="et-shape-fill" points="12.5,2.5 27.5,2.5 37.5,12.5 37.5,27.5 27.5,37.5 12.5,37.5 2.5,27.5 2.5,12.5" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon class="et-shape-inner" points="14,5.8 26,5.8 34.2,14 34.2,26 26,34.2 14,34.2 5.8,26 5.8,14" fill="none" stroke-width="1" stroke-linejoin="round" opacity="0.78"/>
        <circle cx="20" cy="4.2" r="1.2" fill="#facc15"/><circle cx="20" cy="35.8" r="1.2" fill="#facc15"/>
        <circle cx="4.2" cy="20" r="1.2" fill="#facc15"/><circle cx="35.8" cy="20" r="1.2" fill="#facc15"/>
      </svg>
    `;
  } else if (id === 'midautumn') {
    // Scalloped Mooncake Seal (Bánh Trung Thu)
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <path class="et-shape-fill" d="M20 2.6 C22.8 2.6 24.4 4.3 26.8 5.2 C29.4 6.1 31.8 6.4 33.4 8.6 C35 10.8 34.6 13.2 35.5 15.8 C36.4 18.2 37.8 20 36.8 22.6 C35.9 25.1 35 27.4 33.4 29.6 C31.8 31.8 29.4 32.1 26.8 33 C24.4 33.9 22.8 37.4 20 37.4 C17.2 37.4 15.6 33.9 13.2 33 C10.6 32.1 8.2 31.8 6.6 29.6 C5 27.4 4.1 25.1 3.2 22.6 C2.2 20 3.6 18.2 4.5 15.8 C5.4 13.2 5 10.8 6.6 8.6 C8.2 6.4 10.6 6.1 13.2 5.2 C15.6 4.3 17.2 2.6 20 2.6 Z" stroke-width="1.7"/>
        <circle class="et-shape-inner" cx="20" cy="20" r="12.2" fill="none" stroke-width="1.1" stroke-dasharray="2.5 2"/>
      </svg>
    `;
  } else if (id === 'halloween') {
    // Gothic Pointed Crest with Tiny Bat Ears
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <path class="et-shape-fill" d="M8 5 L14.5 9.5 Q20 7.5 25.5 9.5 L32 5 L34.5 16 C35 25 28.5 33.5 20 37.2 C11.5 33.5 5 25 5.5 16 Z" stroke-width="1.7" stroke-linejoin="round"/>
        <path class="et-shape-inner" d="M10.5 12 Q20 10.5 29.5 12 L31 17.5 C31.2 24 26.4 30.2 20 33.4 C13.6 30.2 8.8 24 9 17.5 Z" fill="none" stroke-width="1" opacity="0.72"/>
      </svg>
    `;
  } else if (id === 'valentine') {
    // Sculpted Romantic Heart Badge
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <path class="et-shape-fill" d="M20 35.8 C20 35.8 4.2 25.6 4.2 14.8 C4.2 9.2 8.6 5.2 13.8 5.2 C16.8 5.2 19 6.8 20 9.1 C21 6.8 23.2 5.2 26.2 5.2 C31.4 5.2 35.8 9.2 35.8 14.8 C35.8 25.6 20 35.8 20 35.8 Z" stroke-width="1.7" stroke-linejoin="round"/>
        <path d="M10.2 12.2 C11.2 9.8 13 8.8 15 8.8" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity="0.58"/>
      </svg>
    `;
  } else if (id === 'teachersday') {
    // Classic Scholar Ribbon Shield / Diploma Crest (NO yellow flower!)
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <path class="et-shape-fill" d="M8 5.5 H32 V24.5 C32 30.2 26.4 34.4 20 36.8 C13.6 34.4 8 30.2 8 24.5 Z" stroke-width="1.75" stroke-linejoin="round"/>
        <path class="et-shape-inner" d="M11.2 8.8 H28.8 V23.8 C28.8 28 24.6 31.2 20 33.2 C15.4 31.2 11.2 28 11.2 23.8 Z" fill="none" stroke-width="1" opacity="0.72"/>
        <line class="et-shape-accent" x1="14" y1="3.4" x2="26" y2="3.4" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `;
  } else if (id === 'superhero') {
    // Heroic Diamond-Pentagon Emblem Shield
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <polygon class="et-shape-fill" points="9.5,5.2 30.5,5.2 37.2,14.8 20,36.6 2.8,14.8" stroke-width="1.9" stroke-linejoin="round"/>
        <polygon class="et-shape-inner" points="11.6,8.4 28.4,8.4 33.4,15.3 20,32.2 6.6,15.3" fill="none" stroke-width="1.15" stroke-linejoin="round" opacity="0.78"/>
      </svg>
    `;
  } else if (id === 'japan') {
    // 5-Petal Sakura Cherry Blossom Silhouette
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <path class="et-shape-fill" d="M20 3.2 C23.5 3.2 25.5 7 24.5 11 C28.5 8.8 33.4 10 35 13.6 C36.6 17.2 33.8 21 29.8 22.2 C33.5 24.8 34.2 29.6 31.2 32.5 C28.2 35.4 23.8 34 21.5 30.6 L20 33 L18.5 30.6 C16.2 34 11.8 35.4 8.8 32.5 C5.8 29.6 6.5 24.8 10.2 22.2 C6.2 21 3.4 17.2 5 13.6 C6.6 10 11.5 8.8 15.5 11 C14.5 7 16.5 3.2 20 3.2 Z" stroke-width="1.6" stroke-linejoin="round"/>
        <circle class="et-shape-inner" cx="20" cy="20" r="10.2" fill="none" stroke-width="0.95" opacity="0.55"/>
      </svg>
    `;
  } else if (id === 'china') {
    // Imperial Carved Square Stamp Seal (Ấn Triện Hoàng Gia Đỏ Son - Vàng Kim)
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <rect class="et-shape-fill" x="3.5" y="3.5" width="33" height="33" rx="5" stroke-width="1.9"/>
        <rect class="et-shape-inner" x="7" y="7" width="26" height="26" rx="2.5" fill="none" stroke-width="1.15" opacity="0.82"/>
        <!-- Corner fret ticks -->
        <path class="et-shape-accent" d="M7 11.5 H11.5 V7 M28.5 7 V11.5 H33 M7 28.5 H11.5 V33 M28.5 33 V28.5 H33" stroke-width="1.15" fill="none"/>
      </svg>
    `;
  } else if (id === 'space') {
    // Orbiting Planet with Tilted Ring
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <ellipse class="et-shape-accent" cx="20" cy="20.5" rx="18.2" ry="6.2" transform="rotate(-24 20 20.5)" stroke-width="1.9" fill="none"/>
        <circle class="et-shape-fill" cx="20" cy="20" r="12.6" stroke-width="1.7"/>
        <path class="et-shape-accent" d="M5.2 27 C12 24.4 27.5 17.4 34.8 14" stroke-width="2" stroke-linecap="round" opacity="0.9"/>
        <circle cx="32.5" cy="7" r="1.4" fill="#facc15"/>
      </svg>
    `;
  } else if (id === 'ocean') {
    // Scalloped Pearl Seashell
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <path class="et-shape-fill" d="M20 4.5 C29.5 4.5 36.2 11.2 35.8 20.6 C35.5 26.8 31.2 31.2 26.5 33.4 L25 36.2 H15 L13.5 33.4 C8.8 31.2 4.5 26.8 4.2 20.6 C3.8 11.2 10.5 4.5 20 4.5 Z" stroke-width="1.7" stroke-linejoin="round"/>
        <path class="et-shape-inner" d="M12 7.5 L15 32 M28 7.5 L25 32" stroke-width="1" opacity="0.48"/>
      </svg>
    `;
  } else if (id === 'cyberpunk') {
    // Sci-Fi E-Sports Chamfered HUD Hexagon + Corner Brackets
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <polygon class="et-shape-fill" points="20,3.2 34.5,11.6 34.5,28.4 20,36.8 5.5,28.4 5.5,11.6" stroke-width="1.8" stroke-linejoin="miter"/>
        <polygon class="et-shape-inner" points="20,6.6 31.5,13.3 31.5,26.7 20,33.4 8.5,26.7 8.5,13.3" fill="none" stroke-width="0.95" stroke-dasharray="4 2.5" opacity="0.82"/>
        <!-- Corner HUD reticle ticks -->
        <path class="et-shape-accent" d="M2.5 10 V6 H6.5 M37.5 10 V6 H33.5 M2.5 30 V34 H6.5 M37.5 30 V34 H33.5" stroke-width="1.5" stroke-linecap="square" fill="none"/>
      </svg>
    `;
  } else if (id === 'botanical') {
    // Organic Botanical Leaf Badge
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <path class="et-shape-fill" d="M20 3.5 C30 7.2 35.5 15.5 34.2 24.5 C33 32.5 26.6 36.4 20 36.4 C13.4 36.4 7 32.5 5.8 24.5 C4.5 15.5 10 7.2 20 3.5 Z" stroke-width="1.75" stroke-linejoin="round"/>
        <path class="et-shape-inner" d="M20 7.5 C27.2 10.6 31.5 17 30.5 23.8 C29.6 29.8 24.8 32.8 20 32.8 C15.2 32.8 10.4 29.8 9.5 23.8 C8.5 17 12.8 10.6 20 7.5 Z" fill="none" stroke-width="1" opacity="0.58"/>
      </svg>
    `;
  } else if (id === 'magic') {
    // Arcane Faceted Star-Diamond Crystal
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <polygon class="et-shape-fill" points="20,2.5 36.5,20 20,37.5 3.5,20" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon class="et-shape-inner" points="20,6.6 32.4,20 20,33.4 7.6,20" fill="none" stroke-width="1.05" opacity="0.76"/>
        <circle cx="20" cy="4.8" r="1.2" fill="#facc15"/><circle cx="20" cy="35.2" r="1.2" fill="#facc15"/>
      </svg>
    `;
  } else if (id === 'coffee') {
    // Warm Cafe Mug / Coaster Stamp Badge
    shapeSvg = `
      <svg class="et-mcq-shape" viewBox="0 0 40 40" fill="none">
        <path class="et-shape-accent" d="M31.5 14.5 H34.5 C36.8 14.5 38 16.5 38 19.5 C38 22.5 36.8 24.5 34.5 24.5 H31.5" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <circle class="et-shape-fill" cx="18.5" cy="20" r="14.6" stroke-width="1.8"/>
        <circle class="et-shape-inner" cx="18.5" cy="20" r="11.4" fill="none" stroke-width="1" stroke-dasharray="3 2" opacity="0.72"/>
      </svg>
    `;
  }

  return `
    <span class="mcq-letter is-et-badge is-badge-${id}" aria-hidden="true">
      ${shapeSvg}
      <span class="et-mcq-key">${key}</span>
    </span>
  `;
}

// =========================================================================
// CUSTOM PART II TRUE/FALSE ICONIC BUTTONS (ALL 15 THEMES!)
// =========================================================================
export function renderExamTfBtnContent(themeId, isTrue) {
  const id = normalizeExamTheme(themeId);
  if (!id) return isTrue ? 'Đúng' : 'Sai';

  let svg = '';

  if (id === 'noel') {
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <circle cx="14" cy="14.5" r="9.6" stroke="#15803d" stroke-width="3.6" stroke-dasharray="4.2 1.6"/>
          <circle cx="14" cy="14.5" r="8.8" stroke="#22c55e" stroke-width="1.4" stroke-dasharray="2.5 3.3"/>
          <circle cx="11.5" cy="5.2" r="1.7" fill="#dc2626"/><circle cx="14" cy="4.4" r="1.8" fill="#ef4444"/><circle cx="16.5" cy="5.2" r="1.7" fill="#dc2626"/>
          <polyline points="9.6,14.8 12.8,17.9 18.8,11.6" stroke="#15803d" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <path d="M8.5 22 L19.5 7.5 C21.2 5.2 24.4 7.5 22.8 9.8" stroke="#e2e8f0" stroke-width="4.4" stroke-linecap="round"/>
          <path d="M8.5 22 L19.5 7.5 C21.2 5.2 24.4 7.5 22.8 9.8" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M8.5 22 L19.5 7.5 C21.2 5.2 24.4 7.5 22.8 9.8" stroke="#dc2626" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="3.2 2.4"/>
          <path d="M19.5 22 L8.5 7.5 C6.8 5.2 3.6 7.5 5.2 9.8" stroke="#e2e8f0" stroke-width="4.4" stroke-linecap="round"/>
          <path d="M19.5 22 L8.5 7.5 C6.8 5.2 3.6 7.5 5.2 9.8" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M19.5 22 L8.5 7.5 C6.8 5.2 3.6 7.5 5.2 9.8" stroke="#dc2626" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="3.2 2.4"/>
        </svg>`;
  } else if (id === 'tet') {
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <g fill="#facc15" stroke="#ca8a04" stroke-width="0.7">
            <circle cx="14" cy="6.6" r="4.1"/><circle cx="21" cy="11.7" r="4.1"/><circle cx="18.3" cy="19.8" r="4.1"/><circle cx="9.7" cy="19.8" r="4.1"/><circle cx="7" cy="11.7" r="4.1"/>
          </g>
          <circle cx="14" cy="14" r="6.2" fill="#15803d" stroke="#fde047" stroke-width="1.2"/>
          <polyline points="11,14.2 13.2,16.5 17.5,11.8" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <g transform="translate(14,14) rotate(45)"><rect x="-2.8" y="-9.5" width="5.6" height="19" rx="1.8" fill="#dc2626" stroke="#facc15" stroke-width="1"/><rect x="-2.8" y="-5.5" width="5.6" height="2" fill="#facc15"/><rect x="-2.8" y="3.5" width="5.6" height="2" fill="#facc15"/></g>
          <g transform="translate(14,14) rotate(-45)"><rect x="-2.8" y="-9.5" width="5.6" height="19" rx="1.8" fill="#b91c1c" stroke="#fde047" stroke-width="1"/><rect x="-2.8" y="-5.5" width="5.6" height="2" fill="#fde047"/><rect x="-2.8" y="3.5" width="5.6" height="2" fill="#fde047"/></g>
        </svg>`;
  } else if (id === 'midautumn') {
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <polygon points="14,2.5 17.4,9.8 25.4,10.5 19.2,15.8 21.1,23.8 14,19.6 6.9,23.8 8.8,15.8 2.6,10.5 10.6,9.8" fill="#f59e0b" stroke="#b45309" stroke-width="1.2" stroke-linejoin="round"/>
          <circle cx="14" cy="14.2" r="5.6" fill="#059669" stroke="#fef08a" stroke-width="1"/>
          <polyline points="11.2,14.3 13.3,16.4 17.2,12.2" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <line x1="6.5" y1="21.5" x2="21.5" y2="6.5" stroke="#b45309" stroke-width="3.2" stroke-linecap="round"/>
          <circle cx="21.5" cy="6.5" r="3" fill="#dc2626" stroke="#facc15" stroke-width="1"/>
          <line x1="21.5" y1="21.5" x2="6.5" y2="6.5" stroke="#b45309" stroke-width="3.2" stroke-linecap="round"/>
          <circle cx="6.5" cy="6.5" r="3" fill="#dc2626" stroke="#facc15" stroke-width="1"/>
        </svg>`;
  } else if (id === 'halloween') {
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <path d="M14 5.5 C14 3.5 15.5 2.5 17.5 2.5" stroke="#15803d" stroke-width="2.2" stroke-linecap="round"/>
          <ellipse cx="14" cy="15.5" rx="10.2" ry="8.8" fill="#f97316" stroke="#9a3412" stroke-width="1.3"/>
          <circle cx="14" cy="15.8" r="5.8" fill="#15803d" stroke="#fde047" stroke-width="1"/>
          <polyline points="11.2,15.8 13.3,18 17.2,13.6" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <!-- Crossed Spooky Bones ✕ -->
          <g stroke="#4c1d95" stroke-width="1.2" fill="#f8fafc">
            <rect x="11.8" y="3.5" width="4.4" height="21" rx="2" transform="rotate(45 14 14)"/>
            <rect x="11.8" y="3.5" width="4.4" height="21" rx="2" transform="rotate(-45 14 14)"/>
          </g>
          <path d="M8 8 L20 20 M20 8 L8 20" stroke="#e11d48" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`;
  } else if (id === 'valentine') {
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <path d="M14 24.5 C14 24.5 3.8 17.8 3.8 10.6 C3.8 6.8 6.8 4 10.2 4 C12.2 4 13.4 5.2 14 6.6 C14.6 5.2 15.8 4 17.8 4 C21.2 4 24.2 6.8 24.2 10.6 C24.2 17.8 14 24.5 14 24.5 Z" fill="#10b981" stroke="#047857" stroke-width="1.2"/>
          <polyline points="9.8,13.2 12.8,16.2 18.4,10.2" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <!-- Crossed Cupid Arrows ✕ -->
          <line x1="6" y1="22" x2="22" y2="6" stroke="#e11d48" stroke-width="2.6" stroke-linecap="round"/>
          <polyline points="16.5,6 22,6 22,11.5" stroke="#e11d48" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="22" y1="22" x2="6" y2="6" stroke="#be123c" stroke-width="2.6" stroke-linecap="round"/>
          <polyline points="11.5,6 6,6 6,11.5" stroke="#be123c" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
  } else if (id === 'teachersday') {
    // 20/11: Blooming Red Rose + ✓ (NO yellow flower!) vs Crossed Chalk Sticks ✕
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <circle cx="14" cy="14" r="10.2" fill="#e11d48" stroke="#9f1239" stroke-width="1.2"/>
          <path d="M9.5 11.5 C11 8.5 17 8.5 18.5 11.5" stroke="#fda4af" stroke-width="1.3" fill="none"/>
          <circle cx="14" cy="14.5" r="6" fill="#15803d" stroke="#ffffff" stroke-width="1.1"/>
          <polyline points="11.2,14.6 13.3,16.8 17.2,12.4" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <!-- Crossed Red-White Chalk Sticks ✕ -->
          <rect x="11.7" y="3.8" width="4.6" height="20.4" rx="1.6" transform="rotate(45 14 14)" fill="#dc2626" stroke="#991b1b" stroke-width="1"/>
          <rect x="11.7" y="3.8" width="4.6" height="20.4" rx="1.6" transform="rotate(-45 14 14)" fill="#f8fafc" stroke="#dc2626" stroke-width="1.4"/>
        </svg>`;
  } else if (id === 'superhero') {
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <path d="M14 2.8 L23.5 6.8 V14.2 C23.5 19.6 19.2 23.6 14 25.4 C8.8 23.6 4.5 19.6 4.5 14.2 V6.8 Z" fill="#059669" stroke="#facc15" stroke-width="1.5" stroke-linejoin="round"/>
          <polyline points="9.8,14.2 12.8,17.2 18.6,11.2" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <path d="M7 6 L15 13 L12 15 L21 22" stroke="#dc2626" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M21 6 L13 13 L16 15 L7 22" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M7 6 L15 13 L12 15 L21 22" stroke="#facc15" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
  } else if (id === 'japan') {
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <g fill="#f9a8d4" stroke="#db2777" stroke-width="0.7">
            <circle cx="14" cy="6.6" r="4"/><circle cx="21" cy="11.7" r="4"/><circle cx="18.3" cy="19.8" r="4"/><circle cx="9.7" cy="19.8" r="4"/><circle cx="7" cy="11.7" r="4"/>
          </g>
          <circle cx="14" cy="14" r="6" fill="#059669" stroke="#ffffff" stroke-width="1.1"/>
          <polyline points="11.2,14.2 13.3,16.4 17.2,12" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <!-- Crossed Red Katana / Torii Bars ✕ -->
          <line x1="6.5" y1="21.5" x2="21.5" y2="6.5" stroke="#dc2626" stroke-width="3.2" stroke-linecap="round"/>
          <line x1="21.5" y1="21.5" x2="6.5" y2="6.5" stroke="#b91c1c" stroke-width="3.2" stroke-linecap="round"/>
          <line x1="8" y1="16.5" x2="11.5" y2="20" stroke="#3730a3" stroke-width="2" stroke-linecap="round"/>
          <line x1="20" y1="16.5" x2="16.5" y2="20" stroke="#3730a3" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
  } else if (id === 'china') {
    // Imperial Jade Bi-Disc ✓ vs Crossed Crimson-Gold Palace Seals ✕
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <circle cx="14" cy="14" r="10.2" fill="#059669" stroke="#d97706" stroke-width="1.8"/>
          <circle cx="14" cy="14" r="7.4" fill="none" stroke="#fde68a" stroke-width="1" stroke-dasharray="2.5 2"/>
          <polyline points="9.8,14.4 12.8,17.4 18.4,11.2" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <g transform="translate(14,14) rotate(45)"><rect x="-2.4" y="-10" width="4.8" height="20" rx="1.6" fill="#b91c1c" stroke="#facc15" stroke-width="1"/></g>
          <g transform="translate(14,14) rotate(-45)"><rect x="-2.4" y="-10" width="4.8" height="20" rx="1.6" fill="#991b1b" stroke="#facc15" stroke-width="1"/></g>
          <circle cx="14" cy="14" r="2.2" fill="#facc15"/>
        </svg>`;
  } else if (id === 'space') {
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <ellipse cx="14" cy="14.5" rx="12" ry="4.4" transform="rotate(-22 14 14.5)" stroke="#06b6d4" stroke-width="1.8"/>
          <circle cx="14" cy="14" r="7.8" fill="#059669" stroke="#a7f3d0" stroke-width="1.2"/>
          <polyline points="10.4,14.2 13,16.8 18,11.4" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <line x1="6.5" y1="6.5" x2="21.5" y2="21.5" stroke="#e11d48" stroke-width="3.2" stroke-linecap="round"/>
          <line x1="21.5" y1="6.5" x2="6.5" y2="21.5" stroke="#f97316" stroke-width="3.2" stroke-linecap="round"/>
          <circle cx="14" cy="14" r="3" fill="#fef08a" stroke="#e11d48" stroke-width="1.3"/>
        </svg>`;
  } else if (id === 'ocean') {
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <path d="M14 4 C21 4 25 9 24.6 15.6 C24.2 20 20.6 23 17.5 24 H10.5 C7.4 23 3.8 20 3.4 15.6 C3 9 7 4 14 4 Z" fill="#0d9488" stroke="#5eead4" stroke-width="1.3"/>
          <polyline points="9.8,14.4 12.8,17.4 18.4,11.2" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <line x1="6.5" y1="6.5" x2="21.5" y2="21.5" stroke="#f43f5e" stroke-width="3.2" stroke-linecap="round"/>
          <line x1="21.5" y1="6.5" x2="6.5" y2="21.5" stroke="#e11d48" stroke-width="3.2" stroke-linecap="round"/>
          <circle cx="7" cy="7" r="2" fill="#fda4af"/><circle cx="21" cy="7" r="2" fill="#fda4af"/>
        </svg>`;
  } else if (id === 'cyberpunk') {
    // Sci-Fi Cyber Core Hex ✓ vs Laser Target Crosshair ✕
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <polygon points="14,3 23.5,8.5 23.5,19.5 14,25 4.5,19.5 4.5,8.5" fill="#0f172a" stroke="#10b981" stroke-width="2"/>
          <polyline points="9.6,14.2 12.8,17.4 18.6,11.2" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <polygon points="14,3 23.5,8.5 23.5,19.5 14,25 4.5,19.5 4.5,8.5" fill="#0f172a" stroke="#f43f5e" stroke-width="2"/>
          <line x1="9.5" y1="9.5" x2="18.5" y2="18.5" stroke="#fb7185" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="18.5" y1="9.5" x2="9.5" y2="18.5" stroke="#fb7185" stroke-width="2.5" stroke-linecap="round"/>
        </svg>`;
  } else if (id === 'botanical') {
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <path d="M5.5 22.5 C5.5 11.5 11.5 5 22.5 5 C22.5 16 16.5 22.5 5.5 22.5 Z" fill="#16a34a" stroke="#14532d" stroke-width="1.3"/>
          <polyline points="10.2,14.6 13,17.4 18.4,11.4" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <line x1="6.5" y1="6.5" x2="21.5" y2="21.5" stroke="#dc2626" stroke-width="3.2" stroke-linecap="round"/>
          <line x1="21.5" y1="6.5" x2="6.5" y2="21.5" stroke="#b91c1c" stroke-width="3.2" stroke-linecap="round"/>
          <ellipse cx="10" cy="6.5" rx="2.4" ry="1.3" transform="rotate(-30 10 6.5)" fill="#16a34a"/>
        </svg>`;
  } else if (id === 'magic') {
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <polygon points="14,3 24.5,14 14,25 3.5,14" fill="#059669" stroke="#facc15" stroke-width="1.6" stroke-linejoin="round"/>
          <polyline points="9.8,14.2 12.8,17.2 18.4,11.2" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <line x1="6.5" y1="21.5" x2="20.5" y2="7.5" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>
          <line x1="21.5" y1="21.5" x2="7.5" y2="7.5" stroke="#e11d48" stroke-width="3" stroke-linecap="round"/>
          <circle cx="20.5" cy="7.5" r="2.6" fill="#facc15"/>
          <circle cx="7.5" cy="7.5" r="2.6" fill="#facc15"/>
        </svg>`;
  } else if (id === 'coffee') {
    svg = isTrue
      ? `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <circle cx="14" cy="14" r="10.2" fill="#059669" stroke="#d97706" stroke-width="1.6"/>
          <polyline points="9.8,14.4 12.8,17.4 18.4,11.2" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      : `<svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <rect x="12.2" y="3.8" width="3.6" height="20.4" rx="1.4" transform="rotate(45 14 14)" fill="#dc2626" stroke="#991b1b" stroke-width="0.9"/>
          <rect x="12.2" y="3.8" width="3.6" height="20.4" rx="1.4" transform="rotate(-45 14 14)" fill="#b45309" stroke="#78350f" stroke-width="0.9"/>
        </svg>`;
  }

  return `<span class="et-tf-ico-wrap ${isTrue ? 'is-true' : 'is-false'}" aria-hidden="true">${svg}</span>`;
}

export function renderExamPart2Legend(themeId) {
  const id = normalizeExamTheme(themeId);
  if (!hasCustomTfIcons(id)) return '';
  return `
    <span class="et-tf-legend">
      <span class="et-tf-leg-item">${renderExamTfBtnContent(id, true)}<span>Đúng</span></span>
      <span class="et-tf-leg-sep">·</span>
      <span class="et-tf-leg-item">${renderExamTfBtnContent(id, false)}<span>Sai</span></span>
    </span>
  `;
}

// =========================================================================
// FULL-VIEWPORT AMBIENT FALLING/RISING PARTICLES (ALL 15 THEMES!)
// =========================================================================
export function renderExamPageBackdrop(themeId) {
  const id = normalizeExamTheme(themeId);
  if (!id) return '';

  const particles = [
    { x: '4%', delay: '0s', dur: '13s', sz: 18 },
    { x: '11%', delay: '-6s', dur: '17s', sz: 12 },
    { x: '19%', delay: '-3.2s', dur: '15s', sz: 15 },
    { x: '28%', delay: '-9.4s', dur: '19s', sz: 11 },
    { x: '37%', delay: '-1.8s', dur: '14.5s', sz: 14 },
    { x: '48%', delay: '-7.5s', dur: '16.5s', sz: 13 },
    { x: '59%', delay: '-4.1s', dur: '18s', sz: 16 },
    { x: '68%', delay: '-11s', dur: '14s', sz: 12 },
    { x: '77%', delay: '-2.6s', dur: '16s', sz: 15 },
    { x: '86%', delay: '-8.3s', dur: '15s', sz: 17 },
    { x: '93%', delay: '-5.2s', dur: '19s', sz: 13 },
    { x: '97%', delay: '-10.5s', dur: '13.5s', sz: 14 },
  ];

  const isRising = id === 'ocean' || id === 'magic' || id === 'coffee' || id === 'cyberpunk';

  const shape = (sz, idx) => {
    if (id === 'noel') {
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"><line x1="9" y1="1.5" x2="9" y2="16.5"/><line x1="2.5" y1="5.2" x2="15.5" y2="12.8"/><line x1="15.5" y1="5.2" x2="2.5" y2="12.8"/><circle cx="9" cy="9" r="1.5" fill="currentColor"/></svg>`;
    }
    if (id === 'tet') {
      if (idx % 3 === 0) {
        return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><circle cx="9" cy="4.8" r="2.9"/><circle cx="13" cy="7.7" r="2.9"/><circle cx="11.5" cy="12.4" r="2.9"/><circle cx="6.5" cy="12.4" r="2.9"/><circle cx="5" cy="7.7" r="2.9"/><circle cx="9" cy="9" r="1.6" fill="#991b1b"/></svg>`;
      }
      if (idx % 3 === 1) {
        return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><path d="M9 1.2 L10.7 7.3 L16.8 9 L10.7 10.7 L9 16.8 L7.3 10.7 L1.2 9 L7.3 7.3 Z"/></svg>`;
      }
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><ellipse cx="9" cy="9" rx="5.5" ry="3.2" transform="rotate(-28 9 9)"/></svg>`;
    }
    if (id === 'japan') {
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><path d="M9 2 C12.5 4.5 14 9 9 15.5 C4 9 5.5 4.5 9 2 Z"/></svg>`;
    }
    if (id === 'teachersday') {
      // Rose petals & chalk stars (NO yellow flowers!)
      if (idx % 2 === 0) {
        return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><path d="M9 2.5 C13 5 14 10 9 15.5 C4 10 5 5 9 2.5 Z"/></svg>`;
      }
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><path d="M9 1.5 L10.8 7.2 L16.5 9 L10.8 10.8 L9 16.5 L7.2 10.8 L1.5 9 L7.2 7.2 Z"/></svg>`;
    }
    if (id === 'china') {
      // Auspicious Imperial Cloud / Gold Diamond Spark
      if (idx % 2 === 0) {
        return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><path d="M3 12 H15 C16.5 12 17 10 15.5 9.2 C14.5 8.5 13.5 9.2 12.8 9.2 C12 7 9.5 6.8 8.4 8.8 C6.8 8.2 4.5 9.2 4.2 10.5 C2.5 10.6 2 12 3 12 Z"/></svg>`;
      }
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><rect x="5" y="5" width="8" height="8" rx="1.2" transform="rotate(45 9 9)"/></svg>`;
    }
    if (id === 'halloween') {
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><path d="M1.5 10.5 Q5.2 4.8 9 9 Q12.8 4.8 16.5 10.5 Q12.2 9.6 9 13 Q5.8 9.6 1.5 10.5 Z"/></svg>`;
    }
    if (id === 'valentine') {
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><path d="M9 15.5s-6.5-4.1-7.8-7.8C0.1 5 1.8 2.2 4.8 2.2c1.8 0 3.1 1.1 4.2 2.4 1.1-1.3 2.4-2.4 4.2-2.4 3 0 4.7 2.8 3.6 5.5-1.3 3.7-7.8 7.8-7.8 7.8Z"/></svg>`;
    }
    if (id === 'ocean') {
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="9" r="5.5"/><path d="M6.8 6.8 A3.2 3.2 0 0 1 9.8 5.8" stroke-linecap="round"/></svg>`;
    }
    if (id === 'cyberpunk') {
      // Sci-fi HUD data hexes & plus crosshairs
      if (idx % 2 === 0) {
        return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="9,2 15,5.5 15,12.5 9,16 3,12.5 3,5.5"/></svg>`;
      }
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="9" y1="3.5" x2="9" y2="14.5"/><line x1="3.5" y1="9" x2="14.5" y2="9"/></svg>`;
    }
    if (id === 'botanical') {
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><ellipse cx="9" cy="9" rx="6" ry="3.2" transform="rotate(-32 9 9)"/></svg>`;
    }
    if (id === 'coffee') {
      if (idx % 2 === 0) {
        return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M9 15 Q5.5 11 9 8.5 Q12.5 6 9 2.5"/></svg>`;
      }
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><ellipse cx="9" cy="9" rx="5.5" ry="3.8" transform="rotate(-24 9 9)"/></svg>`;
    }
    if (id === 'superhero') {
      if (idx % 2 === 0) {
        return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><polygon points="10.5,1.5 4.5,10 9,10 7.5,16.5 13.5,8 9,8"/></svg>`;
      }
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><polygon points="9,1.5 11.2,6.8 16.8,7.2 12.4,10.8 13.8,16.5 9,13.4 4.2,16.5 5.6,10.8 1.2,7.2 6.8,6.8"/></svg>`;
    }
    // Stars / sparkles for midautumn, space, magic
    return `<svg width="${sz}" height="${sz}" viewBox="0 0 18 18" fill="currentColor"><path d="M9 1.5 L11 7 L16.5 9 L11 11 L9 16.5 L7 11 L1.5 9 L7 7 Z"/></svg>`;
  };

  const tetFireworks =
    id === 'tet'
      ? `
        <svg class="et-tet-firework is-fw-1" viewBox="0 0 80 80" fill="none">
          <g stroke="#fde047" stroke-width="1.8" stroke-linecap="round">
            <line x1="40" y1="6" x2="40" y2="20"/><line x1="40" y1="60" x2="40" y2="74"/>
            <line x1="6" y1="40" x2="20" y2="40"/><line x1="60" y1="40" x2="74" y2="40"/>
            <line x1="16" y1="16" x2="26" y2="26"/><line x1="54" y1="54" x2="64" y2="64"/>
            <line x1="64" y1="16" x2="54" y2="26"/><line x1="26" y1="54" x2="16" y2="64"/>
          </g>
          <g fill="#fef08a">
            <circle cx="40" cy="4" r="2"/><circle cx="40" cy="76" r="2"/><circle cx="4" cy="40" r="2"/><circle cx="76" cy="40" r="2"/>
            <circle cx="14" cy="14" r="1.7"/><circle cx="66" cy="66" r="1.7"/><circle cx="66" cy="14" r="1.7"/><circle cx="14" cy="66" r="1.7"/>
          </g>
          <circle cx="40" cy="40" r="4" fill="#fbbf24"/>
        </svg>
        <svg class="et-tet-firework is-fw-2" viewBox="0 0 80 80" fill="none">
          <g stroke="#fda4af" stroke-width="1.7" stroke-linecap="round">
            <line x1="40" y1="8" x2="40" y2="22"/><line x1="40" y1="58" x2="40" y2="72"/>
            <line x1="8" y1="40" x2="22" y2="40"/><line x1="58" y1="40" x2="72" y2="40"/>
            <line x1="18" y1="18" x2="28" y2="28"/><line x1="52" y1="52" x2="62" y2="62"/>
            <line x1="62" y1="18" x2="52" y2="28"/><line x1="28" y1="52" x2="18" y2="62"/>
          </g>
          <g fill="#fde047">
            <circle cx="40" cy="5" r="1.8"/><circle cx="40" cy="75" r="1.8"/><circle cx="5" cy="40" r="1.8"/><circle cx="75" cy="40" r="1.8"/>
          </g>
          <circle cx="40" cy="40" r="3.5" fill="#fde047"/>
        </svg>
        <svg class="et-tet-firework is-fw-3" viewBox="0 0 80 80" fill="none">
          <g stroke="#facc15" stroke-width="1.6" stroke-linecap="round">
            <line x1="40" y1="10" x2="40" y2="23"/><line x1="40" y1="57" x2="40" y2="70"/>
            <line x1="10" y1="40" x2="23" y2="40"/><line x1="57" y1="40" x2="70" y2="40"/>
            <line x1="19" y1="19" x2="28" y2="28"/><line x1="52" y1="52" x2="61" y2="61"/>
            <line x1="61" y1="19" x2="52" y2="28"/><line x1="28" y1="52" x2="19" y2="61"/>
          </g>
          <circle cx="40" cy="40" r="3.2" fill="#fef08a"/>
        </svg>
      `
      : '';

  return `
    <div class="et-full-backdrop is-${id} ${isRising ? 'is-rising' : ''}" aria-hidden="true">
      ${tetFireworks}
      ${particles
        .map(
          (p, idx) =>
            `<span class="et-sky-particle ${idx % 2 === 1 ? 'is-alt' : ''}" style="left:${p.x}; animation-delay:${p.delay}; animation-duration:${p.dur};">${shape(p.sz, idx)}</span>`
        )
        .join('')}
    </div>
  `;
}

// =========================================================================
// CRISP ICON FOR THEME PICKER PILLS & QUICK-TEST BAR
// =========================================================================
export function renderExamThemeIcon(themeId, size = 15) {
  const id = normalizeExamTheme(themeId);
  const common = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;

  if (id === 'noel') {
    return `<svg ${common}><line x1="12" y1="2.5" x2="12" y2="21.5"/><line x1="3.8" y1="7.2" x2="20.2" y2="16.8"/><line x1="20.2" y1="7.2" x2="3.8" y2="16.8"/><polyline points="9.5 5.2 12 7.5 14.5 5.2"/><polyline points="9.5 18.8 12 16.5 14.5 18.8"/></svg>`;
  }
  if (id === 'tet') {
    return `<svg ${common}><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M5 7.5 Q12 12 19 7.5"/><circle cx="12" cy="11.5" r="2.1"/></svg>`;
  }
  if (id === 'midautumn') {
    return `<svg ${common}><polygon points="12 2.5 14.9 8.8 21.5 9.5 16.5 14 17.9 20.5 12 17.2 6.1 20.5 7.5 14 2.5 9.5 9.1 8.8 12 2.5"/></svg>`;
  }
  if (id === 'halloween') {
    return `<svg ${common}><path d="M12 3 C7.2 3 4 6.3 4 10.5 C4 13.2 5.4 15.2 7.2 16.4 V19.5 A1.5 1.5 0 0 0 8.7 21 H15.3 A1.5 1.5 0 0 0 16.8 19.5 V16.4 C18.6 15.2 20 13.2 20 10.5 C20 6.3 16.8 3 12 3 Z"/><circle cx="9.2" cy="11.2" r="1.4" fill="currentColor"/><circle cx="14.8" cy="11.2" r="1.4" fill="currentColor"/><line x1="10" y1="18" x2="10" y2="21"/><line x1="14" y1="18" x2="14" y2="21"/></svg>`;
  }
  if (id === 'valentine') {
    return `<svg ${common}><path d="M12 20.2s-7.2-4.6-9-8.8C1.7 8.4 3.5 5 6.8 5c2 0 3.7 1.1 5.2 2.8C13.5 6.1 15.2 5 17.2 5c3.3 0 5.1 3.4 3.8 6.4-1.8 4.2-9 8.8-9 8.8Z"/></svg>`;
  }
  if (id === 'teachersday') {
    return `<svg ${common}><path d="M2 10 L12 5 L22 10 L12 15 Z"/><path d="M6 12 V17 C6 18.8 8.7 20 12 20 C15.3 20 18 18.8 18 17 V12"/><line x1="22" y1="10" x2="22" y2="16"/></svg>`;
  }
  if (id === 'superhero') {
    return `<svg ${common}><path d="M12 2.5 L4.5 5.8 V11.8 C4.5 16.8 7.8 20.4 12 22 C16.2 20.4 19.5 16.8 19.5 11.8 V5.8 Z"/><polyline points="12.6 7.5 9.8 12.4 12.6 12.4 11.4 16.8"/></svg>`;
  }
  if (id === 'japan') {
    return `<svg ${common}><path d="M3 6.5 Q12 4 21 6.5"/><line x1="5" y1="10.5" x2="19" y2="10.5"/><line x1="7.5" y1="6.5" x2="7.5" y2="21"/><line x1="16.5" y1="6.5" x2="16.5" y2="21"/><line x1="12" y1="6" x2="12" y2="10.5"/></svg>`;
  }
  if (id === 'china') {
    return `<svg ${common}><path d="M4 11 Q12 5 20 11"/><path d="M6 15.5 Q12 11 18 15.5"/><line x1="12" y1="3" x2="12" y2="6.5"/><line x1="8" y1="15.5" x2="8" y2="21"/><line x1="16" y1="15.5" x2="16" y2="21"/><line x1="5" y1="21" x2="19" y2="21"/></svg>`;
  }
  if (id === 'space') {
    return `<svg ${common}><path d="M12 2.5 C15.5 5.5 17 9.5 16.2 14.5 L12 18 L7.8 14.5 C7 9.5 8.5 5.5 12 2.5 Z"/><circle cx="12" cy="9.5" r="1.8"/><path d="M7.8 13 L4.5 15.5 L6.8 17.8"/><path d="M16.2 13 L19.5 15.5 L17.2 17.8"/><line x1="12" y1="18" x2="12" y2="21.5"/></svg>`;
  }
  if (id === 'ocean') {
    return `<svg ${common}><path d="M2.5 13 C5 10 7.5 10 9.5 12.5 C11.5 15 14 15 16.5 12.5 C18.5 10.5 20 10.5 21.5 12"/><path d="M2.5 17.5 C5 14.5 7.5 14.5 9.5 17 C11.5 19.5 14 19.5 16.5 17 C18.5 15 20 15 21.5 16.5"/><circle cx="12" cy="6.5" r="2.2"/></svg>`;
  }
  if (id === 'cyberpunk') {
    return `<svg ${common}><polygon points="12 2.5 20.5 7.2 20.5 16.8 12 21.5 3.5 16.8 3.5 7.2"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="6.5" x2="12" y2="9"/><line x1="12" y1="15" x2="12" y2="17.5"/></svg>`;
  }
  if (id === 'botanical') {
    return `<svg ${common}><path d="M5 19 C5 10 10 4.5 19.5 4.5 C19.5 14 14 19 5 19 Z"/><path d="M5 19 L14 10"/><path d="M10.5 13.5 L10 9.5"/><path d="M10.5 13.5 L14.5 14"/></svg>`;
  }
  if (id === 'magic') {
    return `<svg ${common}><line x1="4" y1="20" x2="15.5" y2="8.5"/><path d="M17.5 3.5 L18.3 5.7 L20.5 6.5 L18.3 7.3 L17.5 9.5 L16.7 7.3 L14.5 6.5 L16.7 5.7 Z"/><circle cx="11" cy="5.5" r="1" fill="currentColor"/><circle cx="19" cy="13" r="1" fill="currentColor"/></svg>`;
  }
  if (id === 'coffee') {
    return `<svg ${common}><path d="M4 9.5 H16 V15.5 C16 18.2 13.8 20 10 20 C6.2 20 4 18.2 4 15.5 Z"/><path d="M16 10.5 H18.5 C20 10.5 21 11.6 21 13 C21 14.4 20 15.5 18.5 15.5 H16"/><path d="M8 6.5 C8 5.2 9 4.5 9 3.5"/><path d="M12 6.5 C12 5.2 13 4.5 13 3.5"/></svg>`;
  }
  return `<svg ${common}><rect x="4" y="4" width="16" height="16" rx="4"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="14" y2="13"/></svg>`;
}

export function renderExamThemePickerHtml({ inputName, selectedTheme = '' }) {
  const cur = normalizeExamTheme(selectedTheme);
  return `
    <div class="et-picker-grid" data-et-picker="${inputName}">
      ${EXAM_THEMES.map((t) => {
        const active = t.id === cur;
        return `
          <label class="et-pick-pill ${active ? 'is-selected' : ''}" style="--et-swatch:${t.swatch}; --et-soft:${t.soft};" title="${t.desc}">
            <input type="radio" name="${inputName}" value="${t.id}" ${active ? 'checked' : ''} />
            <span class="et-pick-ico">${renderExamThemeIcon(t.id, 14)}</span>
            <span class="et-pick-lbl">${t.shortLabel}</span>
          </label>
        `;
      }).join('')}
    </div>
  `;
}

export function bindExamThemePicker(containerEl, inputName) {
  if (!containerEl) return;
  const radios = containerEl.querySelectorAll(`input[name="${inputName}"]`);
  radios.forEach((rad) => {
    rad.addEventListener('change', () => {
      const val = containerEl.querySelector(`input[name="${inputName}"]:checked`)?.value || '';
      containerEl.querySelectorAll(`[data-et-picker="${inputName}"] .et-pick-pill`).forEach((pill) => {
        const inp = pill.querySelector('input');
        pill.classList.toggle('is-selected', Boolean(inp && inp.value === val));
      });
    });
  });
}

// =========================================================================
// 1. ANIMATED SCENIC CORNER ARTWORK FOR TOPBAR & RESULT HERO (ALL 15 THEMES!)
// =========================================================================
export function renderExamCornerArt(themeId) {
  const id = normalizeExamTheme(themeId);
  if (!id) return '';

  if (id === 'tet') {
    // TẾT NGUYÊN ĐÁN — ĐÊM GIAO THỪA PHÁO HOA LUNG LINH (Crisp Flat Gold & Ivory Art on Ruby Lacquer!)
    return `
      <div class="et-corner-art is-tet" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <!-- Golden Spring Blossom Branch -->
          <path d="M320 12 C276 18, 228 24, 174 38" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round" opacity="0.68"/>
          <path d="M248 22 C234 36, 218 46, 200 54" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round" opacity="0.58"/>
          <!-- Sparkling Golden New Year's Eve Firework Burst #1 -->
          <g transform="translate(114,42)">
            <g class="et-anim-firework">
              <g stroke="#fde047" stroke-width="1.8" stroke-linecap="round">
                <line x1="0" y1="-22" x2="0" y2="-11"/><line x1="0" y1="11" x2="0" y2="22"/>
                <line x1="-22" y1="0" x2="-11" y2="0"/><line x1="11" y1="0" x2="22" y2="0"/>
                <line x1="-15.5" y1="-15.5" x2="-8" y2="-8"/><line x1="8" y1="8" x2="15.5" y2="15.5"/>
                <line x1="15.5" y1="-15.5" x2="8" y2="-8"/><line x1="-8" y1="8" x2="-15.5" y2="15.5"/>
              </g>
              <g stroke="#fda4af" stroke-width="1.4" stroke-linecap="round">
                <line x1="-8.5" y1="-20" x2="-4.5" y2="-12"/><line x1="8.5" y1="20" x2="4.5" y2="12"/>
                <line x1="20" y1="-8.5" x2="12" y2="-4.5"/><line x1="-20" y1="8.5" x2="-12" y2="4.5"/>
              </g>
              <circle cx="0" cy="-24" r="1.8" fill="#fef08a"/><circle cx="0" cy="24" r="1.8" fill="#fef08a"/>
              <circle cx="-24" cy="0" r="1.8" fill="#fef08a"/><circle cx="24" cy="0" r="1.8" fill="#fef08a"/>
              <circle cx="0" cy="0" r="3.4" fill="#facc15"/>
            </g>
          </g>
          <!-- Mini Firework Burst #2 -->
          <g transform="translate(168,24)">
            <g class="et-anim-firework d2">
              <g stroke="#fda4af" stroke-width="1.5" stroke-linecap="round">
                <line x1="0" y1="-13" x2="0" y2="-6"/><line x1="0" y1="6" x2="0" y2="13"/>
                <line x1="-13" y1="0" x2="-6" y2="0"/><line x1="6" y1="0" x2="13" y2="0"/>
                <line x1="-9" y1="-9" x2="-4.5" y2="-4.5"/><line x1="4.5" y1="4.5" x2="9" y2="9"/>
                <line x1="9" y1="-9" x2="4.5" y2="-4.5"/><line x1="-4.5" y1="4.5" x2="-9" y2="9"/>
              </g>
              <circle cx="0" cy="0" r="2.2" fill="#fde047"/>
            </g>
          </g>
          <!-- Glowing Red-Gold Festival Lantern (Swaying) -->
          <g transform="translate(288,16)">
            <g class="et-anim-sway">
              <line x1="0" y1="-16" x2="0" y2="4" stroke="#facc15" stroke-width="1.8"/>
              <rect x="-8" y="4" width="16" height="4.5" rx="1.4" fill="#facc15"/>
              <ellipse cx="0" cy="21" rx="15" ry="16" fill="#dc2626" stroke="#fde047" stroke-width="1.6"/>
              <ellipse cx="0" cy="21" rx="8.5" ry="15" fill="#ef4444" stroke="#fde047" stroke-width="1.2"/>
              <circle class="et-anim-twinkle" cx="0" cy="21" r="4.5" fill="#fef08a" opacity="0.88"/>
              <rect x="-8" y="35.5" width="16" height="4.5" rx="1.4" fill="#facc15"/>
              <line x1="0" y1="40" x2="0" y2="57" stroke="#facc15" stroke-width="2.2" stroke-linecap="round"/>
              <line x1="-4.5" y1="40" x2="-5.5" y2="52" stroke="#fde047" stroke-width="1.3" stroke-linecap="round"/>
              <line x1="4.5" y1="40" x2="5.5" y2="52" stroke="#fde047" stroke-width="1.3" stroke-linecap="round"/>
            </g>
          </g>
          <!-- Golden Lucky Lì Xì Envelope (Floating) -->
          <g transform="translate(232,58) rotate(-8)">
            <g class="et-anim-float">
              <rect x="-13" y="-19" width="26" height="36" rx="4" fill="#dc2626" stroke="#fde047" stroke-width="1.7"/>
              <path d="M-13 -11 Q0 -1 13 -11" stroke="#fde047" stroke-width="1.5" fill="#991b1b"/>
              <circle class="et-anim-twinkle" cx="0" cy="-3" r="5.5" fill="#facc15" stroke="#b45309" stroke-width="1"/>
              <rect x="-2" y="-5" width="4" height="4" fill="#b91c1c"/>
              <line x1="-7" y1="10" x2="7" y2="10" stroke="#fef08a" stroke-width="1.4" stroke-linecap="round"/>
            </g>
          </g>
          <!-- Traditional Bánh Chưng Xanh -->
          <g transform="translate(178,66) rotate(4)">
            <rect x="-15" y="-15" width="30" height="30" rx="4.5" fill="#15803d" stroke="#fde047" stroke-width="1.5"/>
            <line x1="-15" y1="-5" x2="15" y2="-5" stroke="#fef08a" stroke-width="2"/>
            <line x1="-15" y1="5" x2="15" y2="5" stroke="#fef08a" stroke-width="2"/>
            <line x1="-5" y1="-15" x2="-5" y2="15" stroke="#fef08a" stroke-width="2"/>
            <line x1="5" y1="-15" x2="5" y2="15" stroke="#fef08a" stroke-width="2"/>
          </g>
          <!-- Blooming Golden Hoa Mai & Pink Hoa Đào -->
          <g transform="translate(248,22)">
            <g class="et-anim-spin-slow">
              <circle cx="0" cy="-6.8" r="4.6" fill="#fde047"/><circle cx="6.4" cy="-2" r="4.6" fill="#fde047"/><circle cx="4" cy="5.4" r="4.6" fill="#fde047"/><circle cx="-4" cy="5.4" r="4.6" fill="#fde047"/><circle cx="-6.4" cy="-2" r="4.6" fill="#fde047"/><circle cx="0" cy="0" r="2.5" fill="#b91c1c"/>
            </g>
          </g>
          <g transform="translate(204,35) scale(0.9)">
            <circle cx="0" cy="-6.8" r="4.6" fill="#fda4af"/><circle cx="6.4" cy="-2" r="4.6" fill="#fda4af"/><circle cx="4" cy="5.4" r="4.6" fill="#fda4af"/><circle cx="-4" cy="5.4" r="4.6" fill="#fda4af"/><circle cx="-6.4" cy="-2" r="4.6" fill="#fda4af"/><circle cx="0" cy="0" r="2.5" fill="#fde047"/>
          </g>
          <!-- Twinkling Gold Stardust -->
          <path class="et-anim-twinkle d1" d="M84 22 L86 27 L91 29 L86 31 L84 36 L82 31 L77 29 L82 27 Z" fill="#fef08a"/>
          <path class="et-anim-twinkle d3" d="M144 68 L145.6 72 L149.6 73.6 L145.6 75.2 L144 79.2 L142.4 75.2 L138.4 73.6 L142.4 72 Z" fill="#fde047"/>
          <circle class="et-anim-twinkle d2" cx="212" cy="14" r="2.2" fill="#fef08a"/>
        </svg>
      </div>
    `;
  }

  if (id === 'midautumn') {
    return `
      <div class="et-corner-art is-midautumn" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle class="et-anim-twinkle" cx="268" cy="36" r="28" fill="#fef08a" opacity="0.85"/>
          <circle cx="268" cy="36" r="22" fill="#fde047" opacity="0.78"/>
          <path d="M214 54 H260 C268 54 271 48 265 45 C260 42 254 46 250 46 C246 40 235 40 231 46 C223 45 215 48 214 54 Z" fill="#fff7ed" stroke="#f59e0b" stroke-width="1.3"/>
          <g transform="translate(278,60)">
            <g class="et-anim-float">
              <circle cx="-18" cy="-8" r="7" fill="#facc15"/><circle cx="18" cy="-8" r="7" fill="#facc15"/>
              <circle cx="-20" cy="4" r="6.5" fill="#fef08a"/><circle cx="20" cy="4" r="6.5" fill="#fef08a"/>
              <ellipse cx="0" cy="0" rx="18" ry="15" fill="#dc2626" stroke="#facc15" stroke-width="1.8"/>
              <polygon points="0,-21 -5,-12 5,-12" fill="#facc15" stroke="#b45309" stroke-width="1"/>
              <circle cx="0" cy="-12" r="3.2" fill="#ef4444"/>
              <ellipse cx="-7.5" cy="-3" rx="4.5" ry="3.8" fill="#ffffff"/><ellipse cx="7.5" cy="-3" rx="4.5" ry="3.8" fill="#ffffff"/>
              <circle cx="-7.2" cy="-2.8" r="2.2" fill="#1e293b"/><circle cx="7.2" cy="-2.8" r="2.2" fill="#1e293b"/>
              <ellipse cx="0" cy="4" rx="5.5" ry="3.4" fill="#22c55e" stroke="#facc15" stroke-width="1"/>
              <path d="M-9 9 Q0 14 9 9" stroke="#fef08a" stroke-width="2" stroke-linecap="round" fill="none"/>
            </g>
          </g>
          <g transform="translate(206,34)">
            <g class="et-anim-sway">
              <line x1="0" y1="-34" x2="0" y2="-16" stroke="#b45309" stroke-width="1.6"/>
              <polygon points="0,-17 4.8,-5 17,-5 7.2,2.6 10.6,15 0,7.6 -10.6,15 -7.2,2.6 -17,-5 -4.8,-5" fill="#ef4444" stroke="#facc15" stroke-width="1.8" stroke-linejoin="round"/>
              <circle class="et-anim-twinkle" cx="0" cy="0" r="3.8" fill="#fde047"/>
              <line x1="0" y1="10" x2="0" y2="25" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/>
            </g>
          </g>
          <g transform="translate(152,62)">
            <circle cx="0" cy="0" r="18" fill="#d97706" stroke="#92400e" stroke-width="1.5"/>
            <circle cx="0" cy="0" r="14.5" fill="#f59e0b" stroke="#fef3c7" stroke-width="1.1" stroke-dasharray="3 2"/>
            <rect x="-7.5" y="-7.5" width="15" height="15" rx="3" fill="none" stroke="#92400e" stroke-width="1.3"/>
            <path d="M-4 -2 H4 M0 -5 V5 M-3.5 3.5 H3.5" stroke="#78350f" stroke-width="1.4" stroke-linecap="round"/>
          </g>
          <g transform="translate(116,24) scale(0.85)">
            <g class="et-anim-sway d2">
              <line x1="0" y1="-24" x2="0" y2="-4" stroke="#b45309" stroke-width="1.6"/>
              <rect x="-5" y="-4" width="10" height="3" fill="#facc15"/>
              <ellipse cx="0" cy="10" rx="11" ry="12" fill="#dc2626"/>
              <ellipse cx="0" cy="10" rx="5.5" ry="11.5" stroke="#fde047" stroke-width="1.1" fill="none"/>
              <rect x="-5" y="21" width="10" height="3" fill="#facc15"/>
              <line x1="0" y1="24" x2="0" y2="35" stroke="#dc2626" stroke-width="1.8" stroke-linecap="round"/>
            </g>
          </g>
          <path class="et-anim-twinkle d2" d="M84 22 L86 27 L91 29 L86 31 L84 36 L82 31 L77 29 L82 27 Z" fill="#f59e0b"/>
        </svg>
      </div>
    `;
  }

  if (id === 'noel') {
    // REDRAWN CRISP NOEL CORNER ART: Twinkling Tree + Swaying Stocking + Sculpted Striped Candy Cane with Ribbon + Symmetrical 6-Fold Crystal Snowflake!
    return `
      <div class="et-corner-art is-noel" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M90 0 H320 V9 C308 16 302 25 296 10 C288 20 280 28 274 11 C264 22 258 14 248 9 C238 24 230 18 222 10 C212 20 206 14 196 8 C184 22 176 16 168 9 C156 18 148 12 138 7 C124 16 112 10 90 4 Z" fill="#bae6fd" opacity="0.72"/>
          <!-- Christmas Tree with twinkling star & bulbs -->
          <g transform="translate(280,54)">
            <rect x="-5" y="22" width="10" height="12" rx="1.5" fill="#78350f"/>
            <polygon points="0,-32 -16,-8 16,-8" fill="#15803d"/>
            <polygon points="0,-18 -22,8 22,8" fill="#166534"/>
            <polygon points="0,-4 -26,24 26,24" fill="#14532d"/>
            <path d="M-12 -11 Q0 -6 12 -11" stroke="#f0f9ff" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M-17 4 Q0 10 17 4" stroke="#f0f9ff" stroke-width="2.2" stroke-linecap="round"/>
            <polygon class="et-anim-twinkle" points="0,-40 2.5,-34 9,-34 3.8,-30 5.8,-24 0,-27.8 -5.8,-24 -3.8,-30 -9,-34 -2.5,-34" fill="#facc15" stroke="#ca8a04" stroke-width="0.8"/>
            <circle class="et-anim-twinkle d1" cx="-7" cy="-3" r="3" fill="#ef4444"/>
            <circle class="et-anim-twinkle d2" cx="8" cy="2" r="3" fill="#facc15"/>
            <circle class="et-anim-twinkle d3" cx="-11" cy="14" r="3.2" fill="#38bdf8"/>
            <circle class="et-anim-twinkle d1" cx="3" cy="16" r="3.2" fill="#ef4444"/>
            <circle class="et-anim-twinkle d2" cx="14" cy="14" r="2.8" fill="#facc15"/>
          </g>
          <!-- Swaying Noel Stocking -->
          <g transform="translate(226,48) rotate(8)">
            <g class="et-anim-sway">
              <path d="M-8 -18 H10 V6 C10 14 4 20 -6 21 C-14 22 -20 18 -20 11 C-20 5 -14 2 -8 2 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.2"/>
              <rect x="-10" y="-23" width="22" height="8" rx="3.5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
              <path d="M-16 11 C-16 7 -13 5 -10 5" stroke="#fca5a5" stroke-width="2" stroke-linecap="round"/>
              <circle cx="2" cy="-5" r="2.5" fill="#fde047"/>
            </g>
          </g>
          <!-- Redrawn Crisp Striped Candy Cane with Red Satin Bow -->
          <g transform="translate(178,56) rotate(-14)">
            <g class="et-anim-sway d2">
              <path d="M5 24 V-6 C5 -15 -9 -15 -9 -6" stroke="#94a3b8" stroke-width="9.4" stroke-linecap="round" fill="none"/>
              <path d="M5 24 V-6 C5 -15 -9 -15 -9 -6" stroke="#ffffff" stroke-width="7.4" stroke-linecap="round" fill="none"/>
              <path d="M5 24 V-6 C5 -15 -9 -15 -9 -6" stroke="#dc2626" stroke-width="7.4" stroke-linecap="butt" stroke-dasharray="4.5 5.2" fill="none"/>
              <!-- Cute red bow at cane neck -->
              <path d="M5 4 L-4 -1 C-6 2 -6 6 -4 8 Z" fill="#dc2626" stroke="#991b1b" stroke-width="0.9"/>
              <path d="M5 4 L14 -1 C16 2 16 6 14 8 Z" fill="#dc2626" stroke="#991b1b" stroke-width="0.9"/>
              <circle cx="5" cy="4" r="2.4" fill="#facc15" stroke="#b45309" stroke-width="0.8"/>
            </g>
          </g>
          <!-- Redrawn Symmetrical 6-Fold Crystalline Snowflake (Slow Spin!) -->
          <g transform="translate(132,38)">
            <g class="et-anim-spin-slow" stroke="#0284c7" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <line x1="0" y1="-17" x2="0" y2="17"/>
              <line x1="-14.7" y1="-8.5" x2="14.7" y2="8.5"/>
              <line x1="14.7" y1="-8.5" x2="-14.7" y2="8.5"/>
              <polyline points="-3.6,-12.6 0,-9.2 3.6,-12.6"/>
              <polyline points="-3.6,12.6 0,9.2 3.6,12.6"/>
              <polyline points="-12.6,-3.2 -8,-4.6 -9,-9.4"/>
              <polyline points="12.6,3.2 8,4.6 9,9.4"/>
              <polyline points="9,-9.4 8,-4.6 12.6,-3.2"/>
              <polyline points="-9,9.4 -8,4.6 -12.6,3.2"/>
              <polygon points="0,-4.8 4.2,-2.4 4.2,2.4 0,4.8 -4.2,2.4 -4.2,-2.4" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.4"/>
            </g>
          </g>
          <!-- Mini Crystal Snowflake -->
          <g transform="translate(92,56)">
            <g class="et-anim-spin-slow" stroke="#38bdf8" stroke-width="1.45" stroke-linecap="round" opacity="0.88">
              <line x1="0" y1="-10" x2="0" y2="10"/><line x1="-8.7" y1="-5" x2="8.7" y2="5"/><line x1="8.7" y1="-5" x2="-8.7" y2="5"/>
              <circle cx="0" cy="0" r="2.2" fill="#e0f2fe"/>
            </g>
          </g>
        </svg>
      </div>
    `;
  }

  if (id === 'halloween') {
    return `
      <div class="et-corner-art is-halloween" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <g stroke="#6d28d9" stroke-width="1.2" opacity="0.42">
            <line x1="320" y1="0" x2="222" y2="8"/><line x1="320" y1="0" x2="236" y2="44"/>
            <line x1="320" y1="0" x2="268" y2="74"/><line x1="320" y1="0" x2="306" y2="88"/>
            <path d="M292 2 Q294 17 302 26 Q310 31 318 31"/><path d="M266 5 Q270 30 286 46 Q299 56 316 58"/>
          </g>
          <circle cx="164" cy="34" r="20" fill="#fed7aa" opacity="0.88"/>
          <path d="M160 15 A19 19 0 1 0 180 46 A15 15 0 1 1 160 15 Z" fill="#fb923c" opacity="0.78"/>
          <g transform="translate(278,56)">
            <path d="M0 -22 C-14 -22 -22 -12 -22 0 C-22 8 -17 13 -12 16 V23 C-12 25 -10 26 -8 26 H8 C10 26 12 25 12 23 V16 C17 13 22 8 22 0 C22 -12 14 -22 0 -22 Z" fill="#f8fafc" stroke="#312e81" stroke-width="2"/>
            <ellipse cx="-8" cy="-1" rx="5.2" ry="6" fill="#1e1b4b"/><ellipse cx="8" cy="-1" rx="5.2" ry="6" fill="#1e1b4b"/>
            <circle class="et-anim-flicker" cx="-7" cy="-2" r="1.8" fill="#fb923c"/><circle class="et-anim-flicker" cx="9" cy="-2" r="1.8" fill="#fb923c"/>
            <path d="M0 6 L-3.2 12 H3.2 Z" fill="#1e1b4b"/>
            <line x1="-6" y1="18" x2="-6" y2="25.5" stroke="#312e81" stroke-width="1.6"/><line x1="0" y1="18" x2="0" y2="25.5" stroke="#312e81" stroke-width="1.6"/><line x1="6" y1="18" x2="6" y2="25.5" stroke="#312e81" stroke-width="1.6"/>
          </g>
          <g transform="translate(222,62)">
            <path d="M0 -17 C0 -22 3 -25 7 -26" stroke="#15803d" stroke-width="3" stroke-linecap="round"/>
            <ellipse cx="-10" cy="0" rx="13" ry="16" fill="#ea580c" stroke="#9a3412" stroke-width="1.3"/>
            <ellipse cx="10" cy="0" rx="13" ry="16" fill="#ea580c" stroke="#9a3412" stroke-width="1.3"/>
            <ellipse cx="0" cy="0" rx="13" ry="17.5" fill="#f97316" stroke="#9a3412" stroke-width="1.3"/>
            <g class="et-anim-flicker">
              <polygon points="-10,-4 -4,-10 -2,-2" fill="#fef08a"/><polygon points="10,-4 4,-10 2,-2" fill="#fef08a"/>
              <polygon points="0,-1 -2.5,3 2.5,3" fill="#fef08a"/>
              <path d="M-12 6 L-8 11 L-4 7 L0 12 L4 7 L8 11 L12 6 L9 13 L0 14 L-9 13 Z" fill="#fef08a"/>
            </g>
          </g>
          <g transform="translate(166,64)">
            <path d="M-11 -11 L-17 -22 L-5 -15 Z" fill="#ea580c"/><path d="M11 -11 L17 -22 L5 -15 Z" fill="#ea580c"/>
            <circle cx="0" cy="0" r="14" fill="#7c3aed" stroke="#4c1d95" stroke-width="1.5"/>
            <path class="et-anim-flicker" d="M-9 -4 L-3 -1 L-8 1 Z M9 -4 L3 -1 L8 1 Z" fill="#fde047"/>
            <path d="M-7 6 Q0 12 7 6" stroke="#fde047" stroke-width="2" stroke-linecap="round" fill="none"/>
          </g>
          <path class="et-anim-float" d="M104 28 Q112 18 120 26 Q128 18 136 28 Q127 26 120 33 Q113 26 104 28 Z" fill="#312e81" opacity="0.85"/>
          <path class="et-anim-float d2" d="M196 20 Q202 13 208 19 Q214 13 220 20 Q213 18.5 208 23.5 Q203 18.5 196 20 Z" fill="#4c1d95" opacity="0.75"/>
        </svg>
      </div>
    `;
  }

  if (id === 'valentine') {
    return `
      <div class="et-corner-art is-valentine" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M320 14 C272 22, 238 42, 186 38 C154 36, 128 22, 92 26" stroke="#f43f5e" stroke-width="2" stroke-linecap="round" opacity="0.45"/>
          <g transform="translate(274,50)">
            <g class="et-anim-heartbeat">
              <path d="M0 30 C0 30 -32 12 -32 -7 C-32 -18 -24 -26 -14 -26 C-7 -26 -2 -21 0 -17 C2 -21 7 -26 14 -26 C24 -26 32 -18 32 -7 C32 12 0 30 0 30 Z" fill="#be123c" stroke="#fda4af" stroke-width="2.2"/>
              <path d="M0 24 C0 24 -25 9 -25 -6 C-25 -14 -19 -20 -12 -20 C-6 -20 -1.5 -16 0 -12.5 C1.5 -16 6 -20 12 -20 C19 -20 25 -14 25 -6 C25 9 0 24 0 24 Z" fill="#fff1f2"/>
              <circle cx="-11" cy="-8" r="6" fill="#5c2d16"/><circle cx="11" cy="-8" r="6" fill="#78350f"/>
              <circle cx="11" cy="-8" r="2.2" fill="#f43f5e"/><rect x="-5.5" y="1" width="11" height="10" rx="2.5" fill="#451a03"/>
            </g>
          </g>
          <g transform="translate(212,60)">
            <rect x="-18" y="-12" width="36" height="28" rx="4" fill="#ec4899" stroke="#be185d" stroke-width="1.5"/>
            <rect x="-20" y="-18" width="40" height="9" rx="3" fill="#f43f5e" stroke="#be185d" stroke-width="1.4"/>
            <rect x="-4" y="-18" width="8" height="34" fill="#fde047" opacity="0.92"/>
            <path d="M0 -18 C-10 -29 -18 -20 -4 -18 M0 -18 C10 -29 18 -20 4 -18" fill="#fde047" stroke="#ca8a04" stroke-width="1"/>
          </g>
          <g transform="translate(156,56) rotate(-12)">
            <g class="et-anim-float">
              <rect x="-18" y="-12" width="36" height="24" rx="3" fill="#ffffff" stroke="#ec4899" stroke-width="1.6"/>
              <path d="M-18 -11 L0 2 L18 -11" stroke="#f472b6" stroke-width="1.5" fill="#fdf2f8"/>
              <path d="M0 7 C0 7 -6 3 -6 -0.5 C-6 -2.5 -4.5 -4 -2.8 -4 C-1.5 -4 -0.5 -3 0 -2 C0.5 -3 1.5 -4 2.8 -4 C4.5 -4 6 -2.5 6 -0.5 C6 3 0 7 0 7 Z" fill="#e11d48"/>
            </g>
          </g>
          <path class="et-anim-heartbeat d2" d="M114 34 C114 34 102 26 102 18.5 C102 14.5 105 11.5 108.5 11.5 C111 11.5 113 13 114 14.8 C115 13 117 11.5 119.5 11.5 C123 11.5 126 14.5 126 18.5 C126 26 114 34 114 34 Z" fill="#f43f5e" opacity="0.82"/>
        </svg>
      </div>
    `;
  }

  if (id === 'teachersday') {
    // 20/11 FIXED (NO YELLOW FLOWERS!): Chalkboard "20/11" + Red Rose Bouquet (Swaying) + Open Notebook & Pen + Graduation Cap!
    return `
      <div class="et-corner-art is-teachersday" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <!-- Classroom chalkboard with "20/11" -->
          <g transform="translate(268,48)">
            <rect x="-38" y="-26" width="76" height="50" rx="5" fill="#14532d" stroke="#b45309" stroke-width="3.5"/>
            <rect x="-30" y="23" width="60" height="4" rx="1.5" fill="#d97706"/>
            <rect x="-20" y="19" width="12" height="3.5" rx="1" fill="#f8fafc"/>
            <text x="0" y="5" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-weight="800" font-size="18" letter-spacing="1">20/11</text>
            <path d="M-24 -14 H24" stroke="#86efac" stroke-width="1" opacity="0.5" stroke-dasharray="3 3"/>
          </g>
          <!-- Blooming Red Rose Bouquet (NO yellow flowers!) -->
          <g transform="translate(198,54)">
            <g class="et-anim-sway">
              <line x1="0" y1="2" x2="-3" y2="30" stroke="#15803d" stroke-width="2.8" stroke-linecap="round"/>
              <ellipse cx="-10" cy="20" rx="7.2" ry="3.4" transform="rotate(-28 -10 20)" fill="#16a34a"/>
              <ellipse cx="7" cy="22" rx="7.2" ry="3.4" transform="rotate(24 7 22)" fill="#15803d"/>
              <!-- Layered Crimson Rose -->
              <circle cx="0" cy="-6" r="13.5" fill="#be123c"/>
              <circle cx="-4" cy="-9" r="8.5" fill="#e11d48"/>
              <circle cx="4.5" cy="-8" r="8.5" fill="#f43f5e"/>
              <circle cx="0" cy="-2" r="8" fill="#e11d48"/>
              <path d="M-5 -7 C-4 -12 4 -12 5 -7 C6 -3 1 0 -2 -2 C-4 -3.5 -3 -7 0 -7" stroke="#ffe4e6" stroke-width="1.6" stroke-linecap="round" fill="none"/>
              <!-- Companion pink rosebud -->
              <line x1="-14" y1="6" x2="-4" y2="26" stroke="#16a34a" stroke-width="2" stroke-linecap="round"/>
              <circle cx="-15" cy="3" r="6" fill="#fb7185" stroke="#be123c" stroke-width="1"/>
              <path d="M-17.5 2.5 Q-15 -1 -12.5 2.5" stroke="#fff1f2" stroke-width="1.2" fill="none"/>
            </g>
          </g>
          <!-- Open Notebook & Fountain Pen -->
          <g transform="translate(132,58) rotate(-7)">
            <g class="et-anim-float">
              <path d="M-24 -12 Q-12 -16 0 -10 Q12 -16 24 -12 V14 Q12 10 0 16 Q-12 10 -24 14 Z" fill="#ffffff" stroke="#1e3a8a" stroke-width="1.7"/>
              <line x1="0" y1="-10" x2="0" y2="16" stroke="#93c5fd" stroke-width="1.3"/>
              <line x1="-18" y1="-4" x2="-5" y2="-4" stroke="#cbd5e1" stroke-width="1.4"/>
              <line x1="-18" y1="2" x2="-5" y2="2" stroke="#cbd5e1" stroke-width="1.4"/>
              <line x1="5" y1="-4" x2="18" y2="-4" stroke="#cbd5e1" stroke-width="1.4"/>
              <line x1="5" y1="2" x2="18" y2="2" stroke="#cbd5e1" stroke-width="1.4"/>
              <path d="M12 -22 L28 -6 L24 -2 L8 -18 Z" fill="#1e3a8a"/>
              <polygon points="8,-18 4,-22 12,-22" fill="#e11d48"/>
            </g>
          </g>
          <path class="et-anim-twinkle" d="M98 22 L100 27 L105 29 L100 31 L98 36 L96 31 L91 29 L96 27 Z" fill="#16a34a"/>
          <path class="et-anim-twinkle d2" d="M224 14 L225.5 18 L229.5 19.5 L225.5 21 L224 25 L222.5 21 L218.5 19.5 L222.5 18 Z" fill="#e11d48"/>
        </svg>
      </div>
    `;
  }

  if (id === 'superhero') {
    return `
      <div class="et-corner-art is-superhero" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M96 22 L144 30 M86 44 L134 46 M108 66 L148 58" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" opacity="0.38"/>
          <g transform="translate(274,50)">
            <circle cx="0" cy="0" r="28" fill="#dc2626" stroke="#991b1b" stroke-width="1.6"/>
            <circle cx="0" cy="0" r="21" fill="#ffffff"/>
            <circle cx="0" cy="0" r="14.5" fill="#dc2626"/>
            <circle cx="0" cy="0" r="9.5" fill="#1d4ed8"/>
            <polygon class="et-anim-twinkle" points="0,-7.5 2.1,-2.2 7.8,-2 3.3,1.5 4.8,7 0,3.8 -4.8,7 -3.3,1.5 -7.8,-2 -2.1,-2.2" fill="#ffffff"/>
          </g>
          <g transform="translate(212,50)">
            <g class="et-anim-zap">
              <circle cx="0" cy="0" r="20" fill="#fef08a" stroke="#dc2626" stroke-width="2.6"/>
              <polygon points="3,-16 -10,2 0,2 -4,16 11,-2 1,-2" fill="#eab308" stroke="#b45309" stroke-width="1.3" stroke-linejoin="round"/>
            </g>
          </g>
          <g transform="translate(152,52) rotate(-8)">
            <path d="M-24 -8 Q-12 -15 0 -9 Q12 -15 24 -8 C24 6 15 14 8 11 L0 6 L-8 11 C-15 14 -24 6 -24 -8 Z" fill="#dc2626" stroke="#facc15" stroke-width="2"/>
            <polygon points="-17,-4 -6,-1 -14,4" fill="#ffffff"/><polygon points="17,-4 6,-1 14,4" fill="#ffffff"/>
          </g>
          <polygon class="et-anim-twinkle d2" points="108,18 111,25 118,26 112.5,31 114,38 108,34 102,38 103.5,31 98,26 105,25" fill="#facc15" stroke="#ca8a04" stroke-width="1"/>
        </svg>
      </div>
    `;
  }

  if (id === 'japan') {
    return `
      <div class="et-corner-art is-japan" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="256" cy="34" r="20" fill="#fb7185" opacity="0.52"/>
          <path d="M188 84 L234 26 L254 26 L300 84 Z" fill="#3730a3" opacity="0.82"/>
          <path d="M234 26 L254 26 L266 42 L256 38 L248 45 L240 38 L230 44 L222 41 Z" fill="#ffffff"/>
          <g transform="translate(274,58)">
            <path d="M-24 -22 Q0 -28 24 -22 L22 -17 Q0 -22 -22 -17 Z" fill="#dc2626"/>
            <rect x="-18" y="-12" width="36" height="4" rx="1" fill="#dc2626"/>
            <rect x="-14" y="-19" width="4.5" height="42" fill="#b91c1c"/>
            <rect x="9.5" y="-19" width="4.5" height="42" fill="#b91c1c"/>
            <rect x="-2" y="-19" width="4" height="8" fill="#1e1b4b"/>
          </g>
          <g transform="translate(158,64) rotate(-14)">
            <g class="et-anim-sway">
              <path d="M0 10 L-26 -14 A34 34 0 0 1 26 -14 Z" fill="#fff1f2" stroke="#3730a3" stroke-width="1.6"/>
              <circle cx="0" cy="-12" r="8" fill="#e11d48" opacity="0.82"/>
              <line x1="0" y1="10" x2="-13" y2="-19" stroke="#f472b6" stroke-width="1"/>
              <line x1="0" y1="10" x2="0" y2="-22" stroke="#f472b6" stroke-width="1"/>
              <line x1="0" y1="10" x2="13" y2="-19" stroke="#f472b6" stroke-width="1"/>
            </g>
          </g>
          <g transform="translate(198,26)">
            <g class="et-anim-spin-slow">
              <circle cx="0" cy="-7" r="4.8" fill="#f9a8d4"/><circle cx="6.6" cy="-2" r="4.8" fill="#f9a8d4"/><circle cx="4.1" cy="5.5" r="4.8" fill="#f9a8d4"/><circle cx="-4.1" cy="5.5" r="4.8" fill="#f9a8d4"/><circle cx="-6.6" cy="-2" r="4.8" fill="#f9a8d4"/><circle cx="0" cy="0" r="2.4" fill="#db2777"/>
            </g>
          </g>
          <g transform="translate(116,34) scale(0.85)">
            <g class="et-anim-spin-slow">
              <circle cx="0" cy="-7" r="4.8" fill="#fbcfe8"/><circle cx="6.6" cy="-2" r="4.8" fill="#fbcfe8"/><circle cx="4.1" cy="5.5" r="4.8" fill="#fbcfe8"/><circle cx="-4.1" cy="5.5" r="4.8" fill="#fbcfe8"/><circle cx="-6.6" cy="-2" r="4.8" fill="#fbcfe8"/><circle cx="0" cy="0" r="2.4" fill="#ec4899"/>
            </g>
          </g>
        </svg>
      </div>
    `;
  }

  if (id === 'china') {
    // TRUNG QUỐC FIXED: Imperial Crimson & Antique Gold Palace Roof + Swaying Red Palace Lantern + Panda with Bamboo + Steaming Imperial Teapot!
    return `
      <div class="et-corner-art is-china" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <!-- Warm golden moon-gate aura -->
          <circle cx="268" cy="50" r="34" fill="#fef3c7" stroke="#d97706" stroke-width="2" opacity="0.82"/>
          <!-- Imperial Vermilion & Gold Palace Pagoda -->
          <g transform="translate(274,52)">
            <path d="M-26 -14 Q0 -30 26 -14 L22 -9 Q0 -19 -22 -9 Z" fill="#b91c1c" stroke="#f59e0b" stroke-width="1.2"/>
            <path d="M-21 2 Q0 -10 21 2 L18 6 Q0 -3 -18 6 Z" fill="#991b1b" stroke="#f59e0b" stroke-width="1.2"/>
            <rect x="-13" y="6" width="26" height="24" fill="#fffbeb" stroke="#b91c1c" stroke-width="1.6"/>
            <rect x="-11" y="6" width="3" height="24" fill="#b91c1c"/>
            <rect x="8" y="6" width="3" height="24" fill="#b91c1c"/>
            <rect x="-4.5" y="15" width="9" height="15" rx="4.5" fill="#991b1b" stroke="#facc15" stroke-width="1"/>
          </g>
          <!-- Cute Panda with Green Jade Bamboo -->
          <g transform="translate(206,56)">
            <line x1="-22" y1="-26" x2="-22" y2="24" stroke="#047857" stroke-width="3.2" stroke-linecap="round"/>
            <ellipse cx="-16" cy="-12" rx="6" ry="2.4" transform="rotate(-26 -16 -12)" fill="#10b981"/>
            <g class="et-anim-float">
              <circle cx="-11" cy="-14" r="6" fill="#0f172a"/><circle cx="11" cy="-14" r="6" fill="#0f172a"/>
              <ellipse cx="0" cy="0" rx="16" ry="14" fill="#ffffff" stroke="#0f172a" stroke-width="1.6"/>
              <ellipse cx="-6.5" cy="-1" rx="4.5" ry="5.5" transform="rotate(14 -6.5 -1)" fill="#0f172a"/>
              <ellipse cx="6.5" cy="-1" rx="4.5" ry="5.5" transform="rotate(-14 6.5 -1)" fill="#0f172a"/>
              <circle cx="-5.8" cy="-2" r="1.4" fill="#ffffff"/><circle cx="5.8" cy="-2" r="1.4" fill="#ffffff"/>
              <ellipse cx="0" cy="4.5" rx="2.6" ry="1.8" fill="#0f172a"/>
              <path d="M-3.5 8 Q0 11 3.5 8" stroke="#0f172a" stroke-width="1.3" stroke-linecap="round" fill="none"/>
            </g>
          </g>
          <!-- Imperial Red-Gold Teapot with Animated Rising Steam! -->
          <g transform="translate(138,60)">
            <path class="et-anim-steam d1" d="M-6 -18 Q-9 -25 -5 -31" stroke="#d97706" stroke-width="1.8" stroke-linecap="round" fill="none"/>
            <path class="et-anim-steam d2" d="M2 -20 Q-1 -27 3 -33" stroke="#d97706" stroke-width="1.8" stroke-linecap="round" fill="none"/>
            <ellipse cx="0" cy="4" rx="16" ry="13" fill="#b91c1c" stroke="#f59e0b" stroke-width="1.8"/>
            <path d="M-16 4 Q-24 2 -23 -6" stroke="#b91c1c" stroke-width="2.6" stroke-linecap="round" fill="none"/>
            <path d="M16 -2 C24 -2 24 10 15 10" stroke="#b91c1c" stroke-width="2.2" fill="none"/>
            <ellipse cx="0" cy="-9" rx="9" ry="3.5" fill="#d97706"/>
            <circle cx="0" cy="-13" r="2.6" fill="#facc15"/>
            <path d="M-8 4 Q-4 0 0 4 T8 4" stroke="#fde047" stroke-width="1.4" fill="none"/>
          </g>
          <!-- Swaying Crimson Chinese Knot -->
          <g transform="translate(96,24)">
            <g class="et-anim-sway">
              <line x1="0" y1="-24" x2="0" y2="-8" stroke="#b45309" stroke-width="1.6"/>
              <rect x="-8" y="-8" width="16" height="16" rx="2.2" transform="rotate(45)" fill="#b91c1c" stroke="#facc15" stroke-width="1.4"/>
              <circle cx="0" cy="0" r="2.4" fill="#fde047"/>
              <line x1="0" y1="11" x2="0" y2="28" stroke="#dc2626" stroke-width="2.2" stroke-linecap="round"/>
            </g>
          </g>
        </svg>
      </div>
    `;
  }

  if (id === 'space') {
    return `
      <div class="et-corner-art is-space" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <g transform="translate(268,46) rotate(-18)">
            <circle cx="0" cy="0" r="18" fill="#818cf8" stroke="#c7d2fe" stroke-width="1.4"/>
            <path d="M-17 -3 Q0 3 17 -3" stroke="#e0e7ff" stroke-width="2.2" fill="none" opacity="0.65"/>
            <ellipse cx="0" cy="2" rx="34" ry="8.5" stroke="#22d3ee" stroke-width="3" fill="none"/>
          </g>
          <!-- Hovering Rocket with Flickering Thruster Flame! -->
          <g transform="translate(198,48) rotate(32)">
            <g class="et-anim-float">
              <path d="M0 -24 C9 -14 12 0 10 14 H-10 C-12 0 -9 -14 0 -24 Z" fill="#f8fafc" stroke="#6366f1" stroke-width="1.7"/>
              <path d="M0 -24 C5 -18 8 -12 8.5 -8 H-8.5 C-8 -12 -5 -18 0 -24 Z" fill="#f43f5e"/>
              <circle cx="0" cy="-1" r="5" fill="#38bdf8" stroke="#1e3a8a" stroke-width="1.5"/>
              <path d="M-10 4 L-18 14 L-9 14 Z" fill="#6366f1"/><path d="M10 4 L18 14 L9 14 Z" fill="#6366f1"/>
              <g class="et-anim-flame">
                <path d="M-5.5 15 Q0 31 5.5 15 Z" fill="#f97316"/>
                <path d="M-2.8 15 Q0 23 2.8 15 Z" fill="#fef08a"/>
              </g>
            </g>
          </g>
          <g transform="translate(136,56)">
            <circle cx="0" cy="0" r="18" fill="#f8fafc" stroke="#818cf8" stroke-width="2"/>
            <rect x="-13" y="-9" width="26" height="16" rx="8" fill="#0f172a"/>
            <path d="M-9 -5 Q-3 -7 2 -4" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/>
            <rect x="-20" y="-4" width="4" height="9" rx="2" fill="#22d3ee"/><rect x="16" y="-4" width="4" height="9" rx="2" fill="#22d3ee"/>
          </g>
          <path class="et-anim-twinkle" d="M100 22 L102 27 L107 29 L102 31 L100 36 L98 31 L93 29 L98 27 Z" fill="#fde047"/>
          <circle class="et-anim-twinkle d2" cx="228" cy="20" r="2.6" fill="#22d3ee"/>
          <circle class="et-anim-twinkle d3" cx="164" cy="22" r="2.3" fill="#a5b4fc"/>
        </svg>
      </div>
    `;
  }

  if (id === 'ocean') {
    return `
      <div class="et-corner-art is-ocean" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M90 78 Q120 66 150 78 T210 78 T270 78 T320 78 V96 H90 Z" fill="#bae6fd" opacity="0.65"/>
          <g transform="translate(262,52)">
            <g class="et-anim-float">
              <path class="et-anim-bubble" d="M-4 -20 Q-12 -30 -18 -26 M-2 -20 Q6 -30 12 -26" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" fill="none"/>
              <path d="M-26 6 C-26 -14 -8 -20 8 -18 C20 -16 26 -6 26 6 C26 16 14 20 -6 20 C-20 20 -26 14 -26 6 Z" fill="#0284c7"/>
              <path d="M-24 8 C-14 10 -4 10 8 8 C12 15 4 20 -6 20 C-18 20 -24 15 -24 8 Z" fill="#e0f2fe"/>
              <path d="M24 2 L38 -8 C36 0 34 4 38 10 L24 6 Z" fill="#0369a1"/>
              <circle cx="-12" cy="1" r="2.5" fill="#0f172a"/><circle cx="-11.3" cy="0.2" r="0.8" fill="#ffffff"/>
            </g>
          </g>
          <g transform="translate(184,58)">
            <path d="M-20 4 C-22 -10 -12 -18 0 -18 C12 -18 22 -10 20 4 L12 14 H-12 Z" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.6"/>
            <line x1="0" y1="-18" x2="0" y2="12" stroke="#f472b6" stroke-width="1.2"/>
            <circle cx="0" cy="4" r="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>
          </g>
          <g transform="translate(128,54) rotate(-14)">
            <polygon points="0,-16 4.5,-5 16,-4 7.2,3.5 10,15 0,9 -10,15 -7.2,3.5 -16,-4 -4.5,-5" fill="#fb7185" stroke="#e11d48" stroke-width="1.5" stroke-linejoin="round"/>
            <circle cx="0" cy="0" r="2.4" fill="#fef08a"/>
          </g>
          <circle class="et-anim-bubble d1" cx="156" cy="30" r="4.5" stroke="#0284c7" stroke-width="1.5" fill="#ffffff" opacity="0.85"/>
          <circle class="et-anim-bubble d2" cx="104" cy="36" r="3.4" stroke="#14b8a6" stroke-width="1.4" fill="#ffffff" opacity="0.85"/>
          <circle class="et-anim-bubble d3" cx="212" cy="24" r="2.8" stroke="#38bdf8" stroke-width="1.3" fill="#ffffff" opacity="0.85"/>
        </svg>
      </div>
    `;
  }

  if (id === 'cyberpunk') {
    // GAMING SCI-FI HUD UPGRADE: Rotating Holographic Radar + Pulsing E-Sports Pro Controller + Sci-Fi Headset + Circuit Telemetry!
    return `
      <div class="et-corner-art is-cyberpunk" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <!-- Precision HUD telemetry circuit lines -->
          <path d="M74 22 H122 L134 34 H170 M86 72 H138 L152 58 H186" stroke="#22d3ee" stroke-width="1.4" opacity="0.52"/>
          <circle class="et-anim-neon-pulse" cx="74" cy="22" r="3" fill="#22d3ee"/>
          <circle class="et-anim-neon-pulse d2" cx="86" cy="72" r="2.5" fill="#10b981"/>
          <!-- Sci-Fi Pro Gamepad with Pulsing RGB LEDs -->
          <g transform="translate(264,52) rotate(-5)">
            <rect x="-32" y="-18" width="64" height="36" rx="17" fill="#0f172a" stroke="#22d3ee" stroke-width="2.2"/>
            <rect x="-26" y="-12" width="52" height="24" rx="12" fill="#1e293b" stroke="#38bdf8" stroke-width="0.9" opacity="0.7"/>
            <line x1="-16" y1="-6" x2="-16" y2="6" stroke="#22d3ee" stroke-width="3.2" stroke-linecap="round"/>
            <line x1="-22" y1="0" x2="-10" y2="0" stroke="#22d3ee" stroke-width="3.2" stroke-linecap="round"/>
            <circle class="et-anim-neon-pulse d1" cx="14" cy="-5.5" r="3.1" fill="#f43f5e"/>
            <circle class="et-anim-neon-pulse d2" cx="21" cy="0" r="3.1" fill="#22d3ee"/>
            <circle class="et-anim-neon-pulse d3" cx="14" cy="5.5" r="3.1" fill="#10b981"/>
            <circle class="et-anim-neon-pulse d1" cx="7" cy="0" r="3.1" fill="#818cf8"/>
          </g>
          <!-- Sci-Fi E-Sports Headset with Glowing Visor Ring -->
          <g transform="translate(184,52)">
            <path d="M-19 4 A19 19 0 0 1 19 4" stroke="#38bdf8" stroke-width="3.6" stroke-linecap="round" fill="none"/>
            <rect x="-24" y="-2" width="9.5" height="20" rx="4.2" fill="#0f172a" stroke="#22d3ee" stroke-width="1.8"/>
            <rect class="et-anim-neon-pulse" x="-21" y="3" width="3.5" height="10" rx="1.5" fill="#22d3ee"/>
            <rect x="14.5" y="-2" width="9.5" height="20" rx="4.2" fill="#0f172a" stroke="#818cf8" stroke-width="1.8"/>
            <rect class="et-anim-neon-pulse d2" x="17.5" y="3" width="3.5" height="10" rx="1.5" fill="#10b981"/>
            <path d="M16 17 Q8 24 -2 22" stroke="#22d3ee" stroke-width="1.8" stroke-linecap="round" fill="none"/>
          </g>
          <!-- Rotating Scientific HUD Radar / Energy Core -->
          <g transform="translate(118,48)">
            <g class="et-anim-spin-slow">
              <polygon points="0,-20 17.3,-10 17.3,10 0,20 -17.3,10 -17.3,-10" fill="none" stroke="#22d3ee" stroke-width="1.6" stroke-dasharray="6 3"/>
              <circle cx="0" cy="0" r="13" fill="none" stroke="#818cf8" stroke-width="1.2" stroke-dasharray="4 3"/>
              <line x1="0" y1="0" x2="12" y2="-7" stroke="#10b981" stroke-width="1.8" stroke-linecap="round"/>
            </g>
            <circle class="et-anim-neon-pulse" cx="0" cy="0" r="4.5" fill="#22d3ee"/>
          </g>
        </svg>
      </div>
    `;
  }

  if (id === 'botanical') {
    return `
      <div class="et-corner-art is-botanical" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <g transform="translate(274,50) rotate(12)">
            <g class="et-anim-sway">
              <path d="M0 -28 C18 -24 28 -8 24 12 C20 26 8 30 0 28 C-8 30 -20 26 -24 12 C-28 -8 -18 -24 0 -28 Z" fill="#15803d"/>
              <line x1="0" y1="-22" x2="0" y2="34" stroke="#86efac" stroke-width="2.2" stroke-linecap="round"/>
              <path d="M2 -10 L18 -14 M2 2 L20 0 M2 14 L15 14 M-2 -8 L-18 -12 M-2 4 L-19 2" stroke="#f0fdf4" stroke-width="3" stroke-linecap="round"/>
            </g>
          </g>
          <g transform="translate(208,56)">
            <polygon points="-14,6 14,6 11,24 -11,24" fill="#d97706" stroke="#92400e" stroke-width="1.5"/>
            <rect x="-16" y="2" width="32" height="5" rx="2" fill="#f59e0b"/>
            <rect x="-7" y="-22" width="14" height="26" rx="7" fill="#16a34a" stroke="#14532d" stroke-width="1.4"/>
            <path d="M-7 -6 H-14 V-14 M7 -10 H14 V-17" stroke="#16a34a" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="0" cy="-24" r="3.8" fill="#fb7185"/>
          </g>
          <g transform="translate(152,60)">
            <rect x="-6" y="2" width="12" height="16" rx="4" fill="#fef3c7" stroke="#d97706" stroke-width="1.4"/>
            <path d="M-19 4 C-19 -14 19 -14 19 4 Z" fill="#ef4444" stroke="#991b1b" stroke-width="1.5"/>
            <circle cx="-8" cy="-4" r="2.8" fill="#ffffff"/><circle cx="5" cy="-6" r="3.2" fill="#ffffff"/><circle cx="11" cy="0" r="2" fill="#ffffff"/>
          </g>
          <!-- Flapping Butterfly! -->
          <g transform="translate(110,34) rotate(-14)">
            <g class="et-anim-flap">
              <ellipse cx="-8" cy="-4" rx="8.2" ry="6" fill="#38bdf8" opacity="0.88"/>
              <ellipse cx="8" cy="-4" rx="8.2" ry="6" fill="#38bdf8" opacity="0.88"/>
              <ellipse cx="-6" cy="5" rx="5.5" ry="4.5" fill="#22c55e" opacity="0.88"/>
              <ellipse cx="6" cy="5" rx="5.5" ry="4.5" fill="#22c55e" opacity="0.88"/>
              <line x1="0" y1="-9" x2="0" y2="9" stroke="#14532d" stroke-width="2" stroke-linecap="round"/>
            </g>
          </g>
        </svg>
      </div>
    `;
  }

  if (id === 'magic') {
    return `
      <div class="et-corner-art is-magic" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <g transform="translate(270,54) rotate(-6)">
            <rect x="-24" y="-20" width="48" height="40" rx="4" fill="#581c87" stroke="#eab308" stroke-width="2"/>
            <rect x="-18" y="-14" width="36" height="28" rx="2" fill="none" stroke="#fde047" stroke-width="1.2"/>
            <polygon class="et-anim-twinkle" points="0,-10 2.8,-2.5 10.5,-2.5 4.2,2.2 6.6,9.5 0,5 -6.6,9.5 -4.2,2.2 -10.5,-2.5 -2.8,-2.5" fill="#facc15"/>
          </g>
          <!-- Bubbling Glowing Magic Potion! -->
          <g transform="translate(204,54)">
            <circle class="et-anim-bubble d1" cx="-3" cy="-24" r="3" fill="#c084fc"/>
            <circle class="et-anim-bubble d2" cx="4" cy="-28" r="2.2" fill="#fde047"/>
            <rect x="-5" y="-22" width="10" height="7" rx="2" fill="#d97706"/>
            <path d="M-6 -15 H6 V-6 L17 12 C20 17 16 22 10 22 H-10 C-16 22 -20 17 -17 12 L-6 -6 Z" fill="#f3e8ff" stroke="#7e22ce" stroke-width="1.8"/>
            <path d="M-13 6 L13 6 L15 12 C17 16 14 20 9 20 H-9 C-14 20 -17 16 -15 12 Z" fill="#a855f7"/>
            <circle class="et-anim-bubble d3" cx="-4" cy="13" r="2.2" fill="#fef08a"/><circle class="et-anim-bubble d1" cx="5" cy="11" r="1.8" fill="#ffffff"/>
          </g>
          <g transform="translate(142,50)">
            <path d="M-32 10 Q-10 -14 14 -16" stroke="#eab308" stroke-width="1.6" stroke-dasharray="3 3" fill="none"/>
            <line x1="-20" y1="22" x2="14" y2="-12" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
            <polygon class="et-anim-twinkle d2" points="16,-14 19,-7 26,-6 20.5,-1 22,6 16,2 10,6 11.5,-1 6,-6 13,-7" fill="#facc15" stroke="#ca8a04" stroke-width="1"/>
          </g>
          <path class="et-anim-twinkle d3" d="M100 22 L102 27 L107 29 L102 31 L100 36 L98 31 L93 29 L98 27 Z" fill="#a855f7"/>
        </svg>
      </div>
    `;
  }

  if (id === 'coffee') {
    // COFFEE WITH LIVE RISING STEAM WISPS!
    return `
      <div class="et-corner-art is-coffee" aria-hidden="true">
        <svg viewBox="0 0 320 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <g transform="translate(268,56)">
            <!-- Animated Rising Curving Steam! -->
            <path class="et-anim-steam d1" d="M-10 -20 Q-14 -29 -8 -36" stroke="#d97706" stroke-width="2.2" stroke-linecap="round" fill="none"/>
            <path class="et-anim-steam d2" d="M0 -22 Q-4 -32 2 -39" stroke="#b45309" stroke-width="2.2" stroke-linecap="round" fill="none"/>
            <path class="et-anim-steam d3" d="M10 -20 Q6 -29 12 -36" stroke="#d97706" stroke-width="2.2" stroke-linecap="round" fill="none"/>
            <ellipse cx="0" cy="20" rx="28" ry="6" fill="#fde68a" stroke="#b45309" stroke-width="1.5"/>
            <path d="M-20 -14 H20 V4 C20 14 12 20 0 20 C-12 20 -20 14 -20 4 Z" fill="#ffffff" stroke="#92400e" stroke-width="2"/>
            <path d="M20 -8 H26 C30 -8 32 -4 32 0 C32 4 30 8 26 8 H19" stroke="#92400e" stroke-width="2.4" fill="none"/>
            <ellipse cx="0" cy="-14" rx="20" ry="5" fill="#92400e"/>
            <path d="M0 -11 C0 -11 -5 -13.5 -5 -15 C-5 -16 -4 -16.6 -3 -16.6 C-2 -16.6 -1 -16 0 -15.3 C1 -16 2 -16.6 3 -16.6 C4 -16.6 5 -16 5 -15 C5 -13.5 0 -11 0 -11 Z" fill="#fef3c7"/>
          </g>
          <g transform="translate(194,58) rotate(-8)">
            <path d="M-24 6 C-22 -10 -10 -16 0 -16 C10 -16 22 -10 24 6 C18 12 12 10 8 6 C3 10 -3 10 -8 6 C-12 10 -18 12 -24 6 Z" fill="#f59e0b" stroke="#92400e" stroke-width="1.7"/>
            <path d="M-10 -13 Q-6 -2 -8 6 M10 -13 Q6 -2 8 6" stroke="#b45309" stroke-width="1.6" fill="none"/>
          </g>
          <g transform="translate(136,56)">
            <g class="et-anim-float">
              <line x1="4" y1="-26" x2="-2" y2="-10" stroke="#15803d" stroke-width="3" stroke-linecap="round"/>
              <path d="M-14 -12 H14 L11 20 H-11 Z" fill="#dcfce7" stroke="#15803d" stroke-width="1.6"/>
              <path d="M-12 0 H12 L10.5 18 H-10.5 Z" fill="#4ade80" opacity="0.8"/>
              <path d="M-15 -12 A15 11 0 0 1 15 -12 Z" fill="#ffffff" stroke="#15803d" stroke-width="1.5"/>
            </g>
          </g>
          <g transform="translate(100,32) rotate(-25)">
            <ellipse cx="0" cy="0" rx="7" ry="5" fill="#78350f"/>
            <path d="M-6 0 Q0 -2 6 0" stroke="#fef3c7" stroke-width="1.2" fill="none"/>
          </g>
        </svg>
      </div>
    `;
  }

  return '';
}

// =========================================================================
// 2. ANIMATED ROTATING QUESTION-CARD CHARMS (4 DISTINCT PROPS PER THEME!)
// =========================================================================
export function renderExamCardCharm(themeId, index = 0) {
  const id = normalizeExamTheme(themeId);
  if (!id) return '';
  const variant = Math.abs(Number(index) || 0) % 4;

  let svg = '';
  let title = '';

  if (id === 'tet') {
    if (variant === 0) {
      title = 'Lì xì may mắn';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-sway"><rect x="7" y="4" width="22" height="28" rx="3.5" fill="#dc2626" stroke="#fbbf24" stroke-width="1.6"/><path d="M7 11 Q18 19 29 11" fill="#b91c1c" stroke="#fde047" stroke-width="1.4"/><circle class="et-anim-twinkle" cx="18" cy="17" r="4.6" fill="#facc15" stroke="#b45309" stroke-width="1"/><rect x="16.2" y="15.2" width="3.6" height="3.6" fill="#dc2626"/></g></svg>`;
    } else if (variant === 1) {
      title = 'Hộp mứt Tết';
      svg = `<svg viewBox="0 0 36 36" fill="none"><polygon points="5,15 12,8 24,8 31,15 31,26 24,31 12,31 5,26" fill="#b91c1c" stroke="#f59e0b" stroke-width="1.5"/><polygon points="5,15 12,8 24,8 31,15 24,20 12,20" fill="#ef4444" stroke="#fde047" stroke-width="1.2"/><circle class="et-anim-twinkle" cx="18" cy="14" r="3.4" fill="#facc15" stroke="#92400e" stroke-width="1"/><circle cx="12" cy="24.5" r="1.8" fill="#fde047"/><circle cx="18" cy="26" r="1.8" fill="#fde047"/><circle cx="24" cy="24.5" r="1.8" fill="#fde047"/></svg>`;
    } else if (variant === 2) {
      title = 'Câu đối Tết';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-sway"><rect x="11" y="5" width="14" height="24" rx="2" fill="#dc2626" stroke="#facc15" stroke-width="1.5"/><rect x="9" y="3.5" width="18" height="3" rx="1.2" fill="#f59e0b"/><rect x="9" y="27.5" width="18" height="3" rx="1.2" fill="#f59e0b"/><line x1="18" y1="30.5" x2="18" y2="35" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/><path d="M15 11 H21 M18 9.5 V15 M15 18.5 H21 M16 23 H20" stroke="#fef08a" stroke-width="1.5" stroke-linecap="round"/></g></svg>`;
    } else {
      title = 'Bánh chưng ngày Tết';
      svg = `<svg viewBox="0 0 36 36" fill="none"><rect x="6" y="7" width="24" height="24" rx="4" fill="#15803d" stroke="#14532d" stroke-width="1.4"/><line x1="6" y1="15" x2="30" y2="15" stroke="#fde68a" stroke-width="2"/><line x1="6" y1="23" x2="30" y2="23" stroke="#fde68a" stroke-width="2"/><line x1="14" y1="7" x2="14" y2="31" stroke="#fde68a" stroke-width="2"/><line x1="22" y1="7" x2="22" y2="31" stroke="#fde68a" stroke-width="2"/><circle class="et-anim-twinkle" cx="27" cy="9" r="3" fill="#facc15"/><circle cx="27" cy="9" r="1.1" fill="#dc2626"/></svg>`;
    }
  } else if (id === 'midautumn') {
    if (variant === 0) {
      title = 'Đèn ông sao';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-sway"><polygon points="18,4 21.8,13 31.5,13.6 24,19.8 26.4,29.5 18,24.2 9.6,29.5 12,19.8 4.5,13.6 14.2,13" fill="#dc2626" stroke="#facc15" stroke-width="1.7" stroke-linejoin="round"/><circle class="et-anim-twinkle" cx="18" cy="17.5" r="3.4" fill="#fde047"/><line x1="18" y1="25" x2="18" y2="34" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/></g></svg>`;
    } else if (variant === 1) {
      title = 'Bánh trung thu';
      svg = `<svg viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="13.5" fill="#d97706" stroke="#92400e" stroke-width="1.5"/><circle cx="18" cy="18" r="10.5" fill="#f59e0b" stroke="#fef3c7" stroke-width="1.2" stroke-dasharray="2.5 2"/><rect x="12.5" y="12.5" width="11" height="11" rx="2" fill="none" stroke="#78350f" stroke-width="1.3"/><path d="M15 16.5 H21 M18 14.5 V21.5 M15.5 20 H20.5" stroke="#78350f" stroke-width="1.4" stroke-linecap="round"/></svg>`;
    } else if (variant === 2) {
      title = 'Đầu lân Trung Thu';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-float"><circle cx="8" cy="15" r="4.5" fill="#facc15"/><circle cx="28" cy="15" r="4.5" fill="#facc15"/><ellipse cx="18" cy="19" rx="12" ry="10.5" fill="#dc2626" stroke="#facc15" stroke-width="1.5"/><polygon points="18,4 14.5,11 21.5,11" fill="#facc15"/><circle cx="13.5" cy="17" r="3" fill="#ffffff"/><circle cx="22.5" cy="17" r="3" fill="#ffffff"/><circle cx="13.8" cy="17" r="1.5" fill="#0f172a"/><circle cx="22.2" cy="17" r="1.5" fill="#0f172a"/><ellipse cx="18" cy="22" rx="3.8" ry="2.3" fill="#22c55e"/><path d="M12.5 25.5 Q18 29 23.5 25.5" stroke="#fef08a" stroke-width="1.6" stroke-linecap="round"/></g></svg>`;
    } else {
      title = 'Lồng đèn đỏ';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-sway"><line x1="18" y1="2" x2="18" y2="6" stroke="#b45309" stroke-width="1.6"/><rect x="12.5" y="6" width="11" height="3" rx="1" fill="#facc15"/><ellipse cx="18" cy="18" rx="11" ry="10" fill="#dc2626"/><ellipse cx="18" cy="18" rx="5.5" ry="9.8" stroke="#fde047" stroke-width="1.2" fill="none"/><rect x="12.5" y="27" width="11" height="3" rx="1" fill="#facc15"/><line x1="18" y1="30" x2="18" y2="35" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/></g></svg>`;
    }
  } else if (id === 'noel') {
    if (variant === 0) {
      title = 'Cây thông Noel';
      svg = `<svg viewBox="0 0 36 36" fill="none"><rect x="15.5" y="26" width="5" height="6.5" rx="1" fill="#78350f"/><polygon points="18,6 10,17 26,17" fill="#16a34a"/><polygon points="18,12 8,22.5 28,22.5" fill="#15803d"/><polygon points="18,17.5 6.5,27 29.5,27" fill="#166534"/><polygon class="et-anim-twinkle" points="18,2 19.6,5.5 23.4,5.8 20.5,8.2 21.4,11.8 18,9.8 14.6,11.8 15.5,8.2 12.6,5.8 16.4,5.5" fill="#facc15"/><circle class="et-anim-twinkle d1" cx="15" cy="18" r="1.8" fill="#ef4444"/><circle class="et-anim-twinkle d2" cx="21" cy="22" r="1.8" fill="#facc15"/><circle class="et-anim-twinkle d3" cx="14" cy="24" r="1.8" fill="#38bdf8"/></svg>`;
    } else if (variant === 1) {
      title = 'Tất Noel';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-sway"><path d="M14 9 H25 V22 C25 27.5 21 31 14 31.5 C8.5 32 5 29 5.5 24.5 C6 20.5 9.5 19 14 19 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.3"/><rect x="12" y="5" width="15" height="6" rx="3" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/><circle cx="19.5" cy="16" r="2" fill="#fde047"/></g></svg>`;
    } else if (variant === 2) {
      // REDRAWN CRISP 6-FOLD CRYSTALLINE SNOWFLAKE (Animated Slow Spin!)
      title = 'Bông tuyết pha lê';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-spin-slow" stroke="#0284c7" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="3.5" x2="18" y2="32.5"/><line x1="5.4" y1="10.8" x2="30.6" y2="25.2"/><line x1="30.6" y1="10.8" x2="5.4" y2="25.2"/><polyline points="14.8,6.8 18,9.8 21.2,6.8"/><polyline points="14.8,29.2 18,26.2 21.2,29.2"/><polyline points="6.8,14.8 10.6,13.8 9.6,9.8"/><polyline points="29.2,21.2 25.4,22.2 26.4,26.2"/><polyline points="26.4,9.8 25.4,13.8 29.2,14.8"/><polyline points="9.6,26.2 10.6,22.2 6.8,21.2"/><polygon points="18,13.2 22.2,15.6 22.2,20.4 18,22.8 13.8,20.4 13.8,15.6" fill="#bae6fd" stroke="#0284c7" stroke-width="1.35"/></g></svg>`;
    } else {
      // REDRAWN CRISP PEPPERMINT CANDY CANE WITH RED RIBBON BOW (Animated Sway!)
      title = 'Kẹo gậy Noel';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-sway"><path d="M22 31 V12 C22 5.8 12.5 5.8 12.5 12" stroke="#94a3b8" stroke-width="7.8" stroke-linecap="round"/><path d="M22 31 V12 C22 5.8 12.5 5.8 12.5 12" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/><path d="M22 31 V12 C22 5.8 12.5 5.8 12.5 12" stroke="#dc2626" stroke-width="6" stroke-linecap="butt" stroke-dasharray="3.8 4.4"/><path d="M22 19.5 L15 15.8 C13.5 18 13.5 21 15 22.8 Z" fill="#16a34a" stroke="#14532d" stroke-width="0.8"/><path d="M22 19.5 L29 15.8 C30.5 18 30.5 21 29 22.8 Z" fill="#16a34a" stroke="#14532d" stroke-width="0.8"/><circle cx="22" cy="19.5" r="2.4" fill="#dc2626" stroke="#991b1b" stroke-width="0.8"/><circle cx="22" cy="19.5" r="0.8" fill="#fef08a"/></g></svg>`;
    }
  } else if (id === 'halloween') {
    if (variant === 0) {
      title = 'Đầu lâu Halloween';
      svg = `<svg viewBox="0 0 36 36" fill="none"><path d="M18 5 C10 5 5.5 10.5 5.5 17 C5.5 21.8 8.2 24.8 11.2 26.5 V30.5 C11.2 31.8 12.2 32.5 13.5 32.5 H22.5 C23.8 32.5 24.8 31.8 24.8 30.5 V26.5 C27.8 24.8 30.5 21.8 30.5 17 C30.5 10.5 26 5 18 5 Z" fill="#f8fafc" stroke="#312e81" stroke-width="1.8"/><ellipse cx="13.2" cy="16.8" rx="3.2" ry="3.8" fill="#1e1b4b"/><ellipse cx="22.8" cy="16.8" rx="3.2" ry="3.8" fill="#1e1b4b"/><circle class="et-anim-flicker" cx="13.2" cy="16.5" r="1.2" fill="#fb923c"/><circle class="et-anim-flicker" cx="22.8" cy="16.5" r="1.2" fill="#fb923c"/><path d="M18 20.5 L16 24.2 H20 Z" fill="#1e1b4b"/><line x1="15" y1="27.5" x2="15" y2="32" stroke="#312e81" stroke-width="1.5"/><line x1="18" y1="27.5" x2="18" y2="32" stroke="#312e81" stroke-width="1.5"/><line x1="21" y1="27.5" x2="21" y2="32" stroke="#312e81" stroke-width="1.5"/></svg>`;
    } else if (variant === 1) {
      title = 'Bí ngô mặt quỷ';
      svg = `<svg viewBox="0 0 36 36" fill="none"><path d="M18 8 C18 5 20 3.5 22.5 3" stroke="#15803d" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="12.5" cy="20" rx="8.2" ry="11" fill="#ea580c" stroke="#9a3412" stroke-width="1.2"/><ellipse cx="23.5" cy="20" rx="8.2" ry="11" fill="#ea580c" stroke="#9a3412" stroke-width="1.2"/><ellipse cx="18" cy="20" rx="8.5" ry="12" fill="#f97316" stroke="#9a3412" stroke-width="1.2"/><g class="et-anim-flicker"><polygon points="11.5,17.5 15.5,14 16.5,19" fill="#fef08a"/><polygon points="24.5,17.5 20.5,14 19.5,19" fill="#fef08a"/><path d="M11 23.5 L14 26.5 L16.5 24 L18 27 L19.5 24 L22 26.5 L25 23.5 L22.5 28 L13.5 28 Z" fill="#fef08a"/></g></svg>`;
    } else if (variant === 2) {
      title = 'Mặt quỷ nhỏ';
      svg = `<svg viewBox="0 0 36 36" fill="none"><path d="M10 12 L6 4 L15 9 Z" fill="#ea580c"/><path d="M26 12 L30 4 L21 9 Z" fill="#ea580c"/><circle cx="18" cy="20" r="11.5" fill="#7c3aed" stroke="#4c1d95" stroke-width="1.5"/><g class="et-anim-flicker"><path d="M11 16.5 L16 19 L12 20.5 Z" fill="#fde047"/><path d="M25 16.5 L20 19 L24 20.5 Z" fill="#fde047"/></g><path d="M12.5 24.5 Q18 29 23.5 24.5" stroke="#fde047" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    } else {
      title = 'Mũ phù thủy';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-float"><ellipse cx="18" cy="27" rx="14.5" ry="4.2" fill="#4c1d95"/><path d="M9 26 L18 4 L27 26 Z" fill="#6d28d9" stroke="#3b0764" stroke-width="1.3" stroke-linejoin="round"/><path d="M11.5 22 Q18 24.5 24.5 22" stroke="#f97316" stroke-width="3.2" stroke-linecap="round"/><rect x="16" y="21" width="4" height="3.8" rx="0.6" fill="#facc15"/></g></svg>`;
    }
  } else if (id === 'valentine') {
    if (variant === 0) {
      title = 'Trái tim Valentine';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-heartbeat"><path d="M18 31 C18 31 5 22.2 5 13.5 C5 8.8 8.6 5.5 12.8 5.5 C15.4 5.5 17.2 7 18 8.8 C18.8 7 20.6 5.5 23.2 5.5 C27.4 5.5 31 8.8 31 13.5 C31 22.2 18 31 18 31 Z" fill="#e11d48" stroke="#fda4af" stroke-width="1.5"/><path d="M12 11.5 C10.5 12.5 10 14.5 10.5 16" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.65"/></g></svg>`;
    } else if (variant === 1) {
      title = 'Socola ngọt ngào';
      svg = `<svg viewBox="0 0 36 36" fill="none"><rect x="6" y="6" width="24" height="24" rx="6" fill="#5c2d16" stroke="#92400e" stroke-width="1.5"/><path d="M7 14 Q18 10 29 14 M7 21 Q18 17 29 21" stroke="#f9a8d4" stroke-width="1.8" stroke-linecap="round"/><path class="et-anim-heartbeat" d="M18 25 C18 25 12 21 12 17 C12 15 13.5 13.5 15.2 13.5 C16.4 13.5 17.4 14.3 18 15.2 C18.6 14.3 19.6 13.5 20.8 13.5 C22.5 13.5 24 15 24 17 C24 21 18 25 18 25 Z" fill="#fb7185"/></svg>`;
    } else if (variant === 2) {
      title = 'Hộp quà Valentine';
      svg = `<svg viewBox="0 0 36 36" fill="none"><rect x="6" y="13" width="24" height="18" rx="3" fill="#ec4899" stroke="#be185d" stroke-width="1.4"/><rect x="4.5" y="9" width="27" height="6.5" rx="2.5" fill="#f43f5e" stroke="#be185d" stroke-width="1.3"/><rect x="15.5" y="9" width="5" height="22" fill="#fde047"/><path d="M18 9 C12 2 7 7.5 15 9 M18 9 C24 2 29 7.5 21 9" fill="#fde047" stroke="#ca8a04" stroke-width="1"/></svg>`;
    } else {
      title = 'Thư tình Valentine';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-float"><rect x="4.5" y="9" width="27" height="19" rx="3" fill="#ffffff" stroke="#ec4899" stroke-width="1.7"/><path d="M5 10 L18 20 L31 10" stroke="#f472b6" stroke-width="1.6" fill="#fdf2f8"/><path class="et-anim-heartbeat" d="M18 23.5 C18 23.5 13.2 20.2 13.2 17.2 C13.2 15.6 14.4 14.5 15.8 14.5 C16.8 14.5 17.5 15.1 18 15.9 C18.5 15.1 19.2 14.5 20.2 14.5 C21.6 14.5 22.8 15.6 22.8 17.2 C22.8 20.2 18 23.5 18 23.5 Z" fill="#e11d48"/></g></svg>`;
    }
  } else if (id === 'teachersday') {
    // 20/11 FIXED: Red Rose instead of yellow sunflower!
    if (variant === 0) {
      title = 'Hoa hồng tri ân 20/11';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-sway"><line x1="18" y1="20" x2="18" y2="33" stroke="#15803d" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="13" cy="27" rx="4.5" ry="2.2" transform="rotate(-25 13 27)" fill="#16a34a"/><ellipse cx="23" cy="28" rx="4.5" ry="2.2" transform="rotate(25 23 28)" fill="#16a34a"/><circle cx="18" cy="14" r="9.5" fill="#be123c"/><circle cx="15" cy="12" r="5.8" fill="#e11d48"/><circle cx="21" cy="12.5" r="5.8" fill="#f43f5e"/><path d="M14.5 13.5 C15.2 10 20.8 10 21.5 13.5 C22 16 18.8 17.8 17 16.5 C15.8 15.6 16.5 13.4 18.4 13.4" stroke="#ffe4e6" stroke-width="1.4" stroke-linecap="round" fill="none"/></g></svg>`;
    } else if (variant === 1) {
      title = 'Bảng phấn 20/11';
      svg = `<svg viewBox="0 0 36 36" fill="none"><rect x="4" y="7" width="28" height="21" rx="3" fill="#14532d" stroke="#b45309" stroke-width="2.2"/><text x="18" y="21" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-weight="800" font-size="9">20/11</text></svg>`;
    } else if (variant === 2) {
      title = 'Bút máy & Sổ';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-float"><path d="M6 10 Q12 8 18 11 Q24 8 30 10 V27 Q24 25 18 28 Q12 25 6 27 Z" fill="#ffffff" stroke="#1e3a8a" stroke-width="1.6"/><line x1="18" y1="11" x2="18" y2="28" stroke="#93c5fd" stroke-width="1.2"/><path d="M21 6 L30 15 L27 18 L18 9 Z" fill="#e11d48"/></g></svg>`;
    } else {
      title = 'Mũ cử nhân tri ân';
      svg = `<svg viewBox="0 0 36 36" fill="none"><polygon points="18,7 4,14 18,21 32,14" fill="#1e3a8a"/><path d="M10 17.5 V24 C10 26.5 13.6 28 18 28 C22.4 28 26 26.5 26 24 V17.5" fill="#1d4ed8"/><g class="et-anim-sway"><line x1="30" y1="15" x2="30" y2="25" stroke="#e11d48" stroke-width="2" stroke-linecap="round"/><circle cx="30" cy="26" r="2.2" fill="#e11d48"/></g></svg>`;
    }
  } else if (id === 'superhero') {
    if (variant === 0) {
      title = 'Khiên siêu anh hùng';
      svg = `<svg viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="14" fill="#dc2626"/><circle cx="18" cy="18" r="10.2" fill="#ffffff"/><circle cx="18" cy="18" r="6.8" fill="#1d4ed8"/><polygon class="et-anim-twinkle" points="18,12.5 19.5,16.2 23.5,16.4 20.3,18.8 21.4,22.5 18,20.3 14.6,22.5 15.7,18.8 12.5,16.4 16.5,16.2" fill="#ffffff"/></svg>`;
    } else if (variant === 1) {
      title = 'Tia chớp năng lượng';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-zap"><circle cx="18" cy="18" r="13.5" fill="#fef08a" stroke="#dc2626" stroke-width="2"/><polygon points="20,6 10,19 17.5,19 15,30 26,16.5 18.5,16.5" fill="#eab308" stroke="#b45309" stroke-width="1.2" stroke-linejoin="round"/></g></svg>`;
    } else if (variant === 2) {
      title = 'Mặt nạ Siêu Nhân';
      svg = `<svg viewBox="0 0 36 36" fill="none"><path d="M4 14 Q11 9 18 13 Q25 9 32 14 C32 23 26 27 22 25 L18 22 L14 25 C10 27 4 23 4 14 Z" fill="#dc2626" stroke="#facc15" stroke-width="1.6"/><polygon points="8,16 15,18 10,21" fill="#ffffff"/><polygon points="28,16 21,18 26,21" fill="#ffffff"/></svg>`;
    } else {
      title = 'Huy hiệu kim cương';
      svg = `<svg viewBox="0 0 36 36" fill="none"><polygon points="10,8 26,8 32,16 18,31 4,16" fill="#1d4ed8" stroke="#facc15" stroke-width="1.8" stroke-linejoin="round"/><polygon class="et-anim-twinkle" points="18,12 20,16.8 25,17 21,20 22.4,25 18,22 13.6,25 15,20 11,17 16,16.8" fill="#facc15"/></svg>`;
    }
  } else if (id === 'japan') {
    if (variant === 0) {
      title = 'Cổng Torii Nhật Bản';
      svg = `<svg viewBox="0 0 36 36" fill="none"><path d="M4 10 Q18 6 32 10 L30 13.5 Q18 10.5 6 13.5 Z" fill="#dc2626"/><rect x="7" y="16" width="22" height="3" fill="#dc2626"/><rect x="10" y="12" width="3.5" height="20" fill="#b91c1c"/><rect x="22.5" y="12" width="3.5" height="20" fill="#b91c1c"/><rect x="16.5" y="12" width="3" height="5" fill="#1e1b4b"/></svg>`;
    } else if (variant === 1) {
      title = 'Hoa anh đào Sakura';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-spin-slow"><circle cx="18" cy="10" r="5.5" fill="#f9a8d4"/><circle cx="25.6" cy="15.5" r="5.5" fill="#f9a8d4"/><circle cx="22.8" cy="24.5" r="5.5" fill="#f9a8d4"/><circle cx="13.2" cy="24.5" r="5.5" fill="#f9a8d4"/><circle cx="10.4" cy="15.5" r="5.5" fill="#f9a8d4"/><circle cx="18" cy="18" r="3" fill="#db2777"/></g></svg>`;
    } else if (variant === 2) {
      title = 'Quạt xếp Sensu';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-sway"><path d="M18 29 L4 14 A20 20 0 0 1 32 14 Z" fill="#fff1f2" stroke="#3730a3" stroke-width="1.6"/><circle cx="18" cy="16" r="5" fill="#e11d48"/></g></svg>`;
    } else {
      title = 'Núi Phú Sĩ';
      svg = `<svg viewBox="0 0 36 36" fill="none"><circle cx="25" cy="12" r="5" fill="#fb7185"/><polygon points="4,29 14,12 22,12 32,29" fill="#3730a3"/><polygon points="14,12 22,12 25,18 21,16 18,19 15,16 11,18" fill="#ffffff"/></svg>`;
    }
  } else if (id === 'china') {
    // TRUNG QUỐC FIXED: Imperial Crimson & Antique Gold!
    if (variant === 0) {
      title = 'Đèn lồng cung đình';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-sway"><line x1="18" y1="2" x2="18" y2="6" stroke="#b45309" stroke-width="1.6"/><rect x="12" y="6" width="12" height="3" rx="1" fill="#f59e0b"/><ellipse cx="18" cy="17.5" rx="11" ry="9.5" fill="#b91c1c" stroke="#facc15" stroke-width="1.2"/><ellipse cx="18" cy="17.5" rx="5.5" ry="9.2" stroke="#fde047" stroke-width="1.1" fill="none"/><rect x="12" y="26.5" width="12" height="3" rx="1" fill="#f59e0b"/><line x1="18" y1="29.5" x2="18" y2="35" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/></g></svg>`;
    } else if (variant === 1) {
      title = 'Gấu trúc Panda';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-float"><circle cx="10" cy="10" r="4.5" fill="#0f172a"/><circle cx="26" cy="10" r="4.5" fill="#0f172a"/><ellipse cx="18" cy="19" rx="12" ry="10.5" fill="#ffffff" stroke="#0f172a" stroke-width="1.6"/><ellipse cx="13" cy="18" rx="3.4" ry="4.2" fill="#0f172a"/><ellipse cx="23" cy="18" rx="3.4" ry="4.2" fill="#0f172a"/><circle cx="13.5" cy="17.2" r="1.1" fill="#ffffff"/><circle cx="22.5" cy="17.2" r="1.1" fill="#ffffff"/><ellipse cx="18" cy="22.5" rx="2.2" ry="1.4" fill="#0f172a"/></g></svg>`;
    } else if (variant === 2) {
      title = 'Mái đình cung đình';
      svg = `<svg viewBox="0 0 36 36" fill="none"><path d="M5 14 Q18 5 31 14 L28 17 Q18 11 8 17 Z" fill="#b91c1c" stroke="#f59e0b" stroke-width="1"/><path d="M8 22 Q18 16 28 22" stroke="#991b1b" stroke-width="2.6" stroke-linecap="round"/><rect x="11" y="21" width="14" height="10" fill="#fffbeb" stroke="#b91c1c" stroke-width="1.5"/><rect x="15.5" y="24" width="5" height="7" rx="2" fill="#b91c1c"/></svg>`;
    } else {
      title = 'Ấm trà cung đình';
      svg = `<svg viewBox="0 0 36 36" fill="none"><path class="et-anim-steam d1" d="M15 9 Q13 5 16 2.5" stroke="#d97706" stroke-width="1.5" stroke-linecap="round"/><path class="et-anim-steam d2" d="M21 9 Q19 5 22 2.5" stroke="#d97706" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="18" cy="22" rx="10.5" ry="8.5" fill="#b91c1c" stroke="#f59e0b" stroke-width="1.6"/><path d="M8 22 Q3 20 4 14" stroke="#b91c1c" stroke-width="2.2" stroke-linecap="round"/><path d="M28 18 C33 18 33 26 27 26" stroke="#b91c1c" stroke-width="1.8" fill="none"/><ellipse cx="18" cy="13" rx="6" ry="2.5" fill="#d97706"/><path d="M12 22 Q15 19 18 22 T24 22" stroke="#fde047" stroke-width="1.3"/></svg>`;
    }
  } else if (id === 'space') {
    if (variant === 0) {
      title = 'Tên lửa vũ trụ';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g transform="translate(18,18) rotate(30)"><g class="et-anim-float"><path d="M0 -13 C5 -7 7 1 6 8 H-6 C-7 1 -5 -7 0 -13 Z" fill="#f8fafc" stroke="#312e81" stroke-width="1.6"/><path d="M0 -13 C3 -9 5 -5 5 -3 H-5 C-5 -5 -3 -9 0 -13 Z" fill="#ef4444"/><circle cx="0" cy="0" r="2.8" fill="#38bdf8"/><path d="M-6 3 L-11 9 L-5 9 Z" fill="#4338ca"/><path d="M6 3 L11 9 L5 9 Z" fill="#4338ca"/><path class="et-anim-flame" d="M-3 9 Q0 17 3 9 Z" fill="#f97316"/></g></g></svg>`;
    } else if (variant === 1) {
      title = 'Sao Thổ';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g transform="translate(18,18) rotate(-18)"><circle cx="0" cy="0" r="9" fill="#818cf8" stroke="#4338ca" stroke-width="1.4"/><ellipse cx="0" cy="1" rx="16" ry="4.5" stroke="#06b6d4" stroke-width="2.2"/></g></svg>`;
    } else if (variant === 2) {
      title = 'Mũ phi hành gia';
      svg = `<svg viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="12" fill="#ffffff" stroke="#4338ca" stroke-width="1.8"/><rect x="9.5" y="12" width="17" height="11" rx="5.5" fill="#1e1b4b"/><path d="M12.5 15 Q16 13.5 19.5 15.5" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    } else {
      title = 'Đĩa bay UFO';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-float"><path d="M12 17 A6 6 0 0 1 24 17 Z" fill="#38bdf8" stroke="#1e3a8a" stroke-width="1.4"/><ellipse cx="18" cy="19" rx="14" ry="5" fill="#6366f1" stroke="#312e81" stroke-width="1.5"/><circle class="et-anim-twinkle d1" cx="11" cy="19" r="1.4" fill="#fde047"/><circle class="et-anim-twinkle d2" cx="18" cy="20" r="1.4" fill="#fde047"/><circle class="et-anim-twinkle d3" cx="25" cy="19" r="1.4" fill="#fde047"/></g></svg>`;
    }
  } else if (id === 'ocean') {
    if (variant === 0) {
      title = 'Cá voi xanh';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-float"><path class="et-anim-bubble" d="M16 10 Q12 5 9 7 M18 10 Q22 5 25 7" stroke="#38bdf8" stroke-width="1.6" stroke-linecap="round"/><path d="M5 21 C5 12 13 10 21 11 C26 12 29 16 29 21 C29 26 23 28 14 28 C8 28 5 25 5 21 Z" fill="#0284c7"/><path d="M27 19 L34 14 L32 23 Z" fill="#0369a1"/><circle cx="11.5" cy="19" r="1.6" fill="#0f172a"/></g></svg>`;
    } else if (variant === 1) {
      title = 'Vỏ sò ngọc trai';
      svg = `<svg viewBox="0 0 36 36" fill="none"><path d="M6 21 C5 12 11 7 18 7 C25 7 31 12 30 21 L25 28 H11 Z" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.5"/><circle class="et-anim-twinkle" cx="18" cy="21" r="4.5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/></svg>`;
    } else if (variant === 2) {
      title = 'Sao biển san hô';
      svg = `<svg viewBox="0 0 36 36" fill="none"><polygon points="18,4 21.8,13 31.5,13.6 24,19.8 26.4,29.5 18,24.2 9.6,29.5 12,19.8 4.5,13.6 14.2,13" fill="#fb7185" stroke="#e11d48" stroke-width="1.5" stroke-linejoin="round"/><circle cx="18" cy="17.5" r="2.2" fill="#fef08a"/></svg>`;
    } else {
      title = 'Sứa biển đại dương';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-float"><path d="M8 18 A10 10 0 0 1 28 18 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.5"/><path d="M12 18 Q10 24 12 30 M18 18 Q20 24 18 31 M24 18 Q22 24 24 30" stroke="#14b8a6" stroke-width="1.8" stroke-linecap="round"/></g></svg>`;
    }
  } else if (id === 'cyberpunk') {
    // GAMING SCI-FI HUD CHARMS!
    if (variant === 0) {
      title = 'Tay cầm Pro LED';
      svg = `<svg viewBox="0 0 36 36" fill="none"><rect x="4" y="10" width="28" height="16" rx="8" fill="#0f172a" stroke="#06b6d4" stroke-width="1.8"/><line x1="11" y1="15" x2="11" y2="21" stroke="#22d3ee" stroke-width="2.2" stroke-linecap="round"/><line x1="8" y1="18" x2="14" y2="18" stroke="#22d3ee" stroke-width="2.2" stroke-linecap="round"/><circle class="et-anim-neon-pulse d1" cx="24" cy="15.8" r="1.8" fill="#f43f5e"/><circle class="et-anim-neon-pulse d2" cx="27" cy="19.6" r="1.8" fill="#10b981"/></svg>`;
    } else if (variant === 1) {
      title = 'Radar HUD Lượng Tử';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-spin-slow"><polygon points="18,4 30,11 30,25 18,32 6,25 6,11" fill="#0f172a" stroke="#06b6d4" stroke-width="1.7" stroke-dasharray="5 2.5"/><line x1="18" y1="18" x2="26" y2="13" stroke="#10b981" stroke-width="2" stroke-linecap="round"/></g><circle class="et-anim-neon-pulse" cx="18" cy="18" r="3" fill="#22d3ee"/></svg>`;
    } else if (variant === 2) {
      title = 'Tai nghe E-Sports LED';
      svg = `<svg viewBox="0 0 36 36" fill="none"><path d="M8 20 A10 10 0 0 1 28 20" stroke="#38bdf8" stroke-width="2.8" stroke-linecap="round"/><rect x="5" y="17" width="6" height="12" rx="3" fill="#0f172a" stroke="#22d3ee" stroke-width="1.5"/><rect x="25" y="17" width="6" height="12" rx="3" fill="#0f172a" stroke="#818cf8" stroke-width="1.5"/><circle class="et-anim-neon-pulse" cx="8" cy="23" r="1.5" fill="#22d3ee"/><circle class="et-anim-neon-pulse d2" cx="28" cy="23" r="1.5" fill="#10b981"/></svg>`;
    } else {
      title = 'Chip Lượng Tử AI';
      svg = `<svg viewBox="0 0 36 36" fill="none"><rect x="10" y="10" width="16" height="16" rx="3" fill="#0f172a" stroke="#06b6d4" stroke-width="1.8"/><rect class="et-anim-neon-pulse" x="14.5" y="14.5" width="7" height="7" rx="1.2" fill="#10b981"/><path d="M14 5 V10 M22 5 V10 M14 26 V31 M22 26 V31 M5 14 H10 M5 22 H10 M26 14 H31 M26 22 H31" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round"/></svg>`;
    }
  } else if (id === 'botanical') {
    if (variant === 0) {
      title = 'Lá Monstera';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-sway"><path d="M18 5 C26 7 31 15 29 24 C27 30 21 31 18 30 C15 31 9 30 7 24 C5 15 10 7 18 5 Z" fill="#15803d"/><line x1="18" y1="9" x2="18" y2="33" stroke="#86efac" stroke-width="1.8" stroke-linecap="round"/><path d="M19 14 L27 12 M19 21 L27 20 M17 15 L9 13 M17 22 L9 21" stroke="#f0fdf4" stroke-width="2.2" stroke-linecap="round"/></g></svg>`;
    } else if (variant === 1) {
      title = 'Chậu xương rồng';
      svg = `<svg viewBox="0 0 36 36" fill="none"><polygon points="10,22 26,22 24,32 12,32" fill="#d97706"/><rect x="14" y="8" width="8" height="15" rx="4" fill="#16a34a"/><path d="M14 15 H9 V11 M22 14 H27 V10" stroke="#16a34a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="7" r="2.6" fill="#fb7185"/></svg>`;
    } else if (variant === 2) {
      title = 'Nấm đỏ rừng xanh';
      svg = `<svg viewBox="0 0 36 36" fill="none"><rect x="14" y="19" width="8" height="12" rx="3" fill="#fef3c7" stroke="#d97706" stroke-width="1.3"/><path d="M6 20 C6 8 30 8 30 20 Z" fill="#ef4444" stroke="#991b1b" stroke-width="1.4"/><circle cx="13" cy="14" r="2" fill="#ffffff"/><circle cx="21" cy="13" r="2.3" fill="#ffffff"/></svg>`;
    } else {
      title = 'Bướm rừng xanh';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-flap"><ellipse cx="12" cy="15" rx="6.5" ry="5" fill="#38bdf8"/><ellipse cx="24" cy="15" rx="6.5" ry="5" fill="#38bdf8"/><ellipse cx="13" cy="23" rx="4.5" ry="3.8" fill="#22c55e"/><ellipse cx="23" cy="23" rx="4.5" ry="3.8" fill="#22c55e"/><line x1="18" y1="10" x2="18" y2="27" stroke="#14532d" stroke-width="2" stroke-linecap="round"/></g></svg>`;
    }
  } else if (id === 'magic') {
    if (variant === 0) {
      title = 'Đũa phép sao vàng';
      svg = `<svg viewBox="0 0 36 36" fill="none"><line x1="6" y1="30" x2="21" y2="15" stroke="#78350f" stroke-width="3.2" stroke-linecap="round"/><polygon class="et-anim-twinkle" points="23,6 25,11.5 31,12 26.5,15.8 28,21.5 23,18.2 18,21.5 19.5,15.8 15,12 21,11.5" fill="#facc15" stroke="#ca8a04" stroke-width="1"/></svg>`;
    } else if (variant === 1) {
      title = 'Lọ thuốc phép sủi bọt';
      svg = `<svg viewBox="0 0 36 36" fill="none"><circle class="et-anim-bubble d1" cx="16" cy="4" r="1.8" fill="#c084fc"/><rect x="15" y="6" width="6" height="4.5" rx="1.2" fill="#d97706"/><path d="M14 10.5 H22 V15.5 L29 25 C30.5 28 28.5 31 25 31 H11 C7.5 31 5.5 28 7 25 L14 15.5 Z" fill="#f3e8ff" stroke="#7e22ce" stroke-width="1.6"/><path d="M10 21 H26 L27.5 25 C28.5 27.5 27 29.5 24.5 29.5 H11.5 C9 29.5 7.5 27.5 8.5 25 Z" fill="#a855f7"/><circle class="et-anim-bubble d2" cx="15" cy="25" r="1.8" fill="#fef08a"/></svg>`;
    } else if (variant === 2) {
      title = 'Sách ma pháp cổ';
      svg = `<svg viewBox="0 0 36 36" fill="none"><rect x="6" y="6" width="24" height="24" rx="3.5" fill="#581c87" stroke="#eab308" stroke-width="1.8"/><polygon class="et-anim-twinkle" points="18,11 20,16 25.5,16.2 21,19.4 22.6,24.5 18,21.4 13.4,24.5 15,19.4 10.5,16.2 16,16" fill="#facc15"/></svg>`;
    } else {
      title = 'Cú trắng đưa thư';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-float"><ellipse cx="18" cy="20" rx="10.5" ry="11.5" fill="#f8fafc" stroke="#7e22ce" stroke-width="1.5"/><circle cx="14" cy="16" r="3.4" fill="#fef08a" stroke="#ca8a04" stroke-width="1"/><circle cx="22" cy="16" r="3.4" fill="#fef08a" stroke="#ca8a04" stroke-width="1"/><circle cx="14" cy="16" r="1.5" fill="#1e1b4b"/><circle cx="22" cy="16" r="1.5" fill="#1e1b4b"/><polygon points="18,18.5 15.8,22 20.2,22" fill="#f97316"/></g></svg>`;
    }
  } else if (id === 'coffee') {
    if (variant === 0) {
      title = 'Ly Latte nóng bốc khói';
      svg = `<svg viewBox="0 0 36 36" fill="none"><path class="et-anim-steam d1" d="M12 10 Q10 6 13 3" stroke="#d97706" stroke-width="1.7" stroke-linecap="round"/><path class="et-anim-steam d2" d="M18 9.5 Q16 5.5 19 2.5" stroke="#b45309" stroke-width="1.7" stroke-linecap="round"/><path d="M6 13 H24 V22.5 C24 27.5 20 30 15 30 C10 30 6 27.5 6 22.5 Z" fill="#ffffff" stroke="#92400e" stroke-width="1.8"/><path d="M24 15 H28 C30.2 15 31.5 17 31.5 19.2 C31.5 21.4 30.2 23.2 28 23.2 H23.5" stroke="#92400e" stroke-width="2"/><ellipse cx="15" cy="13" rx="9" ry="2.8" fill="#92400e"/></svg>`;
    } else if (variant === 1) {
      title = 'Bánh sừng bò Croissant';
      svg = `<svg viewBox="0 0 36 36" fill="none"><path d="M5 23 C6 12 12 9 18 9 C24 9 30 12 31 23 C27 27 23 26 21 23 C19 25 17 25 15 23 C13 26 9 27 5 23 Z" fill="#f59e0b" stroke="#92400e" stroke-width="1.6"/><path d="M13 11 Q15 17 14 23 M23 11 Q21 17 22 23" stroke="#b45309" stroke-width="1.4"/></svg>`;
    } else if (variant === 2) {
      title = 'Hạt cà phê rang';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-float"><g transform="translate(18,18) rotate(-25)"><ellipse cx="0" cy="0" rx="12" ry="8.5" fill="#78350f" stroke="#451a03" stroke-width="1.5"/><path d="M-10.5 0 Q-3 -3.5 0 0 T10.5 0" stroke="#fef3c7" stroke-width="1.8" fill="none"/></g></g></svg>`;
    } else {
      title = 'Ly Matcha đá';
      svg = `<svg viewBox="0 0 36 36" fill="none"><g class="et-anim-float"><line x1="21" y1="4" x2="17" y2="12" stroke="#15803d" stroke-width="2.4" stroke-linecap="round"/><path d="M9 13 H27 L24.5 31 H11.5 Z" fill="#dcfce7" stroke="#15803d" stroke-width="1.5"/><path d="M10.5 20 H25.5 L24 30 H12 Z" fill="#4ade80"/><path d="M8.5 13 A9.5 7 0 0 1 27.5 13 Z" fill="#ffffff" stroke="#15803d" stroke-width="1.4"/></g></svg>`;
    }
  }

  if (!svg) return '';
  return `<span class="et-card-charm is-${id}" title="${title}" aria-hidden="true">${svg}</span>`;
}

// =========================================================================
// 3. PART BANNER MINI EMBLEM
// =========================================================================
export function renderExamPartCharm(themeId, partNum = 1) {
  const id = normalizeExamTheme(themeId);
  if (!id) return '';
  return renderExamCardCharm(id, (partNum - 1) % 4).replace('et-card-charm', 'et-part-charm');
}

// =========================================================================
// 4. OUTER-MARGIN AMBIENT FESTIVE DECORATIONS (Wide Desktop >= 1490px Only!)
// =========================================================================
export function renderExamMarginAmbience(themeId) {
  const id = normalizeExamTheme(themeId);
  if (!id) return '';

  let sideDecor = '';
  if (id === 'tet') {
    sideDecor = `
      <div class="et-side-scroll is-left is-tet">
        <div class="et-scroll-cap"></div>
        <div class="et-scroll-body"><span>XUÂN</span><span>AN</span><span>KHANG</span></div>
        <div class="et-scroll-cap"></div>
        <div class="et-scroll-tassel"></div>
      </div>
      <div class="et-side-scroll is-right is-tet">
        <div class="et-scroll-cap"></div>
        <div class="et-scroll-body"><span>THI</span><span>ĐỖ</span><span>ĐẠT</span></div>
        <div class="et-scroll-cap"></div>
        <div class="et-scroll-tassel"></div>
      </div>
    `;
  } else {
    const leftCharm = renderExamCardCharm(id, 0).replace('et-card-charm', 'et-side-badge');
    const rightCharm = renderExamCardCharm(id, 1).replace('et-card-charm', 'et-side-badge');
    const leftSub = renderExamCardCharm(id, 2).replace('et-card-charm', 'et-side-badge is-sm');
    const rightSub = renderExamCardCharm(id, 3).replace('et-card-charm', 'et-side-badge is-sm');
    sideDecor = `
      <div class="et-side-hang is-left is-${id}">
        <div class="et-side-cord"></div>
        ${leftCharm}
        <div class="et-side-cord is-short"></div>
        ${leftSub}
      </div>
      <div class="et-side-hang is-right is-${id}">
        <div class="et-side-cord"></div>
        ${rightCharm}
        <div class="et-side-cord is-short"></div>
        ${rightSub}
      </div>
    `;
  }

  return `<div class="et-margin-ambience is-${id}" aria-hidden="true">${sideDecor}</div>`;
}
