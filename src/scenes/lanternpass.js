// Lantern Pass. A wayside shrine on the last ridge above a moving cloud deck.
PixelScenes.register({
  id: 'lanternpass', name: 'Lantern Pass', category: 'High Country',
  option: { events: { sea: 'clouds', low: 'fog' }, label: 'Valley', values: { sea: 'Sea of clouds', low: 'Low fog' }, def: 'sea' },
  weather: { spindrift: { n: 'Spindrift', cov: .3, snow: 1, wind: 46, haze: .05, mist: 0 } },
  newSeed: 'Draw a new pass',
  build(st, S) {
    const { H, R, vn, fbm } = S;
    const { round, abs, sin, cos, max, min, sqrt } = Math;
    const { span, box, dot, rand, cairn } = S.ink;
    const { colors, sky, line, massif, forest, stone } = S.alpine;
    const [far, ridge, spur, pass, front] = [.025, .07, .17, .45, .95].map(S.indexedLayer);
    const x = 449 + rand(-12, 12), base = 231, level = 183;
    massif(far, 22, 88, 93, 139, 224, .12, true);
    massif(far, 164, 66, 113, 160, 225, -.12, true);
    massif(far, 348, 70, 152, 162, 226, -.23, true);
    massif(far, 246 + rand(-12, 12), 26, 157, 180, 233, .14);
    massif(far, 595, 48, 166, 155, 220, -.22);
    massif(ridge, 22, 124, 100, 224, 246, .23);
    massif(ridge, 646, 108, 264, 69, 252, -.14);
    forest(spur, H, u => 302 - abs(u - 258) * .42 + 26 * (fbm(u / 54, 56, 3) - .5), 73, 7);
    // Overlapping cloud banks. Paint a periodic silhouette once per palette
    // change, then translate the two layers at different speeds.
    function clouds(offset, seed, speed) {
      const width = 768, height = H - offset + 62, shape = new Uint8Array(width * height);
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const g = canvas.getContext('2d'), im = g.createImageData(width, height);
      for (let j = 0; j < 4; j++) {
        const tops = new Int16Array(width).fill(66 + 35 * j);
        for (let a = 0; a < width; a += rand(17, 41)) {
          const radius = rand(19, 61), h = rand(8, 29);
          const y = 53 + j * 36 + rand(-4, 7) + 19 * (vn(a / 96, seed + j, 8) - .5);
          for (let dx = -radius; dx <= radius; dx++) {
            const u = (a + dx + width) % width;
            tops[u] = min(tops[u], round(y - h * sqrt(1 - (dx / radius) ** 2)));
          }
        }
        // Join billow ends with a short slope across the tile seam too.
        for (let i = 0; i < 2 * width; i++) {
          const a = i % width, b = width - 1 - a;
          tops[a] = min(tops[a], tops[(a + width - 1) % width] + 1);
          tops[b] = min(tops[b], tops[(b + 1) % width] + 1);
        }
        for (let u = 0; u < width; u++) {
          const edge = tops[u], crest = vn(u / 32, seed + j, 24);
          for (let y = edge; y < height && (j === 3 || y < edge + 70); y++) {
            const d = y - edge, shade = d + 16 * vn(u / 64, y / 12 + seed, 12);
            const light = vn(u / 64, seed + j, 12);
            if (j && d < (1 - light * 3) * 10) continue;
            shape[y * width + u] = d < 2 && crest > .57 && light > .3 ? 23 :
              shade < (j ? 7 : 14) && light > .34 ? 22 : shade < 32 || light < .25 ? 21 : 20;
          }
        }
      }
      let last;
      return (ctx, sc, E, pan, ink) => {
        if (ink !== last) {
          const tones = ink.slice(20, 24).map(c => parseInt(c.slice(1), 16));
          for (let i = 0; i < shape.length; i++) {
            if (!shape[i]) continue;
            const n = tones[shape[i] - 20];
            im.data[4 * i] = n >> 16; im.data[4 * i + 1] = n >> 8 & 255;
            im.data[4 * i + 2] = n & 255; im.data[4 * i + 3] = 255;
          }
          g.putImageData(im, 0, 0); last = ink;
        }
        const left = -round(((E.time * speed + pan) % width) * sc);
        const top = round((offset - 43 - E.wv.mist * 11 + 49 * (1 - E.wv.bank)) * sc);
        ctx.drawImage(canvas, left, top, width * sc, height * sc);
        if (left + width * sc < ctx.canvas.width) ctx.drawImage(canvas, left + width * sc, top, width * sc, height * sc);
      };
    }
    const high = clouds(level, 60, 1.4), low = clouds(level + 53, 12, 3.2);
    // A scalloped cornice breaks away into a steep blue-black crag.
    const ground = u => round(base - 6 + max(0, x - u - 74) * .52 - max(0, u - x - 50) * .22 + (fbm(u / 56, 61, 3) - .5) * 12);
    for (let u = 0; u < pass.w; u++) {
      const top = ground(u);
      for (let y = top; y < H; y++) {
        const d = y - top, snow = fbm(u / 45, y / 8, 3);
        const cut = x - 114 - .82 * d + 21 * (vn(y / 18, 5) - .5);
        const rock = vn((u + y * .37) / 13, y / 36);
        let c = d < 3 ? 82 : snow > .7 ? 82 : snow > .53 ? 81 : snow > .33 ? 80 : 79;
        if (u < cut && d > 6 + snow * 9) c = rock < .28 ? 53 : rock < .55 ? 58 : rock < .75 ? 59 : 60;
        dot(pass, u, y, c);
      }
    }
    // The stairway grows broader and turns towards the viewer.
    for (let i = 0; i < 28; i++) {
      const v = i / 27, y = base + round(145 * v ** 1.42);
      const a = x + round(22 * sin(v * 6) - v * 133), r = 13 + round(39 * v);
      box(pass, a - r, y, r * 2, 3 + round(v * 6), 60);
      for (let k = 0; k < 4; k++) dot(pass, a + rand(-r, r), y + 3 + round(v * 5), 58);
      box(pass, a - r, y, r * 2, 1 + round(v * 4), 80);
      const drift = rand(5, 16);
      box(pass, a - r, y, drift, 2 + round(v * 5), 81);
      span(pass, a - r, a - r + drift + 4, y, 82);
      span(pass, a + r - rand(2, 14), a + r, y + 1, 81);
    }
    for (let i = 0; i < 27; i++) {
      const a = x + rand(-144, 212), y = ground(a) + rand(4, 67);
      if (abs(a - x + (y - base) * 1.25) < 50) continue;
      stone(pass, a, y, rand(2, 12), rand(3, 8));
    }
    // Whitewashed battered walls on a stepped stone base. Two overhanging
    // roofs, vermilion beams, a brass finial, and a recessed butter lamp.
    for (let j = 0; j < 4; j++) {
      box(pass, x - 43 + j * 3, base - 3 * j, 87 - j * 6, 4, 58);
      span(pass, x - 43 + j * 3, x + 43 - j * 3, base - 3 * j, 81);
    }
    for (let i = 0; i < 41; i++) {
      const w = 31 - round(i / 12), y = base - 10 - i;
      span(pass, x - w, x + w, y, 80);
      span(pass, x - w, x + w - 15, y, i > 33 ? 79 : 82);
      if (i % 6 === 1) span(pass, x - w + 2, x - w + rand(3, 9), y, 81);
    }
    box(pass, x - 16, base - 40, 24, 31, 68);
    box(pass, x - 13, base - 37, 18, 28, 37);
    for (const dx of [-26, -17, 7, 15, 25]) {
      box(pass, x + dx, base - 47, 4, 37, 68);
      box(pass, x + dx, base - 46, 2, 35, 70);
      box(pass, x + dx - 1, base - 42, 6, 3, 71);
    }
    box(pass, x - 30, base - 47, 60, 6, 69);
    for (let a = -27; a <= 29; a += 5) box(pass, x + a, base - 46, 2, 3, 71);
    box(pass, x - 11, base - 15, 14, 6, 69);
    box(pass, x - 9, base - 17, 10, 3, 71);
    box(pass, x - 6, base - 22, 4, 5, 72); dot(pass, x - 5, base - 23, 72);
    function roof(y, w, h) {
      for (let i = -w; i <= w; i++) {
        const u = abs(i) / w, tip = round(7 * u ** 6);
        const top = round(y - h * (1 - u) ** 1.6) - tip;
        box(pass, x + i, top, 1, y - top + 6 - tip, 53);
        box(pass, x + i, top, 1, 3, i < 0 ? 82 : 81);
        dot(pass, x + i, y + 2 - tip, 71);
        if (i % 5 === 0) box(pass, x + i, y + 4 - tip, 2, 4, 69);
      }
    }
    roof(base - 52, 44, 19);
    box(pass, x - 15, base - 78, 31, 19, 68);
    for (let dx = -12; dx < 15; dx += 6) box(pass, x + dx, base - 73, 3, 9, 71);
    roof(base - 79, 25, 15);
    box(pass, x - 1, base - 113, 3, 21, 26);
    for (let j = 0; j < 4; j++) {
      span(pass, x - 7 + j, x + 7 - j, base - 94 - j * 4, 71);
      span(pass, x - 6 + j, x + 5 - j, base - 95 - j * 4, 26);
    }
    dot(pass, x, base - 114, 72);
    for (const a of [x - 95, x - 58, x + 72, x + 101]) cairn(pass, a, ground(a) + 8, rand(11, 24));
    // Individual flag tops follow the sag of the line. Each cloth wave
    // travels from its stitched edge to its loose hem.
    const flags = [];
    function cord(l, a, b, sag, count, w, h) {
      const [ax, ay] = a, [bx, by] = b;
      const height = u => ay + (by - ay) * u + 4 * sag * u * (1 - u);
      for (let i = ax; i < bx; i++) line(l, i, height((i - ax) / (bx - ax)), i + 1, height((i + 1 - ax) / (bx - ax)), 24);
      for (let i = 0; i < count; i++) {
        const q = (i + .5) / count;
        // Sew the center of each flag into the cord, even on steep lines.
        const anchor = round(ax + q * (bx - ax));
        const attach = round(height((anchor - ax) / (bx - ax)));
        flags.push({ l, x: anchor - round(w / 2), y: attach, w, h, phase: q * 17 + R(), color: 27 + i % 5 });
      }
    }
    const a = x - 122, b = x + 141;
    for (const [u, y] of [[a, 154], [b, 111]]) {
      box(pass, u, y, 3, ground(u) + 4 - y, 24); box(pass, u - 1, y - 3, 5, 4, 26);
    }
    cord(pass, [a, 157], [x - 39, base - 54], 21, 10, 6, 9);
    cord(pass, [x + 39, base - 54], [b, 115], 25, 13, 6, 10);
    cord(pass, [b, 118], [pass.w, 146], 13, 8, 7, 10);
    for (let u = 0; u < front.w; u++) {
      const y = round(386 - max(0, 252 - u, u - 434) * .41 + 8 * vn(u / 30, 8));
      box(front, u, y, 1, H - y, 79); box(front, u, y, 1, 7, 81);
    }
    stone(front, 38, 341, 63, 41); stone(front, 163, 355, 39, 21);
    stone(front, 614, 347, 78, 35); cairn(front, 568, 345, 41);
    box(front, 81, 154, 6, 169, 24); box(front, 81, 154, 2, 161, 25);
    box(front, 79, 149, 10, 6, 26);
    cord(front, [-25, 82], [83, 157], 31, 7, 12, 18);
    cord(front, [83, 160], [225, 362], 21, 13, 9, 15);
    function paint(g, sc, E, layer, pan, ink) {
      if (layer === 1) return high(g, sc, E, pan, ink);
      if (layer === 2) return low(g, sc, E, pan, ink);
      if (layer < 3) return;
      const wind = .28 + E.wv.wind / 68;
      for (const f of flags) {
        if (f.l !== (layer === 3 ? pass : front)) continue;
        for (let j = 0; j < f.h; j++) {
          const t = j / f.h, phase = E.time * (2.5 + wind * 3) - f.phase - t * 4;
          const left = round((f.x - pan + wind * t * (f.h * .56 + 3 * sin(phase))) * sc);
          g.fillStyle = ink[cos(phase) < -.25 ? f.color + 5 : f.color];
          g.fillRect(left, (f.y + j) * sc, (f.w - (j === f.h - 1 ? 1 : 0)) * sc, sc);
        }
      }
    }
    return {
      layers: [far, ridge, spur, pass, front].map((L, i) => ({ L, f: L.f, fog: [.77, .58, .42, .1, .02][i] })),
      mist: { layer: 2, y0: 158, h: 94, center: 204 },
      horizon: 98, art: { colors, sky, paint },
      lights: [{ layer: 3, x: x - 4, y: base - 20, r: 24, kind: 'fire' }],
      smoke: [{ layer: 3, x: x - 4, y: base - 23, r: .65, every: .33, dense: .48, rise: 8, life: 2.5 }],
    };
  },
});
