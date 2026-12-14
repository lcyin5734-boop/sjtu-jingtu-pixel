// World-space drawing API. Coordinates are at the feet of each sprite, and time is in seconds.
// 统一对齐主角与新 NPC 的 16-bit 冒险像素风深棕紫描边与暖木色盘
const INK = '#2b1e24';
const WOOD = '#4a2d1d';
const GOLD = '#ffc959';
const TILE = 40;
const TAU = Math.PI * 2;
const atlas = new Map();
const groundCache = new WeakMap();

function surface(w, h) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

// Scan-converted polygons keep diagonals stepped even at fractional viewport scales.
function poly(c, pts, color) {
  const ys = pts.map(p => p[1]);
  c.fillStyle = color;
  for (let y = Math.ceil(Math.min(...ys)); y < Math.max(...ys); y++) {
    const scan = y + .5;
    const crossings = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [a, b] = pts[j], [d, e] = pts[i];
      if ((b > scan) !== (e > scan)) crossings.push(a + (d - a) * (scan - b) / (e - b));
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i < crossings.length; i += 2) {
      const left = Math.round(crossings[i]);
      c.fillRect(left, y, Math.round(crossings[i + 1]) - left, 1);
    }
  }
}

function oval(c, x, y, rx, ry, color) {
  c.fillStyle = color;
  for (let i = -ry; i < ry; i++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((i + .5) / ry) ** 2)));
    c.fillRect(Math.round(x) - half, Math.round(y) + i, half * 2, 1);
  }
}

function line(c, x0, y0, x1, y1, color, size = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0);
  x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let error = dx + dy;
  c.fillStyle = color;
  while (true) {
    c.fillRect(x0, y0, size, size);
    if (x0 === x1 && y0 === y1) break;
    const twice = 2 * error;
    if (twice >= dy) { error += dy; x0 += sx; }
    if (twice <= dx) { error += dx; y0 += sy; }
  }
}

function box(c, x, y, w, h, fill, edge = INK) {
  rect(c, x, y, w, h, edge);
  rect(c, x + 1, y + 1, w - 2, h - 2, fill);
}

function shadow(c, x, y, rx, ry) {
  oval(c, x + 3, y, rx + 3, ry + 1, 'rgba(36,53,32,.09)');
  oval(c, x + 2, y, rx, ry, 'rgba(36,53,32,.16)');
}

function star(c, x, y, s, color) {
  rect(c, x - s, y, s * 2 + 1, 1, color);
  rect(c, x, y - s, 1, s * 2 + 1, color);
}

function random(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}

function stamp(c, key, x, y, width, height, ox, oy, paint) {
  let sheet = atlas.get(key);
  if (!sheet) {
    sheet = surface(width, height);
    const g = sheet.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.translate(ox, oy);
    paint(g);
    atlas.set(key, sheet);
  }
  c.drawImage(sheet, Math.round(x) - ox, Math.round(y) - oy);
}

function text(c, value, x, y, size, color, maxWidth) {
  c.save();
  c.font = 'bold ' + size + 'px ui-monospace, "PingFang SC", "Microsoft YaHei", monospace';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = color;
  if (maxWidth) c.fillText(value, x, y, maxWidth);
  else c.fillText(value, x, y);
  c.restore();
}

function tuft(c, x, y, shade, tip) {
  rect(c, x, y, 7, 1, shade);
  rect(c, x + 1, y - 1, 1, 2, shade);
  rect(c, x + 3, y - 3, 1, 4, shade);
  rect(c, x + 4, y - 4, 1, 2, tip);
  rect(c, x + 6, y - 2, 1, 2, shade);
}

function flower(c, x, y, petals) {
  rect(c, x, y + 1, 1, 4, '#588339');
  rect(c, x - 2, y + 2, 2, 1, '#90be49');
  rect(c, x - 2, y, 5, 1, petals);
  rect(c, x, y - 2, 1, 5, petals);
  rect(c, x, y, 1, 1, '#ffbf4d');
}

// Interpolate road influence between tile centers, then perturb just the shore of the road.
function roadField(grid, x, y) {
  const u = x / TILE - .5, v = y / TILE - .5;
  const i = Math.floor(u), j = Math.floor(v);
  const k = u - i, l = v - j;
  const a = grid[j] || [], b = grid[j + 1] || [];
  const top = +(a[i] === 1) * (1 - k) + +(a[i + 1] === 1) * k;
  const bottom = +(b[i] === 1) * (1 - k) + +(b[i + 1] === 1) * k;
  return top * (1 - l) + bottom * l +
    .048 * Math.sin(x * .073 + y * .044) + .025 * Math.sin(y * .21 - x * .15);
}

// 花草独立绘制，坐标为根部中心。
const meadowPatches = [
  [285,423,1], [394,446,0], [374,537,2], [408,503,0], [1086,190,1],
  [1076,548,2], [1104,451,0], [1196,471,1], [1351,445,2],
  [243,609,2], [294,786,0], [342,829,1], [574,811,2], [652,824,0],
  [967,735,0], [1056,752,1], [1264,830,2], [1354,640,0],
  [417,277,0], [583,287,2], [723,269,1], [913,277,0], [1061,278,2], [1235,272,1]
];

export function createMeadows() {
  return meadowPatches.map(([x,y,kind]) => {
    // 按根部分层，斜伸的叶片和花瓣始终跟随各自的茎。
    const stems = [-11, 0, 10].map(offset => {
      const sprite = surface(56, 40);
      sprite.getContext('2d').translate(28-x, 34-y);
      return { offset, sprite, bend: 0, velocity: 0 };
    });
    drawMeadow(stems.map(stem => stem.sprite.getContext('2d')), x, y, kind);
    return { x, y, stems };
  });
}

function drawMeadow(layers, x, y, kind) {
  const [left, center, right] = layers;
  const rand = random(x * 31 + y);
  const leaf = '#397342';
  const petal = ['#fffbee', '#ffdb67', '#d6b1ff'][kind];
  const shade = ['#e3a144', '#dc8130', '#8756bd'][kind];
  rect(center,x-17,y-2,34,3,'#699d39');
  rect(center,x-10,y,20,2,'#78ad3e');
  // 弯折的叶片，根部深绿，叶尖向光。
  for (let n=0; n<24; n++) {
    let u = x + Math.floor(rand()*32)-16;
    const v = y - Math.floor(rand()*4);
    const c = u < x ? left : right;
    const dir = u < x ? -1 : 1;
    const steps = 2 + Math.floor(rand()*5);
    for (let j=0; j<steps; j++) {
      if (j>1) u += dir;
      rect(c,u,v-j*2,2,3,j===steps-1?'#c6dc55':j<2?leaf:'#589536');
    }
  }
  for (const [offset,height] of [[-11,15],[0,24],[10,18]]) {
    const c = offset < 0 ? left : offset > 0 ? right : center;
    const u=x+offset, v=y-height+Math.floor(rand()*4);
    rect(c,u,v,2,y-v-2,leaf);
    rect(c,u-3,v+7,4,2,'#438337');
    rect(c,u-4,v+6,3,1,'#b8d94e');
    rect(c,u+2,v+5,3,2,'#549936');
    rect(c,u+4,v+4,2,1,'#c6e668');
    if (kind===0) {
      rect(c,u-3,v-1,8,3,petal);
      rect(c,u-1,v-3,4,7,petal);
      rect(c,u,v-1,2,3,shade);
      rect(c,u,v-1,2,1,'#ffe377');
    } else {
      for (let j=0;j<4;j++) {
        const fx=u+(j%2?0:-2);
        rect(c,fx,v-2*j,4,3,shade);
        rect(c,fx,v-2*j,3,2,petal);
      }
      rect(c,u,v-8,2,3,kind===1?'#fff1a4':'#fbe2ff');
    }
  }
  tuft(center,x-5,y,leaf,'#c1dd56');
  flower(right,x+19,y-5,petal);
  flower(left,x-23,y-2,petal);
}

export function drawTerrain(c, grid) {
  let sheet = groundCache.get(grid);
  if (!sheet) {
    const cols = grid[0].length, rows = grid.length;
    const width = cols * TILE, height = rows * TILE;
    sheet = surface(width, height);
    const g = sheet.getContext('2d');
    const rand = random(80049);
    // Low-frequency changes in patches of clover + shaded mossy woodland perimeter under surrounding forest.
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        const r = roadField(grid, x, y);
        const swath = Math.sin(x * .017 + y * .016) + Math.sin(x * .0084 - y * .035) +
          .45 * Math.cos(x * .046 + y * .054);
        const edgeDist = Math.min(x / TILE, (width - x) / TILE, y / TILE, (height - y) / TILE) +
          0.35 * Math.sin(x * .031 + y * .027);
        let color;
        if (r > .51) color = swath > 1.5 ? '#d4a365' : swath < -1.45 ? '#c59250' : '#c89655';
        else if (r > .47) color = '#ba8646';
        else if (r > .445) color = '#9c6c34';
        else if (r > .415) color = '#7c9d42';
        else if (edgeDist < 2.9) color = swath > 0.6 ? '#548234' : '#47722c';
        else if (edgeDist < 4.2) color = swath > 0.8 ? '#6a9d3a' : '#5e9034';
        else color = swath > 1.1 ? '#85bc44' : swath < -.95 ? '#76ad38' : '#7db43e';
        rect(g, x, y, 2, 2, color);
      }
    }
    for (let i = 0; i < width * height / 118; i++) {
      const x = Math.floor(rand() * width), y = Math.floor(rand() * height);
      const field = roadField(grid, x, y), detail = rand();
      const edgeDist = Math.min(x / TILE, (width - x) / TILE, y / TILE, (height - y) / TILE);
      if (field > .47) {
        if (detail < .16) {
          // 冒险泥土路嵌入式鹅卵石（带深棕像素底边与暖沙高光）
          rect(g, x, y, 5, 3, '#7b552c');
          rect(g, x + 1, y, 3, 2, '#c8a87e');
          rect(g, x + 1, y, 2, 1, '#ead5b4');
        } else if (detail < .34) {
          // 踩踏泥土车辙细纹与暖土高光
          rect(g, x, y, 4 + Math.floor(rand() * 4), 2, '#b48042');
          rect(g, x + 1, y - 1, 3, 1, '#dfb070');
        } else if (detail < .74) {
          rect(g, x, y, 2 + Math.floor(rand() * 4), 1, '#d9a968');
        }
      } else if (field > .395) {
        // 路缘泥草交界碎石与小草簇（自然冒险小径收边）
        rect(g, x, y, 4, 2, '#7d592d');
        rect(g, x, y, 2, 1, '#cfa361');
        if (detail < .28) rect(g, x + 2, y - 1, 2, 2, '#6c9d3c');
      } else if (edgeDist < 3.6) {
        if (detail < .35) tuft(g, x, y, '#385c27', '#68993b');
        else if (detail < .52) {
          oval(g, x, y, 5, 3, '#2f5025');
          oval(g, x - 1, y - 1, 4, 2, '#477631');
          rect(g, x - 2, y - 2, 3, 1, '#6ea142');
        }
      } else if (detail < .14) tuft(g, x, y, '#689c38', '#a1c958');
      else if (detail < .18) {
        rect(g, x - 2, y - 1, 2, 2, '#699e3b');
        rect(g, x, y - 3, 2, 2, '#98c255');
        rect(g, x + 2, y - 1, 2, 2, '#81ba48');
        rect(g, x, y, 1, 2, '#699e3b');
      } else if (detail < .205) {
        const color = ['#fff4c5', '#ffdc78', '#fab897', '#dcd2ff'][Math.floor(rand() * 4)];
        flower(g, x, y, color);
        flower(g, x + 7, y - 3, color);
      } else if (detail < .7) rect(g, x, y, 2 + Math.floor(rand() * 4), 1, '#8bbd4b');
    }
    groundCache.set(grid, sheet);
  }
  c.drawImage(sheet, 0, 0);
}

