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
          solvedIds = up.solvedIds.map(String);
          solved = solvedIds.length;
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
      state.games = Array.isArray(res.games) ? res.games : [];
      state.classes = Array.isArray(res.classes) ? res.classes : [];
      state.userId = String(res.userId || getUser()?.id || '');
      state.studentGrade = res.studentGrade || null;
      state.studentClass = res.studentClass || '';
      state.loadedOnce = true;
    } catch (err) {
      uiHelpers.showToast(err.message || 'Không thể tải danh sách Kho game.', 'error');
    } finally {
      state.loading = false;
      render();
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
                    <label>Ảnh lời giải (tùy chọn)</label>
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
                  <label>Mã TikZ (tùy chọn)</label>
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
        const p1 = ex.part1?.length || 0;
        const p2 = ex.part2?.length || 0;
        const p3 = ex.part3?.length || 0;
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
              <label for="ghEdSub">Mô tả ngắn (tùy chọn)</label>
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
    btnOverwriteEl?.addEventListener('click', () => {
      const selId = selExamEl?.value;
      if (!selId) return;
      const ex = (g.exams || []).find((x) => x.id === selId);
      if (!ex) return;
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
            <div class="gh-vis-sec-top"><strong>Hẹn giờ mở / đóng (tùy chọn)</strong></div>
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

        ${filterBarHtml}
        ${mainContent}
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    rootEl.querySelectorAll('[data-play-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = state.games.find((x) => x.id === btn.getAttribute('data-play-game'));
        if (g) launchAssignment(g);
      });
    });

    rootEl.querySelectorAll('[data-review-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openGameReview(btn.getAttribute('data-review-game'));
      });
    });

    rootEl.querySelectorAll('[data-edit-game]').forEach((btn) => {
      btn.addEventListener('click', () => openGameEditor(btn.getAttribute('data-edit-game')));
    });

    rootEl.querySelectorAll('[data-act="open-vis-matrix"]').forEach((btn) => {
      btn.addEventListener('click', () => openVisibilityMatrixModal());
    });

    rootEl.querySelectorAll('[data-config-vis]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = state.games.find((x) => x.id === btn.getAttribute('data-config-vis'));
        if (g) openGameVisibilityModal(g);
      });
    });

    rootEl.querySelector('#ghFilterGrade')?.addEventListener('change', (e) => {
      state.filterGrade = e.target.value;
      render();
    });

    rootEl.querySelector('#ghSearchInp')?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inp = rootEl.querySelector('#ghSearchInp');
      if (inp) {
        inp.focus();
        if (pos !== null) inp.setSelectionRange(pos, pos);
      }
    });
  }

  let focusBound = false;
  function bindFocusRefresh() {
    if (focusBound) return;
    focusBound = true;
    const refreshCardsNow = () => {
      if (!rootEl || state.editingGame || state.reviewingGame) return;
      render();
    };
    // Instant cross-tab sync the moment student saves/answers in another tab
    window.addEventListener('storage', (e) => {
      if (!e.key || e.key.startsWith('edu_shell') || e.key.startsWith('edu_sg_')) {
        refreshCardsNow();
      } else if (e.key === 'edulab_study_game_vis_ping') {
        if (!state.editingGame && !state.reviewingGame) fetchGames(true);
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && rootEl && rootEl.closest('.tab-panel.active') && !state.editingGame && !state.reviewingGame) {
        render();
      }
    });
    window.addEventListener('focus', () => {
      if (rootEl && rootEl.closest('.tab-panel.active') && !state.editingGame && !state.reviewingGame) {
        render();
      }
    });
    window.addEventListener('pageshow', () => {
      if (rootEl && rootEl.closest('.tab-panel.active') && !state.editingGame && !state.reviewingGame) {
        render();
      }
    });
  }

  return {
    init: () => {
      state.editingGame = null;
      state.reviewingGame = null;
      bindFocusRefresh();
      render();
      fetchGames(state.loadedOnce);
    },
    refresh: () => fetchGames(true),
  };
}
