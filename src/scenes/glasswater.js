// Glasswater Lake. A high cirque mirrored in a lead between shelves of lake ice.
PixelScenes.register({
  id: 'glasswater', name: 'Glasswater Lake', category: 'High Country',
  freezes: true,
  option: { events: { open: 'thaw', frozen: 'freeze' }, label: 'Lake', values: { open: 'Open water', frozen: 'Frozen over' }, def: 'open' },
  newSeed: 'Draw a new lake',
  build(st, S) {
    const { H, R, vn, fbm } = S;
    const { round, abs, sin, min, max } = Math;
    const { span, box, dot, rand, mirror } = S.ink;
    const { colors, sky, line, massif, forest, pine, stone, rowan } = S.alpine;
    const [far, wood, point, ice, front] = [.03, .08, .18, .45, .95].map(S.indexedLayer);
    const lake = 179, peak = 285 + rand(-18, 18);
    for (let x = 0; x < far.w + 40; x += 118) massif(far, x, rand(68, 95), 118, 134, lake, .1, true);
    massif(far, peak + 93, 54, 124, 183, lake, -.23);
    massif(far, peak, 23, 185, 148, lake, .19);
    massif(far, 134, 83, 116, 148, lake, .24);
    massif(far, 514, 68, 147, 179, lake, -.14);
    for (let k = 0; k < 3; k++) {
      forest(wood, lake, x => 152 + k * 12 - abs(x - 320) * (.17 - .024 * k)
        + 11 * sin(x / 66 + k * 2) + 21 * (fbm(x / 71, 40 + k, 3) - .5), [75, 74, 73][k], 7 + k * 3);
    }
    for (let x = 0; x < wood.w; x++) {
      const y = lake - 1 - round(3 * vn(x / 24, 30));
      box(wood, x, y, 1, lake - y, 74);
      if (vn(x / 13, 7) > .45) dot(wood, x, y, 80);
    }
    // An island on one side and a long, wooded point on the other.
    for (const [a, b, step] of [[0, 220, 1], [424, point.w, -1]]) {
      const tip = step === 1 ? b : a;
      const top = x => round(lake - 1 - abs(x - tip) * .08 - 6 * vn(x / 29, a));
      for (let x = a; x < b; x++) {
        const y = top(x);
        box(point, x, y, 1, lake - y, 54);
        box(point, x, y, 1, 2, 80);
        if (vn(x / 11, 30) > .34) dot(point, x, lake - 2, 81);
      }
      for (let x = a; x < b; x += rand(3, 9)) {
        const h = rand(8, 19) + round(abs(x - tip) * R() * .27);
        pine(point, x, top(x) + 2, h, 54, 80);
      }
    }
    // Weathered red boat shed, a narrow pier and its mooring posts.
    const bx = 477 + rand(-7, 8), by = lake - 5;
    box(point, bx - 32, by, 83, 4, 58);
    box(point, bx - 32, by - 1, 83, 2, 82);
    for (let i = -19; i <= 27; i++) {
      const h = round(15 + max(0, 13 - abs(i + 5) * .83));
      box(point, bx + i, by - h, 1, h, i > 10 ? 68 : i % 4 === 0 ? 69 : 70);
    }
    for (let i = 0; i < 17; i++) {
      const y = by - 14 - i;
      span(point, bx - 26 + i, bx + 15 - i, y, i < 2 ? 58 : 68);
      if (i > 3 && i < 10) span(point, bx - 8, bx - 4, y, 71);
      span(point, bx - 26 + i, bx - 22 + i, y - 1, 82);
      span(point, bx + 11 - i, bx + 33 - i, y, 80);
      span(point, bx + 11 - i, bx + 13 - i, y, 82);
    }
    line(point, bx - 6, by - 23, bx - 6, by - 17, 58);
    span(point, bx - 9, bx - 3, by - 20, 58);
    box(point, bx - 15, by - 14, 18, 14, 68);
    for (const dx of [-12, -5, 16, 22]) {
      box(point, bx + dx, by - 11, 5, 6, 58);
      box(point, bx + dx, by - 10, 4, 4, 71);
      dot(point, bx + dx, by - 9, 72);
    }
    box(point, bx - 57, by + 2, 56, 2, 24);
    span(point, bx - 57, bx - 4, by + 1, 82);
    for (const dx of [-55, -42, -28]) {
      box(point, bx + dx, by - 4, 2, 9, 58); span(point, bx + dx, bx + dx + 1, by - 5, 82);
    }
    // Shallow shelves leave a broad, irregular mirror below the highest peak.
    for (let y = lake; y < H; y++) {
      const v = (y - lake) / (H - lake), z = (y - 255) / 86;
      for (let x = 0; x < ice.w; x++) {
        const u = (x - 332 - 36 * sin(v * 6)) / 276;
        const n = fbm(x / 67, y / 7, 3), stripe = vn(x / 33, y / 2);
        const edge = u * u + z * z + .56 * (n - .5) + .11 * (stripe - .5);
        if (edge < 1) continue;
        const snow = n + .17 * stripe;
        let ink = snow > .83 ? 82 : snow > .68 ? 81 : snow > .49 ? 80 : snow > .36 ? 79 : 66;
        if (edge < 1.07) ink = z > 0 ? 82 : 65;
        dot(ice, x, y, ink);
      }
    }
    for (let i = 0; i < 57; i++) {
      const x = rand(16, 639), y = rand(187, 339), w = rand(2, 16);
      span(ice, x, x + w, y, 79); span(ice, x + 1, x + w - 1, y - 1, 82);
    }
    // A break in the trees opens to the reflected summit. Reeds lean over the ice.
    const bank = x => round(347 - max(0, 242 - x, x - 424) * .42 + 14 * (fbm(x / 45, 23, 3) - .5));
    for (let x = 0; x < front.w; x++) {
      const y = bank(x);
      for (let j = y; j < H; j++) {
        const drift = fbm(x / 76, j / 9, 3);
        dot(front, x, j, j - y < 3 ? 82 : drift > .56 ? 81 : drift > .33 ? 80 : 79);
      }
    }
    for (const x of [93, 145, 210, 505, 552]) {
      const y = bank(x);
      stone(front, x, y + 6, rand(13, 26), rand(11, 21));
      for (let j = 0; j < 10; j++) {
        const a = x + rand(-18, 16), h = rand(5, 23);
        line(front, a, bank(a) + 4, a - h * .38, bank(a) - h, j % 2 ? 24 : 39);
      }
    }
    for (const [x, h] of [[143, 103], [74, 205], [16, 312], [583, 112], [630, 233], [688, 316]]) {
      pine(front, x, bank(x) + 10, h);
    }
    rowan(front, 183, 343, 1); rowan(front, 552, 325, -1);
    return {
      layers: [far, wood, point, ice, front].map((L, i) => ({ L, f: L.f, fog: [.67, .55, .23, .13, .04][i] })),
      horizon: 146, art: { colors, sky, paint() {} },
      lights: [{ layer: 2, x: bx - 8, y: by - 8, r: 19, kind: 'fire' }, { layer: 2, x: bx + 21, y: by - 8, r: 12 }],
      ice: [{ layer: 3, y0: lake, wet: m => !m, ramp: [66, 79, 80, 81, 82] }],
      reflection: { layer: 2, y0: lake, draw: mirror({ axis: lake - 1, y0: lake, y1: 347, stretch: 1, amp: .51,
        tint: ['#124b641a', '#1346684a', '#082844ad'] }) },
    };
  },
});
