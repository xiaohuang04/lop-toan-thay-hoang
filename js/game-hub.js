/**
 * KHO GAME TỰ ÔN TẬP (STUDY GAME HUB)
 * - Admin (Giáo viên):
 *    + Quản lý danh sách bài tập game đã tạo (lọc, ẩn/hiện, sửa, xóa, chơi thử GV)
 *    + Kho vỏ game (3 vỏ game độc lập, xem bản minh họa, tạo bài tập từ vỏ)
 *    + Tạo bài tập game: tự nhập Lớp & Tiêu đề Chương, nạp đề từ Ngân hàng đề có sẵn / file .tex .docx .json / bộ minh họa,
 *      chỉnh ảnh/TikZ/lời giải hoặc xóa bớt câu, cảnh báo sức chứa từng vỏ
 * - Học sinh:
 *    + Xem danh sách bài tập game được giao theo khối/lớp, xem tiến độ đang làm dở & điểm số
 *    + Vào chơi toàn màn hình ngay trong ứng dụng (tự lưu kết quả từng câu)
 */
import { escapeHtml, escapeAttr, formatDateTimeVN, getDeadlineStatus } from './exam-engine.js?v=20261127p';
import { attachJellyTabs } from './ux-effects.js?v=20261224a';
import { createSkyGardenController } from './sky-garden-ui.js?v=20261224m';

const GAME_SHELLS = [
  {
    id: 'temple',
    code: 'VỎ 01',
    name: 'Ngôi Đền Cổ Tự',
    defaultTitle: 'BÍ MẬT NGÔI ĐỀN CỔ TỰ',
    tagline: 'Phiến đá cổ · Bánh răng 4 cổ ngữ · Két sắt mật mã',
    url: '/study-game/chuong-1.html',
    demoScript: '/study-game/chuong-1-data.js',
    demoGlobal: 'CHAPTER1_TEMPLE_DATA',
    progressPrefix: 'edu_shell1_progress_v1_',
    tone: 'temple',
    limits: {
      mcqOpt: 30,
      mcqMax: 30,
      tfMax: 12,
      saMax: 20,
      summary: '≤30 ABCD · ≤12 Đ/S · ≤20 TLN',
    },
    thumbSvg: () => `
      <svg viewBox="0 0 320 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="gh-thumb-svg">
        <rect width="320" height="120" fill="#13161d"/>
        <path d="M0 98 L320 98 L320 120 L0 120 Z" fill="#0c0e13"/>
        <rect x="44" y="24" width="18" height="74" fill="#1d222d" stroke="#303848" stroke-width="1.2"/>
        <rect x="258" y="24" width="18" height="74" fill="#1d222d" stroke="#303848" stroke-width="1.2"/>
        <path d="M34 24 L286 24 L276 14 L44 14 Z" fill="#232936" stroke="#c89b54" stroke-opacity="0.45" stroke-width="1.2"/>
        <path d="M114 98 L114 54 A46 46 0 0 1 206 54 L206 98 Z" fill="#1a1f2a" stroke="#c89b54" stroke-width="1.6"/>
        <circle cx="160" cy="66" r="22" fill="#11141b" stroke="#c89b54" stroke-width="1.6"/>
        <circle cx="160" cy="66" r="10" fill="none" stroke="#c89b54" stroke-dasharray="3 3" stroke-width="1.4"/>
        <line x1="160" y1="44" x2="160" y2="56" stroke="#c89b54" stroke-width="1.6"/>
        <line x1="160" y1="76" x2="160" y2="88" stroke="#c89b54" stroke-width="1.6"/>
        <line x1="138" y1="66" x2="150" y2="66" stroke="#c89b54" stroke-width="1.6"/>
        <line x1="170" y1="66" x2="182" y2="66" stroke="#c89b54" stroke-width="1.6"/>
        <circle cx="160" cy="66" r="3" fill="#e0b973"/>
      </svg>
    `,
  },
  {
    id: 'fortress',
    code: 'VỎ 02',
    name: 'Pháo Đài Băng Giá & Rồng Tuyết',
    defaultTitle: 'PHÁO ĐÀI BĂNG GIÁ & RỒNG TUYẾT',
    tagline: 'Tháp canh đỉnh núi · Cổng thành 4 chốt · Phá giáp Rồng Tuyết',
    url: '/study-game/chuong-2.html',
    demoScript: '/study-game/chuong-2-data.js',
    demoGlobal: 'CHAPTER2_FORTRESS_DATA',
    progressPrefix: 'edu_shell2_progress_v1_',
    tone: 'fortress',
    limits: {
      mcqOpt: 10,
      mcqMax: 20,
      tfMax: 8,
      saMax: 12,
      summary: '≤10–20 ABCD · ≤8 Đ/S · ≤12 TLN',
    },
    thumbSvg: () => `
      <svg viewBox="0 0 320 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="gh-thumb-svg">
        <rect width="320" height="120" fill="#e6eef6"/>
        <polygon points="0,120 72,38 144,120" fill="#cddae8"/>
        <polygon points="104,120 190,26 286,120" fill="#bdcfe1"/>
        <polygon points="190,26 168,52 184,48 190,56 202,47 214,53" fill="#ffffff"/>
        <polygon points="72,38 56,56 68,53 74,60 88,56" fill="#ffffff"/>
        <path d="M0 92 Q85 80 165 88 T320 84 L320 120 L0 120 Z" fill="#1b3550"/>
        <rect x="64" y="64" width="16" height="30" fill="#2c4a6b" stroke="#0f2338" stroke-width="1.2"/>
        <rect x="148" y="48" width="24" height="44" fill="#254261" stroke="#0f2338" stroke-width="1.3"/>
        <rect x="234" y="62" width="16" height="30" fill="#2c4a6b" stroke="#0f2338" stroke-width="1.2"/>
        <circle cx="72" cy="59" r="3.5" fill="#e07a38"/>
        <circle cx="160" cy="43" r="4" fill="#e07a38"/>
        <circle cx="242" cy="57" r="3.5" fill="#e07a38"/>
        <line x1="80" y1="78" x2="148" y2="74" stroke="#8ea9c4" stroke-width="1.4"/>
        <line x1="172" y1="74" x2="234" y2="76" stroke="#8ea9c4" stroke-width="1.4"/>
      </svg>
    `,
  },
  {
    id: 'train',
    code: 'VỎ 03',
    name: 'Chuyến Tàu Phá Án Lúc Nửa Đêm',
    defaultTitle: 'CHUYẾN TÀU PHÁ ÁN LÚC NỬA ĐÊM',
    tagline: 'Phiếu vật chứng · Đối chất 4 nhân chứng · Vali mật mã',
    url: '/study-game/chuong-3.html',
    demoScript: '/study-game/chuong-3-data.js',
    demoGlobal: 'CHAPTER3_TRAIN_DATA',
    progressPrefix: 'edu_shell3_progress_v1_',
    tone: 'train',
    limits: {
      mcqOpt: 25,
      mcqMax: 25,
      tfMax: 10,
      saMax: 20,
      summary: '≤25 ABCD · ≤10 Đ/S · ≤20 TLN',
    },
    thumbSvg: () => `
      <svg viewBox="0 0 320 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="gh-thumb-svg">
        <rect width="320" height="120" fill="#152620"/>
        <line x1="0" y1="100" x2="320" y2="100" stroke="#c89e55" stroke-opacity="0.4" stroke-width="2"/>
        <rect x="34" y="34" width="252" height="60" rx="6" fill="#1f372e" stroke="#c89e55" stroke-width="1.5"/>
        <line x1="34" y1="78" x2="286" y2="78" stroke="#c89e55" stroke-opacity="0.55" stroke-width="1.2"/>
        <rect x="52" y="45" width="46" height="24" rx="3" fill="#f3e6c8" stroke="#c89e55" stroke-width="1.2"/>
        <rect x="112" y="45" width="46" height="24" rx="3" fill="#f3e6c8" stroke="#c89e55" stroke-width="1.2"/>
        <rect x="172" y="45" width="46" height="24" rx="3" fill="#f3e6c8" stroke="#c89e55" stroke-width="1.2"/>
        <rect x="232" y="45" width="36" height="24" rx="3" fill="#d9c6a0" stroke="#c89e55" stroke-width="1.2"/>
        <circle cx="76" cy="98" r="7" fill="#0f1b17" stroke="#c89e55" stroke-width="1.5"/>
        <circle cx="110" cy="98" r="7" fill="#0f1b17" stroke="#c89e55" stroke-width="1.5"/>
        <circle cx="212" cy="98" r="7" fill="#0f1b17" stroke="#c89e55" stroke-width="1.5"/>
        <circle cx="246" cy="98" r="7" fill="#0f1b17" stroke="#c89e55" stroke-width="1.5"/>
      </svg>
    `,
  },
  {
    id: 'submarine',
    code: 'VỎ 04',
    name: 'Tàu Ngầm Vượt Bãi Thủy Lôi',
    defaultTitle: 'TÀU NGẦM VƯỢT BÃI THỦY LÔI',
    tagline: 'Dò luồng Sonar · 4 van áp suất thép · Cần cẩu vớt Tinh Thể',
    url: '/study-game/chuong-4.html',
    demoScript: '/study-game/chuong-4-data.js',
    demoGlobal: 'CHAPTER4_SUBMARINE_DATA',
    progressPrefix: 'edu_shell4_progress_v1_',
    tone: 'submarine',
    limits: {
      mcqOpt: 25,
      mcqMax: 25,
      tfMax: 10,
      saMax: 20,
      summary: '≤25 ABCD · ≤10 Đ/S · ≤20 TLN',
    },
    thumbSvg: () => `
      <svg viewBox="0 0 320 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="gh-thumb-svg">
        <rect width="320" height="120" fill="#061720"/>
        <line x1="0" y1="36" x2="320" y2="36" stroke="#153c4c" stroke-dasharray="4 5"/>
        <line x1="0" y1="82" x2="320" y2="82" stroke="#11313f" stroke-dasharray="4 5"/>
        <path d="M196 58 L292 32 L292 84 Z" fill="#3dd6b5" fill-opacity="0.1"/>
        <rect x="112" y="34" width="24" height="14" rx="3" fill="#184556" stroke="#3dd6b5" stroke-width="1.3"/>
        <rect x="74" y="44" width="122" height="28" rx="14" fill="#133847" stroke="#3dd6b5" stroke-width="1.6"/>
        <path d="M62 50 L74 54 L74 62 L62 66 Z" fill="#f0a23a"/>
        <circle cx="110" cy="58" r="5" fill="#061720" stroke="#f0a23a" stroke-width="1.5"/>
        <circle cx="140" cy="58" r="5" fill="#061720" stroke="#f0a23a" stroke-width="1.5"/>
        <circle cx="170" cy="58" r="5" fill="#061720" stroke="#3dd6b5" stroke-width="1.5"/>
        <circle cx="256" cy="34" r="7" fill="#102b36" stroke="#e05252" stroke-width="1.3"/>
        <polygon points="276,84 285,93 281,108 271,108 267,93" fill="#3dd6b5" fill-opacity="0.24" stroke="#3dd6b5" stroke-width="1.4"/>
      </svg>
    `,
  },
  {
    id: 'alchemy',
    code: 'VỎ 05',
    name: 'Học Viện Phong Ấn & Vạc Giả Kim',
    defaultTitle: 'HỌC VIỆN PHONG ẤN & VẠC GIẢ KIM',
    tagline: 'Vạc thảo dược · Trận đồ 4 cổ tự · Thiên Bình đúc Đá Triết Gia',
    url: '/study-game/chuong-5.html',
    demoScript: '/study-game/chuong-5-data.js',
    demoGlobal: 'CHAPTER5_ALCHEMY_DATA',
    progressPrefix: 'edu_shell5_progress_v1_',
    tone: 'alchemy',
    limits: {
      mcqOpt: 30,
      mcqMax: 30,
      tfMax: 12,
      saMax: 20,
      summary: '≤30 ABCD · ≤12 Đ/S · ≤20 TLN',
    },
    thumbSvg: () => `
      <svg viewBox="0 0 320 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="gh-thumb-svg">
        <rect width="320" height="120" fill="#241912"/>
        <rect x="44" y="18" width="232" height="84" rx="5" fill="#fbf7ee" stroke="#b88835" stroke-width="1.8"/>
        <line x1="160" y1="18" x2="160" y2="102" stroke="#bfa77c" stroke-width="1.6"/>
        <line x1="62" y1="38" x2="142" y2="38" stroke="#a44a2a" stroke-width="2"/>
        <line x1="62" y1="52" x2="136" y2="52" stroke="#c5b292" stroke-width="1.6"/>
        <line x1="62" y1="64" x2="128" y2="64" stroke="#c5b292" stroke-width="1.6"/>
        <line x1="62" y1="76" x2="140" y2="76" stroke="#c5b292" stroke-width="1.6"/>
        <circle cx="218" cy="60" r="24" fill="#f3ead7" stroke="#b88835" stroke-width="1.4" stroke-dasharray="3 2"/>
        <path d="M201 58 H235 L230 74 C228 79 224 81 218 81 C212 81 208 79 206 74 Z" fill="#3a281d" stroke="#8b5a34" stroke-width="1.3"/>
        <ellipse cx="218" cy="58" rx="17" ry="4" fill="#2b6e57" stroke="#b88835" stroke-width="1.2"/>
        <circle cx="212" cy="48" r="2.5" fill="#2b6e57"/>
        <circle cx="224" cy="44" r="3" fill="#a44a2a"/>
      </svg>
    `,
  },
  {
    id: 'potion',
    code: 'VỎ 06',
    name: 'Tiệm Pha Chế Thuốc Phép',
    defaultTitle: 'TIỆM PHA CHẾ THUỐC PHÉP',
    tagline: 'Rót 4 bình màu · Ly 4 tầng VIP · Chiết ống đong đèn cồn 60fps',
    url: '/study-game/chuong-6.html',
    demoScript: '/study-game/chuong-6-data.js',
    demoGlobal: 'CHAPTER6_POTION_DATA',
    progressPrefix: 'edu_shell6_progress_v1_',
    tone: 'potion',
    limits: {
      mcqOpt: 25,
      mcqMax: 25,
      tfMax: 10,
      saMax: 20,
      summary: '≤25 ABCD · ≤10 Đ/S · ≤20 TLN',
    },
    thumbSvg: () => `
      <svg viewBox="0 0 320 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="gh-thumb-svg">
        <rect width="320" height="120" fill="#f3e8d5"/>
        <rect x="0" y="0" width="320" height="20" fill="#1d4672"/>
        <rect x="0" y="88" width="320" height="32" fill="#8b5a34"/>
        <rect x="38" y="46" width="28" height="40" rx="6" fill="#ffffff" stroke="#5c3a1f" stroke-width="1.4"/>
        <rect x="41" y="60" width="22" height="23" rx="3" fill="#c83745"/>
        <rect x="82" y="46" width="28" height="40" rx="6" fill="#ffffff" stroke="#5c3a1f" stroke-width="1.4"/>
        <rect x="85" y="60" width="22" height="23" rx="3" fill="#d98218"/>
        <rect x="126" y="46" width="28" height="40" rx="6" fill="#ffffff" stroke="#5c3a1f" stroke-width="1.4"/>
        <rect x="129" y="60" width="22" height="23" rx="3" fill="#2362a6"/>
        <rect x="170" y="46" width="28" height="40" rx="6" fill="#ffffff" stroke="#5c3a1f" stroke-width="1.4"/>
        <rect x="173" y="60" width="22" height="23" rx="3" fill="#1e825f"/>
        <rect x="234" y="34" width="16" height="52" rx="3" fill="#ffffff" stroke="#1d4672" stroke-width="1.5"/>
        <rect x="236" y="54" width="12" height="30" fill="#1e825f" fill-opacity="0.8"/>
        <circle cx="280" cy="68" r="18" fill="#ffffff" stroke="#5c3a1f" stroke-width="1.5"/>
        <path d="M264 72 A16 16 0 0 0 296 72 Z" fill="#1e825f" fill-opacity="0.88"/>
      </svg>
    `,
  },
  {
    id: 'apollo',
    code: 'VỎ 07',
    name: 'Trạm Phóng Tàu Vũ Trụ Apollo',
    defaultTitle: 'TRẠM PHÓNG TÀU VŨ TRỤ APOLLO',
    tagline: 'Quỹ đạo né thiên thạch · 4 công tắc động cơ · Phóng tên lửa ghép trạm 60fps',
    url: '/study-game/chuong-7.html',
    demoScript: '/study-game/chuong-7-data.js',
    demoGlobal: 'CHAPTER7_APOLLO_DATA',
    progressPrefix: 'edu_shell7_progress_v1_',
    tone: 'apollo',
    limits: {
      mcqOpt: 25,
      mcqMax: 25,
      tfMax: 10,
      saMax: 15,
      summary: '≤25 ABCD · ≤10 Đ/S · ≤15 TLN',
    },
    thumbSvg: () => `
      <svg viewBox="0 0 320 120" fill="none" xmlns="http://www.w3.org/2000/svg" class="gh-thumb-svg">
        <rect width="320" height="120" fill="#102b47"/>
        <path d="M0 30 H320 M0 60 H320 M0 90 H320 M64 0 V120 M128 0 V120 M192 0 V120 M256 0 V120" stroke="#1c456e" stroke-width="0.8"/>
        <circle cx="48" cy="96" r="22" fill="#1d5f8c" stroke="#7fb3e0" stroke-width="1.4"/>
        <path d="M62 88 Q160 16 254 44" stroke="#34d399" stroke-dasharray="4 4" stroke-width="1.6" fill="none"/>
        <g transform="translate(158, 46) rotate(68)">
          <path d="M0 -12 C4 -6 4 0 4 8 H-4 C-4 0 -4 -6 0 -12 Z" fill="#f8fafc"/>
          <path d="M-4 3 L-8 9 H-4 Z" fill="#d95a22"/>
          <path d="M4 3 L8 9 H4 Z" fill="#d95a22"/>
        </g>
        <g transform="translate(264, 46)">
          <rect x="-5" y="-20" width="10" height="14" fill="#1d4f7c" stroke="#7fb3e0"/>
          <rect x="-5" y="6" width="10" height="14" fill="#1d4f7c" stroke="#7fb3e0"/>
          <rect x="-10" y="-7" width="22" height="14" rx="3" fill="#cbd5e1"/>
        </g>
      </svg>
    `,
  },
];

function getShellById(id) {
  return GAME_SHELLS.find((s) => s.id === id) || GAME_SHELLS[0];
}

function loadDemoScriptOnce(shell) {
  return new Promise((resolve, reject) => {
    if (window[shell.demoGlobal]) {
      resolve(window[shell.demoGlobal]);
      return;
    }
    const sc = document.createElement('script');
    sc.src = `${shell.demoScript}?v=20261206b`;
    sc.onload = () => {
      if (window[shell.demoGlobal]) resolve(window[shell.demoGlobal]);
      else reject(new Error('Không tìm thấy dữ liệu minh họa của vỏ game này.'));
    };
    sc.onerror = () => reject(new Error('Không thể tải bộ câu hỏi minh họa.'));
    document.head.appendChild(sc);
  });
}

function extractFigureFromExamQ(rawQ) {
  const f = rawQ?.figure && typeof rawQ.figure === 'object' ? rawQ.figure : {};
  const svg = f.svg || rawQ?.svg || '';
  const tikz = f.tikz || rawQ?.tikz || rawQ?.figureTex || '';
  let imageUrl = f.imageUrl || rawQ?.imageUrl || rawQ?.image || '';
  if (!imageUrl && rawQ?.figureHtml) {
    const imgRx = new RegExp('<img[^>]+src=["\\x27]([^"\\x27]+)["\\x27]', 'i');
    const m = imgRx.exec(String(rawQ.figureHtml));
    if (m && m[1]) imageUrl = m[1];
  }
  if (!imageUrl && Array.isArray(rawQ?.images) && rawQ.images.length > 0) {
    const first = rawQ.images[0];
    imageUrl = typeof first === 'string' ? first : first?.dataUrl || first?.url || first?.src || '';
  }
  if (!svg && !tikz && !imageUrl) return null;
  return { svg, tikz, imageUrl, imageAlt: f.imageAlt || 'Hình minh họa câu hỏi' };
}

