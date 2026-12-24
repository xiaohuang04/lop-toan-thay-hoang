import { api } from './api.js?v=20261220o';
import { escapeHtml, escapeAttr } from './exam-engine.js?v=20261127p';
import { createSkyGarden3D } from './sky-garden-3d.js?v=20261224m';
import { renderPlantAvatar } from './sky-garden-avatars.js?v=20261219a';
import { renderCosmeticIcon } from './sky-garden-cosmetics-icons.js?v=20261220o';
import { createHouseInteriorController } from './sky-garden-interior-ui.js?v=20261224m';

const STAGE_NAMES = ['Hạt mầm', 'Cây non', 'Đang ra nụ', 'Trưởng thành'];
const CATEGORY_BADGE_MAP = {
  fruit: { label: 'Ăn quả', fullLabel: 'Cây ăn quả', cls: 'is-fruit', unit: 'quả' },
  flower: { label: 'Hoa', fullLabel: 'Cây hoa', cls: 'is-flower', unit: 'phấn hoa' },
  ornamental: { label: 'Cây cảnh', fullLabel: 'Cây cảnh', cls: 'is-ornamental', unit: 'tinh túy' },
};
const RARITY_BADGE_MAP = {
  common: { label: 'Thường', cls: 'is-common', rate: '50%' },
  rare: { label: 'Hiếm', cls: 'is-rare', rate: '28%' },
  epic: { label: 'Sử thi', cls: 'is-epic', rate: '15%' },
  legendary: { label: 'Huyền thoại', cls: 'is-legendary', rate: '6%' },
  mythic: { label: 'Thần thoại', cls: 'is-mythic', rate: '1%' },
};

// Bespoke minimalist thin-stroke SVG icon set (zero raw emojis!)
const ICON_PATHS = {
  exit: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><line x1="12" y1="2.5" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="21.5"/><line x1="4.9" y1="4.9" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="19.1" y2="19.1"/><line x1="2.5" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="21.5" y2="12"/><line x1="4.9" y1="19.1" x2="6.7" y2="17.3"/><line x1="17.3" y1="6.7" x2="19.1" y2="4.9"/>',
  sunset: '<path d="M17 18a5 5 0 0 0-10 0"/><line x1="12" y1="9" x2="12" y2="2"/><line x1="4.22" y1="10.22" x2="5.64" y2="11.64"/><line x1="1" y1="18" x2="3" y2="18"/><line x1="21" y1="18" x2="23" y2="18"/><line x1="18.36" y1="11.64" x2="19.78" y2="10.22"/><line x1="23" y1="22" x2="1" y2="22"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  mountain: '<path d="M3 20h18L14 6l-4 7-3-4-4 11z"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 13.8"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/>',
  sprout: '<path d="M12 21v-8"/><path d="M12 13c0-4.5-3.5-8-8-8 0 4.5 3.5 8 8 8z"/><path d="M12 11c0-3.8 3-6.8 6.8-6.8 0 3.8-3 6.8-6.8 6.8z"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10.5 3 12 8 12 8s1.5-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  bag: '<path d="M6 7h12l1.2 12.2A2 2 0 0 1 17.2 21H6.8a2 2 0 0 1-2-1.8L6 7z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 21h16"/><path d="M10 14.7V17c0 .6-.5 1-1 1.2C7.8 18.8 7 20.2 7 21"/><path d="M14 14.7V17c0 .6.5 1 1 1.2 1.2.6 2 2 2 2.8"/><path d="M18 3H6v6a6 6 0 0 0 12 0V3z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  alert: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  steal: '<path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2a8 8 0 0 1-6.5-3.4L3 14a2 2 0 0 1 3-2.6L8 13"/>',
  harvest: '<path d="M5 10h14l-1.5 9a2 2 0 0 1-2 1.7h-7a2 2 0 0 1-2-1.7L5 10z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/><line x1="9" y1="14" x2="9" y2="17"/><line x1="15" y1="14" x2="15" y2="17"/>',
  home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9 21v-6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6"/>',
  paw: '<circle cx="11" cy="5.5" r="2"/><circle cx="17.5" cy="8" r="2"/><circle cx="6.5" cy="9" r="2"/><circle cx="19" cy="14" r="1.8"/><path d="M12 11.5c-3.1 0-5.4 2.4-5.4 5 0 2 1.5 3.3 3.4 3.3 1 0 1.4-.3 2-.3s1 .3 2 .3c1.9 0 3.4-1.3 3.4-3.3 0-2.6-2.3-5-5.4-5z"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1.2" fill="currentColor"/><circle cx="17.5" cy="10.5" r="1.2" fill="currentColor"/><circle cx="8.5" cy="7.5" r="1.2" fill="currentColor"/><circle cx="6.5" cy="12.5" r="1.2" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.7-.7 1.7-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/>',
  bug: '<path d="M8 2l1.88 1.88"/><path d="M14.12 3.88L16 2"/><path d="M9 7.13v-1a3 3 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6z"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/>',
  swap: '<polyline points="16 3 21 8 16 13"/><line x1="21" y1="8" x2="7" y2="8"/><polyline points="8 21 3 16 8 11"/><line x1="3" y1="16" x2="17" y2="16"/>',
  broom: '<path d="M19 3l-7 7"/><path d="M11 10l-4 1-4 7 6 3 5-6 1-4z"/><path d="M5 17l4 2"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
  crown: '<path d="M2 18h20L20 7l-4.5 4L12 4 8.5 11 4 7l-2 11z"/>',
  bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  archive: '<rect x="2" y="4" width="20" height="5" rx="1.5"/><path d="M4 9v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9"/><line x1="10" y1="13" x2="14" y2="13"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
  search: '<circle cx="11" cy="11" r="7.5"/><line x1="20.5" y1="20.5" x2="16.3" y2="16.3"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.1-2.3 3.7"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/>',
  arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
};

function sgIcon(name, size = 16, cls = '') {
  const path = ICON_PATHS[name] || ICON_PATHS.sparkle;
  return `<svg class="sg-ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

function fmtCountdown(totalSec) {
  const s = Math.max(0, Math.floor(Number(totalSec) || 0));
  if (s <= 0) return 'Sẵn sàng';
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d} ngày ${h}g`;
  if (h > 0) return `${h}g ${String(m).padStart(2, '0')}p`;
  if (m > 0) return `${m}p ${String(sec).padStart(2, '0')}s`;
  return `${sec}s`;
}

