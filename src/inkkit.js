// A toolkit for scenes drawn in numbered inks, like Shrine Pass, Ice Gorge Falls and Mirror Lake.
// A scene paints its shapes once with ink numbers on S.indexedLayer layers; each light key gives
// every ink a colour from three parallel ramps (day, sunset, night), so shadows stay cool and light
// stays warm. Scenes get these as S.ink: the shared inks, drawing helpers on whole art pixels, and a
// reflection that mirrors the live frame.
(() => {
const S = PixelScenes.S, { W, H, vn, fbm, cl, mixc, hx, snap } = S;
const { sin, cos, round, floor, abs, max, min, sqrt, PI } = Math;
const R = () => S.R(), rand = (a, b) => a + floor(R() * (b - a + 1));

// Shared inks. 1-5 rock, 6-10 snow, 11-15 distant range, 16-19 mid ridges and trees,
// 20-23 cloud, 24-25 wood, 26 gilt, 27-31 flags, 32-36 their shadows, 37 a dark recess,
// 38 flame, 39 dry grass. 40-52: 40-41 open water, 42-44 ice, 45-48 falling water and foam,
// 49-50 birch bark and its marks, 51-52 bare twigs. A scene can add its own from 53.
const day = [
  '1d2333', '2e3548', '475066', '67718a', '8f9bb2',
  '7f97c4', 'a5bde0', 'c9dcf0', 'e8f1fa', 'ffffff',
  '5d6f93', '7a8db0', '99abca', 'b9cbe6', 'e6f0fb',
  '3b4c6e', '56698d', '1f3a3c', '2f5451',
  '7c93b8', 'a9bdd8', 'd2dff0', 'f4f8ff',
  '4a2f25', '7a5038', 'e0a73a',
  '2f6fd0', 'f2f2ea', 'd23a32', '2e9a52', 'f2c531',
  '1f4a94', 'b8bcc8', '952631', '1f6a3e', 'b88a1e',
  '120f18', 'ffd36b', 'b08a50',
].map(hx);
const sunset = [
  '241a2e', '3a2a40', '5c3f52', '8a5a5e', 'c47e6a',
  '6b5a8a', '8f77a6', 'c497b0', 'f4c0a8', 'ffe6c8',
  '6a5070', '9a6a80', 'c98a8c', 'b890b0', 'ffcfb0',
  '3e2e4e', '5e4462', '23263a', '35384c',
  '86709a', 'b28eb0', 'e2b0b2', 'ffd2b4',
  '3a2224', '6e4030', 'ffb04a',
  '3a5cb0', 'f8e0cc', 'e04a3a', '3c8a58', 'ffc040',
  '2a3c7c', 'c0a0a8', '9a2c34', '2a5c44', 'c08a30',
  '160c14', 'ffd070', 'c08850',
].map(hx);
const night = [
  '0b0f1c', '131a2c', '1e2840', '2c3a58', '425478',
  '27365c', '35497a', '4a6294', '6a84b4', '93acd6',
  '1a2440', '24325a', '33466f', '3e527e', '6a82b0',
  '121a30', '1a2540', '0e1820', '15232c',
  '2a3a5e', '3a4e76', '536a94', '7a92bc',
  '1a1418', '2c2228', '8a6a3a',
  '1e3060', '6a7490', '5a2030', '1c4038', '7a6a3a',
  '141e40', '444c66', '3a1420', '122a26', '50462a',
  '07060c', 'ffcf6a', '4a4038',
].map(hx);
day.push(...['14304a', '24506e', '6f93b8', 'a3c4e0', 'd4e8f6', '4f7fae', '86b6dc', 'bfe2f6', 'f4fcff', 'e9e4da', '24201f', '5a3328', '8a4e3a'].map(hx));
sunset.push(...['2a2848', '3e3d64', '8a7aa6', 'b69cc0', 'e6c4cc', '6a6a9e', '9c90c0', 'd6b8d0', 'ffeedd', 'f0d2bc', '2a1c20', '5c2c2a', '9a5040'].map(hx));
night.push(...['0a1424', '10203a', '2e4268', '42608e', '6a88b8', '243e6a', '36598e', '5a80b4', '8eb0dc', '8a92aa', '0c0a10', '2a1a1e', '3e2626'].map(hx));

// art.colors for a scene: the shared inks, plus { day, sunset, night } of its own (hex strings)
function colors(extra) {
  const d = day.concat((extra?.day || []).map(hx)), s = sunset.concat((extra?.sunset || []).map(hx)), n = night.concat((extra?.night || []).map(hx));
  return key => {
    const warm = cl((key.sun[0] - key.sun[2] - .15) * 1.55);
    return { sky: key.sky, ink: [0, ...d.map((c, i) => snap(mixc(mixc(c, s[i], warm), n[i], key.night)))] };
  };
}

function span(l, a, b, y, ink) {
  y = round(y); if (y < 0 || y >= H) return;
  a = max(0, round(a)); b = min(l.w - 1, round(b)); if (b < a) return;
  l.mat.fill(ink, y * l.w + a, y * l.w + b + 1);
}
function dot(l, x, y, ink) {
  x = round(x); y = round(y); if (x < 0 || y < 0 || x >= l.w || y >= H) return;
  l.mat[y * l.w + x] = ink;
}
function box(l, x, y, w, h, ink) { for (let i = 0; i < h; i++) span(l, x, x + w - 1, y + i, ink); }
const at = (l, x, y) => (x < 0 || y < 0 || x >= l.w || y >= H) ? 0 : l.mat[y * l.w + x];

// A mountain range from a list of summits. Faces toward the left catch the light;
// snow follows diagonal couloirs and thins with depth, in clusters rather than speckle.
function range(l, peaks, ramp, yEnd, opt) {
  const tops = new Int16Array(l.w).fill(H);
  // tallest first, so lower summits stand in front of it
  for (const p of [...peaks].sort((a, b) => a.y - b.y)) {
    for (let x = 0; x < l.w; x++) {
      const dx = x - p.x, base = p.y + abs(dx) * (dx < 0 ? p.l : p.r);
      if (base > yEnd) continue;
      const top = round(base + (fbm(x / 15, opt.seed + p.x, 4) - .5) * opt.jag + (fbm(x / 4, opt.seed + 3, 2) - .5) * opt.jag * .25);
      tops[x] = min(tops[x], top);
      for (let y = max(0, top); y < yEnd; y++) {
        const d = y - p.y, depth = y - top;
        const fold = dx - p.drift * d / 80 + (fbm(y / 19, p.x + 4, 3) - .5) * 24;
        const lit = fold < 0;
        const vein = fbm((x + (lit ? .72 : -.72) * d + 4 * sin(y / 8)) / 11, y / 30 + opt.seed, 3);
        const snow = vein + opt.snow - depth / opt.fall + .12 * sin(x / 10);
        let ink;
        if (depth < 1) ink = lit ? ramp[5] : ramp[3];
        else if (snow > .56) ink = lit ? (snow > .86 && depth < 40 ? ramp[5] : ramp[4]) : ramp[3];
        else if (snow > .42) ink = lit ? ramp[2] : ramp[1];
        else ink = lit ? ramp[1] : ramp[0];
        l.mat[y * l.w + x] = ink;
      }
    }
  }
  return tops;
}
// A small fir: stacked, drooping tiers with snow on the upper side.
function fir(l, x, y, h, dark, light, snow) {
  for (let i = 0; i < h; i++) {
    const q = i / h, tier = (i % 3) / 3, half = round((.6 + q * 2.6) * (h / 9) * (.55 + tier * .6));
    span(l, x - half, x + half, y - h + i, dark);
    span(l, x - half, x - 1, y - h + i, light);
    if (snow && tier === 0 && half > 0) span(l, x - half + 1, x + max(0, half - 2), y - h + i, snow);
  }
  box(l, x, y, 1, 2, dark);
}
// A boulder: a few flat facets lit from the upper left, snow lying on the upward faces.
function boulder(l, x, y, w, h, capped = true) {
  const n = rand(5, 7), vs = [], rx = w / 2, ry = h, cy = y + h;
  for (let i = 0; i < n; i++) {
    const a = PI + (i / (n - 1)) * PI, j = .78 + R() * .3;
    vs.push([x + cos(a) * rx * j, cy + sin(a) * ry * j]);
  }
  const facet = (px, py) => {
    const a = Math.atan2(py - cy, px - x); let k = floor(((a + 2 * PI) % (2 * PI) - PI) / PI * (n - 1));
    return max(0, min(n - 2, k));
  };
  for (let yy = round(cy - ry * 1.1); yy <= cy; yy++) {
    let a = 1e9, b = -1e9;
    for (let i = 0; i < n - 1; i++) {
      const [x0, y0] = vs[i], [x1, y1] = vs[i + 1];
      if ((yy >= min(y0, y1)) && (yy <= max(y0, y1)) && y0 !== y1) { const xx = x0 + (yy - y0) / (y1 - y0) * (x1 - x0); a = min(a, xx); b = max(b, xx); }
    }
    if (a > b) continue;
    for (let xx = round(a); xx <= round(b); xx++) {
      const k = facet(xx, yy), mid = PI + (k + .5) / (n - 1) * PI, light = -cos(mid) * .6 - sin(mid) * .8;
      let ink = light > .75 ? 4 : light > .25 ? 3 : light > -.2 ? 2 : 1;
      if (yy === round(cy)) ink = 1;
      dot(l, xx, yy, ink);
    }
    if (capped) {
      // snow on the upper facets, a few pixels deep along the top edge
      for (let xx = round(a); xx <= round(b); xx++) {
        const above = at(l, xx, yy - 1), k = facet(xx, yy), mid = PI + (k + .5) / (n - 1) * PI;
        if (sin(mid) < -.55 && (above < 1 || above > 8 || at(l, xx, yy - 3) > 8 && at(l, xx, yy - 3) < 11) && vn(xx / 4, yy / 3 + x) > .3) dot(l, xx, yy, above > 8 && above < 11 ? 9 : 10);
      }
    }
  }
}
// A cairn of flat stacked stones.
function cairn(l, x, y, h) {
  let yy = y;
  for (let i = 0; yy > y - h; i++) {
    const w = max(2, round((h - (y - yy)) * .45 + rand(-1, 1))), th = rand(1, 2), dx = rand(-1, 1);
    for (let k = 0; k < th; k++) {
      span(l, x + dx - w, x + dx + w, yy - k, k === th - 1 ? 4 : 3);
      dot(l, x + dx + w, yy - k, 2);
    }
    span(l, x + dx - w + 1, x + dx + w - 1, yy - th, 9);
    yy -= th + 1;
  }
  span(l, x - 1, x + 1, yy, 10);
  return yy;
}

function bayer(x, y) { const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; return (B[(y & 3) * 4 + (x & 3)] + .5) / 16; }

// A large spruce: drooping tiers, darker on the right, each tier loaded with snow on top.
function spruce(l, x, y, h, dark = 18, light = 19, snow = 9) {
  const top = y - h, tiers = max(4, round(h / 12)), tw = max(1, round(h / 110));
  box(l, x - tw, round(y - h * .3), 2 * tw + 1, round(h * .3) + 2, 24);
  dot(l, x, top - 1, dark); dot(l, x, top - 2, dark);
  for (let k = 0; k < tiers; k++) {
    const q = (k + 1 + (vn(k * 1.7, x) - .5) * .5) / tiers, yT = round(top + q * h * .9), hw = 2 + q * h * .23 * (.85 + .3 * vn(k, x)), th = max(3, round(h * .9 / tiers * 1.6));
    for (let i = 0; i < th; i++) {
      const v = (i + 1) / th, w = hw * (.25 + .75 * v), yy = yT - th + i + 1;
      span(l, x - w, x + w, yy, dark);
      span(l, x - w, x - w * .3, yy, light);
      // snow in clumps along the top of the tier, heavier toward the trunk
      if (i < 3) for (let xx = round(x - w); xx <= x + w; xx++) {
        const s = vn(xx / 5 + k * 3.1, k) - abs(xx - x) / (w + 1) * .3;
        if (s > (i === 0 ? .36 : i === 1 ? .46 : .6)) dot(l, xx, yy, xx < x - w * .3 ? snow + 1 : snow);
      }
    }
    // the tips of each tier hang below it
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) dot(l, x + s * round(hw - j * 2), yT + 1 + (j === 0 ? 1 : 0), dark);
  }
}

// A birch: a white trunk with dark marks, shaded on the right, and a crown of bare twigs.
function birch(l, x, y, h, w = 3) {
  for (let i = 0; i < h; i++) {
    const yy = y - i, tw = max(1, round(w * (1 - i / h * .6))), lean = round(sin(i / 37 + x) * 1.5);
    span(l, x + lean, x + lean + tw - 1, yy, 49);
    if (tw > 2) span(l, x + lean + round(tw * .65), x + lean + tw - 1, yy, 8);
    // dark marks: short dashes across the bark, more of them low on the trunk
    if (vn(x * 3, i / 2.2) > .74 - .1 * (1 - i / h)) { const a = rand(0, max(0, tw - 2)); span(l, x + lean + a, x + lean + min(tw - 1, a + rand(1, 3)), yy, 50); }
  }
  const twig = (x0, y0, dir, len, depth) => {
    let px = x0, py = y0;
    for (let j = 0; j < len; j++) {
      px += dir * (.3 + R() * .45); py -= .75 + R() * .5;
      dot(l, px, py, depth ? 51 : 52);
      if (depth && R() < .12) twig(px, py, R() < .5 ? -dir : dir, round(len * .5), depth - 1);
    }
  };
  for (let i = round(h * .35); i < h; i += rand(2, 4)) twig(x + round(w / 2), y - i, R() < .5 ? -1 : 1, rand(6, 18 + round(w * 2)), 2);
}

// A reflection for open water: rows of the live frame above the axis, flipped and rippling.
// With Sharp reflections on it is drawn at screen resolution, otherwise at the art's own pixels.
// o: { axis, y0, y1, mask (a canvas in layer coordinates, opaque where water shows), stretch, amp, tint }
function mirror(o) {
  const water = document.createElement('canvas'), stretch = o.stretch || 1.17, amp0 = o.amp ?? 1;
  const tint = o.tint || ['#072c4526', '#0934575a', '#081c40aa'];
  const ripples = Array.from({ length: 220 }, () => [R() * W, R(), R() * PI * 2, rand(1, 7)]);
  return (ctx, sc, E, pan) => {
    const res = E.hdRefl ? sc : 1, t = E.time, wind = E.wv.wind / 55, span = o.y1 - o.y0, w = W * res, h = span * res;
    if (water.width !== w || water.height !== h) { water.width = w; water.height = h; }
    const g = water.getContext('2d');
    g.save();
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#102742'; g.fillRect(0, 0, w, h);
    g.imageSmoothingEnabled = true;
    for (let r = 0; r < h; r++) {
      const y = o.y0 + (r + .5) / res, kk = max(0, y - o.axis), z = (y - o.y0) / span, d = sqrt(kk / (o.y1 - o.axis) + .04), phase = 115 * d;
      const swell = sin(phase - t * .94) + .6 * sin(phase * .53 - t * .67);
      const chop = sin(phase * 3.7 - t * 2.1 + swell) + .56 * sin(phase * 6.8 + t * 1.4);
      const amp = (z + .06) * (1 + 1.9 * wind) * amp0, dx = amp * (1.4 * swell + .74 * chop), dy = amp * (swell + 1.4 * chop);
      const sy = (o.axis - kk * stretch + dy) * sc;
      if (sy < 0) continue;
      g.drawImage(ctx.canvas, dx * sc, sy, W * sc, max(1, stretch * sc / res), 0, r, w, 1);
    }
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, tint[0]); gr.addColorStop(.6, tint[1]); gr.addColorStop(1, tint[2]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // light catching the small waves
    g.scale(res, res);
    g.fillStyle = '#b9faff';
    for (const [x, v, ph, size] of ripples) {
      const wave = sin(ph + t * .9);
      g.globalAlpha = .08 * (1 + wave) * (.6 + wind * .5);
      g.fillRect(round(x + 4 * wave), round(v * span), size, 1 / res);
    }
    g.globalAlpha = 1;
    if (o.mask) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'destination-in';
      g.imageSmoothingEnabled = false;
      g.drawImage(o.mask, round(-pan * res), round(-o.y0 * res), o.mask.width * res, o.mask.height * res);
    }
    g.restore();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(water, 0, o.y0 * sc, W * sc, span * sc);
  };
}
// A mask canvas for mirror(): opaque where test(x, y) is true, in a layer's coordinates.
function mask(l, test) {
  const c = document.createElement('canvas'); c.width = l.w; c.height = H;
  const g = c.getContext('2d'), im = g.createImageData(l.w, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < l.w; x++) if (test(x, y)) im.data[(y * l.w + x) * 4 + 3] = 255;
  g.putImageData(im, 0, 0);
  return c;
}