/**
 * Convert either:
 *  - Standard StudyGameCore JSON ({ questions: [...] })
 *  - EduLab 2025 Exam format ({ part1: [...], part2: [...], part3: [...] })
 * into a clean array of StudyGameCore questions.
 */
function convertAnyToGameQuestions(input) {
  if (!input || typeof input !== 'object') return [];
  if (Array.isArray(input.questions)) {
    return input.questions
      .filter((q) => q && typeof q === 'object')
      .map((q, idx) => {
        const type = ['mcq', 'true_false', 'short_answer'].includes(q.type) ? q.type : 'mcq';
        const base = {
          id: String(q.id || `q-${idx + 1}`),
          type,
          points: typeof q.points === 'number' && q.points > 0 ? q.points : type === 'mcq' ? 0.25 : type === 'true_false' ? 1.0 : 0.5,
          prompt: String(q.prompt || q.stem || ''),
          figure: extractFigureFromExamQ(q),
          solution: String(q.solution || q.explanation || ''),
          solutionImageUrl: String(q.solutionImageUrl || ''),
          solutionSvg: String(q.solutionSvg || ''),
        };
        if (type === 'mcq') {
          const opts = Array.isArray(q.options)
            ? q.options.map((o) => (typeof o === 'string' ? o : String(o?.text ?? '')))
            : ['', '', '', ''];
          let correctIndex = Number.isInteger(q.correctIndex) ? q.correctIndex : 0;
          if (!Number.isInteger(q.correctIndex) && typeof q.answer === 'string') {
            const idxMap = { A: 0, B: 1, C: 2, D: 3 };
            correctIndex = idxMap[q.answer.trim().toUpperCase()] ?? 0;
          }
          base.options = opts;
          base.correctIndex = correctIndex;
        } else if (type === 'true_false') {
          const labels = ['a', 'b', 'c', 'd'];
          base.statements = (Array.isArray(q.statements) ? q.statements : []).slice(0, 4).map((st, i) => ({
            label: String(st.label || st.key || labels[i] || 'a'),
            text: String(st.text || ''),
            answer: Boolean(st.answer),
            note: String(st.note || ''),
          }));
        } else {
          const accepted = Array.isArray(q.acceptedAnswers)
            ? q.acceptedAnswers.map(String)
            : q.answer !== undefined
              ? [String(q.answer)]
              : [];
          base.acceptedAnswers = accepted;
          base.displayAnswer = String(q.displayAnswer ?? accepted[0] ?? '');
        }
        return base;
      });
  }

  // EduLab 2025 Exam schema (part1, part2, part3)
  const out = [];
  const p1 = Array.isArray(input.part1) ? input.part1 : [];
  p1.forEach((q, i) => {
    const rawOpts = Array.isArray(q.options) ? q.options : [];
    const options = rawOpts.map((o) => (typeof o === 'string' ? o : String(o?.text ?? '')));
    const keyIdx = rawOpts.findIndex((o) => typeof o === 'object' && String(o.key || '').toUpperCase() === String(q.answer || '').trim().toUpperCase());
    const fallbackIdx = { A: 0, B: 1, C: 2, D: 3 }[String(q.answer || 'A').trim().toUpperCase()] ?? 0;
    out.push({
      id: String(q.id || `p1-${i + 1}`),
      type: 'mcq',
      points: Number(input.scoring?.part1PerQuestion) || 0.25,
      prompt: String(q.stem || q.prompt || ''),
      figure: extractFigureFromExamQ(q),
      options: options.length ? options : ['', '', '', ''],
      correctIndex: keyIdx >= 0 ? keyIdx : fallbackIdx,
      solution: String(q.explanation || q.solution || ''),
      solutionImageUrl: String(q.solutionImageUrl || ''),
      solutionSvg: String(q.solutionSvg || ''),
    });
  });

  const p2 = Array.isArray(input.part2) ? input.part2 : [];
  p2.forEach((q, i) => {
    const labels = ['a', 'b', 'c', 'd'];
    const stmts = (Array.isArray(q.statements) ? q.statements : []).slice(0, 4).map((st, idx) => ({
      label: String(st.key || st.label || labels[idx] || 'a'),
      text: String(st.text || ''),
      answer: Boolean(st.answer),
      note: String(st.note || ''),
    }));
    out.push({
      id: String(q.id || `p2-${i + 1}`),
      type: 'true_false',
      points: 1.0,
      prompt: String(q.stem || q.prompt || ''),
      figure: extractFigureFromExamQ(q),
      statements: stmts,
      solution: String(q.explanation || q.solution || ''),
      solutionImageUrl: String(q.solutionImageUrl || ''),
      solutionSvg: String(q.solutionSvg || ''),
    });
  });

  const p3 = Array.isArray(input.part3) ? input.part3 : [];
  p3.forEach((q, i) => {
    const accepted = Array.isArray(q.acceptedAnswers)
      ? q.acceptedAnswers.map(String)
      : q.answer !== undefined
        ? [String(q.answer)]
        : [];
    out.push({
      id: String(q.id || `p3-${i + 1}`),
      type: 'short_answer',
      points: Number(input.scoring?.part3PerQuestion) || 0.5,
      prompt: String(q.stem || q.prompt || ''),
      figure: extractFigureFromExamQ(q),
      acceptedAnswers: accepted,
      displayAnswer: String(q.displayAnswer ?? accepted[0] ?? ''),
      solution: String(q.explanation || q.solution || ''),
      solutionImageUrl: String(q.solutionImageUrl || ''),
      solutionSvg: String(q.solutionSvg || ''),
    });
  });

  return out;
}

function countQuestionTypes(questions) {
  let mcq = 0;
  let tf = 0;
  let sa = 0;
  let maxPoints = 0;
  (questions || []).forEach((q) => {
    if (q.type === 'mcq') {
      mcq += 1;
      maxPoints += Number(q.points) || 0.25;
    } else if (q.type === 'true_false') {
      tf += 1;
      maxPoints += Number(q.points) || 1.0;
    } else {
      sa += 1;
      maxPoints += Number(q.points) || 0.5;
    }
  });
  return { mcq, tf, sa, total: mcq + tf + sa, maxPoints: Math.round(maxPoints * 100) / 100 };
}

function getCapacityWarnings(shell, counts) {
  const warns = [];
  if (counts.mcq > shell.limits.mcqMax) {
    warns.push(`Phần I có ${counts.mcq} câu (vượt tối đa ${shell.limits.mcqMax} câu của ${shell.name}).`);
  } else if (counts.mcq > shell.limits.mcqOpt) {
    warns.push(`Phần I có ${counts.mcq} câu (trên ${shell.limits.mcqOpt} câu sẽ tự tách thành 2 đoạn tường).`);
  }
  if (counts.tf > shell.limits.tfMax) {
    warns.push(`Phần II có ${counts.tf} câu (khuyến nghị tối đa ${shell.limits.tfMax} câu).`);
  }
  if (counts.sa > shell.limits.saMax) {
    warns.push(`Phần III có ${counts.sa} câu (khuyến nghị tối đa ${shell.limits.saMax} câu để hiển thị đẹp).`);
  }
  return warns;
}

function readStudentGameProgress(game, userId) {
  const total = game.counts?.total || 0;
  const uid = String(userId || '');
  const sp = game.studentProgress && typeof game.studentProgress === 'object' ? game.studentProgress : null;
  let solvedIds = Array.isArray(sp?.solvedIds) ? sp.solvedIds.map(String) : [];
  let solved = Number.isFinite(Number(sp?.solvedCount)) ? Number(sp.solvedCount) : solvedIds.length;
  let unlockedIds = Array.isArray(sp?.unlockedIds) ? sp.unlockedIds.map(String) : [...solvedIds];
  let unlockedCount = Math.max(unlockedIds.length, Number(sp?.unlockedCount) || 0, solved);

  if (uid && game.id) {
    try {
      const uRaw = localStorage.getItem(`edu_sg_user_prog_v1_${uid}_${game.id}`);
      if (uRaw) {
        const up = JSON.parse(uRaw);
        if (Array.isArray(up?.solvedIds)) {
          solvedIds = Array.from(new Set([...solvedIds, ...up.solvedIds.map(String)]));
          solved = Math.max(solved, solvedIds.length);
        }
        if (Array.isArray(up?.unlockedIds)) {
          unlockedIds = Array.from(new Set([...unlockedIds, ...up.unlockedIds.map(String)]));
        }
        unlockedCount = Math.max(unlockedCount, unlockedIds.length, Number(up?.unlockedCount) || 0);
      }
      const unlRaw = localStorage.getItem(`edu_sg_unlocked_v1_${uid}_${game.id}`);
      if (unlRaw) {
        const arr = JSON.parse(unlRaw);
        if (Array.isArray(arr)) {
          unlockedIds = Array.from(new Set([...unlockedIds, ...arr.map(String)]));
          unlockedCount = Math.max(unlockedCount, unlockedIds.length);
        }
      }
    } catch (_) {}
  }

  const clampedSolved = total > 0 ? Math.min(total, Math.max(0, solved)) : 0;
  const clampedUnlocked = total > 0 ? Math.min(total, Math.max(clampedSolved, unlockedCount, unlockedIds.length)) : 0;
  const pct = total > 0 ? Math.min(100, Math.round((clampedSolved / total) * 100)) : 0;
  return {
    solved: clampedSolved,
    solvedIds,
    unlockedCount: clampedUnlocked,
    unlockedIds,
    total,
    pct,
    started: clampedSolved > 0,
    completed: total > 0 && clampedSolved >= total,
  };
}

const GH_TRUSTED_HTML_RX = new RegExp(
  '<(?:br\\s*\\/?|div\\s+class=["\\x27](?:q-figure|tex-list|tikz-placeholder)|strong>|em>|u>|table\\b|span\\s+class=["\\x27]tex-list)',
  'i'
);

function formatGameMathText(str) {
  const raw = String(str || '');
  if (GH_TRUSTED_HTML_RX.test(raw)) {
    return raw.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }
  let s = escapeHtml(raw);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\r?\n/g, '<br>');
  return s;
}

function renderReviewFigureHtml(fig) {
  if (!fig || typeof fig !== 'object') return '';
  if (fig.imageUrl) {
    return `<div class="q-figures-wrap"><img class="gh-rev-fig-img" src="${escapeAttr(fig.imageUrl)}" alt="${escapeAttr(fig.imageAlt || 'Hình minh họa')}" loading="lazy" /></div>`;
  }
  if (fig.svg) {
    return `<div class="q-figures-wrap gh-rev-fig-svg">${fig.svg}</div>`;
  }
  return '';
}

function extractClassGrade(clsName) {
  const m = String(clsName || '').match(/(10|11|12)/);
  return m ? m[1] : '';
}

function normalizeVisibility(game) {
  const raw = game?.visibility;
  if (raw && typeof raw === 'object') {
    const grades = Array.from(new Set((raw.grades || []).map((x) => String(x).trim()).filter((x) => ['10', '11', '12'].includes(x)))).sort();
    const classes = Array.from(new Set((raw.classes || []).map((x) => String(x).trim()).filter(Boolean))).sort();
    const excludedClasses = Array.from(new Set((raw.excludedClasses || []).map((x) => String(x).trim()).filter(Boolean))).sort();
    return { grades, classes, excludedClasses };
  }
  if (game && game.visible === false) return { grades: [], classes: [], excludedClasses: [] };
  const tg = String(game?.targetGrade || 'all').trim();
  const tc = String(game?.targetClass || 'all').trim();
  if (tc && tc !== 'all') return { grades: [], classes: [tc], excludedClasses: [] };
  if (['10', '11', '12'].includes(tg)) return { grades: [tg], classes: [], excludedClasses: [] };
  return { grades: ['10', '11', '12'], classes: [], excludedClasses: [] };
}

function isGameOnForGrade(vis, grade) {
  return vis.grades.includes(String(grade));
}

function isGameOnForClass(vis, clsName) {
  const c = String(clsName || '').trim();
  if (!c) return false;
  if (vis.excludedClasses.includes(c)) return false;
  if (vis.classes.includes(c)) return true;
  const g = extractClassGrade(c);
  return Boolean(g && vis.grades.includes(g));
}

function applyGradeToggle(vis, grade, turnOn) {
  const g = String(grade);
  const next = {
    grades: [...vis.grades],
    classes: [...vis.classes],
    excludedClasses: [...vis.excludedClasses],
  };
  if (turnOn) {
    if (!next.grades.includes(g)) next.grades.push(g);
    next.excludedClasses = next.excludedClasses.filter((c) => extractClassGrade(c) !== g);
  } else {
    next.grades = next.grades.filter((x) => x !== g);
    next.classes = next.classes.filter((c) => extractClassGrade(c) !== g);
    next.excludedClasses = next.excludedClasses.filter((c) => extractClassGrade(c) !== g);
  }
  return normalizeVisibility({ visibility: next });
}

function applyClassToggle(vis, clsName, turnOn) {
  const c = String(clsName || '').trim();
  const g = extractClassGrade(c);
  const next = {
    grades: [...vis.grades],
    classes: [...vis.classes],
    excludedClasses: [...vis.excludedClasses],
  };
  if (turnOn) {
    next.excludedClasses = next.excludedClasses.filter((x) => x !== c);
    if (!g || !next.grades.includes(g)) {
      if (!next.classes.includes(c)) next.classes.push(c);
    }
  } else {
    next.classes = next.classes.filter((x) => x !== c);
    if (g && next.grades.includes(g)) {
      if (!next.excludedClasses.includes(c)) next.excludedClasses.push(c);
    }
  }
  return normalizeVisibility({ visibility: next });
}

function formatScopeBadge(game) {
  const vis = normalizeVisibility(game);
  if (vis.grades.length === 0 && vis.classes.length === 0) return 'Chưa mở lớp nào';
  const parts = [];
  if (vis.grades.length === 3 && vis.excludedClasses.length === 0) {
    parts.push('Tất cả khối');
  } else {
    vis.grades.forEach((g) => parts.push(`Khối ${g}`));
  }
  vis.classes.forEach((c) => {
    const g = extractClassGrade(c);
    if (!g || !vis.grades.includes(g)) parts.push(c);
  });
  let label = parts.join(', ');
  if (vis.excludedClasses.length > 0) {
    label += ` (trừ ${vis.excludedClasses.join(', ')})`;
  }
  return label || 'Tất cả HS';
}

function composeDisplayLabel(game) {
  return [game.grade, game.chapter].map((s) => String(s || '').trim()).filter(Boolean).join(' · ');
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Không thể đọc tệp đã chọn.'));
    reader.readAsDataURL(file);
  });
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc ảnh đã chọn.'));
    reader.readAsDataURL(file);
  });
}

