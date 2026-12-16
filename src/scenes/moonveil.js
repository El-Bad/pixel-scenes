// Moonveil Falls. Draw the silhouettes once; each light key remaps the same
// clusters of ink. Only the sky, falling water, air and lake move.
PixelScenes.register({
  id: 'moonveil', name: 'Moonveil Falls', category: 'Quiet places',
  option: { label: 'Night sky', values: { aurora: 'Northern lights', stars: 'Starlight' }, def: 'aurora' },
  freezes: true, panorama: true, lake: 202,
  weather: { dust: { n: 'Diamond dust', cov: .2, wind: 2, haze: 0, mist: .14, snow: 0, dust: 1 } },
  newSeed: 'Draw a new valley',
  build(st, S) {
    const { W, H, R, vn, fbm, cl, mixc, hx, snap } = S;
    const { sin, cos, round, floor, abs, max, min, sqrt, PI } = Math;
    const rand = (a, b) => a + floor(R() * (b - a + 1));
    // Open out the valley between the two landmarks on a wide desktop.
    // Trees and buildings keep their original scale. Only the distances grow.
    const { top: headroom, side, artWidth } = st;
    const extra = W - 640, east = n => n + extra, density = artWidth / 640;
    const lake = this.lake, falls = 209 + round(extra * .08) + rand(-15, 15);
    const lodge = 442 + round(extra * .73) + rand(-13, 13);
    const valley = (x, center) => max(0, center - x, x - center - extra);
    const peaks = S.indexedLayer(.04), woods = S.indexedLayer(.09), shore = S.indexedLayer(.2);
    const islands = S.indexedLayer(.48), frame = S.indexedLayer(.94, headroom);
    // Give the nearest layers their full paint area before drawing a single
    // branch. Padding a clipped tree afterwards leaves a vertical cut at x=0.
    const frameWidth = frame.w;
    if (side) for (const l of [islands, frame]) {
      l.left = side;
      l.bottom = l === frame ? headroom : 0;
      l.w += 2 * side;
      l.mat = new Uint8Array(l.w * (H + l.top + l.bottom));
    }
    const lights = [];

    // Parallel ramps: deepest shadow to snow, distant crags to alpenglow,
    // glacial water, then the small warm accents around the windows.
    const night = [
      '10172d','192640','22335a','304779','486099','6688c1','99bbed','c6ecff',
      '424d7d','7775aa','9296c5','bbc8f2','ffdbed',
      '25466b','366b8a','52adce','94d9ed','d5fcff',
      '49283d','965057','e88350','ffbc4e','fff3c5',
    ].map(hx);
    const day = [
      '162538','203751','315075','496d99','7394c1','a0c0e3','d5e5fa','fffdf0',
      '7c98bd','92aed3','adc8e2','d1e2ee','fffbed',
      '237998','39a5be','86daea','c5f6fd','ffffff',
      '462e3b','8b4a3c','b9603f','5b819c','b9ebff',
    ].map(hx);
    const sunset = [
      '1c1836','292344','3f3459','5b4675','83608b','bb869f','ffcba1','fff1c2',
      '945771','b76a76','d78a80','ffb47d','ffeaad',
      '514878','776099','b599bf','ffc1b4','ffeaca',
      '49283d','965057','e88350','ffbc4e','fff3c5',
    ].map(hx);
    const polarSky = ['080d29','163460','526498','cb94ab'].map(hx);
    // Small ramps: hold the near trees in silhouette, separate the far
    // ridges from the valley and save paper white for ice and window light.
    const moonValues = [4, 16, 22, 38, 83, 98, 163, 187, 75, 106, 133, 188, 242, 56, 87, 159, 197, 255, 4, 76, 165, 232, 255];
    const sunValues = [9, 23, 62, 84, 113, 170, 233, 250, 82, 103, 121, 235, 255, 68, 95, 166, 207, 255, 13, 77, 162, 94, 182];
    function colors(key) {
      const warm = cl((key.sun[0] - key.sun[2] - .15) * 1.55);
      if (st.ramp) {
        const shade = cl(key.night + warm * .48);
        const gray = (v) => [v / 255, v / 255, v / 255];
        const sky = [79, 162, 196, 248].map((v, i) => gray(S.lerp(v, [4, 18, 80, 164][i], shade)));
        const ink = [0, ...sunValues.map((v, i) => {
          const value = S.lerp(v, moonValues[i], shade);
          if (st.ramp === 4) return snap(gray(value));
          const natural = mixc(mixc(day[i], sunset[i], warm), night[i], key.night);
          return snap(mixc(gray(value), natural, .45));
        })];
        return { sky, ink };
      }
      const sky = key.sky.map((c, i) => mixc(c, polarSky[i], key.night));
      const ink = [0, ...day.map((c, i) => snap(mixc(mixc(c, sunset[i], warm), night[i], key.night)))];
      return { sky, ink };
    }

    // Integer spans keep the edges crisp even on a 3x canvas.
    function span(l, x, end, y, ink) {
      if (l.left) { x += l.left; end += l.left; }
      if (y < -l.top || y >= H + (l.bottom || 0) || end < 0 || x >= l.w) return;
      y += l.top;
      l.mat.fill(ink, y * l.w + max(0, round(x)), y * l.w + min(l.w, round(end) + 1));
    }
    function box(l, x, y, w, h, ink) {
      for (let i = 0; i < h; i++) span(l, x, x + w - 1, y + i, ink);
    }
    function oval(l, x, y, w, h, ink) {
      for (let i = -h; i <= h; i++) {
        const r = w * sqrt(1 - (i / (h + .4)) ** 2);
        span(l, x - r, x + r, y + i, ink);
      }
    }

    // Each summit has two broad faces. Broken snowfields follow the folds
    // downhill rather than sprinkling noise over the entire mountain.
    function mountain(cx, top, left, right, far) {
      const base = far ? 10 : 9, drift = rand(-15, 9);
      for (let x = max(0, cx - left); x < min(peaks.w, cx + right); x++) {
        const dx = x - cx, u = abs(dx) / (dx < 0 ? left : right);
        const edge = round(top + (166 - top) * u + (fbm(x / 17, cx, 4) - .5) * 21);
        for (let y = edge; y < 175; y++) {
          const d = y - top, fold = dx - drift * d / 80 + (fbm(y / 19, cx + 4, 3) - .5) * 22;
          const lit = fold > 0;
          const vein = fbm((x + (lit ? -.72 : .68) * d + 4 * sin(y / 8)) / 11, y / 30, 3);
          const snow = vein + .23 - (y - edge) / 82 + .14 * sin(x / 10);
          let c = base + (lit ? 1 : 0);
          if (snow > .56) c += 2;
          else if (snow > .32 || vein > .64) c++;
          if (lit && snow > .82 && d < 32) c++;
          if (y > 119 + 26 * vein) c = max(c, 10);
          if (st.ramp && !far && lit && y - edge < 2) c = 13;
          peaks.mat[y * peaks.w + x] = min(13, c);
        }
      }
    }
    for (let x = 0; x < peaks.w + 80; x += rand(64, 100)) mountain(x, rand(89, 121), 100, 95, true);
    mountain(151, 60, 175, 123, false);
    mountain(east(388) + rand(-18, 18), 105, 102, 97, false);
    mountain(east(495), 74, 133, 140, false);
    if (extra >= 200) {
      for (let x = 403; x < east(315); x += rand(109, 158))
        mountain(x, rand(74, 112), 118, 133, false);
      mountain(335 + round(extra * .57), 51, 151, 144, false);
      mountain(318 + round(extra * .47), 77, 140, 101, false);
    }
    mountain(288 + rand(-12, 12), 70, 116, 103, false);

    function fir(l, x, y, h, shade, snow) {
      const tip = y - h, width = h * (.12 + R() * .085), step = max(2, round(h / 17));
      box(l, x - floor(h / 90), tip, 1 + 2 * floor(h / 90), h + 1, shade);
      for (let i = h * .85; i > 0; i -= step * (.7 + R() * .65)) {
        const reach = width * (.08 + i / h), root = round(tip + i);
        for (const dir of [-1, 1]) {
          const n = round(reach * (.72 + R() * .54)), sag = .24 + R() * .36;
          const b = root + rand(0, max(1, step >> 2)), cap = snow && R() < .88;
          for (let j = 0; j <= n; j++) {
            const u = j / max(1, n), px = x + dir * j;
            const tuft = vn(j / 5, b);
            const py = b + round(sag * j + (tuft - .5) * min(6, step) - u ** 5 * step * .22);
            const thick = max(1, round((1 - u * .65) * step));
            box(l, px, py, 1, thick + round(vn(j / 2, b) * step * .7), shade);
            if (cap && j < n && (u > .28 || tuft > .46)) {
              const crust = max(1, round(thick * (.22 + .5 * tuft)));
              box(l, px, py, 1, crust, snow - 1);
              if (tuft > .24) box(l, px, py, 1, max(1, crust >> 1), snow);
              if (h > 90 && tuft > .53 && dir === (x > W / 2 ? -1 : 1)) box(l, px, py, 1, 1, snow + 1);
            }
          }
        }
      }
    }
    for (let k = 0; k < 3; k++) {
      const level = x => round(157 + k * 18 - valley(x, 335) * .21 + (fbm(x / 74, k + 7) - .5) * 32);
      const shade = [9, 5, 4][k];
      for (let x = 0; x < woods.w; x++) {
        const y = level(x);
        box(woods, x, y, 1, lake - y, shade);
        if (R() < .62) fir(woods, x, y + 2, rand(4, 12 + k * 5), shade, 0);
      }
    }

    // Snow shelves, blue undercuts and staggered basalt faces.
    function rock(l, x, y, width, height, shade, cap) {
      const lean = rand(-6, 5), bevel = rand(3, 8);
      for (let i = 0; i < height; i++) {
        const trim = max(0, bevel - i * 1.6), shift = round(lean * i / height + 5 * vn(i / 9, x));
        const a = x + shift + trim, b = x + width + shift - trim * .72;
        span(l, a, b, y + i, shade);
        span(l, b - width * (.15 + vn(i / 19, y) * .42), b, y + i, shade + 1);
        if (i > cap + 4 && vn(i / 6, y) > .55) span(l, a, a + width * .35, y + i, shade + 1);
        if (i > cap && i < cap + 5) span(l, a + 1, b, y + i, 2);
      }
      for (let j = 0; j <= width; j++) {
        const arc = (j / width - .5) ** 2 * 4;
        const top = y + round(arc * 4 + 4 * vn((j + x) / 9, y)) - 3;
        const depth = max(2, round(cap * (1.4 - .6 * arc)));
        box(l, x + j + 2, top, 1, depth + 2, 4);
        box(l, x + j + 2, top, 1, depth, 6);
        box(l, x + j + 2, top, 1, 1 + floor(depth / 3), 7);
      }
    }
    for (let x = 0; x < shore.w; x++) {
      const top = round(196 - valley(x, 336) * .075 + (fbm(x / 45, 9) - .5) * 12);
      box(shore, x, top, 1, lake - top, 3);
      if (R() < .4) fir(shore, x, top + 1, rand(6, 25), 3, 0);
      box(shore, x, top + 1, 1, 3, 6);
    }
    const rim = x => round(99 - max(0, falls - 42 - x) * .24 + (fbm(x / 24, 8) - .5) * 9);
    for (let x = 0; x < falls + 50; x++) {
      const y = rim(x);
      box(shore, x, y, 1, lake - y, 2);
      if (x < falls - 30 || x > falls + 27) {
        if (R() < .24) fir(shore, x, y + 2, rand(13, 46), 2, 5);
      }
    }
    for (let tier = 0; tier < 4; tier++) {
      for (let x = -8; x < falls + 37 + tier * 7;) {
        const w = rand(12, 34), y = rim(x) + tier * 27 + rand(-5, 4);
        rock(shore, x, y, w, lake - y, rand(1, 3), rand(3, 7));
        for (let j = 0; j < 5; j++) {
          const px = x + rand(3, w - 2);
          const len = rand(3, 17);
          box(shore, px, y + 4, 2, len >> 1, 5);
          box(shore, px, y + 4, 1, len, j % 2 ? 5 : 6);
        }
        x += w - 4;
      }
    }

    for (const [dx, y, h] of [[42, 110, 25], [53, 138, 32], [65, 171, 43], [-68, 145, 50]]) {
      fir(shore, falls + dx, y, h, 2, 5);
    }
    // The water's path is fixed; streaks accelerate as they leave the lip.
    const stream = [];
    function cascade(cx, top, bottom, radius) {
      for (let y = top; y < bottom; y++) {
        const v = (y - top) / (bottom - top), r = radius * (1 + .46 * v * v);
        const center = cx + 2 * sin(v * 3) - 3 * v * v;
        for (let x = round(center - r); x <= center + r; x++) {
          const u = (x - center) / r, groove = vn(u * radius / 3, cx);
          const ink = abs(u) > .89 ? 14 : groove > .64 ? 17 : groove > .35 ? 16 : 15;
          box(shore, x, y, 1, 1, y === top ? 18 : ink);
          if (y > top) stream.push({ x, y, ink, column: u * radius, drop: sqrt(y - top + 4) });
        }
      }
    }
    oval(shore, falls - 3, 97, 36, 4, 7);
    cascade(falls - 27, 97, lake, 4);
    cascade(falls, 96, lake, 17);
    oval(shore, falls + 26, 121, 9, 3, 7);
    cascade(falls + 27, 120, lake, 3);
    for (const dx of [-96, -73, -49, 21, 36, 51]) {
      const y = rand(164, 193);
      rock(shore, falls + dx, y, rand(18, 30), lake - y, 2, 4);
    }
    // Don't animate through rocks that overlap the lower falls.
    const flow = stream.filter(p => shore.mat[p.y * shore.w + p.x] === p.ink);

    for (let x = lodge - 54; x < shore.w; x += rand(4, 11)) {
      const h = rand(22, 42) + round(max(0, x - lodge) * .37 / (1 + extra / 740));
      fir(shore, x, 188, h, 2, 5);
    }
    for (let x = lodge - 79; x < shore.w; x++) {
      const y = round(193 - min(13, (x - lodge + 79) * .14) + 5 * vn(x / 28, 23));
      box(shore, x, y, 1, lake - y, 2);
      box(shore, x, y, 1, 4, 6);
      box(shore, x, y + 4, 1, 3, 4);
    }
    function cabin(x, y) {
      box(shore, x - 16, y - 19, 56, 20, 19);
      for (let j = 0; j < 17; j++) {
        span(shore, x - j, x + j + 22, y - 34 + j, 19);
        if (j % 3 === 0) span(shore, x - 16, x + 39, y - j, 2);
        span(shore, x + j, x + j + 25, y - 35 + j, j < 3 ? 8 : j < 13 ? 6 : 5);
        box(shore, x - j - 2, y - 36 + j, 4, 3, 7);
        box(shore, x + j, y - 34 + j, 2, 2, 3);
      }
      box(shore, x + 15, y - 42, 5, 10, 19);
      box(shore, x + 14, y - 43, 7, 2, 7);
      for (let j = 0; j < 6; j++) {
        box(shore, x + 13 + j * 3, y - 27 + j, 5 + j, 1, 7);
        box(shore, x - 9 + j * 3, y - 21, 2, 2, 20);
      }
      box(shore, x - 20, y - 19, 64, 2, 1);
      box(shore, x + 19, y - 20, 25, 2, 7);
      for (const dx of [-16, 15, 38]) box(shore, x + dx, y - 17, 2, 17, 1);
      for (const [dx, dy, w, h] of [[-11,-13,7,8],[1,-14,8,14],[21,-13,5,7],[29,-13,5,7],[-3,-26,6,6]]) {
        const a = x + dx, b = y + dy;
        box(shore, a - 1, b - 1, w + 2, h + 2, 20);
        box(shore, a, b, w, h, 22);
        box(shore, a + 1, b + 1, w - 2, h - 2, 23);
        box(shore, a + floor(w / 2), b, 1, h, 19);
        box(shore, a, b + 3, w, 1, 19);
        lights.push({ layer: 2, x: a + w / 2, y: b + h / 2, r: h * 2 });
      }
      box(shore, x - 20, y, 65, 3, 2);
      box(shore, x - 21, y, 66, 1, 7);
      for (const [a, b] of [[-20, -2], [12, 43]]) {
        for (let j = a; j <= b; j += 5) box(shore, x + j, y - 5, 1, 5, 1);
        span(shore, x + a, x + b, y - 5, 2);
        span(shore, x + a, x + b, y - 6, 7);
      }
      for (let j = 0; j < 4; j++) box(shore, x - 1 - j * 2, y + j * 2, 12, 1, 21);
      for (const dx of [-48, -21, 43]) {
        const py = dx < -30 ? y + 7 : y + 2;
        box(shore, x + dx, py - 10, 1, 11, 1);
        box(shore, x + dx - 1, py - 12, 3, 4, 22);
        box(shore, x + dx - 2, py - 13, 5, 1, 2);
        lights.push({ layer: 2, x: x + dx, y: py - 10, r: 12, kind: 'lamp' });
      }
    }
    cabin(lodge, 188);
    fir(shore, lodge + 56, 193, 69, 1, 6);
    fir(shore, lodge - 31, 191, 44, 2, 6);
    for (let x = 0; x < shore.w; x += rand(8, 28)) {
      if (abs(x - falls) > 32) oval(shore, x, 200, rand(4, 18), 1, 5);
    }

    // Two overlapping banks frame the open water; keep the center quiet.
    function bank(l, start, end, y, slope, origin = start) {
      for (let x = start; x < end; x++) {
        const top = round(y + (x - origin) * slope + 11 * fbm(x / 50, y));
        box(l, x, top, 1, H + (l.bottom || 0) - top, 3);
        box(l, x, top, 1, round(9 + 12 * vn(x / 31, y)), 5);
        box(l, x, top, 1, round(2 + 6 * vn(x / 15, y)), 7);
      }
    }
    for (const [x, y, w] of [[58,234,101],[east(620),248,92],[159,264,20],[east(519),289,18],[190,320,19]]) {
      oval(islands, x, y, w, 5, 2);
      oval(islands, x, y - 3, w - 1, 4, 5);
      oval(islands, x, y - 5, w - 6, 3, 7);
      for (let j = 0; j < w / 7; j++) {
        const h = rand(6, w < 30 ? 13 : 25);
        rock(islands, x + rand(-w + 4, w - 19), y - h, rand(10, 20), h, 1, 4);
      }
    }
    for (const [x, y, h] of [[35,227,221],[88,228,171],[107,229,95],[138,230,55],[east(557),242,81],[east(586),242,145],[east(629),240,186]]) {
      fir(islands, x, y, h, 1, 5);
    }
    // A low wooded bar between the waterfall and the cabin catches the
    // snow. Leave open water on either side for both reflected silhouettes.
    if (extra >= 240) {
      const bar = round(335 + extra * .4);
      oval(islands, bar, 225, 78, 5, 2);
      oval(islands, bar, 223, 77, 4, 6);
      for (let i = -62; i < 60; i += rand(4, 9)) {
        const h = round((1 - abs(i) / 70) * (36 + 14 * cos(i / 8)));
        fir(islands, bar + i, 222, rand(7, h + 10), 2, 5);
      }
      for (const [dx, h] of [[-22, 48], [-13, 64], [0, 35], [31, 31]]) fir(islands, bar + dx, 223, h, 1, 5);
      for (let i = -54; i < 60; i += rand(10, 19)) rock(islands, bar + i, 218, rand(9, 23), 7, 1, 3);
      for (const [dx, y, r] of [[-92,239,12],[49,263,20],[77,259,8]]) {
        oval(islands, bar + dx, y, r, 3, 2);
        oval(islands, bar + dx, y - 2, r - 2, 2, 7);
      }
    }
    bank(frame, -side, 300, 274, .38, 0);
    bank(frame, east(376), frameWidth + side, 368, -.33);
    for (const [x, y, h] of [[15,327,382],[52,317,255],[east(608),315,124],[east(665),311,353],[east(701),333,247]]) {
      fir(frame, x, y, h, 1, 5);
    }
    for (let j = 0; j < 42; j++) {
      const x = rand(0, frameWidth - extra - 1);
      if (abs(x - 330) < 170) continue;
      const y = round(x < 330 ? 290 + x * .38 : 384 - (x - 376) * .33);
      rock(frame, x < 330 ? x : east(x), y - rand(0, 17), rand(12, 42), 36, 1, 7);
    }
    for (const [x, y] of [[99,326],[160,350],[east(533),340],[east(594),319]]) {
      for (let j = 0; j < 10; j++) {
        const h = rand(8, 31), lean = R() * 1.6 - .8;
        for (let i = 0; i < h; i++) {
          const px = x + round(lean * i);
          box(frame, px, y - i, 1, 1, 1);
          if (i > h / 2 && i % 5 === 0) oval(frame, px + (i % 2 ? 2 : -2), y - i, 2, 1, 2);
        }
        if (j % 2) oval(frame, x + round(lean * h), y - h, 1, 1, 21);
      }
      oval(frame, x, y + 1, 17, 3, 5);
    }

    // Extend both shores only after painting the original valley.
    // Reusing the same seed keeps every landmark fixed during calibration.
    if (artWidth > W) {
      const edge = shore.w, end = frameWidth;
      shore.left = side;
      shore.w += 2 * side;
      const expanded = new Uint8Array(shore.w * H);
      for (let y = 0; y < H; y++)
        expanded.set(shore.mat.subarray(y * edge, (y + 1) * edge), y * shore.w + side);
      shore.mat = expanded;
      for (let x = -side; x < 0; x++) {
        const y = rim(x);
        box(shore, x, y, 1, lake - y, 2);
        box(shore, x, y, 1, 5, 7);
      }
      for (let x = -side; x < 0; x += rand(14, 28)) {
        const y = rim(x);
        fir(shore, x, y + 2, rand(20, 56), 2, 5);
        rock(shore, x, y, 28, lake - y, 2, 6);
      }
      // Continue the broken ledges from the falls through the exposed west
      // face. Their rhythm follows the rim even on the widest calibration.
      for (let tier = 1; tier <= 3; tier++) {
        for (let x = -side - tier * 5; x < -6; x += rand(15, 24)) {
          const y = rim(x) + tier * 27 + rand(-4, 5);
          rock(shore, x, y, rand(18, 29), lake - y, rand(1, 3), 5);
          for (let j = 0; j < 4; j++)
            box(shore, x + rand(4, 17), y + 4, 1, rand(4, 15), j % 2 ? 5 : 6);
        }
      }
      for (let x = edge; x < shore.w - side; x++) {
        box(shore, x, 184, 1, lake - 184, 2);
        box(shore, x, 184, 1, 4, 6);
      }
      for (let x = edge + 8; x < shore.w - side + 24; x += rand(6, 12))
        fir(shore, x, 184, rand(75, 148), 2, 5);
      // Continue the snow banks below the nominal crop for lower screens.
      for (let x = 0; x < end; x++) {
        const shade = frame.mat[(H + headroom - 1) * frame.w + x + side];
        if (shade) box(frame, x, H, 1, headroom, 3);
      }
      // Continue the same slopes where the 360-row art was cropped.
      bank(frame, 232, 400, 274 + 232 * .38, .38);
      bank(frame, east(236), east(405), 368 + 140 * .33, -.33);
      for (let x = -side; x < -24; x += rand(24, 41))
        fir(frame, x, 289 + round(x * .32), rand(147, 301), 1, 5);
      for (let x = -side; x < 0; x += rand(26, 39)) {
        const y = round(302 + x * .38);
        rock(frame, x, y, rand(15, 31), 30, 2, 6);
      }
      for (let x = -side; x < W + side + 70; x++) {
        const top = H + 3 + round(39 * cl(min(x, W - x) / 300) + 6 * vn(x / 60, 27));
        box(frame, x, top, 1, headroom, 4);
        box(frame, x, top, 1, round(12 + 26 * vn(x / 60, 11)), 5);
        box(frame, x, top, 1, round(3 + 9 * vn(x / 26, 8)), 7);
      }
      for (let x = -side; x < W + side; x += rand(35, 98)) {
        const y = H + round(44 * cl(min(x, W - x) / 300)) + rand(3, 19);
        rock(frame, x, y - rand(3, 19), rand(12, 48), rand(14, 37), 1, 6);
      }
      for (let x = end + 16; x < frame.w - side + 28; x += rand(26, 44))
        fir(frame, x, 288 - round((x - end) * .3), rand(132, 286), 1, 5);
    }

    const curtain = document.createElement('canvas');
    const veilTop = min(85, headroom);
    curtain.width = artWidth; curtain.height = 89 + veilTop;
    const aurora = curtain.getContext('2d');
    const veil = aurora.createLinearGradient(0, 0, 0, 85);
    veil.addColorStop(0, '#9466ff00');
    veil.addColorStop(.38, '#9266fc33');
    veil.addColorStop(.72, st.ramp ? '#baffed66' : '#1fdcc680');
    veil.addColorStop(.94, st.ramp ? '#ffffff' : st.strict ? '#8dffde' : '#76ffcbdd');
    veil.addColorStop(1, '#34fbd600');
    // The curtain has two folds of one-pixel columns. As canvas calls that is the costliest thing in the scene,
    // so the columns are composited here into pixels and drawn in one call. veilC holds the gradient, premultiplied.
    const veilC = (() => {
      const c = document.createElement('canvas'); c.width = 1; c.height = 85;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = veil; g.fillRect(0, 0, 1, 85);
      const d = g.getImageData(0, 0, 1, 85).data, out = new Float32Array(85 * 4);
      for (let i = 0; i < 85; i++) {
        const a = d[i * 4 + 3] / 255;
        out[i * 4] = d[i * 4] * a; out[i * 4 + 1] = d[i * 4 + 1] * a; out[i * 4 + 2] = d[i * 4 + 2] * a; out[i * 4 + 3] = a;
      }
      return out;
    })();
    // The second fold is always above the first. Blend only the overlap,
    // straight into the upload buffer, without a second floating-point image.
    const curtainIm = aurora.createImageData(artWidth, curtain.height);
    function weave(t, margin) {
      const D = curtainIm.data;
      D.fill(0);
      for (let x = -side; x < artWidth - side; x++) {
        const fold = x + 28 * sin(x / 58 + t * .083) + 9 * sin(x / 24 - t * .13);
        const mid = 56 + 22 * sin(fold / 88 + t * .048), phase = fold / 27 - t * .09;
        const end = round(mid + 11 * sin(phase)), second = round(mid + 11 * sin(phase + .9) - 23);
        const ray = .34 + .5 * vn(x * .065 - t * .2, 3) + .16 * vn(x * .42, t * .3);
        const strength = cos(x / 48 + t * .11);
        const gain = st.strict ? (.53 + .47 * ray) * (.83 + .17 * strength) : ray * (.65 + .33 * strength);
        for (let y = max(-margin, second - 85); y < end; y++) {
          const a = (y + 85 - end) * 4, b = (y + 85 - second) * 4;
          const upper = y < second ? gain * (st.strict ? .47 : .56) : 0;
          const a2 = upper ? veilC[b + 3] * upper : 0;
          // The lower fold can start a few rows below the top of the sky.
          const alpha = a < 0 ? a2 : Math.fround(a2 + Math.fround(veilC[a + 3] * gain) * (1 - a2));
          if (!alpha) continue;
          const o = ((y + veilTop) * artWidth + x + side) * 4;
          for (let k = 0; k < 3; k++)
            D[o + k] = Math.fround((a < 0 ? 0 : Math.fround(veilC[a + k] * gain) * (1 - a2)) +
              (upper ? veilC[b + k] * upper : 0)) / alpha;
          D[o + 3] = alpha * 255;
        }
      }
      aurora.putImageData(curtainIm, 0, 0);
    }
    let moon, curtainTime, curtainMargin;
    function sky(ctx, sc, E, bodies) {
      moon = bodies.find(b => !b.sun);
      const t = E.time, clear = cl((.84 - E.wv.cov) * 1.8);
      const dark = cl((abs(E.hour - 12) - 5.5) * .65);
      ctx.save();
      ctx.scale(sc, sc);
      if (st.opt === 'aurora' && dark * clear > .01) {
        const margin = min(veilTop, E.skyMargin || 0);
        if (curtainTime !== t || curtainMargin !== margin) {
          weave(t, margin); curtainTime = t; curtainMargin = margin;
        }
        ctx.globalAlpha = dark * clear;
        ctx.drawImage(curtain, -side, -veilTop);
      }
      for (const b of bodies) {
        const glow = ctx.createRadialGradient(b.x, b.y, 5, b.x, b.y, 58);
        glow.addColorStop(0, b.sun ? '#fff4be' : '#b5ebff');
        glow.addColorStop(1, '#ffffff00');
        ctx.globalAlpha = clear * (st.ramp ? .23 : .36);
        ctx.fillStyle = glow;
        ctx.fillRect(b.x - 58, b.y - 58, 116, 116);
      }
      ctx.restore();
    }

    // Thin spindrift crosses the valley in planes. Most of the turbulence
    // stays close to the plunge pool, even when the valley is still.
    // Each puff is a stack of rows. The same shapes come back again and again, so each one is drawn once
    // as a small sprite and stamped with one call (the rows never overlap, so the alpha comes out the same).
    const puffs = new Map(), rows = [];
    function puff(g, x, y, w, h, alpha) {
      let key = g.fillStyle + h, wide = 0;
      for (let i = -h; i <= h; i++) {
        const r = round(w * sqrt(1 - (i / (h + .1)) ** 2));
        rows[i + h] = r; key += ',' + r; if (r > wide) wide = r;
      }
      let s = puffs.get(key);
      if (!s) {
        if (puffs.size > 800) puffs.clear();
        s = document.createElement('canvas'); s.width = 2 * wide + 1; s.height = 2 * h + 1;
        const sg = s.getContext('2d');
        sg.fillStyle = g.fillStyle;
        for (let i = 0; i <= 2 * h; i++) sg.fillRect(wide - rows[i], i, 2 * rows[i] + 1, 1);
        s.wide = wide; puffs.set(key, s);
      }
      g.globalAlpha = alpha;
      g.drawImage(s, round(x) - s.wide, round(y) - h);
    }
    const drawFlow = S.ink.waterfall(flow, 18);
    const crystals = Array.from({ length: round(110 * density) }, () => ({
      x: R() * frame.w - side, y: R() * (H + headroom), speed: 3 + R() * 8, phase: R() * 2 * PI,
    }));
    function paint(g, sc, E, layer, pan, ink) {
      const t = E.time, { mist, wind, snow, dust } = E.wv;
      if (layer === 3 || (layer === 4 && dust < .01)) return;
      g.save();
      g.scale(sc, sc);
      g.translate(-pan, 0);
      g.imageSmoothingEnabled = false;
      if (layer === 4) {
        g.fillStyle = ink[18];
        for (const p of crystals) {
          const x = round(p.x + sin(t * .46 + p.phase) * 6);
          const y = round((p.y + p.speed * t) % (H + headroom)) - headroom;
          const flash = max(0, cos(t * .85 + p.phase)) ** 24;
          g.globalAlpha = dust * (.19 + flash * .81);
          g.fillRect(x, y, 1, 1);
          if (flash > .75 && p.speed > 8) {
            g.globalAlpha *= (flash - .75) * 2;
            g.fillRect(x - 1, y, 3, 1);
            g.fillRect(x, y - 1, 1, 3);
          }
        }
        g.restore();
        return;
      }
      if (layer === 2) {
        if (E.wv.ice < 1) drawFlow(g, t, ink);
        g.fillStyle = ink[18];
        for (let i = 0; i < 44 && E.wv.ice < 1; i++) {
          const u = (i * .37 + t * .52) % 1, side = i % 2 ? 1 : -1;
          puff(g, falls + 22 * sin(i * 15) + u * (side * 15 + wind * .24),
            lake - u * (10 + 7 * cos(i)), 4 + u * 7, 2 + round(u * 4), .32 * (1 - u) * (1 - E.wv.ice));
        }
        for (let i = 0; i < 11; i++) {
          const u = (i * .27 + t * .083) % 1;
          puff(g, lodge + 17 + u * (13 + wind) + 4 * sin(9 * u - t * .6),
            145 - u * 36, 2 + u * 8, 2 + round(u * 3), .18 * (1 - u));
        }
      }
      g.fillStyle = ink[8];
      for (let i = 0; i < 27 * density; i++) {
        const x = (i * 293 + t * (layer + 1) * 2 + (15 + wind * .54) * sin(i + t * .24)) % (artWidth + 300) - 140 - side;
        const y = 147 + layer * 24 + 12 * cos(i * 4 + t * .16);
        puff(g, x, y, 78 + 47 * sin(i), 2 + round(7 * mist + 2 * sin(i * 3)), .022 + mist * .14 + snow * .011);
      }
      g.restore();
    }

    const reflections = new WeakMap();
    const ripples = Array.from({ length: round(320 * density) }, () => [rand(-side, shore.w - side), rand(1, H - lake), R() * PI * 2, rand(1, 9)]);
    function mirror(ctx, sc, E, pan, viewX, viewY, software) {
      // A separate buffer per visible display avoids resizing the water
      // texture twice each frame when screens have different pixel densities.
      let water = software ? software.water : reflections.get(ctx);
      if (!water) { water = document.createElement('canvas'); reflections.set(ctx, water); }
      const span = ctx.canvas.width / sc;
      const res = software ? software.res : E.hdRefl ? sc : 1;
      const depth = H - lake + min(50, max(0, ctx.canvas.height / sc - H));
      const t = E.time, wind = E.wv.wind / 55, h = round(depth * res), w = span * res;
      if (water.width !== w || water.height !== h) { water.width = w; water.height = h; }
      const g = water.getContext('2d');
      g.save();
      g.fillStyle = '#102742';
      g.fillRect(0, 0, w, h);
      g.imageSmoothingEnabled = res > 1;
      // Sample the live sky, falling water and lights. Superimpose long
      // swells and short capillary waves, foreshortened at the opposite bank.
      for (let r = 0; r < h; r++) {
        const z = r / ((H - lake) * res), d = sqrt(z + .04), phase = 115 * d;
        const swell = sin(phase - t * .94) + .6 * sin(phase * .53 - t * .67);
        const chop = sin(phase * 3.7 - t * 2.1 + swell) + .56 * sin(phase * 6.8 + t * 1.4);
        const amp = (z + .06) * (1 + 1.9 * wind);
        const dx = amp * (1.4 * swell + .74 * chop), dy = amp * (swell + 1.4 * chop);
        const distance = (r + 1) * 1.17 / res;
        // Foreshorten the last sky rows near the viewer, including the
        // extra lake exposed by a vertically offset display.
        const sample = distance < 176 ? distance : 176 + 24 * (1 - Math.exp((176 - distance) / 24));
        const sy = (lake - viewY - sample + dy) * sc;
        g.drawImage(ctx.canvas, dx * sc, max(0, sy), span * sc, 1.17 * sc / res, 0, r, w, 1);
      }
      const tint = g.createLinearGradient(0, 0, 0, h);
      tint.addColorStop(0, '#072c4526');
      tint.addColorStop(.6, st.strict ? '#09182c30' : '#0934575a');
      tint.addColorStop(1, st.strict ? '#08142b66' : '#081c40aa');
      g.fillStyle = tint;
      g.fillRect(0, 0, w, h);
      g.scale(res, res);
      g.translate(-pan - viewX, 0);
      g.fillStyle = '#b9faff';
      for (const [x, y, phase, size] of ripples) {
        const wave = sin(phase + t * .9);
        g.globalAlpha = (st.ramp ? .27 : .09) * (1 + wave) * (.6 + wind * .4);
        g.fillRect(round(x + 5 * wave), y, size, 1 / res);
      }
      // Broken paths of light stay under their sources as the moon and camera move.
      if (moon) {
        const light = cl((.82 - E.wv.cov) * 2);
        for (let i = 0; i < 80; i++) {
          const [x, y, phase, size] = ripples[i];
          const d = i / 80, wave = sin(phase + t * 1.3);
          const lamp = i % 2 === 0;
          const cx = lamp ? lodge + 5 : moon.x + pan;
          const spread = ((x + side) / artWidth - .5) * (22 + 48 * d);
          g.fillStyle = lamp ? '#ffbb63' : '#c6ecff';
          g.globalAlpha = (.22 + .2 * wave) * (1 - d) * (lamp ? 1 : light);
          g.fillRect(round(cx + spread + 3 * wave), lamp ? 13 + y % 43 : (lake - moon.y) / 1.17 + y % 33 - 8, size, 1 / res);
        }
      }
      for (let i = 0; i < 6; i++) {
        const age = (i / 6 + t * .11) % 1;
        g.globalAlpha = .42 * (1 - age) ** 2;
        g.strokeStyle = '#96e6fc';
        g.lineWidth = 1 / res;
        g.beginPath();
        g.ellipse(falls, 0, 26 + 74 * age, 2 + 32 * age, 0, .23, PI - .23);
        g.stroke();
      }
      for (let i = 0; i < 160; i++) {
        const u = (i * .39 + t * .29) % 1, a = i * 3.87;
        g.globalAlpha = (1 - u) ** 2;
        g.fillRect(round(falls + (19 + u * 53) * cos(a)), round(u * (11 + 8 * sin(a))), 2 + i % 6, 1);
      }
      g.restore();
      if (!software) ctx.drawImage(water, viewX * sc, lake * sc, span * sc, depth * sc);
    }

    return {
      layers: [peaks, woods, shore, islands, frame].map((L, i) => ({ L, f: L.f, fog: [1, .85, .5, .22, .04][i] })),
      mist: { layer: 1, y0: 145, h: 94, center: 191 }, fogLayer: 2,
      horizon: 154, lights,
      art: { colors, sky, paint, falls },
      ice: [
        { layer: 2, y0: 96, y1: lake, vertical: true, wet: m => m >= 14 && m <= 18, ramp: [15, 16, 17, 17, 18] },
        { layer: 2, y0: lake, y1: H + min(50, headroom), wet: () => true, ramp: [5, 6, 7, 7, 8] },
      ],
      reflection: { layer: 2, y0: lake, draw: mirror },
    };
  },
});
