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

function drawRoundedHead(c, cx, outline, fill, topY = -36) {
  const dy = topY + 36;
  poly(c, [
    [cx - 4, -36 + dy], [cx + 4, -36 + dy],
    [cx + 7, -34 + dy], [cx + 8, -31 + dy], [cx + 8, -26 + dy],
    [cx + 6, -23 + dy], [cx + 3, -21 + dy], [cx - 3, -21 + dy], [cx - 6, -23 + dy],
    [cx - 8, -26 + dy], [cx - 8, -31 + dy], [cx - 7, -34 + dy]
  ], outline);
  poly(c, [
    [cx - 4, -35 + dy], [cx + 4, -35 + dy],
    [cx + 6, -33 + dy], [cx + 7, -30 + dy], [cx + 7, -26 + dy],
    [cx + 5, -24 + dy], [cx + 3, -22 + dy], [cx - 3, -22 + dy], [cx - 5, -24 + dy],
    [cx - 7, -26 + dy], [cx - 7, -30 + dy], [cx - 6, -33 + dy]
  ], fill);
}

function drawTaperedFace(c, cx, side, skinTone) {
  if (side) {
    poly(c, [
      [cx - 2, -30], [cx + 6, -30], [cx + 6, -25],
      [cx + 4, -22], [cx - 1, -22], [cx - 2, -25]
    ], skinTone);
  } else {
    poly(c, [
      [cx - 5, -30], [cx + 5, -30], [cx + 5, -25],
      [cx + 3, -22], [cx - 3, -22], [cx - 5, -25]
    ], skinTone);
  }
}

function drawAnimeEyes(c, cx, side, lash, mid, light, blush = '#f8b2c0', mouth = '#d97b8a') {
  const ex1 = side ? cx + 0 : cx - 4;
  const ex2 = side ? cx + 4 : cx + 2;
  for (const ex of [ex1, ex2]) {
    rect(c, ex, -28, 2, 1, lash);
    rect(c, ex, -27, 2, 1, mid);
    rect(c, ex, -26, 2, 1, light);
    rect(c, ex, -27, 1, 1, '#ffffff');
  }
  rect(c, ex1 - 1, -25, 2, 1, blush);
  rect(c, ex2 + 1, -25, 2, 1, blush);
  rect(c, side ? cx + 2 : cx - 1, -24, 2, 1, mouth);
}

export function drawNpc(c, x, y, { variant = 'mentor', time = 0, hovered = false } = {}) {
  const detective = variant === 'detective';
  const inspector = variant === 'inspector';
  const skin = '#ffdec0';
  const coat = detective ? '#344760' : inspector ? '#8d6542' : '#5e4b9a';
  const coatLight = detective ? '#4d6585' : inspector ? '#ad8056' : '#7b65bd';
  const trim = detective ? '#87a8c7' : inspector ? '#e8c17d' : '#cbb2ff';
  atFeet(c, x, y, 9, 3);
  c.translate(0, Math.round(Math.sin(time * 3) * 0.8) - Number(hovered));
  // 腿部与短靴
  box(c, -5, -6, 4, 6, '#3e3540', INK);
  box(c, 1, -6, 4, 6, '#3e3540', INK);
  rect(c, -4, -2, 2, 1, '#665b68');
  rect(c, 2, -2, 2, 1, '#665b68');
  // 修长披风大衣（腰身自然收束）
  poly(c, [[-5,-21],[5,-21],[9,-5],[6,-4],[-6,-4],[-9,-5]], INK);
  poly(c, [[-4,-20],[4,-20],[8,-6],[6,-5],[-6,-5],[-8,-6]], coat);
  poly(c, [[-4,-20],[0,-20],[-2,-6],[-7,-6]], coatLight);
  rect(c, -2, -21, 4, 2, skin);
  line(c, -3, -19, -1, -12, trim);
  line(c, 3, -19, 1, -12, trim);
  rect(c, -1, -12, 2, 3, GOLD);
  // 圆润比例小头
  drawRoundedHead(c, 0, INK, skin, -35);
  rect(c, -3, -22, 6, 1, '#e6b896');
  if (detective) {
    poly(c, [[-6,-35],[6,-35],[8,-31],[7,-28],[-7,-28],[-8,-31]], INK);
    poly(c, [[-5,-34],[5,-34],[7,-31],[6,-29],[-6,-29],[-7,-31]], '#435570');
    rect(c, -5, -33, 10, 2, '#62799c');
    rect(c, -6, -29, 12, 2, '#1f2633');
    // 墨镜
    rect(c, -5, -27, 4, 3, '#1e2433');
    rect(c, 1, -27, 4, 3, '#1e2433');
    rect(c, -1, -26, 2, 1, '#1e2433');
    rect(c, -4, -27, 2, 1, '#8cc8e0');
    rect(c, 2, -27, 2, 1, '#8cc8e0');
    rect(c, -1, -23, 2, 1, '#b87a5e');
  } else {
    drawAnimeEyes(c, 0, false, INK, '#3a4254', '#6d7a94', '#f2a298', '#c47468');
    if (inspector) {
      // 侦探圆檐礼帽与放大镜
      poly(c, [[-6,-37],[6,-37],[7,-31],[-7,-31]], INK);
      poly(c, [[-5,-36],[5,-36],[6,-31],[-6,-31]], '#cc9a58');
      rect(c, -6, -32, 12, 2, '#7d4f38');
      box(c, -10, -31, 20, 3, '#f0c47a', INK);
      line(c, 6, -12, 11, -17, INK, 2);
      oval(c, 12, -18, 4, 4, INK);
      oval(c, 12, -18, 3, 3, '#8ee0eb');
      rect(c, 11, -20, 2, 1, '#eaffff');
    } else {
      // 导师学士帽与流苏
      poly(c, [[-6,-34],[6,-34],[7,-29],[-7,-29]], '#46376b');
      poly(c, [[-11,-34],[0,-39],[11,-34],[0,-30]], INK);
      poly(c, [[-9,-34],[0,-38],[9,-34],[0,-31]], '#7f67c4');
      line(c, 1, -34, 9, -32, GOLD);
      rect(c, 9, -32, 2, 5, GOLD);
    }
  }
  if (hovered) sparkle(c, 14, -36, time);
  c.restore();
}

