// Shared drawing vocabulary for the three High Country studies.
// 53–57 firs, 58–62 sunlit stone, 63–67 turquoise ice, 68–72 lacquer and brass,
// 73–78 alpenglow, 79–82 snow in shade, half-light and sun.
(() => {
  const S = PixelScenes.S, { R, vn, fbm, cl } = S;
  const { dot, span, box, rand } = S.ink;
  const { round, abs, min, max, sin, floor, sqrt } = Math;
  const ramps = {
    day:    '101e32 193346 22545c 42767c 709299 263047 414b61 6c7182 9a9191 c4aea1 123348 155967 318997 74c3c7 bbecea 521f30 9d3030 d85435 ffaf41 fff3a2 40587e 637fa5 8ea8c6 aac6e1 d6e5f4 fffced 7294bf 9bb8d9 c2d8ee ecf7fc',
    sunset: '16122a 24203b 393453 624862 a16a75 302039 513048 865055 bd6c51 f4a665 231f40 34325d 565378 a98092 ffc495 521730 98263b e24732 ffa62e fff2a3 573a64 825473 b87a81 e7977b ffc281 ffe3a8 715684 9e7497 da9996 ffc490',
    night:  '080e1c 0d182b 14273c 1d3850 305070 11182e 19243e 253656 344c72 526286 07172c 102942 16435d 286589 5e98b6 31162c 6f2635 a33a2c ff9031 fff190 192544 25365c 324e74 45608c 6b88b0 9ebce2 25375f 354f78 4c6e9c 7899c5'
  };
  for (const key in ramps) ramps[key] = ramps[key].split(' ');
  const colors = S.ink.colors(ramps);
  function line(l, x, y, x1, y1, ink, width = 1) {
    const n = max(1, abs(round(x1 - x)), abs(round(y1 - y)));
    for (let i = 0; i <= n; i++) span(l, x + (x1 - x) * i / n, x + (x1 - x) * i / n + width - 1, y + (y1 - y) * i / n, ink);
  }
  // Each buttress has a broken spine. Its ribs fan out toward the valley,
  // so the snow follows the slope of the face on each side.
  function massif(l, cx, tip, left, right, base, lean, pale = false) {
    const height = base - tip;
    for (let x = max(0, cx - left); x <= min(l.w - 1, cx + right); x++) {
      const dx = x - cx, u = abs(dx) / (dx < 0 ? left : right);
      const top = tip + height * u * (.91 + .09 * sin(u * 12 + cx)) +
        (fbm(x / 20, cx, 4) - .5) * 22 + (vn(x / 4, cx) - .5) * 4;
      for (let y = round(top); y < base; y++) {
        const d = y - tip, depth = y - top, v = d / height;
        const spine = cx + d * lean + (fbm(y / 26, cx, 3) - .5) * 24;
        const leftFace = x < spine, slope = leftFace ? .72 : -.64;
        const rib = (x - spine + d * slope + 4 * sin(d / 14 + cx));
        const vein = fbm(rib / 13, y / 39 + cx, 3);
        const fold = fbm(rib / 39, y / 86 + cx, 3);
        const snow = .43 + vein * .68 + fold * .48 - depth / height * .86 - v * .38;
        let tone = snow > .93 ? 4 : snow > .79 ? 3 : snow > .63 ? 2 : fold > .54 ? 1 : 0;
        if (leftFace) tone += fold > .38 ? 1 : 0;
        else tone -= 1;
        if (depth < 1.3) tone = leftFace ? 5 : 3;
        if (pale || v > .78 + .14 * vein) tone = 2 + floor(max(0, tone) * .63);
        dot(l, x, y, 73 + min(5, max(0, tone)));
      }
    }
  }
  function forest(l, base, profile, shade, height) {
    for (let x = 0; x < l.w; x++) {
      const y = round(profile(x));
      box(l, x, y, 1, base - y, shade);
    }
    for (let x = 0; x < l.w; x += rand(1, 4)) {
      const h = round(height * (.35 + .7 * vn(x / 17, shade) + .28 * R()));
      const y = round(profile(x)) + 1;
      for (let i = 0; i < h; i++) {
        const r = round(i * (.13 + R() * .12));
        span(l, x - r, x + r, y - h + i, shade);
      }
    }
  }
  // Build the branch from the trunk out. Tufts droop, with snow clinging
  // to the upper surfaces and an occasional turned-up tip.
  function pine(l, x, y, h, shadow = 53, cap = 81) {
    const top = y - h, w = max(1, round(h / 96)), step = max(3, h / 15);
    const lean = rand(-3, 3), stem = v => x + round(lean * (1 - v));
    for (let j = 0; j < h; j++) {
      const r = round(w * j / h);
      span(l, stem(j / h) - r, stem(j / h) + r, top + j, shadow);
    }
    for (let row = .86 * h; row > 0; row -= step * (.55 + R() * .6)) {
      for (const dir of [-1, 1]) {
        const v = row / h, len = round((.025 + v * .19) * h * (.63 + .55 * R()));
        const root = round(top + row - step * R() * .36), sag = .17 + R() * .31;
        const snow = R() < .88, lit = dir < 0 && R() < .78;
        for (let j = 0; j <= len; j++) {
          const t = j / max(1, len), px = stem(v) + dir * j;
          const tuft = vn(j / max(2, step * .54), root);
          const py = root + round(sag * j + step * (.45 * tuft - .25 * t ** 5));
          const thick = max(1, round(step * (.88 - .68 * t + .43 * vn(j / 2.6, root))));
          box(l, px, py, 1, thick, shadow);
          if (lit || tuft > .55) box(l, px, py, 1, max(1, round(thick * .62)), shadow + 1);
          if (snow && j < len && tuft + t * .35 > .43) {
            const crust = max(1, round(thick * (.23 + .42 * tuft)));
            box(l, px, py - 1, 1, crust, lit ? cap - 1 : 79);
            if (tuft > .38) box(l, px, py - 1, 1, max(1, round(crust * .5)), lit ? cap : 80);
          }
        }
      }
    }
    dot(l, stem(0), top - 1, cap);
  }
  function stone(l, x, y, w, h) {
    const slope = rand(-2, 2);
    for (let i = -w; i <= w; i++) {
      const u = i / w, depth = round(h * (.65 + .35 * vn(i / w * 2, x)) * sqrt(1 - u * u));
      const t = y - depth, seam = round(h * .26 + slope * u + vn(i / 6, x) * 2);
      box(l, x + i, t, 1, depth + 1, u < -.4 ? 60 : u < .12 ? 59 : 58);
      if (depth > seam) {
        box(l, x + i, t - 1, 1, seam + 1, u < 0 ? 81 : 79);
        box(l, x + i, t - 1, 1, max(1, seam - 2), u < .3 ? 82 : 80);
      }
    }
  }
  function rowan(l, x, y, dir) {
    for (let i = 0; i < 6; i++) {
      const tx = x + dir * rand(-10, 28), ty = y - rand(8, 29);
      line(l, x, y, tx, ty, 24);
      line(l, tx, ty, tx + dir * 5, ty - 4, 24);
      if (i % 2) continue;
      for (let j = 0; j < 7; j++) {
        const bx = tx + rand(-3, 4), by = ty + rand(-3, 1);
        box(l, bx, by, 2, 2, 69); dot(l, bx, by, 70);
      }
      span(l, tx - 2, tx + 2, ty - 4, 82);
    }
  }
  function sky(g, sc, E, bodies) {
    const a = cl((.84 - E.wv.cov) * 1.8);
    if (!a) return;
    g.save(); g.scale(sc, sc);
    for (const b of bodies) {
      const light = g.createRadialGradient(b.x, b.y, 6, b.x, b.y, 93);
      light.addColorStop(0, b.sun ? '#ffebaa' : '#b3e5ff');
      light.addColorStop(1, '#ffffff00');
      g.fillStyle = light; g.globalAlpha = a * .38; g.fillRect(b.x - 93, b.y - 93, 186, 186);
    }
    g.restore();
  }
  S.alpine = { colors, sky, line, massif, forest, pine, stone, rowan };
})();