function pineTier(c, x, y, w, h, rand, colors) {
  const [dark, mid, light, sun] = colors;
  const silhouette = [[x, y - h], [x + 4, y - h + 6]];
  for (let k = 1; k <= 4; k++) {
    const right = x + Math.round(w * k / 4), low = y - h + Math.round(h * k / 4);
    silhouette.push([right - 2, low - 1], [right + 1, low + 2], [right - 6, low + 1]);
  }
  silhouette.push([x + 5, y + 5], [x - 3, y + 4], [x - 10, y + 6], [x - w, y + 1]);
  for (let k = 3; k > 0; k--) {
    const left = x - Math.round(w * k / 4), low = y - h + Math.round(h * k / 4);
    silhouette.push([left + 2, low], [left - 2, low], [left + 3, low - 5]);
  }
  poly(c, silhouette, '#314732');
  poly(c, silhouette.map(([a,b]) => [x + (a - x) * .95, b - (b > y - h + 2 ? 2 : -1)]), dark);
  poly(c, [[x, y-h+2],[x+3,y-h+10],[x+3,y-6],[x+8,y-1],[x-1,y-3],[x-6,y+1],[x-8,y-2],[x-w+4,y]], mid);
  for (let i = 0; i < 16; i++) {
    const depth = .23 + .72 * rand(), spread = (rand() * 1.65 - .95) * depth;
    const px = x + Math.round(spread * w), py = Math.round(y - h + depth * h);
    const length = 2 + Math.floor(rand() * 5);
    line(c, px, py, px - length, py + 2, spread < .24 ? light : mid, 2);
    if (spread < -.03 && i % 3 === 0) rect(c, px - length, py + 1, 3, 1, sun);
  }
}

function pine(c, seed) {
  const rand = random(776 + seed);
  shadow(c, 0, 0, 23, 5);
  box(c, -6, -27, 12, 27, '#825332');
  rect(c,-4,-26,3,24,'#b18046'); rect(c,2,-14,2,14,'#65442d');
  line(c,-4,-3,-9,0,'#69502f',2);
  pineTier(c, 0,-18,32,39,rand,['#365d42','#437c48','#70a34d','#8ec05b']);
  pineTier(c,-1,-33,26,35,rand,['#376444','#4d8850','#75ad53','#9ac869']);
  pineTier(c,-1,-48,20,31,rand,['#39704b','#508d50','#83b75b','#b1d16c']);
  pineTier(c,-2,-61,13,27,rand,['#437849','#619d53','#92c067','#bfd879']);
}

function leafCluster(c,x,y,r,colors,rand) {
  // A faceted fan of ascending ginkgo sprays with a shaded underside.
  const contour = [[-1,-.17],[-.87,-.45],[-.63,-.48],[-.55,-.75],[-.2,-.82],[-.07,-1],
    [.25,-.98],[.4,-.79],[.62,-.77],[.69,-.55],[.89,-.43],[.86,-.23],[1,-.14],
    [.93,.12],[.67,.2],[.5,.37],[.22,.34],[.08,.49],[-.21,.45],[-.37,.32],[-.63,.33],[-.73,.17],[-.92,.12]];
  const points = contour.map(([a,b]) => [Math.round(x+a*r),Math.round(y+b*r)]);
  poly(c,points,'#69502d');
  poly(c,points.map(([a,b]) => [x+(a-x)*.95,y+(b-y)*.94-1]),colors[0]);
  poly(c,points.map(([a,b]) => [x+(a-x)*.91-1,y+(b-y)*.79-4]),colors[1]);
  for (let i=0;i<15;i++) {
    const px = x + (rand()-.5)*r*1.35, py = y-r*.55+rand()*r*.58;
    rect(c,px,py,3,2,colors[2]); rect(c,px+2,py-2,3,2,colors[2]);
    if(i%4===0) rect(c,px,py-1,2,1,colors[3]);
  }
}

function ginkgo(c,seed) {
  const rand=random(62+seed);
  shadow(c,2,0,29,5);
  poly(c,[[-12,0],[-6,-6],[-4,-25],[-11,-33],[-20,-40],[-20,-43],[-8,-37],
    [-2,-33],[0,-57],[5,-57],[5,-35],[16,-43],[22,-53],[24,-51],[20,-40],[7,-27],[6,-8],[12,0]],'#583f30');
  line(c,-4,-2,1,-32,'#a16c40',3); line(c,0,-31,2,-54,'#bc8b50',2);
  line(c,5,-28,19,-42,'#8d603d',2); line(c,-3,-23,-14,-37,'#c19554',2);
  const ochre=['#bf822f','#dfa538','#f1c447','#ffdc6b'];
  const yellow=['#cb9231','#e9b541','#fbd054','#ffe389'];
  leafCluster(c,15,-52,23,ochre,rand); leafCluster(c,-14,-48,22,ochre,rand);
  leafCluster(c,-25,-56,16,yellow,rand); leafCluster(c,0,-61,27,yellow,rand);
  leafCluster(c,20,-63,17,yellow,rand); leafCluster(c,-9,-71,18,['#dca439','#f5c44c','#ffdc64','#ffec97'],rand);
}

export function drawTree(c, x, y, kind = 'pine', seed = 0) {
  const variant = Math.abs(Math.trunc(seed)) % 8;
  stamp(c,kind + ':' + variant,x,y,100,108,50,98,g => {
    if (variant % 2) g.scale(-1,1);
    if (kind === 'ginkgo') ginkgo(g,variant);
    else pine(g,variant);
  });
}

const CRIMSON = '#a92342';
const CYAN = '#6ceaf1';
const CREAM = '#fff0c3';

function atFeet(c, x, y, rx, ry) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  shadow(c, 0, 0, rx, ry);
}

function wood(c, x, y, w, h, fill = '#ab7049') {
  box(c, x, y, w, h, fill, WOOD);
  rect(c, x + 1, y + 1, w - 2, 1, '#d99a61');
  rect(c, x + 2, y + h - 2, w - 4, 1, '#805139');
}

function sparkle(c, x, y, time, color = GOLD) {
  star(c, x, y + Math.round(Math.sin(time * 3) * 2), 1 + Number(Math.sin(time * 5) > .2), color);
}

let sjtuGateImg = null;
function getSjtuGateImage() {
  if (!sjtuGateImg && typeof Image !== 'undefined') {
    sjtuGateImg = new Image();
    sjtuGateImg.decoding = 'async';
    sjtuGateImg.src = new URL('./sjtu-gate.png?v=20261211', import.meta.url).href;
  }
  return sjtuGateImg;
}
if (typeof Image !== 'undefined') getSjtuGateImage();

export function drawSiyuanGate(c, x, y, drawW = 216) {
  const gateImg = getSjtuGateImage();
  if (gateImg && gateImg.complete && gateImg.naturalWidth > 0) {
    atFeet(c, x, y, Math.round(drawW * 0.46), Math.round(drawW * 0.042));
    const prevSmooth = c.imageSmoothingEnabled;
    c.imageSmoothingEnabled = false;
    const drawH = Math.round((gateImg.naturalHeight / gateImg.naturalWidth) * drawW);
    const footPad = Math.round(drawW * 0.12);
    c.drawImage(gateImg, -Math.round(drawW / 2), -drawH + footPad, drawW, drawH);
    c.imageSmoothingEnabled = prevSmooth;
    c.restore();
    return;
  }
  atFeet(c, x, y, 69, 7);
  for (const side of [-1, 1]) {
    const p = side * 38;
    box(c, p - 11, -7, 22, 7, '#b5b5a7');
    box(c, p - 7, -50, 14, 45, '#f4edde');
    rect(c, p + 3, -48, 3, 41, '#c6c4b9');
    box(c, p - 8, -47, 16, 5, CRIMSON);
    box(c, p - 8, -11, 16, 5, '#e1dccb');
  }
  box(c, -51, -61, 102, 16, CRIMSON);
  rect(c, -48, -59, 96, 2, '#ee6c57');
  for (let i = -46; i < 49; i += 8) rect(c, i, -48, 3, 2, GOLD);
  const roof = [[-62,-66],[-65,-75],[-53,-70],[-43,-74],[-34,-88],[-28,-91],
    [28,-91],[34,-88],[43,-74],[53,-70],[65,-75],[62,-66],[50,-63],[-50,-63]];
  poly(c, roof, '#262a35');
  poly(c, [[-60,-67],[-61,-72],[-53,-68],[-42,-72],[-32,-87],[-27,-89],
    [27,-89],[32,-87],[42,-72],[53,-68],[61,-72],[60,-67],[50,-65],[-50,-65]], '#4d5361');
  for (let i = -30; i <= 30; i += 5) {
    line(c, i * .9, -88, i * 1.42, -66, '#303644');
    line(c, i * .9 + 1, -86, i * 1.42 + 1, -68, '#687483');
  }
  rect(c, -29, -91, 58, 2, '#89909a');
  box(c, -19, -63, 38, 16, GOLD);
  rect(c, -17, -61, 34, 12, '#6d2438');
  text(c, 'SJTU', 0, -55, 10, '#ffdc85');
  box(c, 48, -5, 57, 5, '#a8a99b');
  box(c, 50, -21, 53, 17, '#dcdace');
  rect(c, 52, -19, 49, 1, '#f5f0df');
  text(c, '东川路800号', 76, -12, 8, '#593844', 48);
  c.restore();
}

