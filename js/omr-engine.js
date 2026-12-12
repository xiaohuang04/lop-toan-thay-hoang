import { OMR_TEMPLATES, cloneStructure, gradeOmrSheet, normalizeShortAnswer, normalizeTfString } from './omr-templates.js?v=20261211a';

const WARP_SPAN_W = 616;
const WARP_PAD_X = 52;
const WARP_PAD_Y = 50;

function getWarpDims(tpl) {
  const spanW = WARP_SPAN_W;
  const spanH = Math.round(spanW * (tpl?.aspect || 1.47733));
  return {
    spanW,
    spanH,
    padX: WARP_PAD_X,
    padY: WARP_PAD_Y,
    outW: spanW + WARP_PAD_X * 2,
    outH: spanH + WARP_PAD_Y * 2,
  };
}

// =========================================================
// 1. FAST 4-CORNER FIDUCIAL SQUARE DETECTOR (INTEGRAL IMAGE + BFS)
// =========================================================
let _detScratchCanvas = null;
let _detScratchCtx = null;

export function detectFourCornersFromCanvas(srcCanvas) {
  const srcW = srcCanvas.width;
  const srcH = srcCanvas.height;
  if (srcW < 120 || srcH < 120) return null;

  const targetW = Math.min(360, srcW);
  const scale = targetW / srcW;
  const w = Math.max(120, Math.round(srcW * scale));
  const h = Math.max(120, Math.round(srcH * scale));

  if (!_detScratchCanvas) {
    _detScratchCanvas = document.createElement('canvas');
    _detScratchCtx = _detScratchCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (_detScratchCanvas.width !== w || _detScratchCanvas.height !== h) {
    _detScratchCanvas.width = w;
    _detScratchCanvas.height = h;
  }
  _detScratchCtx.drawImage(srcCanvas, 0, 0, w, h);
  const img = _detScratchCtx.getImageData(0, 0, w, h).data;

  // Grayscale + 2D integral image (Int32Array is 2x faster than Float64Array)
  const gray = new Uint8Array(w * h);
  const stride = w + 1;
  const integ = new Int32Array(stride * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const rowOff = y * w;
    const iRow = (y + 1) * stride;
    const prevIRow = y * stride;
    for (let x = 0; x < w; x++) {
      const idx = (rowOff + x) << 2;
      const g = (img[idx] * 77 + img[idx + 1] * 150 + img[idx + 2] * 29) >> 8;
      gray[rowOff + x] = g;
      rowSum += g;
      integ[iRow + x + 1] = integ[prevIRow + x + 1] + rowSum;
    }
  }

  function rectMean(x1, y1, x2, y2) {
    const ax = x1 < 0 ? 0 : x1 > w ? w : x1 | 0;
    const ay = y1 < 0 ? 0 : y1 > h ? h : y1 | 0;
    let bx = x2 < 0 ? 0 : x2 > w ? w : x2 | 0;
    let by = y2 < 0 ? 0 : y2 > h ? h : y2 | 0;
    if (bx <= ax) bx = Math.min(w, ax + 1);
    if (by <= ay) by = Math.min(h, ay + 1);
    const area = (bx - ax) * (by - ay);
    if (area <= 0) return 255;
    const sum = integ[by * stride + bx] - integ[ay * stride + bx] - integ[by * stride + ax] + integ[ay * stride + ax];
    return sum / area;
  }

  // Adaptive dark binary mask — compute ONLY inside the 4 corner bands (skips middle bands!)
  const mask = new Uint8Array(w * h);
  const halfWin = Math.max(10, Math.round(w * 0.04));
  const yTopEnd = Math.ceil(h * 0.46);
  const yBotStart = Math.floor(h * 0.54);
  const xLeftEnd = Math.ceil(w * 0.47);
  const xRightStart = Math.floor(w * 0.53);

  const fillMaskRect = (rx1, ry1, rx2, ry2) => {
    for (let y = ry1; y < ry2; y++) {
      const rowOff = y * w;
      const ay = y - halfWin < 0 ? 0 : y - halfWin;
      const by = y + halfWin + 1 > h ? h : y + halfWin + 1;
      const iAy = ay * stride;
      const iBy = by * stride;
      const dh = by - ay;
      for (let x = rx1; x < rx2; x++) {
        const g = gray[rowOff + x];
        if (g >= 145) continue;
        const ax = x - halfWin < 0 ? 0 : x - halfWin;
        const bx = x + halfWin + 1 > w ? w : x + halfWin + 1;
        const sum = integ[iBy + bx] - integ[iAy + bx] - integ[iBy + ax] + integ[iAy + ax];
        const local = sum / ((bx - ax) * dh);
        if (g < local - 24) {
          mask[rowOff + x] = 1;
        }
      }
    }
  };
  fillMaskRect(0, 0, xLeftEnd, yTopEnd);
  fillMaskRect(xRightStart, 0, w, yTopEnd);
  fillMaskRect(0, yBotStart, xLeftEnd, h);
  fillMaskRect(xRightStart, yBotStart, w, h);

  // Search connected dark blobs in the 4 outer corner zones
  const visited = new Uint8Array(w * h);
  const minSide = Math.max(4, w * 0.013);
  const maxSide = Math.max(22, w * 0.085);
  const qx = new Int32Array(w * h);
  const qy = new Int32Array(w * h);

  function findCandidatesInZone(zx1, zy1, zx2, zy2, cornerX, cornerY) {
    const cands = [];
    const xStart = Math.max(1, Math.floor(zx1));
    const yStart = Math.max(1, Math.floor(zy1));
    const xEnd = Math.min(w - 2, Math.ceil(zx2));
    const yEnd = Math.min(h - 2, Math.ceil(zy2));

    for (let sy = yStart; sy < yEnd; sy++) {
      for (let sx = xStart; sx < xEnd; sx++) {
        const startPos = sy * w + sx;
        if (!mask[startPos] || visited[startPos]) continue;

        let head = 0;
        let tail = 0;
        qx[tail] = sx;
        qy[tail] = sy;
        tail++;
        visited[startPos] = 1;

        let minX = sx, maxX = sx, minY = sy, maxY = sy;
        let sumX = 0, sumY = 0, count = 0;
        let graySum = 0;

        while (head < tail) {
          const cx = qx[head];
          const cy = qy[head];
          head++;
          count++;
          sumX += cx;
          sumY += cy;
          graySum += gray[cy * w + cx];
          if (cx < minX) minX = cx;
          if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy;
          if (cy > maxY) maxY = cy;

          if (count > maxSide * maxSide * 2.5) continue;

          // 4-neighbors
          const nbs = [
            [cx - 1, cy],
            [cx + 1, cy],
            [cx, cy - 1],
            [cx, cy + 1],
          ];
          for (let k = 0; k < 4; k++) {
            const nx = nbs[k][0];
            const ny = nbs[k][1];
            if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
            const npos = ny * w + nx;
            if (mask[npos] && !visited[npos]) {
              visited[npos] = 1;
              qx[tail] = nx;
              qy[tail] = ny;
              tail++;
            }
          }
        }

        const bw = maxX - minX + 1;
        const bh = maxY - minY + 1;
        if (bw < minSide || bh < minSide || bw > maxSide || bh > maxSide) continue;
        const aspect = bw / bh;
        if (aspect < 0.65 || aspect > 1.54) continue;
        const fillRatio = count / (bw * bh);
        if (fillRatio < 0.62) continue;

        const innerMean = graySum / count;
        const pad = Math.max(3, Math.round(Math.max(bw, bh) * 0.45));
        const outerTotal = rectMean(minX - pad, minY - pad, maxX + pad + 1, maxY + pad + 1);
        const outerArea = (bw + pad * 2) * (bh + pad * 2);
        const ringMean = (outerTotal * outerArea - innerMean * count) / Math.max(1, outerArea - count);
        const contrast = ringMean - innerMean;
        if (contrast < 30) continue;

        const centX = sumX / count;
        const centY = sumY / count;
        const distCorner = Math.hypot((centX - cornerX) / w, (centY - cornerY) / h);
        const squareness = 1 - Math.abs(1 - aspect);
        // Prefer solid dark, high-contrast squares surrounded by bright paper
        const paperBonus = ringMean >= 120 ? 1.25 : ringMean >= 95 ? 1.0 : 0.6;
        const sizeBonus = Math.min(1.5, Math.sqrt(bw * bh) / 10);
        const score = (contrast * fillRatio * squareness * sizeBonus * paperBonus) / (0.32 + distCorner);
        cands.push({ x: centX, y: centY, bw, bh, area: count, fillRatio, contrast, score });
      }
    }
    cands.sort((a, b) => b.score - a.score);
    return cands.slice(0, 8);
  }

  const tlList = findCandidatesInZone(0, 0, w * 0.46, h * 0.45, 0, 0);
  const trList = findCandidatesInZone(w * 0.54, 0, w, h * 0.45, w, 0);
  const blList = findCandidatesInZone(0, h * 0.55, w * 0.46, h, 0, h);
  const brList = findCandidatesInZone(w * 0.54, h * 0.55, w, h, w, h);

  if (!tlList.length || !trList.length || !blList.length || !brList.length) {
    return null;
  }

  // Pick the best geometrically consistent 4-corner quadrilateral
  let bestQuad = null;
  let bestQuadScore = -1;

  for (const tl of tlList) {
    for (const tr of trList) {
      const topW = Math.hypot(tr.x - tl.x, tr.y - tl.y);
      if (topW < w * 0.35) continue;
      for (const bl of blList) {
        const leftH = Math.hypot(bl.x - tl.x, bl.y - tl.y);
        if (leftH < h * 0.4) continue;
        for (const br of brList) {
          const botW = Math.hypot(br.x - bl.x, br.y - bl.y);
          const rightH = Math.hypot(br.x - tr.x, br.y - tr.y);
          if (botW < w * 0.35 || rightH < h * 0.4) continue;

          const wRatio = Math.min(topW, botW) / Math.max(topW, botW);
          const hRatio = Math.min(leftH, rightH) / Math.max(leftH, rightH);
          if (wRatio < 0.8 || hRatio < 0.8) continue;

          // Reject skewed parallelograms / inner diagonal matches: enforce near-rectangular upright geometry
          const topDx = tr.x - tl.x;
          const topDy = tr.y - tl.y;
          const leftDx = bl.x - tl.x;
          const leftDy = bl.y - tl.y;
          if (topDx <= 0 || leftDy <= 0) continue;
          if (Math.abs(topDy) > topW * 0.26 || Math.abs(leftDx) > leftH * 0.26) continue;
          const cosTL = Math.abs(topDx * leftDx + topDy * leftDy) / (topW * leftH);
          if (cosTL > 0.22) continue;

          const diag1 = Math.hypot(br.x - tl.x, br.y - tl.y);
          const diag2 = Math.hypot(bl.x - tr.x, bl.y - tr.y);
          const diagRatio = Math.min(diag1, diag2) / Math.max(diag1, diag2);
          if (diagRatio < 0.85) continue;

          const avgW = (topW + botW) / 2;
          const avgH = (leftH + rightH) / 2;
          const quadAspect = avgH / avgW;
          // True fiducial aspect is 1.4773 (allow perspective foreshortening 1.18..1.78)
          if (quadAspect < 1.18 || quadAspect > 1.78) continue;

          // Similar fiducial sizes across all 4 corners (big outer squares are same size!)
          const sizes = [tl.bw + tl.bh, tr.bw + tr.bh, bl.bw + bl.bh, br.bw + br.bh];
          const sizeConsistency = Math.min(...sizes) / Math.max(...sizes);
          if (sizeConsistency < 0.55) continue;

          const aspectMatch = 1 - Math.min(0.45, Math.abs(quadAspect - 1.4773) / 0.7);
          const spanBonus = Math.max(0.05, (avgW / w) * (avgH / h));
          const qScore =
            (tl.score + tr.score + bl.score + br.score) *
            wRatio *
            hRatio *
            diagRatio *
            (1 - cosTL) *
            sizeConsistency *
            aspectMatch *
            Math.pow(spanBonus, 1.35);

          if (qScore > bestQuadScore) {
            bestQuadScore = qScore;
            bestQuad = { tl, tr, bl, br };
          }
        }
      }
    }
  }

  if (!bestQuad) return null;

  const inv = 1 / scale;
  return {
    tl: { x: bestQuad.tl.x * inv, y: bestQuad.tl.y * inv },
    tr: { x: bestQuad.tr.x * inv, y: bestQuad.tr.y * inv },
    bl: { x: bestQuad.bl.x * inv, y: bestQuad.bl.y * inv },
    br: { x: bestQuad.br.x * inv, y: bestQuad.br.y * inv },
    confidence: Math.min(1, bestQuadScore / 400),
  };
}

// =========================================================
// 2. 4-POINT PERSPECTIVE HOMOGRAPHY WARP
// =========================================================
function computeHomography(srcPts, dstPts) {
  // Solve 8x8 linear system for H mapping dst (x, y) -> src (u, v)
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const x = dstPts[i].x;
    const y = dstPts[i].y;
    const u = srcPts[i].x;
    const v = srcPts[i].y;
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }

  const n = 8;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(A[row][col]) > Math.abs(A[pivot][col])) pivot = row;
    }
    [A[col], A[pivot]] = [A[pivot], A[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];
    const diag = A[col][col] || 1e-12;
    for (let j = col; j < n; j++) A[col][j] /= diag;
    b[col] /= diag;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = A[row][col];
      for (let j = col; j < n; j++) A[row][j] -= factor * A[col][j];
      b[row] -= factor * b[col];
    }
  }
  return [b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], 1];
}

