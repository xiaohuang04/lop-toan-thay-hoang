// Exact vector-extracted OMR geometry for BGD-2025 answer sheets (3-digit & 4-digit Mã đề)
// Coordinates are normalized (u, v) in [0, 1] relative to the 4 outer corner black fiducial squares.

export const OMR_TEMPLATES = {
  "bgd2025_3d": {
    "id": "bgd2025_3d",
    "name": "Phiếu BGD-2025 (Mã đề 3 số)",
    "shortName": "BGD-2025 (3 số)",
    "sbdDigits": 6,
    "madeDigits": 3,
    "aspect": 1.47733,
    "bubbleRadius": 0.00889,
    "nameCropRect": {
      "u1": 0.2516,
      "v1": 0.1872,
      "u2": 0.7185,
      "v2": 0.2288
    },
    "sbd": {
      "xs": [
        0.76645,
        0.78849,
        0.80986,
        0.83137,
        0.85327,
        0.87508
      ],
      "ys": [
        0.0746,
        0.09584,
        0.11707,
        0.13831,
        0.15955,
        0.18078,
        0.20202,
        0.22326,
        0.24449,
        0.26573
      ]
    },
    "made": {
      "xs": [
        0.92936,
        0.95098,
        0.97242
      ],
      "ys": [
        0.0746,
        0.09584,
        0.11707,
        0.13831,
        0.15955,
        0.18078,
        0.20202,
        0.22326,
        0.24449,
        0.26573
      ]
    },
    "part1": {
      "blocks": [
        {
          "xs": [
            0.08989,
            0.13702,
            0.18438,
            0.23063
          ]
        },
        {
          "xs": [
            0.32447,
            0.37161,
            0.41888,
            0.46548
          ]
        },
        {
          "xs": [
            0.55881,
            0.60595,
            0.65322,
            0.69982
          ]
        },
        {
          "xs": [
            0.79415,
            0.84129,
            0.88856,
            0.93516
          ]
        }
      ],
      "ys": [
        0.36987,
        0.38621,
        0.40254,
        0.41978,
        0.43611,
        0.45335,
        0.46968,
        0.48602,
        0.50235,
        0.51959
      ]
    },
    "part2": {
      "questions": [
        {
          "xs": [
            0.08817,
            0.13549
          ]
        },
        {
          "xs": [
            0.18356,
            0.22942
          ]
        },
        {
          "xs": [
            0.32432,
            0.37133
          ]
        },
        {
          "xs": [
            0.41833,
            0.46533
          ]
        },
        {
          "xs": [
            0.55874,
            0.60583
          ]
        },
        {
          "xs": [
            0.65413,
            0.70113
          ]
        },
        {
          "xs": [
            0.7948,
            0.84183
          ]
        },
        {
          "xs": [
            0.88887,
            0.9358
          ]
        }
      ],
      "ys": [
        0.6086,
        0.62494,
        0.64127,
        0.6576
      ]
    },
    "part3": {
      "questions": [
        {
          "xs": [
            0.0796,
            0.11178,
            0.14435,
            0.17683
          ]
        },
        {
          "xs": [
            0.23108,
            0.26325,
            0.29583,
            0.32831
          ]
        },
        {
          "xs": [
            0.38121,
            0.41338,
            0.44596,
            0.47844
          ]
        },
        {
          "xs": [
            0.53134,
            0.56486,
            0.59743,
            0.62992
          ]
        },
        {
          "xs": [
            0.68282,
            0.71499,
            0.74757,
            0.78005
          ]
        },
        {
          "xs": [
            0.83295,
            0.86512,
            0.8977,
            0.93018
          ]
        }
      ],
      "ys": [
        0.75484,
        0.77117,
        0.78932,
        0.80565,
        0.82289,
        0.84013,
        0.85646,
        0.87279,
        0.89003,
        0.90637,
        0.92361,
        0.94085
      ],
      "rowSymbols": [
        "-",
        ",",
        "0",
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
        "7",
        "8",
        "9"
      ],
      "validColsPerRow": [
        [
          0
        ],
        [
          1,
          2
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ]
      ]
    }
  },
  "bgd2025_4d": {
    "id": "bgd2025_4d",
    "name": "Phiếu BGD-2025 (Mã đề 4 số)",
    "shortName": "BGD-2025 (4 số)",
    "sbdDigits": 8,
    "madeDigits": 4,
    "aspect": 1.47733,
    "bubbleRadius": 0.00889,
    "nameCropRect": {
      "u1": 0.2516,
      "v1": 0.1872,
      "u2": 0.6436,
      "v2": 0.2288
    },
    "sbd": {
      "xs": [
        0.70004,
        0.72217,
        0.74432,
        0.76635,
        0.78773,
        0.80924,
        0.83114,
        0.85295
      ],
      "ys": [
        0.07461,
        0.09585,
        0.11709,
        0.13832,
        0.15956,
        0.1808,
        0.20203,
        0.22327,
        0.24451,
        0.26574
      ]
    },
    "made": {
      "xs": [
        0.90723,
        0.92936,
        0.95098,
        0.97242
      ],
      "ys": [
        0.07461,
        0.09585,
        0.11709,
        0.13832,
        0.15956,
        0.1808,
        0.20203,
        0.22327,
        0.24451,
        0.26574
      ]
    },
    "part1": {
      "blocks": [
        {
          "xs": [
            0.0885,
            0.13564,
            0.18266,
            0.229
          ]
        },
        {
          "xs": [
            0.32361,
            0.37075,
            0.41777,
            0.46417
          ]
        },
        {
          "xs": [
            0.55833,
            0.60546,
            0.65248,
            0.69907
          ]
        },
        {
          "xs": [
            0.79372,
            0.84086,
            0.88788,
            0.93383
          ]
        }
      ],
      "ys": [
        0.3708,
        0.38713,
        0.40346,
        0.41976,
        0.43609,
        0.45333,
        0.46968,
        0.48577,
        0.5021,
        0.51866
      ]
    },
    "part2": {
      "questions": [
        {
          "xs": [
            0.08817,
            0.13549
          ]
        },
        {
          "xs": [
            0.18356,
            0.22942
          ]
        },
        {
          "xs": [
            0.32432,
            0.37133
          ]
        },
        {
          "xs": [
            0.41833,
            0.46533
          ]
        },
        {
          "xs": [
            0.55874,
            0.60583
          ]
        },
        {
          "xs": [
            0.65413,
            0.70113
          ]
        },
        {
          "xs": [
            0.7948,
            0.84183
          ]
        },
        {
          "xs": [
            0.88887,
            0.9358
          ]
        }
      ],
      "ys": [
        0.6086,
        0.62494,
        0.64127,
        0.6576
      ]
    },
    "part3": {
      "questions": [
        {
          "xs": [
            0.08099,
            0.11316,
            0.14574,
            0.17822
          ]
        },
        {
          "xs": [
            0.23108,
            0.26325,
            0.29583,
            0.32831
          ]
        },
        {
          "xs": [
            0.38121,
            0.41338,
            0.44596,
            0.47844
          ]
        },
        {
          "xs": [
            0.53134,
            0.56486,
            0.59743,
            0.62992
          ]
        },
        {
          "xs": [
            0.68282,
            0.71499,
            0.74757,
            0.78005
          ]
        },
        {
          "xs": [
            0.83295,
            0.86512,
            0.8977,
            0.93018
          ]
        }
      ],
      "ys": [
        0.75484,
        0.77117,
        0.78932,
        0.80565,
        0.82289,
        0.84013,
        0.85646,
        0.87279,
        0.89003,
        0.90637,
        0.92361,
        0.94085
      ],
      "rowSymbols": [
        "-",
        ",",
        "0",
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
        "7",
        "8",
        "9"
      ],
      "validColsPerRow": [
        [
          0
        ],
        [
          1,
          2
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ],
        [
          0,
          1,
          2,
          3
        ]
      ]
    }
  }
};

