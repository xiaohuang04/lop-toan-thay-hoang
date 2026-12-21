import { api } from './api.js?v=20261220o';
import { escapeHtml, escapeAttr } from './exam-engine.js?v=20261127p';
import { createSkyGardenInteriorScene, FLOORPLAN_META } from './sky-garden-interior-3d.js?v=20261220t';
import { renderCosmeticIcon } from './sky-garden-cosmetics-icons.js?v=20261220o';
import { renderPlantAvatar } from './sky-garden-avatars.js?v=20261219a';

const ICONS = {
  back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/>',
  map: '<polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/>',
  chevronUp: '<polyline points="18 15 12 9 6 15"/>',
  chevronDown: '<polyline points="6 9 12 15 18 9"/>',
  chevronLeft: '<polyline points="15 18 9 12 15 6"/>',
  chevronRight: '<polyline points="9 18 15 12 9 6"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 21h16"/><path d="M10 14.7V17c0 .6-.5 1-1 1.2C7.8 18.8 7 20.2 7 21"/><path d="M14 14.7V17c0 .6.5 1 1 1.2 1.2.6 2 2 2 2.8"/><path d="M18 3H6v6a6 6 0 0 0 12 0V3z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 13.8"/>',
  flask: '<path d="M9 3h6"/><path d="M10 3v6.5L4.5 18.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9.5V3"/><line x1="8" y1="14" x2="16" y2="14"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1.2" fill="currentColor"/><circle cx="17.5" cy="10.5" r="1.2" fill="currentColor"/><circle cx="8.5" cy="7.5" r="1.2" fill="currentColor"/><circle cx="6.5" cy="12.5" r="1.2" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.7-.7 1.7-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><line x1="12" y1="2.5" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="21.5"/><line x1="4.9" y1="4.9" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="19.1" y2="19.1"/><line x1="2.5" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="21.5" y2="12"/><line x1="4.9" y1="19.1" x2="6.7" y2="17.3"/><line x1="17.3" y1="6.7" x2="19.1" y2="4.9"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/>',
  droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  flower: '<circle cx="12" cy="12" r="2.8"/><circle cx="12" cy="6.2" r="2.6"/><circle cx="17.5" cy="9.8" r="2.6"/><circle cx="15.4" cy="16.4" r="2.6"/><circle cx="8.6" cy="16.4" r="2.6"/><circle cx="6.5" cy="9.8" r="2.6"/>',
  clover: '<path d="M12 21v-7"/><circle cx="9.2" cy="9.5" r="3"/><circle cx="14.8" cy="9.5" r="3"/><circle cx="9.2" cy="14" r="2.7"/><circle cx="14.8" cy="14" r="2.7"/>',
  pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
  volumeOn: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  volumeOff: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
  medal: '<circle cx="12" cy="8.5" r="5.5"/><path d="M8.5 13.5L7 22l5-2.5L17 22l-1.5-8.5"/>',
};

function hiIcon(name, size = 16, cls = '') {
  return `<svg class="sg-ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.sparkle}</svg>`;
}

const STICKER_META = [
  { id: 'heart', label: 'Yêu thích', color: '#f43f5e', icon: 'heart' },
  { id: 'star', label: 'Ngôi sao', color: '#eab308', icon: 'star' },
  { id: 'trophy', label: 'Đỉnh cao', color: '#f59e0b', icon: 'trophy' },
  { id: 'flower', label: 'Hoa tươi', color: '#ec4899', icon: 'flower' },
  { id: 'spark', label: 'Tỏa sáng', color: '#38bdf8', icon: 'sparkle' },
  { id: 'clover', label: 'May mắn', color: '#10b981', icon: 'clover' },
];

function fmtDateShort(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return '';
  }
}

// Gentle procedural Web Audio rain ambience for the Study Room (zero external files!)
function createRainAmbiencePlayer() {
  let ctx = null;
  let gainNode = null;
  let source = null;
  let playing = false;

  function start() {
    if (playing) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const bufferSize = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      // Soft pink-filtered rain texture
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.95 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.015) * 0.28;
      }
      source = ctx.createBufferSource();
      source.buffer = buf;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 920;

      gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.8);

      source.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);
      source.start();
      playing = true;
    } catch {
      playing = false;
    }
  }

  function stop() {
    if (!playing) return;
    playing = false;
    try {
      if (source) source.stop();
      if (ctx) ctx.close();
    } catch {}
    source = null;
    gainNode = null;
    ctx = null;
  }

  return {
    toggle() {
      if (playing) stop();
      else start();
      return playing;
    },
    isPlaying: () => playing,
    stop,
  };
}

