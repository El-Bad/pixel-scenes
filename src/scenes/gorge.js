// Ice Gorge Falls. Frozen Falls redrawn in numbered inks: a waterfall pouring into a gorge of
// basalt columns with snowy ledges and icicles, a creek running out toward birches and spruces.
// Only the falling water, its spray, the creek's reflection and the weather move.
PixelScenes.register({
  id: 'gorge', name: 'Ice Gorge Falls', category: 'Quiet places',
  freezes: true,
  option: { events: { flowing: 'thaw', frozen: 'freeze' }, label: 'Falls', values: { flowing: 'Flowing', frozen: 'Frozen solid' }, def: 'flowing' },
  newSeed: 'Draw a new gorge',
  build(st, S) {
    const { W, H, R, vn, fbm, cl } = S;
    const { sin, cos, round, floor, abs, max, min, PI } = Math;
    const { span, dot, box, at, range, fir, spruce, boulder, birch, bayer, mirror, mask, rand } = S.ink, colors = S.ink.colors();
    const far = S.indexedLayer(.03), rim = S.indexedLayer(.08), gorge = S.indexedLayer(.2);
    const floorL = S.indexedLayer(.5), front = S.indexedLayer(.95);
    const fx = 330 + rand(-10, 10), lip = 118, base = 252;

    // ---------- peaks beyond the gorge ----------
    range(far, [
      { x: fx - 70, y: 52, l: .75, r: .7, drift: 8 }, { x: fx + 118, y: 70, l: .7, r: .8, drift: -6 },
      { x: fx - 220, y: 92, l: .6, r: .6, drift: 0 }, { x: fx + 250, y: 86, l: .6, r: .6, drift: 0 },
    ], [11, 12, 13, 14, 15, 15], 180, { seed: 5, jag: 12, snow: .32, fall: 110 });

    // ---------- the snowy rim above the falls, with firs ----------
    for (let x = 0; x < rim.w; x++) {
      const top = round(lip - 5 + (fbm(x / 30, 9, 2) - .5) * 5);
      box(rim, x, top, 1, 40, 9); dot(rim, x, top, 10);
    }
    for (let x = fx - 190; x < fx + 200; x += rand(3, 8)) fir(rim, x, round(lip - 3 + (fbm(x / 30, 9, 2) - .5) * 5), rand(9, 22), 18, 19, 8);

    // ---------- the gorge: columns of basalt, ledges of snow, icicles ----------
    const L = fx - 115, Rw = fx + 95;
    const wallTop = x => round(x < L ? 24 + x * .42 + (fbm(x / 9, 3, 2) - .5) * 6
      : x > Rw ? lip - (x - Rw) * .45 + (fbm(x / 9, 4, 2) - .5) * 6 : lip + (fbm(x / 7, 5, 2) - .5) * 2);
    // columns of varying width; ledges run across them in long wavy lines, as rock strata do
    const cols = [];
    for (let x = 0; x < gorge.w;) { const w = rand(5, 9); cols.push({ x, w, tone: R() }); x += w; }
    for (const c of cols) {
      for (let x = c.x; x < c.x + c.w && x < gorge.w; x++) {
        const side = x < L ? 0 : x > Rw ? 2 : 1, top = wallTop(x), u = (x - c.x) / (c.w - 1 || 1);
        const bottom = side === 1 ? base + 4 : 300, gap = side === 1 ? 27 : 33;
        for (let y = max(0, top); y < bottom; y++) {
          let ink = side === 0 ? 3 : 2;
          if (c.tone > .78) ink++;
          if (u < .18) ink++; else if (u > .84) ink--;
          ink = max(1, min(4, ink));
          const yy = y - top, wave = 5 * sin(x / 23 + side * 2) + 3 * (fbm(x / 13, side + 7, 2) - .5) * 2;
          const f = ((yy - 10 - wave) % gap + gap) % gap, n = floor((yy - 10 - wave) / gap);
          // ledges break off and start again, so the wall doesn't read as stripes
          const ledge = yy > 8 && fbm(x / 26, n * 3.7 + side, 2) > .42;
          if (yy < 3) ink = yy === 0 ? 10 : 9;
          else if (ledge && f < 1) ink = 10;
          else if (ledge && f < 2) ink = 9;
          else if (ledge && f < 3) ink = 1;
          gorge.mat[y * gorge.w + x] = ink;
          // now and then an icicle under the ledge
          if (ledge && f >= 2 && f < 3 && R() < .16) { const len = rand(2, 6); for (let j = 1; j <= len; j++) if (y + j < bottom) dot(gorge, x, y + j, j < len - 1 ? 44 : 43); y += len; }
        }
      }
    }
    // firs along the tops of the side walls
    for (let x = 0; x < gorge.w; x += rand(6, 13)) {
      if (x > L - 6 && x < Rw + 6) continue;
      fir(gorge, x, wallTop(x) + 3, rand(10, 26), 18, 19, 8);
    }
    // the falls
    const flow = [];
    for (let y = lip - 2; y < base + 4; y++) {
      const v = (y - lip) / (base - lip), hw = 26 + v * 10, cx = fx + 2 * sin(v * 4);
      for (let x = round(cx - hw); x <= cx + hw; x++) {
        const u = (x - cx) / hw, edge = abs(u) > .84 - .06 * vn(y / 9, x);
        let ink;
        if (edge) ink = vn(x / 2, y / 7) > .5 ? 44 : vn(x / 3, y / 13) > .45 ? 43 : 42;
        else {
          const groove = vn(u * hw / 3, fx);
          ink = y < lip + 1 ? 48 : groove > .64 ? 47 : groove > .35 ? 46 : 45;
          flow.push({ x, y, ink, column: u * hw, drop: Math.sqrt(y - lip + 4) });
        }
        dot(gorge, x, y, ink);
      }
    }
    // the lip of snow the water spills over
    for (let x = fx - 40; x <= fx + 40; x++) { dot(gorge, x, lip - 3, 10); dot(gorge, x, lip - 2, 9); }

    // ---------- the gorge floor, the pool and the creek ----------
    const floorTop = x => round(base - 2 + (fbm(x / 40, 13, 3) - .5) * 4);
    for (let x = 0; x < floorL.w; x++) {
      const top = floorTop(x);
      for (let y = top; y < H; y++) {
        const d = y - top, drift = fbm(x / 60, y / 7 + 3, 3);
        floorL.mat[y * floorL.w + x] = d < 1 ? 10 : d < 3 ? 9 : drift > .64 ? 8 : (y < base + 9 + 5 * vn(x / 9, 2) ? 8 : 9);
      }
    }
    const creekC = y => fx + 18 * sin((y - base) / 26) - (y - base) * .22, creekW = y => 8 + (y - base) * .5;
    const water = (x, y) => {
      const pool = ((x - fx) / 62) ** 2 + ((y - base - 7) / 9) ** 2 < 1 - .15 * vn(x / 6, y / 3);
      const creek = y > base + 8 && abs(x - creekC(y)) < creekW(y) - 1.5 * vn(y / 5, x / 9);
      return pool || creek;
    };
    for (let y = base; y < H; y++) for (let x = 0; x < floorL.w; x++) {
      if (!water(x, y)) continue;
      // frozen over, or open water the reflection shows through
      floorL.mat[y * floorL.w + x] = 40;
      // a lip of snow on the far edge, ice along the near bank
      if (!water(x, y - 1)) { dot(floorL, x, y, 9); dot(floorL, x, y + 1, 42); }
      else if (!water(x, y + 1)) dot(floorL, x, y, 44);
    }
    // ice shelves and snowy rocks in the water
    for (let i = 0; i < 9; i++) {
      const y = rand(base + 14, H - 10), x = round(creekC(y) + (R() - .5) * creekW(y) * 1.4);
      boulder(floorL, x, y - 4, rand(8, 18), rand(4, 8));
    }
    for (let i = 0; i < 14; i++) {
      const x = fx + rand(-56, 56), y = base + rand(2, 12);
      if (abs(x - fx) < 30) continue;
      for (let j = 0; j < rand(4, 10); j++) dot(floorL, x + j, y, j % 3 ? 44 : 43);
    }
    // grass and stones on the snow
    for (let k = 0; k < 70; k++) {
      const x = rand(0, floorL.w), y = rand(base + 6, H - 4);
      if (at(floorL, x, y) < 8 || at(floorL, x, y) > 10) continue;
      if (R() < .25) { boulder(floorL, x, y - 3, rand(6, 12), rand(3, 5)); continue; }
      for (let j = 0; j < rand(2, 4); j++) dot(floorL, x + j - 1, y - rand(1, 3), 39);
    }
    const waterMask = mask(floorL, (x, y) => at(floorL, x, y) === 40);

    // ---------- birches and spruces framing the view ----------
    for (let x = 0; x < front.w; x++) {
      const top = round((x < 210 ? 336 + x * .05 : x > 470 ? 350 - (x - 470) * .06 : 380) + (fbm(x / 26, 61, 3) - .5) * 8);
      for (let y = max(0, top); y < H; y++) front.mat[y * front.w + x] = y - top < 1 ? 10 : y - top < 3 ? 9 : 8;
    }
    for (const [x, h, w] of [[14, 370, 6], [50, 370, 8], [100, 340, 5], [136, 300, 4], [168, 262, 3], [546, 250, 4]]) birch(front, x, H + 4, h, w);
    spruce(front, 606, H + 4, 250); spruce(front, 664, H + 10, 340);
    boulder(front, 196, 342, 40, 18); boulder(front, 500, 348, 30, 12);
    for (let k = 0; k < 30; k++) {
      const x = rand(0, front.w), y = rand(344, 358);
      if (at(front, x, y) < 8 || at(front, x, y) > 10) continue;
      for (let j = 0; j < rand(2, 5); j++) { const hh = rand(2, 5); box(front, x + j, y - hh, 1, hh, j % 2 ? 39 : 51); }
    }

    // ---------- what moves ----------
    const drawFlow = S.ink.waterfall(flow);
    function paint(g, sc, E, layer, pan, ink) {
      if (E.wv.ice === 1) return;
      const t = E.time;
      if (layer === 2) {
        g.save(); g.scale(sc, sc); g.translate(-pan, 0);
        drawFlow(g, t, ink);
        g.restore();
      }
      if (layer === 4) {
        // spray where the water lands, on the floor's own parallax
        const p3 = pan * .5 / .95, wind = E.wv.wind;
        g.save(); g.scale(sc, sc); g.translate(-p3, 0); g.fillStyle = ink[48];
        for (let i = 0; i < 40; i++) {
          const u = (i * .37 + t * .45) % 1, side = i % 2 ? 1 : -1;
          const x = fx + 24 * sin(i * 15) + u * (side * 16 + wind * .25), y = base + 4 - u * (14 + 8 * cos(i)), r = 3 + u * 7, h = 2 + round(u * 4);
          g.globalAlpha = .3 * (1 - u) * (1 - E.wv.ice);
          for (let j = -h; j <= h; j++) { const hw = round(r * Math.sqrt(1 - (j / (h + .1)) ** 2)); g.fillRect(round(x) - hw, round(y) + j, 2 * hw + 1, 1); }
        }
        g.restore();
      }
    }
    function sky(ctx, sc, E, bodies) {
      const clear = cl((.84 - E.wv.cov) * 1.8);
      ctx.save(); ctx.scale(sc, sc);
      for (const b of bodies) {
        const glow = ctx.createRadialGradient(b.x, b.y, 5, b.x, b.y, 60);
        glow.addColorStop(0, b.sun ? '#fff4be' : '#b5d8ff'); glow.addColorStop(1, '#ffffff00');
        ctx.globalAlpha = clear * .3; ctx.fillStyle = glow; ctx.fillRect(b.x - 60, b.y - 60, 120, 120);
      }
      ctx.restore();
    }

    return {
      layers: [far, rim, gorge, floorL, front].map((L, i) => ({ L, f: L.f, fog: [1, .8, .55, .22, .05][i] })),
      mist: { layer: 2, y0: 189, h: 94, center: 235 },
      horizon: 128,
      art: { colors, sky, paint },
      ice: [
        { layer: 2, y0: lip - 2, y1: base + 4, vertical: true, wet: m => m >= 45 && m <= 48, ramp: [42, 43, 43, 44, 44] },
        { layer: 3, y0: base, wet: m => m === 40, ramp: [42, 43, 44, 8, 9] },
      ],
      reflection: { layer: 3, y0: base, draw: mirror({ axis: base - 3, y0: base, y1: H, mask: waterMask, stretch: 1.05, amp: .5 }) },
    };
  },
});