export function warpSheetToCanvas(srcCanvas, corners, tpl) {
  const { spanW, spanH, padX, padY, outW, outH } = getWarpDims(tpl);
  const dstPts = [
    { x: padX, y: padY },
    { x: padX + spanW, y: padY },
    { x: padX, y: padY + spanH },
    { x: padX + spanW, y: padY + spanH },
  ];
  const srcPts = [corners.tl, corners.tr, corners.bl, corners.br];
  const H = computeHomography(srcPts, dstPts);

  const srcW = srcCanvas.width;
  const srcH = srcCanvas.height;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  const srcImg = sctx.getImageData(0, 0, srcW, srcH);
  const src32 = new Uint32Array(srcImg.data.buffer);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d', { willReadFrequently: true });
  const outImg = octx.createImageData(outW, outH);
  const dst32 = new Uint32Array(outImg.data.buffer);

  const h0 = H[0], h1 = H[1], h2 = H[2];
  const h3 = H[3], h4 = H[4], h5 = H[5];
  const h6 = H[6], h7 = H[7];
  const bgPixel = 0xfffaf8f8; // RGBA(248, 248, 250, 255) little-endian
  const maxX = srcW - 1;
  const maxY = srcH - 1;

  for (let y = 0; y < outH; y++) {
    const rowOff = y * outW;
    const h1y = h1 * y + h2;
    const h4y = h4 * y + h5;
    const h7y = h7 * y + 1;
    for (let x = 0; x < outW; x++) {
      const invDenom = 1 / (h6 * x + h7y);
      const sx = ((h0 * x + h1y) * invDenom + 0.5) | 0;
      const sy = ((h3 * x + h4y) * invDenom + 0.5) | 0;
      if (sx < 0 || sy < 0 || sx > maxX || sy > maxY) {
        dst32[rowOff + x] = bgPixel;
      } else {
        dst32[rowOff + x] = src32[sy * srcW + sx];
      }
    }
  }
  octx.putImageData(outImg, 0, 0);
  return outCanvas;
}