export function drawPortal(c, x, y, { color = CYAN, main = false, time = 0, hovered = false } = {}) {
  const accent = main ? CYAN : color;
  const rx = main ? 25 : 17;
  const ry = main ? 31 : 22;
  const archBaseY = -12;
  const center = archBaseY - ry;
  const topY = center - ry;
  const pillarW = main ? 10 : 7;
  const outerW = rx + pillarW + 4;
  const pulse = 0.72 + 0.28 * Math.sin(time * 3.6);
  const stoneOutline = '#1e2738';
  const stoneDark = '#3f4d63';
  const stoneMid = '#647691';
  const stoneLight = '#9ab0c9';
  const stoneSun = '#cedceb';

  atFeet(c, x, y, outerW + 4, 6);

  // 1. 地面柔和法阵溢光（随时间脉动，悬停更明亮）
  c.save();
  c.globalAlpha *= (hovered ? 0.34 : 0.2) * pulse;
  oval(c, 0, 1, outerW + 6, 8, accent);
  c.restore();

  // 2. 苔藓石雕台阶底座（双层阶梯 + 嵌光符文槽）
  box(c, -outerW - 2, -7, (outerW + 2) * 2, 7, stoneDark, stoneOutline);
  rect(c, -outerW, -6, outerW * 2, 1, stoneLight);
  box(c, -outerW + 3, -13, (outerW - 3) * 2, 7, stoneMid, stoneOutline);
  rect(c, -outerW + 5, -12, (outerW - 5) * 2, 1, stoneSun);
  rect(c, -rx + 2, -10, (rx - 2) * 2, 2, '#1b263b');
  rect(c, -rx + 4, -10, (rx - 4) * 2, 2, hovered ? '#ffffff' : accent);
  rect(c, -rx + 8, -4, (rx - 8) * 2, 1, accent);

  // 3. 石雕遗迹尖拱门框外廓（层次厚重石块 + 阳光斜照高光）
  const archPts = [
    [-rx - pillarW, archBaseY],
    [-rx - pillarW, center + 3],
    [-rx - pillarW + 4, topY + 6],
    [-10, topY - (main ? 9 : 6)],
    [0, topY - (main ? 13 : 9)],
    [10, topY - (main ? 9 : 6)],
    [rx + pillarW - 4, topY + 6],
    [rx + pillarW, center + 3],
    [rx + pillarW, archBaseY]
  ];
  poly(c, archPts, stoneOutline);
  const innerArchPts = archPts.map(([px, py]) => [
    px === 0 ? 0 : px - Math.sign(px) * 1.5,
    py === archBaseY ? archBaseY - 1 : py + 1.5
  ]);
  poly(c, innerArchPts, stoneMid);
  poly(c, [
    [-rx - pillarW + 2, archBaseY - 1],
    [-rx - pillarW + 2, center + 3],
    [-rx - pillarW + 6, topY + 7],
    [-8, topY - (main ? 7 : 4)],
    [0, topY - (main ? 10 : 7)],
    [0, topY - (main ? 5 : 3)],
    [-rx - 2, center],
    [-rx - 2, archBaseY - 1]
  ], stoneLight);
  poly(c, [
    [rx + 2, archBaseY - 1],
    [rx + 2, center],
    [rx + pillarW - 5, topY + 7],
    [rx + pillarW - 2, center + 3],
    [rx + pillarW - 2, archBaseY - 1]
  ], stoneDark);

  // 4. 石柱砖缝与发光符文刻槽 + 遗迹小青苔
  for (const side of [-1, 1]) {
    const px = side < 0 ? -rx - pillarW + 2 : rx + 1;
    for (let sy = archBaseY - 6; sy > center + 2; sy -= 7) {
      rect(c, px, sy, pillarW - 3, 1, stoneOutline);
      rect(c, px, sy + 1, pillarW - 4, 1, side < 0 ? stoneSun : stoneMid);
    }
    const runeX = side < 0 ? -rx - Math.ceil(pillarW / 2) : rx + Math.floor(pillarW / 2) - 1;
    rect(c, runeX, center + 4, 2, ry - 8, '#172338');
    const runeGlow = hovered ? '#ffffff' : accent;
    for (let ryPos = center + 6; ryPos < archBaseY - 4; ryPos += 5) {
      rect(c, runeX, ryPos, 2, 3, runeGlow);
    }
    rect(c, side < 0 ? -outerW + 1 : outerW - 5, -13, 4, 2, '#588c38');
    rect(c, side < 0 ? -outerW + 2 : outerW - 4, -14, 2, 2, '#86bd46');
  }

  // 5. 拱门内侧深邃星空漩涡（多层星云旋臂 + 微型闪烁星点 + 发光内缘）
  oval(c, 0, center + 2, rx + 2, ry + 1, '#182238');
  oval(c, 0, center + 2, rx, ry - 1, '#0c142b');
  c.save();
  c.globalAlpha *= hovered ? 0.55 : 0.36;
  oval(c, 0, center + 2, rx - 1, ry - 2, accent);
  c.restore();
  oval(c, 0, center + 2, rx - 3, ry - 4, '#111d3d');

  const arms = main ? 4 : 3;
  for (let arm = 0; arm < arms; arm++) {
    let prevX = 0, prevY = center + 2;
    const steps = main ? 22 : 16;
    for (let i = 1; i <= steps; i++) {
      const t = i / (steps + 1);
      const angle = time * (hovered ? 3.2 : 2.2) + arm * TAU / arms + t * 5.2;
      const px = Math.cos(angle) * t * (rx - 3);
      const py = center + 2 + Math.sin(angle) * t * (ry - 4);
      const segColor = i < 5 ? '#f0ffff' : i < 11 ? accent : (main ? '#4a88e8' : accent);
      line(c, prevX, prevY, px, py, segColor, i < 8 ? 2 : 1);
      prevX = px;
      prevY = py;
    }
  }
  const coreR = (main ? 4 : 3) + Number(Math.sin(time * 6) > 0.35);
  oval(c, 0, center + 2, coreR + 2, coreR + 1, accent);
  oval(c, 0, center + 2, coreR, Math.max(2, coreR - 1), '#f2ffff');

  for (let i = 0; i < (main ? 6 : 4); i++) {
    const a = time * 0.9 + i * 1.7;
    const sx = Math.round(Math.cos(a * 1.3 + i) * (rx - 6));
    const sy = Math.round(center + 2 + Math.sin(a + i * 2.1) * (ry - 7));
    rect(c, sx, sy, 1, 1, i % 2 === 0 ? '#ffffff' : GOLD);
  }

  // 6. 拱顶镶嵌宝石 / 交大金色冠徽
  const gemY = topY - (main ? 7 : 5);
  if (main) {
    poly(c, [[-11, gemY + 5], [-7, gemY - 2], [0, gemY - 6], [7, gemY - 2], [11, gemY + 5]], stoneOutline);
    poly(c, [[-9, gemY + 4], [-6, gemY - 1], [0, gemY - 4], [6, gemY - 1], [9, gemY + 4]], '#d99e28');
    rect(c, -6, gemY + 1, 12, 2, '#ffe382');
    const floatY = Math.round(Math.sin(time * 3.5) * 1.5);
    poly(c, [[0, gemY - 12 + floatY], [5, gemY - 5 + floatY], [0, gemY + 2 + floatY], [-5, gemY - 5 + floatY]], stoneOutline);
    poly(c, [[0, gemY - 10 + floatY], [4, gemY - 5 + floatY], [0, gemY + floatY], [-4, gemY - 5 + floatY]], CYAN);
    rect(c, -1, gemY - 8 + floatY, 2, 4, '#f0ffff');
    for (const side of [-1, 1]) {
      const lx = side * (outerW + 2);
      box(c, lx - 4, -22, 8, 16, stoneMid, stoneOutline);
      rect(c, lx - 3, -21, 3, 14, stoneLight);
      box(c, lx - 5, -24, 10, 3, stoneSun, stoneOutline);
      const fy = -27 + Math.round(Math.sin(time * 5 + side) * 1.2);
      poly(c, [[lx, fy - 5], [lx + 4, fy], [lx, fy + 4], [lx - 4, fy]], stoneOutline);
      poly(c, [[lx, fy - 4], [lx + 3, fy], [lx, fy + 3], [lx - 3, fy]], hovered ? '#ffffff' : GOLD);
      rect(c, lx - 1, fy - 2, 2, 2, '#fffef0');
    }
    box(c, -38, topY - 35, 76, 15, '#1e2f47', stoneOutline);
    rect(c, -36, topY - 33, 72, 1, '#6c92b8');
    rect(c, -36, topY - 22, 72, 1, '#121c2b');
    rect(c, -36, topY - 33, 2, 2, GOLD);
    rect(c, 34, topY - 33, 2, 2, GOLD);
    text(c, '全部副本·49', 0, topY - 27, 10, '#e8fcff');
  } else {
    poly(c, [[0, gemY - 7], [5, gemY - 1], [0, gemY + 5], [-5, gemY - 1]], stoneOutline);
    poly(c, [[0, gemY - 5], [4, gemY - 1], [0, gemY + 3], [-4, gemY - 1]], accent);
    rect(c, -1, gemY - 4, 2, 3, '#f5ffff');
  }

  // 7. 门框四周缓缓升起的魔法星尘粒子
  for (let i = 0; i < (main ? 6 : 3); i++) {
    const prog = (time * 0.45 + i / (main ? 6 : 3)) % 1;
    const sx = Math.sin(i * 2.4 + time * 1.2) * (rx + 5);
    const sy = archBaseY - prog * (ry * 2 + 12);
    sparkle(c, sx, sy, time + i, hovered ? '#ffffff' : (i % 2 === 0 ? accent : GOLD));
  }

  c.restore();
}

export function drawCalendarKiosk(c, x, y, { badgeText = '赛程日历', time = 0, hovered = false } = {}) {
  atFeet(c, x, y, 28, 5);
  wood(c, -22, -20, 7, 20);
  wood(c, 15, -20, 7, 20);
  wood(c, -29, -61, 58, 45);
  box(c, -24, -56, 48, 36, '#fff1ce');
  rect(c, -23, -55, 46, 11, CRIMSON);
  text(c, '赛程', 0, -49, 8, CREAM);
  for (const p of [-14, 12]) box(c, p, -61, 4, 9, '#7c8992');
  text(c, badgeText, -7, -35, 11, '#533b35', 29);
  const sand = Math.floor(time * 3) % 4;
  poly(c, [[10,-39],[21,-39],[21,-35],[17,-31],[21,-27],[21,-23],[10,-23],
    [10,-27],[14,-31],[10,-35]], '#523b36');
  poly(c, [[11,-38],[20,-38],[19,-35],[16,-32],[12,-35]], '#ffe3a0');
  poly(c, [[16,-30],[20,-26],[20,-24],[11,-24],[11,-26]], '#fff3ce');
  rect(c, 12, -25 - sand, 7, sand + 1, '#ecae4d');
  rect(c, 15, -31 + sand, 1, 1, GOLD);
  if (hovered) sparkle(c, 27, -56, time);
  c.restore();
}

function crystal(c, x, y, color) {
  poly(c, [[x,y-15],[x+6,y-9],[x+4,y-2],[x,y],[x-5,y-3],[x-6,y-9]], INK);
  poly(c, [[x,y-13],[x+5,y-9],[x+3,y-3],[x,y-1],[x-4,y-4],[x-5,y-9]], color);
  line(c, x, y - 12, x - 3, y - 6, '#fff2ff');
  line(c, x, y - 7, x, y - 2, '#ffffff');
}

export function drawSkillStall(c, x, y, { time = 0, hovered = false } = {}) {
  atFeet(c, x, y, 38, 6);
  wood(c, -34, -59, 68, 42, '#68483e');
  for (const p of [-32, 28]) wood(c, p, -58, 5, 58);
  wood(c, -31, -23, 62, 22);
  for (let i = -23; i < 27; i += 9) rect(c, i, -18, 1, 15, '#8c593f');
  wood(c, -39, -25, 78, 7, '#c18a53');
  poly(c, [[-39,-49],[-32,-65],[32,-65],[39,-49],[38,-43],[-38,-43]], '#33243e');
  poly(c, [[-38,-49],[-31,-64],[31,-64],[38,-49],[37,-45],[-37,-45]], '#854fb2');
  for (let i = -29; i < 30; i += 15) {
    poly(c, [[i,-64],[i+7,-64],[i*1.2+8,-49],[i*1.2+7,-45],[i*1.2,-45],[i*1.2-1,-49]], '#c087dc');
  }
  rect(c, -36, -50, 72, 1, '#e1adef');
  crystal(c, -24, -25, '#b88afb');
  crystal(c, -15, -25, CYAN);
  for (const [i, color] of ['#af3c5d','#297e9a','#a976b4'].entries()) {
    box(c, -4 + i * 7, -37 + i % 2 * 3, 7, 12 - i % 2 * 3, color);
    rect(c, -2 + i * 7, -32, 3, 1, GOLD);
  }
  box(c, 18, -31, 14, 6, CREAM, WOOD);
  rect(c, 24, -30, 2, 4, CRIMSON);
  sparkle(c, -22, -39, time, hovered ? '#ffffff' : '#dba8ff');
  c.restore();
}

