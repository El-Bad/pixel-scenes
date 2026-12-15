// Shrine Pass. A small stone shrine on a high mountain pass, prayer flags in the wind,
// and a valley below filled with a slow sea of cloud. Drawn like Moonveil Falls: the
// shapes are painted once in numbered inks, and each light key gives every ink a colour.
// Only the flags, the fog, the incense smoke and the weather move.
PixelScenes.register({
  id: 'shrine', name: 'Shrine Pass', category: 'Quiet places',
  option: { label: 'Valley', values: { sea: 'Sea of clouds', low: 'Low fog' }, def: 'sea' },
  weather: { spindrift: { n: 'Spindrift', cov: .3, snow: 1, wind: 46, haze: .05, mist: 0 } },
  newSeed: 'Draw a new pass',
  build(st, S) {
    const { W, H, R, vn, fbm, cl, mixc, hx, snap } = S;
    const { sin, cos, round, floor, abs, max, min, sqrt, PI } = Math;
    const rand = (a, b) => a + floor(R() * (b - a + 1));
    const far = S.indexedLayer(.03), ridges = S.indexedLayer(.1), spurs = S.indexedLayer(.2);
    const pass = S.indexedLayer(.5), front = S.indexedLayer(.95);

    // Inks. 1-5 rock, 6-10 snow, 11-15 distant range, 16-19 mid ridges and trees,
    // 20-23 cloud, 24-25 wood, 26 gilt, 27-31 flags, 32-36 their shadows,
    // 37 the shrine's dark niche, 38 flame, 39 dry grass.
    // Three parallel ramps; every light key mixes them, so shadows stay cool and light stays warm.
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
    function colors(key) {
      const warm = cl((key.sun[0] - key.sun[2] - .15) * 1.55);
      const ink = [0, ...day.map((c, i) => snap(mixc(mixc(c, sunset[i], warm), night[i], key.night)))];
      return { sky: key.sky, ink };
    }

    // ---------- drawing helpers, all on whole art pixels ----------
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

    // ---------- the far range ----------
    const sx = rand(-12, 12);
    const farPeaks = [
      { x: -30, y: 116, l: .6, r: .55, drift: -4 }, { x: 96, y: 82, l: .7, r: .62, drift: 6 },
      { x: 226, y: 98, l: .66, r: .58, drift: -8 }, { x: 356 + sx, y: 44, l: .74, r: .66, drift: 12 },
      { x: 472, y: 84, l: .6, r: .7, drift: -5 }, { x: 574, y: 60, l: .7, r: .62, drift: 7 },
      { x: 700, y: 104, l: .6, r: .6, drift: 0 },
    ];
    range(far, farPeaks, [11, 12, 13, 14, 15, 15], 260, { seed: 3, jag: 14, snow: .3, fall: 120 });

    // ---------- mid ridges falling into the valley ----------
    const ridgePeaks = [
      { x: -60, y: 118, l: .3, r: .23, drift: 40 }, { x: 700, y: 134, l: .27, r: .3, drift: -40 },
      { x: 270, y: 176, l: .4, r: .3, drift: 10 },
    ];
    const rt = range(ridges, ridgePeaks, [16, 17, 4, 7, 8, 9], H, { seed: 11, jag: 10, snow: .06, fall: 46 });
    for (let x = 0; x < ridges.w; x += rand(2, 6)) {
      const y = rt[x] + rand(14, 60);
      if (y < 196 || y > 300) continue;
      fir(ridges, x, y, rand(5, 10), 18, 19, y < 230 ? 8 : 0);
    }

    // ---------- near spurs poking out of the cloud ----------
    const spurPeaks = [{ x: 680, y: 194, l: .32, r: .3, drift: -20 }, { x: 412 + sx, y: 226, l: .9, r: 1.1, drift: 0 }];
    const st2 = range(spurs, spurPeaks, [1, 2, 3, 7, 8, 9], H, { seed: 21, jag: 8, snow: .1, fall: 30 });
    for (let x = 430; x < spurs.w; x += rand(2, 4)) {
      if (st2[x] > 300) continue;
      fir(spurs, x, st2[x] + rand(4, 26), rand(7, 15), 18, 19, 8);
    }

    // ---------- the pass ----------
    const shX = 252 + sx, ground = x => {
      let y = 258 + (fbm(x / 40, 41, 3) - .5) * 8;
      if (x < 150) y -= (150 - x) * .42 + (fbm(x / 12, 44, 2) - .5) * 6;
      if (x > 420) y += (x - 420) ** 1.2 * .35;
      return y;
    };
    const gy = new Int16Array(pass.w);
    for (let x = 0; x < pass.w; x++) {
      const top = round(ground(x)); gy[x] = top;
      for (let y = max(0, top); y < H; y++) {
        const d = y - top;
        // sunlit snow with long wind drifts; where the pass rolls over to the right
        // the slope turns away from the light and darkens in steps
        const drift = fbm(x / 70, y / 7 + 7, 3);
        let ink = d < 1 ? 10 : d < 3 ? 9 : drift > .66 ? 8 : 9;
        if (x > 420) { const turn = (x - 420) / 60 + d / 90; if (turn > .5 + bayer(x, y) * .25) ink = 8; if (turn > 1.3 + bayer(x, y) * .4) ink = 7; }
        if (y > 330 && drift > .52) ink = 8;
        pass.mat[y * pass.w + x] = ink;
      }
    }
    // the rocky shoulder on the left
    for (let k = 0; k < 9; k++) {
      const x = rand(0, 140), y = round(ground(x)) - rand(2, 10);
      boulder(pass, x, y, rand(14, 34), rand(9, 18));
    }
    for (let k = 0; k < 7; k++) {
      const x = rand(160, 420); if (abs(x - shX) < 40) continue;
      boulder(pass, x, round(ground(x)) - 3, rand(6, 12), rand(4, 6));
    }
    // rocks breaking through where the pass falls away
    for (const [x, w, h] of [[452, 26, 11], [486, 18, 9], [520, 34, 15], [474, 10, 5]]) boulder(pass, x, round(ground(x)) - h + 4, w, h);
    // stones along the far edge of the pass, so it reads against the cloud beyond
    for (let x = 150; x < 430; x += rand(5, 14)) {
      if (abs(x - shX) < 30) continue;
      const w = rand(2, 6), y = gy[x];
      for (let i = 0; i < w; i++) { dot(pass, x + i, y - 1, i < w / 2 ? 3 : 2); dot(pass, x + i, y, 2); if (i > 0 && i < w - 1 && R() < .7) dot(pass, x + i, y - 2, 9); }
    }
    // the path trodden up to the shrine
    for (let y = round(ground(shX)) + 2; y < H; y++) {
      const v = (y - ground(shX)) / (H - ground(shX)), c = shX - 2 - 90 * v ** 1.4 + 6 * sin(v * 5), hw = 1.5 + 9 * v;
      span(pass, c - hw, c + hw, y, 7);
      span(pass, c - hw, c - hw + max(1, hw * .25), y, 6);
    }
    // a cairn and a few stones beside the path
    cairn(pass, shX + 62, gy[shX] + 34, 12);
    boulder(pass, shX + 96, gy[shX] + 40, 20, 8); boulder(pass, shX + 34, gy[shX] + 58, 14, 6);
    // dry grass through the snow
    for (let k = 0; k < 60; k++) {
      const x = rand(140, 440), y = round(ground(x)) + rand(1, 30);
      if (at(pass, x, y) < 7 || at(pass, x, y) > 10) continue;
      for (let j = 0; j < rand(2, 4); j++) dot(pass, x + j - 1, y - rand(1, 3), 39);
    }

    // the shrine: a stepped plinth, stone walls, a niche with a lamp, slate roofs and a gilt finial
    const base = round(ground(shX));
    box(pass, shX - 26, base - 3, 53, 4, 2);
    box(pass, shX - 24, base - 6, 49, 3, 3);
    span(pass, shX - 24, shX + 24, base - 6, 4);
    span(pass, shX - 26, shX + 26, base - 4, 9);
    for (let y = base - 30; y < base - 6; y++) {
      const row = floor((y - base + 30) / 4), joint = (y - base + 30) % 4 === 3;
      for (let x = shX - 17; x <= shX + 17; x++) {
        const stone = floor((x + row * 3 + (row % 2) * 4) / 7), u = (x - shX + 17) / 34;
        let ink = joint || (x + row * 3 + (row % 2) * 4) % 7 === 0 ? 2 : (stone + row) % 3 === 0 ? 4 : 3;
        if (u > .72 && ink !== 2) ink = (stone % 2) ? 2 : 3;
        if (u < .12 && ink === 3) ink = 4;
        dot(pass, x, y, ink);
      }
    }
    // the niche, arched
    for (let y = base - 21; y < base - 6; y++) {
      const a = y - (base - 21), hw = a < 3 ? [2, 3, 4][a] : 4;
      span(pass, shX - hw, shX + hw, y, 37);
    }
    box(pass, shX - 2, base - 9, 5, 2, 26);
    box(pass, shX, base - 12, 1, 3, 38);
    dot(pass, shX, base - 13, 31);
    // roofs
    const roof = (y, hw) => {
      box(pass, shX - hw, y, 2 * hw + 1, 3, 1);
      span(pass, shX - hw, shX + hw, y + 2, 2);
      for (let x = shX - hw; x <= shX + hw; x++) {
        const lump = vn(x / 5, y) > .45 ? 1 : 0;
        dot(pass, x, y - 1, 9); if (lump) dot(pass, x, y - 2, 10);
        if (vn(x / 3, y + 9) > .74) dot(pass, x, y + 3, 9);
      }
    };
    roof(base - 33, 23);
    box(pass, shX - 12, base - 39, 25, 6, 3);
    span(pass, shX - 12, shX - 6, base - 38, 4);
    roof(base - 41, 15);
    box(pass, shX - 3, base - 46, 7, 4, 26);
    span(pass, shX - 2, shX + 2, base - 47, 26);
    box(pass, shX, base - 53, 1, 6, 26);
    dot(pass, shX, base - 54, 31);
    const fin = { x: shX, y: base - 52 };
    // an incense burner of stone beside it
    box(pass, shX + 33, base - 7, 7, 6, 3);
    span(pass, shX + 32, shX + 40, base - 7, 4);
    box(pass, shX + 38, base - 6, 2, 5, 2);
    const smoke = [{ layer: 3, x: shX + 36, y: base - 9, rise: 6, life: 4.6, every: .38, dense: .55, r: 1 }];

    // the flag pole, a post and cairns
    const poleX = shX - 58, poleTop = round(ground(poleX)) - 74;
    for (let y = poleTop; y < ground(poleX); y++) { dot(pass, poleX, y, 25); dot(pass, poleX + 1, y, 24); }
    box(pass, poleX - 1, poleTop - 3, 4, 3, 26);
    dot(pass, poleX, poleTop - 4, 26);
    cairn(pass, poleX + 1, round(ground(poleX)) + 1, 8);
    const postX = 104, postTop = round(ground(postX)) - 22;
    for (let y = postTop; y < ground(postX); y++) { dot(pass, postX, y, 25); dot(pass, postX + 1, y, 24); }
    const cX = shX + 84, cTop = cairn(pass, cX, round(ground(cX)), 17);
    cairn(pass, shX - 36, base + 1, 7);
    cairn(pass, shX + 58, round(ground(shX + 58)) + 1, 6);

    // Prayer flag lines. The rope is part of the drawing; the flags hang from it and move.
    const flags = [];
    function line(l, layer, a, b, sag, fw, fh, gap, first = 0) {
      const len = abs(b.x - a.x), n = max(1, floor(len / gap));
      const ropeY = u => a.y + (b.y - a.y) * u + sag * 4 * u * (1 - u);
      for (let x = min(a.x, b.x); x <= max(a.x, b.x); x++) {
        const u = (x - a.x) / (b.x - a.x), y0 = ropeY(u), u2 = (x + 1 - a.x) / (b.x - a.x), y1 = ropeY(u2);
        for (let y = round(min(y0, y1)); y <= round(max(y0, y1)); y++) dot(l, x, y, 24);
      }
      for (let i = 0; i < n; i++) {
        const u = (i + .5) / n, x = round(a.x + (b.x - a.x) * u - fw / 2);
        flags.push({ layer, x, y: round(ropeY(u)) + 1, w: fw, h: fh, c: 27 + (i + first) % 5, ph: R() * PI * 2, fr: 4.2 + R() * 2.4 });
      }
    }
    line(pass, 3, { x: poleX + 1, y: poleTop + 1 }, fin, 9, 5, 6, 7);
    line(pass, 3, fin, { x: cX, y: cTop - 1 }, 11, 5, 6, 7, 2);
    line(pass, 3, { x: postX, y: postTop }, { x: poleX, y: poleTop + 2 }, 10, 5, 6, 7, 4);
    // a tall banner on the pole
    const banner = { layer: 3, x: poleX + 2, y: poleTop + 2, w: 6, h: 24 };

    // ---------- the foreground ----------
    for (let x = 0; x < front.w; x++) {
      const top = round(372 - max(0, 210 - x) * .36 - max(0, x - 440) * .33 + (fbm(x / 30, 61, 3) - .5) * 10);
      for (let y = max(0, top); y < H; y++) {
        const d = y - top, drift = fbm(x / 26, y / 10 + 3, 3);
        front.mat[y * front.w + x] = d < 1 ? 10 : d < 3 ? 9 : drift > .6 ? 7 : 8;
      }
    }
    boulder(front, 30, 318, 80, 40); boulder(front, 118, 336, 44, 26); boulder(front, 640, 326, 60, 34);
    boulder(front, 580, 342, 36, 20);
    for (let k = 0; k < 40; k++) {
      const x = rand(0, front.w), y = rand(300, 356);
      if (at(front, x, y) < 6 || at(front, x, y) > 10) continue;
      for (let j = 0; j < rand(3, 6); j++) { const hh = rand(2, 6); box(front, x + j, y - hh, 1, hh, j % 2 ? 39 : 24); }
    }
    const fpX = 56, fpTop = 112;
    for (let y = fpTop; y < 318; y++) { box(front, fpX, y, 2, 1, 25); box(front, fpX + 2, y, 2, 1, 24); }
    box(front, fpX - 1, fpTop - 4, 6, 4, 26);
    line(front, 4, { x: fpX + 2, y: fpTop + 2 }, { x: 190, y: 318 }, 26, 9, 11, 13);

    // ---------- the sea of cloud ----------
    // Two banks of billows, built once per palette as ink maps, then coloured per light key
    // and glided by fractions of an art pixel.
    const BW = 1024, low = st.opt === 'low';
    function bankMap(top, h, seed, n) {
      const m = new Uint8Array(BW * h), lobes = [];
      // a few big billows and many small ones riding on them
      for (let i = 0; i < n; i++) {
        const big = i < n / 3, r = big ? 36 + R() * 40 : 10 + R() * 20;
        lobes.push({ x: R() * BW, r, k: big ? .36 + R() * .16 : .42 + R() * .25, by: top + (big ? 8 + R() * 10 : R() * 16) });
      }
      // the solid body under the billows, shading toward the valley floor
      for (let x = 0; x < BW; x++) {
        const s = top + 10 + fbm(x / 48, seed, 3, BW / 48) * 6;
        for (let y = max(0, round(s)); y < h; y++) m[y * BW + x] = (y - s) / 46 + (fbm(x / 30, y / 12 + seed, 2, BW / 30) - .5) * .5 > bayer(x, y) ? 20 : 21;
      }
      // billows back to front: only the outer silhouette gets the bright rim; where a billow
      // overlaps another, its edge is a soft lit line and its underside falls into shade
      lobes.sort((a, b) => a.by - b.by);
      for (const b of lobes) {
        const hgt = b.r * b.k;
        for (let dx = -b.r; dx <= b.r; dx++) {
          const x = ((round(b.x + dx) % BW) + BW) % BW, u = dx / b.r, lift = hgt * sqrt(1 - u * u);
          const s = round(b.by - lift), bottom = round(b.by + hgt * .35), open = s > 0 && !m[(s - 1) * BW + x];
          for (let y = max(0, s); y <= min(h - 1, bottom); y++) {
            const d = y - s, under = (y - b.by + hgt * .1) / (hgt * .55);
            let ink = 21;
            if (d === 0) ink = open ? (u < .3 ? 23 : 22) : (u < 0 ? 22 : 21);
            else if (d === 1 && open) ink = u < -.1 ? 23 : 22;
            else if (d < 4 && u < -.35) ink = 22;
            else if (under > bayer(x, y) * 1.3) ink = 20;
            m[y * BW + x] = ink;
          }
        }
      }
      return m;
    }
    function bayer(x, y) { const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; return (B[(y & 3) * 4 + (x & 3)] + .5) / 16; }
    const banks = [
      { layer: 1, y0: 150, h: 150, map: null, top: low ? 92 : 64, seed: 71, speed: 1.1 },
      { layer: 2, y0: 200, h: 160, map: null, top: low ? 78 : 50, seed: 83, speed: 2.2 },
    ];
    for (const b of banks) { b.map = bankMap(b.top, b.h, b.seed, b.layer === 1 ? 30 : 24); b.c = document.createElement('canvas'); b.c.width = BW; b.c.height = b.h; b.key = ''; b.x = R() * BW; }
    const rgb = css => [parseInt(css.slice(1, 3), 16), parseInt(css.slice(3, 5), 16), parseInt(css.slice(5, 7), 16)];
    function paintBank(b, ink) {
      const key = ink[20] + ink[21] + ink[22] + ink[23];
      if (b.key === key) return;
      b.key = key;
      const g = b.c.getContext('2d'), im = g.createImageData(BW, b.h), D = im.data, cols = {};
      for (const i of [20, 21, 22, 23]) cols[i] = rgb(ink[i]);
      for (let i = 0; i < b.map.length; i++) {
        const v = b.map[i]; if (!v) continue;
        const q = cols[v], o = i * 4; D[o] = q[0]; D[o + 1] = q[1]; D[o + 2] = q[2]; D[o + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    }

    // ---------- what moves ----------
    let lastT = null;
    function paint(g, sc, E, layer, pan, ink) {
      const t = E.time, { wind, mist } = E.wv;
      if (layer === 1 || layer === 2) {
        const b = banks[layer - 1];
        if (layer === 1) {
          let dt = lastT === null ? 0 : t - lastT; if (dt < 0 || dt > 1) dt = 0; lastT = t;
          for (const k of banks) k.x = (k.x + dt * k.speed * (1 + wind * .02)) % BW;
        }
        paintBank(b, ink);
        const lift = mist * 14 + E.wv.haze * 6;
        const X = round((-b.x - pan) * sc), Y = round((b.y0 - lift) * sc);
        g.drawImage(b.c, X, Y, BW * sc, b.h * sc);
        g.drawImage(b.c, X + BW * sc, Y, BW * sc, b.h * sc);
        return;
      }
      if (layer !== 3 && layer !== 4) return;
      // flags flutter in the screen's own pixels, so they sway by fractions of an art pixel
      const wn = min(1, .28 + wind / 55), amp = .5 + wn * 1.5;
      for (const f of flags) {
        if (f.layer !== layer) continue;
        for (let r = 0; r < f.h; r++) {
          const q = (r + 1) / f.h, ph = t * f.fr * (.6 + wn * .6) + f.ph - r * .55;
          const dx = q * (amp * sin(ph) + wn * f.h * .55);
          g.fillStyle = ink[cos(ph) < -.4 ? f.c + 5 : f.c];
          const x0 = round((f.x + dx - pan) * sc), x1 = round((f.x + f.w + dx - pan) * sc);
          g.fillRect(x0, (f.y + r) * sc, x1 - x0, sc);
        }
      }
      if (layer === 3) {
        const b = banner;
        for (let c = 0; c < b.w; c++) {
          const q = (c + 1) / b.w, ph = t * 3.6 * (.6 + wn * .6) - c * .7;
          const dy = q * (amp * .9 * sin(ph) + (1 - wn) * 4);
          g.fillStyle = ink[cos(ph) < -.4 ? 33 : 28];
          const x = round((b.x + c * (.55 + wn * .45) - pan) * sc), y0 = round((b.y + dy) * sc);
          g.fillRect(x, y0, max(sc, round(sc * (.55 + wn * .45))), b.h * sc);
        }
      }
    }
    function sky(ctx, sc, E, bodies) {
      const clear = cl((.84 - E.wv.cov) * 1.8);
      ctx.save(); ctx.scale(sc, sc);
      for (const b of bodies) {
        const glow = ctx.createRadialGradient(b.x, b.y, 5, b.x, b.y, 64);
        glow.addColorStop(0, b.sun ? '#fff4be' : '#b5d8ff');
        glow.addColorStop(1, '#ffffff00');
        ctx.globalAlpha = clear * .3; ctx.fillStyle = glow; ctx.fillRect(b.x - 64, b.y - 64, 128, 128);
      }
      ctx.restore();
    }

    return {
      layers: [far, ridges, spurs, pass, front].map((L, i) => ({ L, f: L.f, fog: [1, .8, .55, .22, .05][i] })),
      horizon: 150,
      lights: [{ layer: 3, x: shX, y: base - 12, r: 16, kind: 'fire' }],
      smoke,
      art: { colors, sky, paint },
    };
  },
});