// =========================================================
// 3. ADAPTIVE BUBBLE READER (PINK-DROPOUT CHANNEL + LOCAL BASELINE)
// =========================================================
function buildBubbleIntensityField(warpedCanvas) {
  const w = warpedCanvas.width;
  const h = warpedCanvas.height;
  const data = warpedCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  // Weighted red channel drops out the pink/red printed circles while keeping pencil/blue/black pen high-contrast!
  const field = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    field[p] = Math.round(data[i] * 0.76 + data[i + 1] * 0.18 + data[i + 2] * 0.06);
  }
  return { field, w, h };
}

function sampleBubbleDarkness(fieldObj, cx, cy, r) {
  const { field, w, h } = fieldObj;
  const innerR = Math.max(2.2, r * 0.62);
  const innerR2 = innerR * innerR;

  const sampleDiskMean = (px, py) => {
    const x1 = Math.max(0, Math.floor(px - innerR));
    const x2 = Math.min(w - 1, Math.ceil(px + innerR));
    const y1 = Math.max(0, Math.floor(py - innerR));
    const y2 = Math.min(h - 1, Math.ceil(py + innerR));
    let sum = 0;
    let cnt = 0;
    for (let y = y1; y <= y2; y++) {
      const dy = y - py;
      const rowOff = y * w;
      for (let x = x1; x <= x2; x++) {
        const dx = x - px;
        if (dx * dx + dy * dy <= innerR2) {
          sum += field[rowOff + x];
          cnt++;
        }
      }
    }
    return cnt > 0 ? sum / cnt : 255;
  };

  // Micro-alignment search (±2.6px) handles natural paper bow/curve near sheet edges
  const off = Math.min(2.8, r * 0.48);
  let innerMean = sampleDiskMean(cx, cy);
  const probes = [
    [cx - off, cy],
    [cx + off, cy],
    [cx, cy - off],
    [cx, cy + off],
  ];
  for (let i = 0; i < probes.length; i++) {
    const m = sampleDiskMean(probes[i][0], probes[i][1]);
    if (m < innerMean) innerMean = m;
  }

  // Local paper white estimate around the bubble (exclude bubble interior & outline)
  const bgR = Math.max(8, r * 2.4);
  const bx1 = Math.max(0, Math.floor(cx - bgR));
  const bx2 = Math.min(w - 1, Math.ceil(cx + bgR));
  const by1 = Math.max(0, Math.floor(cy - bgR));
  const by2 = Math.min(h - 1, Math.ceil(cy + bgR));
  const samples = [];
  for (let y = by1; y <= by2; y += 2) {
    const rowOff = y * w;
    for (let x = bx1; x <= bx2; x += 2) {
      samples.push(field[rowOff + x]);
    }
  }
  samples.sort((a, b) => a - b);
  const paperRef = samples.length ? samples[Math.floor(samples.length * 0.82)] : 240;
  return Math.max(0, paperRef - innerMean);
}