export const HERO_SKINS = [
  { id: 'knight', name: '交大像素骑士', tag: '经典红披风', desc: '流线蓝光盔 · 交大红披风 · 像素光剑' },
  { id: 'iceblue', name: '冰蓝星发少女', tag: '蕾丝卷发', desc: '白蕾丝发饰 · 飘逸冰蓝长卷发 · 蓝白围裙裙' },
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

function drawSprite(c, rows, pal, ox, oy) {
  const bx = Math.round(ox);
  const by = Math.round(oy);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    let i = 0;
    while (i < row.length) {
      const ch = row[i];
      if (ch === '.' || ch === ' ') { i++; continue; }
      let j = i + 1;
      while (j < row.length && row[j] === ch) j++;
      const color = pal[ch];
      if (color) {
        c.fillStyle = color;
        c.fillRect(bx + i, by + r, j - i, 1);
      }
      i = j;
    }
  }
}

// 统一 34x38 精绘像素角色模板（柔和分色描边 + 圆润头身比，底部 5 行由行走帧动态驱动）
const HERO_SPRITES = {
  iceblue: {
    pal: {
      W: '#ffffff', w: '#ecebe6', g: '#c9c7c0', G: '#9e9c96',
      H: '#e4f6ff', h: '#b5e1fa', b: '#80bde8', B: '#5e96ca', q: '#7ad4d8',
      o: '#485772', K: '#333a48',
      S: '#fff2eb', s: '#eed4c6', r: '#e8b0b4',
      e: '#64b2d8', E: '#a8e8fa',
      y: '#ebb94d', Y: '#b88228',
      p: '#e08982', P: '#bc6560',
      d: '#366898', D: '#5489bc', k: '#5b4c45'
    },
    leg: { sock: '#f4f2ec', sockShade: '#d8d4cb', shoe: '#5b4c45', shoeTop: '#7d6b62' },
    front: [
      '.............gg..gggg.............',
      '............gWWggWWWWg............',
      '...........gWWWooWWWWwg...........',
      '..........gWWooHHhhoWWgg..........',
      '.........gWWoHHhHHhboWWg..........',
      '........gWWohHhhbHHhboWwg.........',
      '........gWobHhhbhHHhbboWg.........',
      '.......gWgobhbbbHHhbbqboGg........',
      '.......gGohbbbKbHHbKbbqbo.........',
      '........ohbbhKSSbbSSKbbo..........',
      '........oBbbKKeESSeEKbbo..........',
      '........oBbKrSeESSeErKbo..........',
      '.........oByrSSsSSsSryBo..........',
      '.........oBboBppPPppBBo...........',
      '........oBbbodppddppdoBo..........',
      '........obhbodDWWWWddobo..........',
      '.......oBbhdDWwWWWWwDdbBo.........',
      '.......obhhdDWwWWWWwDdBbo.........',
      '......oBbhbSWWWwWWwWWWSbBo........',
      '.....oBbhbbSWWwWWWWwWWSbbBo.......',
      '....oBbhbbboWWwWWWWwWWobbbBo......',
      '...oBbhqbbboWWwWWWWwWWobbqBBo.....',
      '..oBbhHqbBbodWWWWWWWWdobBqbHBo....',
      '..obHhqBBbo.odWWWWWWdo.oBqqhBbo...',
      '...oBhBbo....oKddddKo...oBBbBbo...',
      '....oBBbo.....oKKKKo.....oBBbo....',
      '.....ooo..................ooo.....'
    ],
    back: [
      '.............gg..gggg.............',
      '............gWWggWWWWg............',
      '...........gWWWooWWWWwg...........',
      '..........gWWooHHhhoWWgg..........',
      '.........gWWoHHhHHhboWWg..........',
      '........gWWohHhhbHHhboWwg.........',
      '........gWobHhhbHHhhbboWg.........',
      '.......gWgobhbbbHHhbbqboGg........',
      '.......gGohbbbbhHHhbbqbo..........',
      '........ohbbhbbhHHhbbbo...........',
      '........oBbbhbbhHHhbbbo...........',
      '........oBbbhbbhbbhbbBo...........',
      '.........oBbbhbbqbhbbBo...........',
      '.........oBbbhbbqbhbbBo...........',
      '........oBbbhbbhbbhbbBBo..........',
      '........obhbbhbhbbhbbhbo..........',
      '.......oBbhbbhbhbbhbbhbBo.........',
      '.......obhhbbhbbqbbhbbhbo.........',
      '......oBbhbbbhbbqbbhbbbBBo........',
      '.....oBbhbbbbhbbbbbhbbbbBBo.......',
      '....oBbhbbbbbhbbbbbhbbbbbBBo......',
      '...oBbhqbbbbbbbbbbbbbbbbqBBo......',
      '..oBbhHqbBboBbbbbbbbBoBqbHBo......',
      '..obHhqBBbo.oBbbbbBbo.oBqqhBbo....',
      '...oBhBbo....oBbbbBo...oBBbBbo....',
      '....oBBbo.....ooooo.....oBBbo.....',
      '.....ooo..................ooo.....'
    ]
  },

  jufufu: {
    pal: {
      o: '#6a401c', K: '#332824',
      e: '#382a26', W: '#f8f2e8', i: '#eaa4ae',
      L: '#ffe27c', f: '#f5b23a', d: '#d17c22', t: '#6b3818',
      N: '#262f4f', n: '#425180', b: '#7082b5',
      S: '#fff1e6', s: '#edd2c2', r: '#f2a2ae', m: '#d45566',
      g: '#359c2c', G: '#88ea42', v: '#d8ff88',
      c: '#3a3d47', C: '#575b69', j: '#f4c03c', J: '#ffe078',
      u: '#c8803a', U: '#6e3d1a', k: '#2d303a', x: '#cc4a3c',
      a: '#eef1f6', A: '#323f66'
    },
    leg: { sock: '#f4f2ec', sockShade: '#d8d4cb', shoe: '#323f66', shoeTop: '#f4c03c', skin: '#ffe4d4', strap: '#2d303a' },
    front: [
      '...........................oo.....',
      '...........ee.....ee......oLLo....',
      '..........eWWee..eWWe....oLWWo....',
      '..........eWiWooooWiWe...ofWWo....',
      '...........eooLLLLooee..ofWfWo....',
      '..........ooLLffffLLoo..oNnnNo....',
      '.........oLLffffffffLLo.oNnbNo....',
      '........oLfffLffffLfffLo.oNno.....',
      '........offfKffLLffKfffo.offo.....',
      '........otffKSSffSSKffto.otto.....',
      '........offKWWgSSgWWKffo.offo.....',
      '........offKgGvSSvGgKffo.offo.....',
      '........oWWWrSSmmSSrWWWo.otto.....',
      '.........oWWoScjjcSoWWo..offo.....',
      '........oWffojCjjCjoWWfo.offo.....',
      '.......oWffojjCuuCjjofffoffo......',
      '......oWWfojJcCuUCcJjoWfffo.......',
      '.....oWWfofcjCCuuCCjcfWffo........',
      '.....oWWo.fcCccccccCcfWWo.........',
      '......oo..oSckkkkkkcSooo..........',
      '...........okkkkkkkko.............',
      '...........okkkCkkxko.............',
      '...........okkkkkkkko.............',
      '............oooooooo..............',
      '..................................',
      '..................................',
      '..................................'
    ],
    back: [
      '...........................oo.....',
      '...........ee.....ee......oLLo....',
      '..........eWWee..eWWe....oLWWo....',
      '..........eWWWooooWWWe...ofWWo....',
      '...........eooLLLLooee..ofWfWo....',
      '..........ooLLffffLLoo..oNnnNo....',
      '.........oLLffffffffLLo.oNnbNo....',
      '........oLffffffffffffLo.oNno.....',
      '........offfffLLLLfffffo.offo.....',
      '........otffffffffffffto.otto.....',
      '........offffffffffffffo.offo.....',
      '........offfffddddfffffo.offo.....',
      '........oWWfffddddfffWWo.otto.....',
      '.........oWWffffffffWWo..offo.....',
      '........oWfffffffffffffo.offo.....',
      '.......oWfffffddddffffffoffo......',
      '......oWWfffWWWWWWWWffWfffo.......',
      '.....oWWffWWjjjjjjjjWWfffo........',
      '.....oWWo.ocjjjjjjjjcoWWo.........',
      '......oo..occccccccccooo..........',
      '...........okkkkkkkko.............',
      '...........okkkkkkkko.............',
      '...........okkkkkkkko.............',
      '............oooooooo..............',
      '..................................',
      '..................................',
      '..................................'
    ]
  },

  limebun: {
    pal: {
      o: '#58785e', K: '#2c2530',
      L: '#f2ffd8', h: '#d8f3b2', d: '#9ec98f',
      p: '#cc1d6e', P: '#f04a98', v: '#7e30ab', y: '#ffe066', Y: '#d8a228',
      S: '#fff1eb', s: '#eed5ca', r: '#f5a8bc',
      e: '#4d329e', E: '#d43688', q: '#f886be', W: '#ffffff',
      c: '#2f2833', C: '#483d4f', R: '#cf2a3c', O: '#f0a83a',
      m: '#75728a', M: '#e2e6f5'
    },
    leg: { sock: '#f7f5f0', sockShade: '#dcd8cf', shoe: '#4a3530', shoeTop: '#cf2a3c' },
    front: [
      '..................................',
      '.........opp........ppo...........',
      '........oPhpo.oooo.ophPo..........',
      '........oPhhpoLLLLophhPo..........',
      '........oPppohLLLLhoppPo..........',
      '.........ooohhhhhhhhooo...........',
      '.........ohhhhLLLLhhhvp...........',
      '........ohhhdhhhhhhdhPvo..........',
      '........ohhhKhhddhhKhyyo..........',
      '........ohhKSShhhhSSKyyo..........',
      '.......pohKWeESSSSeEWKyop.........',
      '.......PohKEqESSSSEqEKyoP.........',
      '.......pohKrSSsrrsSSrKvoP.........',
      '........oohhoKWWWWKohhpo..........',
      '.......ohhhocWWccWWcohhho.........',
      '......ohhhocccWWWWcccohhho........',
      '.....ohhhocCccRRRRccCcohhho.......',
      '.....ohhhoSCcRROORRcCSohhho.......',
      '.....ohddo.cCRRRRRRCc.oddho.......',
      '......ohho.KccccccccK.ohho........',
      '.......oo..KccMccMccK..oo.........',
      '..........KccRcOOcRccK............',
      '..........KccRccccRccK............',
      '...........KKKKKKKKKK.............',
      '..................................',
      '..................................',
      '..................................'
    ],
    back: [
      '..................................',
      '.........opp........ppo...........',
      '........oPhpo.oooo.ophPo..........',
      '........oPhhpoLLLLophhPo..........',
      '........oPppohLLLLhoppPo..........',
      '.........ooohhhhhhhhooo...........',
      '.........ohhhhLLLLhhhvp...........',
      '........ohhhhhhhhhhhhPvo..........',
      '........ohhhhhLLLLhhhyyo..........',
      '........ohhhhhhhhhhhhyyo..........',
      '.......pohhhhhhhhhhhhyyop.........',
      '.......PohhhddddddddhyyoP.........',
      '.......pohhhddddddddhvyoP.........',
      '........oohhhhhhhhhhhhppo.........',
      '.......ohhhhhhhhhhhhhhhhh.........',
      '......ohhhhddddddddddhhhho........',
      '.....ohhhocccRRRRRRcccohhho.......',
      '.....ohhhocCcRROORRcCcohhho.......',
      '.....ohddo.cCRRRRRRCc.oddho.......',
      '......ohho.KccccccccK.ohho........',
      '.......oo..KccccccccK..oo.........',
      '..........KccRcOOcRccK............',
      '..........KccRccccRccK............',
      '...........KKKKKKKKKK.............',
      '..................................',
      '..................................',
      '..................................'
    ]
  },

  scholar: {
    pal: {
      o: '#22283a', K: '#1a2030',
      h: '#2d344a', H: '#485373', L: '#69789e',
      y: '#f2b830', Y: '#ffe382', g: '#d6901c',
      S: '#ffe4c8', s: '#e8c19e', r: '#f2a498',
      e: '#2c3d59', q: '#ccf4ff', W: '#ffffff',
      c: '#284570', C: '#40659c', b: '#1f3557',
      w: '#f7f3e6', k: '#3a4254'
    },
    leg: { sock: '#3a4254', sockShade: '#282e3d', shoe: '#3a4254', shoeTop: '#f0f3f8' },
    front: [
      '..................................',
      '..................yy..............',
      '............oooooYyy..............',
      '..........oohHHHhHyyo.............',
      '.........ohHHhhhhHHhho............',
      '........ohHhhhhhhhhhHho...........',
      '........ohhhHhhhhHhhhho...........',
      '........ohhhKhHHhKhhhho...........',
      '........ohhKSShhSSKhhho...........',
      '........ohKoqqoKoqqoKho...........',
      '........ohKoqeoKoqeoKho...........',
      '.........oKrSSsSSsSSrKo...........',
      '..........ooSSssssSSoo............',
      '..........oKyyyyyyyyKo............',
      '.........oKyYYyyyyYYyKo...........',
      '........ocKyyyyyyyyyyKco..........',
      '.......oCCcKcyyggyccKcCCo.........',
      '......oCCc.cwcyyyycwc.cCCo........',
      '......oSSc.cCcgyycCCc.cSSo........',
      '.......oo..cCccccccCc..oo.........',
      '...........cbbbbbbbbc.............',
      '...........cbbbbbbbbc.............',
      '...........kkkkkkkkkk.............',
      '............kkkkkkkk..............',
      '..................................',
      '..................................',
      '..................................'
    ],
    back: [
      '..................................',
      '..................yy..............',
      '............oooooYyy..............',
      '..........oohHHHhHyyo.............',
      '.........ohHHhhhhHHhho............',
      '........ohHhhhhhhhhhHho...........',
      '........ohhhhHHHHhhhhho...........',
      '........ohhhhhhhhhhhhho...........',
      '........ohhhhhhhhhhhhho...........',
      '........ohhhhhhhhhhhhho...........',
      '........ohhhhbbbbhhhhho...........',
      '.........ohhhbbbbhhhho............',
      '..........oohhhhhhhhoo............',
      '..........oKyyyyyyyyKo............',
      '.........oKyYYyyyyYYyKo...........',
      '........ocKyyyyyyyyyyKco..........',
      '.......oCCcKyyyyyyyyKcCCo.........',
      '......oCCc.cCccccccCc.cCCo........',
      '......oCCc.cCccccccCc.cCCo........',
      '.......oo..cCccccccCc..oo.........',
      '...........cbbbbbbbbc.............',
      '...........cbbbbbbbbc.............',
      '...........kkkkkkkkkk.............',
      '............kkkkkkkk..............',
      '..................................',
      '..................................',
      '..................................'
    ]
  },

  knight: {
    pal: {
      o: '#222b3d', K: '#182030',
      R: '#b8243a', r: '#e34960', d: '#7c1628',
      L: '#dceaf7', s: '#9bb4ce', S: '#627a99', m: '#3f516b',
      c: '#6ceaf1', C: '#e6ffff', v: '#184b6b',
      y: '#ffd24d', Y: '#c98e1e'
    },
    leg: { sock: '#3f516b', sockShade: '#2c394d', shoe: '#455773', shoeTop: '#9bb4ce' },
    front: [
      '...............rr.................',
      '..............rRRr................',
      '.............oRRRRo...............',
      '..........ooooyyyyoooo............',
      '.........oLLssssssssLLo...........',
      '........oLssssssssssssLo..........',
      '........osssLLLLLLLLssso..........',
      '.......cosvvvvvvvvvvvvsco.........',
      '.......cosvvCCccccCCvvsco.........',
      '.......cosvvccccccccvvsco.........',
      '........oSvvvvvvvvvvvvSo..........',
      '........oSSssssssssssSSo..........',
      '.........ooSSSSSSSSSSoo...........',
      '.........oRyoSssssSoyRo...........',
      '........oRRmoSssssSomRRo..........',
      '.......oRRsmmSscCcsSmmsRRo........',
      '......oRRs.mSSsccsSSm.sRRo........',
      '......oRR..mSyyyyyySm..RRo........',
      '......orR..mSSmmmmSSm..Rdo........',
      '......oRR..oSmmmmmmSo..Rdo........',
      '.......oR..ommmmmmmmo..do.........',
      '...........ommmSSmmmo.............',
      '...........ommmmmmmmo.............',
      '............oooooooo..............',
      '..................................',
      '..................................',
      '..................................'
    ],
    back: [
      '...............rr.................',
      '..............rRRr................',
      '.............oRRRRo...............',
      '..........ooooyyyyoooo............',
      '.........oLLssssssssLLo...........',
      '........oLssssssssssssLo..........',
      '........osssLLLLLLLLssso..........',
      '.......cossssssssssssssco.........',
      '.......cossssSSSSSSssssco.........',
      '.......cossssSSSSSSssssco.........',
      '........oSSSSRRRRRRSSSSo..........',
      '........oSSSSSSSSSSSSSSo..........',
      '.........ooSSSSSSSSSSoo...........',
      '.........oRrrrrrrrrrrRo...........',
      '........oRrRRRRRRRRRRdRo..........',
      '.......oRrRRRRRRRRRRRRdRo.........',
      '......oRrRRRRRRRRRRRRRRdRo........',
      '......oRrRRRRRRRRRRRRRRdRo........',
      '......oRrRRRRRRRRRRRRRRdRo........',
      '......oRrRRRRRRRRRRRRRRdRo........',
      '......oRrRRRRRRRRRRRRRRdRo........',
      '.......oRRRRRRRRRRRRRRddo.........',
      '........oRRRRRRRRRRRRddo..........',
      '.........oooooooooooooo...........',
      '..................................',
      '..................................',
      '..................................'
    ]
  }
};

