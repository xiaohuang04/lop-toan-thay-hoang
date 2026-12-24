import { api } from './api.js?v=20261224c';
import {
  escapeHtml,
  escapeAttr,
  formatDateTimeVN,
  formatScoreVN,
  splitIsoToVnDateTime,
  parseVnDateTimeToIso,
  getDeadlineStatus,
  defaultVnDateTime,
} from './exam-engine.js?v=20261218b';

export function openPdfViewerModal(url, title = 'Tài liệu PDF', uiHelpers = {}) {
  const { openModal, closeModal } = uiHelpers;
  if (!url || typeof openModal !== 'function') return;
  openModal({
    title: title || 'Tài liệu PDF',
    wide: true,
    bodyHtml: `
      <div class="pdf-viewer-shell">
        <div class="pdf-viewer-bar">
          <span class="pdf-viewer-status" id="pdfPageIndicator">Đang tải tài liệu...</span>
          <div class="pdf-viewer-zoom">
            <button type="button" class="btn btn-secondary btn-sm" id="pdfZoomOut" title="Thu nhỏ">−</button>
            <button type="button" class="btn btn-secondary btn-sm" id="pdfZoomFit" title="Vừa khít 1 trang">Vừa trang</button>
            <button type="button" class="btn btn-secondary btn-sm" id="pdfZoomIn" title="Phóng to">+</button>
          </div>
        </div>
        <div class="pdf-viewer-scroll" id="pdfViewerScroll">
          <div class="pdf-pages-stack" id="pdfPagesStack">
            <div class="pdf-viewer-loading">Đang dựng trang PDF vừa khít khung...</div>
          </div>
        </div>
      </div>
    `,
    footerHtml: `
      <a class="btn btn-secondary" href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer">Mở tab riêng ↗</a>
      <a class="btn btn-secondary" href="${escapeAttr(url)}?download=1" download>Tải về PDF</a>
      <button class="btn btn-primary" id="mClosePdfView">Đóng</button>
    `,
    onMount: async (m) => {
      let cancelled = false;
      let zoom = 1.0;
      let pageInfos = [];
      const scrollEl = m.querySelector('#pdfViewerScroll');
      const stackEl = m.querySelector('#pdfPagesStack');
      const statusEl = m.querySelector('#pdfPageIndicator');

      const cleanupAndClose = () => {
        cancelled = true;
        closeModal();
      };
      m.querySelector('#mClosePdfView').addEventListener('click', cleanupAndClose);

      function applyZoom() {
        const innerW = Math.max(220, scrollEl.clientWidth - 20);
        const innerH = Math.max(260, scrollEl.clientHeight - 38);
        pageInfos.forEach(({ canvas, baseW, baseH }) => {
          const fitScale = Math.min(innerW / baseW, innerH / baseH);
          const dispW = Math.round(baseW * fitScale * zoom);
          const dispH = Math.round(baseH * fitScale * zoom);
          canvas.style.width = `${dispW}px`;
          canvas.style.height = `${dispH}px`;
        });
        const fitBtn = m.querySelector('#pdfZoomFit');
        if (fitBtn) {
          fitBtn.textContent = zoom === 1 ? 'Vừa trang' : `${Math.round(zoom * 100)}%`;
        }
      }

      m.querySelector('#pdfZoomOut')?.addEventListener('click', () => {
        zoom = Math.max(0.75, Math.round((zoom - 0.25) * 100) / 100);
        applyZoom();
      });
      m.querySelector('#pdfZoomFit')?.addEventListener('click', () => {
        zoom = 1.0;
        applyZoom();
        scrollEl.scrollLeft = 0;
      });
      m.querySelector('#pdfZoomIn')?.addEventListener('click', () => {
        zoom = Math.min(2.25, Math.round((zoom + 0.25) * 100) / 100);
        applyZoom();
      });

      let scrollRaf = 0;
      scrollEl.addEventListener(
        'scroll',
        () => {
          if (scrollRaf || !pageInfos.length) return;
          scrollRaf = window.requestAnimationFrame(() => {
            scrollRaf = 0;
            const mid = scrollEl.scrollTop + scrollEl.clientHeight * 0.35;
            let cur = 1;
            for (const info of pageInfos) {
              if (info.wrap.offsetTop <= mid) cur = info.pageNum;
            }
            if (statusEl) statusEl.textContent = `Trang ${cur}/${pageInfos.length}`;
          });
        },
        { passive: true }
      );

      try {
        const [pdfMod, resp] = await Promise.all([import('./pdf-reader.js?v=20261123d'), fetch(url)]);
        const pdfjsLib = await pdfMod.loadPdfJs();
        if (!resp.ok) throw new Error(`Không tải được tệp PDF (${resp.status})`);
        const buf = await resp.arrayBuffer();
        if (cancelled || !document.body.contains(stackEl)) return;

        const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
        if (cancelled || !document.body.contains(stackEl)) return;

        const totalPages = pdf.numPages;
        if (statusEl) statusEl.textContent = `Trang 1/${totalPages}`;
        stackEl.innerHTML = '';

        const innerW = Math.max(220, scrollEl.clientWidth - 20);
        const innerH = Math.max(260, scrollEl.clientHeight - 38);
        const isMobileView = Boolean(window.matchMedia?.('(pointer: coarse)').matches) || window.innerWidth <= 820;
        const dpr = Math.min(window.devicePixelRatio || 1, isMobileView ? 1.5 : 2);

        for (let p = 1; p <= totalPages; p++) {
          if (cancelled || !document.body.contains(stackEl)) return;
          const page = await pdf.getPage(p);
          const baseVp = page.getViewport({ scale: 1 });
          const fitScale = Math.min(innerW / baseVp.width, innerH / baseVp.height);
          const renderScale = isMobileView
            ? Math.min(Math.max(fitScale * dpr * 1.2, 1.15), 1.65)
            : Math.max(fitScale * dpr * 1.6, 1.6);
          const vp = page.getViewport({ scale: renderScale });

          const wrap = document.createElement('div');
          wrap.className = 'pdf-page-wrap';

          const canvas = document.createElement('canvas');
          canvas.className = 'pdf-page-canvas';
          canvas.width = Math.ceil(vp.width);
          canvas.height = Math.ceil(vp.height);
          canvas.style.width = `${Math.round(baseVp.width * fitScale * zoom)}px`;
          canvas.style.height = `${Math.round(baseVp.height * fitScale * zoom)}px`;

          const numTag = document.createElement('div');
          numTag.className = 'pdf-page-num';
          numTag.textContent = `Trang ${p}/${totalPages}`;

          wrap.appendChild(canvas);
          wrap.appendChild(numTag);
          stackEl.appendChild(wrap);
          pageInfos.push({ pageNum: p, wrap, canvas, baseW: baseVp.width, baseH: baseVp.height });

          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
        }
      } catch {
        if (cancelled || !document.body.contains(stackEl)) return;
        if (statusEl) statusEl.textContent = 'Trình xem mặc định';
        stackEl.innerHTML = `
          <iframe src="${escapeAttr(url)}#view=FitH" style="width:100%; height:62vh; border:none; background:#fff;" title="${escapeAttr(title)}"></iframe>
        `;
      }
    },
  });
}

/**
 * Extract 11-char YouTube video ID from any URL or full <iframe> embed code.
 */
