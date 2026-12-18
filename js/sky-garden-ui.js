import { api } from './api.js?v=20261218g';
import { escapeHtml, escapeAttr } from './exam-engine.js?v=20261127p';
import { createSkyGarden3D } from './sky-garden-3d.js?v=20261218k';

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
  bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  archive: '<rect x="2" y="4" width="20" height="5" rx="1.5"/><path d="M4 9v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9"/><line x1="10" y1="13" x2="14" y2="13"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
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
    openDrawer: null, // null | 'neighbors' | 'bag' | 'almanac' | 'thefts'
    entryReportOpen: false,
    entryReportShown: false,
    entryReportUnreadCount: 0,
    loadedAtMs: Date.now(),
    lastUserId: '',
    busy: false,
    neighborSearch: '',
    almanacFilter: 'all', // 'all' | 'fruit' | 'flower' | 'ornamental'
  };

  function isAdmin() {
    return getUser?.()?.role === 'admin';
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
    const theme = computeRealtimeTheme(serverHour);
    engine3d?.setTheme(theme);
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
    }
    if (engine3d) {
      syncRealtimeTheme(gardenData.serverHour ?? null);
      engine3d.setGardenData(gardenData, state.selectedSlot);
    }
    renderAllLayers();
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
      if (res.periodicGiftGranted) {
        showToast('Quà định kỳ 3 ngày! Bạn vừa nhận 1 Hộp Tinh Anh miễn phí trong Kho hạt!', 'success');
      }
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
      showToast(`Đang ghé thăm khu vườn của ${res.garden?.owner?.fullName || 'bạn'}`, 'info');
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
      const sp = state.catalogById[speciesId];
      showToast(`Đã gieo hạt ${sp?.name || 'cây mới'} vào Ô #${slotIndex + 1}`, 'success');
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
      const traitBit = r.traitNote ? ` · ${r.traitNote}` : '';
      if (r.regrewBatch) {
        const nextWave = (Number(r.harvestCount || 0) + 1);
        showToast(
          `Đã tưới dưỡng ${r.species?.name || 'cây'} — ra đợt ${nextWave}/${r.maxHarvests || 3} sẵn sàng thu hoạch! (+${r.pointsEarned} Giọt Nắng${traitBit})`,
          'success'
        );
      } else if (r.justMatured) {
        if (r.species?.category === 'ornamental') {
          showToast(`${r.species?.name || 'Cây cảnh'} đã trưởng thành & tỏa Sinh khí trong 12 giờ! (+${r.pointsEarned} Giọt Nắng${traitBit})`, 'success');
        } else {
          showToast(`${r.species?.name || 'Cây'} đã trưởng thành & ra đợt 1/${r.maxHarvests || 3}! (+${r.pointsEarned} Giọt Nắng${traitBit})`, 'success');
        }
      } else {
        showToast(`Đã tưới ${r.species?.name || 'cây'} (${r.waterCount}/${r.waterNeeded}) · +${r.pointsEarned} Giọt Nắng${traitBit}`, 'success');
      }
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
      const traitBit = r.traitNote ? ` · ${r.traitNote}` : '';
      if (r.plantFinished) {
        showToast(
          `Thu hoạch đợt cuối (${r.harvestNumber}/${r.maxHarvests}) ${r.fruitsHarvested} ${r.species?.fruitName || ''} · +${r.pointsEarned} Giọt Nắng! Cây đã hoàn thành vòng đời${traitBit}`,
          'success'
        );
      } else {
        showToast(
          `Thu hoạch đợt ${r.harvestNumber}/${r.maxHarvests} (${r.fruitsHarvested} ${r.species?.fruitName || ''}) · +${r.pointsEarned} Giọt Nắng${traitBit}. Tưới tiếp để kết đợt sau!`,
          'success'
        );
      }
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
      const r = res.result || {};
      engine3d?.playStealEffect(slotIndex);
      applyGardenResponse(res.garden, { keepSelection: true, isOwn: false });
      const traitBit = r.traitNote ? ` · ${r.traitNote}` : '';
      const lossBit = r.ownerPointsLost > 0 ? ` · ${r.ownerName} bị trừ -${r.ownerPointsLost}` : '';
      const actVerb = r.category === 'flower' ? 'Trộm phấn hoa thành công' : 'Hái trộm quả thành công';
      showToast(
        `${actVerb}: 1 ${r.fruitName || 'món'} (+${r.pointsEarned} Giọt Nắng${lossBit} · còn ${r.stealsRemaining} lượt${traitBit})`,
        'success'
      );
      refreshNeighborsSilently();
    } catch (err) {
      state.busy = false;
      showToast(err?.message || 'Không thể hái trộm chậu này.', 'warning');
    }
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
      showToast(`Đã mở khóa Ô mây #${newIdx + 1}`, 'success');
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
      showToast(
        res.result?.storedToShelf
          ? `Đã cất "${res.result.speciesName}" vào Kệ Sưu Tầm`
          : `Đã dọn sạch Ô #${slotIndex + 1}`,
        'info'
      );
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
                  <div class="sg-reveal-orb" style="background:radial-gradient(circle at 35% 30%, ${escapeAttr(sp.colors?.secondary || '#fff')}, ${escapeAttr(sp.colors?.primary || '#22c55e')});">
                    ${sgIcon('sprout', 32)}
                  </div>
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
                   ${sgIcon('steal', 14)}<span>Còn <strong>${g.viewerStealsRemaining}/${g.maxDailySteals}</strong> lượt trộm</span>
                 </div>`
              : `<div class="sg-hud-stats">
                   <div class="sg-hud-stat" title="Tổng điểm Sinh khí khu vườn">${sgIcon('sparkle', 14, 'is-emerald')}<span>Sinh khí</span><strong>${g.vitality}</strong></div>
                   <span class="sg-hud-sep"></span>
                   <div class="sg-hud-stat is-sun" title="Giọt Nắng">${sgIcon('sun', 14, 'is-amber')}<strong>${g.points}</strong><span>Giọt Nắng</span></div>
                   <span class="sg-hud-sep"></span>
                   <div class="sg-hud-stat" title="Sưu tập thực vật">${sgIcon('leaf', 14, 'is-sky')}<strong>${g.counts?.discovered || 0}/${g.counts?.catalogTotal || 30}</strong></div>
                 </div>`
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
    hudEl.querySelector('#sgBtnOpenBoxHud')?.addEventListener('click', () => openSeedBoxModal());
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
        } else if (!slot) {
          if (isOwner && (g.counts?.seedTotal || 0) > 0 && isSel) {
            inner = `${sgIcon('sprout', 12)}<span>Gieo hạt</span>`;
            tone = 'is-plant';
          } else {
            return '';
          }
        } else if (isOwner) {
          if (slot.isMature && slot.category === 'ornamental') {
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
        state.selectedSlot = idx;
        engine3d?.setSelectedSlot(idx);
        const curSlot = state.activeGarden?.slots?.[idx];
        if (state.activeGarden?.isOwner && curSlot?.canWater && liveSlotSecondsUntilWater(curSlot) <= 0) {
          handleWater(idx);
        } else if (state.activeGarden?.isOwner && curSlot?.canHarvest) {
          handleHarvest(idx);
        } else if (!state.activeGarden?.isOwner && curSlot?.canSteal) {
          handleSteal(idx);
        } else {
          renderPotInspector();
          renderFloatingPinsStructure();
        }
      });
    });
  }

  function updatePinPositions(coords) {
    if (!overlayEl) return;
    const pinLayer = overlayEl.querySelector('#sg3dPins');
    if (!pinLayer) return;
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
                           <span class="sg-sp-dot" style="background:${escapeAttr(sp.colors?.primary || '#22c55e')}"></span>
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
        if (!slot.isMature) {
          actionBtns = `
            <button type="button" class="sg-btn ${canWaterNow ? 'sg-btn-water' : 'sg-btn-disabled'}" id="sgBtnWaterSlot" ${canWaterNow ? '' : 'disabled'}>
              ${
                canWaterNow
                  ? `${sgIcon('droplet', 15)}<span>Tưới nước (+10)</span>`
                  : `${sgIcon('clock', 15)}<span>Chờ tưới: <b class="sg-live-cd" data-cd-slot="${idx}" data-cd-kind="water">${fmtCountdown(remWater)}</b></span>`
              }
            </button>
            ${
              !canWaterNow && isAdmin()
                ? `<button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" id="sgBtnAdminFastWater" title="Xem nhanh giai đoạn (GV)">${sgIcon('bolt', 14)}<span>Tưới thử</span></button>`
                : ''
            }
            <button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" id="sgBtnClearSlot" title="Nhổ cây">${sgIcon('trash', 14)}</button>
          `;
        } else if (isOrn) {
          actionBtns = `
            <div class="sg-visit-note">
              ${sgIcon('clock', 14)}
              <span>Cây cảnh tỏa Sinh khí trong 12 giờ rồi tự trống ô · Còn <b class="sg-live-cd" data-cd-slot="${idx}" data-cd-kind="expire">${fmtCountdown(remExpire)}</b></span>
            </div>
          `;
        } else if (slot.needsReWater) {
          actionBtns = `
            <button type="button" class="sg-btn ${canWaterNow ? 'sg-btn-water' : 'sg-btn-disabled'}" id="sgBtnWaterSlot" ${canWaterNow ? '' : 'disabled'}>
              ${
                canWaterNow
                  ? `${sgIcon('droplet', 15)}<span>Tưới dưỡng đợt ${curWave}/${maxH} (+10)</span>`
                  : `${sgIcon('clock', 15)}<span>Chờ tưới đợt ${curWave}: <b class="sg-live-cd" data-cd-slot="${idx}" data-cd-kind="water">${fmtCountdown(remWater)}</b></span>`
              }
            </button>
            ${
              !canWaterNow && isAdmin()
                ? `<button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" id="sgBtnAdminFastWater" title="Xem nhanh đợt mới (GV)">${sgIcon('bolt', 14)}<span>Tưới thử</span></button>`
                : ''
            }
          `;
        } else {
          actionBtns = `
            <button type="button" class="sg-btn sg-btn-gold" id="sgBtnHarvestSlot">
              ${sgIcon('harvest', 15)}<span>Thu hoạch đợt ${curWave}/${maxH}${isFinalWave ? ' (cuối)' : ''} · +${slot.fruits * slot.fruitPoints}</span>
            </button>
          `;
        }
      } else {
        if (slot.stealBlockReason === 'not_stealable_category' || slot.stealableCategory === false) {
          actionBtns = `<div class="sg-visit-note">${sgIcon('shield', 14)}<span>${escapeHtml(cb.fullLabel)} — chỉ cây ăn quả và cây hoa mới có thể trộm.</span></div>`;
        } else if (!slot.isMature) {
          actionBtns = `<div class="sg-visit-note">Cây còn nhỏ chưa có ${escapeHtml(unitLbl)}. Ghé vườn bạn chỉ trộm phá thôi, không tưới giùm.</div>`;
        } else if (slot.needsReWater) {
          actionBtns = `<div class="sg-visit-note">Chủ vườn vừa thu hoạch xong — cây đang chờ tưới dưỡng đợt ${escapeHtml(unitLbl)} mới.</div>`;
        } else if (slot.stealBlockReason === 'star_ward' || slot.stealImmune) {
          actionBtns = `<div class="sg-visit-note">${sgIcon('shield', 14)}<span>Kết Giới Tinh Tú — loài này miễn nhiễm hoàn toàn nạn trộm phấn hoa!</span></div>`;
        } else if (slot.canSteal) {
          const btnVerb = slot.category === 'flower' ? 'Trộm' : 'Hái trộm';
          actionBtns = `
            <button type="button" class="sg-btn sg-btn-steal" id="sgBtnStealSlot">
              ${sgIcon('steal', 15)}<span>${btnVerb} 1 ${escapeHtml(slot.fruitName)} (+${slot.fruitPoints})</span>
            </button>
          `;
        } else if (slot.alreadyStole) {
          actionBtns = `<div class="sg-visit-note">Bạn đã trộm chậu này ở đợt ${escapeHtml(unitLbl)} hiện tại rồi.</div>`;
        } else if (slot.fruits <= (slot.minKeepFruits || 1)) {
          actionBtns = `<div class="sg-visit-note">Cây chỉ còn ${slot.fruits} ${escapeHtml(unitLbl)} được bảo vệ — không thể lấy thêm!</div>`;
        } else {
          actionBtns = `<div class="sg-visit-note">Bạn đã dùng hết ${g.maxDailySteals} lượt phá vườn hôm nay.</div>`;
        }
      }

      const expPct = isOrn ? Math.max(0, Math.min(100, Math.round((remExpire / (12 * 3600)) * 100))) : 0;

      bodyHtml = `
        <div class="sg-pf-head">
          <div class="sg-pf-title-wrap">
            <div class="sg-pf-badges">
              <span class="sg-rarity-pill ${rb.cls}">${rb.label}</span>
              <span class="sg-cat-pill ${cb.cls}">${cb.label}</span>
              <span class="sg-pf-tag">${tierLabel} · Ô #${idx + 1} · ${STAGE_NAMES[slot.stage] || ''}</span>
            </div>
            <h4>${escapeHtml(slot.name)}</h4>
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
    cardEl.querySelector('#sgBtnHarvestSlot')?.addEventListener('click', () => handleHarvest(idx));
    cardEl.querySelector('#sgBtnStealSlot')?.addEventListener('click', () => handleSteal(idx));
    cardEl.querySelector('#sgBtnClearSlot')?.addEventListener('click', () => handleClearSlot(idx));
  }

  function renderDrawer() {
    if (!overlayEl) return;
    const drawerEl = overlayEl.querySelector('#sgDrawer');
    if (!drawerEl) return;
    if (!state.openDrawer) {
      drawerEl.classList.remove('is-open');
      return;
    }

    const g = state.myGarden || state.activeGarden;
    const adminMode = isAdmin();
    let title = '';
    let iconName = 'trophy';
    let bodyHtml = '';

    if (state.openDrawer === 'neighbors') {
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
                              !n.isMe && n.stealableCount > 0
                                ? `<span class="sg-steal-tag">${sgIcon('steal', 11)} ${n.stealableCount} chậu trộm được</span>`
                                : n.rarest
                                  ? `<span style="color:${escapeAttr(n.rarest.rarityColor)};font-weight:700;">${escapeHtml(n.rarest.name)}</span>`
                                  : ''
                            }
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
                             <span class="sg-sp-dot" style="background:${escapeAttr(sp.colors?.primary || '#22c55e')}"></span>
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
                   const verb = it.category === 'flower' ? 'đã trộm' : 'đã hái trộm';
                   const lossTxt = Number(it.pointsLost || 0) > 0 ? ` · <b class="sg-loss-txt">-${it.pointsLost} Giọt Nắng</b>` : '';
                   return `
                     <div class="sg-theft-item">
                       <div class="sg-theft-ico">${sgIcon('steal', 16)}</div>
                       <div class="sg-theft-info">
                         <div class="sg-theft-line">
                           <strong>${escapeHtml(it.thiefName)}</strong>${it.thiefClass ? ` <span class="sg-cls-tag">${escapeHtml(it.thiefClass)}</span>` : ''}
                           ${verb} <strong>1 ${escapeHtml(it.fruitName)}</strong>
                         </div>
                         <div class="sg-theft-meta">
                           <span class="sg-rarity-mini ${rb.cls}">${escapeHtml(it.speciesName)}</span>
                           <span>${fmtTimeShort(it.at)}${lossTxt}</span>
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
                    <span class="sg-alm-orb" style="${found ? `background:radial-gradient(circle at 35% 30%, ${escapeAttr(sp.colors?.secondary || '#fff')}, ${escapeAttr(sp.colors?.primary || '#22c55e')})` : ''}">
                      ${found ? sgIcon('leaf', 14) : sgIcon('question', 14)}
                    </span>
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
                const verb = it.category === 'flower' ? 'trộm' : 'hái trộm';
                const lossTxt = Number(it.pointsLost || 0) > 0 ? ` · <b class="sg-loss-txt">-${it.pointsLost}</b>` : '';
                return `
                  <div class="sg-report-row">
                    <div class="sg-report-row-txt">
                      <strong>${escapeHtml(it.thiefName)}</strong>${it.thiefClass ? ` <span class="sg-cls-tag">${escapeHtml(it.thiefClass)}</span>` : ''}
                      đã ${verb} <strong>1 ${escapeHtml(it.fruitName)}</strong>
                      <div class="sg-theft-meta">${fmtTimeShort(it.at)}${lossTxt}</div>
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

  function renderAllLayers() {
    renderHudOverlay();
    renderFloatingPinsStructure();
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
      <div class="sg3d-hud" id="sg3dHud"></div>
      <aside class="sg-pot-float is-hidden" id="sgPotFloat"></aside>
      <aside class="sg-drawer" id="sgDrawer"></aside>
      <div class="sg-entry-report" id="sgEntryReport"></div>
    `;
    document.body.appendChild(overlayEl);
    document.body.classList.add('sg-fullscreen-lock');

    const canvasHost = overlayEl.querySelector('#sg3dCanvasHost');
    try {
      engine3d = createSkyGarden3D({
        container: canvasHost,
        onSelectSlot: (idx) => {
          state.selectedSlot = idx;
          renderPotInspector();
          renderFloatingPinsStructure();
        },
        onBackgroundClick: () => {
          if (state.selectedSlot !== -1) {
            state.selectedSlot = -1;
            renderPotInspector();
            renderFloatingPinsStructure();
          }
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
      if (state.entryReportOpen) {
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