export function drawHero(c, x, y, { dir = 'down', state = 'idle', frame = 0, time = 0, idleSeconds = 0, skin = 'knight', noShadow = false } = {}) {
  const running = state === 'run';
  const moving = running || state === 'walk';
  const interacting = state === 'interact';
  const spawning = state === 'spawn';
  const typing = state === 'idle' && idleSeconds > 6;
  const side = dir === 'left' || dir === 'right';
  const back = dir === 'up';
  const flip = dir === 'left' ? -1 : 1;
  const phase = Math.floor(frame) % 4;
  const stride = moving ? ([0, 1, 0, -1][phase] ?? 0) * (running ? 3 : 2) : 0;
  const lift = interacting ? 3 + Math.round(Math.abs(Math.sin(time * 14)) * 4)
    : spawning ? Math.round(Math.abs(Math.sin(time * 9)) * 4)
      : moving ? Number(phase % 2 === 0) : Math.round(Math.sin(time * 3) * 0.5);
  const lean = running && side ? 2 : 0;
  const sway = Math.round(Math.sin(time * (running ? 16 : 4)) * (running ? 2 : 1));

  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (!noShadow) shadow(c, 0, 0, 9, 3);
  c.translate(0, -lift);
  c.scale(flip, 1);

  const spec = HERO_SPRITES[skin] || HERO_SPRITES.knight;
  const leg = spec.leg;

  // 双腿与精致小鞋（绘制在躯干后方，确保与裙摆/短裤严密衔接并支持四向步态动画）
  const baseY = skin === 'iceblue' ? -32 : -30;
  for (const sgn of [-1, 1]) {
    const footX = (side ? sgn * 1 : sgn * 3) + (side ? sgn * stride : 0);
    const footY = -4 + (side ? -Math.max(0, sgn * stride) : Math.round(sgn * stride / 2));
    if (leg.skin) {
      rect(c, footX - 1, footY - 8, 3, 6, leg.skin);
      if (sgn === 1 && leg.strap && !back) rect(c, footX - 1, footY - 5, 3, 1, leg.strap);
    } else {
      rect(c, footX - 1, footY - 7, 3, 4, leg.sock);
    }
    rect(c, footX - 1, footY - 3, 3, 4, leg.sock);
    rect(c, footX + 1, footY - 3, 1, 4, leg.sockShade);
    rect(c, footX - 2, footY + 1, 4, 3, leg.shoe);
    rect(c, footX - 1, footY + 1, 2, 1, leg.shoeTop);
  }

  // 主体精绘像素角色（统一 34 列柔和分色描边风格）
  const grid = back ? spec.back : spec.front;
  drawSprite(c, grid, spec.pal, -17 + lean, baseY);

  // 奔跑/行走时的微动发尾、披风或蝴蝶结飘动细节
  if (skin === 'iceblue' && moving) {
    rect(c, -15 + sway, baseY + 23, 2, 2, '#80bde8');
    rect(c, 13 - sway, baseY + 23, 2, 2, '#7ad4d8');
  } else if (skin === 'jufufu') {
    const wag = Math.round(Math.sin(time * (running ? 16 : 4.5)));
    if (wag !== 0) {
      rect(c, 10 + wag, baseY + 1, 2, 2, '#ffe27c');
      rect(c, 11 + wag, baseY + 3, 2, 2, '#f8f2e8');
    }
  } else if (skin === 'limebun' && !back && !typing && !interacting) {
    // 标志性细刃太刀
    line(c, 7 + lean, baseY + 19, 12 + lean, baseY + 14, '#2c2530', 1);
    rect(c, 6 + lean, baseY + 19, 2, 2, '#ffe066');
    line(c, 5 + lean, baseY + 21, -2 + lean, baseY + 26, '#75728a', 2);
    line(c, 5 + lean, baseY + 20, -1 + lean, baseY + 25, '#e6ebfa', 1);
  } else if (skin === 'scholar' && !back && !typing && !interacting) {
    // 算法精装书
    box(c, 7 + lean, baseY + 15, 6, 7, '#f7f3e6', '#22283a');
    rect(c, 8 + lean, baseY + 17, 4, 1, '#284570');
    rect(c, 8 + lean, baseY + 19, 3, 1, '#f2b830');
  } else if (skin === 'knight' && !back && !typing && !interacting) {
    // 交大像素光剑
    line(c, 8 + lean, baseY + 18, 13 + lean, baseY + 11, '#222b3d', 2);
    line(c, 8 + lean, baseY + 18, 13 + lean, baseY + 11, CYAN, 1);
    rect(c, 12 + lean, baseY + 11, 1, 2, '#e6ffff');
    rect(c, 7 + lean, baseY + 18, 2, 2, GOLD);
  }

  // 待机敲代码彩蛋
  if (typing) {
    box(c, -6, -18, 12, 7, '#256381');
    rect(c, -4, -16, 8, 3, CYAN);
    box(c, -8, -12, 16, 3, '#879eb9');
  }

  c.scale(flip, 1);
  if (interacting) {
    const bubbleY = -48 + Math.round(Math.sin(time * 9));
    box(c, -6, bubbleY, 13, 13, GOLD);
    rect(c, -1, bubbleY + 12, 3, 2, INK);
    rect(c, 0, bubbleY + 3, 2, 4, '#6c381f');
    rect(c, 0, bubbleY + 8, 2, 2, '#6c381f');
  }
  if (spawning) {
    sparkle(c, -14, -24, time, CYAN);
    sparkle(c, 14, -14, time + 1, GOLD);
  }
  c.restore();
}

