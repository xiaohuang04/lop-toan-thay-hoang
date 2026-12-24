const TOKEN_KEY = 'edulab_2025_auth_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(url, { method = 'GET', body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Lỗi máy chủ (${res.status})`);
    err.status = res.status;
    err.code = data.code || '';
    throw err;
  }
  return data;
}

export const api = {
  // Auth & Profile
  me: () => request('/api/me'),
  login: (username, password) => request('/api/login', { method: 'POST', body: { username, password } }),
  logout: () => request('/api/logout', { method: 'POST' }),
  switchToDemoStudent: () => request('/api/impersonate/demo-student', { method: 'POST', body: {} }),
  switchBackToAdmin: () => request('/api/impersonate/back-to-admin', { method: 'POST', body: {} }),
  updateProfile: (payload) => request('/api/profile', { method: 'PUT', body: payload }),
  changePassword: (currentPassword, newPassword) =>
    request('/api/change-password', { method: 'POST', body: { currentPassword, newPassword } }),

  // Admin
  adminOverview: () => request('/api/admin/overview'),
  getAiSettings: () => request('/api/admin/ai-settings'),
  saveAiSettings: (payload) => request('/api/admin/ai-settings', { method: 'POST', body: payload }),
  testAiSettings: (payload = {}) => request('/api/admin/ai-settings/test', { method: 'POST', body: payload }),
  parseExam: (payload) => request('/api/admin/parse-exam', { method: 'POST', body: payload }),
  parsePresentation: (payload) => request('/api/admin/parse-presentation', { method: 'POST', body: payload }),
  getPresentationSample: () => request('/api/admin/presentation-sample'),
  createExams: (examsOrExam) => request('/api/admin/exams', { method: 'POST', body: examsOrExam }),
  getAdminExam: (id) => request(`/api/admin/exams/${encodeURIComponent(id)}`),
  updateExam: (id, exam) => request(`/api/admin/exams/${encodeURIComponent(id)}`, { method: 'PUT', body: exam }),
  patchExam: (id, patchPayload) => request(`/api/admin/exams/${encodeURIComponent(id)}/patch`, { method: 'PUT', body: patchPayload }),
  previewExamQuestion: (payload) => request('/api/admin/exams/preview-question', { method: 'POST', body: payload }),
  compileExamPdf: async (payload) => {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch('/api/admin/exams/compile-pdf', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload || {}),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const err = new Error(data.error || `Lỗi biên dịch PDF (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return res.blob();
  },
  deleteExam: (id) => request(`/api/admin/exams/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getStudentAssignmentExam: (asgId) => request(`/api/student/assignments/${encodeURIComponent(asgId)}/exam`),
  getSubmissionDetail: (subId) => request(`/api/submissions/${encodeURIComponent(subId)}`),

  createStudent: (student) => request('/api/admin/students', { method: 'POST', body: student }),
  updateStudent: (id, student) => request(`/api/admin/students/${encodeURIComponent(id)}`, { method: 'PUT', body: student }),
  deleteStudent: (id) => request(`/api/admin/students/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createAssignment: (asg) => request('/api/admin/assignments', { method: 'POST', body: asg }),
  updateAssignment: (id, asg) => request(`/api/admin/assignments/${encodeURIComponent(id)}`, { method: 'PUT', body: asg }),
  deleteAssignment: (id) => request(`/api/admin/assignments/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  setAssignmentManualCheck: (id, payload) =>
    request(`/api/admin/assignments/${encodeURIComponent(id)}/manual-check`, { method: 'POST', body: payload }),

  // Classroom Newsfeed Posts & Files
  uploadFile: (payload) => request('/api/admin/files', { method: 'POST', body: payload }),
  deleteFile: (id) => request(`/api/admin/files/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createPost: (post) => request('/api/admin/posts', { method: 'POST', body: post }),
  updatePost: (id, post) => request(`/api/admin/posts/${encodeURIComponent(id)}`, { method: 'PUT', body: post }),
  deletePost: (id) => request(`/api/admin/posts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  togglePostLike: (id) => request(`/api/posts/${encodeURIComponent(id)}/like`, { method: 'POST', body: {} }),

  // Supabase / Local Storage Quota Manager
  getStorageStats: () => request('/api/admin/storage'),
  cleanupOrphanFiles: () => request('/api/admin/storage/cleanup-orphans', { method: 'POST', body: {} }),

  // Admin Teaching Log & Equipment Register (Sổ báo giảng & Sổ đồ dùng)
  getTeachingLog: () => request('/api/admin/teaching-log'),
  saveTeachingLog: (teachingLog) => request('/api/admin/teaching-log', { method: 'PUT', body: teachingLog }),

  // Admin School Gradebook (Sổ điểm trên trường)
  getGradebook: () => request('/api/admin/gradebook'),
  saveGradebook: (gradebook) => request('/api/admin/gradebook', { method: 'PUT', body: gradebook }),

  // Admin Tuition Management (Quản lý học phí)
  saveTuition: (tuition) => request('/api/admin/tuition', { method: 'PUT', body: tuition }),

  // Admin 1-on-1 Tutoring Management (Quản lý HS học kèm)
  saveTutoring: (tutoring) => request('/api/admin/tutoring', { method: 'PUT', body: tutoring }),

  // Admin Grade 12 Teaching Progress & KPI (Quản lý tiến độ dạy Khối 12)
  saveK12Progress: (payload) => request('/api/admin/k12-progress', { method: 'PUT', body: payload }),

  // Admin Pure-LaTeX Question Bank (Ngân hàng đề LaTeX)
  getLatexBank: () => request('/api/admin/latex-bank'),
  parseLatexBankPreview: (payload) => request('/api/admin/latex-bank/parse-preview', { method: 'POST', body: payload }),
  classifyLatexBankQuestions: (payload) => request('/api/admin/latex-bank/classify-ai', { method: 'POST', body: payload }),
  createLatexBankQuestions: (payload) => request('/api/admin/latex-bank/questions', { method: 'POST', body: payload }),
  updateLatexBankQuestion: (id, payload) =>
    request(`/api/admin/latex-bank/questions/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deleteLatexBankQuestion: (id) =>
    request(`/api/admin/latex-bank/questions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  bulkLatexBankAction: (payload) =>
    request('/api/admin/latex-bank/questions/bulk-action', { method: 'POST', body: payload }),
  saveLatexBankCustomNodes: (payload) =>
    request('/api/admin/latex-bank/custom-nodes', { method: 'PUT', body: payload }),
  exportLatexBankTex: (payload) => request('/api/admin/latex-bank/export-tex', { method: 'POST', body: payload }),
  pushLatexBankToExams: (payload) => request('/api/admin/latex-bank/push-to-exams', { method: 'POST', body: payload }),

  // Admin OMR Grader (Chấm phiếu trắc nghiệm TN Maker)
  getOmrExams: () => request('/api/admin/omr/exams'),
  saveOmrPresets: (presets) => request('/api/admin/omr/presets', { method: 'PUT', body: { presets } }),
  getOmrExam: (id) => request(`/api/admin/omr/exams/${encodeURIComponent(id)}`),
  createOmrExam: (payload) => request('/api/admin/omr/exams', { method: 'POST', body: payload }),
  updateOmrExam: (id, payload) => request(`/api/admin/omr/exams/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deleteOmrExam: (id) => request(`/api/admin/omr/exams/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  importOmrExcel: (id, payload) =>
    request(`/api/admin/omr/exams/${encodeURIComponent(id)}/import-excel`, { method: 'POST', body: payload }),
  saveOmrSheet: (id, payload) =>
    request(`/api/admin/omr/exams/${encodeURIComponent(id)}/sheets`, { method: 'POST', body: payload }),
  updateOmrSheet: (examId, sheetId, payload) =>
    request(`/api/admin/omr/exams/${encodeURIComponent(examId)}/sheets/${encodeURIComponent(sheetId)}`, {
      method: 'PUT',
      body: payload,
    }),
  deleteOmrSheet: (examId, sheetId) =>
    request(`/api/admin/omr/exams/${encodeURIComponent(examId)}/sheets/${encodeURIComponent(sheetId)}`, {
      method: 'DELETE',
    }),

  // Student Access & Model-Click Analytics
  resetAnalytics: () => request('/api/admin/analytics', { method: 'DELETE' }),
  trackModelClick: (modelId) => {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return fetch('/api/analytics/model-click', {
      method: 'POST',
      headers,
      body: JSON.stringify({ modelId }),
      keepalive: true,
    }).catch(() => {});
  },

  // Notifications Manager (Admin + Student)
  getAdminNotifications: () => request('/api/admin/notifications'),
  createNotification: (payload) => request('/api/admin/notifications', { method: 'POST', body: payload }),
  updateNotification: (id, payload) =>
    request(`/api/admin/notifications/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  pushNotification: (id, payload = {}) =>
    request(`/api/admin/notifications/${encodeURIComponent(id)}/push`, { method: 'POST', body: payload }),
  pushTuitionReminderNow: (payload = {}) =>
    request('/api/admin/notifications/push-tuition-now', { method: 'POST', body: payload }),
  saveNotificationSettings: (payload) =>
    request('/api/admin/notification-settings', { method: 'PUT', body: payload }),
  deleteNotification: (id) => request(`/api/admin/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getStudentNotifications: () => request('/api/student/notifications'),
  markNotificationsRead: (payload) => request('/api/student/notifications/read', { method: 'POST', body: payload }),
  getVapidPublicKey: () => request('/api/push/vapid-public-key'),
  subscribePush: (subscription) => request('/api/student/push-subscribe', { method: 'POST', body: { subscription } }),
  unsubscribePush: (endpoint) => request('/api/student/push-unsubscribe', { method: 'POST', body: { endpoint } }),
  testStudentPush: () => request('/api/student/push-test', { method: 'POST', body: {} }),

  // Student
  studentDashboard: () => request('/api/student/dashboard'),
  saveAssignmentDraft: (asgId, payload) =>
    request(`/api/student/assignments/${encodeURIComponent(asgId)}/draft`, { method: 'PUT', body: payload }),
  submitExam: (payload) => request('/api/student/submissions', { method: 'POST', body: payload }),
  gradeEssayPreview: (payload) => request('/api/exams/grade-essay', { method: 'POST', body: payload }),
  regradeSubmissionEssay: (subId) =>
    request(`/api/submissions/${encodeURIComponent(subId)}/grade-essay`, { method: 'POST', body: {} }),

  // Interactive HTML Models
  getModels: () => request('/api/models?summary=1'),
  getModel: (id) => request(`/api/models/${encodeURIComponent(id)}`),
  uploadModel: (payload) => request('/api/models', { method: 'POST', body: payload }),
  updateModel: (id, payload) => request(`/api/models/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deleteModel: (id) => request(`/api/models/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  saveModelsSettings: (modelsVisibilityMode) =>
    request('/api/admin/models-settings', { method: 'PUT', body: { modelsVisibilityMode } }),

  // High School Math Review Curriculum (Zero-Friction GET + Admin PUT + Excel Import + Plan Catalog + TikZ)
  getReviewCurriculum: () => request('/api/review-curriculum'),
  getReviewPlanCatalog: () => request('/api/review-curriculum/plan-catalog'),
  saveReviewCurriculum: (payload) => request('/api/admin/review-curriculum', { method: 'PUT', body: payload }),
  importReviewLessonXlsx: (payload) =>
    request('/api/admin/review-curriculum/import-xlsx', { method: 'POST', body: payload }),
  compileReviewTikz: (payload) =>
    request('/api/admin/review-curriculum/compile-tikz', { method: 'POST', body: payload }),

  // Study Game Hub (Kho Game tự ôn tập)
  getStudyGames: () => request('/api/study-games'),
  getStudyGame: (id) => request(`/api/study-games/${encodeURIComponent(id)}`),
  getStudyGameReview: (id) => request(`/api/study-games/${encodeURIComponent(id)}?review=1`),
  syncStudyGameProgress: (id, payload) =>
    request(`/api/study-games/${encodeURIComponent(id)}/progress`, { method: 'POST', body: payload }),
  createStudyGame: (payload) => request('/api/admin/study-games', { method: 'POST', body: payload }),
  updateStudyGame: (id, payload) =>
    request(`/api/admin/study-games/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  updateStudyGameVisibility: (id, payload) =>
    request(`/api/admin/study-games/${encodeURIComponent(id)}/visibility`, { method: 'PUT', body: payload }),
  getStudyGameLeaderboard: (id) =>
    request(`/api/study-games/${encodeURIComponent(id)}/leaderboard`),
  getAdminStudyGameStats: (id) =>
    request(`/api/admin/study-games/${encodeURIComponent(id)}/stats`),
  deleteStudyGame: (id) => request(`/api/admin/study-games/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Sky Garden 3D (Khu Vườn Trên Mây)
  getSkyGarden: () => request('/api/sky-garden'),
  getSkyGardenNeighbors: () => request('/api/sky-garden/neighbors'),
  visitSkyGarden: (userId) => request(`/api/sky-garden/visit/${encodeURIComponent(userId)}`),
  openSkyGardenBox: (payload = {}) => request('/api/sky-garden/open-box', { method: 'POST', body: payload }),
  plantSkyGarden: (payload) => request('/api/sky-garden/plant', { method: 'POST', body: payload }),
  waterSkyGarden: (payload) => request('/api/sky-garden/water', { method: 'POST', body: payload }),
  harvestSkyGarden: (payload) => request('/api/sky-garden/harvest', { method: 'POST', body: payload }),
  stealSkyGarden: (payload) => request('/api/sky-garden/steal', { method: 'POST', body: payload }),
  unlockSkyGardenSlot: () => request('/api/sky-garden/unlock-slot', { method: 'POST', body: {} }),
  clearSkyGardenSlot: (payload) => request('/api/sky-garden/clear-slot', { method: 'POST', body: payload }),
  markSkyGardenTheftsRead: () => request('/api/sky-garden/read-thefts', { method: 'POST', body: {} }),
  renameSkyGarden: (gardenName) => request('/api/sky-garden/rename', { method: 'POST', body: { gardenName } }),
  customizeSkyGarden: (payload) => request('/api/sky-garden/customize', { method: 'POST', body: payload }),
  swapSkyGardenSlots: (slotA, slotB) => request('/api/sky-garden/swap-slots', { method: 'POST', body: { slotA, slotB } }),
  sabotageSkyGarden: (payload) => request('/api/sky-garden/sabotage', { method: 'POST', body: payload }),
  cleanSkyGardenSlot: (slotIndex) => request('/api/sky-garden/clean-slot', { method: 'POST', body: { slotIndex } }),
  prankSkyGardenHouse: (payload) => request('/api/sky-garden/prank-house', { method: 'POST', body: payload }),
  cleanSkyGardenHouse: () => request('/api/sky-garden/clean-house', { method: 'POST', body: {} }),
  updateSkyGardenHouseInterior: (payload) => request('/api/sky-garden/house/interior', { method: 'POST', body: payload }),
  craftSkyGardenHouseItem: (recipe) => request('/api/sky-garden/house/craft', { method: 'POST', body: { recipe } }),
  useSkyGardenHouseItem: (payload) => request('/api/sky-garden/house/use-item', { method: 'POST', body: payload }),
  manageSkyGardenGuestbook: (payload) => request('/api/sky-garden/house/guestbook', { method: 'POST', body: payload }),
  startSkyGardenStudy: (durationMin) => request('/api/sky-garden/house/study/start', { method: 'POST', body: { durationMin } }),
  completeSkyGardenStudy: (durationMin) => request('/api/sky-garden/house/study/complete', { method: 'POST', body: { durationMin } }),
  adminGrantSkyGardenSeed: (payload) => request('/api/admin/sky-garden/grant', { method: 'POST', body: payload }),
};