export function drawStarTable(c, x, y, { time = 0, hovered = false } = {}) {
  atFeet(c, x, y, 34, 6);
  for (const p of [-26, 19]) wood(c, p, -20, 7, 20);
  wood(c, -27, -13, 54, 5);
  wood(c, -35, -27, 70, 12);
  box(c, -26, -28, 52, 5, '#193a55');
  poly(c, [[-24,-27],[-18,-52],[18,-52],[24,-27]], 'rgba(70,193,255,.24)');
  oval(c, 0, -40, 25, 14, 'rgba(53,172,249,.28)');
  line(c, -20, -40, 20, -40, '#56a7d4');
  line(c, 0, -52, 0, -28, '#56a7d4');
  const dots = [[-17,-37],[-9,-46],[2,-42],[11,-49],[17,-39],[7,-33]];
  for (let i = 1; i < dots.length; i++) line(c, ...dots[i - 1], ...dots[i], '#89d8fa');
  for (const [px, py] of dots) star(c, px, py, 1, '#d6ffff');
  for (let i = 0; i < 3; i++) {
    const angle = time * 1.5 + i * TAU / 3;
    sparkle(c, Math.cos(angle) * 27, -41 + Math.sin(angle) * 14, time + i, hovered ? '#fff' : CYAN);
  }
  c.restore();
}

export function drawBulletinBoard(c, x, y, { time = 0, hovered = false } = {}) {
  atFeet(c, x, y, 35, 5);
  for (const p of [-28, 21]) wood(c, p, -51, 7, 51);
  wood(c, -37, -60, 74, 45);
  box(c, -32, -53, 64, 33, '#d9a974', WOOD);
  wood(c, -40, -63, 80, 8, '#90543c');
  text(c, 'SJTU', 0, -59, 7, CREAM);
  for (const [px, py, w, h, color] of [
    [-28,-48,14,12,'#ffdb7f'], [-25,-34,17,11,'#a7d8cc'], [-9,-49,23,26,'#fff2d9'],
    [16,-48,13,12,'#ffc2ba'], [15,-34,14,10,'#d1bcf3'],
  ]) {
    rect(c, px + 1, py + 1, w, h, '#a97753');
    rect(c, px, py, w, h, color);
    rect(c, px + Math.floor(w / 2), py, 2, 2, CRIMSON);
    for (let lineY = py + 5; lineY < py + h - 2; lineY += 3) {
      rect(c, px + 3, lineY, w - 6 - (lineY % 2) * 2, 1, '#a98574');
    }
  }
  rect(c, 7, -29, 4, 4, '#d65e58');
  if (hovered) sparkle(c, 30, -57, time);
  c.restore();
}

function trophy(c, x, y, color) {
  box(c, x - 8, y - 16, 16, 7, color, '#644335');
  rect(c, x - 6, y - 14, 12, 3, '#664f3c');
  poly(c, [[x-6,y-18],[x+6,y-18],[x+5,y-10],[x+2,y-7],[x+2,y-4],
    [x+5,y-4],[x+5,y],[x-5,y],[x-5,y-4],[x-2,y-4],[x-2,y-7],[x-5,y-10]], '#644335');
  poly(c, [[x-5,y-17],[x+5,y-17],[x+4,y-11],[x+1,y-8],[x+1,y-3],
    [x+4,y-3],[x+4,y-1],[x-4,y-1],[x-4,y-3],[x-1,y-3],[x-1,y-8],[x-4,y-11]], color);
  rect(c, x - 3, y - 16, 2, 5, '#fff2a9');
}

export function drawTrophyRack(c, x, y, { time = 0, hovered = false } = {}) {
  atFeet(c, x, y, 34, 5);
  wood(c, -35, -63, 70, 62, '#895a44');
  box(c, -30, -57, 60, 52, '#604238', WOOD);
  for (const py of [-36, -12, -5]) wood(c, -33, py, 66, 5);
  trophy(c, -19, -36, '#efa840');
  trophy(c, 0, -36, GOLD);
  trophy(c, 19, -36, '#f4be54');
  for (const p of [-22, -9]) {
    line(c, p - 3, -30, p, -22, CRIMSON, 2);
    line(c, p + 3, -30, p, -22, '#e96662', 2);
    oval(c, p, -20, 4, 4, '#754e36');
    oval(c, p, -20, 3, 3, GOLD);
  }
  for (const [i, color] of ['#446f9d','#436f65','#a74561','#895295'].entries()) {
    const px = 3 + 6 * i;
    box(c, px, -28, 6, 16, color);
    rect(c, px + 2, -25, 2, 5, CREAM);
  }
  sparkle(c, hovered ? 19 : 4, -52, time);
  c.restore();
}

export function drawRoadSignpost(c, x, y, { inWater = false, dir = 'up', label = '', sublabel = '', color = '#22b8cf', time = 0, hovered = false } = {}) {
  const lift = hovered ? -2 : 0;
  const sway = Math.round(Math.sin(time * 2.1 + (dir === 'left' ? 1 : dir === 'right' ? 2.4 : 0)) * 0.5);
  const lanternGlow = 0.72 + 0.28 * Math.sin(time * 4.2 + (dir === 'right' ? 2 : 0));
  const postX = dir === 'left' ? 26 : dir === 'right' ? -33 : -36;
  const postCx = postX + 3;
  const bx = dir === 'left' ? -6 : dir === 'right' ? 6 : 4;

  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (inWater) {
    rect(c, postCx - 4, 0, 9, 6, '#358a9f');
    rect(c, postCx - 11, 0, 22, 2, '#78b8c7');
    rect(c, postCx - 7, 3, 14, 1, '#d2f1ef');
    rect(c, postCx - 4, 6, 8, 1, '#78b8c7');
  } else {
    // 地面投影：木桩根部实影 + 悬挂木牌下方柔影
    shadow(c, bx, 1, 28, 4);
    shadow(c, postCx, 0, 14, 4);

    // 1. 路边青苔树根、小卵石与野花底座（冒险像素质感，木桩牢牢扎根土中）
    rect(c, postCx - 10, -1, 20, 2, '#43682a');
    tuft(c, postCx - 13, 1, '#4b782e', '#92c94f');
    tuft(c, postCx + 6, 1, '#4b782e', '#92c94f');
    rect(c, postCx - 9, -2, 5, 2, '#6f6c64');
    rect(c, postCx - 8, -2, 3, 1, '#cbc8bc');
    rect(c, postCx + 5, -2, 4, 2, '#78756c');
    rect(c, postCx + 6, -2, 2, 1, '#bdbab0');
    flower(c, postCx + 11, -2, dir === 'left' ? '#e2d6ff' : dir === 'right' ? '#ffe07d' : '#fff6c8');
  }

  c.save();
  c.translate(0, lift);

  // 浓郁手工原木色盘（仿角色与交大校门深棕像素描边 + 多层木板纹理与木结节）
  const barkInk = '#2d1911';
  const barkDeep = '#5c341d';
  const barkMid = '#874f2c';
  const barkLight = '#b77442';
  const barkSun = '#dfaa6c';
  const plankFill = hovered ? '#d69752' : '#c08040';
  const plankHi = hovered ? '#f7d894' : '#e4b36e';
  const plankMid = hovered ? '#c78846' : '#ae6f35';
  const plankDeep = '#875024';
  const plankSeam = '#5e3419';

  // 2. 粗犷手工原木弯臂悬架（粗木柱 + 年轮木帽 + 树皮纹 + 斜撑木榫 + 青苔绿藤）
  const armLeft = dir === 'left' ? -46 : dir === 'right' ? -35 : -38;
  const armRight = dir === 'left' ? 35 : dir === 'right' ? 46 : 44;

  // 主木桩（含纵向树皮暗纹与节疤）
  box(c, postX, -57, 8, 57, barkMid, barkInk);
  rect(c, postX + 1, -56, 2, 55, barkLight);
  rect(c, postX + 1, -56, 1, 55, barkSun);
  rect(c, postX + 5, -56, 2, 55, barkDeep);
  rect(c, postX + 3, -34, 2, 5, barkDeep); // 木桩树皮节疤
  rect(c, postX + 3, -33, 1, 2, barkLight);
  // 桩顶原木榫帽
  box(c, postX - 1, -61, 10, 5, barkLight, barkInk);
  rect(c, postX, -60, 8, 1, barkSun);
  rect(c, postX, -57, 8, 1, barkDeep);
  // 缠绕青苔藤蔓
  rect(c, postX + 1, -18, 6, 2, '#44762d');
  rect(c, postX + 2, -20, 3, 2, '#78b442');
  rect(c, postX + 4, -15, 3, 2, '#5a9436');

  // 横木梁（原木削棱 + 树皮横纹 + 铁箍）
  box(c, armLeft, -55, armRight - armLeft, 7, barkMid, barkInk);
  rect(c, armLeft + 1, -54, armRight - armLeft - 2, 2, barkLight);
  rect(c, armLeft + 2, -54, armRight - armLeft - 4, 1, barkSun);
  rect(c, armLeft + 1, -50, armRight - armLeft - 2, 1, barkDeep);
  // 梁端铸铁包箍
  rect(c, postX - 1, -55, 10, 7, '#343b49');
  rect(c, postX, -54, 8, 5, '#59657a');
  rect(c, postX + 1, -54, 6, 1, '#9fb0c8');
  rect(c, postX + 3, -52, 2, 2, GOLD);

  // 斜撑原木托
  if (dir === 'left') {
    line(c, postX, -41, postX - 11, -49, barkInk, 3);
    line(c, postX, -41, postX - 10, -49, barkLight, 1);
  } else {
    line(c, postX + 7, -41, postX + 18, -49, barkInk, 3);
    line(c, postX + 7, -41, postX + 17, -49, barkLight, 1);
  }

  // 3. 手工拼接厚木板雕花悬牌（三块横拼木板质感 + 切角盾形轮廓 + 清晰木纹与铁钉，无箭头！）
  for (const chainX of [bx - 22, bx + 22]) {
    rect(c, chainX, -49, 2, 6, '#2d3440');
    rect(c, chainX, -47, 1, 2, '#c8d6e6');
  }

  c.save();
  c.translate(sway, 0);
  const plaqueOuter = [
    [bx - 34, -44], [bx - 16, -47], [bx + 16, -47], [bx + 34, -44],
    [bx + 41, -38], [bx + 41, -24], [bx + 35, -18],
    [bx + 14, -16], [bx, -14], [bx - 14, -16],
    [bx - 35, -18], [bx - 41, -24], [bx - 41, -38]
  ];
  const plaqueInner = [
    [bx - 33, -43], [bx - 15, -46], [bx + 15, -46], [bx + 33, -43],
    [bx + 39, -37], [bx + 39, -25], [bx + 34, -19],
    [bx + 13, -17], [bx, -15], [bx - 13, -17],
    [bx - 34, -19], [bx - 39, -25], [bx - 39, -37]
  ];
  poly(c, plaqueOuter, barkInk);
  poly(c, plaqueInner, plankFill);

  // 分层拼接原木条带（上板明、中板暖、下板沉，带清晰木板接缝与木纹结节）
  rect(c, bx - 32, -44, 64, 2, plankHi);
  rect(c, bx - 37, -38, 74, 8, plankMid);
  rect(c, bx - 38, -37, 76, 1, plankSeam); // 上中板拼缝
  rect(c, bx - 37, -36, 74, 1, plankHi);   // 接缝下缘高光
  rect(c, bx - 38, -28, 76, 1, plankSeam); // 中下板拼缝
  rect(c, bx - 37, -27, 74, 1, plankHi);
  rect(c, bx - 33, -20, 66, 2, plankDeep);
  // 细微手工木纹与原木结节像素点
  rect(c, bx - 29, -41, 14, 1, plankDeep);
  rect(c, bx + 14, -40, 13, 1, plankDeep);
  rect(c, bx - 32, -32, 9, 1, plankSeam);
  rect(c, bx + 22, -23, 10, 1, plankDeep);
  rect(c, bx - 35, -24, 3, 2, plankSeam); // 左下小木结
  // 四角复古锻铁包钉
  for (const [rx, ry] of [[bx - 35, -39], [bx + 33, -39], [bx - 34, -23], [bx + 32, -23]]) {
    rect(c, rx, ry, 2, 2, '#3a4252');
    rect(c, rx, ry, 1, 1, '#c8d6e6');
  }

  // 4. 顶部专属冒险木雕区域徽饰（取代箭头）
  if (dir === 'up') {
    poly(c, [[bx - 13, -47], [bx, -53], [bx + 13, -47]], barkInk);
    poly(c, [[bx - 11, -47], [bx, -51], [bx + 11, -47]], '#3b4e68');
    poly(c, [[bx, -52], [bx + 4, -48], [bx, -44], [bx - 4, -48]], barkInk);
    poly(c, [[bx, -51], [bx + 3, -48], [bx, -45], [bx - 3, -48]], color);
    rect(c, bx - 1, -50, 2, 2, '#e8ffff');
  } else if (dir === 'left') {
    box(c, bx - 8, -52, 16, 7, '#6f3396', barkInk);
    rect(c, bx - 6, -51, 5, 5, '#f6ebd0');
    rect(c, bx + 1, -51, 5, 5, '#fff7e0');
    rect(c, bx - 1, -52, 2, 7, GOLD);
    star(c, bx, -54, 1, '#ffe066');
  } else {
    poly(c, [[bx - 12, -47], [bx - 8, -52], [bx + 8, -52], [bx + 12, -47]], barkInk);
    poly(c, [[bx - 10, -47], [bx - 7, -51], [bx + 7, -51], [bx + 10, -47]], CRIMSON);
    rect(c, bx - 5, -50, 10, 1, GOLD);
    star(c, bx, -54, 1, GOLD);
  }

  // 牌面深烙木刻字（高对比清晰易读）
  text(c, label, bx, -33, 10, '#2a1408');
  if (sublabel) text(c, sublabel, bx, -23, 7.5, '#592d14');
  c.restore();

  // 5. 横梁末梢垂挂的迷你发光冒险小提灯
  const lanX = dir === 'left' ? armLeft + 3 : armRight - 4;
  rect(c, lanX, -49, 1, 5, '#2d3440');
  c.save();
  c.globalAlpha *= (hovered ? 0.36 : 0.2) * lanternGlow;
  oval(c, lanX, -41, 7, 6, dir === 'up' ? CYAN : dir === 'left' ? '#d094ff' : GOLD);
  c.restore();
  box(c, lanX - 3, -44, 7, 7, '#2a3442', barkInk);
  rect(c, lanX - 2, -43, 5, 5, dir === 'up' ? CYAN : dir === 'left' ? '#d8a6ff' : '#ffd866');
  rect(c, lanX - 1, -42, 2, 2, '#ffffff');

  if (hovered) {
    sparkle(c, bx + 36, -45, time, GOLD);
    sparkle(c, bx - 36, -42, time + 1.1, color);
  }
  c.restore();
  c.restore();
}

