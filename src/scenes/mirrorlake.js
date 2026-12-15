// Mirror Lake. Frozen Lake redrawn in numbered inks: a ring of peaks over a dark forest shore,
// a lake of ice with a wide lead of open water that mirrors it all, birches on the left bank and
// big spruces framing the view. Only the water and the weather move.
PixelScenes.register({
  id: 'mirrorlake', name: 'Mirror Lake', category: 'Quiet places',
  freezes: true,
  option: { events: { open: 'thaw', frozen: 'freeze' }, label: 'Lake', values: { open: 'Open water', frozen: 'Frozen over' }, def: 'open' },
  newSeed: 'Draw a new lake',
  build(st, S) {
    const { W, H, R, vn, fbm, cl } = S;
    const { sin, round, floor, abs, max, min, PI } = Math;
    const { span, dot, box, at, range, fir, spruce, boulder, birch, mirror, rand } = S.ink, colors = S.ink.colors();
    const far = S.indexedLayer(.03), shore = S.indexedLayer(.08), ice = S.indexedLayer(.2);
    const banks = S.indexedLayer(.5), front = S.indexedLayer(.95);
    const lakeY = 203, sx = rand(-16, 16);

    // ---------- the ring of peaks ----------
    range(far, [
      { x: 60, y: 108, l: .6, r: .6, drift: 4 }, { x: 186, y: 70, l: .7, r: .64, drift: 8 },
      { x: 330 + sx, y: 46, l: .74, r: .68, drift: 12 }, { x: 470, y: 76, l: .62, r: .7, drift: -6 },
      { x: 590, y: 60, l: .7, r: .62, drift: 7 }, { x: 700, y: 98, l: .6, r: .6, drift: 0 },
    ], [11, 12, 13, 14, 15, 15], 205, { seed: 17, jag: 14, snow: .3, fall: 120 });

    // ---------- the forest shore ----------
    const hill = x => round(166 + (fbm(x / 55, 7, 3) - .5) * 30 + 8 * sin(x / 90));
    for (let x = 0; x < shore.w; x++) box(shore, x, hill(x) + 6, 1, lakeY - hill(x) - 6, 18);
    for (let x = -4; x < shore.w + 4; x += rand(2, 4)) { const h = rand(9, 21); fir(shore, x, hill(x) + rand(6, 14), h, 18, 19, h > 16 ? 8 : 0); }
    for (let x = 0; x < shore.w; x += rand(2, 5)) fir(shore, x, lakeY - rand(0, 4), rand(6, 13), 18, 19, 0);
    for (let x = 0; x < shore.w; x++) {
      const t = lakeY - 2 - (vn(x / 7, 3) > .6 ? 1 : 0);
      for (let y = t; y < lakeY; y++) dot(shore, x, y, y === t ? 10 : 9);
    }

    // ---------- the ice, with a lead of open water ----------
    const cx = 330 + sx, cy = 268;
    const inLead = (x, y) => ((x - cx) / (172 + 18 * vn(y / 9, 1))) ** 2 + ((y - cy) / 52) ** 2 < 1 - .22 * (fbm(x / 20, y / 7, 2) - .5);
    for (let y = lakeY; y < H; y++) for (let x = 0; x < ice.w; x++) {
      if (inLead(x, y)) continue;
      const v = fbm(x / 90, y / 4, 3), drift = fbm(x / 44, y / 7 + 20, 3);
      let ink = v > .62 ? 44 : v > .38 ? 43 : 42;
      if (drift > .6) ink = drift > .7 ? 9 : 8;
      // the edge of the lead: a lit lip on the near side, the ice's dark thickness on the far side
      if (inLead(x, y - 1)) ink = 44; else if (inLead(x, y + 1)) ink = 42;
      ice.mat[y * ice.w + x] = ink;
    }
    // pressure cracks across the ice
    for (let k = 0; k < 6; k++) {
      let x = rand(0, ice.w), y = rand(lakeY + 6, H - 10);
      for (let j = 0; j < 90; j++) {
        x += 1 + (R() < .3 ? 1 : 0); y += R() < .25 ? (R() < .5 ? -1 : 1) : 0;
        if (y <= lakeY || y >= H || at(ice, x, y) === 0) break;
        if (at(ice, x, y) > 41) dot(ice, x, y, 42);
      }
    }

    // ---------- the near banks ----------
    // rounded mounds of snow, curving down to the ice
    const mound = (x, c, rx) => { const u = (x - c) / rx; return abs(u) >= 1 ? H + 40 : round(H + 30 - 160 * Math.sqrt(1 - u * u)); };
    const leftTop = x => mound(x, -40, 290) + round((fbm(x / 30, 31, 3) - .5) * 8);
    const rightTop = x => mound(x, banks.w + 30, 300) + round((fbm(x / 30, 37, 3) - .5) * 8);
    for (let x = 0; x < banks.w; x++) {
      const top = min(leftTop(x), rightTop(x));
      for (let y = max(0, top); y < H; y++) {
        const d = y - top, drift = fbm(x / 50, y / 8 + 5, 3);
        banks.mat[y * banks.w + x] = d < 1 ? 10 : d < 3 ? 9 : drift > .64 ? 8 : 9;
      }
      // dark, wet stones where the bank meets the ice
      if (top < H && vn(x / 6, 4) > .55) { dot(banks, x, top, 2); dot(banks, x, top + 1, 3); }
    }
    for (const [x, w, h] of [[150, 26, 10], [196, 16, 7], [478, 22, 9], [530, 30, 12], [118, 14, 6]]) {
      const top = min(leftTop(x), rightTop(x));
      boulder(banks, x, top - h + 6, w, h);
    }
    birch(banks, 64, leftTop(64) + 6, 150, 4);
    birch(banks, 98, leftTop(98) + 6, 120, 3);
    for (let k = 0; k < 60; k++) {
      const x = rand(0, banks.w), y = rand(240, H - 4);
      if (at(banks, x, y) < 8 || at(banks, x, y) > 10) continue;
      for (let j = 0; j < rand(2, 4); j++) dot(banks, x + j - 1, y - rand(1, 3), 39);
    }

    // ---------- spruces framing it all ----------
    for (let x = 0; x < front.w; x++) {
      const top = round((x < 170 ? 334 : x > 520 ? 340 : 390) + (fbm(x / 26, 61, 3) - .5) * 10);
      for (let y = max(0, top); y < H; y++) front.mat[y * front.w + x] = y - top < 1 ? 10 : y - top < 3 ? 9 : 8;
    }
    spruce(front, 22, H + 8, 320); spruce(front, 84, H + 6, 210);
    spruce(front, 640, H + 10, 300); spruce(front, 590, H + 6, 190);
    boulder(front, 150, 340, 36, 14);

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
      layers: [far, shore, ice, banks, front].map((L, i) => ({ L, f: L.f, fog: [1, .8, .5, .22, .05][i] })),
      horizon: 150,
      art: { colors, sky, paint() {} },
      ice: [{ layer: 2, y0: lakeY, wet: m => !m, ramp: [42, 43, 44, 8, 9] }],
      reflection: { layer: 1, y0: lakeY, draw: mirror({ axis: lakeY - 1, y0: lakeY, y1: H }) },
    };
  },
});
