// World-space drawing API. Coordinates are at the feet of each sprite, and time is in seconds.
const INK = '#28332e';
const WOOD = '#553c32';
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

export function drawTerrain(c, grid) {
  let sheet = groundCache.get(grid);
  if (!sheet) {
    const width = grid[0].length * TILE, height = grid.length * TILE;
    sheet = surface(width, height);
    const g = sheet.getContext('2d');
    const rand = random(80049);
    // Low-frequency changes in patches of clover interrupt the uninterrupted level greens.
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        const r = roadField(grid, x, y);
        const swath = Math.sin(x * .017 + y * .016) + Math.sin(x * .0084 - y * .035) +
          .45 * Math.cos(x * .046 + y * .054);
        let color;
        if (r > .51) color = swath > 1.5 ? '#d4a365' : swath < -1.45 ? '#c59250' : '#c89655';
        else if (r > .47) color = '#ba8646';
        else if (r > .445) color = '#9c6c34';
        else if (r > .415) color = '#7c9d42';
        else color = swath > 1.1 ? '#85bc44' : swath < -.95 ? '#76ad38' : '#7db43e';
        rect(g, x, y, 2, 2, color);
      }
    }
    for (let i = 0; i < width * height / 122; i++) {
      const x = Math.floor(rand() * width), y = Math.floor(rand() * height);
      const field = roadField(grid, x, y), detail = rand();
      if (field > .47) {
        if (detail < .18) {
          rect(g, x, y, 4, 2, '#b48449');
          rect(g, x + 1, y - 1, 2, 2, '#e0b77c');
        } else if (detail < .72) rect(g, x, y, 2 + Math.floor(rand() * 4), 1, '#d7a766');
      } else if (field > .395) {
        rect(g, x, y, 3, 2, '#946c38');
        rect(g, x, y, 2, 1, '#cfa361');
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

export function drawSiyuanGate(c, x, y) {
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
  const rx = main ? 27 : 18;
  const ry = main ? 32 : 22;
  const center = -ry - 10;
  atFeet(c, x, y, rx + 5, 5);
  box(c, -rx - 5, -9, rx * 2 + 10, 9, '#445268');
  box(c, -rx - 1, -14, rx * 2 + 2, 8, '#657891');
  rect(c, -rx + 4, -7, rx * 2 - 8, 2, main ? CYAN : color);
  oval(c, 0, center, rx + 2, ry + 2, '#20283e');
  oval(c, 0, center, rx + 1, ry + 1, main ? '#406aa6' : '#55506c');
  oval(c, 0, center, rx - 1, ry - 1, '#15203e');
  c.save();
  c.globalAlpha *= hovered ? .95 : .72;
  oval(c, 0, center, rx - 3, ry - 3, main ? '#265ec2' : color);
  c.restore();
  for (let arm = 0; arm < 3; arm++) {
    let previousX = 0, previousY = center;
    for (let i = 1; i <= 21; i++) {
      const r = i / 22;
      const angle = time * 2.7 + arm * TAU / 3 + r * 5;
      const px = Math.cos(angle) * r * (rx - 2);
      const py = center + Math.sin(angle) * r * (ry - 2);
      line(c, previousX, previousY, px, py, i < 7 ? '#e9ffff' : main ? CYAN : color, 2);
      previousX = px;
      previousY = py;
    }
  }
  for (let i = 0; i < (main ? 7 : 4); i++) {
    const angle = time * 1.3 + i * TAU / (main ? 7 : 4);
    sparkle(c, Math.cos(angle) * (rx + 5), center + Math.sin(angle) * (ry + 3),
      time + i, hovered ? '#ffffff' : main ? CYAN : color);
  }
  if (main) {
    box(c, -35, center - ry - 16, 70, 15, '#263850');
    rect(c, -33, center - ry - 14, 66, 1, '#587a9a');
    text(c, '全部副本·49', 0, center - ry - 8, 10, '#e1fbff');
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

export function drawNpc(c, x, y, { variant = 'mentor', time = 0, hovered = false } = {}) {
  const detective = variant === 'detective';
  const inspector = variant === 'inspector';
  const skin = '#ffcf9e';
  const coat = detective ? '#35465c' : inspector ? '#8d6747' : '#6653a1';
  const trim = detective ? '#7894ad' : inspector ? '#dfb576' : '#bd9cfa';
  atFeet(c, x, y, 10, 3);
  c.translate(0, Math.round(Math.sin(time * 3) * 0.8) - Number(hovered));
  box(c, -7, -5, 6, 5, '#493c45');
  box(c, 2, -5, 6, 5, '#493c45');
  poly(c, [[-6,-17],[6,-17],[11,-4],[8,-2],[-8,-2],[-11,-4]], INK);
  poly(c, [[-5,-16],[5,-16],[10,-4],[7,-3],[-7,-3],[-10,-4]], coat);
  line(c, -4, -15, -1, -9, trim);
  line(c, 4, -15, 1, -9, trim);
  rect(c, -1, -8, 2, 3, GOLD);
  box(c, -9, -29, 18, 15, skin);
  rect(c, -7, -17, 14, 2, '#eaaa83');
  if (detective) {
    box(c, -9, -32, 18, 7, '#43526a');
    rect(c, -8, -26, 16, 2, '#222936');
    rect(c, -7, -23, 14, 2, '#202535');
    rect(c, -6, -21, 5, 2, '#202535');
    rect(c, 2, -21, 5, 2, '#202535');
    rect(c, -5, -23, 2, 1, '#91c1d8');
    rect(c, 3, -23, 2, 1, '#91c1d8');
  } else {
    rect(c, -5, -22, 2, 3, INK);
    rect(c, 4, -22, 2, 3, INK);
    rect(c, -7, -19, 2, 1, '#ed8f80');
    rect(c, 6, -19, 2, 1, '#ed8f80');
    if (inspector) {
      box(c, -8, -34, 16, 9, '#ca9859');
      rect(c, -7, -29, 14, 2, '#885741');
      box(c, -12, -27, 24, 4, '#efbf79');
      line(c, 8, -8, 13, -14, INK, 2);
      oval(c, 13, -15, 4, 4, INK);
      oval(c, 13, -15, 3, 3, '#8cdae3');
      rect(c, 12, -17, 2, 1, '#e6ffff');
    } else {
      box(c, -8, -31, 16, 6, '#514178');
      poly(c, [[-13,-32],[0,-37],[13,-32],[0,-27]], INK);
      poly(c, [[-10,-32],[0,-36],[10,-32],[0,-28]], '#826bc3');
      line(c, 1, -32, 10, -30, GOLD);
      rect(c, 10, -30, 2, 5, GOLD);
    }
  }
  if (hovered) sparkle(c, 15, -34, time);
  c.restore();
}

export const HERO_SKINS = [
  { id: 'knight', name: '交大像素骑士', tag: '经典红披风', desc: '蓝光护目镜 · 交大红披风 · 像素光剑' },
  { id: 'iceblue', name: '冰蓝星发少女', tag: '淡蓝长发', desc: '冰蓝长发 · 金色发卡 · 清澈青瞳' },
  { id: 'limebun', name: '柠绿双丸子', tag: '蝶簪太刀', desc: '淡青双丸子 · 紫蝶金穗 · 红腰和服太刀' },
  { id: 'scholar', name: '银杏极客学霸', tag: '交大银杏', desc: '深海卫衣 · 圆框眼镜 · 金黄银杏围巾' },
  { id: 'jufufu', name: '橘福福', tag: '虎耳大尾', desc: '金橘长发 · 圆虎耳翠瞳 · 藏蓝蝴蝶结蓬松虎尾' }
];

export const PET_SKINS = [
  { id: 'tabby', name: '围巾橘猫', tag: '黄格围巾', lines: ['喵~ 思源致远!', '橘猫巡逻中~', '点击北侧漩涡进副本!', '双击加速冲刺!'] },
  { id: 'leopard', name: '雪豹宝宝', tag: '棕绒围巾', lines: ['嗷呜~ 一起刷题!', '高海拔冷静思考!', '雪豹陪你冲国奖!', '双击加速冲刺!'] },
  { id: 'reindeer', name: '围巾驯鹿', tag: '红绿围巾', lines: ['叮铃~ 赛程别忘啦!', '全速奔向国奖!', '哒哒哒~ 出发!', '看看赛程日历吧!'] },
  { id: 'penguin', name: '粉围巾企鹅', tag: '粉红围巾', lines: ['啪嗒啪嗒~', '写代码手不冷!', '一起去星图沙盘!', '双击加速冲刺!'] },
  { id: 'silverfox', name: '蓝围巾小银狐', tag: '钴蓝围巾', lines: ['嗷呜~ 算法AC!', '敏锐锁定目标!', '去课程技能库看看!', '双击加速冲刺!'] },
  { id: 'samoyed', name: '绿围巾白柴', tag: '青绿围巾', lines: ['汪! 今天也要开心!', '贴贴~ 一起备赛!', '交大银杏真好看!', '双击加速冲刺!'] }
];

export function drawHero(c, x, y, { dir = 'down', state = 'idle', frame = 0, time = 0, idleSeconds = 0, skin = 'knight' } = {}) {
  const running = state === 'run';
  const moving = running || state === 'walk';
  const interacting = state === 'interact';
  const spawning = state === 'spawn';
  const typing = state === 'idle' && idleSeconds > 6;
  const side = dir === 'left' || dir === 'right';
  const back = dir === 'up';
  const flip = dir === 'left' ? -1 : 1;
  const phase = Math.floor(frame) % 4;
  const stride = moving ? ([0, 1, 0, -1][phase] ?? 0) * (running ? 4 : 3) : 0;
  const lift = interacting ? 3 + Math.round(Math.abs(Math.sin(time * 14)) * 5)
    : spawning ? Math.round(Math.abs(Math.sin(time * 9)) * 4)
      : moving ? Number(phase % 2 === 0) : Math.round(Math.sin(time * 3) * 0.6);
  const lean = running && side ? 3 : 0;
  const tail = (running ? 8 : 0) + Math.round(Math.sin(time * (running ? 24 : 5)) * (running ? 3 : 1));
  const sway = Math.round(Math.sin(time * (running ? 16 : 4)) * (running ? 2 : 1));

  atFeet(c, x, y, 10, 3);
  c.translate(0, -lift);
  c.scale(flip, 1);

  if (skin === 'jufufu') {
    const hairInk = '#6b421c';
    const hairBase = '#f4b038';
    const hairLight = '#ffe078';
    const hairShade = '#cf7b20';
    const hairTip = '#f7f2e8';
    const stripe = '#6a3818';
    const earDark = '#3a2d28';
    const earPink = '#eba8b0';
    const bowDark = '#252d4a';
    const bowMid = '#43507d';
    const bowLight = '#7282b5';
    const skinTone = '#fff0e6';
    const shirtDark = '#3a3d46';
    const shirtMid = '#585c68';
    const jacketGold = '#f2be3a';
    const shortsDark = '#2d3038';
    const shoeNavy = '#323d61';
    const woodTag = '#c8823c';
    const tailWag = Math.round(Math.sin(time * (running ? 16 : 4.2)) * (running ? 2 : 1));

    // 招牌蓬松大虎尾 + 藏蓝蝴蝶结（正面/背面在右后侧上扬，侧面在身后摆动）
    if (side) {
      const tx = -Math.min(4, Math.round(tail / 3));
      poly(c, [
        [-4,-11],[-12+tx,-11],[-18+tx,-17],[-20+tx,-27+tailWag],[-16+tx,-36+tailWag],
        [-11+tx,-34+tailWag],[-12+tx,-24+tailWag],[-10+tx,-16],[-4,-15]
      ], hairInk);
      poly(c, [
        [-5,-12],[-11+tx,-12],[-17+tx,-18],[-19+tx,-27+tailWag],[-15+tx,-34+tailWag],
        [-12+tx,-33+tailWag],[-13+tx,-24+tailWag],[-10+tx,-15],[-5,-14]
      ], hairBase);
      // 尾巴外侧乳白毛尖与深棕虎纹
      poly(c, [[-16+tx,-34+tailWag],[-19+tx,-29+tailWag],[-18+tx,-24+tailWag],[-15+tx,-28+tailWag]], hairTip);
      rect(c, -17 + tx, -22 + tailWag, 4, 2, stripe);
      rect(c, -14 + tx, -16, 4, 2, stripe);
      // 藏蓝蝴蝶结
      box(c, -18 + tx, -30 + tailWag, 8, 5, bowMid, bowDark);
      rect(c, -15 + tx, -29 + tailWag, 2, 3, bowLight);
      rect(c, -19 + tx, -26 + tailWag, 2, 3, bowDark);
    } else {
      const tx = tailWag;
      poly(c, [
        [6,-10],[14+tx,-11],[20+tx,-18],[21+tx,-29],[18+tx,-39],
        [13+tx,-36],[14+tx,-25],[11+tx,-16],[6,-14]
      ], hairInk);
      poly(c, [
        [7,-11],[13+tx,-12],[19+tx,-18],[20+tx,-29],[17+tx,-37],
        [14+tx,-35],[15+tx,-25],[11+tx,-15],[7,-13]
      ], hairBase);
      // 尾巴乳白蓬松毛尖 + 虎纹
      poly(c, [[17+tx,-36],[20+tx,-31],[20+tx,-25],[16+tx,-30]], hairTip);
      rect(c, 15 + tx, -23, 4, 2, stripe);
      rect(c, 13 + tx, -17, 4, 2, stripe);
      // 藏蓝蝴蝶结丝带
      box(c, 12 + tx, -33, 8, 5, bowMid, bowDark);
      rect(c, 15 + tx, -32, 2, 3, bowLight);
      rect(c, 12 + tx, -29, 2, 3, bowDark);
      rect(c, 18 + tx, -29, 2, 3, bowDark);
    }

    // 金橘长发蓬松后摆（带乳白色毛尖）
    if (side) {
      poly(c, [[-5,-23],[-12-Math.min(4,tail/2),-14],[-11-Math.min(4,tail/2),-7],[-3,-8],[2,-17]], hairInk);
      poly(c, [[-5,-22],[-11-Math.min(4,tail/2),-14],[-10-Math.min(4,tail/2),-8],[-3,-9],[1,-17]], hairBase);
      rect(c, -11 - Math.min(4, tail / 2), -11, 5, 3, hairTip);
      rect(c, -9, -15, 3, 2, stripe);
    } else {
      poly(c, [[-10,-22],[-14,-13],[-13,-7],[-6,-7],[6,-7],[13,-7],[14,-13],[10,-22]], hairInk);
      poly(c, [[-9,-21],[-13,-13],[-12,-8],[-6,-8],[6,-8],[12,-8],[13,-13],[9,-21]], hairBase);
      rect(c, -12, -11 + Math.max(0, sway), 5, 3, hairTip);
      rect(c, 7, -11 + Math.max(0, -sway), 5, 3, hairTip);
      rect(c, -10, -15, 3, 2, hairShade);
      rect(c, 7, -15, 3, 2, hairShade);
    }

    // 白袜、腿环与藏蓝黄带运动靴
    for (const leg of [-1, 1]) {
      const footX = (side ? leg * 2 : leg * 3.5) + (side ? leg * stride : 0);
      const footY = -5 + (side ? -Math.max(0, leg * stride) / 2 : leg * stride / 2);
      rect(c, footX - 2, footY - 2, 4, 3, skinTone);
      if (leg === 1 && !back) rect(c, footX - 2, footY - 2, 4, 1, shortsDark);
      rect(c, footX - 2, footY - 1, 4, 1, '#f5f4f0');
      box(c, footX - 3, footY, 6, 5, shoeNavy, INK);
      rect(c, footX - 1, footY + 1, 2, 2, jacketGold);
      rect(c, footX - 2, footY + 3, 4, 1, '#edf0f5');
    }

    // 深灰短裤 + 炭灰内衫 + 鹅黄武道短外套 + 胸前木牌
    box(c, -6 + lean, -10, 12, 5, shortsDark, INK);
    rect(c, -5 + lean, -9, 10, 1, '#484d59');
    rect(c, 3 + lean, -7, 2, 1, '#cc4b3c');
    box(c, -7 + lean, -17, 14, 9, shirtDark, INK);
    rect(c, -4 + lean, -16, 8, 7, shirtMid);
    // 鹅黄短外套左右肩襟
    rect(c, -6 + lean, -16, 3, 6, jacketGold);
    rect(c, 3 + lean, -16, 3, 6, jacketGold);
    rect(c, -6 + lean, -15, 2, 1, hairLight);
    rect(c, 4 + lean, -15, 2, 1, hairLight);
    // 胸前金色挂绳与木牌
    if (!back) {
      rect(c, -2 + lean, -16, 4, 1, jacketGold);
      rect(c, -2 + lean, -15, 4, 4, woodTag);
      rect(c, -1 + lean, -14, 2, 2, '#6e3d1a');
      // 腰侧小葫芦挂饰
      rect(c, 5 + lean, -11, 3, 3, '#e59a34');
      rect(c, 6 + lean, -10, 1, 1, hairLight);
    } else {
      rect(c, -5, -16, 10, 5, jacketGold);
      rect(c, -4, -12, 8, 2, shirtDark);
    }

    // 深灰露指手套与虎爪护腕
    const handX = side ? 6 + lean - stride : 6;
    const handY = interacting ? -24 : -13 + (!side ? Math.round(stride / 2) : 0);
    box(c, -10 + lean + (side ? stride : 0), -14 - (side ? 0 : Math.round(stride / 2)), 4, 6, shirtDark, INK);
    rect(c, -9 + lean + (side ? stride : 0), -10 - (side ? 0 : Math.round(stride / 2)), 2, 1, skinTone);
    box(c, handX, handY, 4, 5, shirtDark, INK);
    rect(c, handX + 1, handY + 3, 2, 1, skinTone);

    // 头顶一对标志性圆虎耳（深棕外缘 + 乳白耳毛 + 浅粉内耳）
    if (!side) {
      oval(c, -7 + lean, -36, 4, 4, earDark);
      oval(c, -7 + lean, -36, 3, 3, hairTip);
      rect(c, -8 + lean, -37, 2, 2, earPink);
      oval(c, 7 + lean, -36, 4, 4, earDark);
      oval(c, 7 + lean, -36, 3, 3, hairTip);
      rect(c, 6 + lean, -37, 2, 2, earPink);
    } else {
      oval(c, -3 + lean, -36, 4, 4, earDark);
      oval(c, -3 + lean, -36, 3, 3, hairTip);
      rect(c, -4 + lean, -37, 2, 2, earPink);
      oval(c, 5 + lean, -36, 3, 4, earDark);
      oval(c, 5 + lean, -36, 2, 3, hairTip);
      rect(c, 4 + lean, -37, 2, 2, earPink);
    }

    // 头部与金橘色长发
    poly(c, [[-8+lean,-35],[8+lean,-35],[11+lean,-31],[11+lean,-19],
      [9+lean,-16],[-9+lean,-16],[-11+lean,-19],[-11+lean,-31]], hairInk);
    poly(c, [[-7+lean,-34],[7+lean,-34],[10+lean,-30],[10+lean,-19],
      [8+lean,-17],[-8+lean,-17],[-10+lean,-19],[-10+lean,-30]], hairBase);
    rect(c, -6 + lean, -33, 12, 3, hairLight);
    // 两侧鬓角虎纹与白色发梢
    rect(c, -10 + lean, -25, 3, 1, stripe);
    rect(c, 7 + lean, -25, 3, 1, stripe);
    rect(c, -9 + lean, -19, 3, 2, hairTip);
    rect(c, 6 + lean, -19, 3, 2, hairTip);

    if (!back) {
      // 脸颊与齐刘海
      rect(c, (side ? -2 : -7) + lean, -27, side ? 11 : 14, 10, skinTone);
      rect(c, -7 + lean, -30, 14, 3, hairBase);
      rect(c, -6 + lean, -28, 2, 2, hairShade);
      rect(c, -1 + lean, -28, 2, 2, hairBase);
      rect(c, 4 + lean, -28, 2, 2, hairShade);
      // 标志性明亮翠绿大眼 + 白色高光
      const ex1 = (side ? 0 : -5) + lean;
      const ex2 = (side ? 5 : 2) + lean;
      rect(c, ex1, -25, 3, 1, '#2b3328');
      rect(c, ex1, -24, 3, 1, '#369c2c');
      rect(c, ex1, -23, 3, 1, '#79e038');
      rect(c, ex1, -22, 3, 1, '#d4ff7a');
      rect(c, ex1, -24, 1, 1, '#ffffff');
      rect(c, ex2, -25, 3, 1, '#2b3328');
      rect(c, ex2, -24, 3, 1, '#369c2c');
      rect(c, ex2, -23, 3, 1, '#79e038');
      rect(c, ex2, -22, 3, 1, '#d4ff7a');
      rect(c, ex2, -24, 1, 1, '#ffffff');
      // 粉色腮红与元气开口笑
      rect(c, ex1 - 1, -20, 2, 1, '#f8b2c0');
      rect(c, ex2 + 2, -20, 2, 1, '#f8b2c0');
      rect(c, (side ? 3 : -1) + lean, -20, 2, 2, '#c84b58');
    } else {
      rect(c, -8, -32, 16, 15, hairBase);
      rect(c, -6, -33, 12, 2, hairLight);
      rect(c, -6, -24, 12, 2, hairShade);
      rect(c, -7, -20, 14, 3, hairTip);
    }

    if (typing) {
      box(c, -7, -15, 14, 8, '#256381');
      rect(c, -5, -13, 10, 3, CYAN);
      box(c, -9, -8, 18, 4, '#879eb9');
    } else if (!back && !interacting) {
      // 标志性虎爪铁拳套微光点缀
      box(c, handX + 1, handY - 2, 5, 4, '#5a6070', INK);
      rect(c, handX + 2, handY - 1, 3, 1, jacketGold);
      rect(c, handX + 5, handY - 2, 1, 2, '#e8ecf5');
    }
  } else if (skin === 'iceblue') {
    const hairInk = '#556785';
    const hairBase = '#bfd5f5';
    const hairLight = '#e3efff';
    const hairShade = '#98b4de';
    const skinTone = '#fff0e6';
    const coat = '#4d3a2a';
    const creamTop = '#f6ecd2';
    const goldClip = '#e2b354';

    // 冰蓝长发后摆
    if (side) {
      poly(c, [[-6,-24],[-11-Math.min(5,tail/2),-14],[-10-Math.min(5,tail/2),-5],[-3,-7],[2,-16]], hairInk);
      poly(c, [[-5,-23],[-10-Math.min(5,tail/2),-14],[-9-Math.min(5,tail/2),-6],[-3,-8],[1,-16]], hairBase);
      rect(c, -9, -15, 3, 6, hairShade);
    } else {
      box(c, -11, -21, 22, 16, hairBase, hairInk);
      rect(c, -10, -11, 4, 5, hairLight);
      rect(c, 6, -11, 4, 5, hairLight);
      rect(c, -12, -8 + Math.max(0, sway), 3, 3, hairInk);
      rect(c, 9, -8 + Math.max(0, -sway), 3, 3, hairInk);
    }

    // 鞋子与小腿
    for (const leg of [-1, 1]) {
      const footX = (side ? leg * 2 : leg * 4) + (side ? leg * stride : 0);
      const footY = -5 + (side ? -Math.max(0, leg * stride) / 2 : leg * stride / 2);
      box(c, footX - 3, footY, 6, 5, coat);
      rect(c, footX - 2, footY + 1, 4, 1, '#7a5d43');
    }

    // 暖棕与奶油色服饰
    box(c, -7 + lean, -17, 14, 12, coat);
    rect(c, -5 + lean, -16, 10, 6, creamTop);
    rect(c, -3 + lean, -14, 6, 3, '#d1a866');
    rect(c, -1 + lean, -16, 2, 2, '#997242');

    // 双手
    const handX = side ? 6 + lean - stride : 6;
    const handY = interacting ? -24 : -13 + (!side ? Math.round(stride / 2) : 0);
    box(c, -10 + lean + (side ? stride : 0), -14 - (side ? 0 : Math.round(stride / 2)), 4, 6, skinTone, hairInk);
    box(c, handX, handY, 4, 5, skinTone, hairInk);

    // 头部与冰蓝长发
    poly(c, [[-8+lean,-35],[8+lean,-35],[11+lean,-31],[11+lean,-20],
      [9+lean,-16],[-9+lean,-16],[-11+lean,-20],[-11+lean,-31]], hairInk);
    poly(c, [[-7+lean,-34],[7+lean,-34],[10+lean,-30],[10+lean,-20],
      [8+lean,-17],[-8+lean,-17],[-10+lean,-20],[-10+lean,-30]], hairBase);
    rect(c, -6 + lean, -33, 12, 3, hairLight);

    if (!back) {
      // 脸颊与刘海
      rect(c, (side ? -3 : -7) + lean, -27, side ? 12 : 14, 10, skinTone);
      // 垂落刘海
      rect(c, -8 + lean, -31, 4, 10, hairBase);
      rect(c, -1 + lean, -30, 3, 9, hairBase);
      rect(c, 5 + lean, -31, 4, 8, hairBase);
      rect(c, 1 + lean, -28, 3, 2, '#9be3d8');
      // 招牌金色发卡
      rect(c, 2 + lean, -31, 5, 2, goldClip);
      rect(c, 4 + lean, -29, 4, 2, '#f4cf73');
      // 青色大眼 + 粉色腮红
      const ex1 = (side ? 0 : -5) + lean;
      const ex2 = (side ? 5 : 2) + lean;
      rect(c, ex1, -24, 3, 1, '#2b303a');
      rect(c, ex1, -23, 3, 2, '#54bcd8');
      rect(c, ex1, -21, 3, 1, '#b8eefc');
      rect(c, ex2, -24, 3, 1, '#2b303a');
      rect(c, ex2, -23, 3, 2, '#54bcd8');
      rect(c, ex2, -21, 3, 1, '#b8eefc');
      rect(c, ex1 - 1, -20, 2, 2, '#fbc4d2');
      rect(c, ex2 + 2, -20, 2, 2, '#fbc4d2');
    } else {
      rect(c, -8, -32, 16, 15, hairBase);
      rect(c, -6, -33, 12, 2, hairLight);
      rect(c, -5, -24, 2, 7, hairShade);
      rect(c, 3, -24, 2, 7, hairShade);
      rect(c, 2, -29, 4, 2, goldClip);
    }

    if (typing) {
      box(c, -7, -15, 14, 8, '#256381');
      rect(c, -5, -13, 10, 3, CYAN);
      box(c, -9, -8, 18, 4, '#879eb9');
    } else if (!back && !interacting) {
      line(c, handX + 1, handY + 4, handX + 6, handY - 2, '#997242', 2);
      star(c, handX + 7, handY - 3, 2, GOLD);
    }
  } else if (skin === 'limebun') {
    const hairInk = '#5e8264';
    const hairBase = '#dcf4b8';
    const hairLight = '#eefcd4';
    const hairShade = '#a6d29a';
    const ribbon = '#cc1b6d';
    const ribbonBright = '#ed4290';
    const butterfly = '#7c2ea8';
    const kimono = '#2e2730';
    const kimonoMid = '#463b4a';
    const obiRed = '#cf2b3a';
    const obiGold = '#f0a83a';
    const skinTone = '#fff0ea';

    // 两侧双层玫红飘带
    const ribOff = Math.round(Math.sin(time * (running ? 16 : 4.5)) * 2);
    if (!side) {
      line(c, -11, -24, -15 + ribOff, -12, ribbon, 1);
      line(c, -10, -22, -13 + ribOff, -9, ribbonBright, 1);
      line(c, 11, -24, 15 - ribOff, -12, ribbon, 1);
      line(c, 10, -22, 13 - ribOff, -9, ribbonBright, 1);
      // 蓬松淡青色散落长发后摆（向两侧微卷散开）
      poly(c, [[-10,-22],[-13,-13],[-12,-5],[-6,-5],[6,-5],[12,-5],[13,-13],[10,-22]], hairInk);
      poly(c, [[-9,-21],[-12,-13],[-11,-6],[-6,-6],[6,-6],[11,-6],[12,-13],[9,-21]], hairBase);
      rect(c, -11, -13, 3, 6, hairLight);
      rect(c, 8, -13, 3, 6, hairLight);
      rect(c, -9, -9, 3, 3, hairShade);
      rect(c, 6, -9, 3, 3, hairShade);
    } else {
      line(c, -7, -24, -14 - Math.min(5, tail / 2), -11, ribbon, 1);
      line(c, -6, -21, -12 - Math.min(5, tail / 2), -8, ribbonBright, 1);
      poly(c, [[-5,-23],[-12-Math.min(4,tail/2),-13],[-10-Math.min(4,tail/2),-5],[-2,-6],[2,-17]], hairInk);
      poly(c, [[-5,-22],[-11-Math.min(4,tail/2),-13],[-9-Math.min(4,tail/2),-6],[-2,-7],[1,-17]], hairBase);
      rect(c, -9, -14, 3, 6, hairShade);
    }

    // 菱格绑带小短靴
    for (const leg of [-1, 1]) {
      const footX = (side ? leg * 2 : leg * 3.5) + (side ? leg * stride : 0);
      const footY = -5 + (side ? -Math.max(0, leg * stride) / 2 : leg * stride / 2);
      box(c, footX - 3, footY, 6, 5, '#4c3631', INK);
      rect(c, footX - 1, footY + 1, 2, 1, '#fffaf5');
      rect(c, footX - 1, footY + 3, 2, 1, '#fffaf5');
    }

    // 黑羽织和服 + 白领 + 绯红腰带与金红内衬
    poly(c, [[-7+lean,-17],[7+lean,-17],[9+lean,-5],[-9+lean,-5]], INK);
    poly(c, [[-6+lean,-16],[6+lean,-16],[8+lean,-6],[-8+lean,-6]], kimono);
    // 绯红下摆衬里
    rect(c, -7 + lean, -9, 2, 3, obiRed);
    rect(c, 5 + lean, -9, 2, 3, obiRed);
    rect(c, -5 + lean, -7, 10, 1, obiGold);
    // 白衣领与红腰带
    rect(c, -4 + lean, -16, 8, 3, '#ffffff');
    rect(c, -2 + lean, -16, 4, 2, kimono);
    rect(c, -6 + lean, -12, 12, 3, obiRed);
    rect(c, -2 + lean, -12, 4, 2, obiGold);
    if (back) {
      box(c, -4, -13, 8, 5, obiRed, INK);
      rect(c, -1, -12, 2, 3, obiGold);
    }

    // 双袖与小手
    const handX = side ? 6 + lean - stride : 6;
    const handY = interacting ? -24 : -13 + (!side ? Math.round(stride / 2) : 0);
    box(c, -9 + lean + (side ? stride : 0), -14 - (side ? 0 : Math.round(stride / 2)), 4, 6, kimonoMid, INK);
    box(c, handX, handY, 4, 5, kimonoMid, INK);

    // 标志性玫红缠带双丸子
    if (!side) {
      oval(c, -11 + lean, -29, 5, 5, hairInk);
      oval(c, -11 + lean, -29, 4, 4, hairBase);
      // 左侧丸子缠绕玫红丝带
      rect(c, -14 + lean, -33, 4, 2, ribbon);
      rect(c, -15 + lean, -31, 2, 3, ribbonBright);
      rect(c, -12 + lean, -31, 2, 2, ribbon);
      rect(c, -13 + lean, -26, 2, 2, ribbon);

      oval(c, 11 + lean, -29, 5, 5, hairInk);
      oval(c, 11 + lean, -29, 4, 4, hairBase);
      // 右侧丸子缠绕玫红丝带
      rect(c, 10 + lean, -33, 4, 2, ribbon);
      rect(c, 13 + lean, -31, 2, 3, ribbonBright);
      rect(c, 10 + lean, -31, 2, 2, ribbon);
      rect(c, 11 + lean, -26, 2, 2, ribbon);
    } else {
      oval(c, -9 + lean, -29, 5, 5, hairInk);
      oval(c, -9 + lean, -29, 4, 4, hairBase);
      rect(c, -12 + lean, -33, 4, 2, ribbon);
      rect(c, -13 + lean, -30, 2, 3, ribbonBright);
    }

    // 主头部与淡青薄荷刘海
    poly(c, [[-8+lean,-35],[8+lean,-35],[10+lean,-31],[10+lean,-19],
      [8+lean,-16],[-8+lean,-16],[-10+lean,-19],[-10+lean,-31]], hairInk);
    poly(c, [[-7+lean,-34],[7+lean,-34],[9+lean,-30],[9+lean,-19],
      [7+lean,-17],[-7+lean,-17],[-9+lean,-19],[-9+lean,-30]], hairBase);
    rect(c, -6 + lean, -33, 12, 3, hairLight);
    rect(c, -8 + lean, -24, 2, 6, hairShade);
    rect(c, 6 + lean, -24, 2, 6, hairShade);

    if (!back) {
      rect(c, (side ? -2 : -7) + lean, -27, side ? 11 : 14, 10, skinTone);
      // 层次感碎刘海
      rect(c, -7 + lean, -30, 14, 3, hairBase);
      rect(c, -5 + lean, -28, 2, 2, hairShade);
      rect(c, -1 + lean, -28, 2, 3, hairShade);
      rect(c, 3 + lean, -28, 2, 2, hairShade);
      // 紫蝶发簪 + 垂坠金珠流苏（带紫红尾珠）
      const bx = (side ? 3 : 5) + lean;
      rect(c, bx, -32, 6, 4, ribbon);
      rect(c, bx + 1, -31, 4, 2, butterfly);
      rect(c, bx + 2, -28, 2, 7, '#ffe066');
      rect(c, bx + 2, -26, 2, 1, '#f2b830');
      rect(c, bx + 2, -23, 2, 1, '#f2b830');
      rect(c, bx + 2, -21, 2, 1, butterfly);
      rect(c, bx + 2, -20, 2, 1, ribbon);
      // 蓝紫→玫粉渐变像素大眼
      const ex1 = (side ? 0 : -5) + lean;
      const ex2 = (side ? 5 : 2) + lean;
      rect(c, ex1, -25, 3, 1, '#5a3428');
      rect(c, ex1, -24, 3, 1, '#442b96');
      rect(c, ex1, -23, 3, 1, '#b8257a');
      rect(c, ex1, -22, 3, 1, '#f774b0');
      rect(c, ex1, -23, 1, 1, '#ffffff');
      rect(c, ex2, -25, 3, 1, '#5a3428');
      rect(c, ex2, -24, 3, 1, '#442b96');
      rect(c, ex2, -23, 3, 1, '#b8257a');
      rect(c, ex2, -22, 3, 1, '#f774b0');
      rect(c, ex2, -23, 1, 1, '#ffffff');
      // 柔和腮红与小粉嘴
      rect(c, ex1 - 1, -20, 2, 1, '#f8b2c0');
      rect(c, ex2 + 2, -20, 2, 1, '#f8b2c0');
      rect(c, (side ? 3 : 0) + lean, -19, 1, 1, '#f295a8');
    } else {
      rect(c, -8, -32, 16, 15, hairBase);
      rect(c, -6, -24, 12, 6, hairShade);
      rect(c, 4, -31, 5, 4, butterfly);
      rect(c, 6, -27, 2, 6, '#ffe066');
    }

    if (typing) {
      box(c, -7, -15, 14, 8, '#256381');
      rect(c, -5, -13, 10, 3, CYAN);
      box(c, -9, -8, 18, 4, '#879eb9');
    } else if (!back && !interacting) {
      // 招牌黑柄银刃小太刀
      line(c, handX + 1, handY + 2, handX + 6, handY - 3, '#262430', 2);
      rect(c, handX + 2, handY + 1, 1, 1, '#e6e8f2');
      rect(c, handX + 4, handY - 1, 1, 1, '#e6e8f2');
      rect(c, handX, handY + 2, 2, 2, '#e2b354');
      line(c, handX - 1, handY + 4, handX - 8, handY + 9, '#6e6a80', 2);
      line(c, handX - 1, handY + 3, handX - 7, handY + 8, '#e3e7f5', 1);
    }
  } else if (skin === 'scholar') {
    const hoodie = '#2b4772';
    const hoodieLight = '#456ba1';
    const scarf = '#f2b830';
    const scarfLight = '#ffe382';
    const hair = '#2e2b36';
    const skinTone = '#ffe0bd';

    // 银杏金围巾飘带
    if (side) {
      poly(c, [[-5,-18],[-11-tail,-16],[-13-tail,-10],[-4,-12]], INK);
      poly(c, [[-5,-17],[-10-tail,-15],[-12-tail,-11],[-4,-13]], scarf);
      rect(c, -9 - Math.min(6, tail), -15, 4, 2, scarfLight);
    }

    for (const leg of [-1, 1]) {
      const footX = (side ? leg * 2 : leg * 4) + (side ? leg * stride : 0);
      const footY = -5 + (side ? -Math.max(0, leg * stride) / 2 : leg * stride / 2);
      box(c, footX - 3, footY, 6, 5, '#3b4252');
      rect(c, footX - 2, footY + 3, 4, 1, '#eceff4');
    }

    box(c, -7 + lean, -18, 14, 13, hoodie);
    rect(c, -5 + lean, -16, 10, 3, hoodieLight);
    // 围巾领圈
    box(c, -8 + lean, -19, 16, 5, scarf);
    rect(c, -6 + lean, -18, 12, 2, scarfLight);
    if (!back && !side) rect(c, 3, -15, 3, 6, scarf);

    const handX = side ? 6 + lean - stride : 6;
    const handY = interacting ? -25 : -14 + (!side ? Math.round(stride / 2) : 0);
    box(c, -10 + lean + (side ? stride : 0), -15 - (side ? 0 : Math.round(stride / 2)), 5, 7, hoodieLight);
    box(c, handX, handY, 5, 6, hoodieLight);

    // 头部与黑发+银杏叶装饰
    box(c, -9 + lean, -34, 18, 16, skinTone);
    rect(c, -9 + lean, -35, 18, 7, hair);
    rect(c, -10 + lean, -32, 3, 7, hair);
    rect(c, 7 + lean, -32, 3, 7, hair);
    // 银杏叶发饰
    rect(c, 3 + lean, -36, 4, 3, scarf);
    rect(c, 4 + lean, -37, 2, 1, scarfLight);

    if (!back) {
      // 圆框极客眼镜
      const gx1 = (side ? 0 : -6) + lean;
      const gx2 = (side ? 5 : 1) + lean;
      box(c, gx1, -27, 5, 5, '#d8f5ff', '#1b2232');
      rect(c, gx1 + 1, -25, 2, 2, '#1b2232');
      if (!side) {
        rect(c, -1 + lean, -25, 2, 1, '#1b2232');
        box(c, gx2, -27, 5, 5, '#d8f5ff', '#1b2232');
        rect(c, gx2 + 1, -25, 2, 2, '#1b2232');
      }
      rect(c, -1 + lean, -21, 3, 1, '#b56c50');
    } else {
      rect(c, -8, -33, 16, 14, hair);
      rect(c, -6, -19, 12, 4, scarf);
    }

    if (typing) {
      box(c, -7, -15, 14, 8, '#256381');
      rect(c, -5, -13, 10, 3, CYAN);
      box(c, -9, -8, 18, 4, '#879eb9');
    } else if (!back && !interacting) {
      box(c, handX + 1, handY - 2, 6, 7, '#fffdf4', INK);
      rect(c, handX + 2, handY, 4, 1, '#2b4772');
      rect(c, handX + 2, handY + 2, 3, 1, scarf);
    }
  } else {
    // 默认：交大像素骑士
    const armor = '#455773';
    const steel = '#91abc6';

    if (side) {
      poly(c, [[-5,-19],[-10-tail,-17],[-14-tail,-9],[-4,-11],[2,-16]], INK);
      poly(c, [[-5,-18],[-9-tail,-16],[-12-tail,-10],[-4,-12],[1,-16]], CRIMSON);
      line(c, -5, -17, -10-tail, -15, '#f45b72');
    }

    for (const leg of [-1, 1]) {
      const footX = (side ? leg * 2 : leg * 4) + (side ? leg * stride : 0);
      const footY = -5 + (side ? -Math.max(0, leg * stride) / 2 : leg * stride / 2);
      box(c, footX - 3, footY, 6, 5, armor);
      rect(c, footX - 2, footY + 3, 4, 1, steel);
    }
    box(c, -7 + lean, -18, 14, 13, armor);
    rect(c, -5 + lean, -16, 10, 3, steel);
    rect(c, -2 + lean, -11, 4, 2, CYAN);

    if (!side) {
      poly(c, [[-7,-18],[7,-18],[10,-7],[6,-5],[-8,-5],[-10,-7]], INK);
      poly(c, [[-6,-17],[6,-17],[9,-7],[6,-6],[-8,-6],[-9,-7]], CRIMSON);
      rect(c, -5, -16, 2, 8, '#ee5872');
      rect(c, 4, -13, 2, 6, '#791b3d');
      if (!back) {
        box(c, -4, -17, 8, 10, armor);
        rect(c, -2, -14, 4, 2, GOLD);
      }
    }

    const handX = side ? 6 + lean - stride : 6;
    const handY = interacting ? -25 : -14 + (!side ? Math.round(stride / 2) : 0);
    box(c, -10 + lean + (side ? stride : 0), -15 - (side ? 0 : Math.round(stride / 2)), 5, 7, steel);
    if (interacting) line(c, 6 + lean, -15, handX + 2, handY + 2, INK, 3);
    box(c, handX, handY, 5, 6, steel);

    poly(c, [[-8+lean,-34],[8+lean,-34],[11+lean,-30],[11+lean,-21],
      [8+lean,-17],[-8+lean,-17],[-11+lean,-21],[-11+lean,-30]], INK);
    poly(c, [[-7+lean,-33],[7+lean,-33],[10+lean,-29],[10+lean,-21],
      [7+lean,-18],[-7+lean,-18],[-10+lean,-21],[-10+lean,-29]], steel);
    rect(c, -6 + lean, -32, 12, 2, '#c8dced');
    rect(c, -9 + lean, -24, 18, 4, '#5f7597');
    if (!back) {
      box(c, (side ? -2 : -8) + lean, -29, side ? 13 : 16, 8, '#174765');
      rect(c, (side ? 2 : -6) + lean, -27, side ? 7 : 12, 3, CYAN);
      rect(c, (side ? 6 : -5) + lean, -27, 2, 1, '#e7fffe');
    } else {
      rect(c, -1, -30, 2, 8, '#627da1');
      rect(c, -3, -22, 6, 2, CRIMSON);
    }
    box(c, -12 + lean, -28, 5, 8, CYAN);
    if (!side) box(c, 7, -28, 5, 8, CYAN);

    if (interacting) {
      box(c, handX + 2, handY - 9, 5, 6, '#ffd6a9');
    } else if (typing) {
      box(c, -7, -15, 14, 8, '#256381');
      rect(c, -5, -13, 10, 3, CYAN);
      box(c, -9, -8, 18, 4, '#879eb9');
      rect(c, Math.sin(time * 25) > 0 ? -6 : 3, -8, 3, 2, '#fff0d0');
    } else if (!back) {
      line(c, handX + 1, handY + 5, handX + 6, handY - 1, INK, 2);
      line(c, handX + 2, handY + 5, handX + 7, handY - 1, CYAN);
    }
  }

  c.scale(flip, 1);
  if (interacting) {
    const bubbleY = -52 + Math.round(Math.sin(time * 9));
    box(c, -6, bubbleY, 13, 13, GOLD);
    rect(c, -1, bubbleY + 12, 3, 2, INK);
    rect(c, 0, bubbleY + 3, 2, 4, '#6c381f');
    rect(c, 0, bubbleY + 8, 2, 2, '#6c381f');
  }
  if (spawning) {
    sparkle(c, -15, -23, time, CYAN);
    sparkle(c, 15, -12, time + 1, GOLD);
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

export function drawSignLabel(c, x, y, title, sub = '', { hovered = false, accent = '#2d7ff9', prompt = '' } = {}) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (hovered) c.scale(1.06, 1.06);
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
  if (prompt) {
    const half = Math.ceil(c.measureText(prompt).width / 2) + 7;
    box(c, -half, -15, half * 2, 15, '#ffd460', '#6d471e');
    rect(c, 1 - half, -14, half * 2 - 2, 1, '#fff1a3');
    text(c, prompt, 0, -7, 9, '#442d23');
  }
  c.restore();
}
