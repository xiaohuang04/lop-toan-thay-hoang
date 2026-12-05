import { api } from './api.js?v=20261205a';
import {
  escapeHtml,
  escapeAttr,
  formatDateTimeVN,
  splitIsoToVnDateTime,
  parseVnDateTimeToIso,
  defaultVnDateTime,
} from './exam-engine.js?v=20261127p';

const TYPE_META = {
  post: { label: 'Bài viết mới', cls: 'ntf-tag-post' },
  deadline: { label: 'Nhắc hạn nộp', cls: 'ntf-tag-deadline' },
  tuition: { label: 'Học phí', cls: 'ntf-tag-tuition' },
  manual: { label: 'Thông báo', cls: 'ntf-tag-manual' },
};

const DEFAULT_SETTINGS = {
  postTemplate: {
    title: 'Bài viết mới: {title}',
    body: '{excerpt}',
  },
  assignmentTemplate: {
    title: 'Nhắc hạn nộp: {title}',
    body: 'Hạn nộp vào {dueAt}. Các em nhớ hoàn thành và nộp bài đúng hạn nhé!',
  },
  tuitionReminder: {
    enabled: true,
    dayOfMonth: 15,
    time: '08:00',
    onlyUnpaid: true,
    title: 'Nhắc đóng học phí tháng {month}',
    body: 'Đã đến kỳ đóng học phí tháng {month}/{year}. Các em (hoặc phụ huynh) nhớ hoàn thành học phí đúng hạn nhé!',
    lastSentMonth: '',
  },
};

function mergeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    postTemplate: { ...DEFAULT_SETTINGS.postTemplate, ...(s.postTemplate || {}) },
    assignmentTemplate: { ...DEFAULT_SETTINGS.assignmentTemplate, ...(s.assignmentTemplate || {}) },
    tuitionReminder: { ...DEFAULT_SETTINGS.tuitionReminder, ...(s.tuitionReminder || {}) },
  };
}

function renderTpl(tpl, ctx) {
  let out = String(tpl || '');
  for (const [k, v] of Object.entries(ctx || {})) {
    out = out.split(`{${k}}`).join(String(v || ''));
  }
  return out.trim();
}

function computeOffsetVnDateTime(dueIso, hoursBefore) {
  if (!dueIso) return null;
  const d = new Date(dueIso);
  if (Number.isNaN(d.getTime())) return null;
  const target = new Date(d.getTime() - hoursBefore * 3600 * 1000);
  const vnMs = target.getTime() + 7 * 3600 * 1000;
  const vn = new Date(vnMs);
  const dd = String(vn.getUTCDate()).padStart(2, '0');
  const mm = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = vn.getUTCFullYear();
  const hh = String(vn.getUTCHours()).padStart(2, '0');
  const mi = String(vn.getUTCMinutes()).padStart(2, '0');
  return { date: `${dd}/${mm}/${yyyy}`, time: `${hh}:${mi}` };
}

function getTodayOrTomorrowPreset(hour, addDays = 0) {
  const now = new Date(Date.now() + 7 * 3600 * 1000 + addDays * 86400 * 1000);
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = now.getUTCFullYear();
  return { date: `${dd}/${mm}/${yyyy}`, time: `${String(hour).padStart(2, '0')}:00` };
}

function describePushToast(rep, fallback) {
  if (!rep) return { msg: fallback, tone: 'success' };
  if (rep.delivered > 0 && rep.failed === 0) {
    return { msg: `Đã Push thành công tới ${rep.delivered} thiết bị học sinh!`, tone: 'success' };
  }
  if (rep.delivered > 0 && rep.failed > 0) {
    return {
      msg: `Đã Push tới ${rep.delivered} thiết bị (${rep.failed} thiết bị lỗi: ${(rep.errors || [])[0] || ''}).`,
      tone: 'info',
    };
  }
  if (rep.queued === 0) {
    return { msg: `${fallback} (Chưa có thiết bị HS nào bật Push nền).`, tone: 'info' };
  }
  return {
    msg: `Đã gửi chuông trong app, nhưng Push nền lỗi: ${(rep.errors || [])[0] || 'không rõ'}`,
    tone: 'error',
  };
}