function pickSingleBubble(scores, labels, { minAbs = 28, minDelta = 18 } = {}) {
  if (!scores.length) return { value: '', ambiguous: false, maxScore: 0 };
  const ranked = scores.map((s, idx) => ({ s, idx, label: labels[idx] })).sort((a, b) => b.s - a.s);
  const best = ranked[0];
  const second = ranked[1] || { s: 0 };
  const rest = ranked.slice(1).map((r) => r.s);
  const medianBg = rest.length ? rest[Math.floor(rest.length / 2)] : 0;

  if (best.s < minAbs || best.s - medianBg < minDelta) {
    return { value: '', ambiguous: false, maxScore: best.s };
  }
  // Check if two bubbles were both heavily darkened (double mark)
  if (second.s >= minAbs && second.s - medianBg >= minDelta && second.s >= best.s * 0.78) {
    return { value: '?', ambiguous: true, maxScore: best.s };
  }
  return { value: best.label, ambiguous: false, maxScore: best.s };
}

export function readAndGradeWarpedSheet(warpedCanvas, tpl, structure, answerKeys = {}) {
  const st = cloneStructure(structure);
  const { spanW, spanH, padX, padY } = getWarpDims(tpl);
  const r = tpl.bubbleRadius * spanW;
  const fieldObj = buildBubbleIntensityField(warpedCanvas);

  const toPx = (u, v) => ({ x: padX + u * spanW, y: padY + v * spanH });

  // 1. Read SBD
  const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  let sbd = '';
  const sbdCoords = [];
  for (let col = 0; col < tpl.sbd.xs.length; col++) {
    const scores = tpl.sbd.ys.map((v) => {
      const pt = toPx(tpl.sbd.xs[col], v);
      return sampleBubbleDarkness(fieldObj, pt.x, pt.y, r);
    });
    const pick = pickSingleBubble(scores, digits, { minAbs: 25, minDelta: 16 });
    sbd += pick.value || '-';
    if (pick.value && pick.value !== '?') {
      const rowIdx = digits.indexOf(pick.value);
      sbdCoords.push(toPx(tpl.sbd.xs[col], tpl.sbd.ys[rowIdx]));
    }
  }

  // 2. Read Mã đề
  let examCode = '';
  const madeCoords = [];
  for (let col = 0; col < tpl.made.xs.length; col++) {
    const scores = tpl.made.ys.map((v) => {
      const pt = toPx(tpl.made.xs[col], v);
      return sampleBubbleDarkness(fieldObj, pt.x, pt.y, r);
    });
    const pick = pickSingleBubble(scores, digits, { minAbs: 25, minDelta: 16 });
    examCode += pick.value || '-';
    if (pick.value && pick.value !== '?') {
      const rowIdx = digits.indexOf(pick.value);
      madeCoords.push(toPx(tpl.made.xs[col], tpl.made.ys[rowIdx]));
    }
  }

  // 3. Read Part 1
  const optLabels = ['A', 'B', 'C', 'D'];
  const part1 = [];
  if (st.part1.enabled && st.part1.count > 0) {
    for (let i = 0; i < st.part1.count; i++) {
      const blkIdx = Math.floor(i / 10);
      const rowIdx = i % 10;
      const blk = tpl.part1.blocks[blkIdx];
      const vy = tpl.part1.ys[rowIdx];
      const scores = blk.xs.map((u) => {
        const pt = toPx(u, vy);
        return sampleBubbleDarkness(fieldObj, pt.x, pt.y, r);
      });
      const pick = pickSingleBubble(scores, optLabels, { minAbs: 26, minDelta: 17 });
      part1.push(pick.value === '?' ? '' : pick.value);
    }
  }

  // 4. Read Part 2 (Đúng / Sai)
  const part2 = [];
  if (st.part2.enabled && st.part2.count > 0) {
    for (let qIdx = 0; qIdx < st.part2.count; qIdx++) {
      const qDef = tpl.part2.questions[qIdx];
      const all8 = [];
      const rowPairs = tpl.part2.ys.map((vy) => {
        const pT = toPx(qDef.xs[0], vy);
        const pF = toPx(qDef.xs[1], vy);
        const sT = sampleBubbleDarkness(fieldObj, pT.x, pT.y, r);
        const sF = sampleBubbleDarkness(fieldObj, pF.x, pF.y, r);
        all8.push(sT, sF);
        return { sT, sF };
      });
      const sorted8 = [...all8].sort((a, b) => a - b);
      const baseBg = sorted8[1] || 0; // 2nd lowest among 8 bubbles is guaranteed blank baseline
      let tfStr = '';
      for (const { sT, sF } of rowPairs) {
        const dT = sT - baseBg;
        const dF = sF - baseBg;
        if (dT >= 22 && sT >= 26 && dT > dF + 8) tfStr += 'Đ';
        else if (dF >= 22 && sF >= 26 && dF > dT + 8) tfStr += 'S';
        else tfStr += '-';
      }
      part2.push(tfStr);
    }
  }

  // 5. Read Part 3 (Trả lời ngắn)
  const part3 = [];
  if (st.part3.enabled && st.part3.count > 0) {
    for (let qIdx = 0; qIdx < st.part3.count; qIdx++) {
      const qDef = tpl.part3.questions[qIdx];
      let val = '';
      for (let col = 0; col < 4; col++) {
        const symList = [];
        const scores = [];
        for (let row = 0; row < tpl.part3.ys.length; row++) {
          if (!tpl.part3.validColsPerRow[row].includes(col)) continue;
          const pt = toPx(qDef.xs[col], tpl.part3.ys[row]);
          scores.push(sampleBubbleDarkness(fieldObj, pt.x, pt.y, r));
          symList.push(tpl.part3.rowSymbols[row]);
        }
        const pick = pickSingleBubble(scores, symList, { minAbs: 25, minDelta: 16 });
        if (pick.value && pick.value !== '?') val += pick.value;
      }
      part3.push(val);
    }
  }

  const detected = { sbd, examCode, part1, part2, part3 };
  const cleanCode = examCode.replace(/[^0-9]/g, '');
  const matchedKey = answerKeys[examCode] || answerKeys[cleanCode] || null;
  const grading = gradeOmrSheet(detected, matchedKey, st);

  // Crop handwritten name strip from clean warped canvas
  const nr = tpl.nameCropRect;
  const nx1 = Math.max(0, Math.round(padX + nr.u1 * spanW));
  const ny1 = Math.max(0, Math.round(padY + nr.v1 * spanH));
  const nx2 = Math.min(warpedCanvas.width, Math.round(padX + nr.u2 * spanW));
  const ny2 = Math.min(warpedCanvas.height, Math.round(padY + nr.v2 * spanH));
  const nameCanvas = document.createElement('canvas');
  nameCanvas.width = 320;
  nameCanvas.height = Math.max(36, Math.round((320 * (ny2 - ny1)) / Math.max(1, nx2 - nx1)));
  nameCanvas.getContext('2d').drawImage(warpedCanvas, nx1, ny1, nx2 - nx1, ny2 - ny1, 0, 0, nameCanvas.width, nameCanvas.height);
  const nameStripDataUrl = nameCanvas.toDataURL('image/jpeg', 0.72);

  // Render annotated image with TN Maker style green/red overlays
  const annotatedCanvas = renderAnnotatedSheetCanvas(warpedCanvas, tpl, st, detected, matchedKey, grading, {
    sbdCoords,
    madeCoords,
  });
  const annotatedImageDataUrl = annotatedCanvas.toDataURL('image/jpeg', 0.66);

  return {
    sbd,
    examCode,
    detected,
    grading,
    nameStripDataUrl,
    annotatedImageDataUrl,
  };
}

