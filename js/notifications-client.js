import { api } from './api.js?v=20261204j';
import { escapeHtml, escapeAttr, formatDateTimeVN } from './exam-engine.js?v=20261127p';

const SEEN_KEY_PREFIX = 'edulab_seen_ntfs_v1_';

function formatRelativeVN(isoStr) {
  if (!isoStr) return '';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return '';
  const diffSec = Math.floor((Date.now() - dt.getTime()) / 1000);
  if (diffSec < 60) return 'Vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  return formatDateTimeVN(isoStr);
}

const TYPE_LABEL = {
  post: 'Bài viết mới',
  deadline: 'Nhắc hạn nộp',
  manual: 'Thông báo',
};

export function registerPwaServiceWorker(onNotifClick) {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('message', (ev) => {
    if (ev.data?.type === 'EDULAB_NOTIF_CLICK' && typeof onNotifClick === 'function') {
      onNotifClick(ev.data.payload || {});
    }
  });
}

export function createStudentNotificationBell({ showToast, onNavigate }) {
  const wrap = document.getElementById('notifBellWrap');
  const trigger = document.getElementById('notifBellTrigger');
  const badge = document.getElementById('notifBellBadge');
  const popover = document.getElementById('notifPopover');

  let currentUser = null;
  let items = [];
  let unreadCount = 0;
  let isOpen = false;
  let pollTimer = null;
  let hasInitialFetch = false;

  const getSeenKey = () => `${SEEN_KEY_PREFIX}${currentUser?.id || 'anon'}`;

  const loadSeenMap = () => {
    try {
      const raw = localStorage.getItem(getSeenKey());
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  const saveSeenMap = (map) => {
    try {
      localStorage.setItem(getSeenKey(), JSON.stringify(map));
    } catch {
      // ignore storage quota
    }
  };

  async function fireDeviceNotification(ntf) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const title = ntf.title || 'Lớp toán thầy Hoàng';
    const opts = {
      body: ntf.body || 'Bạn có thông báo mới từ thầy Hoàng.',
      icon: '/assets/icons/icon-192.png',
      badge: '/assets/icons/icon-192.png',
      tag: `${ntf.id}-${ntf.pushCount || 1}`,
      data: {
        url: '/lop-hoc',
        id: ntf.id,
        type: ntf.type,
        linkedPostId: ntf.linkedPostId || '',
        linkedAssignmentId: ntf.linkedAssignmentId || '',
      },
    };
    try {
      const reg = await navigator.serviceWorker?.getRegistration?.();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, opts);
        return;
      }
      new Notification(title, opts);
    } catch {
      // ignore on browsers that block Notification constructor
    }
  }

  function updateBadge() {
    if (!badge) return;
    if (unreadCount > 0) {
      badge.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  function closePopover() {
    isOpen = false;
    popover?.classList.add('hidden');
    trigger?.setAttribute('aria-expanded', 'false');
  }

  function renderPopover() {
    if (!popover) return;
    const canAskPerm =
      typeof Notification !== 'undefined' && Notification.permission === 'default';
    const permDenied =
      typeof Notification !== 'undefined' && Notification.permission === 'denied';

    popover.innerHTML = `
      <div class="notif-pop-head">
        <div class="notif-pop-title">
          <strong>Thông báo</strong>
          ${unreadCount > 0 ? `<span class="badge badge-p1">${unreadCount} mới</span>` : ''}
        </div>
        ${
          unreadCount > 0
            ? `<button type="button" class="notif-pop-markall" id="btnNotifMarkAll">Đã đọc hết</button>`
            : ''
        }
      </div>

      ${
        canAskPerm
          ? `
            <div class="notif-perm-bar">
              <span>Bật thông báo trên thiết bị để nhận nhắc hạn nộp &amp; bài mới.</span>
              <button type="button" class="btn btn-primary btn-sm" id="btnEnableDeviceNotif">Bật ngay</button>
            </div>
          `
          : permDenied
            ? `<div class="notif-perm-bar is-muted"><span>Trình duyệt đang chặn thông báo. Có thể bật lại trong Cài đặt trang web.</span></div>`
            : ''
      }

      <div class="notif-pop-list">
        ${
          items.length === 0
            ? `<div class="notif-pop-empty">Chưa có thông báo nào.</div>`
            : items
                .map(
                  (n) => `
                    <button type="button" class="notif-pop-item ${n.isRead ? 'is-read' : 'is-unread'}" data-ntf-open="${escapeAttr(n.id)}">
                      <span class="notif-pop-dot" aria-hidden="true"></span>
                      <div class="notif-pop-content">
                        <div class="notif-pop-meta">
                          <span class="ntf-type-tag ntf-tag-${escapeAttr(n.type || 'manual')}">${escapeHtml(TYPE_LABEL[n.type] || 'Thông báo')}</span>
                          <span class="notif-pop-time">${escapeHtml(formatRelativeVN(n.sentAt))}</span>
                        </div>
                        <div class="notif-pop-item-title">${escapeHtml(n.title)}</div>
                        ${n.body ? `<div class="notif-pop-item-body">${escapeHtml(n.body)}</div>` : ''}
                      </div>
                    </button>
                  `
                )
                .join('')
        }
      </div>
    `;

    popover.querySelector('#btnNotifMarkAll')?.addEventListener('click', async () => {
      try {
        const res = await api.markNotificationsRead({ all: true });
        items = res.notifications || [];
        unreadCount = Number(res.unreadCount || 0);
        updateBadge();
        renderPopover();
      } catch {
        // ignore
      }
    });

    popover.querySelector('#btnEnableDeviceNotif')?.addEventListener('click', async () => {
      try {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          showToast?.('Đã bật thông báo trên thiết bị thành công!', 'success');
        } else if (perm === 'denied') {
          showToast?.('Bạn đã tắt quyền thông báo trên trình duyệt.', 'info');
        }
        renderPopover();
      } catch {
        // ignore
      }
    });

    popover.querySelectorAll('[data-ntf-open]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.ntfOpen;
        const ntf = items.find((x) => x.id === id);
        closePopover();
        if (ntf && !ntf.isRead) {
          ntf.isRead = true;
          unreadCount = Math.max(0, unreadCount - 1);
          updateBadge();
          api.markNotificationsRead({ id }).catch(() => {});
        }
        if (ntf && typeof onNavigate === 'function') {
          onNavigate(ntf);
        }
      });
    });
  }

  async function fetchNow({ silent = false } = {}) {
    if (!currentUser || currentUser.role !== 'student') return;
    try {
      const res = await api.getStudentNotifications();
      const nextItems = res.notifications || [];
      unreadCount = Number(res.unreadCount || 0);
      items = nextItems;
      updateBadge();
      if (isOpen) renderPopover();

      const seen = loadSeenMap();
      const newlyArrived = [];
      for (const n of nextItems) {
        const sig = `${n.pushCount || 1}:${n.sentAt || ''}`;
        if (seen[n.id] !== sig) {
          if (hasInitialFetch && !silent && !n.isRead) {
            newlyArrived.push(n);
          }
          seen[n.id] = sig;
        }
      }
      saveSeenMap(seen);
      hasInitialFetch = true;

      if (newlyArrived.length > 0) {
        const top = newlyArrived[0];
        showToast?.(`${top.title}`, 'info');
        fireDeviceNotification(top);
      }
    } catch {
      // ignore transient network errors during background poll
    }
  }

  trigger?.addEventListener('click', (e) => {
    e.stopPropagation();
    isOpen = !isOpen;
    if (isOpen) {
      renderPopover();
      popover?.classList.remove('hidden');
      trigger.setAttribute('aria-expanded', 'true');
      fetchNow({ silent: true });
    } else {
      closePopover();
    }
  });

  document.addEventListener('click', (e) => {
    if (isOpen && wrap && !wrap.contains(e.target)) {
      closePopover();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) closePopover();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && currentUser?.role === 'student') {
      fetchNow({ silent: false });
    }
  });

  return {
    setUser(user) {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
      closePopover();
      currentUser = user || null;
      hasInitialFetch = false;
      items = [];
      unreadCount = 0;
      updateBadge();

      if (currentUser && currentUser.role === 'student') {
        wrap?.classList.remove('hidden');
        fetchNow({ silent: true });
        pollTimer = setInterval(() => fetchNow({ silent: false }), 25000);
      } else {
        wrap?.classList.add('hidden');
      }
    },
    refreshNow() {
      return fetchNow({ silent: false });
    },
  };
}