export function createGameHubController({ rootEl, uiHelpers, api, getUser, getTeacherExams, openImportExamModal }) {
  let state = {
    loading: false,
    loadedOnce: false,
    games: [],
    classes: [],
    studentGrade: null,
    studentClass: '',
    filterGrade: 'all',
    searchQuery: '',
    teacherExamsCache: null,
    userId: '',
    editingGame: null,
    editorPartTab: 'mcq', // 'mcq' | 'true_false' | 'short_answer'
    editorMediaOpen: {},
    editorSaving: false,
    reviewingGame: null,
    reviewPartFilter: 'all', // 'all' | 'mcq' | 'true_false' | 'short_answer'
    reviewShowSolutions: true,
    activeSubTab: 'games', // 'games' | 'hof'
    hofGameId: '',
    hofPickerOpen: false,
    hofLoading: false,
    hofCache: {}, // { [gameId]: leaderboardResponse }
  };

  function isAdmin() {
    return getUser()?.role === 'admin';
  }

  function currentUserId() {
    return String(getUser()?.id || state.userId || '');
  }

  async function fetchGames(silent = false) {
    if (!silent) {
      state.loading = true;
      render();
    }
    try {
      const res = await api.getStudyGames();
      const nextUid = String(res.userId || getUser()?.id || '');
      if (state.userId && nextUid && state.userId !== nextUid) {
        state.hofCache = {};
      }
      state.games = Array.isArray(res.games) ? res.games : [];
      state.classes = Array.isArray(res.classes) ? res.classes : [];
      state.userId = nextUid;
      state.studentGrade = res.studentGrade || null;
      state.studentClass = res.studentClass || '';
      state.loadedOnce = true;
    } catch (err) {
      uiHelpers.showToast(err.message || 'Không thể tải danh sách Kho game.', 'error');
    } finally {
      state.loading = false;
      if (rootEl?.querySelector('#ghSubTabs') && !state.editingGame && !state.reviewingGame) {
        syncSubTabUiInPlace({ forceHofStage: state.activeSubTab === 'hof' && !rootEl.querySelector('#ghHofStage') });
        if (state.activeSubTab === 'hof' && state.hofGameId) {
          ensureHofDataLoaded(state.hofGameId, { force: false });
        }
      } else {
        render();
      }
    }
  }

  async function ensureTeacherExams() {
    const fromCtrl = typeof getTeacherExams === 'function' ? getTeacherExams() : [];
    if (Array.isArray(fromCtrl) && fromCtrl.length > 0) {
      state.teacherExamsCache = fromCtrl;
      return fromCtrl;
    }
    if (Array.isArray(state.teacherExamsCache)) return state.teacherExamsCache;
    try {
      const ov = await api.adminOverview();
      state.teacherExamsCache = Array.isArray(ov.exams) ? ov.exams : [];
      return state.teacherExamsCache;
    } catch (_) {
      return [];
    }
  }

  // =========================================================================
  // FULLSCREEN GAME PLAYER OVERLAY (Works cleanly for both Admin & Student)
  // =========================================================================
  function openGamePlayer({ url, title, subtitle }) {
    closeGamePlayer();
    const overlay = document.createElement('div');
    overlay.id = 'ghPlayerOverlay';
    overlay.className = 'gh-player-overlay';
    overlay.innerHTML = `
      <div class="gh-player-bar">
        <button type="button" class="gh-player-back" id="ghPlayerClose">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
          </svg>
          <span>Quay lại Kho game</span>
        </button>
        <div class="gh-player-meta">
          <strong>${escapeHtml(title)}</strong>
          ${subtitle ? `<span>${escapeHtml(subtitle)}</span>` : ''}
        </div>
        <a href="${escapeAttr(url)}" target="_blank" rel="noopener" class="gh-player-ext">
          <span>Mở tab mới</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
        </a>
      </div>
      <iframe class="gh-player-frame" src="${escapeAttr(url)}" title="${escapeAttr(title)}" allow="fullscreen"></iframe>
    `;
    document.body.appendChild(overlay);
    document.documentElement.classList.add('modal-open');

    const onKey = (e) => {
      if (e.key === 'Escape') closeGamePlayer();
    };
    overlay._escHandler = onKey;
    document.addEventListener('keydown', onKey);
    overlay.querySelector('#ghPlayerClose')?.addEventListener('click', closeGamePlayer);
  }

  function closeGamePlayer() {
    const existing = document.getElementById('ghPlayerOverlay');
    if (!existing) return;
    if (existing._escHandler) document.removeEventListener('keydown', existing._escHandler);
    existing.remove();
    document.documentElement.classList.remove('modal-open');
    // Refresh card progress indicators after student finishes or pauses
    render();
  }

  function launchAssignment(game) {
    const shell = getShellById(game.shellId);
    const params = new URLSearchParams();
    params.set('gameId', game.id);
    if (isAdmin()) {
      params.set('gv', '1');
    } else {
      params.set('student', '1');
    }
    const url = `${shell.url}?${params.toString()}`;
    window.location.href = url;
  }

  function launchShellDemo(shellId) {
    const shell = getShellById(shellId);
    const url = `${shell.url}?gv=1`;
    window.location.href = url;
  }

  // =========================================================================
  // FULL-SCREEN SELF-STUDY QUESTION REVIEW (Unlocked questions only, no grading)
  // =========================================================================
  async function openGameReview(gameId) {
    const summaryGame = state.games.find((g) => g.id === gameId);
    const localProg = summaryGame ? readStudentGameProgress(summaryGame, currentUserId()) : null;
    if (!isAdmin() && localProg && localProg.unlockedCount <= 0) {
      uiHelpers.showToast('Hãy hoàn thành ít nhất 1 câu trong game để mở khóa xem lại lời giải!', 'info');
      return;
    }
    try {
      const res = await api.getStudyGameReview(gameId);
      const gm = res.game;
      if (!gm || !Array.isArray(gm.questions)) {
        uiHelpers.showToast('Không tải được danh sách câu hỏi.', 'error');
        return;
      }
      const sp = res.studentProgress || {};
      const unlockedList = gm.questions.filter((q) => !q.locked);
      if (!isAdmin() && unlockedList.length === 0) {
        uiHelpers.showToast('Hãy hoàn thành ít nhất 1 câu trong game để mở khóa xem lại lời giải!', 'info');
        return;
      }
      state.reviewingGame = {
        ...gm,
        studentProgress: sp,
        unlockedCount: isAdmin() ? gm.questions.length : unlockedList.length,
        totalCount: gm.questions.length,
      };
      state.reviewPartFilter = 'all';
      state.reviewShowSolutions = true;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      uiHelpers.showToast(err.message || 'Không thể mở trang xem lại câu hỏi.', 'error');
    }
  }

  function renderReviewQuestionCard(q, globalIdx) {
    const isP1 = q.type === 'mcq';
    const isP2 = q.type === 'true_false';
    const partLabel = isP1 ? 'Phần I' : isP2 ? 'Phần II' : 'Phần III';
    const badgeCls = isP1 ? 'badge-p1' : isP2 ? 'badge-p2' : 'badge-p3';
    const numStyle = isP1
      ? ''
      : isP2
        ? 'background:var(--p2-bg);color:var(--p2-text);border-color:var(--p2-border);'
        : 'background:var(--p3-bg);color:var(--p3-text);border-color:var(--p3-border);';

    let bodyHtml = '';
    if (isP1) {
      const opts = Array.isArray(q.options) ? q.options : [];
      const letters = ['A', 'B', 'C', 'D'];
      const correctIdx = Number.isInteger(q.correctIndex) ? q.correctIndex : 0;
      bodyHtml = `
        <div class="mcq-grid">
          ${opts
            .slice(0, 4)
            .map((optText, oi) => {
              const isAns = oi === correctIdx;
              return `
                <div class="mcq-option gh-rev-opt ${isAns ? 'opt-correct' : ''}">
                  <span class="mcq-letter">${letters[oi] || String.fromCharCode(65 + oi)}</span>
                  <span class="gh-rev-opt-txt">${formatGameMathText(optText)}</span>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    } else if (isP2) {
      const stmts = Array.isArray(q.statements) ? q.statements : [];
      bodyHtml = `
        <div class="tf-list">
          ${stmts
            .map((st, si) => {
              const lbl = st.label || ['a', 'b', 'c', 'd'][si] || 'a';
              const isTrue = Boolean(st.answer);
              return `
                <div class="tf-row gh-rev-tf-row">
                  <div class="tf-text">
                    <span class="tf-label">${escapeHtml(lbl)})</span>
                    <span>${formatGameMathText(st.text || '')}</span>
                  </div>
                  <span class="gh-rev-tf-key ${isTrue ? 'is-true' : 'is-false'}">${isTrue ? 'Đúng' : 'Sai'}</span>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    } else {
      const ansVal = String(q.displayAnswer || (Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers[0] : '') || '').trim();
      bodyHtml = `
        <div class="gh-rev-sa-ans">
          <span>Đáp số:</span>
          <strong>${escapeHtml(ansVal || '—')}</strong>
        </div>
      `;
    }

    const hasSol = Boolean((q.solution || '').trim() || q.solutionImageUrl || q.solutionSvg);
    const solHtml =
      state.reviewShowSolutions && hasSol
        ? `
          <div class="solution-box">
            <div class="solution-title">Lời giải chi tiết</div>
            ${q.solution ? `<div class="gh-rev-sol-txt">${formatGameMathText(q.solution)}</div>` : ''}
            ${q.solutionImageUrl ? `<div class="q-figures-wrap"><img class="gh-rev-fig-img" src="${escapeAttr(q.solutionImageUrl)}" alt="Hình lời giải" loading="lazy" /></div>` : ''}
            ${q.solutionSvg ? `<div class="q-figures-wrap gh-rev-fig-svg">${q.solutionSvg}</div>` : ''}
          </div>
        `
        : '';

    return `
      <article class="q-card gh-rev-card" id="gh-rev-q-${escapeAttr(q.id)}">
        <div class="q-head">
          <div class="q-head-left">
            <span class="q-number" style="${numStyle}">Câu ${globalIdx + 1}</span>
            <span class="badge ${badgeCls}">${partLabel}</span>
          </div>
        </div>
        <div class="q-stem">${formatGameMathText(q.prompt || '')}</div>
        ${renderReviewFigureHtml(q.figure)}
        ${bodyHtml}
        ${solHtml}
      </article>
    `;
  }

  function renderGameReview() {
    const gm = state.reviewingGame;
    if (!gm) return;
    const shell = getShellById(gm.shellId);
    const allQs = Array.isArray(gm.questions) ? gm.questions : [];
    const unlockedQs = allQs.map((q, idx) => ({ q, idx })).filter(({ q }) => !q.locked);
    const lockedCount = allQs.length - unlockedQs.length;

    const p1Unlocked = unlockedQs.filter(({ q }) => q.type === 'mcq');
    const p2Unlocked = unlockedQs.filter(({ q }) => q.type === 'true_false');
    const p3Unlocked = unlockedQs.filter(({ q }) => q.type === 'short_answer');

    const filt = state.reviewPartFilter;
    const visibleQs =
      filt === 'mcq'
        ? p1Unlocked
        : filt === 'true_false'
          ? p2Unlocked
          : filt === 'short_answer'
            ? p3Unlocked
            : unlockedQs;

    const label = composeDisplayLabel(gm);
    const stuSummary = state.games.find((x) => x.id === gm.id);
    const curProg = stuSummary ? readStudentGameProgress(stuSummary, currentUserId()) : null;
    const playBtnLabel = curProg?.completed ? 'Chơi lại ôn tập' : curProg?.started ? 'Tiếp tục chơi' : 'Vào game';

    rootEl.innerHTML = `
      <div class="gh-page gh-review-page">
        <div class="exam-topbar">
          <div class="exam-topbar-left">
            <button type="button" class="icon-back-btn" id="ghRevBack" title="Quay lại Kho game" aria-label="Quay lại Kho game">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
              </svg>
            </button>
            <div class="exam-topbar-info">
              <h2>${escapeHtml(gm.title || shell.defaultTitle)}</h2>
              <div class="exam-topbar-meta">
                ${label ? `<span>${escapeHtml(label)}</span> • ` : ''}
                <span>Đã mở khóa <strong>${unlockedQs.length}/${allQs.length}</strong> câu để ôn tập</span>
              </div>
            </div>
          </div>
          <div class="gh-rev-top-acts">
            <button type="button" class="btn btn-secondary btn-sm" id="ghRevToggleSol">
              ${state.reviewShowSolutions ? 'Ẩn lời giải' : 'Hiện lời giải'}
            </button>
            <button type="button" class="btn btn-primary btn-sm" id="ghRevPlayNow">${playBtnLabel}</button>
          </div>
        </div>

        <div class="exam-layout gh-rev-layout">
          <div class="gh-rev-main">
            <div class="subtab-bar gh-rev-tabs">
              <button type="button" class="subtab-btn ${filt === 'all' ? 'active' : ''}" data-rev-part="all">Tất cả (${unlockedQs.length})</button>
              ${p1Unlocked.length ? `<button type="button" class="subtab-btn ${filt === 'mcq' ? 'active' : ''}" data-rev-part="mcq">Phần I · Trắc nghiệm (${p1Unlocked.length})</button>` : ''}
              ${p2Unlocked.length ? `<button type="button" class="subtab-btn ${filt === 'true_false' ? 'active' : ''}" data-rev-part="true_false">Phần II · Đúng / Sai (${p2Unlocked.length})</button>` : ''}
              ${p3Unlocked.length ? `<button type="button" class="subtab-btn ${filt === 'short_answer' ? 'active' : ''}" data-rev-part="short_answer">Phần III · Trả lời ngắn (${p3Unlocked.length})</button>` : ''}
            </div>

            <div class="gh-rev-list">
              ${visibleQs.map(({ q, idx }) => renderReviewQuestionCard(q, idx)).join('')}
            </div>

            ${
              lockedCount > 0
                ? `<div class="card gh-rev-locked-card">
                    <div class="gh-rev-lock-ico" aria-hidden="true">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    </div>
                    <div class="gh-rev-lock-txt">
                      <strong>Còn ${lockedCount} câu hỏi tiếp theo chưa mở khóa</strong>
                      <p>Hoàn thành tiếp các câu trong game để mở khóa thêm câu hỏi và lời giải chi tiết. Khi làm lại từ đầu, các câu đã mở khóa vẫn được bảo lưu.</p>
                    </div>
                    <button type="button" class="btn btn-primary btn-sm" id="ghRevPlayMore">Tiếp tục chơi để mở khóa</button>
                  </div>`
                : ''
            }
          </div>

          <aside class="exam-sidebar gh-rev-sidebar">
            <div class="card omr-card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <strong style="font-size:0.9rem;">Mục lục câu hỏi</strong>
                <span class="gh-muted">${unlockedQs.length}/${allQs.length}</span>
              </div>
              <div class="omr-grid">
                ${allQs
                  .map((q, idx) =>
                    q.locked
                      ? `<span class="omr-cell gh-rev-omr-locked" title="Chưa mở khóa — chơi tiếp để mở">
                           <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                         </span>`
                      : `<button type="button" class="omr-cell gh-rev-omr-open" data-rev-jump="gh-rev-q-${escapeAttr(q.id)}">${idx + 1}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </aside>
        </div>
      </div>
    `;

    rootEl.querySelector('#ghRevBack')?.addEventListener('click', () => {
      state.reviewingGame = null;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    rootEl.querySelector('#ghRevToggleSol')?.addEventListener('click', () => {
      state.reviewShowSolutions = !state.reviewShowSolutions;
      renderGameReview();
    });
    const jumpToPlay = () => {
      const target = state.games.find((x) => x.id === gm.id) || gm;
      launchAssignment(target);
    };
    rootEl.querySelector('#ghRevPlayNow')?.addEventListener('click', jumpToPlay);
    rootEl.querySelector('#ghRevPlayMore')?.addEventListener('click', jumpToPlay);
    rootEl.querySelectorAll('[data-rev-part]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.reviewPartFilter = btn.getAttribute('data-rev-part') || 'all';
        renderGameReview();
      });
    });
    rootEl.querySelectorAll('[data-rev-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-rev-jump');
        if (state.reviewPartFilter !== 'all') {
          state.reviewPartFilter = 'all';
          renderGameReview();
        }
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    uiHelpers.renderMath?.(rootEl);
  }

  // =========================================================================
  // FULL-SCREEN GAME EDITOR (Modeled after Exam Editor — 3 Parts: I, II, III)
  // =========================================================================
  async function openGameEditor(gameId) {
    let existing = null;
    try {
      const res = await api.getStudyGame(gameId);
      existing = res.game || null;
    } catch (err) {
      uiHelpers.showToast(err.message || 'Không tải được dữ liệu game.', 'error');
      return;
    }
    if (!existing) return;

    const exams = await ensureTeacherExams();
    state.editingGame = {
      id: existing.id,
      shellId: existing.shellId || 'temple',
      grade: existing.grade ?? '',
      chapter: existing.chapter ?? '',
      title: existing.title ?? '',
      subtitle: existing.subtitle ?? '',
      passRate: Number.isFinite(Number(existing.passRate))
        ? Math.max(0, Math.min(100, Math.round(Number(existing.passRate))))
        : 70,
      sourceLabel: existing.sourceLabel || '',
      visibility: normalizeVisibility(existing),
      openAt: existing.openAt || '',
      dueAt: existing.dueAt || '',
      questions: Array.isArray(existing.questions) ? JSON.parse(JSON.stringify(existing.questions)) : [],
      exams,
    };
    state.editorPartTab = 'mcq';
    state.editorMediaOpen = {};
    state.editorSaving = false;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function getPartQuestions(type) {
    if (!state.editingGame) return [];
    return state.editingGame.questions.filter((q) => q.type === type);
  }

  function makeBlankGameQuestion(type) {
    const id = `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (type === 'true_false') {
      return {
        id,
        type: 'true_false',
        points: 1,
        prompt: '',
        statements: ['a', 'b', 'c', 'd'].map((lbl) => ({ label: lbl, text: '', answer: true, note: '' })),
        figure: null,
        solution: '',
        solutionImageUrl: '',
      };
    }
    if (type === 'short_answer') {
      return {
        id,
        type: 'short_answer',
        points: 0.5,
        prompt: '',
        acceptedAnswers: [''],
        displayAnswer: '',
        figure: null,
        solution: '',
        solutionImageUrl: '',
      };
    }
    return {
      id,
      type: 'mcq',
      points: 0.25,
      prompt: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      figure: null,
      solution: '',
      solutionImageUrl: '',
    };
  }

  function openReplaceLatexModal(qObj, partIdx) {
    const typeName = {
      mcq: 'Phần I · Trắc nghiệm 4 phương án (\\choice)',
      true_false: 'Phần II · Đúng / Sai 4 ý (\\choiceTF)',
      short_answer: 'Phần III · Trả lời ngắn (\\shortans)',
    };
    const expectedType = qObj.type;
    const samplePlaceholder =
      expectedType === 'mcq'
        ? '\\begin{ex}\n  Nội dung câu hỏi...\n  \\choice\n  {\\True Đáp án A}\n  {Đáp án B}\n  {Đáp án C}\n  {Đáp án D}\n  \\loigiai{Lời giải...}\n\\end{ex}'
        : expectedType === 'true_false'
          ? '\\begin{ex}\n  Đề dẫn câu Đúng/Sai...\n  \\choiceTF\n  {\\True Ý a}\n  {Ý b}\n  {\\True Ý c}\n  {Ý d}\n  \\loigiai{Lời giải...}\n\\end{ex}'
          : '\\begin{ex}\n  Nội dung câu trả lời ngắn...\n  \\shortans{12,5}\n  \\loigiai{Lời giải...}\n\\end{ex}';

    uiHelpers.openModal({
      title: `Thay thế Câu ${partIdx + 1} bằng mã LaTeX`,
      bodyHtml: `
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div class="gh-repl-hint">
            Dán mã LaTeX của 1 câu thuộc đúng dạng <strong>${typeName[expectedType]}</strong>. Hệ thống sẽ tự tách đề bài, đáp án, hình TikZ (nếu có) và lời giải điền vào đúng vị trí.
          </div>
          <div class="form-group" style="margin:0;">
            <label for="ghReplTex">Mã LaTeX câu hỏi thay thế</label>
            <textarea id="ghReplTex" class="input-control ed-latex-ta" rows="9" placeholder="${escapeAttr(samplePlaceholder)}"></textarea>
          </div>
          <div id="ghReplErr" class="gh-warn-box hidden"></div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-ghost" id="ghReplCancel">Hủy</button>
        <button type="button" class="btn btn-primary" id="ghReplApply">Đọc &amp; Thay thế câu này</button>
      `,
      onMount: (modalEl) => {
        const ta = modalEl.querySelector('#ghReplTex');
        const errBox = modalEl.querySelector('#ghReplErr');
        ta?.focus();
        modalEl.querySelector('#ghReplCancel')?.addEventListener('click', () => uiHelpers.closeModal());
        modalEl.querySelector('#ghReplApply')?.addEventListener('click', async (e) => {
          const btn = e.currentTarget;
          let raw = (ta?.value || '').trim();
          if (!raw) {
            errBox.textContent = 'Vui lòng dán mã LaTeX của câu hỏi cần thay thế.';
            errBox.classList.remove('hidden');
            return;
          }
          // Auto-wrap if user pasted question body without \begin{ex}...\end{ex}
          if (!/\\begin\{ex\}/i.test(raw)) {
            raw = `\\begin{ex}\n${raw}\n\\end{ex}`;
          }
          errBox.classList.add('hidden');
          btn.disabled = true;
          btn.textContent = 'Đang phân tích LaTeX...';
          try {
            const parsed = await api.parseExam({ format: 'latex', content: raw, filename: 'replace.tex' });
            const ex = parsed.exam || parsed;
            const converted = convertAnyToGameQuestions(ex);
            if (!converted.length) {
              throw new Error('Không nhận diện được câu hỏi hợp lệ từ mã LaTeX đã dán. Hãy kiểm tra lại lệnh \\choice / \\choiceTF / \\shortans.');
            }
            const first = converted[0];
            if (first.type !== expectedType) {
              throw new Error(
                `Sai dạng thức! Mã LaTeX bạn dán thuộc ${typeName[first.type] || first.type}, không khớp với vị trí hiện tại (${typeName[expectedType]}).`
              );
            }
            // Replace in place while keeping ID & points
            qObj.prompt = first.prompt;
            qObj.figure = first.figure || null;
            qObj.solution = first.solution || '';
            qObj.solutionImageUrl = first.solutionImageUrl || '';
            qObj.solutionSvg = first.solutionSvg || '';
            if (expectedType === 'mcq') {
              qObj.options = first.options;
              qObj.correctIndex = first.correctIndex;
            } else if (expectedType === 'true_false') {
              qObj.statements = first.statements;
            } else {
              qObj.acceptedAnswers = first.acceptedAnswers;
              qObj.displayAnswer = first.displayAnswer;
            }
            uiHelpers.closeModal();
            uiHelpers.showToast(`Đã thay thế thành công Câu ${partIdx + 1} từ mã LaTeX.`, 'success');
            renderGameEditor();
          } catch (err) {
            errBox.textContent = err.message || 'Không phân tích được mã LaTeX.';
            errBox.classList.remove('hidden');
            btn.disabled = false;
            btn.textContent = 'Đọc & Thay thế câu này';
          }
        });
      },
    });
  }

  function renderGameEditorQuestionCard(q, idxInPart, totalInPart) {
    const isP1 = q.type === 'mcq';
    const isP2 = q.type === 'true_false';
    const badgeCls = isP1 ? 'badge-p1' : isP2 ? 'badge-p2' : 'badge-p3';
    const partLbl = isP1 ? 'Phần I' : isP2 ? 'Phần II' : 'Phần III';
    const hasFig = Boolean(q.figure && (q.figure.imageUrl || q.figure.tikz || q.figure.svg));
    const mediaOpen = Boolean(state.editorMediaOpen[q.id]);

    let answerHtml = '';
    if (isP1) {
      const opts = Array.isArray(q.options) && q.options.length ? q.options : ['', '', '', ''];
      const letters = ['A', 'B', 'C', 'D'];
      answerHtml = `
        <div class="form-row-2">
          ${letters
            .map(
              (L, oi) => `
            <div class="form-group" style="margin-bottom:8px;">
              <label style="display:flex; justify-content:space-between; align-items:center;">
                <span>Đáp án ${L}</span>
                <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; font-weight:700; color:${Number(q.correctIndex) === oi ? 'var(--success)' : 'var(--text-muted)'};">
                  <input type="radio" name="gh-p1-ans-${escapeAttr(q.id)}" data-q-correct="${oi}" ${Number(q.correctIndex) === oi ? 'checked' : ''} />
                  Đáp án đúng
                </label>
              </label>
              <input class="input-control ed-latex-inp" data-q-opt="${oi}" value="${escapeAttr(opts[oi] || '')}" placeholder="Nội dung đáp án ${L}..." />
            </div>`
            )
            .join('')}
        </div>
      `;
    } else if (isP2) {
      const stmts = Array.isArray(q.statements) && q.statements.length
        ? q.statements
        : ['a', 'b', 'c', 'd'].map((lbl) => ({ label: lbl, text: '', answer: true, note: '' }));
      answerHtml = `
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:12px;">
          ${stmts
            .map(
              (st, si) => `
            <div style="display:grid; grid-template-columns: 28px 1fr 120px; gap:8px; align-items:center;">
              <strong style="color:var(--p2-text);">${escapeHtml(st.label || ['a', 'b', 'c', 'd'][si])})</strong>
              <input class="input-control ed-latex-inp" data-q-stmt-text="${si}" value="${escapeAttr(st.text || '')}" placeholder="Nội dung mệnh đề..." />
              <select class="input-control" data-q-stmt-ans="${si}">
                <option value="true" ${st.answer ? 'selected' : ''}>Đúng</option>
                <option value="false" ${!st.answer ? 'selected' : ''}>Sai</option>
              </select>
            </div>`
            )
            .join('')}
        </div>
      `;
    } else {
      const accStr = Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.join('; ') : String(q.displayAnswer || '');
      answerHtml = `
        <div class="form-row-2">
          <div class="form-group">
            <label>Đáp án chấp nhận (nhiều dạng cách nhau bởi dấu <code>;</code>)</label>
            <input class="input-control" data-q-field="acceptedAnswers" value="${escapeAttr(accStr)}" placeholder="VD: 12,5; 12.5" />
          </div>
          <div class="form-group">
            <label>Đáp án hiển thị</label>
            <input class="input-control" data-q-field="displayAnswer" value="${escapeAttr(q.displayAnswer || '')}" placeholder="VD: 12,5" />
          </div>
        </div>
      `;
    }

    return `
      <div class="card editor-q-card" data-qid="${escapeAttr(q.id)}">
        <div class="editor-q-head">
          <span class="badge ${badgeCls}">${partLbl} • Câu ${idxInPart + 1}</span>
          <div class="ed-q-head-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-replace-latex="${escapeAttr(q.id)}" title="Dán mã LaTeX của câu hỏi khác để thay thế nhanh">Thay thế bằng LaTeX</button>
            <button type="button" class="btn btn-ghost btn-sm" data-toggle-media="${escapeAttr(q.id)}">${mediaOpen ? 'Ẩn hình/TikZ' : hasFig ? 'Sửa hình / TikZ' : '+ Hình / TikZ'}</button>
            ${
              totalInPart > 1
                ? `<button type="button" class="btn btn-secondary btn-sm ed-q-move-btn" data-move-q="-1" ${idxInPart === 0 ? 'disabled' : ''} title="Đưa lên trên">↑</button>
                   <button type="button" class="btn btn-secondary btn-sm ed-q-move-btn" data-move-q="1" ${idxInPart === totalInPart - 1 ? 'disabled' : ''} title="Đưa xuống dưới">↓</button>`
                : ''
            }
            <button type="button" class="btn btn-danger-outline btn-sm" data-del-qid="${escapeAttr(q.id)}">Xóa câu</button>
          </div>
        </div>

        <div class="form-group">
          <label>${isP2 ? 'Đề dẫn' : 'Đề bài'}</label>
          <textarea class="input-control ed-latex-ta" rows="3" data-q-field="prompt">${escapeHtml(q.prompt || '')}</textarea>
        </div>

        ${
          mediaOpen
            ? `<div class="gh-ed-media-box">
                <div class="form-row-2">
                  <div class="form-group">
                    <label>Ảnh minh họa đề bài (URL hoặc tải từ máy)</label>
                    <div class="gh-imp-row">
                      <input type="text" class="input-control" data-q-field="imageUrl" value="${escapeAttr(q.figure?.imageUrl || '')}" placeholder="https://... hoặc tải ảnh" />
                      <label class="btn btn-secondary btn-sm" style="cursor:pointer;white-space:nowrap;">
                        Tải ảnh
                        <input type="file" accept="image/*" data-q-upload="${escapeAttr(q.id)}" style="display:none;" />
                      </label>
                    </div>
                  </div>
                  <div class="form-group">
                    <label>Ảnh lời giải</label>
                    <div class="gh-imp-row">
                      <input type="text" class="input-control" data-q-field="solutionImageUrl" value="${escapeAttr(q.solutionImageUrl || '')}" placeholder="https://... hoặc tải ảnh" />
                      <label class="btn btn-secondary btn-sm" style="cursor:pointer;white-space:nowrap;">
                        Tải ảnh
                        <input type="file" accept="image/*" data-q-sol-upload="${escapeAttr(q.id)}" style="display:none;" />
                      </label>
                    </div>
                  </div>
                </div>
                <div class="form-group" style="margin-bottom:0;">
                  <label>Mã TikZ</label>
                  <textarea class="input-control gh-code-area" rows="2" data-q-field="tikz" placeholder="\\begin{tikzpicture}...\\end{tikzpicture}">${escapeHtml(q.figure?.tikz || '')}</textarea>
                </div>
              </div>`
            : ''
        }

        ${answerHtml}

        <div class="form-group" style="margin-bottom:0;">
          <label>Lời giải chi tiết</label>
          <textarea class="input-control ed-latex-ta" rows="2" data-q-field="solution">${escapeHtml(q.solution || '')}</textarea>
        </div>
      </div>
    `;
  }

  function renderGameEditor() {
    const g = state.editingGame;
    if (!g) return;
    const shell = getShellById(g.shellId);
    const counts = countQuestionTypes(g.questions);
    const warns = getCapacityWarnings(shell, counts);
    const pTab = state.editorPartTab;
    const partQs = getPartQuestions(pTab);
    const exams = g.exams || [];

    const examOptions = [
      `<option value="" selected></option>`,
      ...exams.map((ex) => {
        const p1 = ex.partCounts?.part1 ?? (ex.part1?.length || 0);
        const p2 = ex.partCounts?.part2 ?? (ex.part2?.length || 0);
        const p3 = ex.partCounts?.part3 ?? (ex.part3?.length || 0);
        return `<option value="${escapeAttr(ex.id)}">${escapeHtml(ex.title)} (${p1} ABCD · ${p2} Đ/S · ${p3} TLN)</option>`;
      }),
    ].join('');

    const sourceNoteHtml =
      g.sourceLabel && !g.sourceLabel.startsWith('Nạp sẵn')
        ? `<span class="gh-src-note">Bộ câu hỏi được lấy nguồn từ <strong>${escapeHtml(g.sourceLabel)}</strong></span>`
        : '';

    rootEl.innerHTML = `
      <div class="gh-page gh-editor-page">
        <div class="exam-topbar">
          <div class="exam-topbar-left">
            <button type="button" class="icon-back-btn" id="ghEdBack" title="Quay lại Kho game" aria-label="Quay lại Kho game">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
              </svg>
            </button>
            <div class="exam-topbar-info">
              <h2>${escapeHtml(g.title || shell.defaultTitle)} <span class="gh-ed-shell-pill">${escapeHtml(shell.name)}</span></h2>
              <div class="exam-topbar-meta">
                <span>Phần I: <strong>${counts.mcq}</strong> câu • Phần II: <strong>${counts.tf}</strong> câu • Phần III: <strong>${counts.sa}</strong> câu • Tổng <strong>${counts.maxPoints}đ</strong></span>
              </div>
            </div>
          </div>
          <div style="display:flex; gap:10px; align-items:center;">
            <button type="button" class="btn btn-primary" id="ghEdSave" ${state.editorSaving ? 'disabled' : ''}>${state.editorSaving ? 'Đang lưu...' : 'Lưu thay đổi'}</button>
          </div>
        </div>

        <!-- MỤC 1: Thông tin bài game (không ghi tiêu đề mục) -->
        <div class="card panel-card" style="margin-bottom:18px;">
          <div class="form-grid-3">
            <div class="form-group">
              <label for="ghEdGrade">Môn / Khối lớp</label>
              <input id="ghEdGrade" class="input-control" value="${escapeAttr(g.grade)}" placeholder="VD: Toán 12" />
            </div>
            <div class="form-group" style="grid-column: span 2;">
              <label for="ghEdChapter">Tiêu đề Chương / Chủ đề</label>
              <input id="ghEdChapter" class="input-control" value="${escapeAttr(g.chapter)}" placeholder="VD: Chương I · Ứng dụng đạo hàm..." />
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label for="ghEdTitle">Tên game</label>
              <input id="ghEdTitle" class="input-control" value="${escapeAttr(g.title)}" placeholder="${escapeAttr(shell.defaultTitle)}" />
            </div>
            <div class="form-group">
              <label for="ghEdSub">Mô tả ngắn</label>
              <input id="ghEdSub" class="input-control" value="${escapeAttr(g.subtitle)}" placeholder="Bỏ trống để ẩn mô tả" />
            </div>
          </div>

          <div class="gh-ed-pass-sec">
            <div class="gh-pub-lbl">Mốc tỉ lệ đúng</div>
            <div class="gh-pass-row">
              <div class="gh-pass-pills">
                ${[50, 60, 70, 80, 90]
                  .map(
                    (p) =>
                      `<button type="button" class="gh-pass-pill ${g.passRate === p ? 'is-on' : ''}" data-ed-pass="${p}">${p}%</button>`
                  )
                  .join('')}
              </div>
              <div class="gh-pass-custom">
                <input id="ghEdPassInput" type="number" min="0" max="100" step="5" class="input-control" value="${g.passRate}" />
                <span>%</span>
              </div>
            </div>
          </div>
        </div>

        <!-- MỤC 2: Nạp đè bộ câu hỏi & Chỉnh sửa từng câu (3 Phần I, II, III) -->
        <div class="card panel-card gh-ed-import-card" style="margin-bottom:16px;">
          <div class="gh-ed-imp-head">
            <strong>Nạp đè bộ câu hỏi mới</strong>
            ${sourceNoteHtml}
          </div>
          <div class="gh-ed-imp-controls">
            ${
              exams.length > 0
                ? `<div class="gh-imp-row" style="flex:1;min-width:260px;">
                    <select id="ghEdSourceExam" class="input-control" aria-label="Chọn đề từ Ngân hàng đề">${examOptions}</select>
                    <button type="button" class="btn btn-primary btn-sm" id="ghEdOverwriteExam" style="white-space:nowrap;" disabled>Nạp đè từ đề này</button>
                  </div>`
                : `<span class="gh-muted">Chưa có đề nào trong Ngân hàng đề.</span>`
            }
            <button type="button" class="btn btn-secondary btn-sm" id="ghEdOpenSmartImport" style="white-space:nowrap;">Nạp đề mới</button>
          </div>
          ${warns.length ? `<div class="gh-warn-box" style="margin-top:10px;">${warns.map((w) => `<div>${escapeHtml(w)}</div>`).join('')}</div>` : ''}
        </div>

        <div class="section-toolbar">
          <div class="subtab-bar" style="margin-bottom:0;">
            <button type="button" class="subtab-btn ${pTab === 'mcq' ? 'active' : ''}" data-ed-part="mcq">Phần I · Trắc nghiệm (${counts.mcq})</button>
            <button type="button" class="subtab-btn ${pTab === 'true_false' ? 'active' : ''}" data-ed-part="true_false">Phần II · Đúng / Sai (${counts.tf})</button>
            <button type="button" class="subtab-btn ${pTab === 'short_answer' ? 'active' : ''}" data-ed-part="short_answer">Phần III · Trả lời ngắn (${counts.sa})</button>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="ghEdAddQ">+ Thêm câu vào ${pTab === 'mcq' ? 'Phần I' : pTab === 'true_false' ? 'Phần II' : 'Phần III'}</button>
        </div>

        <div id="ghEdQuestionsList">
          ${
            partQs.length
              ? partQs.map((q, idx) => renderGameEditorQuestionCard(q, idx, partQs.length)).join('')
              : `<div class="card panel-card" style="text-align:center;color:var(--text-muted);padding:32px;">Chưa có câu hỏi nào ở phần này. Bấm <strong>"+ Thêm câu"</strong> ở góc phải.</div>`
          }
        </div>
      </div>
    `;

    bindGameEditorEvents();
  }

  function bindGameEditorEvents() {
    const g = state.editingGame;
    if (!g) return;

    rootEl.querySelector('#ghEdBack')?.addEventListener('click', () => {
      state.editingGame = null;
      render();
    });

    rootEl.querySelector('#ghEdGrade')?.addEventListener('input', (e) => { g.grade = e.target.value; });
    rootEl.querySelector('#ghEdChapter')?.addEventListener('input', (e) => { g.chapter = e.target.value; });
    rootEl.querySelector('#ghEdTitle')?.addEventListener('input', (e) => { g.title = e.target.value; });
    rootEl.querySelector('#ghEdSub')?.addEventListener('input', (e) => { g.subtitle = e.target.value; });

    function syncEdPass(val) {
      const clamped = Number.isFinite(val) ? Math.max(0, Math.min(100, Math.round(val))) : 70;
      g.passRate = clamped;
      const inp = rootEl.querySelector('#ghEdPassInput');
      if (inp && Number(inp.value) !== clamped) inp.value = String(clamped);
      rootEl.querySelectorAll('[data-ed-pass]').forEach((b) => {
        b.classList.toggle('is-on', Number(b.getAttribute('data-ed-pass')) === clamped);
      });
    }
    rootEl.querySelectorAll('[data-ed-pass]').forEach((btn) => {
      btn.addEventListener('click', () => syncEdPass(Number(btn.getAttribute('data-ed-pass'))));
    });
    rootEl.querySelector('#ghEdPassInput')?.addEventListener('input', (e) => {
      const v = Number(e.target.value);
      if (Number.isFinite(v)) syncEdPass(v);
    });

    // Overwrite from Exam Bank
    const selExamEl = rootEl.querySelector('#ghEdSourceExam');
    const btnOverwriteEl = rootEl.querySelector('#ghEdOverwriteExam');
    selExamEl?.addEventListener('change', () => {
      if (btnOverwriteEl) btnOverwriteEl.disabled = !selExamEl.value;
    });
    btnOverwriteEl?.addEventListener('click', async () => {
      const selId = selExamEl?.value;
      if (!selId) return;
      let ex = (g.exams || []).find((x) => x.id === selId);
      if (!ex) return;
      if (ex.isSummary && typeof api?.getAdminExam === 'function') {
        try {
          const res = await api.getAdminExam(ex.id);
          if (res?.exam) ex = res.exam;
        } catch (err) {
          uiHelpers.showToast(err.message || 'Không thể tải đề thi từ ngân hàng.', 'error');
          return;
        }
      }
      const converted = convertAnyToGameQuestions(ex);
      if (!converted.length) {
        uiHelpers.showToast('Đề này chưa có câu hỏi nào thuộc Phần I, II hoặc III.', 'error');
        return;
      }
      g.questions = converted;
      g.sourceLabel = ex.title;
      state.editorMediaOpen = {};
      uiHelpers.showToast(`Đã nạp đè ${converted.length} câu hỏi từ "${ex.title}". Bấm "Lưu thay đổi" để lưu.`, 'success');
      renderGameEditor();
    });

    // Open shared Smart Import Modal (identical to Exam Bank)
    rootEl.querySelector('#ghEdOpenSmartImport')?.addEventListener('click', () => {
      if (typeof openImportExamModal !== 'function') {
        uiHelpers.showToast('Chưa khởi tạo giao diện nạp đề mới.', 'error');
        return;
      }
      openImportExamModal({
        title: 'Nạp đề thi mới (LaTeX ex_test / Word / PDF)',
        applyLabel: 'Nạp đè vào game này',
        onApplyExam: (ex, { setStatus }) => {
          const converted = convertAnyToGameQuestions(ex);
          if (!converted.length) {
            setStatus?.('Đề vừa phân tích không có câu hỏi nào thuộc Phần I, II hoặc III.', 'error');
            return false;
          }
          g.questions = converted;
          g.sourceLabel = String(ex.title || '').trim() || 'Đề nạp mới';
          state.editorMediaOpen = {};
          uiHelpers.showToast(`Đã nạp đè ${converted.length} câu hỏi từ "${g.sourceLabel}". Bấm "Lưu thay đổi" để lưu.`, 'success');
          renderGameEditor();
          return true;
        },
      });
    });

    // Switch part tab
    rootEl.querySelectorAll('[data-ed-part]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.editorPartTab = btn.getAttribute('data-ed-part');
        renderGameEditor();
      });
    });

    // Add question to active part
    rootEl.querySelector('#ghEdAddQ')?.addEventListener('click', () => {
      g.questions.push(makeBlankGameQuestion(state.editorPartTab));
      renderGameEditor();
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    });

    // Per-card bindings
    const partQs = getPartQuestions(state.editorPartTab);
    rootEl.querySelectorAll('.editor-q-card[data-qid]').forEach((card) => {
      const qid = card.getAttribute('data-qid');
      const q = g.questions.find((x) => x.id === qid);
      if (!q) return;
      const idxInPart = partQs.findIndex((x) => x.id === qid);

      card.querySelector('[data-replace-latex]')?.addEventListener('click', () => {
        openReplaceLatexModal(q, idxInPart);
      });

      card.querySelector('[data-toggle-media]')?.addEventListener('click', () => {
        state.editorMediaOpen[qid] = !state.editorMediaOpen[qid];
        renderGameEditor();
      });

      card.querySelectorAll('[data-move-q]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const dir = Number(btn.getAttribute('data-move-q'));
          const swapTarget = partQs[idxInPart + dir];
          if (!swapTarget) return;
          const aIdx = g.questions.indexOf(q);
          const bIdx = g.questions.indexOf(swapTarget);
          if (aIdx >= 0 && bIdx >= 0) {
            [g.questions[aIdx], g.questions[bIdx]] = [g.questions[bIdx], g.questions[aIdx]];
            renderGameEditor();
          }
        });
      });

      card.querySelector('[data-del-qid]')?.addEventListener('click', () => {
        const gi = g.questions.indexOf(q);
        if (gi >= 0) {
          g.questions.splice(gi, 1);
          renderGameEditor();
        }
      });

      card.querySelectorAll('[data-q-field]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const field = inp.getAttribute('data-q-field');
          if (field === 'imageUrl' || field === 'tikz') {
            if (!q.figure) q.figure = { svg: '', tikz: '', imageUrl: '', imageAlt: 'Hình minh họa câu hỏi' };
            q.figure[field] = inp.value;
            if (!q.figure.svg && !q.figure.tikz && !q.figure.imageUrl) q.figure = null;
          } else if (field === 'acceptedAnswers') {
            const arr = inp.value.split(';').map((s) => s.trim()).filter(Boolean);
            q.acceptedAnswers = arr;
            if (!q.displayAnswer && arr[0]) q.displayAnswer = arr[0];
          } else {
            q[field] = inp.value;
          }
        });
      });

      card.querySelectorAll('[data-q-opt]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const oi = Number(inp.getAttribute('data-q-opt'));
          if (!Array.isArray(q.options)) q.options = ['', '', '', ''];
          q.options[oi] = inp.value;
        });
      });

      card.querySelectorAll('[data-q-correct]').forEach((rad) => {
        rad.addEventListener('change', () => {
          q.correctIndex = Number(rad.getAttribute('data-q-correct'));
          renderGameEditor();
        });
      });

      card.querySelectorAll('[data-q-stmt-text]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const si = Number(inp.getAttribute('data-q-stmt-text'));
          if (!Array.isArray(q.statements)) {
            q.statements = ['a', 'b', 'c', 'd'].map((lbl) => ({ label: lbl, text: '', answer: true, note: '' }));
          }
          q.statements[si].text = inp.value;
        });
      });

      card.querySelectorAll('[data-q-stmt-ans]').forEach((sel) => {
        sel.addEventListener('change', () => {
          const si = Number(sel.getAttribute('data-q-stmt-ans'));
          if (q.statements?.[si]) q.statements[si].answer = sel.value === 'true';
        });
      });

      card.querySelector('[data-q-upload]')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const dataUrl = await fileToDataUrl(file);
          if (!q.figure) q.figure = { svg: '', tikz: '', imageUrl: '', imageAlt: 'Hình minh họa câu hỏi' };
          q.figure.imageUrl = dataUrl;
          renderGameEditor();
        } catch (err) {
          uiHelpers.showToast(err.message, 'error');
        }
      });

      card.querySelector('[data-q-sol-upload]')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          q.solutionImageUrl = await fileToDataUrl(file);
          renderGameEditor();
        } catch (err) {
          uiHelpers.showToast(err.message, 'error');
        }
      });
    });

    // Save Game Changes
    rootEl.querySelector('#ghEdSave')?.addEventListener('click', async () => {
      if (!g.questions.length) {
        uiHelpers.showToast('Game cần có ít nhất 1 câu hỏi.', 'error');
        return;
      }
      state.editorSaving = true;
      renderGameEditor();
      try {
        await api.updateStudyGame(g.id, {
          shellId: g.shellId,
          grade: g.grade.trim(),
          chapter: g.chapter.trim(),
          title: g.title.trim(),
          subtitle: g.subtitle.trim(),
          passRate: g.passRate,
          visibility: g.visibility,
          visible: Boolean(g.visibility.grades.length || g.visibility.classes.length),
          openAt: g.openAt,
          dueAt: g.dueAt,
          sourceLabel: g.sourceLabel,
          questions: g.questions,
        });
        uiHelpers.showToast('Đã lưu thay đổi cho game.', 'success');
        state.editingGame = null;
        await fetchGames(true);
      } catch (err) {
        uiHelpers.showToast(err.message || 'Lưu thay đổi thất bại.', 'error');
      } finally {
        state.editorSaving = false;
        render();
      }
    });
  }

  function openGameVisibilityModal(game) {
    let vis = normalizeVisibility(game);
    let openAt = game.openAt || '';
    let dueAt = game.dueAt || '';
    const shell = getShellById(game.shellId);
    const label = composeDisplayLabel(game) || game.title || shell.name;
    const classesByGrade = { '12': [], '11': [], '10': [], other: [] };
    state.classes.forEach((c) => {
      const g = extractClassGrade(c);
      if (g && classesByGrade[g]) classesByGrade[g].push(c);
      else classesByGrade.other.push(c);
    });

    function buildBodyHtml() {
      const gradePills = ['12', '11', '10']
        .map((g) => {
          const on = isGameOnForGrade(vis, g);
          return `<button type="button" class="gh-vis-chip ${on ? 'is-on' : ''}" data-vis-grade="${g}">
            <span class="gh-vis-dot"></span>
            <span>Khối ${g}</span>
          </button>`;
        })
        .join('');

      const classGroupsHtml = ['12', '11', '10', 'other']
        .filter((k) => classesByGrade[k].length > 0)
        .map((k) => {
          const heading = k === 'other' ? 'Lớp khác' : `Các lớp Khối ${k}`;
          return `
            <div class="gh-vis-cls-group">
              <div class="gh-vis-cls-head">${heading}</div>
              <div class="gh-vis-chips">
                ${classesByGrade[k]
                  .map((c) => {
                    const on = isGameOnForClass(vis, c);
                    return `<button type="button" class="gh-vis-chip is-cls ${on ? 'is-on' : ''}" data-vis-class="${escapeAttr(c)}">
                      <span class="gh-vis-dot"></span>
                      <span>${escapeHtml(c)}</span>
                    </button>`;
                  })
                  .join('')}
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <div class="gh-vis-modal-body">
          <div class="gh-vis-game-banner">
            <strong>${escapeHtml(game.title || shell.defaultTitle)}</strong>
            ${label ? `<span>${escapeHtml(label)}</span>` : ''}
            <span class="gh-vis-summary-tag">${escapeHtml(formatScopeBadge({ visibility: vis }))}</span>
          </div>

          <div class="gh-vis-sec">
            <div class="gh-vis-sec-top">
              <strong>Bật / tắt nhanh theo Khối</strong>
              <div class="gh-vis-quick">
                <button type="button" class="btn btn-ghost btn-sm" id="ghVisAllOn">Mở tất cả</button>
                <button type="button" class="btn btn-ghost btn-sm" id="ghVisAllOff">Ẩn tất cả</button>
              </div>
            </div>
            <div class="gh-vis-chips">${gradePills}</div>
          </div>

          <div class="gh-vis-sec">
            <div class="gh-vis-sec-top"><strong>Hoặc bật / tắt riêng từng Lớp cụ thể</strong></div>
            ${
              classGroupsHtml ||
              `<p class="gh-muted" style="margin:4px 0 0;">Chưa có học sinh phân lớp trong hệ thống — bạn có thể chọn theo Khối phía trên.</p>`
            }
          </div>

          <div class="gh-vis-sec">
            <div class="gh-vis-sec-top"><strong>Hẹn giờ mở / đóng</strong></div>
            <div class="gh-grid-2">
              <div class="form-group">
                <label>Tự động mở lúc</label>
                <input type="datetime-local" id="ghVisOpenAt" class="input-control" value="${escapeAttr(openAt)}" />
              </div>
              <div class="form-group">
                <label>Hạn đóng lúc</label>
                <input type="datetime-local" id="ghVisDueAt" class="input-control" value="${escapeAttr(dueAt)}" />
              </div>
            </div>
          </div>
        </div>
      `;
    }

    uiHelpers.openModal({
      title: 'Chọn Khối / Lớp hiển thị game',
      bodyHtml: `<div id="ghVisMount">${buildBodyHtml()}</div>`,
      footerHtml: `
        <button type="button" class="btn btn-ghost" id="ghVisCancel">Đóng</button>
        <button type="button" class="btn btn-primary" id="ghVisSave">Lưu hiển thị</button>
      `,
      onMount: (modalEl) => {
        const mount = modalEl.querySelector('#ghVisMount');
        function bindInner() {
          mount.querySelectorAll('[data-vis-grade]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const g = btn.getAttribute('data-vis-grade');
              vis = applyGradeToggle(vis, g, !isGameOnForGrade(vis, g));
              rerenderInner();
            });
          });
          mount.querySelectorAll('[data-vis-class]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const c = btn.getAttribute('data-vis-class');
              vis = applyClassToggle(vis, c, !isGameOnForClass(vis, c));
              rerenderInner();
            });
          });
          mount.querySelector('#ghVisAllOn')?.addEventListener('click', () => {
            vis = { grades: ['10', '11', '12'], classes: [], excludedClasses: [] };
            rerenderInner();
          });
          mount.querySelector('#ghVisAllOff')?.addEventListener('click', () => {
            vis = { grades: [], classes: [], excludedClasses: [] };
            rerenderInner();
          });
          mount.querySelector('#ghVisOpenAt')?.addEventListener('input', (e) => {
            openAt = e.target.value;
          });
          mount.querySelector('#ghVisDueAt')?.addEventListener('input', (e) => {
            dueAt = e.target.value;
          });
        }
        function rerenderInner() {
          mount.innerHTML = buildBodyHtml();
          bindInner();
        }
        bindInner();

        modalEl.querySelector('#ghVisCancel')?.addEventListener('click', () => uiHelpers.closeModal());
        modalEl.querySelector('#ghVisSave')?.addEventListener('click', async (e) => {
          const btn = e.currentTarget;
          if (openAt && dueAt && openAt >= dueAt) {
            uiHelpers.showToast('Hạn đóng phải sau thời gian mở.', 'error');
            return;
          }
          btn.disabled = true;
          try {
            await api.updateStudyGameVisibility(game.id, { visibility: vis, openAt, dueAt });
            uiHelpers.showToast('Đã cập nhật hiển thị theo Khối / Lớp.', 'success');
            uiHelpers.closeModal();
            await fetchGames(true);
          } catch (err) {
            uiHelpers.showToast(err.message || 'Lưu hiển thị thất bại.', 'error');
            btn.disabled = false;
          }
        });
      },
    });
  }

  function openVisibilityMatrixModal() {
    if (!state.games.length) {
      uiHelpers.showToast('Chưa có game nào trong Kho game để bật/tắt.', 'info');
      return;
    }
    let selectedKind = 'grade'; // 'grade' | 'class'
    let selectedTarget = '12';
    let busyGameId = null;

    function buildMatrixHtml() {
      const gradeTabs = ['12', '11', '10']
        .map((g) => {
          const onCount = state.games.filter((gm) => isGameOnForGrade(normalizeVisibility(gm), g)).length;
          const active = selectedKind === 'grade' && selectedTarget === g;
          return `<button type="button" class="gh-mx-tab ${active ? 'is-on' : ''}" data-mx-kind="grade" data-mx-val="${g}">
            <strong>Khối ${g}</strong>
            <span>${onCount}/${state.games.length}</span>
          </button>`;
        })
        .join('');

      const classTabs = state.classes
        .map((c) => {
          const onCount = state.games.filter((gm) => isGameOnForClass(normalizeVisibility(gm), c)).length;
          const active = selectedKind === 'class' && selectedTarget === c;
          return `<button type="button" class="gh-mx-tab is-cls ${active ? 'is-on' : ''}" data-mx-kind="class" data-mx-val="${escapeAttr(c)}">
            <strong>${escapeHtml(c)}</strong>
            <span>${onCount}/${state.games.length}</span>
          </button>`;
        })
        .join('');

      const targetTitle = selectedKind === 'grade' ? `Khối ${selectedTarget}` : `Lớp ${selectedTarget}`;

      const rowsHtml = state.games
        .map((gm) => {
          const sh = getShellById(gm.shellId);
          const vis = normalizeVisibility(gm);
          const isOn =
            selectedKind === 'grade'
              ? isGameOnForGrade(vis, selectedTarget)
              : isGameOnForClass(vis, selectedTarget);
          const lbl = composeDisplayLabel(gm);
          const busy = busyGameId === gm.id;
          return `
            <button type="button" class="gh-mx-row ${isOn ? 'is-enabled' : ''} ${busy ? 'is-busy' : ''}" data-mx-toggle="${escapeAttr(gm.id)}" ${busy ? 'disabled' : ''} aria-pressed="${isOn ? 'true' : 'false'}">
              <div class="gh-mx-info">
                <span class="gh-mx-shell">${escapeHtml(sh.name)}</span>
                <div class="gh-mx-titles">
                  <strong>${escapeHtml(gm.title || sh.defaultTitle)}</strong>
                  <span>${escapeHtml(lbl || `${gm.counts?.total || 0} câu`)} · ${escapeHtml(formatScopeBadge(gm))}</span>
                </div>
              </div>
              <span class="gh-mx-dot-badge ${isOn ? 'is-on' : 'is-off'}" title="${isOn ? 'Đang bật' : 'Đang tắt'}" aria-hidden="true">
                <span class="gh-online-dot"></span>
              </span>
            </button>
          `;
        })
        .join('');

      return `
        <div class="gh-mx-wrap">
          <div class="gh-mx-picker">
            <div class="gh-mx-group">
              <div class="gh-mx-lbl">Chọn theo Khối</div>
              <div class="gh-mx-tabs">${gradeTabs}</div>
            </div>
            ${
              classTabs
                ? `<div class="gh-mx-group">
                    <div class="gh-mx-lbl">Hoặc chọn Lớp cụ thể</div>
                    <div class="gh-mx-tabs">${classTabs}</div>
                  </div>`
                : ''
            }
          </div>

          <div class="gh-mx-bar">
            <div>Danh sách game áp dụng cho <strong>${escapeHtml(targetTitle)}</strong></div>
            <div class="gh-vis-quick">
              <button type="button" class="btn btn-secondary btn-sm" id="ghMxBulkOn">Bật tất cả</button>
              <button type="button" class="btn btn-ghost btn-sm" id="ghMxBulkOff">Tắt tất cả</button>
            </div>
          </div>

          <div class="gh-mx-list">${rowsHtml}</div>
        </div>
      `;
    }

    uiHelpers.openModal({
      title: 'Hiển thị game',
      xl: true,
      bodyHtml: `<div id="ghMatrixMount">${buildMatrixHtml()}</div>`,
      footerHtml: `<button type="button" class="btn btn-primary" id="ghMxDone">Xong</button>`,
      onMount: (modalEl) => {
        const mount = modalEl.querySelector('#ghMatrixMount');

        async function toggleOne(gameId, forceState = null) {
          const gm = state.games.find((x) => x.id === gameId);
          if (!gm) return;
          const vis = normalizeVisibility(gm);
          const curOn =
            selectedKind === 'grade'
              ? isGameOnForGrade(vis, selectedTarget)
              : isGameOnForClass(vis, selectedTarget);
          const nextOn = forceState !== null ? forceState : !curOn;
          if (nextOn === curOn) return;
          const nextVis =
            selectedKind === 'grade'
              ? applyGradeToggle(vis, selectedTarget, nextOn)
              : applyClassToggle(vis, selectedTarget, nextOn);
          busyGameId = gameId;
          rerenderMatrix();
          try {
            const res = await api.updateStudyGameVisibility(gameId, { visibility: nextVis });
            gm.visibility = res.game?.visibility || nextVis;
            gm.visible = Boolean(gm.visibility.grades.length || gm.visibility.classes.length);
            render();
          } catch (err) {
            uiHelpers.showToast(err.message || 'Cập nhật thất bại.', 'error');
          } finally {
            busyGameId = null;
            rerenderMatrix();
          }
        }

        function bindMatrix() {
          mount.querySelectorAll('[data-mx-kind]').forEach((btn) => {
            btn.addEventListener('click', () => {
              selectedKind = btn.getAttribute('data-mx-kind');
              selectedTarget = btn.getAttribute('data-mx-val');
              rerenderMatrix();
            });
          });
          mount.querySelectorAll('[data-mx-toggle]').forEach((btn) => {
            btn.addEventListener('click', () => toggleOne(btn.getAttribute('data-mx-toggle')));
          });
          mount.querySelector('#ghMxBulkOn')?.addEventListener('click', async () => {
            for (const gm of state.games) {
              await toggleOne(gm.id, true);
            }
          });
          mount.querySelector('#ghMxBulkOff')?.addEventListener('click', async () => {
            for (const gm of state.games) {
              await toggleOne(gm.id, false);
            }
          });
        }

        function rerenderMatrix() {
          mount.innerHTML = buildMatrixHtml();
          bindMatrix();
        }

        bindMatrix();
        modalEl.querySelector('#ghMxDone')?.addEventListener('click', () => uiHelpers.closeModal());
      },
    });
  }

  function deleteGame(game) {
    const label = composeDisplayLabel(game) || game.title || getShellById(game.shellId).name;
    uiHelpers.openModal({
      title: 'Xóa bài tập game?',
      bodyHtml: `<p style="margin:0;color:#334155;line-height:1.55;">Bạn chắc chắn muốn xóa bài tập <strong>${escapeHtml(label)}</strong> khỏi Kho game? Thao tác này không thể hoàn tác.</p>`,
      footerHtml: `
        <button type="button" class="btn btn-ghost" id="ghCancelDel">Hủy</button>
        <button type="button" class="btn btn-danger" id="ghConfirmDel">Xóa bài tập</button>
      `,
      onMount: (modalEl) => {
        modalEl.querySelector('#ghCancelDel')?.addEventListener('click', () => uiHelpers.closeModal());
        modalEl.querySelector('#ghConfirmDel')?.addEventListener('click', async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          try {
            await api.deleteStudyGame(game.id);
            uiHelpers.closeModal();
            uiHelpers.showToast('Đã xóa bài tập game.', 'info');
            await fetchGames(true);
          } catch (err) {
            uiHelpers.showToast(err.message || 'Xóa bài tập thất bại.', 'error');
            btn.disabled = false;
          }
        });
      },
    });
  }

  // =========================================================================
  // RENDERING
  // =========================================================================
  function getFilteredGames() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.games.filter((g) => {
      if (state.filterGrade !== 'all') {
        const gradeText = `${g.grade || ''} ${g.targetGrade || ''}`.toLowerCase();
        if (!gradeText.includes(state.filterGrade)) return false;
      }
      if (q) {
        const hay = `${g.grade || ''} ${g.chapter || ''} ${g.title || ''} ${g.subtitle || ''} ${getShellById(g.shellId).name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function formatNumVN(val, digits = 1) {
    if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
    const n = Number(val);
    const s = Number.isInteger(n) ? String(n) : n.toFixed(digits).replace(/\.0+$/, '');
    return s.replace('.', ',');
  }

  function getInitials(name) {
    const parts = String(name || 'HS').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'HS';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderAvatarMini(avatar, fullName) {
    if (avatar) {
      return `<img class="gh-av-img" src="${escapeAttr(avatar)}" alt="${escapeAttr(fullName)}" />`;
    }
    return `<span class="gh-av-init">${escapeHtml(getInitials(fullName))}</span>`;
  }

  function renderMedalBadge(rank) {
    if (rank === 1) return `<span class="gh-medal is-1" title="Hạng 1">1</span>`;
    if (rank === 2) return `<span class="gh-medal is-2" title="Hạng 2">2</span>`;
    if (rank === 3) return `<span class="gh-medal is-3" title="Hạng 3">3</span>`;
    if (rank) return `<span class="gh-rank-num">#${rank}</span>`;
    return `<span class="gh-rank-dash">—</span>`;
  }

  function renderTop3PodiumHtml(top3) {
    if (!Array.isArray(top3) || top3.length === 0) {
      return `
        <div class="gh-podium-empty">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
            <path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
            <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
          </svg>
          <div>
            <strong>Chưa có học sinh ghi danh Bảng vàng</strong>
            <p>Học sinh cần hoàn thành hết <strong>Phần I &amp; Phần II</strong> để bắt đầu xét xếp hạng Top 3.</p>
          </div>
        </div>
      `;
    }
    // Order visually on podium: #2 (left), #1 (center), #3 (right) when >= 2 entries
    const ordered = top3.length >= 2 ? [top3[1], top3[0], top3[2]].filter(Boolean) : [top3[0]];
    return `
      <div class="gh-podium-grid">
        ${ordered
          .map((item) => {
            const r = item.rank;
            return `
              <div class="gh-podium-card is-rank-${r}">
                <div class="gh-podium-top">
                  ${renderMedalBadge(r)}
                  <span class="gh-podium-rank-lbl">Hạng ${r}</span>
                </div>
                <div class="gh-podium-av">${renderAvatarMini(item.avatar, item.fullName)}</div>
                <div class="gh-podium-name">${escapeHtml(item.fullName)}</div>
                ${item.className ? `<div class="gh-podium-cls">Lớp ${escapeHtml(item.className)}</div>` : ''}
                <div class="gh-podium-score">${formatNumVN(item.honorScore, 1)}<span>/100</span></div>
                <div class="gh-podium-meta">
                  <span>Chính xác: <strong>${formatNumVN(item.accuracyPct, 1)}%</strong></span>
                  <span>Tiến độ: <strong>${item.solvedCount}/${item.totalQuestions}</strong></span>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderFormulaNoteHtml(hasPart3) {
    if (!hasPart3) {
      return `
        <div class="gh-formula-note">
          <strong>Quy tắc Bảng vàng:</strong> Hoàn thành hết <strong>Phần I &amp; II</strong> để xếp hạng. Thang 100 điểm tính theo <strong>độ chính xác lần đầu</strong>.
        </div>
      `;
    }
    return `
      <div class="gh-formula-note">
        <strong>Quy tắc Bảng vàng:</strong> Hoàn thành hết <strong>Phần I &amp; II</strong> để xếp hạng. Thang 100 điểm = <strong>70đ Phần I &amp; II</strong> (chính xác lần đầu) + tối đa <strong>30đ Phần III</strong> (tiến độ &amp; chính xác lần đầu).
      </div>
    `;
  }

  function renderCardHofStripHtml(game) {
    const top3 = Array.isArray(game.top3) ? game.top3 : [];
    const trophySvg = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
        <path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
      </svg>
    `;
    if (top3.length === 0) {
      return `
        <button type="button" class="gh-hof-strip is-empty" data-leaderboard-game="${escapeAttr(game.id)}">
          <span class="gh-hof-empty-left">${trophySvg} <strong>Bảng vàng</strong> · Hoàn thành Phần I &amp; II để vào Top 3</span>
          <span class="gh-hof-more">›</span>
        </button>
      `;
    }
    return `
      <div class="gh-hof-strip" role="button" tabindex="0" data-leaderboard-game="${escapeAttr(game.id)}" title="Xem Bảng vàng & chi tiết xếp hạng">
        <div class="gh-hof-head">
          <span class="gh-hof-title">${trophySvg} Bảng vàng Top 3</span>
          <span class="gh-hof-more">Xem chi tiết ›</span>
        </div>
        <div class="gh-hof-list">
          ${top3
            .map(
              (item) => `
            <div class="gh-hof-row">
              ${renderMedalBadge(item.rank)}
              <span class="gh-hof-name">${escapeHtml(item.fullName)}</span>
              ${item.className ? `<span class="gh-hof-cls">${escapeHtml(item.className)}</span>` : ''}
              <span class="gh-hof-acc" title="Độ chính xác lần đầu">${formatNumVN(item.accuracyPct, 0)}%</span>
              <strong class="gh-hof-pts" title="Điểm Bảng vàng /100">${formatNumVN(item.honorScore, 1)}đ</strong>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  async function openGameLeaderboardModal(gameId) {
    const cached = state.games.find((x) => x.id === gameId);
    uiHelpers.openModal({
      title: `Bảng vàng — ${cached?.title || 'Kho game ôn tập'}`,
      wide: true,
      bodyHtml: `<div class="gh-modal-loading">Đang tải Bảng vàng vinh danh...</div>`,
      footerHtml: `<button type="button" class="btn btn-primary" id="btnCloseGhLb">Đóng</button>`,
      onMount: (m) => {
        m.querySelector('#btnCloseGhLb')?.addEventListener('click', uiHelpers.closeModal);
      },
    });
    try {
      const data = await api.getStudyGameLeaderboard(gameId);
      const lb = Array.isArray(data.leaderboard) ? data.leaderboard : [];
      const top3 = Array.isArray(data.top3) ? data.top3 : [];
      const hasPart3 = Number(data.game?.counts?.short_answer || 0) > 0;
      const myM = data.myMetrics || null;
      const adminMode = isAdmin();

      let myBannerHtml = '';
      if (!adminMode && myM) {
        if (data.myRank) {
          myBannerHtml = `
            <div class="gh-my-lb-banner is-qual">
              <div>
                <strong>Hạng hiện tại của em: #${data.myRank}</strong>
                <span>Chính xác lần đầu: <b>${formatNumVN(myM.accuracyPct, 1)}%</b> · Tiến độ: <b>${myM.solvedCount}/${myM.totalQuestions} câu</b></span>
              </div>
              <div class="gh-my-lb-score">${formatNumVN(myM.honorScore, 1)}<span>/100</span></div>
            </div>
          `;
        } else {
          const miss = [];
          if (myM.p1?.total > 0 && myM.p1.solved < myM.p1.total) miss.push(`còn ${myM.p1.total - myM.p1.solved} câu Phần I`);
          if (myM.p2?.total > 0 && myM.p2.solved < myM.p2.total) miss.push(`còn ${myM.p2.total - myM.p2.solved} câu Phần II`);
          const missTxt = miss.length ? `Em ${miss.join(' và ')} để ghi danh Bảng vàng.` : 'Hoàn thành Phần I & II để ghi danh Bảng vàng.';
          myBannerHtml = `
            <div class="gh-my-lb-banner is-pending">
              <div>
                <strong>Chưa vào Bảng vàng</strong>
                <span>${escapeHtml(missTxt)}${myM.accuracyPct !== null ? ` Chính xác lần đầu hiện tại: <b>${formatNumVN(myM.accuracyPct, 1)}%</b>.` : ''}</span>
              </div>
              <div class="gh-my-lb-prog">${myM.solvedCount}/${myM.totalQuestions}</div>
            </div>
          `;
        }
      }

      const tableHtml =
        lb.length > 0
          ? `
        <div class="table-wrap gh-stats-table-wrap">
          <table class="gh-stats-table">
            <thead>
              <tr>
                <th style="width:52px;">Hạng</th>
                <th>Học sinh</th>
                <th>Tiến độ (P1 · P2${hasPart3 ? ' · P3' : ''})</th>
                <th>Chính xác lần đầu</th>
                <th style="text-align:right;">Điểm Bảng vàng</th>
              </tr>
            </thead>
            <tbody>
              ${lb
                .map((row) => {
                  const isMe = !adminMode && row.userId === currentUserId();
                  const accTone = row.accuracyPct >= 80 ? 'is-high' : row.accuracyPct >= 55 ? 'is-mid' : 'is-low';
                  const partBits = [];
                  if (row.p1?.total > 0) partBits.push(`P1 ${row.p1.solved}/${row.p1.total}`);
                  if (row.p2?.total > 0) partBits.push(`P2 ${row.p2.solved}/${row.p2.total}`);
                  if (row.p3?.total > 0) partBits.push(`P3 ${row.p3.solved}/${row.p3.total}`);
                  return `
                    <tr class="${isMe ? 'is-me-row' : ''}">
                      <td>${renderMedalBadge(row.rank)}</td>
                      <td>
                        <div class="gh-st-user">
                          ${renderAvatarMini(row.avatar, row.fullName)}
                          <div>
                            <div class="gh-st-name">${escapeHtml(row.fullName)}${isMe ? ' <span class="gh-me-tag">Em</span>' : ''}</div>
                            ${row.className ? `<div class="gh-st-cls">Lớp ${escapeHtml(row.className)}</div>` : ''}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div class="gh-st-prog-line">
                          <div class="gh-st-bar"><i style="width:${row.progressPct}%;"></i></div>
                          <strong>${row.solvedCount}/${row.totalQuestions}</strong>
                        </div>
                        <div class="gh-st-parts">${escapeHtml(partBits.join(' · '))}</div>
                      </td>
                      <td>
                        <span class="gh-acc-pill ${accTone}">${formatNumVN(row.accuracyPct, 1)}%</span>
                        <div class="gh-st-parts">${formatNumVN(row.firstEarned, 2)}/${formatNumVN(row.attemptedMax, 2)}đ</div>
                      </td>
                      <td style="text-align:right;">
                        <strong class="gh-honor-val">${formatNumVN(row.honorScore, 1)}</strong><span class="gh-honor-den">/100</span>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `
          : '';

      uiHelpers.openModal({
        title: `Bảng vàng — ${data.game?.title || cached?.title || ''}`,
        wide: true,
        bodyHtml: `
          <div class="gh-lb-modal-body">
            ${myBannerHtml}
            ${renderTop3PodiumHtml(top3)}
            ${tableHtml}
            ${renderFormulaNoteHtml(hasPart3)}
          </div>
        `,
        footerHtml: `<button type="button" class="btn btn-primary" id="btnCloseGhLb">Đóng</button>`,
        onMount: (m) => {
          m.querySelector('#btnCloseGhLb')?.addEventListener('click', uiHelpers.closeModal);
        },
      });
    } catch (err) {
      uiHelpers.closeModal();
      uiHelpers.showToast(err.message || 'Không tải được Bảng vàng.', 'error');
    }
  }

  async function openGameStatsModal(gameId) {
    const cached = state.games.find((x) => x.id === gameId);
    uiHelpers.openModal({
      title: `Thống kê HS — ${cached?.title || 'Kho game ôn tập'}`,
      xl: true,
      bodyHtml: `<div class="gh-modal-loading">Đang tổng hợp tiến độ và độ chính xác lần đầu của học sinh...</div>`,
      footerHtml: `<button type="button" class="btn btn-primary" id="btnCloseGhStats">Đóng</button>`,
      onMount: (m) => {
        m.querySelector('#btnCloseGhStats')?.addEventListener('click', uiHelpers.closeModal);
      },
    });
    try {
      const data = await api.getAdminStudyGameStats(gameId);
      const allStudents = Array.isArray(data.students) ? data.students : [];
      const classes = Array.isArray(data.classes) ? data.classes : [];
      const top3 = Array.isArray(data.top3) ? data.top3 : [];
      const sum = data.summary || {};
      const hasPart3 = Number(data.game?.counts?.short_answer || 0) > 0;

      const filterState = {
        cls: 'all',
        status: 'all', // 'all' | 'started' | 'qualified' | 'not_started'
        sort: 'honor', // 'honor' | 'accuracy' | 'progress' | 'name'
        q: '',
      };

      const renderFilteredRows = (modalEl) => {
        const qNorm = filterState.q.trim().toLowerCase();
        const rows = allStudents.filter((s) => {
          if (filterState.cls !== 'all' && s.className !== filterState.cls) return false;
          if (filterState.status === 'started' && !s.started) return false;
          if (filterState.status === 'qualified' && !s.qualified) return false;
          if (filterState.status === 'not_started' && s.started) return false;
          if (qNorm && !`${s.fullName} ${s.className} ${s.username}`.toLowerCase().includes(qNorm)) return false;
          return true;
        });

        rows.sort((a, b) => {
          if (filterState.sort === 'accuracy') {
            const aa = a.accuracyPct ?? -1;
            const bb = b.accuracyPct ?? -1;
            if (bb !== aa) return bb - aa;
            return b.progressPct - a.progressPct;
          }
          if (filterState.sort === 'progress') {
            if (b.progressPct !== a.progressPct) return b.progressPct - a.progressPct;
            return (b.accuracyPct ?? -1) - (a.accuracyPct ?? -1);
          }
          if (filterState.sort === 'name') {
            return a.fullName.localeCompare(b.fullName, 'vi');
          }
          // Default: 'honor'
          const ha = a.honorScore ?? -1;
          const hb = b.honorScore ?? -1;
          if (hb !== ha) return hb - ha;
          if (b.progressPct !== a.progressPct) return b.progressPct - a.progressPct;
          return (b.accuracyPct ?? -1) - (a.accuracyPct ?? -1);
        });

        const tbody = modalEl.querySelector('#ghStatsTbody');
        const countEl = modalEl.querySelector('#ghStatsRowCount');
        if (countEl) countEl.textContent = `${rows.length}/${allStudents.length} học sinh`;
        if (!tbody) return;
        if (rows.length === 0) {
          tbody.innerHTML = `<tr><td colspan="5" class="gh-stats-empty-cell">Không có học sinh nào khớp bộ lọc.</td></tr>`;
          return;
        }
        tbody.innerHTML = rows
          .map((s) => {
            const partBits = [];
            if (s.p1?.total > 0) partBits.push(`P1 ${s.p1.solved}/${s.p1.total}`);
            if (s.p2?.total > 0) partBits.push(`P2 ${s.p2.solved}/${s.p2.total}`);
            if (s.p3?.total > 0) partBits.push(`P3 ${s.p3.solved}/${s.p3.total}`);
            const accHtml =
              s.accuracyPct !== null
                ? `<span class="gh-acc-pill ${s.accuracyPct >= 80 ? 'is-high' : s.accuracyPct >= 55 ? 'is-mid' : 'is-low'}">${formatNumVN(s.accuracyPct, 1)}%</span>
                   <div class="gh-st-parts">${formatNumVN(s.firstEarned, 2)}/${formatNumVN(s.attemptedMax, 2)}đ</div>`
                : `<span class="gh-muted-tag">Chưa làm</span>`;
            const honorHtml = s.qualified
              ? `<strong class="gh-honor-val">${formatNumVN(s.honorScore, 1)}</strong><span class="gh-honor-den">/100</span>
                 <div class="gh-st-parts">${hasPart3 ? `Nền ${formatNumVN(s.p12BasePts, 1)} + TLN ${formatNumVN(s.p3BonusPts, 1)}` : 'Đủ ĐK Bảng vàng'}</div>`
              : s.started
                ? `<span class="gh-pending-tag">Chưa xong P1+P2</span>`
                : `<span class="gh-muted-tag">Chưa tham gia</span>`;
            return `
              <tr>
                <td>${renderMedalBadge(s.rank)}</td>
                <td>
                  <div class="gh-st-user">
                    ${renderAvatarMini(s.avatar, s.fullName)}
                    <div>
                      <div class="gh-st-name">${escapeHtml(s.fullName)}</div>
                      <div class="gh-st-cls">${s.className ? `Lớp ${escapeHtml(s.className)}` : escapeHtml(s.username)}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <div class="gh-st-prog-line">
                    <div class="gh-st-bar"><i style="width:${s.progressPct}%;"></i></div>
                    <strong>${s.solvedCount}/${s.totalQuestions} (${formatNumVN(s.progressPct, 0)}%)</strong>
                  </div>
                  <div class="gh-st-parts">${escapeHtml(partBits.join(' · '))}</div>
                </td>
                <td>${accHtml}</td>
                <td style="text-align:right;">${honorHtml}</td>
              </tr>
            `;
          })
          .join('');
      };

      uiHelpers.openModal({
        title: `Thống kê tiến độ & độ chính xác — ${data.game?.title || cached?.title || ''}`,
        xl: true,
        bodyHtml: `
          <div class="gh-stats-modal-body">
            <div class="gh-stats-kpis">
              <div class="gh-kpi-box">
                <span class="gh-kpi-lbl">HS tham gia</span>
                <strong class="gh-kpi-val">${sum.participantCount || 0}<span>/${sum.audienceCount || 0}</span></strong>
              </div>
              <div class="gh-kpi-box is-amber">
                <span class="gh-kpi-lbl">Đủ ĐK Bảng vàng</span>
                <strong class="gh-kpi-val">${sum.qualifiedCount || 0}</strong>
              </div>
              <div class="gh-kpi-box is-green">
                <span class="gh-kpi-lbl">Hoàn thành 100%</span>
                <strong class="gh-kpi-val">${sum.completedCount || 0}</strong>
              </div>
              <div class="gh-kpi-box is-blue">
                <span class="gh-kpi-lbl">Chính xác lần đầu TB</span>
                <strong class="gh-kpi-val">${sum.avgAccuracyPct !== null && sum.avgAccuracyPct !== undefined ? `${formatNumVN(sum.avgAccuracyPct, 1)}%` : '—'}</strong>
              </div>
            </div>

            <div class="gh-stats-sec-head">
              <strong>Bảng vàng Top 3</strong>
              <span>Yêu cầu hoàn thành Phần I &amp; II</span>
            </div>
            ${renderTop3PodiumHtml(top3)}

            <div class="gh-stats-toolbar">
              <input id="ghStatsSearch" class="input-control input-compact" type="search" placeholder="Tìm tên học sinh, lớp..." />
              <select id="ghStatsClass" class="input-control input-compact">
                <option value="all">Tất cả lớp</option>
                ${classes.map((c) => `<option value="${escapeAttr(c)}">Lớp ${escapeHtml(c)}</option>`).join('')}
              </select>
              <select id="ghStatsStatus" class="input-control input-compact">
                <option value="all">Tất cả trạng thái</option>
                <option value="started">Đã tham gia</option>
                <option value="qualified">Đủ ĐK Bảng vàng</option>
                <option value="not_started">Chưa làm</option>
              </select>
              <select id="ghStatsSort" class="input-control input-compact">
                <option value="honor">Sắp xếp: Điểm Bảng vàng</option>
                <option value="accuracy">Chính xác lần đầu cao</option>
                <option value="progress">Tiến độ làm bài</option>
                <option value="name">Tên A → Z</option>
              </select>
              <span class="gh-stats-count" id="ghStatsRowCount"></span>
            </div>

            <div class="table-wrap gh-stats-table-wrap">
              <table class="gh-stats-table">
                <thead>
                  <tr>
                    <th style="width:52px;">Hạng</th>
                    <th>Học sinh</th>
                    <th>Tiến độ làm bài</th>
                    <th>Chính xác lần đầu</th>
                    <th style="text-align:right;">Điểm Bảng vàng</th>
                  </tr>
                </thead>
                <tbody id="ghStatsTbody"></tbody>
              </table>
            </div>

            ${renderFormulaNoteHtml(hasPart3)}
          </div>
        `,
        footerHtml: `<button type="button" class="btn btn-primary" id="btnCloseGhStats">Đóng</button>`,
        onMount: (m) => {
          m.querySelector('#btnCloseGhStats')?.addEventListener('click', uiHelpers.closeModal);
          m.querySelector('#ghStatsSearch')?.addEventListener('input', (e) => {
            filterState.q = e.target.value;
            renderFilteredRows(m);
          });
          m.querySelector('#ghStatsClass')?.addEventListener('change', (e) => {
            filterState.cls = e.target.value;
            renderFilteredRows(m);
          });
          m.querySelector('#ghStatsStatus')?.addEventListener('change', (e) => {
            filterState.status = e.target.value;
            renderFilteredRows(m);
          });
          m.querySelector('#ghStatsSort')?.addEventListener('change', (e) => {
            filterState.sort = e.target.value;
            renderFilteredRows(m);
          });
          renderFilteredRows(m);
        },
      });
    } catch (err) {
      uiHelpers.closeModal();
      uiHelpers.showToast(err.message || 'Không tải được thống kê game.', 'error');
    }
  }

  function renderChampionshipTrophySvg(rank) {
    const pal =
      rank === 1
        ? {
            id: 'gold',
            bowlTop: '#fef9c3',
            bowlMid: '#fbbf24',
            bowlDeep: '#b45309',
            rim: '#fde047',
            handle: '#fcd34d',
            baseTop: '#d97706',
            baseBot: '#78350f',
            star: '#ffffff',
          }
        : rank === 2
          ? {
              id: 'silver',
              bowlTop: '#ffffff',
              bowlMid: '#cbd5e1',
              bowlDeep: '#64748b',
              rim: '#f1f5f9',
              handle: '#e2e8f0',
              baseTop: '#94a3b8',
              baseBot: '#334155',
              star: '#ffffff',
            }
          : {
              id: 'bronze',
              bowlTop: '#ffedd5',
              bowlMid: '#ea580c',
              bowlDeep: '#7c2d12',
              rim: '#fdba74',
              handle: '#fb923c',
              baseTop: '#c2410c',
              baseBot: '#431407',
              star: '#fff7ed',
            };
    const gid = `ghCupGrad_${pal.id}_${rank}`;
    return `
      <svg class="gh-trophy-svg is-rank-${rank}" viewBox="0 0 96 86" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="${gid}" x1="16" y1="8" x2="80" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="${pal.bowlTop}"/>
            <stop offset="48%" stop-color="${pal.bowlMid}"/>
            <stop offset="100%" stop-color="${pal.bowlDeep}"/>
          </linearGradient>
        </defs>
        <path d="M24 20 C11 20 10 38 22 43 C26 44.5 29 43 31 40" stroke="${pal.handle}" stroke-width="5.2" stroke-linecap="round" fill="none"/>
        <path d="M72 20 C85 20 86 38 74 43 C70 44.5 67 43 65 40" stroke="${pal.handle}" stroke-width="5.2" stroke-linecap="round" fill="none"/>
        <path d="M24 12 H72 V30 C72 47 61 57 48 57 C35 57 24 47 24 30 V12 Z" fill="url(#${gid})" stroke="${pal.rim}" stroke-width="1.8"/>
        <ellipse cx="48" cy="12" rx="24" ry="4.5" fill="${pal.bowlTop}" stroke="${pal.rim}" stroke-width="1.4"/>
        <path d="M32 18 C32 34 36 45 41 50" stroke="rgba(255,255,255,0.62)" stroke-width="3.2" stroke-linecap="round"/>
        <polygon points="48,23 50.6,29.5 57.5,30 52.2,34.4 53.9,41.2 48,37.4 42.1,41.2 43.8,34.4 38.5,30 45.4,29.5" fill="${pal.star}" fill-opacity="0.95"/>
        <rect x="43" y="56" width="10" height="11" rx="2" fill="url(#${gid})"/>
        <path d="M33 67 H63 L66 74 H30 L33 67 Z" fill="${pal.baseTop}" stroke="${pal.rim}" stroke-width="1.2"/>
        <rect x="26" y="74" width="44" height="8" rx="3" fill="${pal.baseBot}"/>
      </svg>
    `;
  }

  function renderPentagonCrestSvg(rank) {
    const pal =
      rank === 1
        ? { fill: '#d97706', top: '#fef08a', stroke: '#fef9c3' }
        : rank === 2
          ? { fill: '#64748b', top: '#f1f5f9', stroke: '#ffffff' }
          : { fill: '#9a3412', top: '#fdba74', stroke: '#ffedd5' };
    const gid = `ghPent_${rank}`;
    return `
      <div class="gh-pent-crest is-rank-${rank}">
        <svg viewBox="0 0 64 62" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id="${gid}" x1="12" y1="4" x2="52" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="${pal.top}"/>
              <stop offset="100%" stop-color="${pal.fill}"/>
            </linearGradient>
          </defs>
          <polygon points="32,3 60,23 49,57 15,57 4,23" fill="url(#${gid})" stroke="${pal.stroke}" stroke-width="2.6" stroke-linejoin="round"/>
        </svg>
        <span>${rank}</span>
      </div>
    `;
  }

  function renderCrownSvg() {
    return `
      <svg class="gh-crown-svg" viewBox="0 0 40 26" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M4 21 L2 7 L12 13 L20 3 L28 13 L38 7 L36 21 Z" fill="#fbbf24" stroke="#fef9c3" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="20" cy="3" r="2.2" fill="#fef9c3"/>
        <circle cx="2" cy="7" r="1.9" fill="#fef9c3"/>
        <circle cx="38" cy="7" r="1.9" fill="#fef9c3"/>
        <rect x="4" y="21" width="32" height="3.5" rx="1.6" fill="#d97706"/>
      </svg>
    `;
  }

  function resolveDefaultHofGameId() {
    if (state.hofGameId && state.games.some((g) => g.id === state.hofGameId)) {
      return state.hofGameId;
    }
    const withTop = state.games.find((g) => Array.isArray(g.top3) && g.top3.length > 0);
    return withTop?.id || state.games[0]?.id || '';
  }

  function top3Signature(list) {
    if (!Array.isArray(list)) return '';
    return list
      .map((x) => `${x.rank}:${x.userId}:${x.honorScore}:${x.accuracyPct}:${x.avatar || ''}`)
      .join('|');
  }

  async function ensureHofDataLoaded(gameId, { force = false } = {}) {
    if (!gameId) return;
    if (!force && state.hofCache[gameId]) return;
    const prevTop3 = state.hofCache[gameId]?.top3 || state.games.find((g) => g.id === gameId)?.top3 || [];
    const prevSig = top3Signature(prevTop3);
    state.hofLoading = true;
    try {
      const data = await api.getStudyGameLeaderboard(gameId);
      state.hofCache[gameId] = data;
      // Sync top3 back onto state.games summary if changed
      const gm = state.games.find((g) => g.id === gameId);
      if (gm && Array.isArray(data.top3)) gm.top3 = data.top3;
      if (state.activeSubTab === 'hof' && state.hofGameId === gameId) {
        const nextSig = top3Signature(data.top3 || []);
        // Re-render stage ONLY if top3 actually changed; otherwise update only details below to prevent flicker/re-bounce
        updateHofViewInPlace({ updateStage: nextSig !== prevSig });
      }
    } catch (err) {
      uiHelpers.showToast(err.message || 'Không tải được dữ liệu Bảng vàng.', 'error');
    } finally {
      state.hofLoading = false;
    }
  }

  function openHallOfFameTab(gameId = '') {
    const wasHof = state.activeSubTab === 'hof';
    state.activeSubTab = 'hof';
    state.hofPickerOpen = false;
    state.hofGameId = gameId || resolveDefaultHofGameId();
    if (rootEl?.querySelector('#ghSubTabs') && !state.editingGame && !state.reviewingGame) {
      syncSubTabUiInPlace({ forceHofStage: !wasHof || Boolean(gameId) });
    } else {
      render();
    }
    if (state.hofGameId) {
      ensureHofDataLoaded(state.hofGameId, { force: true });
    }
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {}
  }

  function renderHofPickerHtml() {
    const games = state.games || [];
    if (games.length === 0) return '';
    const activeId = resolveDefaultHofGameId();
    if (activeId !== state.hofGameId) state.hofGameId = activeId;
    const activeGame = games.find((g) => g.id === activeId) || games[0];
    const activeTitle = activeGame?.title || getShellById(activeGame?.shellId).defaultTitle;
    const activeMeta = [activeGame?.grade, activeGame?.chapter].filter(Boolean).join(' · ');
    const activeLive = Array.isArray(activeGame?.top3) && activeGame.top3.length > 0;

    return `
      <div class="gh-hof-picker ${state.hofPickerOpen ? 'is-open' : ''}" id="ghHofPicker">
        <button type="button" class="gh-hof-picker-btn" id="ghHofPickerBtn" aria-haspopup="listbox" aria-expanded="${state.hofPickerOpen ? 'true' : 'false'}">
          <span class="gh-hgp-dot is-live" aria-hidden="true"></span>
          <span class="gh-hof-picker-txt">
            <strong>${escapeHtml(activeTitle)}</strong>
            ${activeMeta ? `<span>${escapeHtml(activeMeta)}</span>` : ''}
          </span>
          <svg class="gh-hof-picker-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
        <div class="gh-hof-picker-menu" id="ghHofPickerMenu" role="listbox" aria-label="Chọn game xem Bảng vàng">
          ${games
            .map((g, idx) => {
              const isSel = g.id === activeId;
              const rankedCount = Array.isArray(g.top3) ? g.top3.length : 0;
              const shortMeta = [g.grade, g.chapter].filter(Boolean).join(' · ');
              return `
                <button type="button" class="gh-hof-opt ${isSel ? 'is-selected' : ''}" style="--i:${idx}" role="option" aria-selected="${isSel ? 'true' : 'false'}" data-hof-pick-game="${escapeAttr(g.id)}">
                  <span class="gh-hgp-dot is-live" aria-hidden="true"></span>
                  <span class="gh-hof-opt-txt">
                    <strong>${escapeHtml(g.title || getShellById(g.shellId).defaultTitle)}</strong>
                    ${shortMeta ? `<span>${escapeHtml(shortMeta)}</span>` : ''}
                  </span>
                  ${
                    rankedCount > 0
                      ? `<span class="gh-hof-opt-badge is-live">Top ${rankedCount}</span>`
                      : ''
                  }
                  ${
                    isSel
                      ? `<svg class="gh-hof-opt-check" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`
                      : ''
                  }
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  function renderHofStageSectionHtml(activeGame, top3) {
    const labelText = [activeGame?.grade, activeGame?.chapter].filter(Boolean).join(' · ');
    const sparklesHtml = Array.from({ length: 16 }, (_, i) => {
      const left = 5 + ((i * 6.3) % 90);
      const delay = ((i * 0.42) % 4.6).toFixed(2);
      const dur = (3.4 + (i % 4) * 0.8).toFixed(2);
      const size = i % 3 === 0 ? 7 : i % 3 === 1 ? 5 : 4;
      const isGold = i % 2 === 0;
      return `<span class="gh-stage-sparkle ${isGold ? 'is-gold' : 'is-ice'}" style="left:${left.toFixed(1)}%;width:${size}px;height:${size}px;animation-delay:${delay}s;animation-duration:${dur}s;" aria-hidden="true"></span>`;
    }).join('');

    const slots = [
      { rank: 2, entry: top3.find((x) => x.rank === 2) || null },
      { rank: 1, entry: top3.find((x) => x.rank === 1) || null },
      { rank: 3, entry: top3.find((x) => x.rank === 3) || null },
    ];

    const stageBodyHtml =
      top3.length === 0
        ? `
          <div class="gh-stage-empty">
            <div class="gh-stage-empty-cup">${renderChampionshipTrophySvg(1)}</div>
            <h3>Chưa có nhà vô địch cho game này</h3>
            <p>Hãy hoàn thành hết <strong>Phần I &amp; Phần II</strong> để trở thành người đầu tiên bước lên bục vinh quang!</p>
          </div>
        `
        : `
          <div class="gh-stage-podium" data-stage-game="${escapeAttr(activeGame.id)}">
            ${slots
              .map(({ rank, entry }) => {
                if (!entry) {
                  return `
                    <div class="gh-pillar-slot is-rank-${rank} is-vacant">
                      <div class="gh-winner-crown-wrap">
                        <div class="gh-vacant-cup">${renderChampionshipTrophySvg(rank)}</div>
                        <div class="gh-vacant-lbl">Đang chờ Top ${rank}</div>
                      </div>
                      <div class="gh-pillar-col is-rank-${rank}">
                        ${renderPentagonCrestSvg(rank)}
                        <div class="gh-pillar-vacant-txt">Chưa có HS</div>
                      </div>
                    </div>
                  `;
                }
                return `
                  <div class="gh-pillar-slot is-rank-${rank}">
                    <div class="gh-winner-crown-wrap">
                      <div class="gh-winner-hero is-rank-${rank}">
                        <div class="gh-winner-avatar-bob is-rank-${rank}">
                          ${rank === 1 ? `<div class="gh-crown-drop">${renderCrownSvg()}</div>` : ''}
                          <div class="gh-winner-av-ring is-rank-${rank}">
                            ${rank === 1 ? '<span class="gh-winner-aura" aria-hidden="true"></span><span class="gh-winner-orbit" aria-hidden="true"><i></i><i></i></span>' : '<span class="gh-winner-ring-glow" aria-hidden="true"></span>'}
                            ${renderAvatarMini(entry.avatar, entry.fullName)}
                          </div>
                        </div>
                        <div class="gh-winner-name">${escapeHtml(entry.fullName)}</div>
                        ${entry.className ? `<div class="gh-winner-cls">Lớp ${escapeHtml(entry.className)}</div>` : ''}
                      </div>
                      <div class="gh-winner-cup-stand is-rank-${rank}">
                        <span class="gh-cup-burst is-rank-${rank}" aria-hidden="true"></span>
                        <span class="gh-cup-glow is-rank-${rank}" aria-hidden="true"></span>
                        <div class="gh-cup-live is-rank-${rank}">
                          <div class="gh-cup-glint-wrap is-rank-${rank}">
                            ${renderChampionshipTrophySvg(rank)}
                          </div>
                          ${
                            rank === 1
                              ? `<span class="gh-cup-star s1" aria-hidden="true">✦</span>
                                 <span class="gh-cup-star s2" aria-hidden="true">✦</span>
                                 <span class="gh-cup-star s3" aria-hidden="true">✧</span>`
                              : `<span class="gh-cup-star s1" aria-hidden="true">✧</span>`
                          }
                        </div>
                      </div>
                    </div>
                    <div class="gh-pillar-col is-rank-${rank}">
                      <span class="gh-pillar-sheen" aria-hidden="true"></span>
                      ${renderPentagonCrestSvg(rank)}
                      <div class="gh-pillar-score">${formatNumVN(entry.honorScore, 1)}<span>/100</span></div>
                      <div class="gh-pillar-acc">Chính xác <strong>${formatNumVN(entry.accuracyPct, 1)}%</strong></div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `;

    return `
      <section class="gh-hof-stage" id="ghHofStage">
        <div class="gh-stage-beam is-left" aria-hidden="true"></div>
        <div class="gh-stage-beam is-right" aria-hidden="true"></div>
        <div class="gh-stage-floor-glow" aria-hidden="true"></div>
        <div class="gh-stage-sparkles" aria-hidden="true">${sparklesHtml}</div>

        <div class="gh-stage-banner">
          <span class="gh-stage-eyebrow">${escapeHtml(labelText || 'KHO GAME ÔN TẬP')}</span>
          <h2 class="gh-stage-title">${escapeHtml(activeGame?.title || 'BẢNG VÀNG VINH DANH')}</h2>
        </div>

        ${stageBodyHtml}
      </section>
    `;
  }

  function renderHofDetailsHtml(activeId, activeGame, data, adminMode) {
    const lb = data && Array.isArray(data.leaderboard) ? data.leaderboard : [];
    const allStudents = adminMode && data && Array.isArray(data.students) ? data.students : null;
    const rows = adminMode ? (allStudents || lb) : lb.slice(0, 3);
    const hasPart3 = Number(data?.game?.counts?.short_answer ?? activeGame?.counts?.short_answer ?? 0) > 0;
    const myM = data?.myMetrics || null;

    let myBannerHtml = '';
    if (!adminMode && myM) {
      if (data?.myRank) {
        myBannerHtml = `
          <div class="gh-my-lb-banner is-qual">
            <div>
              <strong>Hạng hiện tại của em: #${data.myRank}</strong>
              <span>Chính xác lần đầu: <b>${formatNumVN(myM.accuracyPct, 1)}%</b> · Tiến độ: <b>${formatNumVN(myM.progressPct, 0)}%</b></span>
            </div>
            <div class="gh-my-lb-score">${formatNumVN(myM.honorScore, 1)}<span>/100</span></div>
          </div>
        `;
      } else {
        const miss = [];
        if (myM.p1?.total > 0 && myM.p1.solved < myM.p1.total) miss.push(`còn ${myM.p1.total - myM.p1.solved} câu Phần I`);
        if (myM.p2?.total > 0 && myM.p2.solved < myM.p2.total) miss.push(`còn ${myM.p2.total - myM.p2.solved} câu Phần II`);
        const missTxt = miss.length ? `Em ${miss.join(' và ')} để ghi danh Bảng vàng.` : 'Hoàn thành Phần I & II để ghi danh Bảng vàng.';
        myBannerHtml = `
          <div class="gh-my-lb-banner is-pending">
            <div>
              <strong>Chưa vào Bảng vàng game này</strong>
              <span>${escapeHtml(missTxt)}${myM.accuracyPct !== null ? ` Chính xác lần đầu hiện tại: <b>${formatNumVN(myM.accuracyPct, 1)}%</b>.` : ''}</span>
            </div>
            <div class="gh-my-lb-prog">${formatNumVN(myM.progressPct, 0)}%</div>
          </div>
        `;
      }
    }

    const fullTableHtml =
      rows.length > 0
        ? `
      <div class="gh-hof-table-card">
        <div class="gh-hof-table-head">
          <strong>${adminMode ? 'Bảng xếp hạng chi tiết' : 'Top 3 Bảng vàng'}</strong>
        </div>
        <div class="table-wrap gh-stats-table-wrap">
          <table class="gh-stats-table">
            <thead>
              <tr>
                <th style="width:54px;">Hạng</th>
                <th>Học sinh</th>
                <th>${adminMode ? `Tiến độ (P1 · P2${hasPart3 ? ' · P3' : ''})` : 'Tiến độ'}</th>
                <th>Chính xác lần đầu</th>
                <th style="text-align:right;">Điểm Bảng vàng</th>
              </tr>
            </thead>
            <tbody>
              ${rows
                .map((row) => {
                  const isMe = !adminMode && row.userId === currentUserId();
                  const hasAcc = row.accuracyPct !== null && row.accuracyPct !== undefined;
                  const accTone = hasAcc ? (row.accuracyPct >= 80 ? 'is-high' : row.accuracyPct >= 55 ? 'is-mid' : 'is-low') : '';
                  const partBits = [];
                  if (adminMode) {
                    if (row.p1?.total > 0) partBits.push(`P1 ${row.p1.solved}/${row.p1.total}`);
                    if (row.p2?.total > 0) partBits.push(`P2 ${row.p2.solved}/${row.p2.total}`);
                    if (row.p3?.total > 0) partBits.push(`P3 ${row.p3.solved}/${row.p3.total}`);
                  }
                  const isQual = row.qualified !== undefined ? Boolean(row.qualified) : row.honorScore !== null && row.honorScore !== undefined;
                  const accCellHtml = hasAcc
                    ? `<span class="gh-acc-pill ${accTone}">${formatNumVN(row.accuracyPct, 1)}%</span>
                       ${adminMode ? `<div class="gh-st-parts">${formatNumVN(row.firstEarned, 2)}/${formatNumVN(row.attemptedMax, 2)}đ</div>` : ''}`
                    : `<span class="gh-muted-tag">Chưa làm</span>`;
                  const honorCellHtml = isQual
                    ? `<strong class="gh-honor-val">${formatNumVN(row.honorScore, 1)}</strong><span class="gh-honor-den">/100</span>
                       ${adminMode && hasPart3 ? `<div class="gh-st-parts">Nền ${formatNumVN(row.p12BasePts, 1)} + TLN ${formatNumVN(row.p3BonusPts, 1)}</div>` : ''}`
                    : row.started
                      ? `<span class="gh-pending-tag">Chưa xong P1+P2</span>`
                      : `<span class="gh-muted-tag">Chưa tham gia</span>`;
                  return `
                    <tr class="${isMe ? 'is-me-row' : ''}">
                      <td>${renderMedalBadge(row.rank)}</td>
                      <td>
                        <div class="gh-st-user">
                          ${renderAvatarMini(row.avatar, row.fullName)}
                          <div>
                            <div class="gh-st-name">${escapeHtml(row.fullName)}${isMe ? ' <span class="gh-me-tag">Em</span>' : ''}</div>
                            ${row.className ? `<div class="gh-st-cls">Lớp ${escapeHtml(row.className)}</div>` : row.username ? `<div class="gh-st-cls">@${escapeHtml(row.username)}</div>` : ''}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div class="gh-st-prog-line">
                          <div class="gh-st-bar"><i style="width:${row.progressPct}%;"></i></div>
                          <strong>${adminMode ? `${row.solvedCount}/${row.totalQuestions} (${formatNumVN(row.progressPct, 0)}%)` : `${formatNumVN(row.progressPct, 0)}%`}</strong>
                        </div>
                        ${adminMode && partBits.length ? `<div class="gh-st-parts">${escapeHtml(partBits.join(' · '))}</div>` : ''}
                      </td>
                      <td>${accCellHtml}</td>
                      <td style="text-align:right;">${honorCellHtml}</td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `
        : '';

    return `
      ${myBannerHtml}
      ${fullTableHtml}
      ${renderFormulaNoteHtml(hasPart3)}
    `;
  }

  function renderHallOfFameSubTab(adminMode) {
    const games = state.games || [];
    if (games.length === 0) {
      return `<div class="gh-empty"><h3>Chưa có game ôn tập nào</h3><p>Khi có bài tập game, Bảng vàng vinh danh theo từng chương sẽ hiển thị tại đây.</p></div>`;
    }
    const activeId = resolveDefaultHofGameId();
    if (activeId !== state.hofGameId) state.hofGameId = activeId;
    const activeGame = games.find((g) => g.id === activeId) || games[0];
    const data = state.hofCache[activeId] || null;
    const top3 = data ? (Array.isArray(data.top3) ? data.top3 : []) : Array.isArray(activeGame?.top3) ? activeGame.top3 : [];

    return `
      <div class="gh-hof-page" id="ghHofPage">
        <div id="ghHofStageSlot">${renderHofStageSectionHtml(activeGame, top3)}</div>
        <div id="ghHofDetailsSlot" class="gh-hof-details">${renderHofDetailsHtml(activeId, activeGame, data, adminMode)}</div>
      </div>
    `;
  }

  function updateHofViewInPlace({ updateStage = true } = {}) {
    const adminMode = isAdmin();
    const games = state.games || [];
    if (!rootEl || games.length === 0) return;
    const activeId = resolveDefaultHofGameId();
    if (activeId !== state.hofGameId) state.hofGameId = activeId;
    const activeGame = games.find((g) => g.id === activeId) || games[0];
    const data = state.hofCache[activeId] || null;
    const top3 = data ? (Array.isArray(data.top3) ? data.top3 : []) : Array.isArray(activeGame?.top3) ? activeGame.top3 : [];

    const pickerSlot = rootEl.querySelector('#ghHofPickerSlot');
    if (pickerSlot) {
      pickerSlot.innerHTML = renderHofPickerHtml();
      bindHofPickerEvents(pickerSlot);
    }

    const stageSlot = rootEl.querySelector('#ghHofStageSlot');
    const detailsSlot = rootEl.querySelector('#ghHofDetailsSlot');
    if (!stageSlot || !detailsSlot) {
      const bodySlot = rootEl.querySelector('#ghMainBody');
      if (bodySlot) {
        bodySlot.innerHTML = renderHallOfFameSubTab(adminMode);
        bindMainBodyEvents(bodySlot);
      }
      return;
    }

    if (updateStage) {
      stageSlot.innerHTML = renderHofStageSectionHtml(activeGame, top3);
    }
    detailsSlot.innerHTML = renderHofDetailsHtml(activeId, activeGame, data, adminMode);
    bindMainBodyEvents(detailsSlot);
  }

  let subTabsJelly = null;
  let skyGardenCtrl = null;
  let prevSubTabBeforeGarden = 'games';
  function getSkyGardenCtrl() {
    if (!skyGardenCtrl) {
      skyGardenCtrl = createSkyGardenController({
        uiHelpers,
        getUser,
        onExit: () => {
          state.activeSubTab = prevSubTabBeforeGarden === 'hof' ? 'hof' : 'games';
          state.hofPickerOpen = false;
          syncSubTabUiInPlace({ forceHofStage: false });
          if (state.activeSubTab === 'hof' && state.hofGameId) {
            ensureHofDataLoaded(state.hofGameId, { force: true });
          }
        },
      });
    }
    return skyGardenCtrl;
  }

  function openSkyGardenFullscreen() {
    if (state.activeSubTab === 'hof' || state.activeSubTab === 'games') {
      prevSubTabBeforeGarden = state.activeSubTab;
    }
    state.hofPickerOpen = false;
    closeHofPicker();
    getSkyGardenCtrl().mount();
  }

  function syncSubTabUiInPlace({ forceHofStage = true } = {}) {
    if (!rootEl) return;
    const adminMode = isAdmin();
    const isHof = state.activeSubTab === 'hof';

    // Update active state on #ghSubTabs WITHOUT recreating the DOM so attachJellyTabs slides smoothly with zero flash
    rootEl.querySelectorAll('#ghSubTabs .gh-subtab').forEach((btn) => {
      const tab = btn.getAttribute('data-gh-subtab');
      const active = tab === state.activeSubTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    subTabsJelly?.sync(false);

    const pickerSlot = rootEl.querySelector('#ghHofPickerSlot');
    if (pickerSlot) {
      pickerSlot.innerHTML = isHof ? renderHofPickerHtml() : '';
      pickerSlot.classList.toggle('hidden', !isHof);
      if (isHof) bindHofPickerEvents(pickerSlot);
    }

    const bodySlot = rootEl.querySelector('#ghMainBody');
    if (bodySlot) {
      if (isHof) {
        if (forceHofStage || !bodySlot.querySelector('#ghHofPage')) {
          bodySlot.innerHTML = renderHallOfFameSubTab(adminMode);
          bindMainBodyEvents(bodySlot);
        } else {
          updateHofViewInPlace({ updateStage: false });
        }
      } else {
        bodySlot.innerHTML = renderGamesListBodyHtml(adminMode);
        bindMainBodyEvents(bodySlot);
      }
    }
  }

  function renderAssignmentCard(game, adminMode) {
    const shell = getShellById(game.shellId);
    const label = composeDisplayLabel(game);
    const title = game.title || shell.defaultTitle;
    const c = game.counts || { mcq: 0, true_false: 0, short_answer: 0, total: 0 };
    const partsText = [
      c.mcq ? `${c.mcq} ABCD` : '',
      c.true_false ? `${c.true_false} Đ/S` : '',
      c.short_answer ? `${c.short_answer} TLN` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    const dlStatus = getDeadlineStatus(game.dueAt, game.openAt);
    const stuProg = !adminMode ? readStudentGameProgress(game, currentUserId()) : null;
    const stuPct = stuProg ? stuProg.pct : 0;
    const stuUnlocked = stuProg ? stuProg.unlockedCount : 0;

    const vis = normalizeVisibility(game);
    const hasAnyAudience = vis.grades.length > 0 || vis.classes.length > 0;
    const isOnline = hasAnyAudience && !dlStatus.expired && !dlStatus.notOpen;

    let bannerOverlayHtml = '';
    if (adminMode) {
      const onlineTitle = isOnline
        ? `Đang hiển thị: ${formatScopeBadge(game)}`
        : !hasAnyAudience
          ? 'Đang ẩn (Chưa mở lớp nào)'
          : dlStatus.expired
            ? 'Đã hết hạn'
            : dlStatus.label;
      bannerOverlayHtml = `
        <span class="gh-shell-badge">${escapeHtml(shell.name)}</span>
        <span class="gh-online-badge ${isOnline ? 'is-on' : 'is-off'}" title="${escapeAttr(onlineTitle)}" aria-label="${escapeAttr(onlineTitle)}">
          <span class="gh-online-dot"></span>
        </span>
      `;
    } else {
      const pctCls = stuPct >= 100 ? 'is-done' : stuPct > 0 ? 'is-progress' : 'is-zero';
      bannerOverlayHtml = `
        <span class="gh-pct-badge ${pctCls}">${stuPct}%</span>
        <div class="gh-stu-prog-track" aria-hidden="true">
          <div class="gh-stu-prog-fill ${pctCls}" style="width:${stuPct}%"></div>
        </div>
      `;
    }

    const scheduleParts = [];
    if (game.openAt) scheduleParts.push(`Mở: ${formatDateTimeVN(game.openAt)}`);
    if (game.dueAt) scheduleParts.push(`Đóng: ${formatDateTimeVN(game.dueAt)}`);
    const scheduleLine = scheduleParts.length ? `<div class="gh-card-sched">${escapeHtml(scheduleParts.join(' · '))}</div>` : '';

    return `
      <article class="gh-card is-${shell.tone}">
        <div class="gh-card-banner">
          ${shell.thumbSvg()}
          ${bannerOverlayHtml}
        </div>
        <div class="gh-card-body">
          ${label ? `<div class="gh-card-label">${escapeHtml(label)}</div>` : ''}
          <h3 class="gh-card-title">${escapeHtml(title)}</h3>
          ${game.subtitle ? `<p class="gh-card-sub">${escapeHtml(game.subtitle)}</p>` : ''}
          ${scheduleLine}

          ${
            adminMode
              ? `<div class="gh-card-meta">
                  <span>${escapeHtml(partsText || `${c.total} câu`)}</span>
                  <span class="gh-dot">·</span>
                  <span>${game.maxPoints || 0} điểm</span>
                  <span class="gh-dot">·</span>
                  <span>Đạt từ ${Number.isFinite(Number(game.passRate)) ? game.passRate : 70}%</span>
                </div>`
              : ''
          }
          ${renderCardHofStripHtml(game)}
        </div>
        <div class="gh-card-foot ${adminMode ? 'is-icon-bar' : 'is-stu-bar'}">
          ${
            adminMode
              ? `<button type="button" class="gh-icon-act is-play" data-play-game="${escapeAttr(game.id)}" title="Chơi thử (GV)" aria-label="Chơi thử (GV)">
                   <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                 </button>
                 <button type="button" class="gh-icon-act is-edit" data-edit-game="${escapeAttr(game.id)}" title="Chỉnh sửa nội dung & câu hỏi" aria-label="Chỉnh sửa nội dung và câu hỏi">
                   <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                 </button>
                 <button type="button" class="gh-icon-act is-stats" data-stats-game="${escapeAttr(game.id)}" title="Thống kê tiến độ & độ chính xác HS" aria-label="Thống kê tiến độ và độ chính xác học sinh">
                   <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                 </button>
                 <button type="button" class="gh-icon-act is-vis" data-config-vis="${escapeAttr(game.id)}" title="Hiển thị theo Lớp / Khối" aria-label="Hiển thị theo Lớp hoặc Khối">
                   <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                 </button>`
              : `<button type="button" class="btn gh-stu-btn ${dlStatus.expired ? 'is-disabled' : stuProg?.completed || stuPct >= 100 ? 'is-replay' : stuProg?.started || stuPct > 0 ? 'is-resume' : 'is-start'}" data-play-game="${escapeAttr(game.id)}" ${dlStatus.expired ? 'disabled' : ''}>
                  ${dlStatus.expired ? 'Bài tập đã hết hạn' : stuProg?.completed || stuPct >= 100 ? 'Chơi lại ôn tập' : stuProg?.started || stuPct > 0 ? 'Tiếp tục làm bài' : 'Bắt đầu chơi'}
                </button>
                <button type="button" class="gh-stu-rev-btn ${stuUnlocked > 0 ? 'is-ready' : 'is-locked'}" data-review-game="${escapeAttr(game.id)}" title="${stuUnlocked > 0 ? `Xem lại ${stuUnlocked}/${stuProg?.total || c.total} câu đã mở khóa` : 'Hoàn thành ít nhất 1 câu để mở khóa xem lại lời giải'}" aria-label="Xem lại câu hỏi">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                  <span>Xem lại</span>
                </button>`
          }
        </div>
      </article>
    `;
  }

  function renderShellCatalog() {
    return `
      <div class="gh-shells-grid">
        ${GAME_SHELLS.map(
          (sh) => `
          <article class="gh-shell-card is-${sh.tone}">
            <div class="gh-shell-hero">
              ${sh.thumbSvg()}
              <span class="gh-shell-code">${sh.code}</span>
            </div>
            <div class="gh-shell-body">
              <h3 class="gh-shell-name">${escapeHtml(sh.name)}</h3>
              <p class="gh-shell-tag">${escapeHtml(sh.tagline)}</p>
              <div class="gh-shell-cap">
                <span>Sức chứa khuyến nghị:</span>
                <strong>${escapeHtml(sh.limits.summary)}</strong>
              </div>
            </div>
            <div class="gh-shell-foot">
              <button type="button" class="btn btn-secondary btn-sm" data-demo-shell="${sh.id}">Xem minh họa (GV)</button>
              <button type="button" class="btn btn-primary btn-sm" data-create-from-shell="${sh.id}">Tạo bài tập từ vỏ này</button>
            </div>
          </article>
        `
        ).join('')}
      </div>
    `;
  }

  function renderGamesListBodyHtml(adminMode) {
    const filtered = getFilteredGames();

    const filterBarHtml = `
      <div class="gh-toolbar">
        <div class="gh-filters">
          ${
            adminMode
              ? `<select id="ghFilterGrade" class="input-control gh-select-sm">
                  <option value="all" ${state.filterGrade === 'all' ? 'selected' : ''}>Tất cả khối (${state.games.length})</option>
                  <option value="12" ${state.filterGrade === '12' ? 'selected' : ''}>Toán 12</option>
                  <option value="11" ${state.filterGrade === '11' ? 'selected' : ''}>Toán 11</option>
                  <option value="10" ${state.filterGrade === '10' ? 'selected' : ''}>Toán 10</option>
                </select>`
              : ''
          }
          <input id="ghSearchInp" class="input-control gh-search-sm" type="search" value="${escapeAttr(state.searchQuery)}" placeholder="Tìm theo chương, chủ đề..." />
        </div>
      </div>
    `;

    let mainContent = '';
    if (state.loading && !state.loadedOnce) {
      mainContent = `<div class="gh-empty">Đang tải Kho game...</div>`;
    } else if (filtered.length === 0) {
      mainContent = adminMode
        ? `<div class="gh-empty">
            <h3>Chưa có game nào${state.games.length > 0 ? ' khớp bộ lọc' : ''}</h3>
            <p>${
              state.games.length > 0
                ? 'Hãy thử xóa từ khóa hoặc chuyển bộ lọc khối lớp.'
                : 'Chưa có game nào được nạp trong Kho game.'
            }</p>
          </div>`
        : `<div class="gh-empty">
            <h3>Chưa có game ôn tập nào đang mở</h3>
            <p>Khi giáo viên bật hiển thị game theo chương cho lớp của em, game sẽ hiện ngay tại đây.</p>
          </div>`;
    } else {
      mainContent = `<div class="gh-cards-grid">${filtered.map((g) => renderAssignmentCard(g, adminMode)).join('')}</div>`;
    }

    return `${filterBarHtml}${mainContent}`;
  }

  function render() {
    if (!rootEl) return;
    const adminMode = isAdmin();
    if (adminMode && state.editingGame) {
      renderGameEditor();
      return;
    }
    if (state.reviewingGame) {
      renderGameReview();
      return;
    }

    const isHof = state.activeSubTab === 'hof';
    const isGames = !isHof;
    const subTabsHtml = `
      <div class="gh-subtabs-row" id="ghSubTabsRow">
        <div class="gh-subtabs" id="ghSubTabs" role="tablist">
          <button type="button" class="gh-subtab ${isGames ? 'active' : ''}" data-gh-subtab="games" role="tab" aria-selected="${isGames}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/>
              <rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>
            </svg>
            <span><span class="gh-subtab-full">Danh sách game</span><span class="gh-subtab-short">Danh sách</span></span>
          </button>
          <button type="button" class="gh-subtab ${isHof ? 'active' : ''}" data-gh-subtab="hof" role="tab" aria-selected="${isHof}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
              <path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
              <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
              <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
            </svg>
            <span><span class="gh-subtab-full">Bảng vàng vinh danh</span><span class="gh-subtab-short">Bảng vàng</span></span>
          </button>
          <button type="button" class="gh-subtab" data-gh-subtab="garden" role="tab" aria-selected="false">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>
              <path d="M12 13v-4"/><path d="M9.5 11.5 12 9l2.5 2.5"/>
            </svg>
            <span><span class="gh-subtab-full">Khu vườn trên mây</span><span class="gh-subtab-short">Khu vườn</span></span>
          </button>
        </div>
        <div class="gh-hof-picker-slot ${isHof ? '' : 'hidden'}" id="ghHofPickerSlot">
          ${isHof ? renderHofPickerHtml() : ''}
        </div>
      </div>
    `;

    rootEl.innerHTML = `
      <div class="gh-page">
        <header class="gh-header">
          <div>
            <h1 class="gh-title">Kho game ôn tập</h1>
            ${
              adminMode
                ? ''
                : '<p class="gh-desc">Chọn game theo chương bên dưới để ôn luyện. Hệ thống tự động lưu tiến độ từng câu.</p>'
            }
          </div>
          ${
            adminMode
              ? `<div class="gh-header-right">
                  <button type="button" class="gh-icon-act is-vis gh-header-vis-btn" data-act="open-vis-matrix" title="Hiển thị theo Lớp / Khối" aria-label="Hiển thị theo Lớp hoặc Khối">
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  </button>
                </div>`
              : ''
          }
        </header>

        ${subTabsHtml}
        <div id="ghMainBody">
          ${isHof ? renderHallOfFameSubTab(adminMode) : renderGamesListBodyHtml(adminMode)}
        </div>
      </div>
    `;

    bindEvents();
  }

  function closeHofPicker() {
    if (!state.hofPickerOpen) return;
    state.hofPickerOpen = false;
    const pk = rootEl?.querySelector('#ghHofPicker');
    if (pk) {
      pk.classList.remove('is-open');
      pk.querySelector('#ghHofPickerBtn')?.setAttribute('aria-expanded', 'false');
    }
  }

  function bindHofPickerEvents(scopeEl) {
    if (!scopeEl) return;
    const pk = scopeEl.querySelector('#ghHofPicker');
    const btn = scopeEl.querySelector('#ghHofPickerBtn');
    btn?.addEventListener('click', (e) => {
      e.stopPropagation();
      state.hofPickerOpen = !state.hofPickerOpen;
      pk?.classList.toggle('is-open', state.hofPickerOpen);
      btn.setAttribute('aria-expanded', state.hofPickerOpen ? 'true' : 'false');
    });

    scopeEl.querySelectorAll('[data-hof-pick-game]').forEach((opt) => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        const gid = opt.getAttribute('data-hof-pick-game');
        state.hofPickerOpen = false;
        pk?.classList.remove('is-open');
        btn?.setAttribute('aria-expanded', 'false');
        if (!gid || gid === state.hofGameId) return;
        state.hofGameId = gid;
        // Update ONLY picker + Hall of Fame body — NEVER touch #ghSubTabs (zero flicker!)
        updateHofViewInPlace({ updateStage: true });
        ensureHofDataLoaded(gid, { force: true });
      });
    });
  }

  function bindMainBodyEvents(scopeEl) {
    if (!scopeEl) return;
    scopeEl.querySelectorAll('[data-play-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = state.games.find((x) => x.id === btn.getAttribute('data-play-game'));
        if (g) launchAssignment(g);
      });
    });

    scopeEl.querySelectorAll('[data-review-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openGameReview(btn.getAttribute('data-review-game'));
      });
    });

    scopeEl.querySelectorAll('[data-edit-game]').forEach((btn) => {
      btn.addEventListener('click', () => openGameEditor(btn.getAttribute('data-edit-game')));
    });

    scopeEl.querySelectorAll('[data-stats-game]').forEach((btn) => {
      btn.addEventListener('click', () => openGameStatsModal(btn.getAttribute('data-stats-game')));
    });

    scopeEl.querySelectorAll('[data-leaderboard-game]').forEach((el) => {
      el.addEventListener('click', () => openHallOfFameTab(el.getAttribute('data-leaderboard-game')));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openHallOfFameTab(el.getAttribute('data-leaderboard-game'));
        }
      });
    });

    scopeEl.querySelectorAll('[data-config-vis]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = state.games.find((x) => x.id === btn.getAttribute('data-config-vis'));
        if (g) openGameVisibilityModal(g);
      });
    });

    scopeEl.querySelector('#ghFilterGrade')?.addEventListener('change', (e) => {
      state.filterGrade = e.target.value;
      const bodySlot = rootEl?.querySelector('#ghMainBody');
      if (bodySlot) {
        bodySlot.innerHTML = renderGamesListBodyHtml(isAdmin());
        bindMainBodyEvents(bodySlot);
      }
    });

    scopeEl.querySelector('#ghSearchInp')?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      const pos = e.target.selectionStart;
      const bodySlot = rootEl?.querySelector('#ghMainBody');
      if (bodySlot) {
        bodySlot.innerHTML = renderGamesListBodyHtml(isAdmin());
        bindMainBodyEvents(bodySlot);
      }
      const inp = rootEl?.querySelector('#ghSearchInp');
      if (inp) {
        inp.focus();
        if (pos !== null) inp.setSelectionRange(pos, pos);
      }
    });
  }

  let hofOutsideBound = false;
  function bindHofOutsideClose() {
    if (hofOutsideBound) return;
    hofOutsideBound = true;
    document.addEventListener('click', (e) => {
      if (!state.hofPickerOpen) return;
      const pk = rootEl?.querySelector('#ghHofPicker');
      if (pk && !pk.contains(e.target)) closeHofPicker();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.hofPickerOpen) closeHofPicker();
    });
  }

  function bindEvents() {
    bindHofOutsideClose();

    const ghSubTabsEl = rootEl.querySelector('#ghSubTabs');
    if (ghSubTabsEl) {
      subTabsJelly = attachJellyTabs(ghSubTabsEl, { key: 'gh-subtabs', itemSelector: '.gh-subtab', activeClass: 'active' });
    } else {
      subTabsJelly = null;
    }

    rootEl.querySelectorAll('[data-gh-subtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.getAttribute('data-gh-subtab') || 'games';
        if (nextTab === 'garden') {
          openSkyGardenFullscreen();
          return;
        }
        if (nextTab === state.activeSubTab) return;
        if (nextTab === 'hof') {
          openHallOfFameTab(state.hofGameId);
        } else {
          state.activeSubTab = 'games';
          state.hofPickerOpen = false;
          syncSubTabUiInPlace();
        }
      });
    });

    rootEl.querySelectorAll('[data-act="open-vis-matrix"]').forEach((btn) => {
      btn.addEventListener('click', () => openVisibilityMatrixModal());
    });

    bindHofPickerEvents(rootEl.querySelector('#ghHofPickerSlot'));
    bindMainBodyEvents(rootEl.querySelector('#ghMainBody'));
  }

  let focusBound = false;
  function bindFocusRefresh() {
    if (focusBound) return;
    focusBound = true;
    const refreshActiveViewSilently = () => {
      if (!rootEl || state.editingGame || state.reviewingGame) return;
      if (skyGardenCtrl?.isOpen?.()) {
        skyGardenCtrl.refresh();
        return;
      }
      if (state.activeSubTab === 'hof') {
        if (state.hofGameId) ensureHofDataLoaded(state.hofGameId, { force: true });
        return;
      }
      if (rootEl.querySelector('#ghMainBody')) {
        syncSubTabUiInPlace({ forceHofStage: false });
      } else {
        render();
      }
    };
    // Instant cross-tab sync the moment student saves/answers in another tab
    window.addEventListener('storage', (e) => {
      if (!e.key || e.key.startsWith('edu_shell') || e.key.startsWith('edu_sg_')) {
        refreshActiveViewSilently();
      } else if (e.key === 'edulab_study_game_vis_ping') {
        if (!state.editingGame && !state.reviewingGame) fetchGames(true);
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && rootEl && rootEl.closest('.tab-panel.active') && !state.editingGame && !state.reviewingGame) {
        refreshActiveViewSilently();
      }
    });
    window.addEventListener('focus', () => {
      if (rootEl && rootEl.closest('.tab-panel.active') && !state.editingGame && !state.reviewingGame) {
        refreshActiveViewSilently();
      }
    });
    window.addEventListener('pageshow', () => {
      if (rootEl && rootEl.closest('.tab-panel.active') && !state.editingGame && !state.reviewingGame) {
        refreshActiveViewSilently();
      }
    });
  }

  return {
    init: () => {
      skyGardenCtrl?.unmount();
      const uid = currentUserId();
      if (state.userId && uid && state.userId !== uid) {
        state.hofCache = {};
      }
      if (state.activeSubTab === 'garden') state.activeSubTab = 'games';
      state.editingGame = null;
      state.reviewingGame = null;
      bindFocusRefresh();
      render();
      fetchGames(state.loadedOnce);
    },
    refresh: () => fetchGames(true),
  };
}