// 统一 26x20 精绘柔和描边像素宠物模板（圆润蓬松轮廓 + 亮晶晶高光眼 + 针织围巾）
const PET_SPRITES = {
  tabby: {
    pal: {
      o: '#6b3e22', K: '#2c2220', W: '#ffffff',
      f: '#f5aa52', L: '#ffcf7d', d: '#d47930', s: '#9c4b1e',
      c: '#fff4da', p: '#f29ea0', r: '#f5a6ae',
      y: '#f4c03e', Y: '#fff0a8', g: '#d18e1c'
    },
    paw: { fill: '#fff4da', edge: '#6b3e22' },
    grid: [
      '..........................',
      '...........oo.....oo......',
      '..........oLpo...opLo.....',
      '..........oLfpooopfLo.....',
      '...oo....oLLffsssffLLo....',
      '..oLfo...oLfffffffffLo....',
      '..ofso...ofWKffffWKffo....',
      '..oLfo...ofKKccpcKKffo....',
      '...oLfo.oLfrccccccrfLo....',
      '....oLooLffooyYYyYYoo.....',
      '....oLLfLLffoygyygyyo.....',
      '....ofssffssfooygyyo......',
      '.....oLfffffLfooyyo.......',
      '.....odccccccdo.oo........',
      '......oooooooo............'
    ]
  },
  leopard: {
    pal: {
      o: '#4d5866', K: '#262d38', W: '#ffffff',
      f: '#e2e8ee', L: '#f7fafc', d: '#b7c2ce', s: '#5c6878',
      e: '#62b2d8', p: '#e8a2aa', r: '#f0b2ba',
      b: '#9c643c', B: '#c98e5c', u: '#734525'
    },
    paw: { fill: '#f7fafc', edge: '#4d5866' },
    grid: [
      '..........................',
      '..oo.......oo.....oo......',
      '.oLLo.....oLdo...odLo.....',
      '.oLso.....oLLdooodLLo.....',
      '.oLfo....oLLffsffsfLLo....',
      '..oLso...oLfffffffffLo....',
      '..oLfo...ofWKefffWKefo....',
      '...oLso..ofKKLLpLLKKfo....',
      '...oLfo.oLfrLLLLLLrfLo....',
      '....oLooLffoobBBBBboo.....',
      '....oLsfffLsfobubbbbo.....',
      '....offffLsffoobbbbo......',
      '.....oLddfffLfoobbo.......',
      '.....odLLLLLLdo.oo........',
      '......oooooooo............'
    ]
  },
  reindeer: {
    pal: {
      o: '#4f2f1e', K: '#291a14', W: '#ffffff',
      a: '#c28c54', A: '#8f5d32',
      f: '#9c5d38', L: '#bd7c52', d: '#784224', c: '#f2d9b6',
      n: '#d93842', N: '#ff8a92',
      R: '#cc333f', w: '#fff8eb', G: '#388e4c', r: '#e8908c'
    },
    paw: { fill: '#5c331e', edge: '#4f2f1e' },
    grid: [
      '.........a..a.....a..a....',
      '..........aa.......aa.....',
      '..........oAoo...ooAo.....',
      '..........oLcooooocLo.....',
      '..........oLLLLLLLLLo.....',
      '.........oLLffffffffLo....',
      '.........oLfWKffffLLfLo...',
      '...oo....oLfKKccccLLNno...',
      '..oLco...oLfrcccccccnno...',
      '...oLoo.oLffooRwGwRoo.....',
      '...oLLffLfffLoRGRwRGo.....',
      '....ofcfffcfLfooRwRo......',
      '.....oLfffffLfo.oRGo......',
      '.....odccccccdo..oo.......',
      '......oooooooo............'
    ]
  },
  penguin: {
    pal: {
      o: '#222b3d', K: '#182030', W: '#ffffff',
      b: '#2e3a52', B: '#4a5c7d', L: '#6d82a8',
      w: '#f7f9fc', s: '#dbe3ee',
      y: '#f59230', Y: '#ffbd59', r: '#f5a6be',
      p: '#f06ba8', P: '#ffa6cf', d: '#cc4582'
    },
    paw: { fill: '#f59230', edge: '#222b3d' },
    grid: [
      '..........................',
      '..........oooooo..........',
      '........ooLLBBBBoo........',
      '.......oLBBBBbbbbbo.......',
      '......oBBbwwbbwwbbbo......',
      '......oBbWKwwwwWKbbo......',
      '......oBbKKwYYwKKbbo......',
      '......oBbrwyyyywrbbo......',
      '.....ooBoopPPPPppoo.......',
      '....oBbboppdppdpppo.......',
      '....oBboobpPwwwwwbo.......',
      '....oBboobppwwwwsbo.......',
      '.....oo..obdwwwwsbo.......',
      '..........obssssbo........',
      '...........oooooo.........'
    ]
  },
  silverfox: {
    pal: {
      o: '#56647a', K: '#262e3d', W: '#ffffff',
      f: '#e8eef5', L: '#f9fbff', d: '#c0ccd9',
      p: '#f5c2b8', c: '#fff4c8', r: '#f5a8ba',
      e: '#4287e0', b: '#346fd1', B: '#75aaff', u: '#2452a3'
    },
    paw: { fill: '#8897ab', edge: '#56647a' },
    grid: [
      '..........................',
      '..........oo.....oo.......',
      '..ooo....oLpo...opLo......',
      '.ocLLo...oLfpooopfLo......',
      '.occLo...oLLfffffLLo......',
      '.oLffo..oLLfffffffLLo.....',
      '..oLffo.ofWKefffWKefo.....',
      '..oLffo.ofKKLLLLLKKfo.....',
      '...oLffooLfrLLKLLrfLo.....',
      '....oLooLffoobBBBBboo.....',
      '....oLLfLLffobubbbBbo.....',
      '.....offfffffoobbbbo......',
      '.....oLddfffLfoobuo.......',
      '......odLLLLdo..oo........',
      '.......oooooo.............'
    ]
  },
  samoyed: {
    pal: {
      o: '#697874', K: '#283033', W: '#ffffff',
      f: '#fcfcf7', L: '#ffffff', d: '#dfe6e0',
      p: '#f7b2be', r: '#f7b4c2', m: '#e87e92',
      t: '#2da8a0', T: '#7ee6dc', u: '#1e7d77'
    },
    paw: { fill: '#ffffff', edge: '#697874' },
    grid: [
      '..........................',
      '..........oo.....oo.......',
      '.........oLpo...opLo......',
      '.........oLfpooopfLo......',
      '..ooo...oLLfffffffLLo.....',
      '.oLLLo..oLfffffffffLo.....',
      '.oLddo..ofWKfffffWKfo.....',
      '.oLLLo..ofKKffKffKKfo.....',
      '..ooo..oLfrffpmpffrfLo....',
      '....oo.oLffootTTTTtoo.....',
      '...oLLfLLfffotutttTto.....',
      '...oLffffffffootttto......',
      '....oLddffffLfootuo.......',
      '.....odLLLLLLdo.oo........',
      '......oooooooo............'
    ]
  }
};