export function extractYouTubeId(input) {
  const s = String(input || '').trim();
  if (!s) return null;

  // If user pasted full <iframe ... src="..."></iframe>, grab src first
  const iframeSrc = s.match(/src=["']([^"']+)["']/i);
  const candidate = iframeSrc ? iframeSrc[1] : s;

  const patterns = [
    /(?:youtube\.com|youtube-nocookie\.com)\/embed\/([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com)\/watch\?(?:[^#]*&)?v=([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com)\/shorts\/([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com)\/live\/([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const re of patterns) {
    const m = candidate.match(re);
    if (m) return m[1];
  }
  return null;
}

function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(n / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
}

function getFileTypeMeta(fileName = '', mimeType = '') {
  const ext = (fileName.split('.').pop() || '').toLowerCase();
  const mime = String(mimeType || '').toLowerCase();
  if (ext === 'pdf' || mime === 'application/pdf') {
    return { kind: 'pdf', label: 'PDF', cls: 'file-badge-pdf' };
  }
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif'].includes(ext) || mime.startsWith('image/')) {
    return { kind: 'image', label: 'IMG', cls: 'file-badge-img' };
  }
  if (['mp4', 'webm', 'mov', 'm4v', 'ogv', 'mkv', 'avi'].includes(ext) || mime.startsWith('video/')) {
    return { kind: 'video', label: 'VIDEO', cls: 'file-badge-vid' };
  }
  if (['mp3', 'wav', 'm4a', 'ogg', 'aac', 'flac'].includes(ext) || mime.startsWith('audio/')) {
    return { kind: 'audio', label: 'AUDIO', cls: 'file-badge-aud' };
  }
  if (['doc', 'docx', 'odt', 'rtf'].includes(ext)) {
    return { kind: 'doc', label: 'WORD', cls: 'file-badge-doc' };
  }
  if (['ppt', 'pptx', 'odp'].includes(ext)) {
    return { kind: 'doc', label: 'PPT', cls: 'file-badge-ppt' };
  }
  if (['xls', 'xlsx', 'ods', 'csv'].includes(ext)) {
    return { kind: 'doc', label: 'EXCEL', cls: 'file-badge-xls' };
  }
  if (['zip', 'rar', '7z'].includes(ext)) {
    return { kind: 'doc', label: ext.toUpperCase(), cls: 'file-badge-other' };
  }
  if (['html', 'htm', 'txt'].includes(ext)) {
    return { kind: 'doc', label: ext.toUpperCase().slice(0, 4), cls: 'file-badge-html' };
  }
  return { kind: 'doc', label: ext ? ext.toUpperCase().slice(0, 4) : 'FILE', cls: 'file-badge-other' };
}

function formatPostBody(text) {
  if (!text) return '';
  const escaped = escapeHtml(text);
  // Linkify bare URLs cleanly while preserving line breaks
  const withLinks = escaped.replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" class="feed-inline-link">$1</a>'
  );
  return withLinks.replace(/\n/g, '<br/>');
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error(`Không thể đọc tệp ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function extractDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function computeUserInitials(name = '') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (parts[0] || 'U').slice(0, 2).toUpperCase();
}

export function getTargetStudentsForAssignment(asg, students = []) {
  if (!asg) return [];
  if (asg.assignAll) return students;
  const idSet = new Set(asg.studentIds || []);
  const clsSet = new Set((asg.targetClasses || []).map((c) => String(c || '').trim().toLowerCase()).filter(Boolean));
  return students.filter(
    (s) => idSet.has(s.id) || (clsSet.size > 0 && clsSet.has(String(s.className || '').trim().toLowerCase()))
  );
}

function renderPostLinkedAssignmentZone(post, { isAdmin = false, assignmentsById = null, examsById = null, students = [], submissions = [] } = {}) {
  const asgId = String(post?.linkedAssignmentId || '').trim();
  if (!asgId || !assignmentsById) return '';
  const asg = assignmentsById.get(asgId);
  if (!asg) return '';

  const isExternal = asg.submissionMode === 'external_link';
  const asgType = asg.assignmentType === 'test' ? 'test' : 'homework';
  const dl = getDeadlineStatus(asg.dueAt, asg.openAt);
  const statusBadgeCls = dl.expired
    ? 'badge-danger'
    : dl.notOpen
      ? 'badge-neutral'
      : dl.urgent
        ? 'badge-warning'
        : 'badge-p1';

  if (isExternal) {
    const rawLabel = (asg.externalLabel || '').trim() || 'Nộp bài';
    const btnLabel = rawLabel.includes('↗') ? rawLabel : `${rawLabel} ↗`;
    const domain = extractDomain(asg.externalUrl || '');

    if (isAdmin) {
      const targets = getTargetStudentsForAssignment(asg, students);
      const checks = asg.manualChecks && typeof asg.manualChecks === 'object' ? asg.manualChecks : {};
      const checkedCount = targets.filter((s) => Boolean(checks[s.id]?.checked)).length;
      const allDone = targets.length > 0 && checkedCount === targets.length;
      return `
        <div class="feed-asg-box is-external">
          <div class="feed-asg-top">
            <div class="feed-asg-head-meta">
              <span class="badge ${asgType === 'test' ? 'badge-danger' : 'badge-p1'}">
                ${asgType === 'test' ? 'Bài kiểm tra' : 'Bài tập'} • Nộp qua link
              </span>
              ${asg.dueAt ? `<span class="badge ${statusBadgeCls}">Hạn: ${escapeHtml(formatDateTimeVN(asg.dueAt))}</span>` : ''}
              <span class="badge ${allDone ? 'badge-success' : 'badge-p2'}">
                Đã nộp: ${checkedCount}/${targets.length} HS
              </span>
            </div>
            <div class="feed-asg-title">Nộp bài tập qua link</div>
            <div class="feed-asg-sub">
              <span>Nguồn: ${escapeHtml(domain)}</span>
            </div>
            ${asg.note ? `<div class="feed-asg-note"><span class="feed-asg-note-ico" aria-hidden="true">!</span><span>${escapeHtml(asg.note)}</span></div>` : ''}
          </div>
          <div class="feed-asg-actions">
            ${
              asg.pdfAttachment?.url
                ? `<button type="button" class="btn btn-primary btn-sm" data-view-pdf="${escapeAttr(asg.pdfAttachment.url)}" data-pdf-title="${escapeAttr(asg.pdfAttachment.name || asg.title || 'Đề bài PDF')}">Xem PDF</button>`
                : ''
            }
            <button type="button" class="btn btn-primary btn-sm" data-feed-manual-check="${escapeAttr(asg.id)}">
              ✓ Tick đã nộp (${checkedCount}/${targets.length})
            </button>
            <a class="btn btn-secondary btn-sm" href="${escapeAttr(asg.externalUrl)}" target="_blank" rel="noopener noreferrer">
              Mở link ↗
            </a>
            <button type="button" class="btn btn-ghost btn-sm" data-feed-goto-asg="${escapeAttr(asg.id)}">
              Tab Bài tập
            </button>
          </div>
        </div>
      `;
    }

    // Student view for External Link (Google Form)
    const isChecked = Boolean(asg.isManuallyChecked);
    const checkedAtText = asg.myManualCheck?.checkedAt ? formatDateTimeVN(asg.myManualCheck.checkedAt) : '';
    return `
      <div class="feed-asg-box is-external ${isChecked ? 'is-checked' : ''}">
        <div class="feed-asg-top">
          <div class="feed-asg-head-meta">
            <span class="badge ${asgType === 'test' ? 'badge-danger' : 'badge-p1'}">
              ${asgType === 'test' ? 'Bài kiểm tra' : 'Bài tập'} • Nộp qua link
            </span>
            ${
              isChecked
                ? `<span class="badge badge-success" ${checkedAtText ? `title="Giáo viên xác nhận lúc ${escapeAttr(checkedAtText)}"` : ''}>✓ Giáo viên đã xác nhận nộp bài</span>`
                : `<span class="badge badge-warning">Chưa xác nhận nộp</span>`
            }
            ${asg.dueAt ? `<span class="badge ${statusBadgeCls}">${escapeHtml(dl.label)}</span>` : ''}
          </div>
          <div class="feed-asg-title">Nộp bài tập của bài giảng này</div>
          <div class="feed-asg-sub">
            Bấm vào nút bên cạnh để mở link nộp bài${asg.dueAt ? ` • Hạn nộp: <strong>${escapeHtml(formatDateTimeVN(asg.dueAt))}</strong>` : ''}
          </div>
          ${asg.note ? `<div class="feed-asg-note"><span class="feed-asg-note-ico" aria-hidden="true">!</span><span>${escapeHtml(asg.note)}</span></div>` : ''}
        </div>
        <div class="feed-asg-actions">
          ${
            asg.pdfAttachment?.url
              ? `<button type="button" class="btn btn-primary btn-sm" data-view-pdf="${escapeAttr(asg.pdfAttachment.url)}" data-pdf-title="${escapeAttr(asg.pdfAttachment.name || asg.title || 'Đề bài PDF')}">Xem PDF</button>`
              : ''
          }
          <a class="btn btn-primary btn-sm" href="${escapeAttr(asg.externalUrl)}" target="_blank" rel="noopener noreferrer">
            ${escapeHtml(btnLabel)}
          </a>
        </div>
      </div>
    `;
  }

  // Online Exam Linked Assignment
  const exam = asg.exam || (examsById ? examsById.get(asg.examId) : null);
  const durationMins = asg.durationMinutes || exam?.durationMinutes || 45;
  if (isAdmin) {
    const targets = getTargetStudentsForAssignment(asg, students);
    const submittedIds = new Set(submissions.filter((s) => s.assignmentId === asg.id).map((s) => s.studentId));
    return `
      <div class="feed-asg-box is-online">
        <div class="feed-asg-top">
          <div class="feed-asg-head-meta">
            <span class="badge ${asgType === 'test' ? 'badge-danger' : 'badge-p1'}">
              ${asgType === 'test' ? 'Bài kiểm tra Online' : 'Bài tập Online'}
            </span>
            <span class="badge ${statusBadgeCls}">${escapeHtml(dl.label)}</span>
            <span class="badge badge-p2">Đã nộp: ${submittedIds.size}/${targets.length} HS</span>
          </div>
          <div class="feed-asg-title">${escapeHtml(exam?.title || asg.title)}</div>
          <div class="feed-asg-sub">
            ${asg.timedMode ? `Tính giờ: ${durationMins} phút • ` : ''}Hạn nộp: <strong>${asg.dueAt ? escapeHtml(formatDateTimeVN(asg.dueAt)) : 'Không giới hạn'}</strong>
          </div>
          ${asg.note ? `<div class="feed-asg-note"><span class="feed-asg-note-ico" aria-hidden="true">!</span><span>${escapeHtml(asg.note)}</span></div>` : ''}
        </div>
        <div class="feed-asg-actions">
          ${
            asg.pdfAttachment?.url
              ? `<button type="button" class="btn btn-primary btn-sm" data-view-pdf="${escapeAttr(asg.pdfAttachment.url)}" data-pdf-title="${escapeAttr(asg.pdfAttachment.name || asg.title || 'Đề bài PDF')}">Xem PDF</button>`
              : ''
          }
          <button type="button" class="btn btn-primary btn-sm" data-feed-view-subs="${escapeAttr(asg.id)}">
            Xem bài nộp (${submittedIds.size}/${targets.length})
          </button>
          <button type="button" class="btn btn-ghost btn-sm" data-feed-goto-asg="${escapeAttr(asg.id)}">
            Tab Bài tập
          </button>
        </div>
      </div>
    `;
  }

  // Student view for Online Exam
  const latestSub = asg.mySubmissions?.[0] || null;
  const myDraft = !asg.timedMode && !latestSub ? (asg.myDraft || null) : null;
  const hasDraftProgress = Boolean(myDraft && Number(myDraft.answeredCount || 0) > 0);
  const notOpen = Boolean(asg.isNotOpen || dl.notOpen);
  const expired = Boolean(asg.isExpired || dl.expired);
  const canStart = !notOpen && !expired && !latestSub;
  const stuDueCls = !asg.dueAt && !notOpen ? 'badge-success' : statusBadgeCls;
  const stuDueLbl = !asg.dueAt && !notOpen ? 'Không hạn nộp' : dl.label;
  return `
    <div class="feed-asg-box is-online ${latestSub ? 'is-checked' : ''}">
      <div class="feed-asg-top">
        <div class="feed-asg-head-meta">
          <span class="badge ${asgType === 'test' ? 'badge-danger' : 'badge-p1'}">
            ${asgType === 'test' ? 'Bài kiểm tra Online' : 'Bài tập Online'}
          </span>
          ${
            latestSub
              ? `<span class="feed-score-highlight">
                   <span class="fsh-lbl">Đã nộp</span>
                   <strong class="fsh-val">${formatScoreVN(latestSub.result?.totalScore ?? 0)}<small>/${formatScoreVN(latestSub.result?.maxScore ?? 10)}đ</small></strong>
                 </span>`
              : hasDraftProgress
                ? `<span class="badge badge-warning">Đang làm dở • ${Number(myDraft.answeredCount || 0)} câu</span>`
                : `<span class="badge ${stuDueCls}">${escapeHtml(stuDueLbl)}</span>`
          }
        </div>
        <div class="feed-asg-title">${escapeHtml(asg.title || exam?.title || 'Đề luyện tập online')}</div>
        <div class="feed-asg-sub">
          ${asg.timedMode ? `Thời gian làm: ${durationMins} phút • ` : ''}Hạn nộp: <strong>${asg.dueAt ? escapeHtml(formatDateTimeVN(asg.dueAt)) : 'Không giới hạn'}</strong>
        </div>
        ${asg.note ? `<div class="feed-asg-note"><span class="feed-asg-note-ico" aria-hidden="true">!</span><span>${escapeHtml(asg.note)}</span></div>` : ''}
      </div>
      <div class="feed-asg-actions">
        ${
          asg.pdfAttachment?.url
            ? `<button type="button" class="btn btn-primary btn-sm" data-view-pdf="${escapeAttr(asg.pdfAttachment.url)}" data-pdf-title="${escapeAttr(asg.pdfAttachment.name || asg.title || 'Đề bài PDF')}">Xem PDF</button>`
            : ''
        }
        ${
          latestSub
            ? `<button type="button" class="btn btn-secondary btn-sm" data-feed-review-sub="${escapeAttr(latestSub.id)}">Xem lại</button>`
            : canStart
              ? `<button type="button" class="btn btn-primary btn-sm btn-start-exam" data-feed-take-asg="${escapeAttr(asg.id)}"><span>${hasDraftProgress ? 'Làm tiếp' : 'Bắt đầu'}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 5.65A1.5 1.5 0 0 1 9.78 4.38l10.22 6.35a1.5 1.5 0 0 1 0 2.54L9.78 19.62A1.5 1.5 0 0 1 7.5 18.35V5.65Z"/></svg></button>`
              : notOpen
                ? `<span class="badge badge-neutral">Chưa đến giờ mở đề</span>`
                : `<span class="badge badge-danger">Quá hạn</span>`
        }
      </div>
    </div>
  `;
}

function renderPostLikeFooter(post, isAdmin) {
  const likeCount = Math.max(0, Number(post.likeCount) || 0);
  const likedByMe = Boolean(post.likedByMe);
  const safeGid = `u022-g-${String(post.id || 'p').replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return `
    <div class="feed-post-footer">
      <div
        class="ux u022 u022-post ${likedByMe ? 'is-on' : ''}"
        data-like-widget="${escapeAttr(post.id)}"
        data-like-count="${likeCount}"
      >
        <button
          class="u022-btn"
          type="button"
          data-like-btn="${escapeAttr(post.id)}"
          aria-pressed="${likedByMe ? 'true' : 'false'}"
          aria-label="${likedByMe ? 'Bỏ thả tim bài viết' : 'Thả tim bài viết'}"
          title="${likedByMe ? 'Bỏ thả tim' : 'Thả tim bài viết'}"
        >
          <span class="u022-ring" aria-hidden="true"></span>
          <span class="u022-dot" style="--a:0deg;--c:#FF4D6D;--c2:#FFB26B" aria-hidden="true"><i></i><i></i></span>
          <span class="u022-dot" style="--a:51deg;--c:#8B6CFF;--c2:#FF7A93" aria-hidden="true"><i></i><i></i></span>
          <span class="u022-dot" style="--a:103deg;--c:#FFB547;--c2:#22C3A6" aria-hidden="true"><i></i><i></i></span>
          <span class="u022-dot" style="--a:154deg;--c:#FF4D6D;--c2:#8B6CFF" aria-hidden="true"><i></i><i></i></span>
          <span class="u022-dot" style="--a:206deg;--c:#22C3A6;--c2:#FFB547" aria-hidden="true"><i></i><i></i></span>
          <span class="u022-dot" style="--a:257deg;--c:#FF7A93;--c2:#3D8BFF" aria-hidden="true"><i></i><i></i></span>
          <span class="u022-dot" style="--a:309deg;--c:#3D8BFF;--c2:#FF4D6D" aria-hidden="true"><i></i><i></i></span>
          <span class="u022-heart" aria-hidden="true">
            <svg viewBox="0 0 52 52">
              <defs>
                <linearGradient id="${safeGid}" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#FF7A93"/>
                  <stop offset="1" stop-color="#F0264D"/>
                </linearGradient>
              </defs>
              <path
                class="u022-f"
                style="fill:url(#${safeGid})"
                d="M26 45S5 33 5 18.5C5 11.6 10.4 7 16.4 7c4.3 0 7.6 2.3 9.6 5.6C28 9.3 31.3 7 35.6 7 41.6 7 47 11.6 47 18.5 47 33 26 45 26 45z"
              />
              <path
                class="u022-o"
                style="${likedByMe ? 'stroke:transparent' : ''}"
                d="M26 45S5 33 5 18.5C5 11.6 10.4 7 16.4 7c4.3 0 7.6 2.3 9.6 5.6C28 9.3 31.3 7 35.6 7 41.6 7 47 11.6 47 18.5 47 33 26 45 26 45z"
              />
            </svg>
          </span>
        </button>
        ${
          isAdmin
            ? `
              <button
                type="button"
                class="u022-meta u022-likers-btn ${likeCount > 0 ? 'has-likers' : ''}"
                data-view-likers="${escapeAttr(post.id)}"
                title="Xem ai đã thả tim"
              >
                <span class="u022-roll" aria-live="polite" data-ci="0"><span>${likeCount}</span><span></span></span>
              </button>
            `
            : `
              <span class="u022-meta">
                <span class="u022-roll" aria-live="polite" data-ci="0"><span>${likeCount}</span><span></span></span>
              </span>
            `
        }
      </div>
    </div>
  `;
}

/**
 * Render a single Classroom Newsfeed Post Card.
 * Automatically groups heterogeneous attachments (YouTube videos, images, PDFs/docs, links)
 * into clean, harmonious visual zones regardless of upload order!
 */
export function renderFeedPostCard(
  post,
  { isAdmin = false, assignmentsById = null, examsById = null, students = [], submissions = [] } = {}
) {
  const atts = Array.isArray(post.attachments) ? post.attachments : [];

  const ytVideos = atts.filter((a) => a.type === 'youtube' && a.videoId);
  const uploadedVideos = atts.filter(
    (a) => a.type === 'file' && getFileTypeMeta(a.fileName, a.mimeType).kind === 'video'
  );
  const allVideoCount = ytVideos.length + uploadedVideos.length;
  const images = atts.filter(
    (a) => a.type === 'image' || (a.type === 'file' && getFileTypeMeta(a.fileName, a.mimeType).kind === 'image')
  );
  const audios = atts.filter(
    (a) => a.type === 'file' && getFileTypeMeta(a.fileName, a.mimeType).kind === 'audio'
  );
  const docs = atts.filter((a) => {
    if (a.type !== 'file') return false;
    const k = getFileTypeMeta(a.fileName, a.mimeType).kind;
    return k !== 'image' && k !== 'video' && k !== 'audio';
  });
  const links = atts.filter((a) => a.type === 'link' && a.url);

  const targetBadge = post.targetAll
    ? isAdmin
      ? `<span class="badge badge-neutral">Tất cả</span>`
      : ''
    : (post.targetClasses || []).map((c) => `<span class="badge badge-p1">Lớp ${escapeHtml(c)}</span>`).join('');

  const authorName = post.authorName || 'Lê Viết Hoàng';
  const rawAuthorAv = String(post.authorAvatarUrl || '').trim();
  const authorAvSrc =
    rawAuthorAv && rawAuthorAv.startsWith('/assets/avatars/') && !rawAuthorAv.includes('?')
      ? `${rawAuthorAv}?v=20261126r`
      : rawAuthorAv;
  const authorWords = authorName.trim().split(/\s+/).filter(Boolean);
  const authorInitials =
    authorWords.length >= 2
      ? `${authorWords[0][0]}${authorWords[authorWords.length - 1][0]}`.toUpperCase()
      : (authorWords[0] || 'TH').slice(0, 2).toUpperCase();

  return `
    <article class="card feed-post-card ${post.pinned ? 'is-pinned' : ''}" data-post-id="${escapeAttr(post.id)}">
      <!-- Post Header -->
      <div class="feed-post-head">
        <div class="feed-author-wrap">
          <div class="feed-avatar ${authorAvSrc ? 'is-img' : ''}" ${authorAvSrc ? '' : 'aria-hidden="true"'}>
            ${
              authorAvSrc
                ? `<img src="${escapeAttr(authorAvSrc)}" alt="${escapeAttr(authorName)}" loading="lazy" decoding="async" />`
                : escapeHtml(authorInitials)
            }
          </div>
          <div>
            <div class="feed-author-row">
              <strong class="feed-author-name">${escapeHtml(authorName)}</strong>
              ${post.pinned ? `<span class="badge badge-warning">Đã ghim</span>` : ''}
              ${targetBadge}
            </div>
            <div class="feed-post-time">${escapeHtml(formatDateTimeVN(post.createdAt))}</div>
          </div>
        </div>
        ${
          isAdmin
            ? `
              <div class="feed-admin-actions">
                <button type="button" class="feed-ico-btn is-pin ${post.pinned ? 'is-active' : ''}" data-pin-post="${post.id}" title="${post.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}" aria-label="${post.pinned ? 'Bỏ ghim' : 'Ghim'}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="${post.pinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>
                  </svg>
                </button>
                <button type="button" class="feed-ico-btn is-edit" data-edit-post="${post.id}" title="Sửa bài viết" aria-label="Sửa">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>
                  </svg>
                </button>
                <button type="button" class="feed-ico-btn is-del" data-del-post="${post.id}" title="Xóa bài viết" aria-label="Xóa">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>
                  </svg>
                </button>
              </div>
            `
            : ''
        }
      </div>

      <!-- Post Title & Body -->
      ${post.title ? `<h3 class="feed-post-title">${escapeHtml(post.title)}</h3>` : ''}
      ${post.content ? `<div class="feed-post-body">${formatPostBody(post.content)}</div>` : ''}

      <!-- ZONE A: Videos (YouTube Embeds + Uploaded Video Files) -->
      ${
        allVideoCount > 0
          ? `
            <div class="feed-media-zone feed-video-grid ${allVideoCount === 1 ? 'is-single' : 'is-multi'}">
              ${ytVideos
                .map(
                  (v) => `
                <div class="feed-video-card">
                  <div class="feed-video-frame">
                    <button
                      type="button"
                      class="feed-yt-facade"
                      data-yt-id="${escapeAttr(v.videoId)}"
                      data-yt-title="${escapeAttr(v.title || 'Video bài giảng')}"
                      aria-label="Phát video: ${escapeAttr(v.title || 'Video bài giảng')}"
                    >
                      <img
                        src="https://i.ytimg.com/vi/${encodeURIComponent(v.videoId)}/hqdefault.jpg"
                        alt="${escapeAttr(v.title || 'Video bài giảng')}"
                        loading="lazy"
                        decoding="async"
                      />
                      <span class="feed-yt-play" aria-hidden="true">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M8 5.14v14l11-7-11-7z"/>
                        </svg>
                      </span>
                    </button>
                  </div>
                  ${v.title ? `<div class="feed-video-caption">${escapeHtml(v.title)}</div>` : ''}
                </div>
              `
                )
                .join('')}
              ${uploadedVideos
                .map(
                  (v) => `
                <div class="feed-video-card">
                  <div class="feed-video-frame">
                    <video controls playsinline preload="metadata" src="${escapeAttr(v.url)}"></video>
                  </div>
                  <div class="feed-video-caption feed-video-caption-row">
                    <span>${escapeHtml(v.title || v.fileName || 'Video đính kèm')}</span>
                    <a class="btn btn-secondary btn-sm" href="${escapeAttr(v.url)}?download=1" download="${escapeAttr(v.fileName || 'video.mp4')}">Tải về</a>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          `
          : ''
      }

      <!-- ZONE B: Adaptive Photo Gallery (1, 2, or 3+ photos) -->
      ${
        images.length > 0
          ? `
            <div class="feed-media-zone feed-photo-grid cols-${Math.min(3, images.length)}">
              ${images
                .map(
                  (img) => `
                <button type="button" class="feed-photo-item" data-lightbox-src="${escapeAttr(img.url)}" data-lightbox-title="${escapeAttr(img.title || img.fileName || '')}">
                  <img src="${escapeAttr(img.url)}" alt="${escapeAttr(img.title || img.fileName || 'Hình ảnh đính kèm')}" loading="lazy" decoding="async" />
                </button>
              `
                )
                .join('')}
            </div>
          `
          : ''
      }

      <!-- ZONE B2: Audio Files -->
      ${
        audios.length > 0
          ? `
            <div class="feed-media-zone">
              <div class="feed-audio-list">
                ${audios
                  .map(
                    (au) => `
                  <div class="feed-audio-card">
                    <div class="feed-audio-head">
                      <span class="file-type-badge file-badge-aud">AUDIO</span>
                      <div class="feed-doc-info">
                        <div class="feed-doc-name">${escapeHtml(au.title || au.fileName || 'Tệp âm thanh')}</div>
                        ${au.size ? `<div class="feed-doc-meta">${formatFileSize(au.size)}</div>` : ''}
                      </div>
                      <a class="btn btn-secondary btn-sm" href="${escapeAttr(au.url)}?download=1" download="${escapeAttr(au.fileName || 'audio')}">Tải về</a>
                    </div>
                    <audio controls preload="metadata" src="${escapeAttr(au.url)}" style="width:100%; height:36px;"></audio>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
          : ''
      }

      <!-- ZONE C: Documents & PDF Handouts -->
      ${
        docs.length > 0
          ? `
            <div class="feed-media-zone">
              <div class="feed-zone-label">Tài liệu đính kèm (${docs.length})</div>
              <div class="feed-doc-grid ${docs.length === 1 ? 'is-single' : ''}">
                ${docs
                  .map((d) => {
                    const meta = getFileTypeMeta(d.fileName, d.mimeType);
                    const isPdf = meta.kind === 'pdf';
                    const displayName = d.title || d.fileName || 'Tài liệu';
                    return `
                      <div class="feed-doc-card">
                        <div class="file-type-badge ${meta.cls}">${meta.label}</div>
                        <div class="feed-doc-info">
                          <div class="feed-doc-name" title="${escapeAttr(displayName)}">${escapeHtml(displayName)}</div>
                          <div class="feed-doc-meta">
                            ${d.size ? formatFileSize(d.size) : meta.label}
                          </div>
                        </div>
                        <div class="feed-doc-actions">
                          ${
                            isPdf
                              ? `<button type="button" class="btn btn-primary btn-sm" data-view-pdf="${escapeAttr(d.url)}" data-pdf-title="${escapeAttr(displayName)}">Xem PDF</button>`
                              : ''
                          }
                          <a class="btn btn-secondary btn-sm" href="${escapeAttr(d.url)}?download=1" download="${escapeAttr(d.fileName || 'document')}">
                            Tải về
                          </a>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `
          : ''
      }

      <!-- ZONE D: External Reference Links -->
      ${
        links.length > 0
          ? `
            <div class="feed-media-zone">
              <div class="feed-link-list">
                ${links
                  .map(
                    (lk) => `
                  <a class="feed-link-card" href="${escapeAttr(lk.url)}" target="_blank" rel="noopener noreferrer">
                    <div class="feed-link-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1">
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                      </svg>
                    </div>
                    <div class="feed-link-info">
                      <div class="feed-link-title">${escapeHtml(lk.title || extractDomain(lk.url))}</div>
                      <div class="feed-link-url">${escapeHtml(lk.url)}</div>
                    </div>
                    <span class="feed-link-arrow">↗</span>
                  </a>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
          : ''
      }
      <!-- ZONE D2: Linked Assignment (Online Exam or External Google Form Link) -->
      ${renderPostLinkedAssignmentZone(post, { isAdmin, assignmentsById, examsById, students, submissions })}

      <!-- ZONE E: Heart Like Footer (#022) -->
      ${renderPostLikeFooter(post, isAdmin)}
    </article>
  `;
}

export function renderFeedList({
  posts = [],
  isAdmin = false,
  assignments = [],
  exams = [],
  students = [],
  submissions = [],
  limit = 0,
  emptyTitle = 'Chưa có bài viết nào',
  emptyText = '',
} = {}) {
  if (!posts.length) {
    return `
      <div class="card lab-empty-state">
        <div class="lab-empty-icon">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
          </svg>
        </div>
        <h3>${escapeHtml(emptyTitle)}</h3>
        ${emptyText ? `<p>${emptyText}</p>` : ''}
      </div>
    `;
  }
  const assignmentsById = new Map((assignments || []).map((a) => [a.id, a]));
  const examsById = new Map((exams || []).map((e) => [e.id, e]));
  const visiblePosts = limit > 0 && posts.length > limit ? posts.slice(0, limit) : posts;
  const remaining = Math.max(0, posts.length - visiblePosts.length);
  return `
    <div class="feed-stream">${visiblePosts
      .map((p) => renderFeedPostCard(p, { isAdmin, assignmentsById, examsById, students, submissions }))
      .join('')}</div>
    ${
      remaining > 0
        ? `
          <div class="list-load-more-wrap">
            <button type="button" class="btn btn-secondary list-load-more-btn" data-feed-load-more="1">
              Xem thêm bài viết (còn ${remaining} bài)
            </button>
          </div>
        `
        : ''
    }
  `;
}

export function bindFeedEvents(
  container,
  {
    uiHelpers,
    posts = [],
    isAdmin = false,
    onEdit,
    onDelete,
    onTogglePin,
    onManualCheck,
    onGotoAssignment,
    onViewSubs,
    onTakeAssignment,
    onReviewSubmission,
    onLoadMore,
  } = {}
) {
  const { openModal, closeModal, showToast } = uiHelpers;
  const reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Lite YouTube Facade: mount iframe ONLY when the user clicks Play
  container.querySelectorAll('[data-yt-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vid = btn.dataset.ytId;
      const title = btn.dataset.ytTitle || 'Video bài giảng';
      const frame = btn.parentElement;
      if (!vid || !frame) return;
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(vid)}?autoplay=1&rel=0`;
      iframe.title = title;
      iframe.frameBorder = '0';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      frame.innerHTML = '';
      frame.appendChild(iframe);
    });
  });

  if (typeof onLoadMore === 'function') {
    container.querySelector('[data-feed-load-more]')?.addEventListener('click', () => onLoadMore());
  }

  function rollCounterTo(rollEl, nextVal, up) {
    if (!rollEl || rollEl.children.length < 2) return;
    const ci = Number(rollEl.dataset.ci || '0') === 1 ? 1 : 0;
    const cur = rollEl.children[ci];
    const nxt = rollEl.children[1 - ci];
    if (cur.textContent === String(nextVal)) return;
    nxt.style.transition = 'none';
    nxt.textContent = String(nextVal);
    nxt.style.transform = `translateY(${up ? 100 : -100}%)`;
    nxt.style.opacity = '0';
    void nxt.offsetWidth;
    nxt.style.transition = '';
    nxt.style.transform = 'none';
    nxt.style.opacity = '1';
    cur.style.transform = `translateY(${up ? -100 : 100}%)`;
    cur.style.opacity = '0';
    rollEl.dataset.ci = String(1 - ci);
  }

  function syncAdminLikersButton(widget, count) {
    const likersBtn = widget.querySelector('[data-view-likers]');
    if (!likersBtn) return;
    likersBtn.classList.toggle('has-likers', count > 0);
    const chip = likersBtn.querySelector('.u022-who-chip');
    if (chip) chip.classList.toggle('hidden', count <= 0);
  }

  // Heart Like Button (#022)
  container.querySelectorAll('[data-like-widget]').forEach((widget) => {
    const postId = widget.dataset.likeWidget;
    const btn = widget.querySelector('[data-like-btn]');
    const roll = widget.querySelector('.u022-roll');
    const outline = widget.querySelector('.u022-o');
    if (!btn || !roll) return;
    let popTimer = 0;

    btn.addEventListener('click', async () => {
      if (widget.dataset.busy === '1') return;
      widget.dataset.busy = '1';

      const prevOn = widget.classList.contains('is-on');
      const prevCount = Math.max(0, Number(widget.dataset.likeCount) || 0);
      const nextOn = !prevOn;
      const nextCount = Math.max(0, prevCount + (nextOn ? 1 : -1));

      // Instant optimistic Lucian #022 animation
      widget.classList.toggle('is-on', nextOn);
      widget.dataset.likeCount = String(nextCount);
      btn.setAttribute('aria-pressed', String(nextOn));
      btn.setAttribute('aria-label', nextOn ? 'Bỏ thả tim bài viết' : 'Thả tim bài viết');
      btn.setAttribute('title', nextOn ? 'Bỏ thả tim' : 'Thả tim bài viết');
      if (outline) outline.style.stroke = nextOn ? 'transparent' : '';
      rollCounterTo(roll, nextCount, nextOn);
      syncAdminLikersButton(widget, nextCount);

      widget.classList.remove('is-pop');
      clearTimeout(popTimer);
      if (nextOn && !reducedMotion) {
        void widget.offsetWidth;
        widget.classList.add('is-pop');
        popTimer = setTimeout(() => widget.classList.remove('is-pop'), 900);
      }

      try {
        const res = await api.togglePostLike(postId);
        const srv = res?.post;
        if (srv) {
          const target = Array.isArray(posts) ? posts.find((p) => p.id === postId) : null;
          if (target) Object.assign(target, srv);

          const finalOn = Boolean(srv.likedByMe);
          const finalCount = Math.max(0, Number(srv.likeCount) || 0);
          widget.classList.toggle('is-on', finalOn);
          widget.dataset.likeCount = String(finalCount);
          btn.setAttribute('aria-pressed', String(finalOn));
          btn.setAttribute('aria-label', finalOn ? 'Bỏ thả tim bài viết' : 'Thả tim bài viết');
          btn.setAttribute('title', finalOn ? 'Bỏ thả tim' : 'Thả tim bài viết');
          if (outline) outline.style.stroke = finalOn ? 'transparent' : '';
          if (finalCount !== nextCount) {
            rollCounterTo(roll, finalCount, finalCount > nextCount);
          }
          syncAdminLikersButton(widget, finalCount);
        }
      } catch (err) {
        // Revert optimistic state on error
        widget.classList.toggle('is-on', prevOn);
        widget.dataset.likeCount = String(prevCount);
        btn.setAttribute('aria-pressed', String(prevOn));
        btn.setAttribute('aria-label', prevOn ? 'Bỏ thả tim bài viết' : 'Thả tim bài viết');
        btn.setAttribute('title', prevOn ? 'Bỏ thả tim' : 'Thả tim bài viết');
        if (outline) outline.style.stroke = prevOn ? 'transparent' : '';
        rollCounterTo(roll, prevCount, prevCount > nextCount);
        syncAdminLikersButton(widget, prevCount);
        showToast?.(err?.message || 'Không thể cập nhật lượt thả tim.', 'error');
      } finally {
        widget.dataset.busy = '0';
      }
    });
  });

  // Admin-only Likers Modal ("Những người đã thả tim")
  if (isAdmin) {
    container.querySelectorAll('[data-view-likers]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const postId = btn.dataset.viewLikers;
        const post = Array.isArray(posts) ? posts.find((p) => p.id === postId) : null;
        const likers = Array.isArray(post?.likedBy) ? post.likedBy : [];

        const bodyHtml =
          likers.length === 0
            ? `<div class="feed-likers-empty">Chưa có ai thả tim bài viết này.</div>`
            : `
              <div class="feed-likers-list">
                ${likers
                  .map((u) => {
                    const isAdm = u.role === 'admin';
                    const roleBadge = isAdm
                      ? `<span class="badge badge-p1">Giáo viên</span>`
                      : u.className
                        ? `<span class="badge badge-neutral">Lớp ${escapeHtml(u.className)}</span>`
                        : `<span class="badge badge-neutral">Học sinh</span>`;
                    const avSrc =
                      u.avatarUrl && u.avatarUrl.startsWith('/assets/avatars/') && !u.avatarUrl.includes('?')
                        ? `${u.avatarUrl}?v=20261124f`
                        : u.avatarUrl;
                    const avHtml = avSrc
                      ? `<img src="${escapeAttr(avSrc)}" alt="${escapeAttr(u.fullName)}" />`
                      : `<span>${escapeHtml(computeUserInitials(u.fullName || u.username))}</span>`;
                    return `
                      <div class="feed-liker-row">
                        <div class="feed-liker-av ${isAdm ? 'is-admin' : ''}">${avHtml}</div>
                        <div class="feed-liker-info">
                          <div class="feed-liker-name-row">
                            <strong>${escapeHtml(u.fullName || u.username)}</strong>
                            ${roleBadge}
                          </div>
                          <div class="feed-liker-sub">
                            @${escapeHtml(u.username)}${u.at ? ` · ${escapeHtml(formatDateTimeVN(u.at))}` : ''}
                          </div>
                        </div>
                        <span class="feed-liker-heart" aria-hidden="true">❤</span>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            `;

        openModal({
          title: `Những người đã thả tim (${likers.length})`,
          bodyHtml,
          footerHtml: `<button class="btn btn-primary" id="mCloseLikers">Đóng</button>`,
          onMount: (m) => m.querySelector('#mCloseLikers')?.addEventListener('click', closeModal),
        });
      });
    });
  }

  // Built-in fit-to-frame PDF.js viewer popup modal (crisp on iPhone/Android/Desktop + open in new tab)
  container.querySelectorAll('[data-view-pdf]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openPdfViewerModal(btn.dataset.viewPdf, btn.dataset.pdfTitle || 'Tài liệu PDF', uiHelpers);
    });
  });

  // Image lightbox popup
  container.querySelectorAll('[data-lightbox-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const src = btn.dataset.lightboxSrc;
      const title = btn.dataset.lightboxTitle || 'Xem hình ảnh';
      openModal({
        title,
        wide: true,
        bodyHtml: `<div style="text-align:center;"><img src="${escapeAttr(src)}" alt="${escapeAttr(title)}" style="max-width:100%; max-height:70vh; border-radius:10px;" /></div>`,
        footerHtml: `
          <a class="btn btn-secondary" href="${escapeAttr(src)}" target="_blank" rel="noopener noreferrer">Mở gốc ↗</a>
          <button class="btn btn-primary" id="mCloseLb">Đóng</button>
        `,
        onMount: (m) => m.querySelector('#mCloseLb').addEventListener('click', closeModal),
      });
    });
  });

  if (onTogglePin) {
    container.querySelectorAll('[data-pin-post]').forEach((btn) => {
      btn.addEventListener('click', () => onTogglePin(btn.dataset.pinPost));
    });
  }
  if (onEdit) {
    container.querySelectorAll('[data-edit-post]').forEach((btn) => {
      btn.addEventListener('click', () => onEdit(btn.dataset.editPost));
    });
  }
  if (onDelete) {
    container.querySelectorAll('[data-del-post]').forEach((btn) => {
      btn.addEventListener('click', () => onDelete(btn.dataset.delPost));
    });
  }
  if (onManualCheck) {
    container.querySelectorAll('[data-feed-manual-check]').forEach((btn) => {
      btn.addEventListener('click', () => onManualCheck(btn.dataset.feedManualCheck));
    });
  }
  if (onGotoAssignment) {
    container.querySelectorAll('[data-feed-goto-asg]').forEach((btn) => {
      btn.addEventListener('click', () => onGotoAssignment(btn.dataset.feedGotoAsg));
    });
  }
  if (onViewSubs) {
    container.querySelectorAll('[data-feed-view-subs]').forEach((btn) => {
      btn.addEventListener('click', () => onViewSubs(btn.dataset.feedViewSubs));
    });
  }
  if (onTakeAssignment) {
    container.querySelectorAll('[data-feed-take-asg]').forEach((btn) => {
      btn.addEventListener('click', () => onTakeAssignment(btn.dataset.feedTakeAsg));
    });
  }
  if (onReviewSubmission) {
    container.querySelectorAll('[data-feed-review-sub]').forEach((btn) => {
      btn.addEventListener('click', () => onReviewSubmission(btn.dataset.feedReviewSub));
    });
  }
}