export function renderAnnotatedSheetCanvas(baseWarpedCanvas, tpl, structure, detected, answerKey, grading, extraCoords = null) {
  const st = cloneStructure(structure);
  const { spanW, spanH, padX, padY } = getWarpDims(tpl);
  const r = tpl.bubbleRadius * spanW;
  const toPx = (u, v) => ({ x: padX + u * spanW, y: padY + v * spanH });

  const canvas = document.createElement('canvas');
  canvas.width = baseWarpedCanvas.width;
  canvas.height = baseWarpedCanvas.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(baseWarpedCanvas, 0, 0);

  const drawFilledDot = (pt, fill, stroke) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r * 1.15, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = stroke;
    ctx.stroke();
    ctx.restore();
  };

  const drawKeyRing = (pt) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r * 1.32, 0, Math.PI * 2);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#16a34a';
    ctx.stroke();
    ctx.restore();
  };

  // Highlight SBD & MaDe detected bubbles in crisp blue/green
  const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const sbdStr = String(detected?.sbd || '');
  for (let col = 0; col < tpl.sbd.xs.length; col++) {
    const idx = digits.indexOf(sbdStr[col]);
    if (idx >= 0) {
      drawFilledDot(toPx(tpl.sbd.xs[col], tpl.sbd.ys[idx]), 'rgba(22, 163, 74, 0.35)', '#15803d');
    }
  }
  const codeStr = String(detected?.examCode || '');
  for (let col = 0; col < tpl.made.xs.length; col++) {
    const idx = digits.indexOf(codeStr[col]);
    if (idx >= 0) {
      drawFilledDot(toPx(tpl.made.xs[col], tpl.made.ys[idx]), 'rgba(37, 99, 235, 0.32)', '#1d4ed8');
    }
  }

  // Part 1 overlays
  const optLabels = ['A', 'B', 'C', 'D'];
  if (st.part1.enabled) {
    (grading?.part1?.details || []).forEach((d, i) => {
      const blk = tpl.part1.blocks[Math.floor(i / 10)];
      const vy = tpl.part1.ys[i % 10];
      const stuIdx = optLabels.indexOf(d.student);
      const keyIdx = optLabels.indexOf(d.key);
      if (d.correct && stuIdx >= 0) {
        drawFilledDot(toPx(blk.xs[stuIdx], vy), 'rgba(34, 197, 94, 0.55)', '#15803d');
      } else {
        if (stuIdx >= 0) {
          drawFilledDot(toPx(blk.xs[stuIdx], vy), 'rgba(239, 68, 68, 0.55)', '#b91c1c');
        }
        if (keyIdx >= 0) {
          drawKeyRing(toPx(blk.xs[keyIdx], vy));
        }
      }
    });
  }

  // Part 2 overlays
  if (st.part2.enabled) {
    (grading?.part2?.details || []).forEach((qDet, qIdx) => {
      const qDef = tpl.part2.questions[qIdx];
      (qDet.subs || []).forEach((sub, sIdx) => {
        const vy = tpl.part2.ys[sIdx];
        const stuCol = sub.student === 'Đ' ? 0 : sub.student === 'S' ? 1 : -1;
        const keyCol = sub.key === 'Đ' ? 0 : sub.key === 'S' ? 1 : -1;
        if (sub.correct && stuCol >= 0) {
          drawFilledDot(toPx(qDef.xs[stuCol], vy), 'rgba(34, 197, 94, 0.55)', '#15803d');
        } else {
          if (stuCol >= 0) {
            drawFilledDot(toPx(qDef.xs[stuCol], vy), 'rgba(239, 68, 68, 0.55)', '#b91c1c');
          }
          if (keyCol >= 0) {
            drawKeyRing(toPx(qDef.xs[keyCol], vy));
          }
        }
      });
    });
  }

  // Part 3 overlays
  if (st.part3.enabled) {
    (grading?.part3?.details || []).forEach((d, qIdx) => {
      const qDef = tpl.part3.questions[qIdx];
      const stuRaw = String(d.student || '');
      const keyRaw = String(d.key || '').replace('.', ',');
      // Draw student bubbles
      for (let col = 0; col < Math.min(4, stuRaw.length); col++) {
        const symIdx = tpl.part3.rowSymbols.indexOf(stuRaw[col]);
        if (symIdx >= 0 && tpl.part3.validColsPerRow[symIdx].includes(col)) {
          const pt = toPx(qDef.xs[col], tpl.part3.ys[symIdx]);
          if (d.correct) {
            drawFilledDot(pt, 'rgba(34, 197, 94, 0.55)', '#15803d');
          } else {
            drawFilledDot(pt, 'rgba(239, 68, 68, 0.55)', '#b91c1c');
          }
        }
      }
      // If wrong or blank, show crisp green tag with true key right above the question box
      if (!d.correct && keyRaw) {
        const anchor = toPx(qDef.xs[0], tpl.part3.ys[0]);
        ctx.save();
        ctx.font = 'bold 12px "Be Vietnam Pro", sans-serif';
        const txt = `ĐA: ${keyRaw}`;
        const tw = ctx.measureText(txt).width + 10;
        ctx.fillStyle = '#dcfce7';
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(anchor.x - 6, anchor.y - 34, tw, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#15803d';
        ctx.fillText(txt, anchor.x - 1, anchor.y - 21);
        ctx.restore();
      }
    });
  }

  return canvas;
}