export function drawCampTent(c, x, y) {
  atFeet(c, x, y, 45, 7);
  poly(c, [[-48,0],[-20,-49],[10,-57],[42,-10],[31,0]], '#54362f');
  poly(c, [[-46,-1],[-20,-47],[9,-55],[40,-10],[30,-1]], '#ef9855');
  poly(c, [[-46,-1],[-20,-47],[7,-1]], '#de7040');
  poly(c, [[-33,-1],[-20,-40],[-6,-1]], '#593832');
  poly(c, [[-28,-1],[-20,-31],[-12,-1]], '#9d5d3e');
  rect(c, -25, -7, 11, 2, GOLD);
  line(c, -20, -47, 9, -55, '#ffd08b', 2);
  line(c, 9, -54, 39, -10, '#c16c40');
  line(c, 12, -49, 46, -1, '#9d674a');
  rect(c, 45, -4, 2, 4, WOOD);
  for (const [px, py, w] of [[18,-23,19],[12,-13,20],[31,-11,17]]) {
    wood(c, px, py, w, 12);
    line(c, px + 2, py + 2, px + w - 3, py + 9, '#805139', 2);
    rect(c, px + 2, py + 8, 2, 1, '#f0b678');
  }
  c.restore();
}

const NPC_ANIM_FILES = {
  mentor: 'npc-mentor-anim.png',
  detective: 'npc-detective-anim.png',
  inspector: 'npc-inspector-anim.png'
};

const NPC_IDLE_SEQ = [0, 0, 1, 1, 0, 3, 0, 1, 2, 1, 0, 3];
const npcAnimCache = new Map();

function getNpcAnimSheet(variant = 'mentor') {
  const file = NPC_ANIM_FILES[variant] || NPC_ANIM_FILES.mentor;
  let img = npcAnimCache.get(variant);
  if (!img && typeof Image !== 'undefined') {
    img = new Image();
    img.decoding = 'async';
    img.src = new URL(`./${file}?v=20261211`, import.meta.url).href;
    npcAnimCache.set(variant, img);
  }
  return img || null;
}

if (typeof Image !== 'undefined') {
  Object.keys(NPC_ANIM_FILES).forEach(v => getNpcAnimSheet(v));
}

export function drawNpc(c, x, y, { variant = 'mentor', time = 0, hovered = false } = {}) {
  atFeet(c, x, y, 11, 3);
  if (hovered) c.translate(0, -2);
  const offset = variant === 'detective' ? 3 : variant === 'inspector' ? 7 : 0;
  const beat = (Math.floor(Math.max(0, time) * 3.0) + offset) % NPC_IDLE_SEQ.length;
  const colIdx = NPC_IDLE_SEQ[beat];
  const sheet = getNpcAnimSheet(variant);
  if (sheet && sheet.complete && sheet.naturalWidth > 0) {
    const prevSmooth = c.imageSmoothingEnabled;
    c.imageSmoothingEnabled = false;
    c.drawImage(sheet, colIdx * 64, 0, 64, 64, -32, -60, 64, 64);
    c.imageSmoothingEnabled = prevSmooth;
  }
  if (hovered) {
    sparkle(c, 18, -50, time, GOLD);
    sparkle(c, -16, -42, time + 1.2, CYAN);
  }
  c.restore();
}

export const HERO_SKINS = [
  { id: 'knight', name: '交大像素骑士', tag: '经典红披风', desc: '蓝光护目镜 · 交大红披风 · 像素光剑' },
  { id: 'iceblue', name: '冰蓝星发少女', tag: '蕾丝卷发', desc: '白蕾丝发饰 · 冰蓝长卷发 · 蓝白围裙洋装' },
  { id: 'limebun', name: '青丝绯影', tag: '绯带蝶簪', desc: '浅青长发 · 绯红发带紫蝶簪 · 暗紫绯尾洋装' },
  { id: 'scholar', name: '银杏极客学霸', tag: '交大银杏', desc: '深海卫衣 · 圆框眼镜 · 金黄银杏围巾' },
  { id: 'jufufu', name: '橘福福', tag: '橘猫希人', desc: '金橘长发 · 圆虎耳翠瞳 · 藏蓝蝴蝶结蓬松虎尾' }
];

export const PET_SKINS = [
  { id: 'tabby', name: '围巾橘猫', tag: '黄格围巾', lines: ['喵~ 思源致远!', '橘猫巡逻中~', '点击北侧漩涡进副本!', '双击加速冲刺!'] },
  { id: 'leopard', name: '雪豹宝宝', tag: '棕绒围巾', lines: ['嗷呜~ 一起刷题!', '高海拔冷静思考!', '雪豹陪你冲国奖!', '双击加速冲刺!'] },
  { id: 'reindeer', name: '围巾驯鹿', tag: '红绿围巾', lines: ['叮铃~ 赛程别忘啦!', '全速奔向国奖!', '哒哒哒~ 出发!', '看看赛程日历吧!'] },
  { id: 'penguin', name: '粉围巾企鹅', tag: '粉红围巾', lines: ['啪嗒啪嗒~', '写代码手不冷!', '一起去星图沙盘!', '双击加速冲刺!'] },
  { id: 'silverfox', name: '蓝围巾小银狐', tag: '钴蓝围巾', lines: ['嗷呜~ 算法AC!', '敏锐锁定目标!', '去课程技能库看看!', '双击加速冲刺!'] },
  { id: 'samoyed', name: '绿围巾白柴', tag: '青绿围巾', lines: ['汪! 今天也要开心!', '贴贴~ 一起备赛!', '交大银杏真好看!', '双击加速冲刺!'] },
  { id: 'piglet', name: '粉耳小猪', tag: '软萌猪猪', lines: ['哼哼~ 一起备赛!', '小猪陪你冲国奖!', '别忘看赛程日历哦!', '双击加速冲刺!'] }
];

const PIGLET_PALETTE = {
  '#': INK,
  'K': '#34242a',
  'B': '#fad3ae',
  'R': '#e35782',
  'P': '#f98287'
};

const PIGLET_ROWS = [
  '...........######..............',
  '........###BBBBBR###...........',
  '###.####BBBBBBBBBBBR##..###....',
  '#PB#BBBBBBBBBBBBBBBBBR##BRR##..',
  '.##B#BBBBBBBBBBBBBBBBBBBBBBRR#.',
  '..#PBBBBBBBBBBBBBBBBBBBBBBBBR#.',
  '...#BBBBBBBBBBBBBBBBBBBBBPRR#..',
  '..#BBBBBBBBBBBBBRBBBBBBBBBB#...',
  '..#BBBBBBBBBRBBBRBBBBBBBBBBB#..',
  '..#BBBBBBBBBRBBRRBBBBBBBBBBBB#.',
  '..#BBBBBBBBBRBRRBBBBBBBBBBBBB#.',
  '..#BBBBBBBBBBRRBBBBBBBBBBKKBBB#',
  '..#BBBBBBBBBBBBBBBKKBBBBBKKBBB#',
  '...#BBBBBBBBBBBBBBKKBBBBBBBBBB#',
  '...#BBBBBBBBBBBBBBBBBBPPPPPBBB#',
  '....#BBBBBBBBBBBBBBBBPPKPKPPBB#',
  '.....#BBBBBBBBBBBBBBBPPKPKPPB#.',
  '.....#BBBBBBBBBBBBBBBBPPPPPBB#.',
  '.....#BBBBPPBBBBBBBBBBBBBBBB#..',
  '.....#BBBBPPPBBBBBBBBBBBBBB#...',
  '......#BB##PPBBBB#BBBBBBBPP#...',
  '.......##..##BBBB######PPPP#...',
  '.............#BB#......#PP#....',
  '..............##........##.....'
];

const HERO_SPRITE_FILES = {
  knight: {
    front: '01-sjtu-knight-front.png',
    right: '01-sjtu-knight-right.png',
    back: '01-sjtu-knight-back.png'
  },
  iceblue: {
    front: '02-ice-blue-star-front.png',
    right: '02-ice-blue-star-right.png',
    back: '02-ice-blue-star-back.png'
  },
  limebun: {
    front: '03-lime-double-bun-front.png',
    right: '03-lime-double-bun-right.png',
    back: '03-lime-double-bun-back.png'
  },
  scholar: {
    front: '04-ginkgo-geek-front.png',
    right: '04-ginkgo-geek-right.png',
    back: '04-ginkgo-geek-back.png'
  },
  jufufu: {
    front: '05-ju-fufu-front.png',
    right: '05-ju-fufu-right.png',
    back: '05-ju-fufu-back.png'
  }
};