/**
 * Rich Post Composer Modal for Teacher (supports YouTube embed, PDF/Word/Image uploads,
 * External Links, and Linked Assignment: Online Exam or External Link / Google Form)
 */
export async function openPostComposerModal({
  existing = null,
  linkedAssignment = null,
  classes = [],
  exams = [],
  uiHelpers,
  onSaved,
}) {
  const { showToast, openModal, closeModal } = uiHelpers;
  const [{ renderExamThemePickerHtml, bindExamThemePicker }, { mountAnimatedDropzone }] = await Promise.all([
    import('./exam-themes.js?v=20261221e'),
    import('./ux-dropzone.js?v=20261124z2'),
  ]);
  const attachments = existing ? structuredClone(existing.attachments || []) : [];
  const initTargetAll = existing ? Boolean(existing.targetAll) : true;
  const chosenClasses = new Set(existing?.targetClasses || []);
  let uploadingCount = 0;

  const initLinkAsg = Boolean(linkedAssignment);
  const initSubMode = linkedAssignment?.submissionMode === 'online' ? 'online' : 'external_link';
  const initAsgType = linkedAssignment?.assignmentType === 'test' ? 'test' : 'homework';
  const initExamId = linkedAssignment?.examId || exams[0]?.id || '';
  const initExam = exams.find((e) => e.id === initExamId) || exams[0] || null;
  const initTimed = initAsgType === 'test' ? true : Boolean(linkedAssignment?.timedMode);
  const initDuration = linkedAssignment?.durationMinutes || initExam?.durationMinutes || 45;
  const initOpenParts = linkedAssignment?.openAt ? splitIsoToVnDateTime(linkedAssignment.openAt) : defaultVnDateTime(0, '08:00');
  const initDueParts = linkedAssignment?.dueAt ? splitIsoToVnDateTime(linkedAssignment.dueAt) : defaultVnDateTime(5, '23:59');
  const initExtDueParts = linkedAssignment?.dueAt ? splitIsoToVnDateTime(linkedAssignment.dueAt) : { date: '', time: '23:59' };

  function renderAttachmentsList() {
    if (attachments.length === 0) {
      return `<div class="composer-att-empty">Chưa có tệp, video hoặc liên kết đính kèm nào.</div>`;
    }
    return attachments
      .map((att, idx) => {
        let badge = '';
        let label = '';
        let sub = '';
        if (att.type === 'youtube') {
          badge = `<span class="file-type-badge file-badge-yt">YT</span>`;
          label = att.title || `Video YouTube (${att.videoId})`;
          sub = `youtube.com/watch?v=${att.videoId}`;
        } else if (att.type === 'file') {
          const fm = getFileTypeMeta(att.fileName, att.mimeType);
          badge = `<span class="file-type-badge ${fm.cls}">${fm.label}</span>`;
          label = att.title || att.fileName;
          sub = att.size ? formatFileSize(att.size) : '';
        } else {
          badge = `<span class="file-type-badge file-badge-link">LINK</span>`;
          label = att.title || extractDomain(att.url);
          sub = att.url;
        }
        return `
          <div class="composer-att-item">
            ${badge}
            <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:3px;">
              <input
                type="text"
                class="input-control input-compact composer-att-title-inp"
                data-att-title-idx="${idx}"
                value="${escapeAttr(att.title || '')}"
                placeholder="${escapeAttr(label)}"
                title="Đặt tên hiển thị cho mục đính kèm"
              />
              ${sub ? `<div style="font-size:0.73rem; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; padding-left:2px;">${escapeHtml(sub)}</div>` : ''}
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-rm-att="${idx}" title="Gỡ bỏ">✕</button>
          </div>
        `;
      })
      .join('');
  }

  openModal({
    title: existing ? 'Chỉnh sửa bài viết lớp học' : 'Đăng bài giảng / tài liệu mới',
    wide: true,
    bodyHtml: `
      <div class="form-group">
        <label>Tiêu đề bài viết</label>
        <input id="postTitle" class="input-control" placeholder="VD: Bài giảng Khảo sát hàm số + Handout PDF" value="${escapeAttr(existing?.title || '')}" />
      </div>

      <div class="form-group">
        <label>Nội dung / Lời dặn học sinh (hỗ trợ công thức toán $...$)</label>
        <textarea id="postContent" class="input-control" rows="3" placeholder="Viết hướng dẫn xem video, làm bài tập handout...">${escapeHtml(existing?.content || '')}</textarea>
      </div>

      <!-- Attachment Tools -->
      <div class="composer-tools-box">
        <div class="composer-tools-head">
          <strong>Đính kèm tệp, video YouTube hoặc đường link</strong>
          <span style="font-size:0.76rem; color:var(--text-muted);">Tự động sắp xếp hiển thị gọn đẹp theo từng loại</span>
        </div>

        <!-- Animated Multi-File Upload Zone (Images, Video, Audio, PDF, Word, PPT, Excel, ZIP...) -->
        <div id="btnPickPostFiles"></div>

        <!-- Add YouTube -->
        <div class="composer-add-row" style="margin-top:10px;">
          <input id="inpYtUrl" class="input-control input-compact" placeholder="Dán link YouTube hoặc mã nhúng <iframe>..." style="flex:1.4;" />
          <input id="inpYtTitle" class="input-control input-compact" placeholder="Tên video" style="flex:1;" />
          <button type="button" class="btn btn-secondary btn-sm" id="btnAddYt">+ Video YouTube</button>
        </div>

        <!-- Add External Link -->
        <div class="composer-add-row" style="margin-top:8px;">
          <input id="inpLinkUrl" class="input-control input-compact" placeholder="Dán đường link web (https://...)" style="flex:1.4;" />
          <input id="inpLinkTitle" class="input-control input-compact" placeholder="Tên hiển thị" style="flex:1;" />
          <button type="button" class="btn btn-secondary btn-sm" id="btnAddLink">+ Đường link</button>
        </div>

        <div id="composerAttList" class="composer-att-list">
          ${renderAttachmentsList()}
        </div>
      </div>

      <!-- Linked Assignment / Test Config -->
      <div class="composer-asg-section">
        <label class="composer-asg-toggle">
          <input type="checkbox" id="postLinkAsgChk" ${initLinkAsg ? 'checked' : ''} />
          <div class="composer-asg-toggle-text">
            <strong>Đây là bài tập / bài kiểm tra</strong>
          </div>
        </label>

        <div id="postAsgFields" class="composer-asg-body ${initLinkAsg ? '' : 'hidden'}">
          <div class="asg-type-switch" id="postAsgModeSwitch" style="margin-bottom:12px;">
            <label class="asg-type-opt is-compact ${initSubMode === 'external_link' ? 'active' : ''}">
              <input type="radio" name="postAsgMode" value="external_link" ${initSubMode === 'external_link' ? 'checked' : ''} />
              <strong>Nộp qua link</strong>
            </label>
            <label class="asg-type-opt is-compact ${initSubMode === 'online' ? 'active' : ''}">
              <input type="radio" name="postAsgMode" value="online" ${initSubMode === 'online' ? 'checked' : ''} />
              <strong>Làm bài Online</strong>
            </label>
          </div>

          <div class="composer-asg-kind-row">
            <span class="composer-asg-kind-lbl">Phân loại:</span>
            <label class="checkbox-pill" style="margin:0;">
              <input type="radio" name="postAsgType" value="homework" ${initAsgType === 'homework' ? 'checked' : ''} />
              <span>Bài tập</span>
            </label>
            <label class="checkbox-pill" style="margin:0;">
              <input type="radio" name="postAsgType" value="test" ${initAsgType === 'test' ? 'checked' : ''} />
              <span>Bài kiểm tra</span>
            </label>
          </div>

          <!-- Mode A: External Link -->
          <div id="postAsgExtPane" class="${initSubMode === 'external_link' ? '' : 'hidden'}">
            <div class="form-group" style="margin-bottom:10px;">
              <label>Link nộp bài *</label>
              <input id="postAsgExtUrl" class="input-control" placeholder="https://docs.google.com/forms/d/e/..." value="${escapeAttr(linkedAssignment?.externalUrl || '')}" />
            </div>
            <div class="form-row-2">
              <div class="form-group" style="margin-bottom:10px;">
                <label>Nhãn nút nộp bài</label>
                <input id="postAsgExtLabel" class="input-control" placeholder="Nộp bài" value="${escapeAttr(linkedAssignment?.externalLabel || '')}" />
              </div>
              <div class="form-group" style="margin-bottom:10px;">
                <label>Hạn nộp (dd/mm/yyyy)</label>
                <div class="vn-datetime-pair">
                  <input id="postAsgExtDueDate" type="text" class="input-control" placeholder="dd/mm/yyyy" maxlength="10" value="${escapeAttr(initExtDueParts.date)}" />
                  <input id="postAsgExtDueTime" type="text" class="input-control vn-time-input" placeholder="HH:mm" maxlength="5" value="${escapeAttr(initExtDueParts.time || '23:59')}" />
                </div>
              </div>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label>Ghi chú nộp bài</label>
              <input id="postAsgExtNote" class="input-control" placeholder="VD: HS điền đầy đủ họ tên và nộp ảnh bài làm vào form trước 21h tối..." value="${escapeAttr(linkedAssignment?.submissionMode === 'external_link' ? linkedAssignment.note || '' : '')}" />
            </div>
          </div>

          <!-- Mode B: Online Exam from Exam Bank -->
          <div id="postAsgOnlinePane" class="${initSubMode === 'online' ? '' : 'hidden'}">
            ${
              exams.length === 0
                ? `<div class="composer-att-empty" style="color:var(--danger);">Chưa có đề thi nào trong Ngân hàng đề thi. Thầy hãy tạo đề trước hoặc chọn hình thức Nộp qua Link / Google Form.</div>`
                : `
                  <div class="form-group" style="margin-bottom:10px;">
                    <label>Chọn đề thi trong Ngân hàng đề *</label>
                    <select id="postAsgExamId" class="input-control">
                      ${exams
                        .map(
                          (e) =>
                            `<option value="${escapeAttr(e.id)}" ${e.id === initExamId ? 'selected' : ''}>[${escapeHtml(e.code)}] ${escapeHtml(e.title)}</option>`
                        )
                        .join('')}
                    </select>
                  </div>
                  <div class="form-row-2">
                    <div class="form-group" style="margin-bottom:10px;">
                      <label id="postAsgOpenLbl">${initAsgType === 'test' ? 'Thời gian mở đề (dd/mm/yyyy) *' : 'Thời gian mở đề'}</label>
                      <div class="vn-datetime-pair">
                        <input id="postAsgOpenDate" type="text" class="input-control" placeholder="dd/mm/yyyy" maxlength="10" value="${escapeAttr(linkedAssignment?.openAt || initAsgType === 'test' ? initOpenParts.date : '')}" />
                        <input id="postAsgOpenTime" type="text" class="input-control vn-time-input" placeholder="HH:mm" maxlength="5" value="${escapeAttr(linkedAssignment?.openAt || initAsgType === 'test' ? initOpenParts.time : '08:00')}" />
                      </div>
                    </div>
                    <div class="form-group" style="margin-bottom:10px;">
                      <label id="postAsgDueLbl">${initAsgType === 'test' ? 'Thời gian đóng đề / nộp bài *' : 'Hạn nộp bài tập'}</label>
                      <div class="vn-datetime-pair">
                        <input id="postAsgDueDate" type="text" class="input-control" placeholder="dd/mm/yyyy" maxlength="10" value="${escapeAttr(linkedAssignment ? (linkedAssignment.dueAt ? initDueParts.date : '') : initDueParts.date)}" />
                        <input id="postAsgDueTime" type="text" class="input-control vn-time-input" placeholder="HH:mm" maxlength="5" value="${escapeAttr(initDueParts.time || '23:59')}" />
                      </div>
                    </div>
                  </div>
                  <div style="display:flex; flex-wrap:wrap; align-items:center; gap:14px; margin-bottom:10px;">
                    <label class="checkbox-pill" style="margin:0;">
                      <input type="checkbox" id="postAsgTimed" ${initTimed ? 'checked' : ''} ${initAsgType === 'test' ? 'disabled' : ''} />
                      <span>Tính thời gian làm bài</span>
                    </label>
                    <div id="postAsgDurWrap" class="asg-duration-inline ${initTimed ? '' : 'hidden'}">
                      <span>Làm trong</span>
                      <input id="postAsgDuration" type="number" min="1" max="300" class="input-control input-compact" style="width:76px; text-align:center;" value="${initDuration}" />
                      <span>phút</span>
                    </div>
                    <label class="checkbox-pill" style="margin:0;">
                      <input type="checkbox" id="postAsgShuffle" ${linkedAssignment?.shuffle ? 'checked' : ''} />
                      <span>Trộn câu hỏi</span>
                    </label>
                  </div>
                  <div class="form-group" style="margin-bottom:10px;">
                    <label>Họa tiết trang trí khi HS làm bài</label>
                    ${renderExamThemePickerHtml({ inputName: 'postAsgDecorTheme', selectedTheme: linkedAssignment?.decorTheme || '' })}
                  </div>
                  <div class="form-group" style="margin-bottom:10px;">
                    <label>File đề PDF đính kèm</label>
                    <div class="asg-pdf-picker">
                      <input type="file" id="postAsgPdfInput" accept="application/pdf,.pdf" class="hidden" />
                      <button type="button" class="btn btn-secondary btn-sm" id="btnPickPostAsgPdf">Chọn file PDF</button>
                      <div id="postAsgPdfWrap" class="asg-pdf-chip-wrap"></div>
                    </div>
                  </div>
                  <div class="form-group" style="margin-bottom:0;">
                    <label>Ghi chú cho bài thi</label>
                    <input id="postAsgOnlineNote" class="input-control" placeholder="VD: Làm nghiêm túc, nộp đúng hạn..." value="${escapeAttr(linkedAssignment?.submissionMode !== 'external_link' ? linkedAssignment?.note || '' : '')}" />
                  </div>
                `
            }
          </div>
          <div class="composer-asg-hint">
            Đối tượng học sinh nhận bài tập tự động đồng bộ theo lớp thầy chọn bên dưới.
          </div>
        </div>
      </div>

      <!-- Target Audience & Pin -->
      <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; margin-top:14px; padding-top:12px; border-top:1px solid var(--border);">
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:10px;">
          <label class="checkbox-pill" style="margin:0;">
            <input type="checkbox" id="postTargetAll" ${initTargetAll ? 'checked' : ''} />
            <span>Tất cả lớp</span>
          </label>
          <div id="postClassPicks" style="display:flex; gap:6px; flex-wrap:wrap; ${initTargetAll ? 'opacity:0.4; pointer-events:none;' : ''}">
            ${classes
              .map(
                (c) => `
              <label class="checkbox-pill" style="margin:0;">
                <input type="checkbox" class="post-cls-chk" value="${escapeAttr(c)}" ${chosenClasses.has(c) ? 'checked' : ''} />
                <span>Lớp ${escapeHtml(c)}</span>
              </label>
            `
              )
              .join('')}
          </div>
        </div>
        <label class="checkbox-pill" style="margin:0;">
          <input type="checkbox" id="postPinned" ${existing?.pinned ? 'checked' : ''} />
          <span>Ghim lên đầu</span>
        </label>
      </div>

      ${
        !existing
          ? `
            <div class="ntf-hook-box">
              <div class="ntf-hook-head">
                <label class="ntf-inline-check">
                  <input type="checkbox" id="postNotifyEnabled" checked />
                  <span><strong>Gửi thông báo tới học sinh</strong> khi đăng bài viết này</span>
                </label>
              </div>
              <div class="ntf-hook-body" id="postNotifyBody">
                <div class="ntf-hook-modes">
                  <label class="ntf-hook-pill is-selected"><input type="radio" name="postNotifMode" value="now" checked /><span>Push ngay khi đăng</span></label>
                  <label class="ntf-hook-pill"><input type="radio" name="postNotifMode" value="schedule" /><span>Hẹn giờ gửi</span></label>
                  <label class="ntf-hook-pill"><input type="radio" name="postNotifMode" value="draft" /><span>Lưu nháp (tự Push sau)</span></label>
                </div>
                <div class="vn-datetime-pair hidden" id="postNotifCustomTime" style="margin-top:8px;">
                  <input id="postNotifDate" type="text" class="input-control" placeholder="dd/mm/yyyy" maxlength="10" value="${escapeAttr(defaultVnDateTime(0, '19:00').date)}" />
                  <input id="postNotifTime" type="text" class="input-control vn-time-input" placeholder="HH:mm" maxlength="5" value="19:00" />
                </div>
              </div>
            </div>
          `
          : ''
      }
    `,
    footerHtml: `
      <button class="btn btn-secondary" id="mCancelPost">Hủy</button>
      <button class="btn btn-primary" id="mSavePost">${existing ? 'Lưu bài viết' : 'Đăng bài ngay'}</button>
    `,
    onMount: (m) => {
      const attListEl = m.querySelector('#composerAttList');
      const saveBtn = m.querySelector('#mSavePost');

      const postNtfChk = m.querySelector('#postNotifyEnabled');
      const postNtfBody = m.querySelector('#postNotifyBody');
      const postNtfCustom = m.querySelector('#postNotifCustomTime');
      postNtfChk?.addEventListener('change', () => {
        postNtfBody?.classList.toggle('hidden', !postNtfChk.checked);
      });
      m.querySelectorAll('input[name="postNotifMode"]').forEach((r) => {
        r.addEventListener('change', () => {
          const val = m.querySelector('input[name="postNotifMode"]:checked')?.value || 'now';
          m.querySelectorAll('#postNotifyBody .ntf-hook-pill').forEach((lbl) => {
            lbl.classList.toggle('is-selected', lbl.querySelector('input')?.value === val);
          });
          postNtfCustom?.classList.toggle('hidden', val !== 'schedule');
        });
      });

      function syncAttDom() {
        attListEl.innerHTML = renderAttachmentsList();
        attListEl.querySelectorAll('[data-att-title-idx]').forEach((inp) => {
          inp.addEventListener('input', () => {
            const i = Number(inp.dataset.attTitleIdx);
            if (attachments[i]) attachments[i].title = inp.value;
          });
        });
        attListEl.querySelectorAll('[data-rm-att]').forEach((btn) => {
          btn.addEventListener('click', () => {
            attachments.splice(Number(btn.dataset.rmAtt), 1);
            syncAttDom();
          });
        });
      }
      syncAttDom();

      // Linked Assignment Toggle & Mode Switching
      const linkAsgChk = m.querySelector('#postLinkAsgChk');
      const asgFields = m.querySelector('#postAsgFields');
      const extPane = m.querySelector('#postAsgExtPane');
      const onlinePane = m.querySelector('#postAsgOnlinePane');
      const modeRadios = m.querySelectorAll('input[name="postAsgMode"]');
      const typeRadios = m.querySelectorAll('input[name="postAsgType"]');
      const onlineTimedChk = m.querySelector('#postAsgTimed');
      const onlineDurWrap = m.querySelector('#postAsgDurWrap');
      const onlineExamSel = m.querySelector('#postAsgExamId');
      const onlineDurInp = m.querySelector('#postAsgDuration');

      const getSelectedSubMode = () =>
        m.querySelector('input[name="postAsgMode"]:checked')?.value || 'external_link';
      const getSelectedAsgType = () =>
        m.querySelector('input[name="postAsgType"]:checked')?.value || 'homework';

      linkAsgChk.addEventListener('change', () => {
        asgFields.classList.toggle('hidden', !linkAsgChk.checked);
      });

      modeRadios.forEach((r) => {
        r.addEventListener('change', () => {
          const mode = getSelectedSubMode();
          m.querySelectorAll('#postAsgModeSwitch .asg-type-opt').forEach((lbl) => {
            lbl.classList.toggle('active', lbl.querySelector('input')?.value === mode);
          });
          extPane.classList.toggle('hidden', mode !== 'external_link');
          onlinePane.classList.toggle('hidden', mode !== 'online');
        });
      });

      typeRadios.forEach((r) => {
        r.addEventListener('change', () => {
          const isTest = getSelectedAsgType() === 'test';
          const openLbl = m.querySelector('#postAsgOpenLbl');
          const dueLbl = m.querySelector('#postAsgDueLbl');
          if (openLbl) openLbl.textContent = isTest ? 'Thời gian mở đề (dd/mm/yyyy) *' : 'Thời gian mở đề';
          if (dueLbl) dueLbl.textContent = isTest ? 'Thời gian đóng đề / nộp bài *' : 'Hạn nộp bài tập';
          if (onlineTimedChk && onlineDurWrap) {
            if (isTest) {
              onlineTimedChk.checked = true;
              onlineTimedChk.disabled = true;
              onlineDurWrap.classList.remove('hidden');
            } else {
              onlineTimedChk.disabled = false;
            }
          }
          if (isTest) {
            const openDateInp = m.querySelector('#postAsgOpenDate');
            if (openDateInp && !openDateInp.value.trim()) {
              const defOpen = defaultVnDateTime(0, '08:00');
              openDateInp.value = defOpen.date;
            }
          }
        });
      });

      if (onlineTimedChk && onlineDurWrap) {
        onlineTimedChk.addEventListener('change', () => {
          onlineDurWrap.classList.toggle('hidden', !onlineTimedChk.checked);
        });
      }
      bindExamThemePicker(m, 'postAsgDecorTheme');

      let postAsgPdf = linkedAssignment?.pdfAttachment?.url ? { ...linkedAssignment.pdfAttachment } : null;
      const postPdfInp = m.querySelector('#postAsgPdfInput');
      const postPdfBtn = m.querySelector('#btnPickPostAsgPdf');
      const postPdfWrap = m.querySelector('#postAsgPdfWrap');
      const renderPostAsgPdfChip = () => {
        if (!postPdfWrap) return;
        if (!postAsgPdf) {
          postPdfWrap.innerHTML = `<span class="asg-pdf-empty">Chưa gắn file PDF</span>`;
          return;
        }
        const kb = postAsgPdf.size ? `${Math.max(1, Math.round(postAsgPdf.size / 1024))} KB` : '';
        postPdfWrap.innerHTML = `
          <span class="asg-pdf-selected">
            <a href="${escapeAttr(postAsgPdf.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(postAsgPdf.name || 'de-bai.pdf')}</a>
            ${kb ? `<small>(${kb})</small>` : ''}
            <button type="button" class="asg-pdf-rm" id="btnRemovePostAsgPdf" aria-label="Gỡ file PDF">×</button>
          </span>
        `;
        postPdfWrap.querySelector('#btnRemovePostAsgPdf')?.addEventListener('click', () => {
          postAsgPdf = null;
          renderPostAsgPdfChip();
        });
      };
      renderPostAsgPdfChip();
      postPdfBtn?.addEventListener('click', () => postPdfInp?.click());
      postPdfInp?.addEventListener('change', async () => {
        const f = postPdfInp.files?.[0];
        postPdfInp.value = '';
        if (!f) return;
        if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') {
          showToast('Vui lòng chọn tệp định dạng PDF (.pdf).', 'error');
          return;
        }
        if (f.size > 20 * 1024 * 1024) {
          showToast('File PDF vượt quá giới hạn 20MB.', 'error');
          return;
        }
        const origTxt = postPdfBtn.textContent;
        postPdfBtn.disabled = true;
        postPdfBtn.textContent = 'Đang tải PDF...';
        try {
          const b64 = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => {
              const s = String(r.result || '');
              const idx = s.indexOf(',');
              resolve(idx >= 0 ? s.slice(idx + 1) : s);
            };
            r.onerror = () => reject(new Error('Không đọc được file PDF.'));
            r.readAsDataURL(f);
          });
          const res = await api.uploadFile({
            name: f.name,
            mime: f.type || 'application/pdf',
            size: f.size,
            base64Data: b64,
          });
          const uploaded = res?.file;
          if (uploaded?.url) {
            postAsgPdf = {
              fileId: uploaded.id || '',
              name: uploaded.name || f.name,
              size: uploaded.size || f.size,
              url: uploaded.url,
            };
            renderPostAsgPdfChip();
            showToast(`Đã đính kèm file "${postAsgPdf.name}"!`, 'success');
          }
        } catch (err) {
          showToast(err?.message || 'Không thể tải file PDF lên.', 'error');
        } finally {
          postPdfBtn.disabled = false;
          postPdfBtn.textContent = origTxt;
        }
      });

      if (onlineExamSel && onlineDurInp) {
        onlineExamSel.addEventListener('change', () => {
          const ex = exams.find((e) => e.id === onlineExamSel.value);
          if (ex && ex.durationMinutes) onlineDurInp.value = ex.durationMinutes;
        });
      }

      // Add YouTube
      m.querySelector('#btnAddYt').addEventListener('click', () => {
        const rawUrl = m.querySelector('#inpYtUrl').value.trim();
        const title = m.querySelector('#inpYtTitle').value.trim();
        const vid = extractYouTubeId(rawUrl);
        if (!vid) {
          showToast('Link YouTube không hợp lệ. Thầy dán link dạng youtube.com/watch?v=... hoặc youtu.be/... hoặc mã <iframe>.', 'error');
          return;
        }
        attachments.push({ type: 'youtube', videoId: vid, title });
        m.querySelector('#inpYtUrl').value = '';
        m.querySelector('#inpYtTitle').value = '';
        syncAttDom();
      });

      // Add External Link
      m.querySelector('#btnAddLink').addEventListener('click', () => {
        let url = m.querySelector('#inpLinkUrl').value.trim();
        const title = m.querySelector('#inpLinkTitle').value.trim();
        if (!url) {
          showToast('Vui lòng nhập đường link.', 'error');
          return;
        }
        if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
        // If teacher pasted a YouTube URL into link box by habit, auto-upgrade to embedded video!
        const ytId = extractYouTubeId(url);
        if (ytId) {
          attachments.push({ type: 'youtube', videoId: ytId, title });
        } else {
          attachments.push({ type: 'link', url, title });
        }
        m.querySelector('#inpLinkUrl').value = '';
        m.querySelector('#inpLinkTitle').value = '';
        syncAttDom();
      });

      // Upload Files (Images, Video, Audio, PDF, Word, PPT, Excel, ZIP...) with #432 animated dropzone
      const MAX_FILE_BYTES = 20 * 1024 * 1024;
      mountAnimatedDropzone(m.querySelector('#btnPickPostFiles'), {
        inputId: 'inpPostFiles',
        accept: 'image/*,video/*,audio/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.rtf,.odt,.ods,.odp,.html,.htm,.zip,.rar,.7z',
        multiple: true,
        compact: true,
        idleTitle: 'Kéo thả tệp đính kèm vào đây',
        dragTitle: 'Thả tệp để tải lên bài viết',
        subNote: 'chọn nhiều tệp · tối đa 20 MB/tệp',
        hintText: 'Ảnh, Video (MP4/WebM/MOV), Âm thanh (MP3), PDF, Word, PowerPoint, Excel, ZIP...',
        maxBytes: MAX_FILE_BYTES,
        onProcessFiles: async (files) => {
          uploadingCount += files.length;
          saveBtn.disabled = true;
          const uploaded = [];
          try {
            for (const f of files) {
              if (f.size > MAX_FILE_BYTES) {
                const isVid = getFileTypeMeta(f.name, f.type).kind === 'video';
                throw new Error(
                  isVid
                    ? `Tệp vượt quá 20 MB (${formatFileSize(f.size)}). Với video dung lượng lớn, thầy nên up lên YouTube (Không công khai) rồi dán link để không tốn bộ nhớ Supabase.`
                    : `Tệp vượt quá giới hạn 20 MB (${formatFileSize(f.size)}).`
                );
              }
              const b64 = await fileToBase64(f);
              const res = await api.uploadFile({
                fileName: f.name,
                mimeType: f.type || 'application/octet-stream',
                base64Data: b64,
              });
              const meta = res.file;
              uploaded.push({
                type: 'file',
                fileId: meta.id,
                fileName: meta.fileName,
                mimeType: meta.mimeType,
                size: meta.size,
                url: meta.url,
                title: meta.fileName,
              });
            }
            return uploaded;
          } finally {
            uploadingCount = Math.max(0, uploadingCount - files.length);
            saveBtn.disabled = uploadingCount > 0;
          }
        },
        onComplete: (uploaded) => {
          if (Array.isArray(uploaded) && uploaded.length) {
            attachments.push(...uploaded);
            syncAttDom();
          }
        },
        onError: (err) => {
          showToast(err?.message || 'Lỗi tải tệp lên.', 'error');
        },
      });

      // Target class toggle
      const targetAllChk = m.querySelector('#postTargetAll');
      const clsWrap = m.querySelector('#postClassPicks');
      targetAllChk.addEventListener('change', () => {
        clsWrap.style.opacity = targetAllChk.checked ? '0.4' : '1';
        clsWrap.style.pointerEvents = targetAllChk.checked ? 'none' : 'auto';
      });

      m.querySelector('#mCancelPost').addEventListener('click', closeModal);
      saveBtn.addEventListener('click', async () => {
        // Auto-commit any pending YouTube or Link typed in input boxes if teacher forgot to click '+'
        const pendingYt = m.querySelector('#inpYtUrl').value.trim();
        if (pendingYt) {
          const vid = extractYouTubeId(pendingYt);
          if (vid) {
            attachments.push({ type: 'youtube', videoId: vid, title: m.querySelector('#inpYtTitle').value.trim() });
            m.querySelector('#inpYtUrl').value = '';
            m.querySelector('#inpYtTitle').value = '';
          }
        }
        let pendingLk = m.querySelector('#inpLinkUrl').value.trim();
        if (pendingLk) {
          if (!/^https?:\/\//i.test(pendingLk)) pendingLk = 'https://' + pendingLk;
          const ytId = extractYouTubeId(pendingLk);
          const lkTitle = m.querySelector('#inpLinkTitle').value.trim();
          if (ytId) attachments.push({ type: 'youtube', videoId: ytId, title: lkTitle });
          else attachments.push({ type: 'link', url: pendingLk, title: lkTitle });
          m.querySelector('#inpLinkUrl').value = '';
          m.querySelector('#inpLinkTitle').value = '';
        }

        const targetAll = targetAllChk.checked;
        const targetClasses = Array.from(m.querySelectorAll('.post-cls-chk:checked')).map((c) => c.value);
        if (!targetAll && targetClasses.length === 0) {
          showToast('Vui lòng chọn ít nhất 1 lớp hoặc chọn "Tất cả lớp".', 'error');
          return;
        }

        let assignmentConfig = { enabled: false };
        if (linkAsgChk.checked) {
          const submissionMode = getSelectedSubMode();
          const assignmentType = getSelectedAsgType();
          if (submissionMode === 'external_link') {
            const extUrl = m.querySelector('#postAsgExtUrl').value.trim();
            if (!extUrl) {
              showToast('Vui lòng dán đường link nộp bài (VD: link Google Form).', 'error');
              return;
            }
            const extDueDateStr = m.querySelector('#postAsgExtDueDate').value.trim();
            const extDueTimeStr = m.querySelector('#postAsgExtDueTime').value.trim() || '23:59';
            let dueAt = '';
            if (extDueDateStr) {
              try {
                dueAt = parseVnDateTimeToIso(extDueDateStr, extDueTimeStr, 'Hạn nộp bài tập');
              } catch (err) {
                showToast(err.message, 'error');
                return;
              }
            }
            assignmentConfig = {
              enabled: true,
              submissionMode: 'external_link',
              assignmentType,
              externalUrl: extUrl,
              externalLabel: m.querySelector('#postAsgExtLabel').value.trim(),
              dueAt,
              note: m.querySelector('#postAsgExtNote').value.trim(),
            };
          } else {
            if (!onlineExamSel || !onlineExamSel.value) {
              showToast('Vui lòng chọn đề thi từ Ngân hàng đề thi.', 'error');
              return;
            }
            const openDateStr = m.querySelector('#postAsgOpenDate').value.trim();
            const openTimeStr = m.querySelector('#postAsgOpenTime').value.trim() || '08:00';
            const dueDateStr = m.querySelector('#postAsgDueDate').value.trim();
            const dueTimeStr = m.querySelector('#postAsgDueTime').value.trim() || '23:59';

            let openAt = '';
            let dueAt = '';
            try {
              if (assignmentType === 'test' && !openDateStr) {
                throw new Error('Bài kiểm tra bắt buộc phải nhập Thời gian mở đề (dd/mm/yyyy).');
              }
              if (openDateStr) {
                openAt = parseVnDateTimeToIso(openDateStr, openTimeStr, 'Thời gian mở đề');
              }
              if (assignmentType === 'test' && !dueDateStr) {
                throw new Error('Bài kiểm tra bắt buộc phải nhập thời gian đóng đề / nộp bài (dd/mm/yyyy).');
              }
              if (dueDateStr) {
                dueAt = parseVnDateTimeToIso(dueDateStr, dueTimeStr, 'Hạn nộp bài tập');
              }
              if (openAt && dueAt && new Date(dueAt) <= new Date(openAt)) {
                throw new Error('Thời gian nộp bài phải sau thời gian mở đề.');
              }
            } catch (err) {
              showToast(err.message, 'error');
              return;
            }
            const timedMode = assignmentType === 'test' ? true : Boolean(onlineTimedChk?.checked);
            const durationMinutes = Math.max(1, Number(onlineDurInp?.value) || 45);
            assignmentConfig = {
              enabled: true,
              submissionMode: 'online',
              assignmentType,
              examId: onlineExamSel.value,
              openAt,
              dueAt,
              timedMode,
              durationMinutes,
              shuffle: Boolean(m.querySelector('#postAsgShuffle')?.checked),
              decorTheme: m.querySelector('input[name="postAsgDecorTheme"]:checked')?.value || '',
              pdfAttachment: postAsgPdf,
              note: m.querySelector('#postAsgOnlineNote')?.value.trim() || '',
            };
          }
        }

        let notifyConfig = null;
        if (!existing && postNtfChk?.checked) {
          const nMode = m.querySelector('input[name="postNotifMode"]:checked')?.value || 'now';
          if (nMode === 'schedule') {
            const sIso = parseVnDateTimeToIso(
              m.querySelector('#postNotifDate')?.value.trim() || '',
              m.querySelector('#postNotifTime')?.value.trim() || ''
            );
            if (!sIso) {
              showToast('Ngày/giờ hẹn gửi thông báo chưa hợp lệ.', 'error');
              return;
            }
            notifyConfig = { enabled: true, sendMode: 'schedule', scheduledAt: sIso };
          } else {
            notifyConfig = { enabled: true, sendMode: nMode };
          }
        }

        const payload = {
          title: m.querySelector('#postTitle').value.trim(),
          content: m.querySelector('#postContent').value.trim(),
          targetAll,
          targetClasses,
          pinned: m.querySelector('#postPinned').checked,
          attachments,
          assignmentConfig,
          notifyConfig,
        };
        if (!payload.title && !payload.content && payload.attachments.length === 0 && !assignmentConfig.enabled) {
          showToast('Vui lòng nhập nội dung hoặc đính kèm ít nhất 1 video / tài liệu.', 'error');
          return;
        }
        try {
          if (existing) {
            await api.updatePost(existing.id, payload);
            showToast(
              assignmentConfig.enabled
                ? 'Đã cập nhật bài viết & đồng bộ sang tab Bài tập!'
                : 'Đã cập nhật bài viết!',
              'success'
            );
          } else {
            await api.createPost(payload);
            showToast(
              assignmentConfig.enabled
                ? 'Đã đăng bài & liên kết sang tab Bài tập!'
                : 'Đã đăng bài lên bảng tin lớp học!',
              'success'
            );
          }
          closeModal();
          await onSaved?.();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    },
  });
}