export function scanImageCanvas(srcCanvas, templateId, structure, answerKeys = {}, { preDetectedCorners = null } = {}) {
  const tpl = OMR_TEMPLATES[templateId] || OMR_TEMPLATES.bgd2025_3d;
  const corners = preDetectedCorners || detectFourCornersFromCanvas(srcCanvas);
  if (!corners) {
    return {
      ok: false,
      error: 'Chưa nhận diện đủ 4 ô vuông đen ở 4 góc phiếu. Hãy căn phiếu thẳng vào khung và đủ ánh sáng.',
    };
  }
  const warped = warpSheetToCanvas(srcCanvas, corners, tpl);
  const result = readAndGradeWarpedSheet(warped, tpl, structure, answerKeys);
  return {
    ok: true,
    corners,
    ...result,
  };
}

// =========================================================
// 4. SYNTHETIC REALISTIC SAMPLE SHEET GENERATOR (FOR PC / DEMO TESTING)
// =========================================================
const SAMPLE_STUDENTS = [
  { name: 'Huỳnh Lê Minh Phú', sbd3: '020271', sbd4: '02027101', accuracy: 0.9 },
  { name: 'Lê Lương Gia Huy', sbd3: '020108', sbd4: '02010802', accuracy: 0.78 },
  { name: 'Hồ Ngọc Quỳnh', sbd3: '020343', sbd4: '02034305', accuracy: 0.85 },
  { name: 'Võ Thị Thanh', sbd3: '020299', sbd4: '02029912', accuracy: 0.65 },
  { name: 'Nguyễn Hoàng Nam', sbd3: '020314', sbd4: '02031409', accuracy: 0.95 },
];