export const OMR_TEMPLATE_LIST = [
  OMR_TEMPLATES.bgd2025_3d,
  OMR_TEMPLATES.bgd2025_4d,
];

export const OMR_PRESETS = {
  ktdk: {
    id: 'ktdk',
    label: 'KTĐK (7 điểm)',
    shortDesc: '12 P1 (3đ) · 2 ĐS (2đ) · 4 TLN (2đ)',
    structure: {
      part1: { enabled: true, count: 12, totalPoints: 3 },
      part2: { enabled: true, count: 2, scores: [0.1, 0.25, 0.5, 1.0] },
      part3: { enabled: true, count: 4, totalPoints: 2 },
    },
  },
  tn: {
    id: 'tn',
    label: 'TN — Tốt nghiệp (10 điểm)',
    shortDesc: '12 P1 (3đ) · 4 ĐS (4đ) · 6 TLN (3đ)',
    structure: {
      part1: { enabled: true, count: 12, totalPoints: 3 },
      part2: { enabled: true, count: 4, scores: [0.1, 0.25, 0.5, 1.0] },
      part3: { enabled: true, count: 6, totalPoints: 3 },
    },
  },
};

export function cloneStructure(s) {
  const src = s || OMR_PRESETS.tn.structure;
  const p1 = src.part1 || {};
  const p2 = src.part2 || {};
  const p3 = src.part3 || {};
  const sc = Array.isArray(p2.scores) && p2.scores.length === 4
    ? p2.scores.map((v) => Number(v) || 0)
    : [0.1, 0.25, 0.5, 1.0];
  return {
    part1: {
      enabled: p1.enabled !== false,
      count: Math.max(0, Math.min(40, Math.floor(Number(p1.count ?? 12)))),
      totalPoints: Math.max(0, Number(p1.totalPoints ?? 3)),
    },
    part2: {
      enabled: p2.enabled !== false,
      count: Math.max(0, Math.min(8, Math.floor(Number(p2.count ?? 4)))),
      scores: sc,
    },
    part3: {
      enabled: p3.enabled !== false,
      count: Math.max(0, Math.min(6, Math.floor(Number(p3.count ?? 6)))),
      totalPoints: Math.max(0, Number(p3.totalPoints ?? 3)),
    },
  };
}

