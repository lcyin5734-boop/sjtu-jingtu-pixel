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
    x: 434, y: 413, w: 226, h: 150, ground: true,
    eastExtension: 20,
    blocks: [
      { x0: 430, y0: 424, x1: 591, y1: 538 },
      { x0: 450, y0: 538, x1: 580, y1: 546 },
      { x0: 500, y0: 546, x1: 580, y1: 560 },
      { x0: 580, y0: 422, x1: 706, y1: 505 },
      { x0: 706, y0: 438, x1: 738, y1: 516 },
      { x0: 580, y0: 503, x1: 721, y1: 560 },
      { x0: 528, y0: 560, x1: 708, y1: 583 }
    ]
  }
];

const EXTRA_ASSETS = [
  { id: 'whale-maid-swim', file: 'whale-maid-swim.png' }
];

const images = new Map();

if (typeof Image !== 'undefined') {
  for (const def of [...DEFS, ...EXTRA_ASSETS]) {
    if (!def.file) continue;
    const img = new Image();
    img.decoding = 'async';
    img.src = `${new URL(def.file, IMAGE_BASE).href}?v=whale5`;
    images.set(def.id, img);
  }
}

export const CAMPUS_LANDMARKS = DEFS;

export function getLandmarkImage(id) {
  const img = images.get(id);
  return img && img.complete && img.naturalWidth ? img : null;
}