// A waterfall's moving highlights occupy a small rectangle. Precompute the
// pixel offsets and noise coordinates once, then upload just that rectangle.
function waterfall(flow, brightest = 48) {
  if (!flow.length) return () => {};
  let x0 = Infinity, y0 = Infinity, x1 = 0, y1 = 0;
  for (const p of flow) {
    x0 = min(x0, p.x); x1 = max(x1, p.x);
    y0 = min(y0, p.y); y1 = max(y1, p.y);
  }
  const c = document.createElement('canvas');
  c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
  const g = c.getContext('2d'), im = g.createImageData(c.width, c.height);
  const pixels = new Uint32Array(im.data.buffer), count = flow.length;
  const offsets = new Uint32Array(count), base = new Uint8Array(count);
  const u = new Float64Array(count), v = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const p = flow[i];
    offsets[i] = (p.y - y0) * c.width + p.x - x0;
    base[i] = p.ink; u[i] = p.column * .48; v[i] = p.drop * 1.7;
  }
  const rgba = new Uint8ClampedArray((brightest + 1) * 4);
  const colors = new Uint32Array(rgba.buffer);
  let last;
  return (ctx, t, ink) => {
    if (last !== ink) {
      last = ink;
      for (let i = 1; i <= brightest; i++) {
        const n = parseInt(ink[i].slice(1), 16);
        rgba.set([n >> 16, n >> 8 & 255, n & 255, 255], i * 4);
      }
    }
    pixels.fill(0);
    for (let i = 0; i < count; i++) {
      const n = vn(u[i], v[i] - t * 4.4);
      if (n >= .53) pixels[offsets[i]] = colors[min(brightest, base[i] + (n > .75 ? 2 : 1))];
    }
    g.putImageData(im, 0, 0);
    ctx.drawImage(c, x0, y0);
  };
}

S.ink = { waterfall, colors, span, dot, box, at, range, fir, spruce, boulder, cairn, birch, bayer, mirror, mask, rand };
})();