export function getStructureMaxPoints(structure) {
  const st = cloneStructure(structure);
  let total = 0;
  if (st.part1.enabled && st.part1.count > 0) total += st.part1.totalPoints;
  if (st.part2.enabled && st.part2.count > 0) total += st.part2.count * (st.part2.scores[3] || 1);
  if (st.part3.enabled && st.part3.count > 0) total += st.part3.totalPoints;
  return Math.round(total * 100) / 100;
}

export function getStructureTotalQuestions(structure) {
  const st = cloneStructure(structure);
  return (
    (st.part1.enabled ? st.part1.count : 0) +
    (st.part2.enabled ? st.part2.count : 0) +
    (st.part3.enabled ? st.part3.count : 0)
  );
}

export function normalizeShortAnswer(val) {
  const s = String(val ?? '').trim().replace(/\s+/g, '').replace(/\./g, ',');
  if (!s) return '';
  // Normalize numeric equivalence: "-0" -> "0", "4,50" -> "4,5", "+3" -> "3"
  const numStr = s.replace(',', '.');
  if (/^[+-]?\d+(?:\.\d+)?$/.test(numStr)) {
    const n = Number(numStr);
    if (Number.isFinite(n)) {
      if (Object.is(n, -0) || n === 0) return '0';
      return String(n).replace('.', ',');
    }
  }
  return s;
}

export function normalizeTfString(val) {
  const raw = String(val ?? '').trim().toUpperCase();
  let out = '';
  for (const ch of raw) {
    if (ch === 'Đ' || ch === 'D' || ch === 'T') out += 'Đ';
    else if (ch === 'S' || ch === 'F') out += 'S';
    else if (ch === '-' || ch === '_' || ch === '?') out += '-';
  }
  return out.slice(0, 4).padEnd(4, '-');
}

export function formatScoreComma(n) {
  const num = Number(n) || 0;
  const rounded = Math.round(num * 100) / 100;
  return String(rounded).replace('.', ',');
}