function fmtTimeShort(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm} ${hh}:${mi}`;
  } catch {
    return '';
  }
}

function fmtCooldownLabel(mins) {
  const m = Number(mins) || 120;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (rem === 0) return `${h}h/lần`;
  return `${h}g${rem}p/lần`;
}

function computeRealtimeTheme(serverHourOverride = null) {
  // Always follow real-time Vietnam clock (UTC+7)
  let h;
  if (serverHourOverride !== null && Number.isFinite(Number(serverHourOverride))) {
    h = Number(serverHourOverride);
  } else {
    const nowUtc = Date.now();
    const vnDate = new Date(nowUtc + 7 * 3600 * 1000);
    h = vnDate.getUTCHours();
  }
  if (h >= 19 || h < 5) return 'night';
  if (h >= 16 && h < 19) return 'sunset';
  return 'day';
}

function renderAvatarChip(avatar, name) {
  const ini = String(name || 'H')
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase() || 'HS';
  if (avatar) {
    return `<img class="sg-av-img" src="${escapeAttr(avatar)}" alt="${escapeAttr(name || '')}" loading="lazy" />`;
  }
  return `<span class="sg-av-ini">${escapeHtml(ini)}</span>`;
}

export function createSkyGardenController({ uiHelpers, getUser, onExit }) {
  const { showToast, openModal, closeModal } = uiHelpers;

  let overlayEl = null;
  let engine3d = null;
  let interiorCtrl = null;
  let tickInterval = null;
  let themeInterval = null;
  let keydownHandler = null;
  let mounted = false;

  const state = {
    loading: false,
    catalog: [],
    catalogById: {},
    rarities: {},
    myGarden: null,
    activeGarden: null,
    neighbors: [],
    selectedSlot: -1, // -1 = no pot inspector open (panoramic view); >= 0 shows floating pot card
    swapSourceSlot: -1, // >= 0 when user is picking target pot to swap positions (Free!)
    house3dMenuOpen: false, // 3D floating bar above neighbor house (no popup modal)
    openDrawer: null, // null | 'shop' | 'pets' | 'neighbors' | 'bag' | 'almanac' | 'thefts'
    shopTab: 'house', // 'house' | 'biome' | 'decor'
    entryReportOpen: false,
    entryReportShown: false,
    entryReportUnreadCount: 0,
    loadedAtMs: Date.now(),
    lastUserId: '',
    busy: false,
    neighborSearch: '',
    almanacFilter: 'all', // 'all' | 'fruit' | 'flower' | 'ornamental'
    localThemeOverride: null, // null | 'day' | 'sunset' | 'night' (local admin only)
  };

  function isAdmin() {
    return getUser?.()?.role === 'admin';
  }

  function isLocalAdmin() {
    const h = window.location?.hostname || '';
    return isAdmin() && (h === 'localhost' || h === '127.0.0.1');
  }

  function elapsedSinceLoad() {
    return Math.max(0, Math.floor((Date.now() - state.loadedAtMs) / 1000));
  }

  function liveSlotSecondsUntilWater(slot) {
    if (!slot) return 0;
    if (slot.isMature && !slot.needsReWater) return 0;
    return Math.max(0, (Number(slot.secondsUntilWater) || 0) - elapsedSinceLoad());
  }

  function liveSlotSecondsUntilExpire(slot) {
    if (!slot || !slot.isMature || slot.category !== 'ornamental') return 0;
    return Math.max(0, (Number(slot.secondsUntilExpire) || 0) - elapsedSinceLoad());
  }

  function syncRealtimeTheme(serverHour = null) {
    const theme = state.localThemeOverride || computeRealtimeTheme(serverHour);
    engine3d?.setTheme(theme);
    interiorCtrl?.setSkyTheme(theme);
  }

  function renderLocalAdminLightBar() {
    if (!overlayEl) return;
    const el = overlayEl.querySelector('#sgAdminLightBar');
    if (!el) return;
    if (!isLocalAdmin()) {
      el.style.display = 'none';
      el.innerHTML = '';
      return;
    }
    const cur = state.localThemeOverride || engine3d?.getTheme?.() || computeRealtimeTheme();
    el.style.display = 'inline-flex';
    el.innerHTML = `
      <button type="button" class="sg-light-btn ${cur === 'day' ? 'is-active' : ''}" data-admin-light="day" title="Ánh sáng Ban ngày">
        ${sgIcon('sun', 14)}<span>Ngày</span>
      </button>
      <button type="button" class="sg-light-btn ${cur === 'sunset' ? 'is-active' : ''}" data-admin-light="sunset" title="Ánh sáng Hoàng hôn">
        ${sgIcon('sunset', 14)}<span>Hoàng hôn</span>
      </button>
      <button type="button" class="sg-light-btn ${cur === 'night' ? 'is-active' : ''}" data-admin-light="night" title="Ánh sáng Ban đêm">
        ${sgIcon('moon', 14)}<span>Đêm</span>
      </button>
    `;
    el.querySelectorAll('[data-admin-light]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-admin-light');
        state.localThemeOverride = mode;
        engine3d?.setTheme(mode);
        interiorCtrl?.setSkyTheme(mode);
        renderLocalAdminLightBar();
      });
    });
  }

  function applyGardenResponse(gardenData, { keepSelection = true, isOwn = null } = {}) {
    if (!gardenData) return;
    state.loadedAtMs = Date.now();
    state.activeGarden = gardenData;
    if (isOwn === true || gardenData.isOwner) {
      state.myGarden = gardenData;
    }
    if (!keepSelection) {
      state.selectedSlot = -1;
      state.house3dMenuOpen = false;
    }
    if (engine3d) {
      syncRealtimeTheme(gardenData.serverHour ?? null);
      engine3d.setGardenData(gardenData, state.selectedSlot);
    }
    interiorCtrl?.updateGarden(gardenData);
    renderAllLayers();
  }

  function enterHouseInterior(initialStation = null) {
    if (!state.activeGarden) return;
    state.house3dMenuOpen = false;
    state.openDrawer = null;
    state.selectedSlot = -1;
    engine3d?.setSelectedSlot(-1);
    renderAllLayers();
    if (!interiorCtrl) {
      interiorCtrl = createHouseInteriorController({
        showToast,
        onGardenUpdated: (nextGarden) => {
          applyGardenResponse(nextGarden, { keepSelection: false, isOwn: Boolean(nextGarden?.isOwner) });
        },
        onClose: () => {
          renderAllLayers();
        },
      });
    }
    const curTheme = state.localThemeOverride || engine3d?.getTheme?.() || computeRealtimeTheme(state.activeGarden.serverHour ?? null);
    interiorCtrl.open(state.activeGarden, curTheme, initialStation);
  }

  async function handleUseHouseItem(itemType, slotIndex) {
    if (state.busy) return;
    state.busy = true;
    try {
      const res = await api.useSkyGardenHouseItem({ itemType, slotIndex });
      state.busy = false;
      applyGardenResponse(res.garden, { keepSelection: true, isOwn: true });
      if (itemType === 'miracle_water') {
        engine3d?.playWaterEffect(slotIndex);
        showToast('Đã dùng Bình Nước Thần tưới ngay lập tức!', 'success');
      } else if (itemType === 'ward_charm') {
        engine3d?.playHarvestEffect(slotIndex);
        showToast('Đã dán Bùa Che Chở bảo vệ chậu cây 12 giờ!', 'success');
      }
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Không thể dùng vật phẩm này.', 'error');
    }
  }

  async function loadMyGarden({ silent = false, keepSelection = false } = {}) {
    if (!silent) {
      state.loading = true;
      renderAllLayers();
    }
    try {
      const res = await api.getSkyGarden();
      state.catalog = Array.isArray(res.catalog) ? res.catalog : [];
      state.catalogById = Object.fromEntries(state.catalog.map((p) => [p.id, p]));
      state.rarities = res.rarities || {};
      state.neighbors = Array.isArray(res.neighbors) ? res.neighbors : [];
      state.loading = false;
      const shouldShowEntryReport = !silent && !state.entryReportShown && Boolean(res.garden?.isOwner);
      if (shouldShowEntryReport) {
        state.entryReportShown = true;
        state.entryReportUnreadCount = Math.max(0, Number(res.garden?.unreadThefts || 0));
        state.entryReportOpen = true;
      }
      applyGardenResponse(res.garden, { keepSelection, isOwn: true });
    } catch (err) {
      state.loading = false;
      showToast(err?.message || 'Không thể tải Khu Vườn Trên Mây.', 'error');
      renderAllLayers();
    }
  }

  async function visitNeighbor(userId) {
    if (!userId || state.busy) return;
    const myId = state.myGarden?.owner?.id || getUser?.()?.id;
    if (String(userId) === String(myId)) {
      state.openDrawer = null;
      await loadMyGarden({ keepSelection: false });
      return;
    }
    state.busy = true;
    try {
      const res = await api.visitSkyGarden(userId);
      state.busy = false;
      state.openDrawer = null;
      applyGardenResponse(res.garden, { keepSelection: false, isOwn: false });
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Không thể ghé thăm khu vườn này.', 'error');
    }
  }

  async function refreshNeighborsSilently() {
    try {
      const res = await api.getSkyGardenNeighbors();
      if (Array.isArray(res.neighbors)) {
        state.neighbors = res.neighbors;
        if (state.openDrawer === 'neighbors') renderDrawer();
      }
    } catch {}
  }

  // =========================================================================
  // ACTIONS
  // =========================================================================
  async function handlePlant(slotIndex, speciesId) {
    if (state.busy) return;
    state.busy = true;
    try {
      const res = await api.plantSkyGarden({ slotIndex, speciesId });
      state.busy = false;
      applyGardenResponse(res.garden, { keepSelection: true, isOwn: true });
      engine3d?.playHarvestEffect(slotIndex, '#4ade80');
      refreshNeighborsSilently();
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Không thể trồng hạt giống này.', 'error');
    }
  }

  async function handleWater(slotIndex, adminFastForward = false) {
    if (state.busy) return;
    state.busy = true;
    try {
      const res = await api.waterSkyGarden({ slotIndex, adminFastForward });
      state.busy = false;
      const r = res.result || {};
      engine3d?.playWaterEffect(slotIndex, Boolean(r.justMatured));
      applyGardenResponse(res.garden, { keepSelection: true, isOwn: true });
      refreshNeighborsSilently();
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Chưa tới giờ tưới cây này.', 'warning');
      loadMyGarden({ silent: true, keepSelection: true });
    }
  }

  async function handleHarvest(slotIndex) {
    if (state.busy) return;
    state.busy = true;
    try {
      const res = await api.harvestSkyGarden({ slotIndex });
      state.busy = false;
      const r = res.result || {};
      engine3d?.playHarvestEffect(slotIndex, r.species?.colors?.fruit || '#fbbf24');
      applyGardenResponse(res.garden, { keepSelection: true, isOwn: true });
      refreshNeighborsSilently();
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Không thể thu hoạch.', 'error');
    }
  }

  async function handleSteal(slotIndex) {
    const g = state.activeGarden;
    if (!g || g.isOwner || state.busy) return;
    state.busy = true;
    try {
      const res = await api.stealSkyGarden({ ownerUserId: g.owner.id, slotIndex });
      state.busy = false;
      if (res.result?.blockedByGuardDog) {
        showToast('Cún Canh Vườn của chủ nhà đã sủa đuổi bạn! (Mất 1 lượt phá)', 'warning');
      } else {
        engine3d?.playStealEffect(slotIndex);
      }
      applyGardenResponse(res.garden, { keepSelection: true, isOwn: false });
      refreshNeighborsSilently();
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Không thể hái trộm chậu này.', 'warning');
    }
  }

  async function handleSabotage(slotIndex) {
    const g = state.activeGarden;
    if (!g || g.isOwner || state.busy) return;
    state.busy = true;
    try {
      const res = await api.sabotageSkyGarden({ ownerUserId: g.owner.id, slotIndex });
      state.busy = false;
      const r = res.result || {};
      if (r.blockedByGuardDog) {
        showToast('Cún Canh Vườn của chủ nhà đã sủa đuổi bạn! (Mất 1 lượt phá)', 'warning');
      } else {
        engine3d?.playSabotageEffect(slotIndex, r.kind || 'worm');
      }
      applyGardenResponse(res.garden, { keepSelection: true, isOwn: false });
      refreshNeighborsSilently();
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Không thể phá chậu này.', 'warning');
    }
  }

  async function handleCleanSlot(slotIndex) {
    if (state.busy) return;
    state.busy = true;
    try {
      const res = await api.cleanSkyGardenSlot(slotIndex);
      state.busy = false;
      engine3d?.playCleanEffect(slotIndex);
      applyGardenResponse(res.garden, { keepSelection: true, isOwn: true });
      refreshNeighborsSilently();
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Không thể dọn chậu này.', 'error');
    }
  }

  async function handlePrankHouse(kind) {
    const g = state.activeGarden;
    if (!g || g.isOwner || state.busy) return;
    state.busy = true;
    try {
      const res = await api.prankSkyGardenHouse({ ownerUserId: g.owner.id, kind });
      state.busy = false;
      state.house3dMenuOpen = false;
      closeHouseRenameModal();
      if (res.result?.blockedByGuardDog) {
        showToast('Cún Canh Vườn đã sủa đuổi bạn khỏi mái nhà!', 'warning');
      } else {
        engine3d?.playHouseCelebration();
      }
      applyGardenResponse(res.garden, { keepSelection: false, isOwn: false });
      refreshNeighborsSilently();
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Không thể trêu ngôi nhà này.', 'warning');
    }
  }

  async function handleCleanHouse() {
    if (state.busy) return;
    state.busy = true;
    try {
      const res = await api.cleanSkyGardenHouse();
      state.busy = false;
      closeHouseRenameModal();
      engine3d?.playHouseCelebration();
      applyGardenResponse(res.garden, { keepSelection: false, isOwn: true });
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Không thể dọn nhà.', 'error');
    }
  }

  async function handleSwapSlots(slotA, slotB) {
    if (state.busy) return;
    state.busy = true;
    try {
      const res = await api.swapSkyGardenSlots(slotA, slotB);
      state.busy = false;
      state.swapSourceSlot = -1;
      state.selectedSlot = slotB;
      applyGardenResponse(res.garden, { keepSelection: true, isOwn: true });
      engine3d?.playCleanEffect(slotB);
    } catch (err) {
      state.busy = false;
      state.swapSourceSlot = -1;
      showToast(err?.message || 'Không thể đổi vị trí chậu.', 'error');
      renderAllLayers();
    }
  }

  async function handleCustomize(payload, { celebrateHouse = false } = {}) {
    if (state.busy) return false;
    state.busy = true;
    try {
      const res = await api.customizeSkyGarden(payload);
      state.busy = false;
      applyGardenResponse(res.garden, { keepSelection: true, isOwn: true });
      if (celebrateHouse) engine3d?.playHouseCelebration();
      return true;
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Không thể cập nhật trang trí.', 'warning');
      return false;
    }
  }

  function formatSecurityEventHtml(it) {
    const et = it.eventType || 'steal';
    const clsTag = it.thiefClass ? ` <span class="sg-cls-tag">${escapeHtml(it.thiefClass)}</span>` : '';
    const who = `<strong>${escapeHtml(it.thiefName || 'Ẩn danh')}</strong>${clsTag}`;
    if (et === 'guard_blocked') {
      return {
        ico: 'shield',
        line: `Cún Canh Vườn đã sủa đuổi ${who} khi lẻn vào <strong>${escapeHtml(it.speciesName || 'khu vườn')}</strong>`,
        badge: 'Cún bảo vệ',
        lossTxt: '',
      };
    }
    if (et === 'worm') {
      return {
        ico: 'bug',
        line: `${who} đã thả <strong>Sâu Lười</strong> vào chậu <strong>${escapeHtml(it.speciesName || 'cây')}</strong> (+30p chờ tưới)`,
        badge: 'Thả sâu',
        lossTxt: '',
      };
    }
    if (et === 'weed') {
      return {
        ico: 'leaf',
        line: `${who} đã gieo <strong>Cỏ Dại</strong> vào chậu <strong>${escapeHtml(it.speciesName || 'cây')}</strong> (-15% Sinh khí)`,
        badge: 'Gieo cỏ',
        lossTxt: '',
      };
    }
    if (et === 'house_prank') {
      const pLbl = it.prankKind === 'cobweb' ? 'treo mạng nhện' : 'bắn sơn màu';
      return {
        ico: 'home',
        line: `${who} đã <strong>${pLbl}</strong> lên ngôi nhà đỉnh mây của bạn`,
        badge: 'Trêu nhà',
        lossTxt: '',
      };
    }
    const verb = it.category === 'flower' ? 'đã trộm' : 'đã hái trộm';
    const lossTxt = Number(it.pointsLost || 0) > 0 ? ` · <b class="sg-loss-txt">-${it.pointsLost} Giọt Nắng</b>` : '';
    return {
      ico: 'steal',
      line: `${who} ${verb} <strong>1 ${escapeHtml(it.fruitName || 'quả')}</strong>`,
      badge: it.speciesName || 'Trộm quả',
      lossTxt,
    };
  }

  async function handleUnlockSlot() {
    if (state.busy) return;
    state.busy = true;
    try {
      const res = await api.unlockSkyGardenSlot();
      state.busy = false;
      const newIdx = Math.max(0, (res.result?.unlockedSlots || 7) - 1);
      state.selectedSlot = newIdx;
      applyGardenResponse(res.garden, { keepSelection: true, isOwn: true });
      engine3d?.playHarvestEffect(newIdx, '#38bdf8');
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Chưa đủ Giọt Nắng để mở ô mới.', 'warning');
    }
  }

  async function handleClearSlot(slotIndex) {
    const slot = state.activeGarden?.slots?.[slotIndex];
    if (!slot || state.busy) return;
    const msg = slot.isMature
      ? `Cất "${slot.name}" vào Kệ Sưu Tầm để trống Ô #${slotIndex + 1} trồng hạt giống mới?`
      : `Nhổ bỏ cây non "${slot.name}" ở Ô #${slotIndex + 1}? (Hạt đã trồng sẽ không hoàn lại)`;
    if (!window.confirm(msg)) return;
    state.busy = true;
    try {
      const res = await api.clearSkyGardenSlot({ slotIndex });
      state.busy = false;
      applyGardenResponse(res.garden, { keepSelection: true, isOwn: true });
      refreshNeighborsSilently();
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Không thể dọn chậu.', 'error');
    }
  }

  function openSeedBoxModal(boxId = null) {
    const g = state.myGarden || state.activeGarden;
    const boxes = g?.pendingBoxes || [];
    if (!boxes.length) {
      showToast('Chưa có Hộp Hạt Giống nào. Làm bài kiểm tra, bài tập hoặc game ôn tập để nhận hộp mới.', 'info');
      return;
    }
    const targetBox = (boxId ? boxes.find((b) => b.id === boxId) : boxes[0]) || boxes[0];
    openModal({
      title: 'Mở Hộp Hạt Giống',
      bodyHtml: `
        <div class="sg-gacha-box-wrap" id="sgGachaWrap">
          <div class="sg-gacha-crate" id="sgGachaCrate">
            <div class="sg-gacha-icon-orb">${sgIcon('gift', 40)}</div>
            <div class="sg-gacha-src">${escapeHtml(targetBox.sourceLabel || 'Phần thưởng học tập')}</div>
            <p class="sg-gacha-hint">Nhấn nút bên dưới để mở khóa hạt giống bí ẩn</p>
          </div>
          <div class="sg-gacha-reveal hidden" id="sgGachaReveal"></div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="sg-btn sg-btn-ghost" id="sgGachaClose">Đóng</button>
        <button type="button" class="sg-btn sg-btn-primary" id="sgGachaOpenBtn">${sgIcon('sparkle', 15)}<span>Mở hộp (${boxes.length})</span></button>
      `,
      onMount: (m) => {
        m.querySelector('#sgGachaClose')?.addEventListener('click', closeModal);
        const openBtn = m.querySelector('#sgGachaOpenBtn');
        openBtn?.addEventListener('click', async () => {
          if (openBtn.disabled) return;
          openBtn.disabled = true;
          openBtn.innerHTML = `${sgIcon('sparkle', 15)}<span>Đang mở...</span>`;
          try {
            const res = await api.openSkyGardenBox({ boxId: targetBox.id });
            const sp = res.opened?.species || {};
            const rm = res.opened?.rarityMeta || {};
            const rb = RARITY_BADGE_MAP[sp.rarity] || RARITY_BADGE_MAP.common;
            applyGardenResponse(res.garden, { keepSelection: true, isOwn: true });
            const crateEl = m.querySelector('#sgGachaCrate');
            const revEl = m.querySelector('#sgGachaReveal');
            if (crateEl) crateEl.classList.add('hidden');
            if (revEl) {
              revEl.classList.remove('hidden');
              revEl.innerHTML = `
                <div class="sg-reveal-card ${rb.cls}" style="--sg-rc:${escapeAttr(rm.color || '#22c55e')}">
                  <span class="sg-rarity-pill ${rb.cls}">${escapeHtml(rm.label || rb.label)}</span>
                  ${renderPlantAvatar(sp.id, 74, 'is-lg')}
                  <h3>${escapeHtml(sp.name || 'Hạt giống mới')}</h3>
                  <p>${escapeHtml(sp.desc || '')}</p>
                  ${
                    sp.trait
                      ? `<div class="sg-trait-box is-center">
                           <div class="sg-trait-hd">${sgIcon('sparkle', 13)}<strong>${escapeHtml(sp.trait.name)}</strong></div>
                           <div class="sg-trait-desc">${escapeHtml(sp.trait.desc)}</div>
                         </div>`
                      : ''
                  }
                  <div class="sg-reveal-stats">
                    <span>${sgIcon('droplet', 13)} ${sp.waterNeeded || 3} lần tưới</span>
                    <span>${sgIcon('clock', 13)} ${fmtCooldownLabel(sp.cooldownMinutes)}</span>
                    <span>${sgIcon('sparkle', 13)} +${sp.vitality || 30} Sinh khí</span>
                  </div>
                </div>
              `;
            }
            const remCount = res.garden?.pendingBoxes?.length || 0;
            if (remCount > 0) {
              openBtn.disabled = false;
              openBtn.innerHTML = `${sgIcon('sparkle', 15)}<span>Mở tiếp (${remCount})</span>`;
              openBtn.onclick = () => {
                closeModal();
                openSeedBoxModal();
              };
            } else {
              openBtn.classList.add('hidden');
              const cl = m.querySelector('#sgGachaClose');
              if (cl) {
                cl.className = 'sg-btn sg-btn-primary';
                cl.textContent = 'Vào vườn trồng ngay';
              }
            }
          } catch (err) {
            openBtn.disabled = false;
            openBtn.innerHTML = `${sgIcon('sparkle', 15)}<span>Thử mở lại</span>`;
            showToast(err?.message || 'Không thể mở hộp hạt giống.', 'error');
          }
        });
      },
    });
  }

  function markTheftsReadSilently() {
    const g = state.myGarden || state.activeGarden;
    if (g && Number(g.unreadThefts || 0) > 0) {
      g.unreadThefts = 0;
      api.markSkyGardenTheftsRead().catch(() => {});
    }
  }

  function dismissEntryReport({ openThefts = false } = {}) {
    state.entryReportOpen = false;
    markTheftsReadSilently();
    if (openThefts) {
      state.openDrawer = 'thefts';
    }
    renderAllLayers();
  }

  function openAdminGrantModal(studentRow) {
    if (!isAdmin() || !studentRow) return;
    openModal({
      title: `Tặng Hạt Giống — ${studentRow.fullName}`,
      bodyHtml: `
        <div class="sg-grant-form">
          <div class="form-group">
            <label>Chọn loại quà</label>
            <select id="sgGrantSpecies" class="input-control">
              <option value="">Ngẫu nhiên theo độ hiếm tối thiểu</option>
              ${state.catalog
                .map((p) => {
                  const rb = RARITY_BADGE_MAP[p.rarity] || RARITY_BADGE_MAP.common;
                  return `<option value="${escapeAttr(p.id)}">[${rb.label}] ${escapeHtml(p.name)}</option>`;
                })
                .join('')}
            </select>
          </div>
          <div class="form-group" id="sgGrantRarityWrap">
            <label>Độ hiếm tối thiểu</label>
            <select id="sgGrantRarity" class="input-control">
              <option value="common">Bất kỳ (Thường trở lên)</option>
              <option value="rare" selected>Hiếm trở lên</option>
              <option value="epic">Sử thi trở lên</option>
              <option value="legendary">Huyền thoại trở lên</option>
              <option value="mythic">Thần thoại (100%)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Số lượng hộp (1–5)</label>
            <input id="sgGrantCount" type="number" min="1" max="5" value="1" class="input-control" />
          </div>
          <div class="form-group">
            <label>Lời nhắn</label>
            <input id="sgGrantNote" type="text" class="input-control" placeholder="VD: Thưởng tiến bộ xuất sắc tuần này" value="Quà thưởng từ Thầy Hoàng" />
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="sg-btn sg-btn-ghost" id="sgGrantCancel">Hủy</button>
        <button type="button" class="sg-btn sg-btn-primary" id="sgGrantSubmit">${sgIcon('gift', 15)}<span>Gửi tặng</span></button>
      `,
      onMount: (m) => {
        const spSel = m.querySelector('#sgGrantSpecies');
        const rarWrap = m.querySelector('#sgGrantRarityWrap');
        spSel?.addEventListener('change', () => {
          rarWrap?.classList.toggle('hidden', Boolean(spSel.value));
        });
        m.querySelector('#sgGrantCancel')?.addEventListener('click', closeModal);
        const subBtn = m.querySelector('#sgGrantSubmit');
        subBtn?.addEventListener('click', async () => {
          subBtn.disabled = true;
          try {
            const payload = {
              userId: studentRow.userId,
              speciesId: spSel?.value || null,
              minRarity: m.querySelector('#sgGrantRarity')?.value || 'rare',
              count: Number(m.querySelector('#sgGrantCount')?.value || 1),
              note: m.querySelector('#sgGrantNote')?.value || '',
            };
            const res = await api.adminGrantSkyGardenSeed(payload);
            closeModal();
            showToast(`Đã gửi tặng ${res.granted?.length || 1} Hộp Hạt Giống cho ${studentRow.fullName}`, 'success');
          } catch (err) {
            subBtn.disabled = false;
            showToast(err?.message || 'Gửi tặng thất bại.', 'error');
          }
        });
      },
    });
  }

  // =========================================================================
  // FULL-SCREEN OVERLAY RENDERERS (HUD, PINS, FLOATING POT CARD, SLIDE DRAWER)
  // =========================================================================
  function renderHudOverlay() {
    if (!overlayEl) return;
    const hudEl = overlayEl.querySelector('#sg3dHud');
    if (!hudEl) return;
    const g = state.activeGarden;
    const isOwner = Boolean(!g || g.isOwner);
    const boxCount = state.myGarden?.pendingBoxes?.length || 0;
    const unreadThefts = state.myGarden?.unreadThefts || 0;

    hudEl.innerHTML = `
      <div class="sg-hud-left">
        <button type="button" class="sg-hud-exit" id="sgBtnExitGarden" title="Thoát Khu vườn trên mây">
          ${sgIcon('exit', 16)}
          <span>Thoát</span>
        </button>
        ${
          !g
            ? `<div class="sg-hud-pill">Đang tải khu vườn...</div>`
            : !isOwner
              ? `<button type="button" class="sg-hud-pill is-back" id="sgBtnReturnHome">
                   ${sgIcon('back', 14)}<span>Về vườn của em</span>
                 </button>
                 <div class="sg-hud-pill is-visiting">
                   <span>Vườn của <strong>${escapeHtml(g.owner.fullName)}</strong>${g.owner.className ? ` · ${escapeHtml(g.owner.className)}` : ''}</span>
                 </div>
                 <div class="sg-hud-pill is-steal">
                   ${sgIcon('steal', 14)}<span>Còn <strong>${g.viewerStealsRemaining}/${g.maxDailySteals}</strong> lượt phá</span>
                 </div>`
              : `<div class="sg-hud-stats">
                   <div class="sg-hud-stat" title="Tổng điểm Sinh khí khu vườn">${sgIcon('sparkle', 14, 'is-emerald')}<span>Sinh khí</span><strong>${g.vitality}</strong></div>
                   <span class="sg-hud-sep"></span>
                   <div class="sg-hud-stat is-sun" title="Giọt Nắng">${sgIcon('sun', 14, 'is-amber')}<strong>${g.points}</strong><span>Giọt Nắng</span></div>
                   <span class="sg-hud-sep"></span>
                   <div class="sg-hud-stat" title="Sưu tập thực vật">${sgIcon('leaf', 14, 'is-sky')}<strong>${g.counts?.discovered || 0}/${g.counts?.catalogTotal || 30}</strong></div>
                 </div>
                 ${
                   state.swapSourceSlot >= 0
                     ? `<button type="button" class="sg-hud-pill is-swap-banner" id="sgBtnCancelSwap">
                          ${sgIcon('swap', 14)}<span>Chọn ô muốn đổi với Ô #${state.swapSourceSlot + 1} · <b>Hủy</b></span>
                        </button>`
                     : ''
                 }`
        }
      </div>

      <div class="sg-hud-right">
        ${
          boxCount > 0
            ? `<button type="button" class="sg-hud-action is-box" id="sgBtnOpenBoxHud" title="Mở Hộp Hạt Giống">
                 ${sgIcon('gift', 16)}<span>Hộp quà</span><b class="sg-hud-badge">${boxCount}</b>
               </button>`
            : ''
        }
        ${
          g
            ? `<button type="button" class="sg-hud-action is-enter-house" id="sgBtnEnterHouseHud" title="${isOwner ? 'Bước vào bên trong ngôi nhà 3D' : 'Tham quan bên trong ngôi nhà'}">
                 ${sgIcon('home', 16)}<span>${isOwner ? 'Vào nhà' : 'Tham quan nhà'}</span>
               </button>`
            : ''
        }
        ${
          isOwner
            ? `<button type="button" class="sg-hud-action ${state.openDrawer === 'shop' ? 'is-active' : ''}" data-open-drawer="shop" title="Cửa hàng Trang trí & Cá nhân hóa">
                 ${sgIcon('palette', 16)}<span>Trang trí</span>
               </button>
               <button type="button" class="sg-hud-action ${state.openDrawer === 'pets' ? 'is-active' : ''}" data-open-drawer="pets" title="Thú cưng đảo mây & Cún Canh Vườn">
                 ${sgIcon('paw', 16)}<span>Thú cưng</span>
               </button>`
            : ''
        }
        <button type="button" class="sg-hud-action ${state.openDrawer === 'bag' ? 'is-active' : ''}" data-open-drawer="bag" title="Kho hạt giống">
          ${sgIcon('bag', 16)}<span>Kho hạt</span>
        </button>
        <button type="button" class="sg-hud-action ${state.openDrawer === 'neighbors' ? 'is-active' : ''}" data-open-drawer="neighbors" title="Xếp hạng & Ghé phá vườn">
          ${sgIcon('trophy', 16)}<span>Phá vườn</span>
        </button>
        <button type="button" class="sg-hud-action ${state.openDrawer === 'almanac' ? 'is-active' : ''}" data-open-drawer="almanac" title="Sổ tay thực vật">
          ${sgIcon('book', 16)}<span>Sổ tay</span>
        </button>
        <button type="button" class="sg-hud-action is-icon-only ${state.openDrawer === 'thefts' ? 'is-active' : ''} ${unreadThefts > 0 ? 'is-alert' : ''}" data-open-drawer="thefts" id="sgBtnTheftLogHud" title="Nhật ký đột nhập" aria-label="Nhật ký đột nhập">
          ${sgIcon('alert', 16)}
          ${unreadThefts > 0 ? `<b class="sg-hud-badge is-red">${unreadThefts}</b>` : ''}
        </button>
      </div>
    `;

    hudEl.querySelector('#sgBtnExitGarden')?.addEventListener('click', () => {
      unmount();
      onExit?.();
    });
    hudEl.querySelector('#sgBtnReturnHome')?.addEventListener('click', () => loadMyGarden({ keepSelection: false }));
    hudEl.querySelector('#sgBtnCancelSwap')?.addEventListener('click', () => {
      state.swapSourceSlot = -1;
      renderAllLayers();
    });
    hudEl.querySelector('#sgBtnOpenBoxHud')?.addEventListener('click', () => openSeedBoxModal());
    hudEl.querySelector('#sgBtnEnterHouseHud')?.addEventListener('click', () => enterHouseInterior(null));
    hudEl.querySelectorAll('[data-open-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-open-drawer');
        state.openDrawer = state.openDrawer === target ? null : target;
        if (state.openDrawer === 'thefts') {
          markTheftsReadSilently();
        }
        renderHudOverlay();
        renderDrawer();
      });
    });
  }

  function renderFloatingPinsStructure() {
    if (!overlayEl) return;
    const pinLayer = overlayEl.querySelector('#sg3dPins');
    if (!pinLayer) return;
    const g = state.activeGarden;
    if (!g) {
      pinLayer.innerHTML = '';
      return;
    }

    const unlocked = Number(g.unlockedSlots || 6);
    const isOwner = Boolean(g.isOwner);
    const html = (g.slots || [])
      .map((slot, idx) => {
        const isLocked = idx >= unlocked;
        const isSel = idx === state.selectedSlot;
        let inner = '';
        let tone = '';
        if (isLocked) {
          if (isOwner && idx === unlocked && g.nextSlotCost) {
            inner = `${sgIcon('lock', 12)}<span>${g.nextSlotCost}</span>`;
            tone = 'is-lock';
          } else {
            return '';
          }
        } else if (isOwner && state.swapSourceSlot >= 0) {
          if (idx === state.swapSourceSlot) {
            inner = `${sgIcon('swap', 12)}<span>Ô đang chọn</span>`;
            tone = 'is-wait';
          } else {
            inner = `${sgIcon('swap', 12)}<span>Đổi sang đây</span>`;
            tone = 'is-water';
          }
        } else if (!slot) {
          if (isOwner && (g.counts?.seedTotal || 0) > 0 && isSel) {
            inner = `${sgIcon('sprout', 12)}<span>Gieo hạt</span>`;
            tone = 'is-plant';
          } else {
            return '';
          }
        } else if (isOwner) {
          if (slot.canCleanSabotage) {
            const isW = slot.sabotage?.kind === 'worm';
            inner = `${sgIcon(isW ? 'bug' : 'broom', 12)}<span>${isW ? 'Bắt sâu' : 'Nhổ cỏ'}</span>`;
            tone = 'is-thirsty';
          } else if (slot.isMature && slot.category === 'ornamental') {
            if (isSel) {
              const remExp = liveSlotSecondsUntilExpire(slot);
              inner = `${sgIcon('clock', 12)}<span class="sg-live-cd" data-cd-slot="${idx}" data-cd-kind="expire">${fmtCountdown(remExp)}</span>`;
              tone = 'is-wait';
            } else {
              return '';
            }
          } else if (slot.isMature && slot.needsReWater) {
            const rem = liveSlotSecondsUntilWater(slot);
            if (rem <= 0) {
              inner = `${sgIcon('droplet', 12)}<span>Tưới đợt ${(slot.harvestCount || 0) + 1}</span>`;
              tone = 'is-water';
            } else if (isSel) {
              inner = `${sgIcon('clock', 12)}<span class="sg-live-cd" data-cd-slot="${idx}" data-cd-kind="water">${fmtCountdown(rem)}</span>`;
              tone = 'is-wait';
            } else {
              return '';
            }
          } else if (slot.isMature && slot.fruits > 0) {
            inner = `${sgIcon('harvest', 12)}<span>Thu (${slot.fruits})</span>`;
            tone = 'is-harvest';
          } else if (!slot.isMature) {
            const rem = liveSlotSecondsUntilWater(slot);
            if (rem <= 0) {
              inner = `${sgIcon('droplet', 12)}<span>${slot.isThirsty ? 'Khát nước' : 'Tưới'}</span>`;
              tone = slot.isThirsty ? 'is-thirsty' : 'is-water';
            } else if (isSel) {
              inner = `${sgIcon('clock', 12)}<span class="sg-live-cd" data-cd-slot="${idx}" data-cd-kind="water">${fmtCountdown(rem)}</span>`;
              tone = 'is-wait';
            } else {
              return '';
            }
          } else {
            return '';
          }
        } else {
          if (slot.canSteal) {
            const pLbl = slot.stealPinLabel || (slot.category === 'flower' ? 'Trộm phấn' : 'Trộm quả');
            inner = `${sgIcon('steal', 12)}<span>${escapeHtml(pLbl)} (${slot.fruits})</span>`;
            tone = 'is-steal';
          } else if (slot.canSabotage) {
            const isW = slot.sabotageKind === 'worm';
            inner = `${sgIcon(isW ? 'bug' : 'leaf', 12)}<span>${isW ? 'Thả sâu' : 'Gieo cỏ'}</span>`;
            tone = 'is-sabotage';
          } else {
            return '';
          }
        }
        return `<button type="button" class="sg-pin ${tone} ${isSel ? 'is-selected' : ''}" data-sg-pin="${idx}" style="display:none;">${inner}</button>`;
      })
      .join('');

    pinLayer.innerHTML = html;
    pinLayer.querySelectorAll('[data-sg-pin]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.getAttribute('data-sg-pin'));
        if (state.activeGarden?.isOwner && state.swapSourceSlot >= 0) {
          if (idx === state.swapSourceSlot) {
            state.swapSourceSlot = -1;
            renderAllLayers();
          } else {
            handleSwapSlots(state.swapSourceSlot, idx);
          }
          return;
        }
        state.selectedSlot = idx;
        engine3d?.setSelectedSlot(idx);
        const curSlot = state.activeGarden?.slots?.[idx];
        if (state.activeGarden?.isOwner && curSlot?.canCleanSabotage) {
          handleCleanSlot(idx);
        } else if (state.activeGarden?.isOwner && curSlot?.canWater && liveSlotSecondsUntilWater(curSlot) <= 0) {
          handleWater(idx);
        } else if (state.activeGarden?.isOwner && curSlot?.canHarvest) {
          handleHarvest(idx);
        } else if (!state.activeGarden?.isOwner && curSlot?.canSteal) {
          handleSteal(idx);
        } else if (!state.activeGarden?.isOwner && curSlot?.canSabotage) {
          handleSabotage(idx);
        } else {
          renderPotInspector();
          renderFloatingPinsStructure();
        }
      });
    });
  }

  function renderHouse3dFloat() {
    if (!overlayEl) return;
    const el = overlayEl.querySelector('#sgHouse3dFloat');
    if (!el) return;
    const g = state.activeGarden;
    if (!g) {
      el.dataset.active = '0';
      el.style.display = 'none';
      el.innerHTML = '';
      return;
    }

    const housePrank = g.housePrank || null;
    const cust = g.customization || {};
    const curGreeting = String(cust.greeting || '').trim();

    if (g.isOwner) {
      if (!housePrank && !state.house3dMenuOpen) {
        el.dataset.active = '0';
        el.style.display = 'none';
        el.innerHTML = '';
        return;
      }
      const pTxt = housePrank?.kind === 'cobweb' ? 'mạng nhện' : 'vết sơn';
      el.dataset.active = '1';
      el.innerHTML = `
        <div class="sg-h3d-card is-owner-clean">
          <div class="sg-h3d-actions">
            <button type="button" class="sg-h3d-pill is-enter" id="sgH3dEnterHouse">
              ${sgIcon('home', 14)}<span>Bước vào nhà</span>
            </button>
            ${
              housePrank
                ? `<button type="button" class="sg-h3d-pill is-clean" id="sgH3dCleanHouse">
                     ${sgIcon('broom', 14)}<span>Dọn ${pTxt} (+2)</span>
                   </button>`
                : `<button type="button" class="sg-h3d-pill is-rename" id="sgH3dRenameHouse">
                     ${sgIcon('palette', 14)}<span>Bảng tên</span>
                   </button>`
            }
          </div>
        </div>
      `;
      el.querySelector('#sgH3dEnterHouse')?.addEventListener('click', (e) => {
        e.stopPropagation();
        enterHouseInterior(null);
      });
      el.querySelector('#sgH3dCleanHouse')?.addEventListener('click', (e) => {
        e.stopPropagation();
        handleCleanHouse();
      });
      el.querySelector('#sgH3dRenameHouse')?.addEventListener('click', (e) => {
        e.stopPropagation();
        state.house3dMenuOpen = false;
        renderHouse3dFloat();
        openHouseRenameModal();
      });
      return;
    }

    if (!state.house3dMenuOpen) {
      el.dataset.active = '0';
      el.style.display = 'none';
      el.innerHTML = '';
      return;
    }

    let actionHtml = '';
    if (housePrank) {
      actionHtml = `
        <div class="sg-h3d-status">
          ${sgIcon('home', 13)}
          <span>Đang bị <strong>${escapeHtml(housePrank.byName || 'bạn bè')}</strong> ${housePrank.kind === 'cobweb' ? 'treo mạng nhện' : 'bắn sơn'}</span>
        </div>
      `;
    } else if (g.canPrankHouse) {
      actionHtml = `
        <div class="sg-h3d-actions">
          <button type="button" class="sg-h3d-pill is-paint" data-h3d-prank="paint">
            ${sgIcon('palette', 14)}<span>Bắn sơn (+3)</span>
          </button>
          <button type="button" class="sg-h3d-pill is-cobweb" data-h3d-prank="cobweb">
            ${sgIcon('bug', 14)}<span>Treo mạng nhện (+3)</span>
          </button>
        </div>
      `;
    } else {
      actionHtml = `
        <div class="sg-h3d-status">
          <span>Đã hết lượt phá hôm nay</span>
        </div>
      `;
    }

    el.dataset.active = '1';
    el.innerHTML = `
      <div class="sg-h3d-card">
        ${curGreeting ? `<div class="sg-h3d-bubble">“${escapeHtml(curGreeting)}”</div>` : ''}
        <div class="sg-h3d-actions" style="margin-bottom:6px;">
          <button type="button" class="sg-h3d-pill is-enter" id="sgH3dVisitInside">
            ${sgIcon('home', 14)}<span>Vào xem nhà &amp; Lưu bút</span>
          </button>
        </div>
        ${actionHtml}
      </div>
    `;
    el.querySelector('#sgH3dVisitInside')?.addEventListener('click', (e) => {
      e.stopPropagation();
      enterHouseInterior(null);
    });
    el.querySelectorAll('[data-h3d-prank]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handlePrankHouse(btn.getAttribute('data-h3d-prank'));
      });
    });
  }

  function updatePinPositions(coords, houseAnchor) {
    if (!overlayEl) return;
    const pinLayer = overlayEl.querySelector('#sg3dPins');
    if (pinLayer && Array.isArray(coords)) {
      coords.forEach((c) => {
        const el = pinLayer.querySelector(`[data-sg-pin="${c.idx}"]`);
        if (!el) return;
        if (!c.visible) {
          el.style.display = 'none';
          return;
        }
        el.style.display = 'inline-flex';
        el.style.transform = `translate(-50%, -100%) translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px)`;
      });
    }

    const hEl = overlayEl.querySelector('#sgHouse3dFloat');
    if (hEl) {
      if (hEl.dataset.active !== '1' || !houseAnchor || !houseAnchor.visible) {
        hEl.style.display = 'none';
      } else {
        const vw = overlayEl.clientWidth || window.innerWidth || 1000;
        const clampedX = Math.max(148, Math.min(vw - 148, houseAnchor.x));
        const clampedY = Math.max(104, houseAnchor.y - 6);
        hEl.style.display = 'flex';
        hEl.style.transform = `translate(-50%, -100%) translate(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px)`;
      }
    }
  }

  function renderPotInspector() {
    if (!overlayEl) return;
    const cardEl = overlayEl.querySelector('#sgPotFloat');
    if (!cardEl) return;
    const g = state.activeGarden;
    const idx = state.selectedSlot;

    if (!g || idx < 0 || idx >= (g.slots?.length || 9)) {
      cardEl.classList.add('is-hidden');
      cardEl.innerHTML = '';
      return;
    }

    const unlocked = Number(g.unlockedSlots || 6);
    const isOwner = Boolean(g.isOwner);
    const isLocked = idx >= unlocked;
    const slot = g.slots?.[idx] || null;
    const tierLabel = idx < 4 ? 'Tầng 1' : idx < 7 ? 'Tầng 2' : 'Đỉnh 3';

    let bodyHtml = '';
    if (isLocked) {
      const canUnlockNext = isOwner && idx === unlocked && g.nextSlotCost !== null;
      bodyHtml = `
        <div class="sg-pf-head">
          <div class="sg-pf-title-wrap">
            <span class="sg-pf-tag">${tierLabel} · Ô #${idx + 1}</span>
            <h4>Ô trồng đang khóa</h4>
          </div>
          <button type="button" class="sg-icon-close" id="sgBtnClosePotCard" aria-label="Đóng">${sgIcon('close', 15)}</button>
        </div>
        <p class="sg-pf-sub">${
          canUnlockNext
            ? `Mở rộng thêm ô trồng trên đảo mây bằng <strong>${g.nextSlotCost} Giọt Nắng</strong>.`
            : isOwner
              ? `Hãy mở khóa tuần tự từ Ô #${unlocked + 1} trước.`
              : `Chủ vườn chưa mở khóa ô trồng này.`
        }</p>
        ${
          canUnlockNext
            ? `<div class="sg-pot-actions">
                 <button type="button" class="sg-btn sg-btn-primary" id="sgBtnUnlockSlot" ${g.points < g.nextSlotCost ? 'disabled' : ''}>
                   ${sgIcon('unlock', 15)}<span>Mở khóa (${g.nextSlotCost} Giọt Nắng)</span>
                 </button>
               </div>`
            : ''
        }
      `;
    } else if (!slot) {
      if (!isOwner) {
        bodyHtml = `
          <div class="sg-pf-head">
            <div class="sg-pf-title-wrap">
              <span class="sg-pf-tag">${tierLabel} · Ô #${idx + 1}</span>
              <h4>Ô trồng đang trống</h4>
            </div>
            <button type="button" class="sg-icon-close" id="sgBtnClosePotCard" aria-label="Đóng">${sgIcon('close', 15)}</button>
          </div>
          <p class="sg-pf-sub">Chạm trực tiếp vào chậu <strong>cây ăn quả</strong> hoặc <strong>cây hoa</strong> của <strong>${escapeHtml(g.owner.fullName)}</strong> để trộm quả hoặc phấn hoa.</p>
        `;
      } else {
        const seedEntries = Object.entries(g.seeds || {})
          .filter(([, cnt]) => Number(cnt) > 0)
          .map(([spId, cnt]) => ({ sp: state.catalogById[spId], cnt: Number(cnt) }))
          .filter((x) => x.sp);

        bodyHtml = `
          <div class="sg-pf-head">
            <div class="sg-pf-title-wrap">
              <span class="sg-pf-tag">${tierLabel} · Ô #${idx + 1}</span>
              <h4>Chọn hạt giống gieo trồng</h4>
            </div>
            <button type="button" class="sg-icon-close" id="sgBtnClosePotCard" aria-label="Đóng">${sgIcon('close', 15)}</button>
          </div>
          ${
            seedEntries.length === 0
              ? `<p class="sg-pf-sub">Túi hạt đang trống. Hoàn thành Bài kiểm tra, Bài tập Online hoặc Game ôn tập để nhận Hộp Hạt Giống.</p>
                 ${
                   (g.pendingBoxes?.length || 0) > 0
                     ? `<div class="sg-pot-actions">
                          <button type="button" class="sg-btn sg-btn-primary" id="sgBtnOpenBoxInline">
                            ${sgIcon('gift', 15)}<span>Mở ${g.pendingBoxes.length} hộp đang có</span>
                          </button>
                        </div>`
                     : ''
                 }`
              : `<div class="sg-seed-pick-list">
                   ${seedEntries
                     .map(({ sp, cnt }) => {
                       const rb = RARITY_BADGE_MAP[sp.rarity] || RARITY_BADGE_MAP.common;
                       return `
                         <button type="button" class="sg-seed-pick-row" data-plant-species="${escapeAttr(sp.id)}">
                           ${renderPlantAvatar(sp.id, 34)}
                           <span class="sg-sp-info">
                             <span class="sg-sp-top">
                               <strong>${escapeHtml(sp.name)}</strong>
                               <span class="sg-rarity-mini ${rb.cls}">${rb.label}</span>
                             </span>
                             <span class="sg-sp-sub">
                               <span>${sgIcon('droplet', 11)} ${sp.waterNeeded} lần</span>
                               <span>${sgIcon('clock', 11)} ${fmtCooldownLabel(sp.cooldownMinutes)}</span>
                               ${sp.trait ? `<span class="sg-sp-trait">${escapeHtml(sp.trait.name)}</span>` : ''}
                             </span>
                           </span>
                           <span class="sg-sp-cnt">×${cnt}</span>
                         </button>
                       `;
                     })
                     .join('')}
                 </div>`
          }
        `;
      }
    } else {
      const rb = RARITY_BADGE_MAP[slot.rarity] || RARITY_BADGE_MAP.common;
      const cb = CATEGORY_BADGE_MAP[slot.category] || CATEGORY_BADGE_MAP.ornamental;
      const isOrn = slot.category === 'ornamental';
      const unitLbl = slot.harvestUnit || cb.unit;
      const yieldTitle = slot.yieldTitle || (slot.category === 'flower' ? 'Phấn hoa hiện có' : slot.category === 'fruit' ? 'Quả chín hiện có' : 'Tỏa Sinh khí');
      const pct = Math.min(100, Math.round((slot.waterCount / Math.max(1, slot.waterNeeded)) * 100));
      const remWater = liveSlotSecondsUntilWater(slot);
      const remExpire = liveSlotSecondsUntilExpire(slot);
      const canWaterNow = (!slot.isMature || slot.needsReWater) && remWater <= 0;
      const maxH = Number(slot.maxHarvests || 3);
      const curWave = Math.min(maxH, Number(slot.harvestCount || 0) + 1);
      const isFinalWave = curWave >= maxH;

      let actionBtns = '';
      if (isOwner) {
        const houseItems = g.house?.items || {};
        const mwCount = Number(houseItems.miracle_water || 0);
        const wcCount = Number(houseItems.ward_charm || 0);
        const miracleBtnHtml =
          !canWaterNow && (!slot.isMature || slot.needsReWater) && mwCount > 0
            ? `<button type="button" class="sg-btn sg-btn-water sg-btn-sm" id="sgBtnUseMiracleWater" title="Bỏ qua chờ tưới bằng Bình Nước Thần">
                 ${sgIcon('droplet', 14)}<span>Nước Thần (${mwCount})</span>
               </button>`
            : '';
        const wardBtnHtml =
          !slot.wardActive && wcCount > 0
            ? `<button type="button" class="sg-btn sg-btn-gold sg-btn-sm" id="sgBtnUseWardCharm" title="Bảo vệ chậu khỏi trộm & phá trong 12 giờ">
                 ${sgIcon('shield', 14)}<span>Bùa 12g (${wcCount})</span>
               </button>`
            : '';
        const cleanBtnHtml = slot.canCleanSabotage
          ? `<button type="button" class="sg-btn sg-btn-clean" id="sgBtnCleanSlot">
               ${sgIcon(slot.sabotage?.kind === 'worm' ? 'bug' : 'broom', 15)}<span>${slot.sabotage?.kind === 'worm' ? 'Bắt sâu (+2)' : 'Nhổ cỏ (+2)'}</span>
             </button>`
          : '';
        const swapBtnHtml = `<button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" id="sgBtnSwapSlot" title="Đổi vị trí chậu sang ô khác (Miễn phí)">${sgIcon('swap', 14)}</button>`;
        if (!slot.isMature) {
          actionBtns = `
            ${cleanBtnHtml}
            <button type="button" class="sg-btn ${canWaterNow ? 'sg-btn-water' : 'sg-btn-disabled'}" id="sgBtnWaterSlot" ${canWaterNow ? '' : 'disabled'}>
              ${
                canWaterNow
                  ? `${sgIcon('droplet', 15)}<span>Tưới nước (+10)</span>`
                  : `${sgIcon('clock', 15)}<span>Chờ tưới: <b class="sg-live-cd" data-cd-slot="${idx}" data-cd-kind="water">${fmtCountdown(remWater)}</b></span>`
              }
            </button>
            ${miracleBtnHtml}
            ${wardBtnHtml}
            ${
              !canWaterNow && isAdmin()
                ? `<button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" id="sgBtnAdminFastWater" title="Xem nhanh giai đoạn (GV)">${sgIcon('bolt', 14)}<span>Tưới thử</span></button>`
                : ''
            }
            ${swapBtnHtml}
            <button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" id="sgBtnClearSlot" title="Nhổ cây">${sgIcon('trash', 14)}</button>
          `;
        } else if (isOrn) {
          actionBtns = `
            ${cleanBtnHtml}
            <div class="sg-visit-note" style="flex:1;">
              ${sgIcon('clock', 14)}
              <span>Còn <b class="sg-live-cd" data-cd-slot="${idx}" data-cd-kind="expire">${fmtCountdown(remExpire)}</b></span>
            </div>
            ${wardBtnHtml}
            ${swapBtnHtml}
          `;
        } else if (slot.needsReWater) {
          actionBtns = `
            ${cleanBtnHtml}
            <button type="button" class="sg-btn ${canWaterNow ? 'sg-btn-water' : 'sg-btn-disabled'}" id="sgBtnWaterSlot" ${canWaterNow ? '' : 'disabled'}>
              ${
                canWaterNow
                  ? `${sgIcon('droplet', 15)}<span>Tưới dưỡng đợt ${curWave}/${maxH} (+10)</span>`
                  : `${sgIcon('clock', 15)}<span>Chờ tưới đợt ${curWave}: <b class="sg-live-cd" data-cd-slot="${idx}" data-cd-kind="water">${fmtCountdown(remWater)}</b></span>`
              }
            </button>
            ${miracleBtnHtml}
            ${wardBtnHtml}
            ${
              !canWaterNow && isAdmin()
                ? `<button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" id="sgBtnAdminFastWater" title="Xem nhanh đợt mới (GV)">${sgIcon('bolt', 14)}<span>Tưới thử</span></button>`
                : ''
            }
            ${swapBtnHtml}
          `;
        } else {
          actionBtns = `
            ${cleanBtnHtml}
            <button type="button" class="sg-btn sg-btn-gold" id="sgBtnHarvestSlot">
              ${sgIcon('harvest', 15)}<span>Thu hoạch đợt ${curWave}/${maxH}${isFinalWave ? ' (cuối)' : ''} · +${slot.fruits * slot.fruitPoints}</span>
            </button>
            ${wardBtnHtml}
            ${swapBtnHtml}
          `;
        }
      } else {
        if (slot.canSteal) {
          const btnVerb = slot.category === 'flower' ? 'Trộm' : 'Hái trộm';
          actionBtns = `
            <button type="button" class="sg-btn sg-btn-steal" id="sgBtnStealSlot">
              ${sgIcon('steal', 15)}<span>${btnVerb} 1 ${escapeHtml(slot.fruitName)} (+${slot.fruitPoints})</span>
            </button>
          `;
        } else if (slot.canSabotage) {
          const isW = slot.sabotageKind === 'worm';
          actionBtns = `
            <button type="button" class="sg-btn sg-btn-sabotage" id="sgBtnSabotageSlot">
              ${sgIcon(isW ? 'bug' : 'leaf', 15)}<span>${isW ? 'Thả Sâu Lười (+6 · +30p chờ tưới)' : 'Gieo Cỏ Dại (+5 · -15% Sinh khí)'}</span>
            </button>
          `;
        } else if (slot.sabotage) {
          const sLbl = slot.sabotage.kind === 'worm' ? 'đang có Sâu Lười' : 'đang mọc Cỏ Dại';
          actionBtns = `<div class="sg-visit-note">${sgIcon('bug', 14)}<span>Chậu này ${sLbl} (do <strong>${escapeHtml(slot.sabotage.byName || 'bạn bè')}</strong> phá) — không thể phá chồng thêm!</span></div>`;
        } else if (slot.alreadyStole) {
          actionBtns = `<div class="sg-visit-note">Bạn đã trộm chậu này ở đợt ${escapeHtml(unitLbl)} hiện tại rồi.</div>`;
        } else {
          actionBtns = `<div class="sg-visit-note">Bạn đã dùng hết ${g.maxDailySteals} lượt phá vườn hôm nay.</div>`;
        }
      }

      const expPct = isOrn ? Math.max(0, Math.min(100, Math.round((remExpire / (12 * 3600)) * 100))) : 0;

      bodyHtml = `
        <div class="sg-pf-head">
          <div class="sg-pf-head-left">
            ${renderPlantAvatar(slot.speciesId, 40)}
            <div class="sg-pf-title-wrap">
              <div class="sg-pf-badges">
                <span class="sg-rarity-pill ${rb.cls}">${rb.label}</span>
                <span class="sg-cat-pill ${cb.cls}">${cb.label}</span>
                <span class="sg-pf-tag">${tierLabel} · Ô #${idx + 1} · ${STAGE_NAMES[slot.stage] || ''}</span>
              </div>
              <h4>${escapeHtml(slot.name)}</h4>
            </div>
          </div>
          <button type="button" class="sg-icon-close" id="sgBtnClosePotCard" aria-label="Đóng">${sgIcon('close', 15)}</button>
        </div>

        <div class="sg-pf-metrics">
          ${
            !slot.isMature
              ? `<div class="sg-metric-row">
                   <span>Chăm tưới ${slot.isThirsty ? '<b class="sg-thirsty-txt">(Khô đất)</b>' : ''}</span>
                   <strong>${slot.waterCount}/${slot.waterNeeded} lần</strong>
                 </div>
                 <div class="sg-prog-bar"><i style="width:${pct}%"></i></div>
                 <div class="sg-metric-sub">
                   <span>${sgIcon('clock', 12)} ${fmtCooldownLabel(slot.cooldownMinutes)}</span>
                   <span>${sgIcon('sparkle', 12)} +${slot.vitality} Sinh khí</span>
                 </div>`
              : isOrn
                ? `<div class="sg-metric-row">
                     <span>Thời gian tồn tại (12 giờ)</span>
                     <strong><b class="sg-live-cd" data-cd-slot="${idx}" data-cd-kind="expire">${fmtCountdown(remExpire)}</b></strong>
                   </div>
                   <div class="sg-prog-bar"><i style="width:${expPct}%"></i></div>
                   <div class="sg-metric-sub">
                     <span>${sgIcon('sparkle', 12)} +${slot.vitality} Sinh khí</span>
                     <span>${sgIcon('shield', 12)} Miễn nhiễm trộm</span>
                   </div>`
                : slot.needsReWater
                  ? `<div class="sg-metric-row">
                       <span>Chu kỳ thu hoạch</span>
                       <strong>Đã thu ${slot.harvestCount}/${maxH} đợt</strong>
                     </div>
                     <div class="sg-prog-bar"><i style="width:${Math.round((slot.harvestCount / maxH) * 100)}%"></i></div>
                     <div class="sg-metric-sub">
                       <span>${sgIcon('droplet', 12)} Tưới dưỡng để ra đợt ${curWave}/${maxH}</span>
                       <span>${sgIcon('sparkle', 12)} +${slot.vitality} Sinh khí</span>
                     </div>`
                  : `<div class="sg-metric-row">
                       <span>${escapeHtml(yieldTitle)} · Đợt ${curWave}/${maxH}</span>
                       <strong>${slot.fruits}/${slot.maxFruits} ${escapeHtml(slot.fruitName)}</strong>
                     </div>
                     <div class="sg-prog-bar is-gold"><i style="width:${Math.round((slot.fruits / Math.max(1, slot.maxFruits)) * 100)}%"></i></div>
                     <div class="sg-metric-sub">
                       <span>${sgIcon('sparkle', 12)} +${slot.vitality} Sinh khí</span>
                       <span>${sgIcon('sun', 12)} ${slot.fruitPoints}/${escapeHtml(unitLbl)}</span>
                       <span>${isFinalWave ? 'Đợt cuối (xong sẽ trống ô)' : `Còn ${maxH - curWave} đợt sau`}</span>
                     </div>`
          }
        </div>

        ${
          slot.wardActive
            ? `<div class="sg-ward-banner">
                 ${sgIcon('shield', 14)}
                 <span>Đang được <strong>Bùa Che Chở</strong> bảo vệ (còn ${fmtCountdown(Math.max(0, Number(slot.wardSecondsLeft || 0) - elapsedSinceLoad()))})</span>
               </div>`
            : ''
        }

        ${
          slot.sabotage
            ? `<div class="sg-sabotage-banner">
                 ${sgIcon(slot.sabotage.kind === 'worm' ? 'bug' : 'leaf', 14)}
                 <span><strong>${escapeHtml(slot.sabotage.byName || 'Hàng xóm')}</strong> đã ${
                   slot.sabotage.kind === 'worm'
                     ? 'thả Sâu Lười (+30p chờ tưới)'
                     : 'gieo Cỏ Dại (-15% Sinh khí chậu)'
                 }!</span>
               </div>`
            : ''
        }

        ${
          slot.trait
            ? `<div class="sg-trait-box">
                 <div class="sg-trait-hd">${sgIcon('sparkle', 13)}<strong>Đặc tính: ${escapeHtml(slot.trait.name)}</strong></div>
                 <div class="sg-trait-desc">${escapeHtml(slot.trait.desc)}</div>
               </div>`
            : ''
        }

        <div class="sg-pot-actions">${actionBtns}</div>
      `;
    }

    cardEl.innerHTML = bodyHtml;
    cardEl.classList.remove('is-hidden');

    cardEl.querySelector('#sgBtnClosePotCard')?.addEventListener('click', () => {
      state.selectedSlot = -1;
      engine3d?.setSelectedSlot(-1);
      renderPotInspector();
      renderFloatingPinsStructure();
    });
    cardEl.querySelector('#sgBtnUnlockSlot')?.addEventListener('click', handleUnlockSlot);
    cardEl.querySelector('#sgBtnOpenBoxInline')?.addEventListener('click', () => openSeedBoxModal());
    cardEl.querySelectorAll('[data-plant-species]').forEach((btn) => {
      btn.addEventListener('click', () => handlePlant(idx, btn.getAttribute('data-plant-species')));
    });
    cardEl.querySelector('#sgBtnWaterSlot')?.addEventListener('click', () => handleWater(idx, false));
    cardEl.querySelector('#sgBtnAdminFastWater')?.addEventListener('click', () => handleWater(idx, true));
    cardEl.querySelector('#sgBtnUseMiracleWater')?.addEventListener('click', () => handleUseHouseItem('miracle_water', idx));
    cardEl.querySelector('#sgBtnUseWardCharm')?.addEventListener('click', () => handleUseHouseItem('ward_charm', idx));
    cardEl.querySelector('#sgBtnHarvestSlot')?.addEventListener('click', () => handleHarvest(idx));
    cardEl.querySelector('#sgBtnStealSlot')?.addEventListener('click', () => handleSteal(idx));
    cardEl.querySelector('#sgBtnSabotageSlot')?.addEventListener('click', () => handleSabotage(idx));
    cardEl.querySelector('#sgBtnCleanSlot')?.addEventListener('click', () => handleCleanSlot(idx));
    cardEl.querySelector('#sgBtnSwapSlot')?.addEventListener('click', () => {
      state.swapSourceSlot = idx;
      state.selectedSlot = -1;
      engine3d?.setSelectedSlot(-1);
      renderAllLayers();
    });
    cardEl.querySelector('#sgBtnClearSlot')?.addEventListener('click', () => handleClearSlot(idx));
  }

  let lastDrawerRenderKey = '';

  function renderDrawer() {
    if (!overlayEl) return;
    const drawerEl = overlayEl.querySelector('#sgDrawer');
    if (!drawerEl) return;
    if (!state.openDrawer) {
      drawerEl.classList.remove('is-open');
      lastDrawerRenderKey = '';
      return;
    }

    const nextRenderKey = `${state.openDrawer}|${state.openDrawer === 'shop' ? state.shopTab : ''}`;
    const prevBody = drawerEl.querySelector('.sg-drawer-body');
    const savedScrollTop = nextRenderKey === lastDrawerRenderKey && prevBody ? prevBody.scrollTop : 0;
    lastDrawerRenderKey = nextRenderKey;

    const g = state.myGarden || state.activeGarden;
    const adminMode = isAdmin();
    let title = '';
    let iconName = 'trophy';
    let bodyHtml = '';

    const renderCosmeticCard = (it) => {
      const isEq = Boolean(it.equipped);
      const isOwned = Boolean(it.owned);
      const isUnlocked = Boolean(it.unlocked);
      const price = Number(it.price || 0);
      const canAfford = (g?.points || 0) >= price;
      const isMulti = it.category === 'decor' || it.category === 'pet';
      let btnHtml = '';
      if (isEq) {
        if (it.category === 'pet') {
          btnHtml = `<button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" data-cos-equip="${escapeAttr(it.id)}">Đang thả · Cất</button>`;
        } else if (it.category === 'decor') {
          btnHtml = `<button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" data-cos-equip="${escapeAttr(it.id)}">Đang bật · Tắt</button>`;
        } else {
          btnHtml = `<span class="sg-cos-equipped">Đang dùng</span>`;
        }
      } else if (isOwned) {
        const lbl = it.category === 'pet' ? 'Thả vườn' : it.category === 'decor' ? 'Bật lên' : 'Sử dụng';
        btnHtml = `<button type="button" class="sg-btn sg-btn-primary sg-btn-sm" data-cos-equip="${escapeAttr(it.id)}">${lbl}</button>`;
      } else if (!isUnlocked) {
        btnHtml = `<span class="sg-cos-locked">${sgIcon('lock', 12)}<span>${escapeHtml(it.reqReason || 'Chưa đạt mốc')}</span></span>`;
      } else {
        btnHtml = `<button type="button" class="sg-btn sg-btn-gold sg-btn-sm" data-cos-buy="${escapeAttr(it.id)}" ${canAfford ? '' : 'disabled'}>${sgIcon('sun', 13)}<span>${price > 0 ? `Mua ${price}` : 'Nhận ngay'}</span></button>`;
      }
      return `
        <div class="sg-cos-card ${isEq ? 'is-equipped' : ''} ${!isUnlocked && !isOwned ? 'is-locked' : ''} ${isMulti ? 'is-multi' : ''}">
          <div class="sg-cos-ico-badge">${renderCosmeticIcon(it.id, 44)}</div>
          <div class="sg-cos-info">
            <div class="sg-cos-top">
              <strong>${escapeHtml(it.name)}</strong>
              ${it.requires ? `<span class="sg-ach-pill">${escapeHtml(it.requires.label)}</span>` : ''}
            </div>
            <div class="sg-cos-desc">${escapeHtml(it.desc)}</div>
          </div>
          <div class="sg-cos-act">${btnHtml}</div>
        </div>
      `;
    };

    if (state.openDrawer === 'shop') {
      title = 'Trang trí & Cá nhân hóa';
      iconName = 'palette';
      const cust = g?.customization || {};
      const catalog = Array.isArray(g?.cosmeticCatalog) ? g.cosmeticCatalog : [];
      const roofColors = Array.isArray(g?.roofColors) ? g.roofColors : [];
      const signIcons = Array.isArray(g?.signIcons) ? g.signIcons : [];
      const validTabs = ['house', 'biome', 'decor'];
      if (!validTabs.includes(state.shopTab)) state.shopTab = 'house';

      const houseItems = catalog.filter((it) => it.category === 'houseStyle');
      const frameItems = catalog.filter((it) => it.category === 'signFrame');
      const biomeItems = catalog.filter((it) => it.category === 'islandTheme');
      const skyItems = catalog.filter((it) => it.category === 'skyEffect');
      const decorItems = catalog.filter((it) => it.category === 'decor');
      const showRoofColor = cust.supportsRoofColor !== false;

      let tabContentHtml = '';
      if (state.shopTab === 'house') {
        tabContentHtml = `
          <div class="sg-sec-block">
            <div class="sg-sec-label">
              <span>Kiểu ngôi nhà</span>
              <b>${houseItems.length} mẫu</b>
            </div>
            ${
              showRoofColor
                ? `<div class="sg-free-box is-compact">
                     <div class="sg-free-box-row">
                       <span>Màu mái nhà</span>
                       <div class="sg-roof-swatches">
                         ${roofColors
                           .map(
                             (rc) => `<button type="button" class="sg-roof-dot ${cust.roofColor === rc.id ? 'is-picked' : ''}" data-free-roof="${escapeAttr(rc.id)}" style="background:${escapeAttr(rc.hex)};" title="${escapeAttr(rc.label)}"></button>`
                           )
                           .join('')}
                       </div>
                     </div>
                   </div>`
                : ''
            }
            <div class="sg-cos-list">
              ${houseItems.map(renderCosmeticCard).join('')}
            </div>
          </div>

          <div class="sg-sec-divider"></div>

          <div class="sg-sec-block">
            <div class="sg-sec-label">
              <span>Bảng tên &amp; Lời chào</span>
              <b>${frameItems.length} kiểu khung</b>
            </div>
            <div class="sg-free-box is-compact">
              <button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" id="sgShopOpenHouseModal" style="width:100%;">
                ${sgIcon('home', 14)}<span>Đổi tên bảng nhà &amp; Lời chào trước cửa</span>
              </button>
            </div>
            <div class="sg-cos-list">
              ${frameItems.map(renderCosmeticCard).join('')}
            </div>
          </div>
        `;
      } else if (state.shopTab === 'biome') {
        tabContentHtml = `
          <div class="sg-sec-block">
            <div class="sg-sec-label">
              <span>Chủ đề Đảo 3D</span>
              <b>${biomeItems.length} cảnh quan</b>
            </div>
            <div class="sg-cos-list">
              ${biomeItems.map(renderCosmeticCard).join('')}
            </div>
          </div>

          <div class="sg-sec-divider"></div>

          <div class="sg-sec-block">
            <div class="sg-sec-label">
              <span>Hiệu ứng Bầu trời</span>
              <b>${skyItems.length} hiệu ứng</b>
            </div>
            <div class="sg-cos-list">
              ${skyItems.map(renderCosmeticCard).join('')}
            </div>
          </div>
        `;
      } else {
        tabContentHtml = `
          <div class="sg-sec-block">
            <div class="sg-sec-label">
              <span>Phụ kiện góc đảo</span>
              <b>Bật nhiều món cùng lúc</b>
            </div>
            <div class="sg-cos-list">
              ${decorItems.map(renderCosmeticCard).join('')}
            </div>
          </div>
        `;
      }

      bodyHtml = `
        <div class="sg-shop-bal">
          <span>Giọt Nắng hiện có</span>
          <strong>${sgIcon('sun', 14, 'is-amber')} ${g?.points || 0}</strong>
        </div>
        <div class="sg-seg-tabs" role="tablist">
          <button type="button" class="sg-seg-tab ${state.shopTab === 'house' ? 'is-active' : ''}" data-shop-tab="house" role="tab">
            ${sgIcon('home', 14)}<span>Nhà</span>
          </button>
          <button type="button" class="sg-seg-tab ${state.shopTab === 'biome' ? 'is-active' : ''}" data-shop-tab="biome" role="tab">
            ${sgIcon('mountain', 14)}<span>Đảo &amp; Trời</span>
          </button>
          <button type="button" class="sg-seg-tab ${state.shopTab === 'decor' ? 'is-active' : ''}" data-shop-tab="decor" role="tab">
            ${sgIcon('layers', 14)}<span>Phụ kiện</span>
          </button>
        </div>
        ${tabContentHtml}
      `;
    } else if (state.openDrawer === 'pets') {
      title = 'Thú cưng đảo mây';
      iconName = 'paw';
      const cust = g?.customization || {};
      const catalog = Array.isArray(g?.cosmeticCatalog) ? g.cosmeticCatalog : [];
      const petItems = catalog.filter((it) => it.category === 'pet');
      const activePetsCount = petItems.filter((it) => it.equipped).length;
      const guardOn = Boolean(cust.guardDogActive);
      const guardLeft = Math.max(0, Number(cust.guardDogSecondsLeft || 0) - elapsedSinceLoad());
      const guardCost = Number(g?.guardDogCost || 120);

      bodyHtml = `
        <div class="sg-shop-bal">
          <span>Giọt Nắng · Đang thả <b>${activePetsCount}</b> thú cưng</span>
          <strong>${sgIcon('sun', 14, 'is-amber')} ${g?.points || 0}</strong>
        </div>

        <div class="sg-guard-card ${guardOn ? 'is-on' : ''}">
          <div class="sg-guard-hd">
            <div class="sg-cos-ico-badge">${renderCosmeticIcon('guard_dog', 44)}</div>
            <div>
              <strong>Cún Canh Vườn (24 giờ)</strong>
              <div class="sg-cos-desc">Canh gác trước cầu thang: 45–50% tỉ lệ sủa đuổi bạn bè sang trộm quả, thả sâu hay trêu nhà!</div>
            </div>
          </div>
          <div class="sg-guard-foot">
            ${guardOn ? `<span class="sg-cos-equipped">Đang trực · Còn ${fmtCountdown(guardLeft)}</span>` : '<span class="sg-muted-sm">Chưa kích hoạt</span>'}
            <button type="button" class="sg-btn sg-btn-gold sg-btn-sm" id="sgBtnBuyGuardDog" ${(g?.points || 0) < guardCost ? 'disabled' : ''}>
              ${sgIcon('sun', 13)}<span>${guardOn ? `Gia hạn +24g (${guardCost})` : `Thuê ${guardCost}`}</span>
            </button>
          </div>
        </div>

        <div class="sg-cos-list">
          ${petItems.map(renderCosmeticCard).join('')}
        </div>
      `;
    } else if (state.openDrawer === 'neighbors') {
      title = 'Xếp hạng & Phá vườn';
      iconName = 'trophy';
      const q = (state.neighborSearch || '').trim().toLowerCase();
      const list = (state.neighbors || []).filter((n) => {
        if (!q) return true;
        return `${n.fullName} ${n.className} ${n.username}`.toLowerCase().includes(q);
      });
      bodyHtml = `
        <div class="sg-search-box">
          ${sgIcon('search', 15)}
          <input type="search" id="sgNbSearch" placeholder="Tìm học sinh để ghé vườn..." value="${escapeAttr(state.neighborSearch)}" />
        </div>
        <div class="sg-nb-list">
          ${
            list.length === 0
              ? `<div class="sg-empty-sm">Không tìm thấy học sinh phù hợp.</div>`
              : list
                  .map((n) => {
                    const isViewing = String(state.activeGarden?.owner?.id) === String(n.userId);
                    return `
                      <div class="sg-nb-row ${isViewing ? 'is-viewing' : ''}">
                        <span class="sg-nb-rank ${n.rank <= 3 ? `is-r${n.rank}` : ''}">#${n.rank}</span>
                        ${renderAvatarChip(n.avatar, n.fullName)}
                        <div class="sg-nb-info">
                          <div class="sg-nb-name">
                            <strong>${escapeHtml(n.fullName)}</strong>
                            ${n.isMe ? '<span class="sg-me-chip">Em</span>' : ''}
                            ${n.className ? `<span class="sg-cls-tag">${escapeHtml(n.className)}</span>` : ''}
                          </div>
                          <div class="sg-nb-meta">
                            <span>${sgIcon('sparkle', 11)} ${n.vitality}</span>
                            <span>${sgIcon('sprout', 11)} ${n.plantedCount}</span>
                            ${
                              !n.isMe && (n.stealableCount > 0 || n.sabotageableCount > 0)
                                ? `<span class="sg-steal-tag">${sgIcon('steal', 11)} ${
                                    n.stealableCount > 0 ? `${n.stealableCount} trộm được` : `${n.sabotageableCount} chậu phá được`
                                  }</span>`
                                : n.rarest
                                  ? `<span style="color:${escapeAttr(n.rarest.rarityColor)};font-weight:700;">${escapeHtml(n.rarest.name)}</span>`
                                  : ''
                            }
                            ${n.guardDogActive ? `<span class="sg-guard-mini" title="Đang có Cún Canh Vườn">${sgIcon('shield', 11)}</span>` : ''}
                          </div>
                        </div>
                        <div class="sg-nb-acts">
                          ${
                            adminMode
                              ? `<button type="button" class="sg-btn sg-btn-ghost sg-btn-icon" data-grant-uid="${escapeAttr(n.userId)}" title="Tặng hạt giống thưởng">${sgIcon('gift', 14)}</button>`
                              : ''
                          }
                          <button type="button" class="sg-btn ${isViewing ? 'sg-btn-ghost' : 'sg-btn-primary'} sg-btn-sm" data-visit-uid="${escapeAttr(n.userId)}">
                            ${n.isMe ? 'Vườn em' : isViewing ? 'Đang xem' : 'Ghé'}
                          </button>
                        </div>
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
      `;
    } else if (state.openDrawer === 'bag') {
      title = 'Kho hạt & Hộp quà';
      iconName = 'bag';
      const boxes = g?.pendingBoxes || [];
      const seeds = Object.entries(g?.seeds || {})
        .filter(([, cnt]) => Number(cnt) > 0)
        .map(([spId, cnt]) => ({ sp: state.catalogById[spId], cnt: Number(cnt) }))
        .filter((x) => x.sp);

      bodyHtml = `
        <div class="sg-bag-wrap">
          ${
            boxes.length > 0
              ? `<div class="sg-bag-sec">
                   <div class="sg-bag-sec-hd">${sgIcon('gift', 14)}<strong>Hộp Hạt Giống chưa mở (${boxes.length})</strong></div>
                   <div class="sg-box-list">
                     ${boxes
                       .map(
                         (b) => `
                       <div class="sg-box-row">
                         <div class="sg-box-row-txt">
                           <strong>Hộp ${b.tier === 'elite' ? 'Tinh Anh' : 'Bí Ẩn'}</strong>
                           <div class="sg-muted-sm">${escapeHtml(b.sourceLabel || '')}</div>
                         </div>
                         <button type="button" class="sg-btn sg-btn-primary sg-btn-sm" data-open-box-id="${escapeAttr(b.id)}">Mở hộp</button>
                       </div>
                     `
                       )
                       .join('')}
                   </div>
                 </div>`
              : ''
          }
          <div class="sg-bag-sec">
            <div class="sg-bag-sec-hd">${sgIcon('sprout', 14)}<strong>Hạt giống trong túi (${seeds.reduce((a, b) => a + b.cnt, 0)})</strong></div>
            ${
              seeds.length === 0
                ? `<div class="sg-empty-sm">Túi hạt đang trống. Hoàn thành Bài kiểm tra, Bài tập hoặc Game ôn tập để nhận hộp hạt mới.</div>`
                : `<div class="sg-bag-seeds">
                     ${seeds
                       .map(({ sp, cnt }) => {
                         const rb = RARITY_BADGE_MAP[sp.rarity] || RARITY_BADGE_MAP.common;
                         return `
                           <div class="sg-bag-seed-card">
                             ${renderPlantAvatar(sp.id, 36)}
                             <div class="sg-bag-seed-txt">
                               <div class="sg-bag-seed-top">
                                 <strong>${escapeHtml(sp.name)}</strong>
                                 <span class="sg-rarity-mini ${rb.cls}">${rb.label}</span>
                               </div>
                               <div class="sg-bag-seed-meta">
                                 <span>${sgIcon('droplet', 11)} ${sp.waterNeeded} lần</span>
                                 <span>${sgIcon('clock', 11)} ${fmtCooldownLabel(sp.cooldownMinutes)}</span>
                               </div>
                               ${sp.trait ? `<div class="sg-bag-seed-trait">${escapeHtml(sp.trait.name)}: ${escapeHtml(sp.trait.desc)}</div>` : ''}
                             </div>
                             <span class="sg-sp-cnt">×${cnt}</span>
                           </div>
                         `;
                       })
                       .join('')}
                   </div>`
            }
          </div>
          <div class="sg-drop-info">
            <strong>Quà định kỳ mỗi 3 ngày (Hộp Tinh Anh)</strong>
            <span>Đợt quà kế tiếp: <strong>${fmtCountdown(Math.max(0, Number(g?.secondsUntilPeriodicGift || 0) - elapsedSinceLoad()))}</strong></span>
            <strong style="margin-top:4px;">Tỉ lệ rơi hạt giống</strong>
            <span>Thường 50% · Hiếm 28% · Sử thi 15% · Huyền thoại 6% · Thần thoại 1%</span>
            <small>Đạt ≥ 80% điểm bài kiểm tra, bài tập, game ôn tập hoặc nhận quà định kỳ mỗi 3 ngày đều nhận Hộp Tinh Anh tăng tỉ lệ cây hiếm.</small>
          </div>
        </div>
      `;
    } else if (state.openDrawer === 'thefts') {
      const logs = g?.theftLog || [];
      const totalLost = logs.reduce((acc, it) => acc + Number(it.pointsLost || 0), 0);
      const uniqueThieves = new Set(logs.map((it) => String(it.thiefId || it.thiefName || ''))).size;
      title = `Nhật ký đột nhập (${logs.length})`;
      iconName = 'alert';
      bodyHtml =
        logs.length === 0
          ? `<div class="sg-safe-card">
               <div class="sg-safe-orb">${sgIcon('shield', 28)}</div>
               <h4>Khu vườn của bạn an toàn!</h4>
               <p>Chúc mừng! Chưa có ai lẻn vào trộm quả hay phấn hoa trên đảo mây của bạn.</p>
             </div>`
          : `<div class="sg-theft-kpi-row">
               <div class="sg-theft-kpi"><span>Tổng lượt</span><strong>${logs.length}</strong></div>
               <div class="sg-theft-kpi"><span>Người trộm</span><strong>${uniqueThieves}</strong></div>
               <div class="sg-theft-kpi is-loss"><span>Bị trừ</span><strong>-${totalLost}</strong></div>
             </div>
             <div class="sg-theft-list is-drawer">
               ${logs
                 .map((it) => {
                   const rb = RARITY_BADGE_MAP[it.rarity] || RARITY_BADGE_MAP.common;
                   const ev = formatSecurityEventHtml(it);
                   return `
                     <div class="sg-theft-item">
                       <div class="sg-theft-ico">${sgIcon(ev.ico, 16)}</div>
                       <div class="sg-theft-info">
                         <div class="sg-theft-line">${ev.line}</div>
                         <div class="sg-theft-meta">
                           <span class="sg-rarity-mini ${rb.cls}">${escapeHtml(ev.badge)}</span>
                           <span>${fmtTimeShort(it.at)}${ev.lossTxt}</span>
                         </div>
                       </div>
                       <button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" data-revenge-uid="${escapeAttr(it.thiefId)}">
                         <span>Trả đũa</span>${sgIcon('arrowRight', 12)}
                       </button>
                     </div>
                   `;
                 })
                 .join('')}
             </div>`;
    } else {
      const catAll = state.catalog || [];
      title = `Sổ tay thực vật (${g?.counts?.discovered || 0}/${catAll.length || 30})`;
      iconName = 'book';
      const discSet = new Set(g?.discovered || []);
      const cntFruit = catAll.filter((p) => p.category === 'fruit').length;
      const cntFlower = catAll.filter((p) => p.category === 'flower').length;
      const cntOrn = catAll.filter((p) => p.category === 'ornamental').length;
      const filteredCat = state.almanacFilter === 'all' ? catAll : catAll.filter((p) => p.category === state.almanacFilter);
      bodyHtml = `
        <div class="sg-alm-filters">
          <button type="button" class="sg-alm-flt ${state.almanacFilter === 'all' ? 'is-active' : ''}" data-alm-flt="all">Tất cả (${catAll.length})</button>
          <button type="button" class="sg-alm-flt ${state.almanacFilter === 'fruit' ? 'is-active' : ''}" data-alm-flt="fruit">Ăn quả (${cntFruit})</button>
          <button type="button" class="sg-alm-flt ${state.almanacFilter === 'flower' ? 'is-active' : ''}" data-alm-flt="flower">Hoa (${cntFlower})</button>
          <button type="button" class="sg-alm-flt ${state.almanacFilter === 'ornamental' ? 'is-active' : ''}" data-alm-flt="ornamental">Cây cảnh (${cntOrn})</button>
        </div>
        <div class="sg-almanac-list">
          ${filteredCat
            .map((sp) => {
              const found = discSet.has(sp.id);
              const rb = RARITY_BADGE_MAP[sp.rarity] || RARITY_BADGE_MAP.common;
              const cb = CATEGORY_BADGE_MAP[sp.category] || CATEGORY_BADGE_MAP.ornamental;
              const unitLbl = sp.harvestUnit || cb.unit;
              return `
                <div class="sg-alm-card ${rb.cls} ${found ? 'is-found' : 'is-locked'}">
                  <div class="sg-alm-row-top">
                    ${
                      found
                        ? renderPlantAvatar(sp.id, 38)
                        : `<span class="sg-alm-orb">${sgIcon('question', 15)}</span>`
                    }
                    <div class="sg-alm-head-txt">
                      <strong class="sg-alm-name">${found ? escapeHtml(sp.name) : 'Loài chưa mở khóa'}</strong>
                      <div class="sg-alm-meta">
                        <span class="sg-cat-pill is-xs ${cb.cls}">${cb.label}</span>
                        ${found ? `<span>${sgIcon('sparkle', 11)} ${sp.vitality}</span><span>${sgIcon('sun', 11)} ${sp.fruitPoints}/${escapeHtml(unitLbl)}</span><span>${sgIcon('clock', 11)} ${fmtCooldownLabel(sp.cooldownMinutes)}</span>` : `<span>Tỉ lệ rơi ${rb.rate}</span>`}
                      </div>
                    </div>
                    <span class="sg-rarity-mini ${rb.cls}">${rb.label}</span>
                  </div>
                  ${
                    found && sp.trait
                      ? `<div class="sg-alm-trait">
                           <strong>${escapeHtml(sp.trait.name)}:</strong> ${escapeHtml(sp.trait.desc)}
                         </div>`
                      : ''
                  }
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }

    drawerEl.innerHTML = `
      <div class="sg-drawer-head">
        <div class="sg-drawer-title">${sgIcon(iconName, 17)}<h3>${title}</h3></div>
        <button type="button" class="sg-icon-close" id="sgCloseDrawer" aria-label="Đóng">${sgIcon('close', 16)}</button>
      </div>
      <div class="sg-drawer-body">${bodyHtml}</div>
    `;
    drawerEl.classList.add('is-open');
    const newBody = drawerEl.querySelector('.sg-drawer-body');
    if (newBody && savedScrollTop > 0) {
      newBody.scrollTop = savedScrollTop;
    }

    drawerEl.querySelector('#sgCloseDrawer')?.addEventListener('click', () => {
      state.openDrawer = null;
      renderHudOverlay();
      renderDrawer();
    });

    const nbSearch = drawerEl.querySelector('#sgNbSearch');
    if (nbSearch) {
      nbSearch.addEventListener('input', () => {
        state.neighborSearch = nbSearch.value;
        const pos = nbSearch.selectionStart;
        renderDrawer();
        const nextInp = drawerEl.querySelector('#sgNbSearch');
        if (nextInp) {
          nextInp.focus();
          try {
            nextInp.setSelectionRange(pos, pos);
          } catch {}
        }
      });
    }

    drawerEl.querySelectorAll('[data-visit-uid]').forEach((btn) => {
      btn.addEventListener('click', () => visitNeighbor(btn.getAttribute('data-visit-uid')));
    });
    drawerEl.querySelectorAll('[data-grant-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.getAttribute('data-grant-uid');
        const row = state.neighbors.find((x) => String(x.userId) === String(uid));
        if (row) openAdminGrantModal(row);
      });
    });
    drawerEl.querySelectorAll('[data-open-box-id]').forEach((btn) => {
      btn.addEventListener('click', () => openSeedBoxModal(btn.getAttribute('data-open-box-id')));
    });
    drawerEl.querySelectorAll('[data-alm-flt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.almanacFilter = btn.getAttribute('data-alm-flt') || 'all';
        renderDrawer();
      });
    });
    drawerEl.querySelectorAll('[data-revenge-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.getAttribute('data-revenge-uid');
        state.openDrawer = null;
        visitNeighbor(uid);
      });
    });
    drawerEl.querySelectorAll('[data-shop-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.shopTab = btn.getAttribute('data-shop-tab') || 'house';
        renderDrawer();
      });
    });
    drawerEl.querySelectorAll('[data-cos-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-cos-buy');
        handleCustomize({ action: 'buy', itemId: id }, { celebrateHouse: id.startsWith('house_') || id.startsWith('frame_') });
      });
    });
    drawerEl.querySelectorAll('[data-cos-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-cos-equip');
        handleCustomize({ action: 'equip', itemId: id }, { celebrateHouse: id.startsWith('house_') || id.startsWith('frame_') });
      });
    });
    drawerEl.querySelectorAll('[data-free-roof]').forEach((btn) => {
      btn.addEventListener('click', () => {
        handleCustomize({ action: 'free', roofColor: btn.getAttribute('data-free-roof') }, { celebrateHouse: true });
      });
    });
    drawerEl.querySelectorAll('[data-free-icon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        handleCustomize({ action: 'free', signIcon: btn.getAttribute('data-free-icon') }, { celebrateHouse: true });
      });
    });
    drawerEl.querySelector('#sgBtnBuyGuardDog')?.addEventListener('click', () => {
      handleCustomize({ action: 'buy_guard_dog' }, { celebrateHouse: false });
    });
    drawerEl.querySelector('#sgShopOpenHouseModal')?.addEventListener('click', () => {
      state.openDrawer = null;
      renderHudOverlay();
      renderDrawer();
      openHouseRenameModal();
    });
  }

  function renderEntryReport() {
    if (!overlayEl) return;
    const hostEl = overlayEl.querySelector('#sgEntryReport');
    if (!hostEl) return;
    const g = state.myGarden;
    if (!state.entryReportOpen || !g) {
      hostEl.classList.remove('is-open');
      hostEl.innerHTML = '';
      return;
    }

    const logs = Array.isArray(g.theftLog) ? g.theftLog : [];
    const unreadCnt = Math.min(logs.length, Math.max(0, Number(state.entryReportUnreadCount || 0)));
    const recent = unreadCnt > 0 ? logs.slice(0, unreadCnt) : [];

    if (recent.length === 0) {
      hostEl.innerHTML = `
        <div class="sg-report-card is-safe" role="dialog" aria-modal="true" aria-label="Báo cáo an ninh khu vườn">
          <button type="button" class="sg-icon-close sg-report-x" id="sgReportCloseX" aria-label="Đóng">${sgIcon('close', 15)}</button>
          <div class="sg-report-orb is-safe">${sgIcon('shield', 30)}</div>
          <h3>Khu vườn của bạn an toàn!</h3>
          <p class="sg-report-sub">Chúc mừng! Chưa có ai lẻn vào trộm quả hay phấn hoa kể từ lần ghé trước.</p>
          <div class="sg-report-chips">
            <span>${sgIcon('sparkle', 13)} Sinh khí <strong>${g.vitality}</strong></span>
            <span>${sgIcon('sun', 13)} <strong>${g.points}</strong> Giọt Nắng</span>
            <span>${sgIcon('leaf', 13)} <strong>${g.counts?.mature || 0}</strong> cây trưởng thành</span>
          </div>
          <div class="sg-report-actions">
            ${logs.length > 0 ? `<button type="button" class="sg-btn sg-btn-ghost" id="sgReportOpenLog">Xem nhật ký cũ (${logs.length})</button>` : ''}
            <button type="button" class="sg-btn sg-btn-primary" id="sgReportEnterBtn">Vào vườn ngay</button>
          </div>
        </div>
      `;
    } else {
      const totalLost = recent.reduce((acc, it) => acc + Number(it.pointsLost || 0), 0);
      const uniqueThieves = new Set(recent.map((it) => String(it.thiefId || it.thiefName || ''))).size;
      hostEl.innerHTML = `
        <div class="sg-report-card is-alert" role="dialog" aria-modal="true" aria-label="Báo cáo đột nhập khu vườn">
          <button type="button" class="sg-icon-close sg-report-x" id="sgReportCloseX" aria-label="Đóng">${sgIcon('close', 15)}</button>
          <div class="sg-report-orb is-alert">${sgIcon('alert', 28)}</div>
          <h3>Báo cáo đột nhập khu vườn</h3>
          <p class="sg-report-sub">Trong lúc bạn vắng mặt, có <strong>${uniqueThieves}</strong> bạn đã lẻn vào phá vườn!</p>
          <div class="sg-theft-kpi-row">
            <div class="sg-theft-kpi"><span>Lượt bị trộm</span><strong>${recent.length}</strong></div>
            <div class="sg-theft-kpi"><span>Kẻ đột nhập</span><strong>${uniqueThieves}</strong></div>
            <div class="sg-theft-kpi is-loss"><span>Bị trừ</span><strong>-${totalLost}</strong></div>
          </div>
          <div class="sg-report-list">
            ${recent
              .slice(0, 6)
              .map((it) => {
                const ev = formatSecurityEventHtml(it);
                return `
                  <div class="sg-report-row">
                    <div class="sg-report-row-txt">
                      ${ev.line}
                      <div class="sg-theft-meta">${fmtTimeShort(it.at)}${ev.lossTxt}</div>
                    </div>
                    <button type="button" class="sg-btn sg-btn-steal sg-btn-sm" data-report-revenge="${escapeAttr(it.thiefId)}">
                      <span>Trả đũa</span>${sgIcon('arrowRight', 12)}
                    </button>
                  </div>
                `;
              })
              .join('')}
          </div>
          <div class="sg-report-actions">
            <button type="button" class="sg-btn sg-btn-ghost" id="sgReportOpenLog">Xem nhật ký</button>
            <button type="button" class="sg-btn sg-btn-primary" id="sgReportEnterBtn">Đã hiểu</button>
          </div>
        </div>
      `;
    }

    hostEl.classList.add('is-open');
    hostEl.onclick = (e) => {
      if (e.target === hostEl) dismissEntryReport();
    };
    hostEl.querySelector('#sgReportCloseX')?.addEventListener('click', () => dismissEntryReport());
    hostEl.querySelector('#sgReportEnterBtn')?.addEventListener('click', () => dismissEntryReport());
    hostEl.querySelector('#sgReportOpenLog')?.addEventListener('click', () => dismissEntryReport({ openThefts: true }));
    hostEl.querySelectorAll('[data-report-revenge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.getAttribute('data-report-revenge');
        dismissEntryReport();
        visitNeighbor(uid);
      });
    });
  }

  function closeHouseRenameModal() {
    state.houseModalOpen = false;
    const hostEl = overlayEl?.querySelector('#sgHouseModal');
    if (hostEl) {
      hostEl.classList.remove('is-open');
      hostEl.innerHTML = '';
    }
  }

  function openHouseRenameModal() {
    const g = state.activeGarden;
    const hostEl = overlayEl?.querySelector('#sgHouseModal');
    if (!g || !hostEl) return;
    state.houseModalOpen = true;
    state.selectedSlot = -1;
    renderPotInspector();
    renderFloatingPinsStructure();

    const ownerName = g.owner?.fullName || 'Học sinh';
    const shortFirst = String(ownerName).trim().split(/\s+/).pop() || 'Mây';
    const defaultLabel = `Nhà của ${shortFirst}`;
    const cust = g.customization || {};
    const curCustom = String(g.gardenName || '').trim();
    const curDisplay = g.displayGardenName || curCustom || defaultLabel;
    const curGreeting = String(cust.greeting || '').trim();
    const housePrank = g.housePrank || null;

    if (!g.isOwner) {
      hostEl.innerHTML = `
        <div class="sg-report-card sg-house-card">
          <button type="button" class="sg-icon-close sg-report-x" id="sgHouseCloseX" aria-label="Đóng">${sgIcon('close', 16)}</button>
          <div class="sg-house-plaque-preview">
            <span class="sg-house-plaque-stud"></span>
            <span class="sg-house-plaque-txt">${escapeHtml(curDisplay)}</span>
            <span class="sg-house-plaque-stud"></span>
          </div>
          <h3 class="sg-report-title" style="margin-top:12px;">${escapeHtml(curDisplay)}</h3>
          <p class="sg-report-sub">Ngôi nhà trên đỉnh mây của <strong>${escapeHtml(ownerName)}</strong>${g.owner?.className ? ` · Lớp ${escapeHtml(g.owner.className)}` : ''}.</p>
          ${
            curGreeting
              ? `<div class="sg-house-greeting-bubble">“${escapeHtml(curGreeting)}”</div>`
              : ''
          }
          ${
            housePrank
              ? `<div class="sg-sabotage-banner" style="margin-top:10px;">
                   ${sgIcon('home', 14)}
                   <span>Nhà này đang bị <strong>${escapeHtml(housePrank.byName || 'bạn bè')}</strong> ${housePrank.kind === 'cobweb' ? 'treo mạng nhện' : 'bắn sơn màu'}!</span>
                 </div>`
              : g.canPrankHouse
                ? `<div class="sg-house-prank-row">
                     <button type="button" class="sg-btn sg-btn-sabotage sg-btn-sm" data-prank-house="paint">${sgIcon('palette', 14)}<span>Bắn sơn (+3)</span></button>
                     <button type="button" class="sg-btn sg-btn-steal sg-btn-sm" data-prank-house="cobweb">${sgIcon('bug', 14)}<span>Treo mạng nhện (+3)</span></button>
                   </div>`
                : ''
          }
          <div class="sg-report-actions" style="margin-top:14px;">
            <button type="button" class="sg-btn sg-btn-ghost" id="sgHouseOkBtn">Đóng</button>
          </div>
        </div>
      `;
      hostEl.classList.add('is-open');
      hostEl.onclick = (e) => {
        if (e.target === hostEl) closeHouseRenameModal();
      };
      hostEl.querySelector('#sgHouseCloseX')?.addEventListener('click', closeHouseRenameModal);
      hostEl.querySelector('#sgHouseOkBtn')?.addEventListener('click', closeHouseRenameModal);
      hostEl.querySelectorAll('[data-prank-house]').forEach((btn) => {
        btn.addEventListener('click', () => handlePrankHouse(btn.getAttribute('data-prank-house')));
      });
      return;
    }

    const presets = ['Biệt Thự Mây', 'Vườn Địa Đàng', 'Góc Bình Yên', 'Đảo Hoa Nắng'];
    const roofColors = Array.isArray(g.roofColors) ? g.roofColors : [];
    const signIcons = Array.isArray(g.signIcons) ? g.signIcons : [];
    let pickedRoof = cust.roofColor || 'coral';
    let pickedIcon = cust.signIcon || 'none';

    hostEl.innerHTML = `
      <div class="sg-report-card sg-house-card">
        <button type="button" class="sg-icon-close sg-report-x" id="sgHouseCloseX" aria-label="Đóng">${sgIcon('close', 16)}</button>
        <div class="sg-house-head-ico">${sgIcon('home', 22)}</div>
        <h3 class="sg-report-title">Tùy chỉnh Ngôi nhà</h3>

        ${
          housePrank
            ? `<div class="sg-sabotage-banner" style="margin-bottom:10px;justify-content:space-between;">
                 <span><strong>${escapeHtml(housePrank.byName || 'Bạn bè')}</strong> vừa ${housePrank.kind === 'cobweb' ? 'treo mạng nhện' : 'bắn sơn màu'}!</span>
                 <button type="button" class="sg-btn sg-btn-clean sg-btn-sm" id="sgBtnCleanHouseNow">${sgIcon('broom', 13)}<span>Dọn (+2)</span></button>
               </div>`
            : ''
        }

        <div class="sg-house-plaque-preview" aria-live="polite">
          <span class="sg-house-plaque-stud"></span>
          <span class="sg-house-plaque-main">
            <span class="sg-house-plaque-ico ${pickedIcon === 'none' ? 'hidden' : ''}" id="sgHousePlaqueIco">${pickedIcon === 'none' ? '' : sgIcon(pickedIcon, 17)}</span>
            <span class="sg-house-plaque-txt" id="sgHousePlaquePreview">${escapeHtml(curDisplay)}</span>
          </span>
          <span class="sg-house-plaque-stud"></span>
        </div>

        <div class="sg-house-input-wrap">
          <input type="text" id="sgHouseNameInput" class="sg-house-input" maxlength="24" value="${escapeAttr(curCustom)}" placeholder="${escapeAttr(defaultLabel)}" autocomplete="off" />
          <span class="sg-house-counter" id="sgHouseCounter">${curCustom.length}/24</span>
        </div>

        <div class="sg-house-presets">
          ${presets
            .map(
              (p) => `<button type="button" class="sg-house-preset-chip" data-house-preset="${escapeAttr(p)}">${escapeHtml(p)}</button>`
            )
            .join('')}
        </div>

        <div class="sg-house-input-wrap" style="margin-top:10px;">
          <input type="text" id="sgHouseGreetingInput" class="sg-house-input" maxlength="60" value="${escapeAttr(curGreeting)}" placeholder="Lời chào khi bạn ghé" autocomplete="off" />
        </div>

        ${
          cust.supportsRoofColor !== false
            ? `<div class="sg-free-box" style="margin-top:10px;text-align:left;">
                 <div class="sg-free-box-row">
                   <span>Màu mái</span>
                   <div class="sg-roof-swatches">
                     ${roofColors
                       .map(
                         (rc) => `<button type="button" class="sg-roof-dot ${pickedRoof === rc.id ? 'is-picked' : ''}" data-m-roof="${escapeAttr(rc.id)}" style="background:${escapeAttr(rc.hex)};" title="${escapeAttr(rc.label)}"></button>`
                       )
                       .join('')}
                   </div>
                 </div>
               </div>`
            : ''
        }

        <div class="sg-report-actions" style="margin-top:14px;">
          <button type="button" class="sg-btn sg-btn-ghost" id="sgHouseOpenShopBtn">${sgIcon('palette', 14)}<span>Đổi kiểu nhà</span></button>
          <button type="button" class="sg-btn sg-btn-primary" id="sgHouseSaveBtn">Lưu thay đổi</button>
        </div>
      </div>
    `;

    hostEl.classList.add('is-open');
    const inp = hostEl.querySelector('#sgHouseNameInput');
    const grInp = hostEl.querySelector('#sgHouseGreetingInput');
    const previewEl = hostEl.querySelector('#sgHousePlaquePreview');
    const previewIcoEl = hostEl.querySelector('#sgHousePlaqueIco');
    const counterEl = hostEl.querySelector('#sgHouseCounter');
    const saveBtn = hostEl.querySelector('#sgHouseSaveBtn');

    const syncPreview = () => {
      const val = String(inp?.value || '').trim();
      if (previewEl) previewEl.textContent = val || defaultLabel;
      if (counterEl) counterEl.textContent = `${val.length}/24`;
      if (previewIcoEl) {
        if (!pickedIcon || pickedIcon === 'none') {
          previewIcoEl.innerHTML = '';
          previewIcoEl.classList.add('hidden');
        } else {
          previewIcoEl.innerHTML = sgIcon(pickedIcon, 17);
          previewIcoEl.classList.remove('hidden');
        }
      }
    };
    syncPreview();

    inp?.addEventListener('input', syncPreview);
    inp?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveBtn?.click();
      }
    });
    setTimeout(() => {
      inp?.focus();
    }, 60);

    hostEl.querySelector('#sgBtnCleanHouseNow')?.addEventListener('click', handleCleanHouse);
    hostEl.querySelectorAll('[data-house-preset]').forEach((chip) => {
      chip.addEventListener('click', () => {
        if (inp) {
          inp.value = chip.getAttribute('data-house-preset') || '';
          syncPreview();
          inp.focus();
        }
      });
    });
    hostEl.querySelectorAll('[data-m-roof]').forEach((btn) => {
      btn.addEventListener('click', () => {
        pickedRoof = btn.getAttribute('data-m-roof') || 'coral';
        hostEl.querySelectorAll('[data-m-roof]').forEach((b) => b.classList.toggle('is-picked', b === btn));
      });
    });
    hostEl.querySelectorAll('[data-m-icon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        pickedIcon = btn.getAttribute('data-m-icon') || 'none';
        hostEl.querySelectorAll('[data-m-icon]').forEach((b) => b.classList.toggle('is-picked', b === btn));
        syncPreview();
      });
    });

    hostEl.onclick = (e) => {
      if (e.target === hostEl) closeHouseRenameModal();
    };
    hostEl.querySelector('#sgHouseCloseX')?.addEventListener('click', closeHouseRenameModal);
    hostEl.querySelector('#sgHouseOpenShopBtn')?.addEventListener('click', () => {
      closeHouseRenameModal();
      state.shopTab = 'house';
      state.openDrawer = 'shop';
      renderHudOverlay();
      renderDrawer();
    });

    saveBtn?.addEventListener('click', async () => {
      const nextVal = String(inp?.value || '').trim();
      const nextGreeting = String(grInp?.value || '').trim();
      saveBtn.disabled = true;
      saveBtn.textContent = 'Đang lưu...';
      const ok = await handleCustomize(
        { action: 'free', gardenName: nextVal, greeting: nextGreeting, roofColor: pickedRoof, signIcon: pickedIcon },
        { celebrateHouse: true }
      );
      if (ok) {
        closeHouseRenameModal();
      } else {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Lưu thay đổi';
      }
    });
  }

  function renderAllLayers() {
    renderHudOverlay();
    renderFloatingPinsStructure();
    renderHouse3dFloat();
    renderLocalAdminLightBar();
    renderPotInspector();
    renderDrawer();
    renderEntryReport();
  }

  function mount() {
    unmount();
    const curUid = String(getUser?.()?.id || '');
    if (curUid && state.lastUserId && curUid !== state.lastUserId) {
      state.myGarden = null;
      state.activeGarden = null;
      state.neighbors = [];
      state.selectedSlot = -1;
      state.openDrawer = null;
    }
    state.lastUserId = curUid;
    state.entryReportOpen = false;
    state.entryReportShown = false;
    state.entryReportUnreadCount = 0;
    mounted = true;

    overlayEl = document.createElement('div');
    overlayEl.id = 'sgFullscreenOverlay';
    overlayEl.className = 'sg-fullscreen';
    overlayEl.innerHTML = `
      <div class="sg3d-canvas-host" id="sg3dCanvasHost"></div>
      <div class="sg3d-pins" id="sg3dPins"></div>
      <div class="sg-house-3d-float" id="sgHouse3dFloat" style="display:none;"></div>
      <div class="sg3d-hud" id="sg3dHud"></div>
      <div class="sg-admin-light-bar" id="sgAdminLightBar" style="display:none;"></div>
      <aside class="sg-pot-float is-hidden" id="sgPotFloat"></aside>
      <aside class="sg-drawer" id="sgDrawer"></aside>
      <div class="sg-entry-report" id="sgEntryReport"></div>
      <div class="sg-entry-report sg-house-modal" id="sgHouseModal"></div>
    `;
    document.body.appendChild(overlayEl);
    document.body.classList.add('sg-fullscreen-lock');

    const canvasHost = overlayEl.querySelector('#sg3dCanvasHost');
    try {
      engine3d = createSkyGarden3D({
        container: canvasHost,
        onSelectSlot: (idx) => {
          if (state.activeGarden?.isOwner && state.swapSourceSlot >= 0) {
            if (idx === state.swapSourceSlot) {
              state.swapSourceSlot = -1;
              renderAllLayers();
            } else {
              handleSwapSlots(state.swapSourceSlot, idx);
            }
            return;
          }
          state.house3dMenuOpen = false;
          state.selectedSlot = idx;
          renderHouse3dFloat();
          renderPotInspector();
          renderFloatingPinsStructure();
        },
        onClickHouse: () => {
          state.selectedSlot = -1;
          engine3d?.setSelectedSlot(-1);
          state.house3dMenuOpen = !state.house3dMenuOpen;
          renderPotInspector();
          renderFloatingPinsStructure();
          renderHouse3dFloat();
        },
        onBackgroundClick: () => {
          let changed = false;
          if (state.selectedSlot !== -1) {
            state.selectedSlot = -1;
            renderPotInspector();
            renderFloatingPinsStructure();
            changed = true;
          }
          if (state.house3dMenuOpen) {
            state.house3dMenuOpen = false;
            renderHouse3dFloat();
            changed = true;
          }
          if (changed) engine3d?.setSelectedSlot(-1);
        },
        onProjectPins: updatePinPositions,
      });
      syncRealtimeTheme();
    } catch (err) {
      console.error('SkyGarden 3D init error:', err);
      canvasHost.innerHTML = `<div class="sg-empty-sm" style="padding:60px;text-align:center;color:#fff;">Trình duyệt chưa hỗ trợ WebGL 3D.</div>`;
    }

    keydownHandler = (e) => {
      if (e.key !== 'Escape') return;
      // Ignore if a global modal is currently open
      const modalBd = document.getElementById('modalBackdrop');
      if (modalBd && !modalBd.classList.contains('hidden')) return;
      if (state.houseModalOpen) {
        closeHouseRenameModal();
      } else if (state.house3dMenuOpen) {
        state.house3dMenuOpen = false;
        renderHouse3dFloat();
      } else if (state.entryReportOpen) {
        dismissEntryReport();
      } else if (state.openDrawer) {
        state.openDrawer = null;
        renderHudOverlay();
        renderDrawer();
      } else if (state.selectedSlot !== -1) {
        state.selectedSlot = -1;
        engine3d?.setSelectedSlot(-1);
        renderPotInspector();
        renderFloatingPinsStructure();
      }
    };
    document.addEventListener('keydown', keydownHandler);

    // Live 1-second timer tick updates ONLY countdown spans in-place
    tickInterval = setInterval(() => {
      if (!mounted || !state.activeGarden || !overlayEl) return;
      let needsFullRefresh = false;
      overlayEl.querySelectorAll('.sg-live-cd').forEach((el) => {
        const sIdx = Number(el.getAttribute('data-cd-slot'));
        const kind = el.getAttribute('data-cd-kind');
        const slot = state.activeGarden?.slots?.[sIdx];
        if (!slot) return;
        const rem = kind === 'expire' ? liveSlotSecondsUntilExpire(slot) : liveSlotSecondsUntilWater(slot);
        el.textContent = fmtCountdown(rem);
        if (rem <= 0) needsFullRefresh = true;
      });
      if (needsFullRefresh) {
        if (state.activeGarden.isOwner) loadMyGarden({ silent: true, keepSelection: true });
        else visitNeighbor(state.activeGarden.owner?.id);
      }
    }, 1000);

    // Automatically adjust Day / Sunset / Night in real time every 60 seconds
    themeInterval = setInterval(() => {
      if (mounted && engine3d) syncRealtimeTheme();
    }, 60000);

    loadMyGarden({ keepSelection: false });
  }

  function unmount() {
    mounted = false;
    if (tickInterval) {
      clearInterval(tickInterval);
      tickInterval = null;
    }
    if (themeInterval) {
      clearInterval(themeInterval);
      themeInterval = null;
    }
    if (keydownHandler) {
      document.removeEventListener('keydown', keydownHandler);
      keydownHandler = null;
    }
    if (engine3d) {
      engine3d.dispose();
      engine3d = null;
    }
    if (interiorCtrl) {
      interiorCtrl.close();
      interiorCtrl = null;
    }
    if (overlayEl) {
      overlayEl.remove();
      overlayEl = null;
    }
    document.body.classList.remove('sg-fullscreen-lock');
  }

  return {
    mount,
    unmount,
    isOpen: () => mounted,
    refresh: () => loadMyGarden({ silent: true, keepSelection: true }),
  };
}