const HERO_ANIM_FILES = {
  knight: '01-sjtu-knight-anim.png',
  iceblue: '02-ice-blue-star-anim.png',
  limebun: '03-lime-double-bun-anim.png',
  scholar: '04-ginkgo-geek-anim.png',
  jufufu: '05-ju-fufu-anim.png'
};

const IDLE_FRAME_SEQ = [0, 0, 1, 1, 0, 3, 0, 1, 2, 1, 0, 3];

const heroSpriteCache = new Map();
const heroAnimCache = new Map();
const heroReadyListeners = new Set();

export function onHeroSpriteReady(listener) {
  if (typeof listener !== 'function') return () => {};
  heroReadyListeners.add(listener);
  return () => heroReadyListeners.delete(listener);
}

export function getHeroSprite(skin = 'knight', view = 'front') {
  const entry = HERO_SPRITE_FILES[skin] || HERO_SPRITE_FILES.knight;
  const file = entry[view] || entry.front;
  const key = `${skin}:${view}`;
  let img = heroSpriteCache.get(key);
  if (!img && typeof Image !== 'undefined') {
    img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      heroReadyListeners.forEach(fn => {
        try { fn(skin, view, img); } catch {}
      });
    };
    img.src = new URL(`./${file}`, import.meta.url).href;
    heroSpriteCache.set(key, img);
  }
  return img || null;
}

export function getHeroAnimSheet(skin = 'knight') {
  const file = HERO_ANIM_FILES[skin] || HERO_ANIM_FILES.knight;
  let img = heroAnimCache.get(skin);
  if (!img && typeof Image !== 'undefined') {
    img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      heroReadyListeners.forEach(fn => {
        try { fn(skin, 'anim', img); } catch {}
      });
    };
    img.src = new URL(`./${file}?v=20261210c`, import.meta.url).href;
    heroAnimCache.set(skin, img);
  }
  return img || null;
}

// 预热 5 个主角的正面贴图与 8x3 待机/行走动画精灵表，确保零闪烁
if (typeof Image !== 'undefined') {
  Object.keys(HERO_SPRITE_FILES).forEach(id => {
    getHeroSprite(id, 'front');
    getHeroAnimSheet(id);
  });
}

function drawIdleLaptop(c, dir, time, idleSeconds) {
  const isUpDir = dir === 'up' || dir === 'up-left' || dir === 'up-right';
  const side = dir === 'left' || dir === 'right';
  const back = isUpDir;
  const pop = Math.min(1, Math.max(0, (idleSeconds - 6) * 4));
  const drop = Math.round((1 - pop) * 5);
  const pulse = 0.72 + Math.sin(time * 5.5) * 0.28;
  const keyBeat = Math.floor(time * 9) % 4;
  const codeShift = Math.floor(time * 4) % 3;

  c.save();
  c.globalAlpha *= pop;
  c.translate(0, drop);

  if (back) {
    // 朝上（北）待机：电脑桌与亮屏笔记本摆在角色正前方（北侧），先于角色绘制体现真实前后遮挡
    shadow(c, 0, -10, 18, 4);
    // 紧凑像素木质折叠桌（左右两侧从角色身旁露出）
    wood(c, -16, -24, 4, 15, '#8c573a');
    wood(c, 12, -24, 4, 15, '#8c573a');
    wood(c, -19, -27, 38, 5, '#b67a4e');
    // 面向角色（同时面向镜头）的宽屏发光编程电脑（屏幕左右边缘与滚动代码清晰露出）
    box(c, -15, -42, 30, 15, '#2b3f57', INK);
    rect(c, -14, -41, 28, 13, '#173e5c');
    // 滚动像素代码行（左右两侧从角色肩侧清晰可见）
    rect(c, -13, -39 + codeShift, 7, 1, CYAN);
    rect(c, -13, -36 + ((codeShift + 1) % 3), 5, 1, '#b8f7ff');
    rect(c, -13, -33, 6, 1, GOLD);
    rect(c, 7, -39 + ((codeShift + 2) % 3), 6, 1, CYAN);
    rect(c, 8, -36 + codeShift, 5, 1, '#98f5e1');
    rect(c, 6, -33, 7, 1, '#c8f8ff');
    // 柔和青色屏幕溢光
    c.save();
    c.globalAlpha *= 0.22 * pulse;
    oval(c, 0, -35, 19, 10, CYAN);
    c.restore();
    // 键盘底座
    box(c, -16, -29, 32, 4, '#8fa6bf', INK);
    rect(c, -14, -28, 28, 1, '#cfe0f0');
  } else if (side) {
    // 朝左/朝右待机：在角色正前方（左侧或右侧，已由 flip 自动镜像）放置侧视折叠桌与斜屏笔记本
    shadow(c, 22, 1, 12, 3);
    // 侧视像素折叠木桌
    wood(c, 13, -17, 4, 17, '#8c573a');
    wood(c, 27, -17, 4, 17, '#8c573a');
    wood(c, 11, -20, 22, 5, '#b67a4e');
    // 柔和屏幕光锥投向角色脸部（证明屏幕正对着角色）
    c.save();
    c.globalAlpha *= 0.18 * pulse;
    poly(c, [[26, -33], [24, -21], [8, -24], [8, -37]], CYAN);
    c.restore();
    // 金属笔记本键盘底座
    box(c, 13, -22, 15, 4, '#92aac4', INK);
    rect(c, 14, -21, 13, 1, '#d3e4f4');
    // 敲击按键高光跳动
    rect(c, 15 + keyBeat * 2, -21, 2, 1, GOLD);
    // 朝向角色左侧倾斜打开的发光屏幕（右侧为金属背壳，左侧为亮青屏幕与代码行）
    poly(c, [[25, -21], [28, -21], [32, -33], [29, -34]], INK);
    poly(c, [[26, -21], [27, -21], [31, -33], [29, -33]], '#6d84a0');
    line(c, 25, -22, 28, -33, '#184463', 2);
    line(c, 24, -23, 27, -32, CYAN, 1);
    rect(c, 25, -30 + codeShift * 2, 2, 1, '#e8ffff');
    rect(c, 24, -26 - codeShift, 2, 1, GOLD);
    // 键盘上方微小的代码火星点缀
    const sparkY = -27 - ((keyBeat % 2) * 2);
    rect(c, 18 + (keyBeat % 3), sparkY, 2, 1, keyBeat % 2 ? CYAN : GOLD);
  } else {
    // 朝下（南）待机：电脑桌与笔记本摆在角色正前方（脚前偏下，不遮挡角色可爱脸庞），镜头看到笔记本精美背盖与上溢屏幕光
    shadow(c, 0, 9, 15, 3);
    // 紧凑木质折叠桌（位于角色前方脚侧）
    wood(c, -13, -9, 4, 17, '#8c573a');
    wood(c, 9, -9, 4, 17, '#8c573a');
    wood(c, -16, -12, 32, 5, '#b67a4e');
    // 屏幕朝向角色向上溢出的青色微光（照亮胸口与下巴）
    c.save();
    c.globalAlpha *= 0.24 * pulse;
    poly(c, [[-10, -23], [10, -23], [13, -29], [-13, -29]], CYAN);
    c.restore();
    // 笔记本金属底座与转轴
    box(c, -11, -13, 22, 3, '#536782', INK);
    // 笔记本背盖（面向镜头：银灰金属壳 + 顶部高光 + 中央发光交大星标）
    box(c, -10, -24, 20, 12, '#8da4bf', INK);
    rect(c, -9, -23, 18, 2, '#c8dced');
    rect(c, -9, -14, 18, 1, '#617794');
    // 背盖中央发光星标徽章
    rect(c, -1, -20, 2, 4, CYAN);
    rect(c, -2, -19, 4, 2, CYAN);
    rect(c, -1, -19, 2, 2, '#ecffff');
    // 屏幕后方跳动的打字微光点（左右交替提示正在敲代码）
    const fx = keyBeat % 2 === 0 ? -7 : 5;
    rect(c, fx, -26 - (keyBeat > 1 ? 1 : 0), 2, 1, keyBeat % 2 === 0 ? CYAN : GOLD);
  }

  c.restore();
}