export function gradeOmrSheet(detected, answerKey, structure) {
  const st = cloneStructure(structure);
  const detP1 = Array.isArray(detected?.part1) ? detected.part1 : [];
  const detP2 = Array.isArray(detected?.part2) ? detected.part2 : [];
  const detP3 = Array.isArray(detected?.part3) ? detected.part3 : [];

  const keyP1 = Array.isArray(answerKey?.part1) ? answerKey.part1 : [];
  const keyP2 = Array.isArray(answerKey?.part2) ? answerKey.part2 : [];
  const keyP3 = Array.isArray(answerKey?.part3) ? answerKey.part3 : [];

  const hasKey = Boolean(answerKey);

  // Part 1
  let p1Correct = 0;
  const p1Details = [];
  if (st.part1.enabled && st.part1.count > 0) {
    for (let i = 0; i < st.part1.count; i++) {
      const stu = String(detP1[i] || '').trim().toUpperCase();
      const key = String(keyP1[i] || '').trim().toUpperCase();
      const ok = Boolean(hasKey && key && stu && stu === key);
      if (ok) p1Correct++;
      p1Details.push({ index: i + 1, student: stu, key, correct: ok });
    }
  }
  const p1Score =
    st.part1.enabled && st.part1.count > 0
      ? Math.round((p1Correct / st.part1.count) * st.part1.totalPoints * 1000) / 1000
      : 0;

  // Part 2 (Progressive BGD scoring per question: 0 -> 0, 1 -> s[0], 2 -> s[1], 3 -> s[2], 4 -> s[3])
  let p2ScoreRaw = 0;
  const p2Details = [];
  if (st.part2.enabled && st.part2.count > 0) {
    for (let i = 0; i < st.part2.count; i++) {
      const stuStr = normalizeTfString(detP2[i] || '');
      const keyStr = normalizeTfString(keyP2[i] || '');
      let subCorrect = 0;
      const subs = [];
      for (let k = 0; k < 4; k++) {
        const sCh = stuStr[k] || '-';
        const kCh = keyStr[k] || '-';
        const ok = Boolean(hasKey && (kCh === 'Đ' || kCh === 'S') && sCh === kCh);
        if (ok) subCorrect++;
        subs.push({ sub: ['a', 'b', 'c', 'd'][k], student: sCh, key: kCh, correct: ok });
      }
      const qScore = subCorrect > 0 ? (st.part2.scores[subCorrect - 1] || 0) : 0;
      p2ScoreRaw += qScore;
      p2Details.push({ index: i + 1, student: stuStr, key: keyStr, subCorrect, score: qScore, subs });
    }
  }
  const p2Score = Math.round(p2ScoreRaw * 1000) / 1000;

  // Part 3
  let p3Correct = 0;
  const p3Details = [];
  if (st.part3.enabled && st.part3.count > 0) {
    for (let i = 0; i < st.part3.count; i++) {
      const stuRaw = String(detP3[i] ?? '').trim();
      const keyRaw = String(keyP3[i] ?? '').trim();
      const stuNorm = normalizeShortAnswer(stuRaw);
      const keyNorm = normalizeShortAnswer(keyRaw);
      const ok = Boolean(hasKey && keyNorm && stuNorm && stuNorm === keyNorm);
      if (ok) p3Correct++;
      p3Details.push({ index: i + 1, student: stuRaw, key: keyRaw, correct: ok });
    }
  }
  const p3Score =
    st.part3.enabled && st.part3.count > 0
      ? Math.round((p3Correct / st.part3.count) * st.part3.totalPoints * 1000) / 1000
      : 0;

  const totalScore = Math.round((p1Score + p2Score + p3Score) * 100) / 100;
  const maxScore = getStructureMaxPoints(st);

  return {
    hasKey,
    totalScore,
    maxScore,
    part1: { correct: p1Correct, total: st.part1.enabled ? st.part1.count : 0, score: Math.round(p1Score * 100) / 100, details: p1Details },
    part2: { total: st.part2.enabled ? st.part2.count : 0, score: Math.round(p2Score * 100) / 100, details: p2Details },
    part3: { correct: p3Correct, total: st.part3.enabled ? st.part3.count : 0, score: Math.round(p3Score * 100) / 100, details: p3Details },
  };
}