export function renderNotificationsAdminSection({
  notifications = [],
  notificationSettings = null,
  pushStats = null,
  state,
}) {
  const filter = state.notifFilter || 'all';
  const total = notifications.length;
  const scheduledCount = notifications.filter((n) => n.status === 'scheduled').length;
  const draftCount = notifications.filter((n) => n.status === 'draft').length;
  const sentCount = notifications.filter((n) => n.status === 'sent').length;
  const pushDevCount = Number(pushStats?.deviceCount || 0);
  const pushEnabled = Boolean(pushStats?.enabled);
  const ns = mergeSettings(notificationSettings);
  const tr = ns.tuitionReminder;

  const filtered = notifications.filter((n) => {
    if (filter === 'all') return true;
    return n.status === filter;
  });

  const renderStatusBadge = (n) => {
    if (n.status === 'sent') {
      return `<span class="badge badge-success">Đã gửi${n.sentAt ? ` • ${escapeHtml(formatDateTimeVN(n.sentAt))}` : ''}</span>`;
    }
    if (n.status === 'scheduled') {
      return `<span class="badge badge-p1">Hẹn giờ • ${escapeHtml(formatDateTimeVN(n.scheduledAt))}</span>`;
    }
    return `<span class="badge badge-neutral">Bản nháp • Chờ bấm Push</span>`;
  };

  return `
    <div class="ntf-admin-shell">
      <div class="ntf-admin-top">
        <div class="ntf-admin-actions-left">
          <button
            type="button"
            class="ntf-icon-btn is-primary"
            id="btnNewNotifManual"
            title="Soạn / Push thông báo mới"
            aria-label="Soạn hoặc Push thông báo mới"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>

          <button
            type="button"
            class="ntf-icon-btn"
            id="btnNotifTemplates"
            title="Tinh chỉnh mẫu thông báo & Nhắc học phí ngày ${tr.dayOfMonth}"
            aria-label="Tinh chỉnh mẫu thông báo và nhắc học phí"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/>
              <line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/>
              <line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/>
              <line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/>
              <line x1="17" y1="16" x2="23" y2="16"/>
            </svg>
          </button>

          <span class="ntf-auto-tuition-pill ${tr.enabled ? 'is-on' : ''}" id="btnQuickTuitionRule" title="Bấm để chỉnh ngày và nội dung nhắc học phí hằng tháng">
            ${tr.enabled ? `Nhắc HP: ngày ${tr.dayOfMonth} (${escapeHtml(tr.time)})` : 'Nhắc HP định kỳ: Đang tắt'}
          </span>
        </div>

        <div class="ntf-admin-stats">
          <div class="ntf-stat-chip">
            <span class="ntf-stat-num">${total}</span>
            <span class="ntf-stat-lbl">Tổng</span>
          </div>
          <div class="ntf-stat-chip is-sched">
            <span class="ntf-stat-num">${scheduledCount}</span>
            <span class="ntf-stat-lbl">Hẹn giờ</span>
          </div>
          <div class="ntf-stat-chip is-draft">
            <span class="ntf-stat-num">${draftCount}</span>
            <span class="ntf-stat-lbl">Nháp</span>
          </div>
          <div class="ntf-stat-chip is-sent">
            <span class="ntf-stat-num">${sentCount}</span>
            <span class="ntf-stat-lbl">Đã gửi</span>
          </div>
          <div class="ntf-stat-chip is-push" title="${pushEnabled ? 'Web Push VAPID đang hoạt động' : 'Chưa cài pywebpush'}">
            <span class="ntf-stat-num">${pushDevCount}</span>
            <span class="ntf-stat-lbl">Thiết bị Push</span>
          </div>
        </div>
      </div>

      <div class="ntf-filter-bar">
        <button type="button" class="filter-chip ${filter === 'all' ? 'active' : ''}" data-ntf-filter="all">
          Tất cả (${total})
        </button>
        <button type="button" class="filter-chip ${filter === 'scheduled' ? 'active' : ''}" data-ntf-filter="scheduled">
          Hẹn giờ (${scheduledCount})
        </button>
        <button type="button" class="filter-chip ${filter === 'draft' ? 'active' : ''}" data-ntf-filter="draft">
          Nháp • Tự Push (${draftCount})
        </button>
        <button type="button" class="filter-chip ${filter === 'sent' ? 'active' : ''}" data-ntf-filter="sent">
          Đã gửi (${sentCount})
        </button>
      </div>

      ${
        filtered.length === 0
          ? `
            <div class="card panel-card ntf-empty-card">
              <div class="ntf-empty-ico" aria-hidden="true">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                </svg>
              </div>
              <div class="ntf-empty-title">Chưa có thông báo nào trong mục này</div>
              <p class="ntf-empty-sub">
                Bấm nút gửi ở góc trái để soạn thông báo mới, hoặc bấm nút tinh chỉnh mẫu để cài đặt mẫu thông báo bài viết, bài tập &amp; nhắc học phí hằng tháng.
              </p>
            </div>
          `
          : `
            <div class="ntf-admin-list">
              ${filtered
                .map((n) => {
                  const tMeta = TYPE_META[n.type] || TYPE_META.manual;
                  const audienceLabel =
                    n.targetAll || !(n.targetClasses || []).length
                      ? 'Tất cả học sinh'
                      : `Lớp ${(n.targetClasses || []).join(', ')}`;
                  const targetCnt = Number(n.targetCount || 0);
                  const readCnt = Number(n.readCount || 0);
                  const readPct = targetCnt > 0 ? Math.min(100, Math.round((readCnt / targetCnt) * 100)) : 0;

                  return `
                    <article class="card ntf-admin-card is-${escapeAttr(n.status || 'draft')}">
                      <div class="ntf-card-head">
                        <div class="ntf-card-tags">
                          <span class="ntf-type-tag ${tMeta.cls}">${tMeta.label}</span>
                          ${renderStatusBadge(n)}
                          <span class="badge badge-neutral">${escapeHtml(audienceLabel)}</span>
                          ${n.onlyUnsubmitted ? `<span class="badge badge-warning">Chỉ HS chưa nộp bài</span>` : ''}
                          ${n.onlyUnpaid ? `<span class="badge badge-warning">Chỉ HS chưa nộp HP</span>` : ''}
                        </div>
                        <div class="ntf-card-btns">
                          ${
                            n.status === 'sent'
                              ? `<button type="button" class="btn btn-secondary btn-sm" data-ntf-repush="${escapeAttr(n.id)}">Push lại</button>`
                              : `<button type="button" class="btn btn-primary btn-sm" data-ntf-push="${escapeAttr(n.id)}">Push ngay</button>`
                          }
                          <button type="button" class="btn btn-secondary btn-sm" data-ntf-edit="${escapeAttr(n.id)}">Sửa</button>
                          <button type="button" class="btn btn-danger-outline btn-sm" data-ntf-del="${escapeAttr(n.id)}">Xóa</button>
                        </div>
                      </div>

                      <h4 class="ntf-card-title">${escapeHtml(n.title)}</h4>
                      ${n.body ? `<p class="ntf-card-body">${escapeHtml(n.body)}</p>` : ''}

                      <div class="ntf-card-foot">
                        <div class="ntf-card-links">
                          ${
                            n.linkedAssignmentTitle
                              ? `<span class="ntf-link-pill">Bài tập: <strong>${escapeHtml(n.linkedAssignmentTitle)}</strong>${n.linkedAssignmentDueAt ? ` (Hạn: ${escapeHtml(formatDateTimeVN(n.linkedAssignmentDueAt))})` : ''}</span>`
                              : ''
                          }
                          ${
                            n.linkedPostTitle
                              ? `<span class="ntf-link-pill">Bài viết: <strong>${escapeHtml(n.linkedPostTitle)}</strong></span>`
                              : ''
                          }
                          ${
                            n.type === 'tuition' && n.tuitionMonth
                              ? `<span class="ntf-link-pill">Kỳ học phí: <strong>${escapeHtml(n.tuitionMonth)}</strong></span>`
                              : ''
                          }
                        </div>

                        ${
                          n.status === 'sent'
                            ? `
                              <div class="ntf-read-stat">
                                <span class="ntf-read-txt">Đã xem: <strong>${readCnt}/${targetCnt}</strong> HS (${readPct}%)</span>
                                <span class="ntf-read-bar"><span style="width:${readPct}%"></span></span>
                              </div>
                            `
                            : `
                              <div class="ntf-read-stat">
                                <span class="ntf-read-txt">Đối tượng dự kiến: <strong>${targetCnt}</strong> HS</span>
                              </div>
                            `
                        }
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>
          `
      }
    </div>
  `;
}

export function openNotificationSettingsModal({ notificationSettings = null, uiHelpers, onSaved }) {
  const { showToast, openModal, closeModal } = uiHelpers;
  const ns = mergeSettings(notificationSettings);
  const tr = ns.tuitionReminder;
  const cronUrl = `${window.location.origin}/api/cron/notifications`;

  openModal({
    title: 'Mẫu thông báo & Nhắc học phí định kỳ',
    wide: true,
    bodyHtml: `
      <div class="ntf-tpl-modal">
        <section class="ntf-tpl-section">
          <div class="ntf-tpl-head">
            <div>
              <h4>1. Nhắc học phí định kỳ hằng tháng</h4>
              <p>Tự động đẩy thông báo nhắc đóng học phí theo ngày thầy chọn mỗi tháng.</p>
            </div>
            <label class="ntf-inline-check">
              <input type="checkbox" id="tplTuitionEnabled" ${tr.enabled ? 'checked' : ''} />
              <span><strong>Bật tự động</strong></span>
            </label>
          </div>
          <div class="form-row-2" style="gap:10px; margin-bottom:10px;">
            <div>
              <label for="tplTuitionDay" style="font-size:0.78rem;">Ngày nhắc trong tháng (1–28)</label>
              <input id="tplTuitionDay" class="input-control" type="number" min="1" max="28" value="${escapeAttr(tr.dayOfMonth)}" />
            </div>
            <div>
              <label for="tplTuitionTime" style="font-size:0.78rem;">Giờ gửi (HH:MM)</label>
              <input id="tplTuitionTime" class="input-control" type="text" maxlength="5" placeholder="08:00" value="${escapeAttr(tr.time)}" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label for="tplTuitionTitle" style="font-size:0.78rem;">Tiêu đề mẫu (dùng <code>{month}</code>, <code>{year}</code>)</label>
            <input id="tplTuitionTitle" class="input-control" type="text" value="${escapeAttr(tr.title)}" />
          </div>
          <div class="form-group" style="margin-bottom:10px;">
            <label for="tplTuitionBody" style="font-size:0.78rem;">Nội dung mẫu</label>
            <textarea id="tplTuitionBody" class="input-control" rows="2">${escapeHtml(tr.body)}</textarea>
          </div>
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px;">
            <label class="ntf-inline-check">
              <input type="checkbox" id="tplTuitionOnlyUnpaid" ${tr.onlyUnpaid ? 'checked' : ''} />
              <span>Chỉ gửi cho học sinh <strong>chưa nộp học phí</strong> tháng đó</span>
            </label>
            <button type="button" class="btn btn-secondary btn-sm" id="btnPushTuitionMonthNow">
              Push nhắc học phí tháng này ngay
            </button>
          </div>
        </section>

        <section class="ntf-tpl-section">
          <div class="ntf-tpl-head">
            <div>
              <h4>2. Mẫu thông báo khi đăng Bài viết mới</h4>
              <p>Tự động áp dụng khi thầy tick chọn gửi thông báo trong khung Đăng bài viết. Biến hỗ trợ: <code>{title}</code>, <code>{excerpt}</code>.</p>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label for="tplPostTitle" style="font-size:0.78rem;">Tiêu đề mẫu</label>
            <input id="tplPostTitle" class="input-control" type="text" value="${escapeAttr(ns.postTemplate.title)}" />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label for="tplPostBody" style="font-size:0.78rem;">Nội dung mẫu</label>
            <textarea id="tplPostBody" class="input-control" rows="2">${escapeHtml(ns.postTemplate.body)}</textarea>
          </div>
        </section>

        <section class="ntf-tpl-section">
          <div class="ntf-tpl-head">
            <div>
              <h4>3. Mẫu thông báo khi giao Bài tập / Nhắc hạn nộp</h4>
              <p>Tự động áp dụng khi thầy tick chọn nhắc hạn trong khung Giao bài tập. Biến hỗ trợ: <code>{title}</code>, <code>{dueAt}</code>.</p>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label for="tplAsgTitle" style="font-size:0.78rem;">Tiêu đề mẫu</label>
            <input id="tplAsgTitle" class="input-control" type="text" value="${escapeAttr(ns.assignmentTemplate.title)}" />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label for="tplAsgBody" style="font-size:0.78rem;">Nội dung mẫu</label>
            <textarea id="tplAsgBody" class="input-control" rows="2">${escapeHtml(ns.assignmentTemplate.body)}</textarea>
          </div>
        </section>

        <section class="ntf-tpl-section is-subtle">
          <div class="ntf-tpl-head" style="margin-bottom:6px;">
            <div>
              <h4>Link Cron hẹn giờ 24/7 (dành cho Render gói miễn phí)</h4>
              <p>Gắn link này vào <strong>cron-job.org</strong> (5 phút/lần, miễn phí) để lịch hẹn giờ &amp; nhắc học phí ngày ${tr.dayOfMonth} luôn nổ đúng giờ kể cả khi web tạm ngủ.</p>
            </div>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <input id="inpCronNotifUrl" class="input-control" type="text" readonly value="${escapeAttr(cronUrl)}" style="font-family:var(--font-mono); font-size:0.8rem;" />
            <button type="button" class="btn btn-secondary btn-sm" id="btnCopyCronUrl">Sao chép</button>
          </div>
        </section>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="mTplCancel">Đóng</button>
      <button type="button" class="btn btn-primary" id="mTplSave">Lưu cài đặt mẫu</button>
    `,
    onMount: (m) => {
      m.querySelector('#mTplCancel')?.addEventListener('click', closeModal);

      m.querySelector('#btnCopyCronUrl')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(cronUrl);
          showToast('Đã sao chép đường dẫn Cron!', 'success');
        } catch {
          m.querySelector('#inpCronNotifUrl')?.select();
        }
      });

      m.querySelector('#btnPushTuitionMonthNow')?.addEventListener('click', async (ev) => {
        const btn = ev.currentTarget;
        btn.disabled = true;
        btn.textContent = 'Đang gửi...';
        try {
          const res = await api.pushTuitionReminderNow({
            title: m.querySelector('#tplTuitionTitle')?.value.trim() || tr.title,
            body: m.querySelector('#tplTuitionBody')?.value.trim() || '',
            onlyUnpaid: Boolean(m.querySelector('#tplTuitionOnlyUnpaid')?.checked),
          });
          const t = describePushToast(res?.pushReport, 'Đã gửi thông báo nhắc học phí tháng này!');
          showToast(t.msg, t.tone);
          closeModal();
          await onSaved?.();
        } catch (err) {
          showToast(err.message || 'Không thể gửi nhắc học phí.', 'error');
          btn.disabled = false;
          btn.textContent = 'Push nhắc học phí tháng này ngay';
        }
      });

      m.querySelector('#mTplSave')?.addEventListener('click', async (ev) => {
        const btn = ev.currentTarget;
        const dayVal = Math.max(1, Math.min(28, Number(m.querySelector('#tplTuitionDay')?.value) || 15));
        const timeVal = (m.querySelector('#tplTuitionTime')?.value || '08:00').trim();
        if (!/^\d{2}:\d{2}$/.test(timeVal)) {
          showToast('Giờ gửi nhắc học phí phải có định dạng HH:MM (VD: 08:00).', 'error');
          return;
        }
        const payload = {
          postTemplate: {
            title: m.querySelector('#tplPostTitle')?.value.trim() || DEFAULT_SETTINGS.postTemplate.title,
            body: m.querySelector('#tplPostBody')?.value.trim() || '',
          },
          assignmentTemplate: {
            title: m.querySelector('#tplAsgTitle')?.value.trim() || DEFAULT_SETTINGS.assignmentTemplate.title,
            body: m.querySelector('#tplAsgBody')?.value.trim() || '',
          },
          tuitionReminder: {
            enabled: Boolean(m.querySelector('#tplTuitionEnabled')?.checked),
            dayOfMonth: dayVal,
            time: timeVal,
            onlyUnpaid: Boolean(m.querySelector('#tplTuitionOnlyUnpaid')?.checked),
            title: m.querySelector('#tplTuitionTitle')?.value.trim() || DEFAULT_SETTINGS.tuitionReminder.title,
            body: m.querySelector('#tplTuitionBody')?.value.trim() || '',
          },
        };
        btn.disabled = true;
        try {
          await api.saveNotificationSettings(payload);
          showToast('Đã lưu mẫu thông báo & lịch nhắc học phí!', 'success');
          closeModal();
          await onSaved?.();
        } catch (err) {
          showToast(err.message || 'Không thể lưu cài đặt.', 'error');
          btn.disabled = false;
        }
      });
    },
  });
}

export function openNotificationComposerModal({
  existing = null,
  presetType = 'manual',
  posts = [],
  assignments = [],
  classes = [],
  notificationSettings = null,
  uiHelpers,
  onSaved,
}) {
  const { showToast, openModal, closeModal } = uiHelpers;
  const ns = mergeSettings(notificationSettings);
  const initType = existing?.type || presetType || 'manual';
  const initTargetAll = existing ? Boolean(existing.targetAll) : true;
  const initTargetClasses = new Set(existing?.targetClasses || []);
  const initMode = existing
    ? existing.status === 'scheduled'
      ? 'schedule'
      : existing.status === 'draft'
        ? 'draft'
        : 'now'
    : 'now';
  const initSched = existing?.scheduledAt
    ? splitIsoToVnDateTime(existing.scheduledAt)
    : getTodayOrTomorrowPreset(19, 0);

  const buildPostOptions = (selId) =>
    `<option value="">— Chọn bài viết trên bảng tin —</option>` +
    posts
      .map(
        (p) =>
          `<option value="${escapeAttr(p.id)}" ${p.id === selId ? 'selected' : ''}>${escapeHtml(p.title || '(Bài viết không tiêu đề)')}</option>`
      )
      .join('');

  const buildAsgOptions = (selId) =>
    `<option value="">— Chọn bài tập / kiểm tra —</option>` +
    assignments
      .map((a) => {
        const dueStr = a.dueAt ? ` • Hạn ${formatDateTimeVN(a.dueAt)}` : '';
        return `<option value="${escapeAttr(a.id)}" ${a.id === selId ? 'selected' : ''}>${escapeHtml(a.title || 'Bài tập')}${escapeHtml(dueStr)}</option>`;
      })
      .join('');

  openModal({
    title: existing ? 'Chỉnh sửa thông báo' : 'Soạn & Push thông báo tới học sinh',
    wide: true,
    bodyHtml: `
      <div class="ntf-modal-form">
        <div class="form-group">
          <label>Loại thông báo</label>
          <div class="ntf-seg-group is-4" id="ntfTypeSeg">
            <button type="button" class="ntf-seg-btn ${initType === 'manual' ? 'active' : ''}" data-ntf-type="manual">Thông báo chung</button>
            <button type="button" class="ntf-seg-btn ${initType === 'deadline' ? 'active' : ''}" data-ntf-type="deadline">Nhắc hạn nộp bài</button>
            <button type="button" class="ntf-seg-btn ${initType === 'post' ? 'active' : ''}" data-ntf-type="post">Nhắc bài viết</button>
            <button type="button" class="ntf-seg-btn ${initType === 'tuition' ? 'active' : ''}" data-ntf-type="tuition">Nhắc học phí</button>
          </div>
        </div>

        <div class="form-group ${initType === 'deadline' ? '' : 'hidden'}" id="ntfAsgPickWrap">
          <label for="ntfAsgSelect">Chọn bài tập cần nhắc hạn nộp</label>
          <select id="ntfAsgSelect" class="input-control">${buildAsgOptions(existing?.linkedAssignmentId || '')}</select>
          <label class="ntf-inline-check" style="margin-top:8px;">
            <input type="checkbox" id="ntfOnlyUnsub" ${existing ? (existing.onlyUnsubmitted ? 'checked' : '') : 'checked'} />
            <span>Chỉ gửi cho học sinh <strong>chưa nộp bài</strong></span>
          </label>
        </div>

        <div class="form-group ${initType === 'post' ? '' : 'hidden'}" id="ntfPostPickWrap">
          <label for="ntfPostSelect">Chọn bài viết liên kết</label>
          <select id="ntfPostSelect" class="input-control">${buildPostOptions(existing?.linkedPostId || '')}</select>
        </div>

        <div class="form-group ${initType === 'tuition' ? '' : 'hidden'}" id="ntfTuitionPickWrap">
          <label class="ntf-inline-check">
            <input type="checkbox" id="ntfOnlyUnpaid" ${existing ? (existing.onlyUnpaid ? 'checked' : '') : 'checked'} />
            <span>Chỉ gửi cho học sinh <strong>chưa nộp học phí</strong> tháng hiện tại</span>
          </label>
        </div>

        <div class="form-group">
          <label for="ntfTitleInp">Tiêu đề thông báo *</label>
          <input id="ntfTitleInp" class="input-control" type="text" placeholder="VD: Nhắc hạn nộp bài tập Chương II..." value="${escapeAttr(existing?.title || '')}" />
        </div>

        <div class="form-group">
          <label for="ntfBodyInp">Nội dung chi tiết</label>
          <textarea id="ntfBodyInp" class="input-control" rows="3" placeholder="Nội dung ngắn gọn hiển thị trên màn hình học sinh...">${escapeHtml(existing?.body || '')}</textarea>
        </div>

        <div class="form-group">
          <label>Đối tượng nhận</label>
          <div class="ntf-audience-row">
            <label class="ntf-inline-check">
              <input type="checkbox" id="ntfTargetAll" ${initTargetAll ? 'checked' : ''} />
              <span>Tất cả các lớp</span>
            </label>
            <div class="ntf-class-chips ${initTargetAll ? 'hidden' : ''}" id="ntfClassChips">
              ${
                classes.length === 0
                  ? `<span style="font-size:0.82rem; color:var(--text-muted);">Chưa có danh sách lớp.</span>`
                  : classes
                      .map(
                        (cls) => `
                          <label class="ntf-class-chip">
                            <input type="checkbox" value="${escapeAttr(cls)}" ${initTargetClasses.has(cls) ? 'checked' : ''} />
                            <span>${escapeHtml(cls)}</span>
                          </label>
                        `
                      )
                      .join('')
              }
            </div>
          </div>
        </div>

        <div class="form-group">
          <label>Thời điểm gửi (Push / Hẹn giờ)</label>
          <div class="ntf-mode-grid" id="ntfModeGrid">
            <label class="ntf-mode-opt ${initMode === 'now' ? 'is-selected' : ''}">
              <input type="radio" name="ntfSendMode" value="now" ${initMode === 'now' ? 'checked' : ''} />
              <div>
                <strong>Push ngay</strong>
                <span>Gửi tức thì khi bấm lưu</span>
              </div>
            </label>
            <label class="ntf-mode-opt ${initMode === 'schedule' ? 'is-selected' : ''}">
              <input type="radio" name="ntfSendMode" value="schedule" ${initMode === 'schedule' ? 'checked' : ''} />
              <div>
                <strong>Hẹn giờ gửi</strong>
                <span>Tự động gửi đúng thời điểm</span>
              </div>
            </label>
            <label class="ntf-mode-opt ${initMode === 'draft' ? 'is-selected' : ''}">
              <input type="radio" name="ntfSendMode" value="draft" ${initMode === 'draft' ? 'checked' : ''} />
              <div>
                <strong>Lưu nháp (tự Push)</strong>
                <span>Để sẵn, khi nào cần thì bấm Push</span>
              </div>
            </label>
          </div>

          <div class="ntf-sched-box ${initMode === 'schedule' ? '' : 'hidden'}" id="ntfSchedBox">
            <div class="form-row-2" style="gap:10px;">
              <div>
                <label for="ntfSchedDate" style="font-size:0.78rem;">Ngày gửi (dd/mm/yyyy)</label>
                <input id="ntfSchedDate" class="input-control" type="text" placeholder="dd/mm/yyyy" value="${escapeAttr(initSched.date || defaultVnDateTime(0).date)}" />
              </div>
              <div>
                <label for="ntfSchedTime" style="font-size:0.78rem;">Giờ gửi (HH:MM)</label>
                <input id="ntfSchedTime" class="input-control" type="text" placeholder="19:00" value="${escapeAttr(initSched.time || '19:00')}" />
              </div>
            </div>
            <div class="ntf-quick-presets" id="ntfQuickPresets">
              <button type="button" class="btn btn-secondary btn-sm" data-preset="before24">Trước hạn 24h</button>
              <button type="button" class="btn btn-secondary btn-sm" data-preset="before12">Trước hạn 12h</button>
              <button type="button" class="btn btn-secondary btn-sm" data-preset="before3">Trước hạn 3h</button>
              <button type="button" class="btn btn-secondary btn-sm" data-preset="today19">19:00 hôm nay</button>
              <button type="button" class="btn btn-secondary btn-sm" data-preset="tom7">07:00 sáng mai</button>
            </div>
          </div>
        </div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="mNtfCancel">Hủy</button>
      <button type="button" class="btn btn-primary" id="mNtfSave">
        ${initMode === 'now' ? 'Push ngay' : initMode === 'schedule' ? 'Lưu & Hẹn giờ' : 'Lưu bản nháp'}
      </button>
    `,
    onMount: (m) => {
      let curType = initType;
      const titleInp = m.querySelector('#ntfTitleInp');
      const bodyInp = m.querySelector('#ntfBodyInp');
      const asgWrap = m.querySelector('#ntfAsgPickWrap');
      const postWrap = m.querySelector('#ntfPostPickWrap');
      const tuitionWrap = m.querySelector('#ntfTuitionPickWrap');
      const asgSel = m.querySelector('#ntfAsgSelect');
      const postSel = m.querySelector('#ntfPostSelect');
      const onlyUnsubChk = m.querySelector('#ntfOnlyUnsub');
      const onlyUnpaidChk = m.querySelector('#ntfOnlyUnpaid');
      const targetAllChk = m.querySelector('#ntfTargetAll');
      const classChips = m.querySelector('#ntfClassChips');
      const schedBox = m.querySelector('#ntfSchedBox');
      const schedDate = m.querySelector('#ntfSchedDate');
      const schedTime = m.querySelector('#ntfSchedTime');
      const saveBtn = m.querySelector('#mNtfSave');

      const getSelectedMode = () => m.querySelector('input[name="ntfSendMode"]:checked')?.value || 'now';

      const syncModeUi = () => {
        const mode = getSelectedMode();
        m.querySelectorAll('.ntf-mode-opt').forEach((lbl) => {
          const inp = lbl.querySelector('input');
          lbl.classList.toggle('is-selected', inp?.value === mode);
        });
        schedBox.classList.toggle('hidden', mode !== 'schedule');
        saveBtn.textContent =
          mode === 'now' ? 'Push ngay' : mode === 'schedule' ? 'Lưu & Hẹn giờ' : 'Lưu bản nháp';
      };

      const applyClassSelection = (tAll, tClasses) => {
        const useAll = Boolean(tAll) || !(tClasses || []).length;
        targetAllChk.checked = useAll;
        classChips.classList.toggle('hidden', useAll);
        const set = new Set(tClasses || []);
        classChips.querySelectorAll('input[type="checkbox"]').forEach((c) => {
          c.checked = set.has(c.value);
        });
      };

      const fillTuitionDefaults = () => {
        const vnNow = new Date(Date.now() + 7 * 3600 * 1000);
        const ctx = { month: String(vnNow.getUTCMonth() + 1), year: String(vnNow.getUTCFullYear()) };
        titleInp.value = renderTpl(ns.tuitionReminder.title, ctx);
        bodyInp.value = renderTpl(ns.tuitionReminder.body, ctx);
      };

      const syncTypeUi = () => {
        m.querySelectorAll('[data-ntf-type]').forEach((b) => {
          b.classList.toggle('active', b.dataset.ntfType === curType);
        });
        asgWrap.classList.toggle('hidden', curType !== 'deadline');
        postWrap.classList.toggle('hidden', curType !== 'post');
        tuitionWrap.classList.toggle('hidden', curType !== 'tuition');
        m.querySelectorAll('[data-preset^="before"]').forEach((b) => {
          b.classList.toggle('hidden', curType !== 'deadline');
        });
      };

      m.querySelectorAll('[data-ntf-type]').forEach((btn) => {
        btn.addEventListener('click', () => {
          curType = btn.dataset.ntfType;
          syncTypeUi();
          if (!existing) {
            if (curType === 'tuition') {
              fillTuitionDefaults();
            } else if (curType === 'deadline' && assignments.length > 0 && !asgSel.value) {
              asgSel.value = assignments[0].id;
              asgSel.dispatchEvent(new Event('change'));
            } else if (curType === 'post' && posts.length > 0 && !postSel.value) {
              postSel.value = posts[0].id;
              postSel.dispatchEvent(new Event('change'));
            }
          }
        });
      });

      asgSel?.addEventListener('change', () => {
        const asg = assignments.find((a) => a.id === asgSel.value);
        if (!asg) return;
        const dueTxt = asg.dueAt ? formatDateTimeVN(asg.dueAt) : 'sớm nhất';
        const ctx = { title: asg.title || 'Bài tập', dueAt: dueTxt };
        titleInp.value = renderTpl(ns.assignmentTemplate.title, ctx);
        bodyInp.value = renderTpl(ns.assignmentTemplate.body, ctx);
        applyClassSelection(asg.assignAll, asg.targetClasses);
      });

      postSel?.addEventListener('change', () => {
        const post = posts.find((p) => p.id === postSel.value);
        if (!post) return;
        const snippet =
          String(post.content || '').replace(/\s+/g, ' ').trim().slice(0, 140) ||
          'Thầy vừa đăng bài viết mới trên bảng tin lớp học.';
        const ctx = { title: post.title || 'Bài viết mới', excerpt: snippet };
        titleInp.value = renderTpl(ns.postTemplate.title, ctx);
        bodyInp.value = renderTpl(ns.postTemplate.body, ctx);
        applyClassSelection(post.targetAll, post.targetClasses);
      });

      targetAllChk?.addEventListener('change', () => {
        classChips.classList.toggle('hidden', targetAllChk.checked);
      });

      m.querySelectorAll('input[name="ntfSendMode"]').forEach((r) => {
        r.addEventListener('change', syncModeUi);
      });

      m.querySelectorAll('[data-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = btn.dataset.preset;
          if (p === 'today19') {
            const pr = getTodayOrTomorrowPreset(19, 0);
            schedDate.value = pr.date;
            schedTime.value = pr.time;
            return;
          }
          if (p === 'tom7') {
            const pr = getTodayOrTomorrowPreset(7, 1);
            schedDate.value = pr.date;
            schedTime.value = pr.time;
            return;
          }
          const asg = assignments.find((a) => a.id === asgSel.value);
          if (!asg || !asg.dueAt) {
            showToast('Vui lòng chọn một bài tập có hạn nộp trước.', 'error');
            return;
          }
          const hrs = p === 'before24' ? 24 : p === 'before12' ? 12 : 3;
          const off = computeOffsetVnDateTime(asg.dueAt, hrs);
          if (off) {
            schedDate.value = off.date;
            schedTime.value = off.time;
          }
        });
      });

      syncTypeUi();
      syncModeUi();

      m.querySelector('#mNtfCancel')?.addEventListener('click', closeModal);
      saveBtn?.addEventListener('click', async () => {
        const title = titleInp.value.trim();
        if (!title) {
          showToast('Vui lòng nhập tiêu đề thông báo.', 'error');
          titleInp.focus();
          return;
        }
        const sendMode = getSelectedMode();
        let scheduledAt = '';
        if (sendMode === 'schedule') {
          scheduledAt = parseVnDateTimeToIso(schedDate.value.trim(), schedTime.value.trim());
          if (!scheduledAt) {
            showToast('Ngày/giờ hẹn gửi chưa đúng định dạng (dd/mm/yyyy và HH:MM).', 'error');
            return;
          }
        }
        const selectedClasses = targetAllChk.checked
          ? []
          : Array.from(classChips.querySelectorAll('input:checked')).map((c) => c.value);

        const payload = {
          type: curType,
          title,
          body: bodyInp.value.trim(),
          targetAll: targetAllChk.checked || selectedClasses.length === 0,
          targetClasses: selectedClasses,
          onlyUnsubmitted: curType === 'deadline' ? Boolean(onlyUnsubChk?.checked) : false,
          onlyUnpaid: curType === 'tuition' ? Boolean(onlyUnpaidChk?.checked) : false,
          linkedAssignmentId: curType === 'deadline' ? asgSel.value || '' : '',
          linkedPostId: curType === 'post' ? postSel.value || '' : '',
          sendMode,
          scheduledAt,
        };

        saveBtn.disabled = true;
        try {
          if (existing) {
            const res = await api.updateNotification(existing.id, payload);
            if (sendMode === 'now') {
              const t = describePushToast(res?.pushReport, 'Đã cập nhật & gửi thông báo!');
              showToast(t.msg, t.tone);
            } else {
              showToast(
                sendMode === 'schedule' ? 'Đã lưu lịch hẹn gửi thông báo!' : 'Đã lưu bản nháp thông báo!',
                'success'
              );
            }
          } else {
            const res = await api.createNotification(payload);
            if (sendMode === 'now') {
              const t = describePushToast(res?.pushReport, 'Đã gửi thông báo!');
              showToast(t.msg, t.tone);
            } else {
              showToast(
                sendMode === 'schedule'
                  ? 'Đã hẹn giờ gửi thông báo!'
                  : 'Đã lưu bản nháp — thầy có thể bấm Push bất cứ lúc nào!',
                'success'
              );
            }
          }
          closeModal();
          await onSaved?.();
        } catch (err) {
          showToast(err.message || 'Không thể lưu thông báo.', 'error');
          saveBtn.disabled = false;
        }
      });
    },
  });
}

export function bindNotificationsAdminEvents({
  rootEl,
  notifications = [],
  notificationSettings = null,
  posts = [],
  assignments = [],
  classes = [],
  state,
  uiHelpers,
  render,
  refresh,
}) {
  const { showToast, openModal, closeModal } = uiHelpers;

  const confirmAction = ({ title, message, confirmText = 'Xác nhận', danger = false }) =>
    new Promise((resolve) => {
      openModal({
        title,
        bodyHtml: `<p style="margin:0; font-size:0.9rem; color:var(--text-secondary); line-height:1.55;">${escapeHtml(message)}</p>`,
        footerHtml: `
          <button type="button" class="btn btn-secondary" id="mNtfConfirmCancel">Hủy</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="mNtfConfirmOk">${escapeHtml(confirmText)}</button>
        `,
        onMount: (m) => {
          m.querySelector('#mNtfConfirmCancel')?.addEventListener('click', () => {
            closeModal();
            resolve(false);
          });
          m.querySelector('#mNtfConfirmOk')?.addEventListener('click', () => {
            closeModal();
            resolve(true);
          });
        },
      });
    });

  rootEl.querySelectorAll('[data-ntf-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.notifFilter = btn.dataset.ntfFilter || 'all';
      render();
    });
  });

  rootEl.querySelector('#btnNewNotifManual')?.addEventListener('click', () => {
    openNotificationComposerModal({
      presetType: 'manual',
      posts,
      assignments,
      classes,
      notificationSettings,
      uiHelpers,
      onSaved: refresh,
    });
  });

  const openTplModal = () =>
    openNotificationSettingsModal({
      notificationSettings,
      uiHelpers,
      onSaved: refresh,
    });

  rootEl.querySelector('#btnNotifTemplates')?.addEventListener('click', openTplModal);
  rootEl.querySelector('#btnQuickTuitionRule')?.addEventListener('click', openTplModal);

  rootEl.querySelectorAll('[data-ntf-push]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.ntfPush;
      btn.disabled = true;
      btn.textContent = 'Đang gửi...';
      try {
        const res = await api.pushNotification(id, {});
        const t = describePushToast(res?.pushReport, 'Đã gửi thông báo!');
        showToast(t.msg, t.tone);
        await refresh();
      } catch (err) {
        showToast(err.message || 'Không thể gửi thông báo.', 'error');
        btn.disabled = false;
        btn.textContent = 'Push ngay';
      }
    });
  });

  rootEl.querySelectorAll('[data-ntf-repush]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.ntfRepush;
      const n = notifications.find((x) => x.id === id);
      const ok = await confirmAction({
        title: 'Push lại thông báo?',
        message: `Gửi nhắc lại "${n?.title || 'thông báo này'}" tới danh sách học sinh mục tiêu (sẽ báo mới lại trên chuông thông báo)?`,
        confirmText: 'Push lại ngay',
      });
      if (!ok) return;
      try {
        const res = await api.pushNotification(id, { resetRead: true });
        const t = describePushToast(res?.pushReport, 'Đã Push lại thông báo!');
        showToast(t.msg, t.tone);
        await refresh();
      } catch (err) {
        showToast(err.message || 'Không thể Push lại.', 'error');
      }
    });
  });

  rootEl.querySelectorAll('[data-ntf-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = notifications.find((x) => x.id === btn.dataset.ntfEdit);
      if (!n) return;
      openNotificationComposerModal({
        existing: n,
        posts,
        assignments,
        classes,
        notificationSettings,
        uiHelpers,
        onSaved: refresh,
      });
    });
  });

  rootEl.querySelectorAll('[data-ntf-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.ntfDel;
      const n = notifications.find((x) => x.id === id);
      const ok = await confirmAction({
        title: 'Xóa thông báo?',
        message: `Bạn có chắc muốn xóa thông báo "${n?.title || ''}" không?`,
        confirmText: 'Xóa',
        danger: true,
      });
      if (!ok) return;
      try {
        await api.deleteNotification(id);
        showToast('Đã xóa thông báo.', 'success');
        await refresh();
      } catch (err) {
        showToast(err.message || 'Không thể xóa thông báo.', 'error');
      }
    });
  });
}