export function drawPet(c, x, y, { dir = 'right', moving = false, time = 0, bubble = '', skin = 'tabby', noShadow = false } = {}) {
  const flip = dir === 'left' ? -1 : 1;
  const paw = moving ? Math.round(Math.sin(time * 19)) : 0;
  const wag = Math.round(Math.sin(time * (moving ? 14 : 4)));
  const spec = PET_SPRITES[skin] || PET_SPRITES.tabby;

  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (!noShadow) shadow(c, 0, 0, 8, 2);
  c.save();
  c.translate(0, -Math.abs(paw));
  c.scale(flip, 1);

  // 可爱圆润小爪子（支持奔跑摆动）
  const p = spec.paw;
  if (skin === 'penguin') {
    box(c, -5, -3 + paw, 4, 3, p.fill, p.edge);
    box(c, 1, -3 - paw, 4, 3, p.fill, p.edge);
  } else {
    box(c, -8, -4 + paw, 4, 4, p.fill, p.edge);
    box(c, -3, -4 - paw, 4, 4, p.fill, p.edge);
    box(c, 2, -4 + paw, 4, 4, p.fill, p.edge);
  }

  // 主体精绘像素宠物（柔和分色描边）
  drawSprite(c, spec.grid, spec.pal, -13, -17);

  // 尾巴微摆动感点缀
  if (wag !== 0 && skin !== 'penguin') {
    const tipColor = skin === 'silverfox' ? '#fff4c8' : skin === 'leopard' ? '#f7fafc' : skin === 'samoyed' ? '#ffffff' : '#ffcf7d';
    rect(c, -11, -13 + wag, 2, 2, tipColor);
  }

  c.restore();
  if (bubble) {
    c.font = 'bold 9px ui-monospace, "PingFang SC", monospace';
    const half = Math.ceil(c.measureText(bubble).width / 2) + 4;
    box(c, -half, -34, 2 * half, 13, '#fff8db');
    rect(c, -2, -22, 4, 3, INK);
    rect(c, -1, -22, 2, 2, '#fff8db');
    text(c, bubble, 0, -27, 9, INK);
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
