// Silverthread Falls. A split ribbon of water, an ice cavern, a sinuous outlet.
PixelScenes.register({
  id: 'silverthread', name: 'Silverthread Falls', category: 'High Country',
  freezes: true,
  option: { events: { flowing: 'thaw', frozen: 'freeze' }, label: 'Falls', values: { flowing: 'Flowing', frozen: 'Frozen solid' }, def: 'flowing' },
  newSeed: 'Draw a new gorge',
  build(st, S) {
    const { H, R, vn, fbm } = S;
    const { round, abs, sin, cos, min, max, sqrt, floor } = Math;
    const { span, box, dot, rand, at, mask, mirror, waterfall } = S.ink;
    const { colors, sky, line, massif, forest, pine, stone, rowan } = S.alpine;
    const [far, rim, crag, shore, front] = [.03, .09, .19, .39, .94].map(S.indexedLayer);
    const cx = 354 + rand(-17, 17), lip = 116, pool = 227;
    massif(far, 450, 72, 140, 175, 170, -.14, true);
    massif(far, cx - 109, 31, 175, 156, 168, .17);
    forest(rim, 160, x => 107 - abs(x - cx) * .19 + 13 * (vn(x / 42, 8) - .5), 74, 12);
    forest(rim, 163, x => 115 - abs(x - cx) * .09, 55, 12);
    // Fractures share a tilt across shelves. Ice hangs in the lee of a shelf.
    const crest = x => round(lip - max(0, abs(x - cx) - 90) * .39 + 7 * (fbm(x / 24, 3, 2) - .5));
    for (let x = 0; x < crag.w; x++) {
      const top = crest(x), side = x < cx ? -1 : 1;
      for (let y = top; y < pool + 5; y++) {
        const v = y - top, q = x + side * v * .12, gap = 24 + 5 * sin(q / 95);
        const ridge = v / gap + .14 * sin(x / 16) + .18 * vn(q / 28, 11);
        const shelf = (ridge - floor(ridge)) * gap;
        const seam = vn(q / 13, floor(ridge) + 51) + .22 * vn(q / 4, 7);
        const ledge = vn(x / 25, floor(ridge) + 38) > .39;
        let ink = seam < .25 ? 53 : seam < .48 ? 58 : seam < .74 ? 59 : 60;
        if (side > 0 && seam > .68 && v < 120 && shelf > 6) ink++;
        if (shelf < 6 && v > 8) ink = seam > .5 ? 58 : 53;
        if (v < 5 || (ledge && shelf < 3)) ink = v < 2 || shelf < 1 ? 82 : 80;
        if (abs(x - cx) < 60 + 13 * vn(y / 17, 1) && v > 6) ink = seam > .68 ? 64 : 63;
        dot(crag, x, y, ink);
      }
    }
    for (let x = 0; x < crag.w; x += rand(5, 16)) {
      if (abs(x - cx) > 81) pine(crag, x, crest(x) + 1, rand(14, 51), 54);
    }
    // Ice fans along the walls disappear behind the running water.
    for (const dir of [-1, 1]) for (let j = 0; j < 42; j++) {
      const x = cx + dir * rand(23, 68), y = lip + rand(2, 26), len = rand(14, 86);
      const w = rand(1, 5);
      for (let i = 0; i < len; i++) {
        const r = round(w * (1 - i / len)), a = x + dir * round(i * .08);
        span(crag, a - r, a + r, y + i, 65);
        span(crag, a - r, a, y + i, i < len * .65 ? 67 : 66);
        if (r > 2) dot(crag, a - r, y + i, 82);
      }
    }
    const pixels = [];
    for (const [offset, w, tilt] of [[-38, 5, -9], [-12, 17, -4], [15, 8, 9], [32, 3, 11]]) {
      for (let y = lip - 2; y <= pool; y++) {
        const v = (y - lip) / (pool - lip), hw = round(w * (1 + v * v * .54)), center = cx + offset + round(tilt * v * v);
        for (let i = -hw; i <= hw; i++) {
          const col = i * w / hw, n = vn(col / 3, offset) + .17 * vn(i / 4, y / 15);
          const ink = y <= lip ? 48 : abs(i) > hw * .88 ? 45 : n > .73 ? 47 : n > .4 ? 46 : 45;
          dot(crag, center + i, y, ink);
          if (y > lip) pixels.push({ x: center + i, y, column: col + offset, drop: sqrt(y - lip + 4), ink });
        }
      }
    }
    const fall = waterfall(pixels);
    // Converging rock spurs frame the turquoise basin.
    for (const dir of [-1, 1]) for (let i = 0; i < 24; i++) {
      const x = cx + dir * rand(78, 330), y = round(pool - 8 - (abs(x - cx) - 80) * .28);
      stone(crag, x, y + 33, rand(18, 49), rand(18, 49));
      if (i % 2) pine(crag, x, y + 14, rand(46, 94));
    }
    const stream = y => cx - 31 + 43 * sin((y - pool - 19) / 21) - (y - pool) * .35;
    for (let y = pool - 9; y < H; y++) {
      const d = y - pool, r = 113 * sqrt(max(0, 1 - ((d - 10) / 17) ** 2));
      for (let x = 0; x < shore.w; x++) {
        const n = fbm(x / 33, y / 5, 3);
        if (d < 0 && (abs(x - cx) < 69 || d < -8 * n)) continue;
        const bank = min(abs(x - cx) - r, d > 11 ? abs(x - stream(y)) - (16 + d * .52) : 400) + 22 * (n - .5);
        const shade = abs(x - cx) > 140 + 65 * sin(y / 21);
        let ink = n > .68 ? 81 : n < .31 ? 80 : shade ? 81 : 82;
        if (bank < 7) ink = bank < 2 ? 79 : 82;
        if (bank < 0 && d >= 0) ink = 40;
        dot(shore, x, y, ink);
      }
    }
    for (let i = 0; i < 32; i++) {
      const y = rand(pool + 26, 357), x = round(stream(y)) + (i % 2 ? -1 : 1) * rand(36, 159);
      const w = round(2 + R() ** 2 * 18);
      if (at(shore, x, y) !== 40) span(shore, x - w, x + w * 2, y + 1, 79);
      stone(shore, x, y, w, round(w * .72));
    }
    for (const [x, y, h] of [[55, 256, 220], [123, 265, 147], [151, 253, 81], [546, 258, 106], [591, 265, 192], [651, 252, 225]]) pine(shore, x, y, h);
    // Two slender aspens lean into the clearing.
    for (const [x, lean, w] of [[73, 26, 8], [126, -19, 5], [166, -24, 4]]) {
      for (let j = 0; j < 360; j++) {
        const px = x + round(j * lean / 360 + 3 * sin(j / 49)), y = 359 - j;
        span(front, px, px + w, y, 79); span(front, px, px + w * .61, y, 49);
        if (vn(j / 2, x) > .78) span(front, px, px + rand(1, w), y, 58);
        if (j > 121 && j % 23 === 0 && R() < .75) {
          const dir = R() > .5 ? 1 : -1, ex = px + dir * rand(19, 48);
          line(front, px, y, ex, y - 30, 24, 2);
          line(front, ex, y - 30, ex + dir * 14, y - 62, 24);
          line(front, ex, y - 30, ex - dir * 10, y - rand(46, 57), 24);
          line(front, ex, y - 30, ex + dir * 21, y - rand(35, 48), 24);
        }
      }
    }
    pine(front, 641, 355, 345); pine(front, 566, 327, 181);
    for (let x = 0; x < front.w; x++) {
      const y = round(371 - max(0, 207 - x, x - 418) * .36 + 10 * vn(x / 44, 35));
      box(front, x, y, 1, H - y, 80); box(front, x, y, 1, 4, 82);
    }
    for (const x of [34, 135, 484, 526, 588]) {
      const y = round(373 - max(0, 207 - x, x - 418) * .36 + 10 * vn(x / 44, 35));
      stone(front, x, y + 8, 24, 17); rowan(front, x + 21, y + 7, x < 320 ? 1 : -1);
    }
    const reflect = mirror({ axis: pool - 1, y0: pool, y1: H, amp: .56,
      tint: ['#08657850', '#0c586a70', '#082545a0'], mask: mask(shore, (x, y) => at(shore, x, y) === 40) });
    let foam;
    function poolSurface(g, sc, E, pan) {
      reflect(g, sc, E, pan);
      g.save(); g.scale(sc, sc); g.translate(-pan, 0); g.fillStyle = foam;
      for (let i = 0; i < 80; i++) {
        const age = (i * .281 + E.time * .45) % 1;
        g.globalAlpha = .8 * (1 - age) * (1 - E.wv.ice);
        g.fillRect(cx + round((29 + age * 28) * sin(7 * i)), pool + round(age * (8 + 5 * cos(i))), 2 + i % 6, 1);
      }
      g.restore();
    }
    function paint(g, sc, E, layer, pan, ink) {
      if (E.wv.ice === 1) return;
      foam = ink[48];
      if (layer !== 2) return;
      g.save(); g.scale(sc, sc); g.translate(-pan, 0);
      fall(g, E.time, ink);
      g.fillStyle = ink[48];
      for (let i = 0; i < 56; i++) {
        const t = (i * .379 + E.time * .61) % 1;
        const x = cx + 35 * sin(i * 12) + t * (21 * cos(i) + E.wv.wind * .21);
        const y = pool - t * (15 + 6 * cos(i * 9));
        g.globalAlpha = (1 - t) * .44 * (1 - E.wv.ice);
        g.fillRect(round(x), round(y), 2 + round(t * 9), 1 + round(t * 3));
      }
      g.restore();
    }
    return {
      layers: [far, rim, crag, shore, front].map((L, i) => ({ L, f: L.f, fog: [1, .8, .38, .14, .03][i] })),
      mist: { layer: 2, y0: 169, h: 94, center: 215 },
      horizon: 130, art: { colors, sky, paint },
      ice: [
        { layer: 2, y0: lip - 2, y1: pool + 1, vertical: true, wet: m => m >= 45 && m <= 48, ramp: [65, 66, 67, 67, 82] },
        { layer: 3, y0: pool, wet: m => m === 40, ramp: [65, 66, 67, 81, 82] },
      ],
      reflection: { layer: 3, y0: pool, draw: poolSurface },
    };
  },
});
