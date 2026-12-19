import { api } from './api.js?v=20261205a';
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

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function isIosDevice() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent || '');
}

function isStandalonePwa() {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function syncHomeScreenBadge(count) {
  try {
    if (count > 0 && typeof navigator.setAppBadge === 'function') {
      navigator.setAppBadge(count).catch(() => {});
    } else if (count <= 0 && typeof navigator.clearAppBadge === 'function') {
      navigator.clearAppBadge().catch(() => {});
    }
  } catch {
    // ignore unsupported platforms
  }
}

const TYPE_LABEL = {
  post: 'Bài viết mới',
  deadline: 'Nhắc hạn nộp',
  tuition: 'Học phí',
  submission: 'Học sinh nộp bài',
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
  let pushSubscribed = false;
  let pushBusy = false;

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

  const isBellUser = (u) => Boolean(u && (u.role === 'student' || u.role === 'admin'));

  async function syncWebPushSubscription({ promptUser = false } = {}) {
    if (!isBellUser(currentUser)) return false;
    if (typeof Notification === 'undefined') return false;

    if (promptUser && Notification.permission === 'default') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        if (perm === 'denied') {
          showToast?.('Bạn đã chặn quyền thông báo trên trình duyệt.', 'info');
        }
        return false;
      }
    }

    if (Notification.permission !== 'granted') {
      pushSubscribed = false;
      return false;
    }

    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      pushSubscribed = true;
      return true;
    }

    try {
      let reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        reg = await navigator.serviceWorker.register('/sw.js');
      }
      reg = await navigator.serviceWorker.ready;
      const vapid = await api.getVapidPublicKey();
      if (!vapid?.enabled || !vapid?.publicKey) {
        pushSubscribed = false;
        if (promptUser) showToast?.('Máy chủ chưa bật Web Push (pywebpush).', 'error');
        return false;
      }
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapid.publicKey),
        });
      }
      await api.subscribePush(sub.toJSON());
      pushSubscribed = true;
      return true;
    } catch (err) {
      pushSubscribed = false;
      if (promptUser) {
        showToast?.(`Không thể đăng ký Push: ${err?.message || 'lỗi trình duyệt'}`, 'error');
      }
      return false;
    }
  }

  async function unsubscribeWebPush() {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager?.getSubscription();
        if (sub) {
          const ep = sub.endpoint;
          await sub.unsubscribe().catch(() => {});
          await api.unsubscribePush(ep).catch(() => {});
        }
      }
    } finally {
      pushSubscribed = false;
      showToast?.('Đã tắt thông báo đẩy trên thiết bị này.', 'info');
      renderPopover();
    }
  }

  async function fireForegroundNotification(ntf) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    // If real background Web Push is already subscribed, the SW `push` event already alerts the OS!
    if (pushSubscribed) return;
    const title = ntf.title || 'Lớp toán thầy Hoàng';
    const opts = {
      body: ntf.body || (currentUser?.role === 'admin' ? 'Có học sinh vừa nộp bài.' : 'Bạn có thông báo mới từ thầy Hoàng.'),
      icon: '/assets/icons/icon-192.png',
      badge: '/assets/icons/badge-96.png',
      tag: `${ntf.id}-${ntf.pushCount || 1}`,
      data: {
        url: '/lop-hoc',
        id: ntf.id,
        type: ntf.type,
        linkedPostId: ntf.linkedPostId || '',
        linkedAssignmentId: ntf.linkedAssignmentId || '',
        linkedSubmissionId: ntf.linkedSubmissionId || '',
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
      // ignore
    }
  }

  function updateBadge() {
    syncHomeScreenBadge(unreadCount);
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

  function renderPushStatusBar() {
    if (isIosDevice() && !isStandalonePwa()) {
      return `
        <div class="notif-perm-bar">
          <span>Trên iPhone: bấm <strong>Chia sẻ (↑) → Thêm vào MH chính</strong> rồi mở từ màn hình chính để bật thông báo khóa màn hình.</span>
        </div>
      `;
    }
    if (typeof Notification === 'undefined') return '';
    if (Notification.permission === 'denied') {
      return `
        <div class="notif-perm-bar is-muted">
          <span>Trình duyệt đang chặn thông báo. Có thể bật lại trong Cài đặt trang web.</span>
        </div>
      `;
    }
    if (Notification.permission === 'granted' && pushSubscribed) {
      return `
        <div class="notif-perm-bar is-active">
          <span>● Đã bật thông báo đẩy trên thiết bị này</span>
          <div style="display:flex; gap:6px; align-items:center;">
            <button type="button" class="notif-pop-markall" id="btnTestDeviceNotif">Thử gửi</button>
            <button type="button" class="notif-pop-markall" id="btnDisableDeviceNotif" style="color:var(--text-muted);">Tắt</button>
          </div>
        </div>
      `;
    }
    const promptTxt =
      currentUser?.role === 'admin'
        ? 'Bật thông báo đẩy để nhận báo ngay khi học sinh nộp bài (kể cả khi tắt app).'
        : 'Bật thông báo đẩy để nhận nhắc hạn nộp &amp; bài mới ngay cả khi tắt app.';
    return `
      <div class="notif-perm-bar">
        <span>${promptTxt}</span>
        <button type="button" class="btn btn-primary btn-sm" id="btnEnableDeviceNotif" ${pushBusy ? 'disabled' : ''}>
          ${pushBusy ? 'Đang bật...' : 'Bật ngay'}
        </button>
      </div>
    `;
  }

  function renderPopover() {
    if (!popover) return;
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

      ${renderPushStatusBar()}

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
      if (pushBusy) return;
      pushBusy = true;
      renderPopover();
      const ok = await syncWebPushSubscription({ promptUser: true });
      pushBusy = false;
      if (ok) {
        showToast?.('Đã bật thông báo đẩy thành công!', 'success');
      } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        showToast?.('Đã bật thông báo trên trình duyệt.', 'success');
      }
      renderPopover();
    });

    popover.querySelector('#btnDisableDeviceNotif')?.addEventListener('click', unsubscribeWebPush);

    popover.querySelector('#btnTestDeviceNotif')?.addEventListener('click', async () => {
      try {
        const res = await api.testStudentPush();
        const rep = res?.pushReport || {};
        if (rep.delivered > 0) {
          showToast?.(`Đã gửi thông báo thử tới ${rep.delivered} thiết bị!`, 'success');
        } else {
          showToast?.(
            `Không gửi được Push (${(rep.errors || [])[0] || 'kiểm tra cài đặt thông báo máy'}).`,
            'error'
          );
        }
      } catch (err) {
        showToast?.(err?.message || 'Không gửi được thông báo thử.', 'error');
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
    if (!isBellUser(currentUser)) return;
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
        fireForegroundNotification(top);
      }
    } catch {
      // ignore transient network errors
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
    if (!document.hidden && isBellUser(currentUser)) {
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
      pushSubscribed = false;
      items = [];
      unreadCount = 0;
      updateBadge();

      if (isBellUser(currentUser)) {
        wrap?.classList.remove('hidden');
        fetchNow({ silent: true });
        syncWebPushSubscription({ promptUser: false }).then(() => {
          if (isOpen) renderPopover();
        });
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
