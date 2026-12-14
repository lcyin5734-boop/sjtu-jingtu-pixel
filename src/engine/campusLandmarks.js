// 交大校园风景地标层。
const IMAGE_BASE = new URL('./landmarks/', import.meta.url);

const DEFS = [
  {
    id: 'love-sjtu', procedural: 'loveSjtu', label: 'I ❤ SJTU 草坪',
    x: 616, y: 742, ground: true
  },
  {
    id: 'shuiyuan', file: 'shuiyuan.png', label: '饮水思源',
    x: 1018, y: 374, w: 58, h: 123, shadow: true,
    block: { x0: 1021, y0: 478, x1: 1073, y1: 497 }
  },
  {
    id: 'eagle', file: 'eagle.png', label: '雄鹰雕塑',
    x: 1324, y: 498, w: 72, h: 80, shadow: true,
    block: { x0: 1338, y0: 566, x1: 1380, y1: 578 }
  },
  {
    id: 'sails-lake', file: 'lake.png', label: '思源湖 · 三帆',
    x: 434, y: 413, w: 206, h: 150, ground: true,
    blocks: [
      { x0: 449, y0: 425, x1: 582, y1: 526 },
      { x0: 530, y0: 530, x1: 584, y1: 553 },
      { x0: 586, y0: 429, x1: 632, y1: 487 }
    ]
  }
];

const images = new Map();

if (typeof Image !== 'undefined') {
  for (const def of DEFS) {
    if (!def.file) continue;
    const img = new Image();
    img.decoding = 'async';
    img.src = `${new URL(def.file, IMAGE_BASE).href}?v=20261215b`;
    images.set(def.id, img);
  }
}

export const CAMPUS_LANDMARKS = DEFS;

export function getLandmarkImage(id) {
  const img = images.get(id);
  return img && img.complete && img.naturalWidth ? img : null;
}
