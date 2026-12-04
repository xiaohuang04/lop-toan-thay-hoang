import { api } from './api.js?v=20261204m';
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
  manual: { label: 'Thông báo', cls: 'ntf-tag-manual' },
};

function computeOffsetVnDateTime(dueIso, hoursBefore) {
  if (!dueIso) return null;
  const d = new Date(dueIso);
  if (Number.isNaN(d.getTime())) return null;
  const target = new Date(d.getTime() - hoursBefore * 3600 * 1000);
  // Convert to Asia/Ho_Chi_Minh (+07:00)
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

export function renderNotificationsAdminSection({
  notifications = [],
  posts = [],
  assignments = [],
  classes = [],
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
        <div class="ntf-admin-stats">
          <div class="ntf-stat-chip">
            <span class="ntf-stat-num">${total}</span>
            <span class="ntf-stat-lbl">Tổng thông báo</span>
          </div>
          <div class="ntf-stat-chip is-sched">
            <span class="ntf-stat-num">${scheduledCount}</span>
            <span class="ntf-stat-lbl">Đang hẹn giờ</span>
          </div>
          <div class="ntf-stat-chip is-draft">
            <span class="ntf-stat-num">${draftCount}</span>
            <span class="ntf-stat-lbl">Nháp chờ Push</span>
          </div>
          <div class="ntf-stat-chip is-sent">
            <span class="ntf-stat-num">${sentCount}</span>
            <span class="ntf-stat-lbl">Đã gửi</span>
          </div>
          <div class="ntf-stat-chip is-push" title="${pushEnabled ? 'Web Push VAPID đang hoạt động' : 'Chưa cài pywebpush'}">
            <span class="ntf-stat-num">${pushDevCount}</span>
            <span class="ntf-stat-lbl">Thiết bị bật Push</span>
          </div>
        </div>

        <div class="ntf-admin-actions">
          <button type="button" class="btn btn-primary btn-sm" id="btnNewNotifManual">
            + Soạn thông báo
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="btnNewNotifDeadline" ${assignments.length === 0 ? 'disabled title="Chưa có bài tập nào"' : ''}>
            + Nhắc hạn nộp bài
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="btnNewNotifPost" ${posts.length === 0 ? 'disabled title="Chưa có bài viết nào"' : ''}>
            + Nhắc bài viết mới
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="btnNotifCronInfo" title="Thiết lập gọi hẹn giờ tự động 24/7 miễn phí trên Render Free">
            Hẹn giờ 24/7
          </button>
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
                Thầy có thể soạn thông báo mới, hẹn giờ nhắc hạn nộp bài tập, hoặc bật tùy chọn gửi thông báo ngay khi đăng bài viết.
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
                          ${n.onlyUnsubmitted ? `<span class="badge badge-warning">Chỉ HS chưa nộp</span>` : ''}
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

export function openNotificationComposerModal({
  existing = null,
  presetType = 'manual',
  posts = [],
  assignments = [],
  classes = [],
  uiHelpers,
  onSaved,
}) {
  const { showToast, openModal, closeModal } = uiHelpers;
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
    title: existing ? 'Chỉnh sửa thông báo' : 'Tạo thông báo tới học sinh',
    wide: true,
    bodyHtml: `
      <div class="ntf-modal-form">
        <div class="form-group">
          <label>Loại thông báo</label>
          <div class="ntf-seg-group" id="ntfTypeSeg">
            <button type="button" class="ntf-seg-btn ${initType === 'manual' ? 'active' : ''}" data-ntf-type="manual">Thông báo chung</button>
            <button type="button" class="ntf-seg-btn ${initType === 'deadline' ? 'active' : ''}" data-ntf-type="deadline">Nhắc hạn nộp bài</button>
            <button type="button" class="ntf-seg-btn ${initType === 'post' ? 'active' : ''}" data-ntf-type="post">Nhắc bài viết mới</button>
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
      const asgSel = m.querySelector('#ntfAsgSelect');
      const postSel = m.querySelector('#ntfPostSelect');
      const onlyUnsubChk = m.querySelector('#ntfOnlyUnsub');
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

      const syncTypeUi = () => {
        m.querySelectorAll('[data-ntf-type]').forEach((b) => {
          b.classList.toggle('active', b.dataset.ntfType === curType);
        });
        asgWrap.classList.toggle('hidden', curType !== 'deadline');
        postWrap.classList.toggle('hidden', curType !== 'post');
        m.querySelectorAll('[data-preset^="before"]').forEach((b) => {
          b.classList.toggle('hidden', curType !== 'deadline');
        });
      };

      m.querySelectorAll('[data-ntf-type]').forEach((btn) => {
        btn.addEventListener('click', () => {
          curType = btn.dataset.ntfType;
          syncTypeUi();
        });
      });

      asgSel?.addEventListener('change', () => {
        const asg = assignments.find((a) => a.id === asgSel.value);
        if (!asg) return;
        const dueTxt = asg.dueAt ? formatDateTimeVN(asg.dueAt) : '';
        titleInp.value = `Nhắc hạn nộp: ${asg.title || 'Bài tập'}`;
        bodyInp.value = dueTxt
          ? `Hạn nộp vào ${dueTxt}. Các em nhớ hoàn thành và nộp bài đúng hạn nhé!`
          : 'Các em nhớ vào hoàn thành và nộp bài tập sớm nhé!';
        applyClassSelection(asg.assignAll, asg.targetClasses);
      });

      postSel?.addEventListener('change', () => {
        const post = posts.find((p) => p.id === postSel.value);
        if (!post) return;
        const snippet = String(post.content || '').replace(/\s+/g, ' ').trim().slice(0, 140);
        titleInp.value = post.title ? `Bài viết mới: ${post.title}` : 'Bài viết mới trên bảng tin lớp học';
        bodyInp.value = snippet || 'Thầy vừa đăng bài viết mới trên bảng tin lớp học.';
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

      // Auto-select first assignment/post when opening quick shortcut for new notification
      if (!existing && curType === 'deadline' && assignments.length > 0 && !asgSel.value) {
        asgSel.value = assignments[0].id;
        asgSel.dispatchEvent(new Event('change'));
      }
      if (!existing && curType === 'post' && posts.length > 0 && !postSel.value) {
        postSel.value = posts[0].id;
        postSel.dispatchEvent(new Event('change'));
      }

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
          linkedAssignmentId: curType === 'deadline' ? asgSel.value || '' : '',
          linkedPostId: curType === 'post' ? postSel.value || '' : '',
          sendMode,
          scheduledAt,
        };

        saveBtn.disabled = true;
        try {
          const describePushReport = (rep, fallback) => {
            if (!rep) return fallback;
            if (rep.delivered > 0 && rep.failed === 0) {
              return `Đã Push thành công tới ${rep.delivered} thiết bị học sinh!`;
            }
            if (rep.delivered > 0 && rep.failed > 0) {
              return `Đã Push tới ${rep.delivered} thiết bị (${rep.failed} thiết bị lỗi: ${(rep.errors || [])[0] || ''}).`;
            }
            if (rep.queued === 0) {
              return `${fallback} (Chưa có thiết bị HS nào bật Push nền).`;
            }
            return `Đã lưu chuông trong app, nhưng Push nền lỗi: ${(rep.errors || [])[0] || 'không rõ'}`;
          };

          if (existing) {
            const res = await api.updateNotification(existing.id, payload);
            showToast(
              sendMode === 'now'
                ? describePushReport(res?.pushReport, 'Đã cập nhật & gửi thông báo!')
                : sendMode === 'schedule'
                  ? 'Đã lưu lịch hẹn gửi thông báo!'
                  : 'Đã lưu bản nháp thông báo!',
              res?.pushReport?.failed > 0 && res?.pushReport?.delivered === 0 ? 'error' : 'success'
            );
          } else {
            const res = await api.createNotification(payload);
            showToast(
              sendMode === 'now'
                ? describePushReport(res?.pushReport, 'Đã gửi thông báo!')
                : sendMode === 'schedule'
                  ? 'Đã hẹn giờ gửi thông báo!'
                  : 'Đã lưu bản nháp — thầy có thể bấm Push bất cứ lúc nào!',
              res?.pushReport?.failed > 0 && res?.pushReport?.delivered === 0 ? 'error' : 'success'
            );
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
      uiHelpers,
      onSaved: refresh,
    });
  });

  rootEl.querySelector('#btnNewNotifDeadline')?.addEventListener('click', () => {
    openNotificationComposerModal({
      presetType: 'deadline',
      posts,
      assignments,
      classes,
      uiHelpers,
      onSaved: refresh,
    });
  });

  rootEl.querySelector('#btnNewNotifPost')?.addEventListener('click', () => {
    openNotificationComposerModal({
      presetType: 'post',
      posts,
      assignments,
      classes,
      uiHelpers,
      onSaved: refresh,
    });
  });

  rootEl.querySelector('#btnNotifCronInfo')?.addEventListener('click', () => {
    const cronUrl = `${window.location.origin}/api/cron/notifications`;
    openModal({
      title: 'Hẹn giờ thông báo 24/7 (miễn phí)',
      bodyHtml: `
        <p style="margin:0 0 10px; font-size:0.88rem; color:var(--text-secondary); line-height:1.55;">
          Khi thầy bấm <strong>Push ngay</strong>, thông báo nền nổ tức thì 100%. Riêng với các thông báo <strong>Hẹn giờ</strong> khi chạy trên Render gói miễn phí (server ngủ sau 15 phút không có truy cập), thầy có thể dán đường dẫn bên dưới vào dịch vụ miễn phí <strong>cron-job.org</strong> (chạy mỗi 5 phút):
        </p>
        <div style="display:flex; gap:8px; align-items:center;">
          <input id="inpCronNotifUrl" class="input-control" type="text" readonly value="${escapeAttr(cronUrl)}" style="font-family:var(--font-mono); font-size:0.82rem;" />
          <button type="button" class="btn btn-primary btn-sm" id="btnCopyCronUrl">Sao chép</button>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" id="mCronClose">Đóng</button>`,
      onMount: (m) => {
        m.querySelector('#mCronClose')?.addEventListener('click', closeModal);
        m.querySelector('#btnCopyCronUrl')?.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(cronUrl);
            showToast('Đã sao chép đường dẫn Cron!', 'success');
          } catch {
            m.querySelector('#inpCronNotifUrl')?.select();
          }
        });
      },
    });
  });

  rootEl.querySelectorAll('[data-ntf-push]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.ntfPush;
      btn.disabled = true;
      btn.textContent = 'Đang gửi...';
      try {
        const res = await api.pushNotification(id, {});
        const rep = res?.pushReport;
        if (rep && rep.delivered > 0) {
          showToast(`Đã Push thành công tới ${rep.delivered} thiết bị!`, 'success');
        } else if (rep && rep.failed > 0) {
          showToast(`Đã gửi chuông trong app, Push nền lỗi: ${(rep.errors || [])[0] || ''}`, 'error');
        } else {
          showToast('Đã gửi vào chuông trong app (chưa có thiết bị HS nào bật Push nền).', 'info');
        }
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
        const rep = res?.pushReport;
        if (rep && rep.delivered > 0) {
          showToast(`Đã Push lại thành công tới ${rep.delivered} thiết bị!`, 'success');
        } else if (rep && rep.failed > 0) {
          showToast(`Đã gửi chuông trong app, Push nền lỗi: ${(rep.errors || [])[0] || ''}`, 'error');
        } else {
          showToast('Đã gửi lại vào chuông trong app (chưa có thiết bị HS nào bật Push nền).', 'info');
        }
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