export function drawHero(c, x, y, { dir = 'down', state = 'idle', frame = 0, time = 0, idleSeconds = 0, skin = 'knight', noShadow = false } = {}) {
  const running = state === 'run';
  const moving = running || state === 'walk';
  const interacting = state === 'interact';
  const spawning = state === 'spawn';
  const typing = state === 'idle' && idleSeconds > 6;
  const side = dir === 'left' || dir === 'right';
  const back = dir === 'up' || dir === 'up-left' || dir === 'up-right';
  const isDiag = dir === 'down-right' || dir === 'down-left' || dir === 'up-right' || dir === 'up-left';
  const facingLeft = dir === 'left' || dir === 'down-left' || dir === 'up-left';
  const facingRight = dir === 'right' || dir === 'down-right' || dir === 'up-right';
  // 20x7 精灵表行映射：0=down, 1=right(left水平翻转), 2=up, 3=down-right, 4=down-left, 5=up-right, 6=up-left
  const rowIdx = dir === 'up' ? 2
    : side ? 1
    : dir === 'down-right' ? 3
    : dir === 'down-left' ? 4
    : dir === 'up-right' ? 5
    : dir === 'up-left' ? 6
    : 0;
  const spriteFlip = dir === 'left' ? -1 : 1;
  const laptopFlip = facingLeft ? -1 : 1;
  const phase = ((Math.floor(frame) % 8) + 8) % 8;
  const isUpPeak = moving && (phase === 3 || phase === 7);
  const isDownDip = moving && (phase === 1 || phase === 5);
  const lift = interacting ? 3 + Math.round(Math.abs(Math.sin(time * 14)) * 4)
    : spawning ? Math.round(Math.abs(Math.sin(time * 9)) * 4)
      : running ? (isUpPeak ? 2 : 0) : 0;

  c.save();
  c.translate(Math.round(x), Math.round(y));

  // 朝北/斜北待机敲代码时，电脑摆在角色正前方（北侧），先于角色绘制保持正确前后遮挡
  if (typing && back) {
    drawIdleLaptop(c, dir, time, idleSeconds);
  }

  // 动态脚步阴影：落地微扩、腾空微收，强化走路与冲刺接地感
  const shadowRx = isDownDip ? 13 : isUpPeak ? (running ? 8 : 10) : 11;
  if (!noShadow) shadow(c, 0, 0, shadowRx, 3);

  // 冲刺疾跑风切流线 + 着地微尘（侧向与斜向均可呈现）
  if (running && (facingLeft || facingRight)) {
    const dirSign = facingLeft ? -1 : 1;
    const streakY = -28 + (phase % 3) * 7;
    rect(c, -dirSign * (15 + (phase % 2) * 3), streakY, 6, 1, 'rgba(255,255,255,0.68)');
    rect(c, -dirSign * (18 + ((phase + 1) % 2) * 3), streakY + 9, 5, 1, 'rgba(190,242,255,0.58)');
  }
  if (moving && (facingLeft || facingRight) && (phase === 1 || phase === 5)) {
    const dirSign = facingLeft ? -1 : 1;
    const dustX = -dirSign * (10 + (phase === 5 ? 2 : 0));
    rect(c, dustX, -2, running ? 3 : 2, 2, running ? 'rgba(246,233,199,0.82)' : 'rgba(246,233,199,0.5)');
    if (running) {
      rect(c, dustX - dirSign * 3, -4, 2, 2, 'rgba(255,248,225,0.62)');
    }
  }

  c.translate(0, -lift);
  c.save();
  c.scale(spriteFlip, 1);

  const sheet = getHeroAnimSheet(skin);
  const hasSprintCols = sheet && sheet.naturalWidth >= 1280;
  const hasDiagRows = sheet && sheet.naturalHeight >= 448;
  const safeRow = (!hasDiagRows && isDiag) ? (back ? 2 : 1) : rowIdx;
  if (!hasDiagRows && isDiag && facingLeft && !back) c.scale(-1, 1);

  let colIdx = 0;
  if (running && hasSprintCols) {
    colIdx = 12 + phase; // 专属冲刺跑步动作（含前倾、高抬腿与衣摆/披风/围巾/长发风吹变形！）
  } else if (moving) {
    colIdx = 4 + phase;  // 自然顺滑 8 帧步行动作
  } else if (!interacting && !spawning) {
    const beat = Math.floor(Math.max(0, time) * 3.2) % IDLE_FRAME_SEQ.length;
    colIdx = IDLE_FRAME_SEQ[beat];
  }

  const prevSmooth = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false;
  if (sheet && sheet.complete && sheet.naturalWidth > 0) {
    c.drawImage(sheet, colIdx * 64, safeRow * 64, 64, 64, -32, -60, 64, 64);
  } else {
    const view = back ? 'back' : side ? 'right' : 'front';
    const img = getHeroSprite(skin, view);
    if (img && img.complete && img.naturalWidth > 0) {
      c.drawImage(img, -32, -60, 64, 64);
    }
  }
  c.imageSmoothingEnabled = prevSmooth;
  c.restore();

  // 朝南/斜南/侧向待机时，电脑摆在角色正前方
  if (typing && !back) {
    c.save();
    if (side) c.scale(laptopFlip, 1);
    drawIdleLaptop(c, dir, time, idleSeconds);
    c.restore();
  }

  // 朝北敲代码时在头顶微弱漂浮一颗敲代码像素火花，提示正在专注编程
  if (typing && back) {
    const beat = Math.floor(time * 6) % 4;
    const sx = beat % 2 === 0 ? -9 : 8;
    const sy = -56 - (beat > 1 ? 2 : 0);
    rect(c, sx, sy, 2, 2, beat % 2 === 0 ? CYAN : GOLD);
  }
  if (interacting) {
    const bubbleY = -66 + Math.round(Math.sin(time * 9));
    box(c, -6, bubbleY, 13, 13, GOLD);
    rect(c, -1, bubbleY + 12, 3, 2, INK);
    rect(c, 0, bubbleY + 3, 2, 4, '#6c381f');
    rect(c, 0, bubbleY + 8, 2, 2, '#6c381f');
  }
  if (spawning) {
    sparkle(c, -18, -32, time, CYAN);
    sparkle(c, 18, -18, time + 1, GOLD);
  }
  c.restore();
}
export function drawPet(c, x, y, { dir = 'right', moving = false, time = 0, bubble = '', skin = 'tabby' } = {}) {
  const flip = dir === 'left' ? -1 : 1;
  const paw = moving ? Math.round(Math.sin(time * 19)) : 0;
  const ear = Number(Math.sin(time * 5) > 0.92);
  const wag = Math.round(Math.sin(time * (moving ? 14 : 4)));

  atFeet(c, x, y, 8, 2);
  c.save();
  c.translate(0, -Math.abs(paw));
  c.scale(flip, 1);

  if (skin === 'leopard') {
    // 雪豹宝宝（银灰斑点 + 棕绒围巾 + 长蓬尾）
    const fur = '#d2d8de';
    const shade = '#aeb7c0';
    const spot = '#4a545e';
    // 蓬松斑点长尾
    line(c, -8, -7, -14, -10, INK, 4);
    line(c, -14, -10, -14, -18 + wag, INK, 4);
    line(c, -8, -7, -13, -10, fur, 2);
    line(c, -13, -10, -13, -17 + wag, fur, 2);
    rect(c, -14, -15 + wag, 2, 2, spot);
    rect(c, -12, -11, 2, 1, spot);
    // 身体与四爪
    box(c, -10, -11, 17, 8, fur);
    rect(c, -9, -5, 15, 2, shade);
    rect(c, -7, -9, 2, 2, spot);
    rect(c, -3, -8, 2, 2, spot);
    rect(c, -5, -6, 2, 1, spot);
    box(c, -9, -4 + paw, 4, 4, fur);
    box(c, -3, -4 - paw, 4, 4, shade);
    box(c, 3, -4 + paw, 4, 4, fur);
    // 头部与圆耳
    box(c, -3, -19, 14, 10, fur);
    box(c, -3, -21 - ear, 4, 3, fur);
    box(c, 7, -21, 4, 3, fur);
    rect(c, -2, -20 - ear, 2, 1, '#9ca6b0');
    rect(c, 8, -20, 2, 1, '#9ca6b0');
    rect(c, 1, -18, 2, 2, spot);
    rect(c, 5, -17, 2, 1, spot);
    // 眼鼻
    rect(c, 1, -14, 2, 2, INK);
    rect(c, 7, -14, 2, 2, INK);
    rect(c, 4, -12, 2, 1, '#5a636e');
    // 暖棕围巾
    box(c, -3, -11, 14, 4, '#9c6841');
    rect(c, -1, -10, 10, 1, '#c48d5e');
    box(c, 5, -8, 4, 5, '#8a5934');
  } else if (skin === 'reindeer') {
    // 围巾驯鹿（栗棕皮毛 + 鹿角 + 红绿围巾）
    const fur = '#874f2f';
    const light = '#a86942';
    const snout = '#e2b987';
    // 鹿角
    line(c, 0, -19, -4, -25, INK, 2);
    line(c, -4, -25, -7, -24, INK, 2);
    line(c, -2, -22, 0, -25, INK, 2);
    line(c, 6, -19, 10, -25, INK, 2);
    line(c, 10, -25, 13, -24, INK, 2);
    line(c, 8, -22, 6, -25, INK, 2);
    line(c, 0, -19, -4, -24, '#b57b45', 1);
    line(c, 6, -19, 10, -24, '#b57b45', 1);
    // 小尾巴与身体
    box(c, -12, -12 + wag, 4, 3, fur);
    box(c, -9, -11, 15, 8, fur);
    rect(c, -7, -9, 2, 2, '#f0d7b0');
    rect(c, -4, -7, 2, 1, '#f0d7b0');
    box(c, -8, -4 + paw, 4, 4, '#5e341e');
    box(c, -2, -4 - paw, 4, 4, '#5e341e');
    box(c, 3, -4 + paw, 4, 4, '#5e341e');
    // 头部与浅棕吻部
    box(c, -2, -19, 13, 9, light);
    box(c, 5, -15, 8, 5, snout);
    rect(c, 4, -16, 2, 2, INK);
    rect(c, 10, -14, 2, 2, '#3d2214');
    // 红绿圣诞条纹围巾
    box(c, -3, -11, 13, 4, '#c9333f');
    rect(c, -1, -10, 2, 2, '#fff8eb');
    rect(c, 3, -10, 2, 2, '#3c8c4c');
    rect(c, 7, -10, 2, 2, '#fff8eb');
    box(c, 2, -8, 4, 5, '#c9333f');
    rect(c, 3, -6, 2, 1, '#3c8c4c');
  } else if (skin === 'penguin') {
    // 粉围巾小企鹅（圆润黑白企鹅 + 橘嘴橘脚 + 粉围巾）
    const body = '#2a303c';
    const wing = '#3f4859';
    // 橘色小脚丫
    box(c, -6, -3 + paw, 5, 3, '#f28b2c');
    box(c, 1, -3 - paw, 5, 3, '#f28b2c');
    // 圆滚滚企鹅身体
    oval(c, 0, -11, 9, 10, INK);
    oval(c, 0, -11, 8, 9, body);
    // 雪白肚皮与面部
    oval(c, 2, -10, 5, 7, '#ffffff');
    rect(c, -1, -17, 7, 5, '#ffffff');
    // 煽动小翅膀
    box(c, -9, -12 + paw, 4, 7, wing);
    // 眼睛与橘色小嘴
    rect(c, 1, -16, 2, 2, INK);
    rect(c, 6, -16, 2, 2, INK);
    box(c, 3, -14, 5, 3, '#f59230');
    // 粉红围巾
    box(c, -7, -12, 15, 4, '#f06ba8');
    rect(c, -5, -11, 11, 1, '#ffa6cf');
    box(c, -4, -9, 4, 6, '#e05696');
  } else if (skin === 'silverfox') {
    // 蓝围巾小银狐（银白毛发 + 奶油尾尖 + 钴蓝围巾）
    const fur = '#e1e7ee';
    const shade = '#b8c4d2';
    // 蓬松翘尾与奶油尾尖
    poly(c, [[-8,-6],[-15,-10],[-14,-17+wag],[-9,-15+wag],[-7,-9]], INK);
    poly(c, [[-8,-7],[-14,-10],[-13,-16+wag],[-10,-14+wag],[-8,-9]], fur);
    rect(c, -13, -16 + wag, 3, 3, '#fff3bf');
    // 身体与四腿
    box(c, -8, -10, 15, 7, fur);
    rect(c, -7, -5, 13, 2, shade);
    box(c, -8, -4 + paw, 4, 4, shade);
    box(c, 3, -4 - paw, 4, 4, shade);
    // 尖耳与呆萌小脸
    poly(c, [[-4,-11],[-5-ear,-20],[0,-16],[6,-16],[10,-20],[11,-11],[11,-6],[-4,-6]], INK);
    poly(c, [[-3,-11],[-4-ear,-18],[0,-15],[6,-15],[9,-18],[10,-11],[10,-7],[-3,-7]], fur);
    rect(c, -3 - ear, -17, 2, 3, '#fff3bf');
    rect(c, 7, -17, 2, 3, '#fff3bf');
    rect(c, 0, -12, 10, 4, '#fffdf5');
    rect(c, 1, -13, 2, 2, INK);
    rect(c, 7, -13, 2, 2, INK);
    rect(c, -1, -10, 2, 1, '#f8a6b8');
    // 钴蓝围巾
    box(c, -3, -9, 13, 3, '#3b73d1');
    rect(c, -1, -8, 9, 1, '#79abff');
    box(c, 3, -7, 4, 4, '#2c5db5');
  } else if (skin === 'samoyed') {
    // 绿围巾白柴 / 萨摩耶（蓬松雪白 + 卷卷尾 + 青绿围巾）
    const fur = '#fcfcf7';
    const shade = '#dfe6de';
    // 卷翘小尾巴
    oval(c, -11, -11 + wag, 4, 4, INK);
    oval(c, -11, -11 + wag, 3, 3, fur);
    rect(c, -11, -11 + wag, 2, 2, shade);
    // 身体与小腿
    box(c, -9, -11, 16, 8, fur);
    rect(c, -8, -5, 14, 2, shade);
    box(c, -8, -4 + paw, 4, 4, fur);
    box(c, 3, -4 - paw, 4, 4, fur);
    // 蓬松大头与粉耳尖
    poly(c, [[-4,-11],[-4-ear,-20],[1,-17],[6,-17],[10,-20],[12,-12],[12,-7],[-4,-7]], INK);
    poly(c, [[-3,-11],[-3-ear,-18],[1,-16],[6,-16],[9,-18],[11,-12],[11,-8],[-3,-8]], fur);
    rect(c, -2 - ear, -17, 2, 2, '#f8b2be');
    rect(c, 7, -17, 2, 2, '#f8b2be');
    rect(c, 1, -13, 2, 2, INK);
    rect(c, 7, -13, 2, 2, INK);
    rect(c, 5, -11, 2, 1, INK);
    // 青绿格纹围巾
    box(c, -3, -9, 14, 4, '#2da8a0');
    rect(c, -1, -8, 3, 2, '#7ce3da');
    rect(c, 5, -8, 3, 2, '#7ce3da');
    box(c, 3, -6, 4, 4, '#228780');
  } else if (skin === 'piglet') {
    // 粉耳小猪（严格还原 31×24 像素小猪点阵，带卷尾轻摇、耳尖微动与小蹄子交替奔跑动画）
    const ox = -15;
    const oy = -24;
    for (let r = 0; r < PIGLET_ROWS.length; r++) {
      const row = PIGLET_ROWS[r];
      for (let col = 0; col < row.length; col++) {
        const sym = row[col];
        if (sym === '.') continue;
        let dy = 0;
        if (r >= 2 && r <= 5 && col <= 2) {
          dy = wag;
        } else if (ear && r >= 2 && r <= 3 && col >= 24) {
          dy = -1;
        } else if (r >= 21 && col >= 21 && paw > 0) {
          dy = -1;
        } else if (r >= 21 && col <= 17 && paw < 0) {
          dy = -1;
        }
        rect(c, ox + col, oy + r + dy, 1, 1, PIGLET_PALETTE[sym]);
      }
    }
  } else {
    // 默认：围巾橘猫（橘白狸花 + 斑纹翘尾 + 暖黄格纹围巾）
    const fur = '#e89546';
    line(c, -6, -6, -12, -8, INK, 3);
    line(c, -12, -8, -13, -13 + wag, INK, 3);
    line(c, -6, -5, -11, -7, fur);
    line(c, -11, -7, -12, -12 + wag, fur);
    rect(c, -13, -11 + wag, 2, 1, '#8c471f');
    oval(c, -3, -6, 8, 5, INK);
    oval(c, -3, -6, 7, 4, fur);
    rect(c, -6, -9, 2, 2, '#a85424');
    rect(c, -2, -9, 2, 2, '#a85424');
    box(c, -8, -4 + paw, 5, 4, CREAM);
    box(c, 4, -4 - paw, 5, 4, CREAM);
    poly(c, [[-4,-11],[-5-ear,-19],[1,-16],[6,-16],[10,-19],[12,-12],
      [12,-7],[9,-5],[-1,-5],[-4,-8]], INK);
    poly(c, [[-3,-11],[-4-ear,-17],[1,-15],[6,-15],[10,-17],[11,-12],
      [11,-7],[8,-6],[0,-6],[-3,-8]], '#f5aa56');
    rect(c, -3 - ear, -16, 2, 3, '#ef9785');
    rect(c, 9, -16, 1, 3, '#ef9785');
    rect(c, 4, -15, 2, 3, '#b9673d');
    rect(c, 0, -10, 11, 3, CREAM);
    rect(c, 1, -12, 1, 2, INK);
    rect(c, 8, -12, 1, 2, INK);
    rect(c, 5, -10, 2, 1, INK);
    // 暖黄格纹小围巾
    box(c, -3, -8, 12, 3, '#f2c144');
    rect(c, -1, -7, 2, 1, '#fff2b2');
    rect(c, 4, -7, 2, 1, '#fff2b2');
    box(c, 2, -6, 4, 4, '#e0a92d');
  }

  c.restore();
  if (bubble) {
    c.font = 'bold 9px ui-monospace, "PingFang SC", monospace';
    const half = Math.ceil(c.measureText(bubble).width / 2) + 4;
    box(c, -half, -36, 2 * half, 13, '#fff8db');
    rect(c, -2, -24, 4, 3, INK);
    rect(c, -1, -24, 2, 2, '#fff8db');
    text(c, bubble, 0, -29, 9, INK);
  }
  c.restore();
}