export function createHouseInteriorController({ showToast, onGardenUpdated, onClose }) {
  let rootEl = null;
  let scene3d = null;
  let garden = null;
  let skyTheme = 'day';
  let open = false;
  let activeStation = null; // null | 'showcase' | 'study' | 'craft' | 'guestbook' | 'decor'
  let decorCat = 'roomTheme'; // 'roomTheme' | 'rug' | 'lamp' | 'wallArt' | 'indoorPlant'
  let showcaseTab = 'rare'; // 'rare' | 'trophies' | 'medals'
  let pickedSticker = 'heart';
  let busy = false;
  let lastCraftReveal = null;
  let mobileMapOpen = false;
  let currentRoomId = 'living';
  let currentRoomName = 'Phòng Khách';
  let minimapCanvas = null;
  let minimapCtx = null;
  let minimapMetric = { ox: 10, oy: 10, scale: 10, w: 216, h: 156 };
  let lastPoseSig = '';
  const activeDpadDirs = new Set();
  let blurHandler = null;

  // Focus Study Timer state (strictly 1/day, 20 / 25 / 30 min)
  const studyState = {
    selectedMin: 25,
    running: false,
    pausedByHidden: false,
    remainingSec: 25 * 60,
    totalSec: 25 * 60,
    timerId: null,
    claiming: false,
  };
  const rainPlayer = createRainAmbiencePlayer();
  let visHandler = null;
  let escHandler = null;

  function isOwner() {
    return Boolean(garden?.isOwner);
  }

  function sync3dHotspots(points) {
    if (!rootEl) return;
    const layer = rootEl.querySelector('#sgiHotspots');
    if (!layer) return;
    points.forEach((pt) => {
      const btn = layer.querySelector(`[data-hi-pin="${pt.id}"]`);
      if (!btn) return;
      if (!pt.visible || activeStation) {
        btn.style.display = 'none';
        return;
      }
      btn.style.display = 'inline-flex';
      btn.style.left = `${pt.x.toFixed(1)}px`;
      btn.style.top = `${pt.y.toFixed(1)}px`;
    });
  }

  function hydrateActiveStudyFromServer() {
    const sess = garden?.house?.study?.activeSession;
    const done = Boolean(garden?.house?.study?.doneToday);
    if (done) {
      stopLocalTimer();
      scene3d?.setStudyTimerDisplay({ active: false, remainingSec: 0, totalSec: 1500, doneToday: true });
      return;
    }
    if (sess && sess.startedAt && !studyState.running) {
      const durMin = Number(sess.durationMin || 25);
      const totalSec = durMin * 60;
      const elapsed = Math.max(0, Math.floor((Date.now() - new Date(sess.startedAt).getTime()) / 1000));
      const rem = Math.max(0, totalSec - elapsed);
      studyState.selectedMin = durMin;
      studyState.totalSec = totalSec;
      studyState.remainingSec = rem;
      if (rem > 0) {
        startLocalCountdownLoop();
      } else {
        // Ready to claim immediately!
        studyState.running = true;
        claimStudyReward();
      }
    }
  }

  function stopLocalTimer() {
    studyState.running = false;
    studyState.pausedByHidden = false;
    if (studyState.timerId) {
      clearInterval(studyState.timerId);
      studyState.timerId = null;
    }
    rainPlayer.stop();
  }

  function startLocalCountdownLoop() {
    if (studyState.timerId) clearInterval(studyState.timerId);
    studyState.running = true;
    scene3d?.setStudyTimerDisplay({
      active: true,
      remainingSec: studyState.remainingSec,
      totalSec: studyState.totalSec,
      doneToday: false,
    });
    studyState.timerId = setInterval(() => {
      if (!open || !studyState.running) return;
      if (document.hidden) {
        studyState.pausedByHidden = true;
        return;
      }
      studyState.pausedByHidden = false;
      studyState.remainingSec = Math.max(0, studyState.remainingSec - 1);
      scene3d?.setStudyTimerDisplay({
        active: true,
        remainingSec: studyState.remainingSec,
        totalSec: studyState.totalSec,
        doneToday: false,
      });
      const liveCd = rootEl?.querySelector('#sgiStudyLiveTime');
      const liveBar = rootEl?.querySelector('#sgiStudyProgFill');
      if (liveCd) {
        const mm = String(Math.floor(studyState.remainingSec / 60)).padStart(2, '0');
        const ss = String(studyState.remainingSec % 60).padStart(2, '0');
        liveCd.textContent = `${mm}:${ss}`;
      }
      if (liveBar) {
        const pct = Math.min(100, Math.round(((studyState.totalSec - studyState.remainingSec) / Math.max(1, studyState.totalSec)) * 100));
        liveBar.style.width = `${pct}%`;
      }
      if (studyState.remainingSec <= 0) {
        claimStudyReward();
      }
    }, 1000);
  }

  async function handleStartStudy() {
    if (busy || !isOwner()) return;
    busy = true;
    try {
      const res = await api.startSkyGardenStudy(studyState.selectedMin);
      busy = false;
      garden = res.garden;
      onGardenUpdated?.(garden);
      studyState.totalSec = studyState.selectedMin * 60;
      studyState.remainingSec = studyState.totalSec;
      startLocalCountdownLoop();
      scene3d?.focusStation('study');
      showToast(`Bắt đầu phiên tập trung ${studyState.selectedMin} phút! Giữ nguyên tab để hoàn thành nhé.`, 'success');
      renderAll();
    } catch (err) {
      busy = false;
      showToast(err?.message || 'Không thể bắt đầu phiên tập trung.', 'error');
    }
  }

  async function claimStudyReward() {
    if (studyState.claiming) return;
    studyState.claiming = true;
    stopLocalTimer();
    try {
      const res = await api.completeSkyGardenStudy(studyState.selectedMin);
      studyState.claiming = false;
      garden = res.garden;
      onGardenUpdated?.(garden);
      scene3d?.syncHouseData(garden, skyTheme);
      scene3d?.playInteriorBurst('study', '#fbbf24');
      showToast(
        `Xuất sắc! Hoàn thành ${res.result?.durationMin || studyState.selectedMin} phút tập trung: +${res.result?.pointsEarned || 0} Giọt Nắng!`,
        'success'
      );
      renderAll();
    } catch (err) {
      studyState.claiming = false;
      showToast(err?.message || 'Chưa đủ thời gian hoàn thành phiên tập trung.', 'info');
      renderAll();
    }
  }

  async function handleInteriorAction(itemId, action) {
    if (busy || !isOwner()) return;
    busy = true;
    try {
      const res = await api.updateSkyGardenHouseInterior({ itemId, action });
      busy = false;
      garden = res.garden;
      onGardenUpdated?.(garden);
      scene3d?.syncHouseData(garden, skyTheme);
      const itName = res.result?.item?.name || 'nội thất';
      showToast(action === 'buy' ? `Đã mở khóa & trang trí ${itName}!` : `Đã đổi sang ${itName}!`, 'success');
      renderAll();
    } catch (err) {
      busy = false;
      showToast(err?.message || 'Không thể cập nhật nội thất.', 'error');
    }
  }

  async function handleCraft(recipe) {
    if (busy || !isOwner()) return;
    busy = true;
    try {
      const res = await api.craftSkyGardenHouseItem(recipe);
      busy = false;
      garden = res.garden;
      onGardenUpdated?.(garden);
      scene3d?.syncHouseData(garden, skyTheme);
      scene3d?.playInteriorBurst('craft', recipe === 'ward_charm' ? '#facc15' : recipe === 'miracle_water' ? '#38bdf8' : '#34d399');
      if (recipe === 'fuse_seeds') {
        const sp = res.result?.rewardSpecies;
        lastCraftReveal = sp || null;
        showToast(`Ghép thành công! Nhận được 1 hạt [${sp?.rarityLabel || 'Hiếm'}] ${sp?.name || 'mới'}!`, 'success');
      } else if (recipe === 'miracle_water') {
        showToast(`Đã pha chế 1 Bình Nước Thần (hiện có ${res.result?.count || 1})!`, 'success');
      } else if (recipe === 'ward_charm') {
        showToast(`Đã chế tạo 1 Bùa Che Chở 12 giờ (hiện có ${res.result?.count || 1})!`, 'success');
      }
      renderAll();
    } catch (err) {
      busy = false;
      showToast(err?.message || 'Chế tạo thất bại.', 'error');
    }
  }

  async function handleGuestbookAction(payload) {
    if (busy) return;
    busy = true;
    try {
      const res = await api.manageSkyGardenGuestbook({
        ownerUserId: garden?.owner?.id,
        ...payload,
      });
      busy = false;
      garden = res.garden;
      onGardenUpdated?.(garden);
      scene3d?.syncHouseData(garden, skyTheme);
      if (payload.action === 'sign') {
        scene3d?.playInteriorBurst('guestbook', '#f472b6');
        showToast('Đã ký lưu bút vào sổ của chủ nhà!', 'success');
      } else if (payload.action === 'pin') {
        showToast(res.result?.pinned ? 'Đã ghim lời nhắn lên đầu sổ!' : 'Đã bỏ ghim lời nhắn.', 'info');
      } else if (payload.action === 'delete') {
        showToast('Đã xóa lời nhắn khỏi sổ lưu bút.', 'info');
      }
      renderAll();
    } catch (err) {
      busy = false;
      showToast(err?.message || 'Không thể cập nhật sổ lưu bút.', 'error');
    }
  }

  function renderHeader() {
    const hd = rootEl?.querySelector('#sgiHeader');
    if (!hd || !garden) return;
    const own = isOwner();
    const houseTitle = garden.displayGardenName || garden.gardenName || 'Ngôi Nhà Trên Mây';
    hd.innerHTML = `
      <div class="sgi-hd-left">
        <button type="button" class="sg-hud-exit" id="sgiBtnBackGarden">
          ${hiIcon('back', 15)}<span>Ra ngoài vườn</span>
        </button>
        <div class="sg-hud-pill is-room-title">
          <strong>${escapeHtml(houseTitle)}</strong>
          <span class="sgi-room-chip" id="sgiCurRoomChip">${escapeHtml(currentRoomName)}</span>
          ${!own ? `<span class="sgi-visit-tag">Đang tham quan</span>` : ''}
        </div>
      </div>
      <div class="sgi-hd-right">
        ${
          own
            ? `<div class="sg-hud-stats">
                 <div class="sg-hud-stat is-sun">${hiIcon('sun', 14, 'is-amber')}<strong>${garden.points || 0}</strong><span>Giọt Nắng</span></div>
                 <span class="sg-hud-sep"></span>
                 <div class="sg-hud-stat" title="Bình Nước Thần">${hiIcon('droplet', 14, 'is-sky')}<strong>${garden.house?.items?.miracle_water || 0}</strong></div>
                 <span class="sg-hud-sep"></span>
                 <div class="sg-hud-stat" title="Bùa Che Chở 12g">${hiIcon('shield', 14, 'is-amber')}<strong>${garden.house?.items?.ward_charm || 0}</strong></div>
               </div>`
            : `<div class="sg-hud-pill">Chủ nhà: <strong>${escapeHtml(garden.owner?.fullName || '')}</strong></div>`
        }
      </div>
    `;
    hd.querySelector('#sgiBtnBackGarden')?.addEventListener('click', close);
  }

  function renderBottomDock() {
    const dock = rootEl?.querySelector('#sgiDock');
    if (!dock) return;
    const own = isOwner();
    const items = [
      { id: 'overview', label: 'Phòng khách', icon: 'home', always: true },
      { id: 'showcase', label: 'Thành tích', icon: 'trophy', always: true },
      { id: 'study', label: 'Tập trung', icon: 'clock', always: false },
      { id: 'craft', label: 'Chế tạo', icon: 'flask', always: false },
      { id: 'guestbook', label: 'Lưu bút', icon: 'book', always: true },
      { id: 'decor', label: 'Nội thất', icon: 'palette', always: false },
    ].filter((it) => it.always || own);

    dock.innerHTML = items
      .map((it) => {
        const active = (it.id === 'overview' && !activeStation) || activeStation === it.id;
        return `
          <button type="button" class="sgi-dock-btn ${active ? 'is-active' : ''}" data-hi-nav="${it.id}">
            ${hiIcon(it.icon, 16)}
            <span>${it.label}</span>
          </button>
        `;
      })
      .join('');

    dock.querySelectorAll('[data-hi-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-hi-nav');
        if (id === 'overview') {
          activeStation = null;
          scene3d?.focusStation('overview');
        } else {
          activeStation = id;
          scene3d?.focusStation(id);
        }
        renderBottomDock();
        renderStationPanel();
      });
    });
  }

  function renderStationPanel() {
    const panel = rootEl?.querySelector('#sgiPanel');
    if (!panel) return;
    if (!activeStation || !garden) {
      panel.classList.remove('is-open');
      rootEl?.classList.remove('has-panel');
      return;
    }
    rootEl?.classList.add('has-panel');

    const house = garden.house || {};
    const own = isOwner();
    let title = '';
    let icon = 'sparkle';
    let body = '';

    if (activeStation === 'showcase') {
      title = 'Tủ Kỷ Niệm & Thành Tích';
      icon = 'trophy';
      const sc = house.showcase || {};
      const sum = sc.summary || {};
      const rares = sc.rarePlants || [];
      const trophies = sc.gameTrophies || [];
      const medals = sc.examMedals || [];

      let tabBody = '';
      if (showcaseTab === 'rare') {
        tabBody = rares.length
          ? `<div class="sgi-show-grid">
               ${rares
                 .map(
                   (pl) => `
                   <div class="sgi-rare-card is-${escapeAttr(pl.rarity)}">
                     ${renderPlantAvatar(pl.id, 46)}
                     <div>
                       <span class="sg-rarity-pill is-${escapeAttr(pl.rarity)}">${escapeHtml(pl.rarityLabel)}</span>
                       <strong>${escapeHtml(pl.name)}</strong>
                     </div>
                   </div>`
                 )
                 .join('')}
             </div>`
          : `<div class="sg-empty-sm">Chưa sưu tầm loài Huyền Thoại hoặc Thần Thoại nào. Hoàn thành bài tập để săn Hộp Hạt Tinh Anh nhé!</div>`;
      } else if (showcaseTab === 'trophies') {
        tabBody = trophies.length
          ? `<div class="sgi-list">
               ${trophies
                 .map(
                   (tr) => `
                   <div class="sgi-row-card">
                     <span class="sgi-cup-badge is-${escapeAttr(tr.tier)}">${hiIcon('trophy', 17)}</span>
                     <div class="sgi-row-main">
                       <strong>${escapeHtml(tr.title)}</strong>
                       <span>Đã vượt ${tr.solved}/${tr.total} câu · ${tr.percent}%</span>
                     </div>
                     <b class="sgi-row-val">${tr.tier === 'gold' ? 'Vàng' : tr.tier === 'silver' ? 'Bạc' : 'Đồng'}</b>
                   </div>`
                 )
                 .join('')}
             </div>`
          : `<div class="sg-empty-sm">Chưa có cúp Kho Game nào. Chinh phục các thử thách trong Kho Game để rước cúp lên kệ nhé!</div>`;
      } else {
        tabBody = medals.length
          ? `<div class="sgi-list">
               ${medals
                 .map(
                   (md) => `
                   <div class="sgi-row-card">
                     <span class="sgi-cup-badge ${md.isPerfect ? 'is-platinum' : 'is-gold'}">${hiIcon('medal', 17)}</span>
                     <div class="sgi-row-main">
                       <strong>${escapeHtml(md.title)}</strong>
                       <span>${fmtDateShort(md.submittedAt)}</span>
                     </div>
                     <b class="sgi-row-val">${String(md.score10).replace('.', ',')}đ</b>
                   </div>`
                 )
                 .join('')}
             </div>`
          : `<div class="sg-empty-sm">Chưa có huy hiệu điểm 9–10. Đạt từ 9,0 điểm trở lên ở các đề thi để trưng bày tại đây!</div>`;
      }

      body = `
        <div class="sgi-kpi-strip">
          <div><strong>${sum.rareCount || 0}</strong><span>Cây quý</span></div>
          <div><strong>${sum.trophyCount || 0}</strong><span>Cúp game</span></div>
          <div><strong>${sum.medalCount || 0}</strong><span>Điểm 9–10</span></div>
          <div><strong>${sum.totalStudySessions || 0}</strong><span>Phiên học</span></div>
        </div>
        <div class="sg-seg-tabs" role="tablist">
          <button type="button" class="sg-seg-tab ${showcaseTab === 'rare' ? 'is-active' : ''}" data-sc-tab="rare">Cây quý (${rares.length})</button>
          <button type="button" class="sg-seg-tab ${showcaseTab === 'trophies' ? 'is-active' : ''}" data-sc-tab="trophies">Cúp Game (${trophies.length})</button>
          <button type="button" class="sg-seg-tab ${showcaseTab === 'medals' ? 'is-active' : ''}" data-sc-tab="medals">Điểm 9–10 (${medals.length})</button>
        </div>
        ${tabBody}
      `;
    } else if (activeStation === 'study') {
      title = 'Góc Tập Trung — Study Room';
      icon = 'clock';
      const st = house.study || {};
      const done = Boolean(st.doneToday);
      const durations = Array.isArray(st.durations)
        ? st.durations
        : [
            { minutes: 20, reward: 60 },
            { minutes: 25, reward: 85 },
            { minutes: 30, reward: 115 },
          ];
      const mm = String(Math.floor(studyState.remainingSec / 60)).padStart(2, '0');
      const ss = String(studyState.remainingSec % 60).padStart(2, '0');
      const pct = studyState.running
        ? Math.min(100, Math.round(((studyState.totalSec - studyState.remainingSec) / Math.max(1, studyState.totalSec)) * 100))
        : 0;

      body = `
        <div class="sgi-study-card">
          <div class="sgi-study-rule">Mỗi ngày hoàn thành <strong>1 phiên tập trung</strong> (20 / 25 / 30 phút) để nhận thưởng Giọt Nắng!</div>
          ${
            done
              ? `<div class="sgi-study-done">
                   <div class="sgi-done-orb">${hiIcon('sparkle', 26)}</div>
                   <h4>Tuyệt vời! Em đã hoàn thành phiên học hôm nay</h4>
                   <p>Tổng tích lũy: <strong>${st.totalSessions || 1} phiên</strong> · <strong>${st.totalMinutes || 0} phút</strong> tập trung. Hẹn gặp lại vào ngày mai nhé!</p>
                 </div>`
              : studyState.running
                ? `<div class="sgi-timer-live">
                     <div class="sgi-timer-digits" id="sgiStudyLiveTime">${mm}:${ss}</div>
                     <div class="sgi-timer-sub">${studyState.pausedByHidden ? 'Đang tạm dừng do rời tab' : `Mục tiêu ${studyState.selectedMin} phút · Giữ nguyên tab nhé`}</div>
                     <div class="sg-prog-bar is-gold"><i id="sgiStudyProgFill" style="width:${pct}%"></i></div>
                     <div class="sgi-study-controls">
                       <button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" id="sgiToggleRain">
                         ${hiIcon(rainPlayer.isPlaying() ? 'volumeOn' : 'volumeOff', 15)}
                         <span>${rainPlayer.isPlaying() ? 'Tắt tiếng mưa nhẹ' : 'Bật tiếng mưa tập trung'}</span>
                       </button>
                     </div>
                   </div>`
                : `<div class="sgi-dur-grid">
                     ${durations
                       .map(
                         (d) => `
                         <button type="button" class="sgi-dur-btn ${studyState.selectedMin === d.minutes ? 'is-picked' : ''}" data-study-min="${d.minutes}">
                           <strong>${d.minutes} phút</strong>
                           <span>+${d.reward} Giọt Nắng</span>
                         </button>`
                       )
                       .join('')}
                   </div>
                   <div class="sgi-study-controls">
                     <button type="button" class="sg-btn sg-btn-ghost sg-btn-sm" id="sgiToggleRain">
                       ${hiIcon(rainPlayer.isPlaying() ? 'volumeOn' : 'volumeOff', 15)}
                       <span>${rainPlayer.isPlaying() ? 'Tắt tiếng mưa nhẹ' : 'Bật tiếng mưa nhẹ'}</span>
                     </button>
                     <button type="button" class="sg-btn sg-btn-primary" id="sgiBtnStartStudy">
                       ${hiIcon('clock', 15)}<span>Bắt đầu ${studyState.selectedMin} phút</span>
                     </button>
                   </div>`
          }
        </div>
      `;
    } else if (activeStation === 'craft') {
      title = 'Bàn Ghép Hạt & Pha Chế';
      icon = 'flask';
      const ci = house.craftInfo || {};
      const items = house.items || {};
      const commonCount = Number(ci.commonSeedTotal || 0);
      const pts = Number(garden.points || 0);
      const mwCost = Number(ci.miracleWaterCost || 80);
      const wcCost = Number(ci.wardCharmCost || 120);

      body = `
        ${
          lastCraftReveal
            ? `<div class="sgi-craft-banner">
                 ${renderPlantAvatar(lastCraftReveal.id, 42)}
                 <div>
                   <span class="sg-rarity-pill is-${escapeAttr(lastCraftReveal.rarity)}">${escapeHtml(lastCraftReveal.rarityLabel)}</span>
                   <strong>Vừa ghép thành công: ${escapeHtml(lastCraftReveal.name)}!</strong>
                 </div>
               </div>`
            : ''
        }
        <div class="sgi-craft-list">
          <div class="sgi-craft-card">
            <div class="sgi-craft-ico is-emerald">${hiIcon('sparkle', 20)}</div>
            <div class="sgi-craft-info">
              <strong>Ghép Hạt Hiếm+</strong>
              <p>Đổi <b>3 hạt Thường</b> bị dư thành <b>1 hạt Hiếm trở lên</b> (tỉ lệ cao ra Sử Thi / Huyền Thoại / Thần Thoại!).</p>
              <span class="sgi-craft-stock">Hạt Thường hiện có: <b>${commonCount}/3</b></span>
            </div>
            <button type="button" class="sg-btn sg-btn-primary sg-btn-sm" data-craft-recipe="fuse_seeds" ${commonCount < 3 ? 'disabled' : ''}>
              Ghép ngay
            </button>
          </div>

          <div class="sgi-craft-card">
            <div class="sgi-craft-ico is-sky">${hiIcon('droplet', 20)}</div>
            <div class="sgi-craft-info">
              <strong>Bình Nước Thần</strong>
              <p>Tưới ngay lập tức 1 chậu cây ngoài vườn đang chờ hồi thời gian (bỏ qua cooldown 1 lần).</p>
              <span class="sgi-craft-stock">Trong túi: <b>${items.miracle_water || 0}</b> bình</span>
            </div>
            <button type="button" class="sg-btn sg-btn-gold sg-btn-sm" data-craft-recipe="miracle_water" ${pts < mwCost ? 'disabled' : ''}>
              ${hiIcon('sun', 13)}<span>Pha ${mwCost}</span>
            </button>
          </div>

          <div class="sgi-craft-card">
            <div class="sgi-craft-ico is-amber">${hiIcon('shield', 20)}</div>
            <div class="sgi-craft-info">
              <strong>Bùa Che Chở (12 giờ)</strong>
              <p>Dán lên 1 chậu cây quý ngoài vườn để chống tuyệt đối trộm quả, thả sâu và gieo cỏ trong 12 tiếng.</p>
              <span class="sgi-craft-stock">Trong túi: <b>${items.ward_charm || 0}</b> bùa</span>
            </div>
            <button type="button" class="sg-btn sg-btn-gold sg-btn-sm" data-craft-recipe="ward_charm" ${pts < wcCost ? 'disabled' : ''}>
              ${hiIcon('sun', 13)}<span>Chế ${wcCost}</span>
            </button>
          </div>
        </div>
      `;
    } else if (activeStation === 'guestbook') {
      title = 'Sổ Lưu Bút Khách Ghé Thăm';
      icon = 'book';
      const notes = Array.isArray(house.guestbook) ? house.guestbook : [];
      const composerHtml = !own
        ? `<div class="sgi-gb-form">
             <div class="sgi-sticker-row">
               ${STICKER_META.map(
                 (st) => `
                 <button type="button" class="sgi-sticker-btn ${pickedSticker === st.id ? 'is-picked' : ''}" data-gb-sticker="${st.id}" style="--stk-col:${st.color}" title="${st.label}">
                   ${hiIcon(st.icon, 16)}
                 </button>`
               ).join('')}
             </div>
             <div class="sgi-gb-input-row">
               <input type="text" id="sgiGbText" maxlength="140" placeholder="Gửi lời nhắn vui vẻ cho chủ nhà..." />
               <button type="button" class="sg-btn sg-btn-primary sg-btn-sm" id="sgiGbSubmit">Ký sổ</button>
             </div>
           </div>`
        : `<div class="sgi-gb-hint">Bạn bè ghé thăm nhà sẽ để lại lời nhắn tại đây. Em có thể ghim lời nhắn yêu thích lên đầu sổ!</div>`;

      body = `
        ${composerHtml}
        <div class="sgi-gb-list">
          ${
            notes.length === 0
              ? `<div class="sg-empty-sm">Sổ lưu bút đang còn trống trang đầu tiên.</div>`
              : notes
                  .map((n) => {
                    const stk = STICKER_META.find((s) => s.id === n.sticker) || STICKER_META[0];
                    return `
                      <div class="sgi-gb-note ${n.pinned ? 'is-pinned' : ''}">
                        <span class="sgi-gb-stk" style="color:${stk.color}">${hiIcon(stk.icon, 16)}</span>
                        <div class="sgi-gb-body">
                          <div class="sgi-gb-meta">
                            <strong>${escapeHtml(n.authorName || 'Bạn học')}</strong>
                            ${n.authorClass ? `<span class="sgi-gb-cls">${escapeHtml(n.authorClass)}</span>` : ''}
                            <time>${fmtDateShort(n.at)}</time>
                          </div>
                          <p>${escapeHtml(n.text || '')}</p>
                        </div>
                        ${
                          own
                            ? `<div class="sgi-gb-acts">
                                 <button type="button" class="sgi-mini-ico ${n.pinned ? 'is-on' : ''}" data-gb-pin="${escapeAttr(n.id)}" title="${n.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}">${hiIcon('pin', 14)}</button>
                                 <button type="button" class="sgi-mini-ico is-danger" data-gb-del="${escapeAttr(n.id)}" title="Xóa lời nhắn">${hiIcon('trash', 14)}</button>
                               </div>`
                            : ''
                        }
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
      `;
    } else if (activeStation === 'decor' && own) {
      title = 'Trang Trí Nội Thất 3D';
      icon = 'palette';
      const catalog = Array.isArray(house.interiorCatalog) ? house.interiorCatalog : [];
      const cats = [
        { id: 'roomTheme', label: 'Phòng' },
        { id: 'rug', label: 'Thảm' },
        { id: 'lamp', label: 'Đèn' },
        { id: 'wallArt', label: 'Tranh' },
        { id: 'indoorPlant', label: 'Cây' },
      ];
      const list = catalog.filter((it) => it.category === decorCat);
      const pts = Number(garden.points || 0);

      body = `
        <div class="sgi-decor-tabs">
          ${cats
            .map(
              (c) => `<button type="button" class="sgi-dtab ${decorCat === c.id ? 'is-active' : ''}" data-int-cat="${c.id}">${c.label}</button>`
            )
            .join('')}
        </div>
        <div class="sg-cos-list">
          ${list
            .map((it) => {
              const canAfford = pts >= Number(it.price || 0);
              const btn = it.equipped
                ? `<span class="sg-cos-equipped">Đang dùng</span>`
                : it.owned
                  ? `<button type="button" class="sg-btn sg-btn-primary sg-btn-sm" data-int-equip="${escapeAttr(it.id)}">Dùng</button>`
                  : `<button type="button" class="sg-btn sg-btn-gold sg-btn-sm" data-int-buy="${escapeAttr(it.id)}" ${canAfford ? '' : 'disabled'}>${hiIcon('sun', 13)}<span>Mua ${it.price}</span></button>`;
              return `
                <div class="sg-cos-card ${it.equipped ? 'is-equipped' : ''}">
                  <div class="sg-cos-ico-badge">${renderCosmeticIcon(it.id, 42)}</div>
                  <div class="sg-cos-info">
                    <div class="sg-cos-top"><strong>${escapeHtml(it.name)}</strong></div>
                    <div class="sg-cos-desc">${escapeHtml(it.desc)}</div>
                  </div>
                  <div class="sg-cos-act">${btn}</div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }

    panel.innerHTML = `
      <div class="sg-drawer-head">
        <div class="sg-drawer-title">${hiIcon(icon, 17)}<h3>${escapeHtml(title)}</h3></div>
        <button type="button" class="sg-icon-close" id="sgiPanelClose" aria-label="Đóng">${hiIcon('close', 16)}</button>
      </div>
      <div class="sg-drawer-body">${body}</div>
    `;
    panel.classList.add('is-open');

    panel.querySelector('#sgiPanelClose')?.addEventListener('click', () => {
      activeStation = null;
      scene3d?.focusStation('overview');
      renderBottomDock();
      renderStationPanel();
    });

    // Showcase tab bindings
    panel.querySelectorAll('[data-sc-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        showcaseTab = b.getAttribute('data-sc-tab') || 'rare';
        renderStationPanel();
      });
    });

    // Study bindings
    panel.querySelectorAll('[data-study-min]').forEach((b) => {
      b.addEventListener('click', () => {
        studyState.selectedMin = Number(b.getAttribute('data-study-min') || 25);
        studyState.remainingSec = studyState.selectedMin * 60;
        studyState.totalSec = studyState.remainingSec;
        renderStationPanel();
      });
    });
    panel.querySelector('#sgiBtnStartStudy')?.addEventListener('click', handleStartStudy);
    panel.querySelector('#sgiToggleRain')?.addEventListener('click', () => {
      rainPlayer.toggle();
      renderStationPanel();
    });

    // Craft bindings
    panel.querySelectorAll('[data-craft-recipe]').forEach((b) => {
      b.addEventListener('click', () => handleCraft(b.getAttribute('data-craft-recipe')));
    });

    // Guestbook bindings
    panel.querySelectorAll('[data-gb-sticker]').forEach((b) => {
      b.addEventListener('click', () => {
        pickedSticker = b.getAttribute('data-gb-sticker') || 'heart';
        panel.querySelectorAll('[data-gb-sticker]').forEach((x) => x.classList.toggle('is-picked', x === b));
      });
    });
    panel.querySelector('#sgiGbSubmit')?.addEventListener('click', () => {
      const inp = panel.querySelector('#sgiGbText');
      const txt = String(inp?.value || '').trim();
      if (!txt) {
        showToast('Hãy nhập lời nhắn trước khi ký sổ nhé!', 'info');
        return;
      }
      handleGuestbookAction({ action: 'sign', text: txt, sticker: pickedSticker });
    });
    panel.querySelectorAll('[data-gb-pin]').forEach((b) => {
      b.addEventListener('click', () => handleGuestbookAction({ action: 'pin', noteId: b.getAttribute('data-gb-pin') }));
    });
    panel.querySelectorAll('[data-gb-del]').forEach((b) => {
      b.addEventListener('click', () => handleGuestbookAction({ action: 'delete', noteId: b.getAttribute('data-gb-del') }));
    });

    // Decor bindings
    panel.querySelectorAll('[data-int-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        decorCat = b.getAttribute('data-int-cat') || 'roomTheme';
        renderStationPanel();
      });
    });
    panel.querySelectorAll('[data-int-buy]').forEach((b) => {
      b.addEventListener('click', () => handleInteriorAction(b.getAttribute('data-int-buy'), 'buy'));
    });
    panel.querySelectorAll('[data-int-equip]').forEach((b) => {
      b.addEventListener('click', () => handleInteriorAction(b.getAttribute('data-int-equip'), 'equip'));
    });
  }

  function renderAll() {
    renderHeader();
    renderBottomDock();
    renderStationPanel();
  }

  function setupMinimapCanvas() {
    minimapCanvas = rootEl?.querySelector('#sgiMinimapCanvas');
    if (!minimapCanvas) return;
    const cssW = 216;
    const cssH = 156;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    minimapCanvas.width = Math.round(cssW * dpr);
    minimapCanvas.height = Math.round(cssH * dpr);
    minimapCtx = minimapCanvas.getContext('2d');
    minimapCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = 10;
    const spanX = FLOORPLAN_META.maxX - FLOORPLAN_META.minX;
    const spanZ = FLOORPLAN_META.maxZ - FLOORPLAN_META.minZ;
    const scale = Math.min((cssW - pad * 2) / spanX, (cssH - pad * 2) / spanZ);
    const ox = (cssW - spanX * scale) * 0.5;
    const oy = (cssH - spanZ * scale) * 0.5;
    minimapMetric = { ox, oy, scale, w: cssW, h: cssH };

    minimapCanvas.addEventListener('click', (e) => {
      const rect = minimapCanvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * cssW;
      const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * cssH;
      const wx = FLOORPLAN_META.minX + (cx - minimapMetric.ox) / minimapMetric.scale;
      const wz = FLOORPLAN_META.minZ + (cy - minimapMetric.oy) / minimapMetric.scale;
      const hitRoom = FLOORPLAN_META.rooms.find((r) => wx >= r.x1 && wx <= r.x2 && wz >= r.z1 && wz <= r.z2);
      if (!hitRoom) return;
      activeStation = null;
      scene3d?.focusStation(hitRoom.id);
      if (mobileMapOpen) {
        mobileMapOpen = false;
        syncMobileMapState();
      }
      renderBottomDock();
      renderStationPanel();
    });
  }

  function drawMinimap(pose) {
    if (!minimapCtx || !pose) return;
    const ctx = minimapCtx;
    const { ox, oy, scale, w, h } = minimapMetric;
    const toX = (wx) => ox + (wx - FLOORPLAN_META.minX) * scale;
    const toY = (wz) => oy + (wz - FLOORPLAN_META.minZ) * scale;

    ctx.clearRect(0, 0, w, h);

    // Subtle dark architectural blueprint surface
    ctx.fillStyle = '#0c1425';
    ctx.fillRect(0, 0, w, h);

    // Draw all 6 rooms
    FLOORPLAN_META.rooms.forEach((rm) => {
      const rx = toX(rm.x1);
      const ry = toY(rm.z1);
      const rw = (rm.x2 - rm.x1) * scale;
      const rh = (rm.z2 - rm.z1) * scale;
      const isCur = rm.id === pose.roomId;

      ctx.fillStyle = isCur ? 'rgba(56, 189, 248, 0.30)' : rm.fill || 'rgba(148, 163, 184, 0.12)';
      ctx.fillRect(rx, ry, rw, rh);

      ctx.strokeStyle = isCur ? 'rgba(125, 211, 252, 0.85)' : 'rgba(203, 213, 225, 0.34)';
      ctx.lineWidth = isCur ? 1.5 : 1;
      ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);

      // Compact room label
      ctx.fillStyle = isCur ? '#ffffff' : 'rgba(226, 232, 240, 0.72)';
      ctx.font = isCur ? '700 9.5px system-ui, -apple-system, sans-serif' : '600 9px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rm.short || rm.name, rx + rw * 0.5, ry + rh * 0.5);
    });

    // Outer residence perimeter + North panoramic glass windows
    const bx = toX(FLOORPLAN_META.minX);
    const by = toY(FLOORPLAN_META.minZ);
    const bw = (FLOORPLAN_META.maxX - FLOORPLAN_META.minX) * scale;
    const bh = (FLOORPLAN_META.maxZ - FLOORPLAN_META.minZ) * scale;
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx, by, bw, bh);

    // North panoramic window highlights (sky blue glass segments)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    [[-7.8, -4.2], [-1.8, 1.8], [4.2, 7.8]].forEach(([x1, x2]) => {
      ctx.beginPath();
      ctx.moveTo(toX(x1), by);
      ctx.lineTo(toX(x2), by);
      ctx.stroke();
    });

    // Draw all 5 interior doors (emerald = open, amber = closed)
    FLOORPLAN_META.doors.forEach((d) => {
      const dx = toX(d.x);
      const dy = toY(d.z);
      const half = d.w * 0.5 * scale;
      const isOpen = Boolean(pose.doorsOpen?.[d.id]);

      // Clear doorway cutout
      ctx.strokeStyle = '#0c1425';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      if (d.axis === 'x') {
        ctx.moveTo(dx, dy - half);
        ctx.lineTo(dx, dy + half);
      } else {
        ctx.moveTo(dx - half, dy);
        ctx.lineTo(dx + half, dy);
      }
      ctx.stroke();

      // Door indicator bar
      ctx.strokeStyle = isOpen ? '#34d399' : '#fbbf24';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (d.axis === 'x') {
        if (isOpen) {
          const swingDir = d.x < 0 ? -1 : 1;
          ctx.moveTo(dx, dy - half);
          ctx.lineTo(dx + swingDir * half * 1.4, dy - half * 0.35);
        } else {
          ctx.moveTo(dx, dy - half);
          ctx.lineTo(dx, dy + half);
        }
      } else if (isOpen) {
        ctx.moveTo(dx - half, dy);
        ctx.lineTo(dx - half * 0.35, dy - half * 1.4);
      } else {
        ctx.moveTo(dx - half, dy);
        ctx.lineTo(dx + half, dy);
      }
      ctx.stroke();
    });

    // Live Player FOV Cone + Position Dot!
    const px = toX(pose.x);
    const py = toY(pose.z);
    const dirAngle = Math.atan2(-Math.cos(pose.yaw), -Math.sin(pose.yaw));
    const fovR = 26;
    const halfFov = 0.52;

    const grad = ctx.createRadialGradient(px, py, 2, px, py, fovR);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, fovR, dirAngle - halfFov, dirAngle + halfFov);
    ctx.closePath();
    ctx.fill();

    // Player dot glow & crisp marker
    ctx.beginPath();
    ctx.arc(px, py, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#0ea5e9';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }

  function handlePoseUpdate(pose) {
    if (!pose || !rootEl) return;
    if (pose.roomId && pose.roomId !== currentRoomId) {
      currentRoomId = pose.roomId;
      currentRoomName = pose.roomName || 'Phòng Khách';
      const chip = rootEl.querySelector('#sgiCurRoomChip');
      if (chip) chip.textContent = currentRoomName;
      const mapLabel = rootEl.querySelector('#sgiMapRoomLabel');
      if (mapLabel) mapLabel.textContent = currentRoomName;
    }
    const doorSig = pose.doorsOpen
      ? Object.values(pose.doorsOpen)
          .map((v) => (v ? '1' : '0'))
          .join('')
      : '';
    const sig = `${pose.x.toFixed(2)}|${pose.z.toFixed(2)}|${pose.yaw.toFixed(2)}|${pose.roomId}|${doorSig}`;
    if (sig !== lastPoseSig) {
      lastPoseSig = sig;
      drawMinimap(pose);
    }
  }

  function syncMobileMapState() {
    if (!rootEl) return;
    const card = rootEl.querySelector('#sgiMinimapCard');
    const toggleBtn = rootEl.querySelector('#sgiMapToggleBtn');
    card?.classList.toggle('is-mobile-open', mobileMapOpen);
    toggleBtn?.classList.toggle('is-active', mobileMapOpen);
  }

  function syncDpadMoveInput() {
    const fwd = (activeDpadDirs.has('fwd') ? 1 : 0) - (activeDpadDirs.has('back') ? 1 : 0);
    const right = (activeDpadDirs.has('right') ? 1 : 0) - (activeDpadDirs.has('left') ? 1 : 0);
    scene3d?.setMoveInput({ fwd, right });
  }

  function clearAllDpadInput() {
    if (!activeDpadDirs.size) return;
    activeDpadDirs.clear();
    rootEl?.querySelectorAll('.sgi-dpad-btn.is-pressed').forEach((b) => b.classList.remove('is-pressed'));
    scene3d?.setMoveInput({ fwd: 0, right: 0 });
  }

  function bindDpadControls() {
    const dpad = rootEl?.querySelector('#sgiMobileDpad');
    if (!dpad) return;
    dpad.querySelectorAll('[data-dpad]').forEach((btn) => {
      const dir = btn.getAttribute('data-dpad');
      const press = (e) => {
        e.preventDefault();
        e.stopPropagation();
        btn.setPointerCapture?.(e.pointerId);
        activeDpadDirs.add(dir);
        btn.classList.add('is-pressed');
        syncDpadMoveInput();
      };
      const release = (e) => {
        if (e) e.stopPropagation();
        activeDpadDirs.delete(dir);
        btn.classList.remove('is-pressed');
        syncDpadMoveInput();
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }

  function openHouse(gardenData, currentSkyTheme = 'day', initialStation = null) {
    close();
    garden = gardenData;
    skyTheme = currentSkyTheme || 'day';
    activeStation = initialStation;
    lastCraftReveal = null;
    mobileMapOpen = false;
    currentRoomId = 'living';
    currentRoomName = 'Phòng Khách';
    lastPoseSig = '';
    open = true;

    rootEl = document.createElement('div');
    rootEl.id = 'sgInteriorOverlay';
    rootEl.className = 'sgi-overlay';
    rootEl.innerHTML = `
      <div class="sgi-canvas-host" id="sgiCanvasHost"></div>
      <div class="sgi-hotspots" id="sgiHotspots">
        <button type="button" class="sgi-pin" data-hi-pin="showcase" style="display:none;">${hiIcon('trophy', 13)}<span>Tủ Thành Tích</span></button>
        ${isOwner() ? `<button type="button" class="sgi-pin" data-hi-pin="study" style="display:none;">${hiIcon('clock', 13)}<span>Góc Tập Trung</span></button>` : ''}
        ${isOwner() ? `<button type="button" class="sgi-pin" data-hi-pin="craft" style="display:none;">${hiIcon('flask', 13)}<span>Bàn Chế Tạo</span></button>` : ''}
        <button type="button" class="sgi-pin" data-hi-pin="guestbook" style="display:none;">${hiIcon('book', 13)}<span>Sổ Lưu Bút</span></button>
      </div>
      <div class="sgi-header" id="sgiHeader"></div>

      <div class="sgi-minimap-card" id="sgiMinimapCard">
        <div class="sgi-minimap-head">
          <span class="sgi-minimap-title">${hiIcon('map', 13)}<strong id="sgiMapRoomLabel">Phòng Khách</strong></span>
          <button type="button" class="sgi-minimap-close" id="sgiMapCloseBtn" aria-label="Đóng bản đồ">${hiIcon('close', 13)}</button>
        </div>
        <canvas class="sgi-minimap-canvas" id="sgiMinimapCanvas" width="216" height="156" title="Nhấn vào từng phòng để di chuyển nhanh"></canvas>
      </div>

      <button type="button" class="sgi-map-toggle-btn" id="sgiMapToggleBtn" aria-label="Bản đồ nhà" title="Bản đồ nhà">
        ${hiIcon('map', 20)}
      </button>

      <div class="sgi-dpad" id="sgiMobileDpad" aria-label="Phím di chuyển">
        <button type="button" class="sgi-dpad-btn is-up" data-dpad="fwd" aria-label="Đi tới">${hiIcon('chevronUp', 20)}</button>
        <button type="button" class="sgi-dpad-btn is-left" data-dpad="left" aria-label="Sang trái">${hiIcon('chevronLeft', 20)}</button>
        <div class="sgi-dpad-center" aria-hidden="true"></div>
        <button type="button" class="sgi-dpad-btn is-right" data-dpad="right" aria-label="Sang phải">${hiIcon('chevronRight', 20)}</button>
        <button type="button" class="sgi-dpad-btn is-down" data-dpad="back" aria-label="Đi lùi">${hiIcon('chevronDown', 20)}</button>
      </div>

      <nav class="sgi-dock" id="sgiDock"></nav>
      <aside class="sg-drawer sgi-panel" id="sgiPanel"></aside>
    `;
    document.body.appendChild(rootEl);

    setupMinimapCanvas();
    bindDpadControls();

    rootEl.querySelector('#sgiMapToggleBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      mobileMapOpen = !mobileMapOpen;
      syncMobileMapState();
    });
    rootEl.querySelector('#sgiMapCloseBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      mobileMapOpen = false;
      syncMobileMapState();
    });

    rootEl.querySelectorAll('[data-hi-pin]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sid = btn.getAttribute('data-hi-pin');
        if (!isOwner() && (sid === 'study' || sid === 'craft')) return;
        activeStation = sid;
        scene3d?.focusStation(sid);
        renderBottomDock();
        renderStationPanel();
      });
    });

    const host = rootEl.querySelector('#sgiCanvasHost');
    try {
      scene3d = createSkyGardenInteriorScene(host, {
        onSelectStation: (sid) => {
          if (!isOwner() && (sid === 'study' || sid === 'craft')) {
            showToast('Góc này dành riêng cho chủ nhà!', 'info');
            return;
          }
          activeStation = sid;
          renderBottomDock();
          renderStationPanel();
        },
        onProjectHotspots: sync3dHotspots,
        onPropToast: (msg) => {
          if (msg) showToast(msg, 'info');
        },
        onUpdatePlayerPose: handlePoseUpdate,
      });
      scene3d.syncHouseData(garden, skyTheme);
      if (initialStation) scene3d.focusStation(initialStation);
    } catch (err) {
      console.error('SkyGarden Interior 3D error:', err);
      host.innerHTML = `<div class="sg-empty-sm" style="color:#fff;padding:60px;text-align:center;">Không thể khởi tạo phòng 3D.</div>`;
    }

    visHandler = () => {
      if (document.hidden) {
        clearAllDpadInput();
        if (studyState.running) {
          studyState.pausedByHidden = true;
          renderStationPanel();
        }
      }
    };
    blurHandler = () => clearAllDpadInput();
    escHandler = (e) => {
      if (e.key !== 'Escape' || !open) return;
      if (activeStation) {
        activeStation = null;
        scene3d?.focusStation('overview');
        renderBottomDock();
        renderStationPanel();
      } else if (mobileMapOpen) {
        mobileMapOpen = false;
        syncMobileMapState();
      } else {
        close();
      }
    };
    document.addEventListener('visibilitychange', visHandler);
    window.addEventListener('blur', blurHandler);
    document.addEventListener('keydown', escHandler);

    hydrateActiveStudyFromServer();
    renderAll();
  }

  function close() {
    if (!open && !rootEl) return;
    open = false;
    mobileMapOpen = false;
    activeDpadDirs.clear();
    minimapCanvas = null;
    minimapCtx = null;
    stopLocalTimer();
    if (visHandler) {
      document.removeEventListener('visibilitychange', visHandler);
      visHandler = null;
    }
    if (blurHandler) {
      window.removeEventListener('blur', blurHandler);
      blurHandler = null;
    }
    if (escHandler) {
      document.removeEventListener('keydown', escHandler);
      escHandler = null;
    }
    if (scene3d) {
      scene3d.dispose();
      scene3d = null;
    }
    if (rootEl) {
      rootEl.remove();
      rootEl = null;
    }
    onClose?.();
  }

  return {
    open: openHouse,
    close,
    isOpen: () => open,
    setSkyTheme(theme) {
      skyTheme = theme;
      scene3d?.setSkyTheme(theme);
    },
    updateGarden(nextGarden) {
      garden = nextGarden;
      if (open) {
        scene3d?.syncHouseData(garden, skyTheme);
        renderAll();
      }
    },
  };
}