export function generateSampleFilledSheetCanvas(templateId, structure, answerKeys = {}, sampleIndex = 0) {
  const tpl = OMR_TEMPLATES[templateId] || OMR_TEMPLATES.bgd2025_3d;
  const st = cloneStructure(structure);
  const { spanW, spanH, padX, padY, outW, outH } = getWarpDims(tpl);
  const r = tpl.bubbleRadius * spanW;

  // Render on slightly larger desk canvas with gentle realistic margin so 4-corner detection truly runs!
  const deskPad = 36;
  const canvas = document.createElement('canvas');
  canvas.width = outW + deskPad * 2;
  canvas.height = outH + deskPad * 2;
  const ctx = canvas.getContext('2d');

  // Subtle desk background
  ctx.fillStyle = '#d6cfc7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // White A4 paper
  ctx.save();
  ctx.translate(deskPad, deskPad);
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.16)';
  ctx.shadowBlur = 12;
  ctx.fillRect(0, 0, outW, outH);
  ctx.restore();

  const ox = deskPad + padX;
  const oy = deskPad + padY;
  const toPx = (u, v) => ({ x: ox + u * spanW, y: oy + v * spanH });

  // Draw the 4 exact outer corner black fiducial squares
  const sq = Math.round(spanW * (14.91 / 520.47));
  ctx.fillStyle = '#0a0a0a';
  [
    toPx(0, 0),
    toPx(1, 0),
    toPx(0, 1),
    toPx(1, 1),
  ].forEach((pt) => {
    ctx.fillRect(pt.x - sq / 2, pt.y - sq / 2, sq, sq);
  });

  // Header & Info Box
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 17px "Be Vietnam Pro", serif';
  ctx.textAlign = 'center';
  ctx.fillText('PHIẾU TRẢ LỜI TRẮC NGHIỆM', ox + spanW * 0.42, oy + 14);
  ctx.textAlign = 'left';

  const pink = '#d9467a';
  ctx.strokeStyle = pink;
  ctx.lineWidth = 1;
  // Info box
  const nr = tpl.nameCropRect;
  const infoX1 = ox + nr.u1 * spanW - 6;
  const infoX2 = ox + nr.u2 * spanW + 4;
  ctx.strokeRect(infoX1, oy + spanH * 0.07, infoX2 - infoX1, spanH * 0.2);

  // Handwritten-style student name right inside nameCropRect
  const profile = SAMPLE_STUDENTS[sampleIndex % SAMPLE_STUDENTS.length];
  ctx.fillStyle = '#475569';
  ctx.font = '11px "Be Vietnam Pro", sans-serif';
  ctx.fillText('4. Họ và tên thí sinh:', ox + nr.u1 * spanW, oy + (nr.v1 + 0.015) * spanH);
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'italic 600 18px "Segoe Script", "Comic Sans MS", cursive';
  ctx.fillText(profile.name, ox + (nr.u1 + 0.02) * spanW, oy + (nr.v2 - 0.006) * spanH);

  const drawEmptyBubble = (pt) => {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = pink;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  };
  const drawPencilFill = (pt) => {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r * 0.88, 0, Math.PI * 2);
    ctx.fillStyle = '#262930';
    ctx.fill();
  };

  // Pick exam code from available answerKeys or default
  const keyCodes = Object.keys(answerKeys || {});
  const chosenCode = keyCodes.length
    ? keyCodes[sampleIndex % keyCodes.length]
    : tpl.madeDigits === 4
      ? '0101'
      : '101';
  const paddedCode = chosenCode.padStart(tpl.madeDigits, '0').slice(-tpl.madeDigits);
  const keyObj = answerKeys[chosenCode] || null;
  const sbdStr = tpl.sbdDigits === 8 ? profile.sbd4 : profile.sbd3;

  // Deterministic pseudo-random per sampleIndex
  let seed = (sampleIndex + 1) * 9301 + 49297;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Labels + SBD & MaDe grids
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('7. Số báo danh', ox + tpl.sbd.xs[0] * spanW, oy + 42);
  ctx.fillText('8. Mã đề', ox + tpl.made.xs[0] * spanW, oy + 42);

  for (let col = 0; col < tpl.sbd.xs.length; col++) {
    const targetDigit = Number(sbdStr[col] || '0');
    for (let row = 0; row < 10; row++) {
      const pt = toPx(tpl.sbd.xs[col], tpl.sbd.ys[row]);
      drawEmptyBubble(pt);
      if (row === targetDigit) drawPencilFill(pt);
    }
  }
  for (let col = 0; col < tpl.made.xs.length; col++) {
    const targetDigit = Number(paddedCode[col] || '0');
    for (let row = 0; row < 10; row++) {
      const pt = toPx(tpl.made.xs[col], tpl.made.ys[row]);
      drawEmptyBubble(pt);
      if (row === targetDigit) drawPencilFill(pt);
    }
  }

  // Part 1 bubbles
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('PHẦN I', ox + 36, oy + spanH * 0.345);
  const opts = ['A', 'B', 'C', 'D'];
  for (let i = 0; i < 40; i++) {
    const blk = tpl.part1.blocks[Math.floor(i / 10)];
    const vy = tpl.part1.ys[i % 10];
    let fillOpt = '';
    if (st.part1.enabled && i < st.part1.count) {
      const trueAns = keyObj?.part1?.[i] || opts[i % 4];
      fillOpt = nextRand() < profile.accuracy ? trueAns : opts[(opts.indexOf(trueAns) + 1) % 4];
    }
    for (let o = 0; o < 4; o++) {
      const pt = toPx(blk.xs[o], vy);
      drawEmptyBubble(pt);
      if (opts[o] === fillOpt) drawPencilFill(pt);
    }
  }

  // Part 2 bubbles
  ctx.fillText('PHẦN II', ox + 36, oy + spanH * 0.575);
  for (let q = 0; q < 8; q++) {
    const qDef = tpl.part2.questions[q];
    const trueStr = normalizeTfString(keyObj?.part2?.[q] || 'ĐSĐS');
    for (let s = 0; s < 4; s++) {
      const vy = tpl.part2.ys[s];
      const pT = toPx(qDef.xs[0], vy);
      const pF = toPx(qDef.xs[1], vy);
      drawEmptyBubble(pT);
      drawEmptyBubble(pF);
      if (st.part2.enabled && q < st.part2.count) {
        const correctCh = trueStr[s] === 'Đ' ? 'Đ' : 'S';
        const stuCh = nextRand() < profile.accuracy ? correctCh : correctCh === 'Đ' ? 'S' : 'Đ';
        drawPencilFill(stuCh === 'Đ' ? pT : pF);
      }
    }
  }

  // Part 3 bubbles
  ctx.fillText('PHẦN III', ox + 36, oy + spanH * 0.72);
  for (let q = 0; q < 6; q++) {
    const qDef = tpl.part3.questions[q];
    let fillStr = '';
    if (st.part3.enabled && q < st.part3.count) {
      const trueStr = String(keyObj?.part3?.[q] || '12').replace('.', ',');
      fillStr = nextRand() < profile.accuracy ? trueStr : String((Number(trueStr.replace(',', '.')) || 5) + 2);
    }
    for (let row = 0; row < 12; row++) {
      const sym = tpl.part3.rowSymbols[row];
      for (const col of tpl.part3.validColsPerRow[row]) {
        const pt = toPx(qDef.xs[col], tpl.part3.ys[row]);
        drawEmptyBubble(pt);
        if (fillStr && col < fillStr.length && fillStr[col] === sym) {
          drawPencilFill(pt);
        }
      }
    }
  }

  return canvas;
}