// 草地印画「I ♥ SJTU」：直接融合原生草地色盘（无硬矩形底框、无照片噪点），以柔和修剪草坪与像素草叶收边融入草地
export function drawLoveSjtuLawn(c, x, y) {
  const W = 168, H = 64, OX = 84, OY = 32;
  stamp(c, 'love-sjtu-lawn-v1', x, y, W, H, OX, OY, (g) => {
    const rand = random(20261214);
    const S = 2; // 与 drawTerrain 一致的 2×2 像素粒度

    // 1. 柔和羽化的修剪草坪纹理（仅用原生草地色，边缘按像素噪点自然消融，绝无硬矩形框）
    for (let py = -26; py < 26; py += S) {
      for (let px = -78; px < 78; px += S) {
        const nx = px / 76;
        const ny = py / 25;
        const d = nx * nx + ny * ny;
        const jitter = (rand() - 0.5) * 0.32;
        if (d + jitter > 0.92) continue;
        const stripe = Math.floor((px + 80) / 14) % 2 === 0;
        const roll = rand();
        let col = null;
        if (d < 0.62) {
          col = stripe ? (roll < 0.68 ? '#87be45' : '#80b740') : (roll < 0.65 ? '#7db43e' : '#76ad38');
        } else if (roll < 0.58) {
          col = stripe ? '#83ba42' : '#79b03b';
        }
        if (col) rect(g, px, py, S, S, col);
      }
    }

    // 2. 清晰像素字体位图（I ♥ SJTU，13 行高，2px 粒度 => 132×26px）
    const GLYPHS = {
      I: [
        '#####',
        '#####',
        '.###.',
        '.###.',
        '.###.',
        '.###.',
        '.###.',
        '.###.',
        '.###.',
        '.###.',
        '.###.',
        '#####',
        '#####'
      ],
      H: [
        '.............',
        '..###...###..',
        '.#####.#####.',
        '#############',
        '#############',
        '#############',
        '.###########.',
        '..#########..',
        '...#######...',
        '....#####....',
        '.....###.....',
        '......#......',
        '.............'
      ],
      S: [
        '.#######.',
        '#########',
        '##.....##',
        '##.......',
        '##.......',
        '.#######.',
        '..#######',
        '.......##',
        '.......##',
        '##.....##',
        '##.....##',
        '#########',
        '.#######.'
      ],
      J: [
        '..#######',
        '..#######',
        '.....##..',
        '.....##..',
        '.....##..',
        '.....##..',
        '.....##..',
        '.....##..',
        '##...##..',
        '##...##..',
        '##...##..',
        '#######..',
        '.#####...'
      ],
      T: [
        '#########',
        '#########',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...',
        '...###...'
      ],
      U: [
        '##.....##',
        '##.....##',
        '##.....##',
        '##.....##',
        '##.....##',
        '##.....##',
        '##.....##',
        '##.....##',
        '##.....##',
        '##.....##',
        '##.....##',
        '#########',
        '.#######.'
      ]
    };

    const layout = [
      { key: 'I', gap: 3 },
      { key: 'H', gap: 3, heart: true },
      { key: 'S', gap: 2 },
      { key: 'J', gap: 2 },
      { key: 'T', gap: 2 },
      { key: 'U', gap: 0 }
    ];

    const totalCols = layout.reduce((acc, item) => acc + GLYPHS[item.key][0].length + item.gap, 0);
    const startX = -Math.round((totalCols * S) / 2);
    const startY = -Math.round((13 * S) / 2);

    // 柔和草地压印深绿投影
    let cursor = startX;
    for (const item of layout) {
      const rows = GLYPHS[item.key];
      const cols = rows[0].length;
      for (let r = 0; r < rows.length; r++) {
        for (let col = 0; col < cols; col++) {
          if (rows[r][col] !== '#') continue;
          const gx = cursor + col * S;
          const gy = startY + r * S;
          rect(g, gx, gy + S, S, S, '#56872d');
          rect(g, gx + S, gy + S, S, S, '#5f9232');
          if (r === 0 || rows[r - 1][col] !== '#') rect(g, gx, gy - S, S, S, '#689b37');
        }
      }
      cursor += (cols + item.gap) * S;
    }

    // 草地印画本体（柔白草坪涂装 + 鲜红像素爱心）
    cursor = startX;
    for (const item of layout) {
      const rows = GLYPHS[item.key];
      const cols = rows[0].length;
      for (let r = 0; r < rows.length; r++) {
        for (let col = 0; col < cols; col++) {
          if (rows[r][col] !== '#') continue;
          const gx = cursor + col * S;
          const gy = startY + r * S;
          const isTop = r === 0 || rows[r - 1][col] !== '#';
          const isBottom = r === rows.length - 1 || rows[r + 1][col] !== '#';
          if (item.heart) {
            let colHex = '#d92d34';
            if (r <= 3 && col >= 2 && col <= 5) colHex = '#f55459';
            else if (isBottom) colHex = '#b31f27';
            else if (rand() < 0.12) colHex = '#e43d43';
            rect(g, gx, gy, S, S, colHex);
          } else {
            let colHex = '#f1f6df';
            if (isTop) colHex = '#fbfdf2';
            else if (isBottom) colHex = rand() < 0.22 ? '#b4d678' : '#dce9c2';
            else if (rand() < 0.12) colHex = '#e6f0d0';
            rect(g, gx, gy, S, S, colHex);
          }
        }
      }
      if (item.heart) {
        rect(g, cursor + 3 * S, startY + 2 * S, S, S, '#ff9aa0');
        rect(g, cursor + 2 * S, startY + 3 * S, S, S, '#ff7d82');
      }
      cursor += (cols + item.gap) * S;
    }

    // 3. 外围原生像素草簇与小白花
    const tufts = [
      [-70, -14], [-42, -20], [8, -21], [54, -18], [68, -6],
      [-64, 17], [-22, 20], [26, 19], [62, 16]
    ];
    for (const [tx, ty] of tufts) {
      tuft(g, tx, ty, '#689c38', '#a1c958');
    }
    flower(g, -74, 6, '#fff6d6');
    flower(g, 72, -14, '#fff6d6');
    flower(g, -10, -22, '#ffd6e0');
    flower(g, 46, 20, '#fff6d6');
  });
}

export function drawSignLabel(c, x, y, title, sub = '', { hovered = false, accent = '#2d7ff9', prompt = '' } = {}) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const scale = hovered ? 1.06 : 1;
  c.save();
  c.translate(rx, ry);
  if (hovered) c.scale(scale, scale);
  const font = 'px ui-monospace, "PingFang SC", "Microsoft YaHei", monospace';
  c.font = 'bold 12' + font;
  const titleWidth = c.measureText(title).width;
  c.font = 'bold 9' + font;
  const width = Math.ceil(Math.max(titleWidth + 26, c.measureText(sub).width + 16) / 2) * 2;
  const height = sub ? 34 : 22;
  const left = -width / 2;
  const top = -height - (prompt ? 17 : 0);
  rect(c, left + 3, top + 2, width - 6, height, '#152231');
  rect(c, left, top + 3, width, height - 6, '#111a26');
  rect(c, left + 2, top + 2, width - 4, height - 4, '#222d3e');
  rect(c, left + 4, top, width - 8, 2, accent);
  rect(c, left + 6, top + 9, 4, 4, accent);
  text(c, title, 4, top + 11, 12, '#fff');
  if (sub) text(c, sub, 0, top + 25, 9, '#c4cddb');
  let promptHalf = 0;
  if (prompt) {
    promptHalf = Math.ceil(c.measureText(prompt).width / 2) + 7;
    box(c, -promptHalf, -15, promptHalf * 2, 15, '#ffd460', '#6d471e');
    rect(c, 1 - promptHalf, -14, promptHalf * 2 - 2, 1, '#fff1a3');
    text(c, prompt, 0, -7, 9, '#442d23');
  }
  c.restore();

  const halfW = Math.max(width / 2, promptHalf) * scale;
  return {
    x0: rx - halfW - 3,
    y0: ry + top * scale - 3,
    x1: rx + halfW + 3,
    y1: ry + 4
  };
}
