// Shared 480x270 pixel-art craft toolkit for authored TARS dioramas.
// 480x270 is an exact 4x integer scale on 1080p — fine enough for delicate
// window mullions, clock hands, brickwork, and foliage while preserving crisp
// nocturnal pixel-art charm, paired with velvety radial lighting bloom.

export const DW = 480;
export const DH = 270;

export const BAYER4 = [
  [0 / 16, 8 / 16, 2 / 16, 10 / 16],
  [12 / 16, 4 / 16, 14 / 16, 6 / 16],
  [3 / 16, 11 / 16, 1 / 16, 9 / 16],
  [15 / 16, 7 / 16, 13 / 16, 5 / 16],
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function parseHex(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

export function shadeHex(hex, factor) {
  const [r, g, b] = parseHex(hex);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r * factor)},${clamp(g * factor)},${clamp(b * factor)})`;
}

export function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Bake a velvety 3-stop Bayer-dithered nocturnal sky at 480x270.
 */
export function bakeDitheredSky(w, h, horizonY, topHex, midHex, horHex) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { alpha: false });
  const img = ctx.createImageData(w, h);
  const data = img.data;
  const top = parseHex(topHex);
  const mid = parseHex(midHex);
  const hor = parseHex(horHex);
  const steps = 22;

  for (let y = 0; y < h; y++) {
    const t = Math.min(1, y / Math.max(1, horizonY));
    const cA = t < 0.52 ? top : mid;
    const cB = t < 0.52 ? mid : hor;
    const localT = t < 0.52 ? t / 0.52 : (t - 0.52) / 0.48;
    const scaled = localT * steps;
    const band = Math.floor(scaled);
    const frac = scaled - band;

    for (let x = 0; x < w; x++) {
      const q = Math.min(steps, band + (frac > BAYER4[y & 3][x & 3] ? 1 : 0)) / steps;
      const rgb = mixRgb(cA, cB, q);
      const i = (y * w + x) * 4;
      data[i] = rgb[0];
      data[i + 1] = rgb[1];
      data[i + 2] = rgb[2];
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/**
 * Velvety multi-stop radial bloom for streetlamps, cafes, moon, and lanterns.
 */
export function drawSoftGlow(ctx, cx, cy, radius, rgb, maxAlpha = 0.32) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${maxAlpha})`);
  g.addColorStop(0.35, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(maxAlpha * 0.48).toFixed(3)})`);
  g.addColorStop(0.72, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(maxAlpha * 0.14).toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(Math.floor(cx - radius), Math.floor(cy - radius), Math.ceil(radius * 2), Math.ceil(radius * 2));
}

/**
 * Draw a crisp pixel crescent or full moon with soft atmospheric halo.
 */
export function drawPixelMoon(ctx, mx, my, r = 9, crescent = true) {
  drawSoftGlow(ctx, mx, my, r * 3.6, [220, 230, 255], 0.16);
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      if (crescent) {
        const cx = dx + r * 0.45;
        const cy = dy + r * 0.18;
        if (cx * cx + cy * cy <= (r - 1.1) * (r - 1.1)) continue;
      }
      ctx.fillStyle = dx + dy < -2 ? "#fffbe8" : "#efe2b8";
      ctx.fillRect(mx + dx, my + dy, 1, 1);
    }
  }
}

/**
 * Draw delicate moonlit rim-lit nocturnal clouds.
 */
export function drawRimCloud(ctx, x, y, w, h, darkCol = "#121a35", midCol = "#1d294d", rimCol = "#364c7d") {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = Math.round(h);
  px(ctx, ix + 4, iy + 3, iw - 8, Math.max(2, ih - 2), darkCol);
  px(ctx, ix + 1, iy + 2, iw - 2, Math.max(2, ih - 2), midCol);
  px(ctx, ix + Math.floor(iw * 0.16), iy, Math.floor(iw * 0.34), 3, midCol);
  px(ctx, ix + Math.floor(iw * 0.46), iy - 1, Math.floor(iw * 0.30), 3, midCol);
  // Subtle moonlit top rim highlight
  px(ctx, ix + Math.floor(iw * 0.18), iy, Math.floor(iw * 0.30), 1, rimCol);
  px(ctx, ix + Math.floor(iw * 0.48), iy - 1, Math.floor(iw * 0.25), 1, rimCol);
  px(ctx, ix + 6, iy + 2, Math.floor(iw * 0.14), 1, rimCol);
}

/**
 * Draw a finely textured brick/stone/slate facade at 480x270.
 */
export function drawTexturedFacade(ctx, x, y, w, h, baseHex, { brick = true, trim = "#c7c2b8" } = {}) {
  px(ctx, x, y, w, h, baseHex);
  const dark = shadeHex(baseHex, 0.80);
  const light = shadeHex(baseHex, 1.13);
  if (brick) {
    ctx.fillStyle = dark;
    for (let row = 2; row < h; row += 3) {
      const off = (row & 1) * 2;
      for (let col = off; col < w - 1; col += 5) {
        ctx.fillRect(x + col, y + row, 3, 1);
      }
    }
    ctx.fillStyle = light;
    for (let row = 1; row < h; row += 6) {
      for (let col = 2; col < w - 2; col += 7) {
        ctx.fillRect(x + col, y + row, 2, 1);
      }
    }
  }
  // Subtle vertical edge depth
  px(ctx, x + w - 1, y, 1, h, shadeHex(baseHex, 0.62));
  px(ctx, x + w - 2, y, 1, h, shadeHex(baseHex, 0.82));
  px(ctx, x, y, 1, h, shadeHex(baseHex, 1.07));
  if (trim) {
    px(ctx, x, y, w, 1, trim);
  }
}

/**
 * Draw a delicate multi-pane pixel window (typically 6x10 or 7x11 at 480x270)
 * with subtle mullions, restrained nocturnal warmth, curtains, and flowerboxes.
 */
export function drawDetailedWindow(
  ctx,
  x,
  y,
  w,
  h,
  {
    lit = false,
    warmth = "amber", // "amber" | "dim" | "cream" | "peach" | "cool"
    frame = "#bdb8ae",
    curtains = false,
    flowers = false,
  } = {},
) {
  // Fine 1px frame
  px(ctx, x, y, w, h, frame);
  const iw = w - 2;
  const ih = h - 2;
  if (iw <= 0 || ih <= 0) return;

  if (!lit) {
    px(ctx, x + 1, y + 1, iw, ih, "#121726");
    px(ctx, x + 1, y + 1, iw, Math.max(1, Math.floor(ih * 0.32)), "#1a2238");
    // Fine dark mullion cross
    if (iw >= 3) px(ctx, x + 1 + Math.floor(iw / 2), y + 1, 1, ih, "#2a3145");
    if (ih >= 5) px(ctx, x + 1, y + 1 + Math.floor(ih / 2), iw, 1, "#2a3145");
  } else {
    const palettes = {
      amber: ["#fce29a", "#ebb454", "#b8722c"],
      dim: ["#c7a66d", "#967242", "#634627"],
      cream: ["#fcf0ca", "#e6c47e", "#ad864c"],
      peach: ["#f5c498", "#d9895b", "#994e38"],
      cool: ["#badcf0", "#76a8c7", "#436b8c"],
    };
    const [topC, midC, botC] = palettes[warmth] || palettes.amber;
    px(ctx, x + 1, y + 1, iw, ih, midC);
    px(ctx, x + 1, y + 1, iw, Math.max(1, Math.floor(ih * 0.35)), topC);
    px(ctx, x + 1, y + ih, iw, 1, botC);

    if (curtains && iw >= 4) {
      px(ctx, x + 1, y + 1, 1, ih - 1, "#7a4030");
      px(ctx, x + iw, y + 1, 1, ih - 1, "#7a4030");
    }
    if (iw >= 4) px(ctx, x + 1 + Math.floor(iw / 2), y + 1, 1, ih, "rgba(40,28,22,0.36)");
    if (ih >= 5) px(ctx, x + 1, y + 1 + Math.floor(ih / 2), iw, 1, "rgba(40,28,22,0.42)");
  }

  // Subtle sill
  px(ctx, x, y + h, w, 1, "#8c877e");
  if (flowers && w >= 5) {
    px(ctx, x + 1, y + h - 1, w - 2, 1, "#285932");
    px(ctx, x + 1, y + h - 2, 1, 1, "#d95d5d");
    px(ctx, x + w - 2, y + h - 2, 1, 1, "#e8be50");
  }
}

/**
 * Draw a refined multi-tone pixel tree with delicate dappled foliage and
 * warm streetlamp under-glow.
 */
export function drawPixelTree(ctx, cx, baseY, radius, seed = 1, lampLit = true) {
  const rng = mulberry32(seed);
  const trunkH = Math.floor(radius * 0.85);
  px(ctx, cx - 2, baseY - trunkH, 4, trunkH, "#1c1614");
  px(ctx, cx - 1, baseY - trunkH, 1, trunkH, "#30241f");

  const cy = baseY - Math.floor(radius * 1.15);
  const puffs = [
    [0, 0, radius],
    [-radius * 0.68, 3, radius * 0.72],
    [radius * 0.68, 3, radius * 0.72],
    [-radius * 0.35, -radius * 0.55, radius * 0.68],
    [radius * 0.35, -radius * 0.5, radius * 0.66],
    [0, -radius * 0.7, radius * 0.55],
  ];

  for (const [ox, oy, r] of puffs) {
    const px0 = Math.round(cx + ox);
    const py0 = Math.round(cy + oy);
    const ri = Math.round(r);
    for (let dy = -ri; dy <= ri; dy++) {
      for (let dx = -ri; dx <= ri; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 > ri * ri) continue;
        if (d2 > (ri - 1.8) * (ri - 1.8) && rng() < 0.48) continue;
        const relY = (py0 + dy - (cy - radius)) / (radius * 2.15);
        let col = "#0c1b19";
        if (relY > 0.72 && lampLit) {
          col = rng() > 0.38 ? "#6c8a47" : "#4b6c39";
        } else if (relY > 0.48) {
          col = rng() > 0.45 ? "#264630" : "#183024";
        } else {
          col = rng() > 0.68 ? "#193226" : "#0c1c1a";
        }
        ctx.fillStyle = col;
        ctx.fillRect(px0 + dx, py0 + dy, 1, 1);
      }
    }
  }
}

/**
 * Draw a vintage canal streetlamp with velvety warm golden radial bloom.
 */
export function drawStreetlamp(ctx, x, baseY, height = 22) {
  px(ctx, x, baseY - height, 2, height, "#191c26");
  px(ctx, x - 1, baseY - 3, 4, 3, "#141720");
  // Lantern head
  px(ctx, x - 1, baseY - height - 3, 4, 4, "#ffe69e");
  px(ctx, x, baseY - height - 2, 2, 2, "#fffdf0");
  px(ctx, x - 2, baseY - height - 4, 6, 1, "#181b24");
  drawSoftGlow(ctx, x + 1, baseY - height - 1, 28, [255, 212, 125], 0.32);
}

const FONT3X5 = {
  A: ["010", "101", "111", "101", "101"],
  B: ["110", "101", "110", "101", "110"],
  C: ["011", "100", "100", "100", "011"],
  D: ["110", "101", "101", "101", "110"],
  E: ["111", "100", "110", "100", "111"],
  F: ["111", "100", "110", "100", "100"],
  G: ["011", "100", "101", "101", "011"],
  H: ["101", "101", "111", "101", "101"],
  I: ["111", "010", "010", "010", "111"],
  L: ["100", "100", "100", "100", "111"],
  M: ["101", "111", "101", "101", "101"],
  N: ["110", "101", "101", "101", "101"],
  O: ["010", "101", "101", "101", "010"],
  P: ["110", "101", "110", "100", "100"],
  R: ["110", "101", "110", "101", "101"],
  S: ["011", "100", "010", "001", "110"],
  T: ["111", "010", "010", "010", "010"],
  U: ["101", "101", "101", "101", "111"],
};

export function drawPixelText(ctx, text, x, y, color = "#ffe48a", scale = 1) {
  ctx.fillStyle = color;
  let cx = Math.round(x);
  const cy = Math.round(y);
  for (const ch of text.toUpperCase()) {
    const g = FONT3X5[ch];
    if (!g) {
      cx += 2 * scale;
      continue;
    }
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (g[r][c] === "1") ctx.fillRect(cx + c * scale, cy + r * scale, scale, scale);
      }
    }
    cx += 4 * scale;
  }
}
