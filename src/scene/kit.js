// Shared 320x180 pixel-art craft toolkit for authored TARS dioramas.
// Every primitive operates on integer pixel coordinates with crisp edges,
// Bayer ordered dithering, multi-tone shading, and warm radial light pools.

export const DW = 320;
export const DH = 180;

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
 * Bake a 3-stop Bayer-dithered nocturnal sky into an offscreen 320x180 canvas.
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
  const steps = 14;

  for (let y = 0; y < h; y++) {
    const t = Math.min(1, y / Math.max(1, horizonY));
    const cA = t < 0.55 ? top : mid;
    const cB = t < 0.55 ? mid : hor;
    const localT = t < 0.55 ? t / 0.55 : (t - 0.55) / 0.45;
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
 * Draw a soft dithered radial light pool (for streetlamps, moon halo, cafes).
 */
export function drawDitheredGlow(ctx, cx, cy, radius, rgb, maxAlpha = 0.28) {
  const x0 = Math.max(0, Math.floor(cx - radius));
  const x1 = Math.min(DW - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const y1 = Math.min(DH - 1, Math.ceil(cy + radius));
  const r2 = radius * radius;

  for (let y = y0; y <= y1; y++) {
    const dy = y - cy;
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r2) continue;
      const falloff = 1 - Math.sqrt(d2) / radius;
      const a = falloff * falloff;
      if (a > BAYER4[y & 3][x & 3] * 0.85) {
        ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(a * maxAlpha).toFixed(3)})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

/**
 * Draw a crisp pixel crescent or full moon with soft dithered halo.
 */
export function drawPixelMoon(ctx, mx, my, r = 6, crescent = true) {
  drawDitheredGlow(ctx, mx, my, r * 3.2, [225, 232, 255], 0.16);
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      if (crescent) {
        const cx = dx + 2.6;
        const cy = dy + 1.2;
        if (cx * cx + cy * cy <= (r - 0.8) * (r - 0.8)) continue;
      }
      ctx.fillStyle = dx + dy < -1 ? "#fff9e2" : "#efe0b4";
      ctx.fillRect(mx + dx, my + dy, 1, 1);
    }
  }
}

/**
 * Draw moonlit rim-lit nocturnal cloud strips.
 */
export function drawRimCloud(ctx, x, y, w, h, darkCol = "#131c38", midCol = "#1e2b50", rimCol = "#334776") {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = Math.round(h);
  // Base dark belly
  px(ctx, ix, iy + 2, iw, Math.max(2, ih - 2), darkCol);
  px(ctx, ix + 3, iy + 1, iw - 6, ih - 1, midCol);
  // Upper puffs
  px(ctx, ix + Math.floor(iw * 0.18), iy, Math.floor(iw * 0.34), 2, midCol);
  px(ctx, ix + Math.floor(iw * 0.48), iy - 1, Math.floor(iw * 0.28), 3, midCol);
  // Moonlit top rim highlight
  px(ctx, ix + Math.floor(iw * 0.2), iy, Math.floor(iw * 0.3), 1, rimCol);
  px(ctx, ix + Math.floor(iw * 0.5), iy - 1, Math.floor(iw * 0.24), 1, rimCol);
  px(ctx, ix + 5, iy + 1, Math.floor(iw * 0.15), 1, rimCol);
}

/**
 * Draw a textured brick/stone/slate facade rectangle with subtle courses,
 * side shading, and optional cornice trim.
 */
export function drawTexturedFacade(ctx, x, y, w, h, baseHex, { brick = true, trim = "#c7c2b8" } = {}) {
  px(ctx, x, y, w, h, baseHex);
  const dark = shadeHex(baseHex, 0.78);
  const light = shadeHex(baseHex, 1.15);
  // Subtle brick/stone courses
  if (brick) {
    ctx.fillStyle = dark;
    for (let row = 2; row < h; row += 3) {
      const off = (row & 1) * 2;
      for (let col = off; col < w - 1; col += 4) {
        ctx.fillRect(x + col, y + row, 2, 1);
      }
    }
    ctx.fillStyle = light;
    for (let row = 1; row < h; row += 6) {
      for (let col = 1; col < w - 2; col += 5) {
        ctx.fillRect(x + col, y + row, 1, 1);
      }
    }
  }
  // Right-edge shadow & left-edge subtle catchlight
  px(ctx, x + w - 1, y, 1, h, shadeHex(baseHex, 0.65));
  px(ctx, x, y, 1, h, shadeHex(baseHex, 1.08));
  if (trim) {
    px(ctx, x, y, w, 1, trim);
  }
}

/**
 * Draw a multi-pane pixel window (typically 4x7 or 5x8) with crisp white/cream
 * frame, dark or warm-lit interior gradient, mullions, and optional curtains/flowerbox.
 */
export function drawDetailedWindow(
  ctx,
  x,
  y,
  w,
  h,
  {
    lit = false,
    warmth = "amber", // "amber" | "cream" | "peach" | "cool"
    frame = "#cbc6bc",
    curtains = false,
    flowers = false,
  } = {},
) {
  // Outer frame
  px(ctx, x, y, w, h, frame);
  const iw = w - 2;
  const ih = h - 2;
  if (iw <= 0 || ih <= 0) return;

  if (!lit) {
    px(ctx, x + 1, y + 1, iw, ih, "#141a2b");
    px(ctx, x + 1, y + 1, iw, 2, "#1c253d");
    // Subtle dark mullion cross
    if (iw >= 3) px(ctx, x + 1 + Math.floor(iw / 2), y + 1, 1, ih, "#2d3448");
    if (ih >= 4) px(ctx, x + 1, y + 1 + Math.floor(ih / 2), iw, 1, "#2d3448");
  } else {
    const palettes = {
      amber: ["#ffea9e", "#ffc864", "#d98836"],
      cream: ["#fff6d4", "#ffe099", "#cfa45e"],
      peach: ["#ffd6a8", "#f29c6b", "#b85d44"],
      cool: ["#d6f0ff", "#8cc9eb", "#4c7fa6"],
    };
    const [topC, midC, botC] = palettes[warmth] || palettes.amber;
    px(ctx, x + 1, y + 1, iw, ih, midC);
    px(ctx, x + 1, y + 1, iw, Math.max(1, Math.floor(ih * 0.35)), topC);
    px(ctx, x + 1, y + ih, iw, 1, botC);

    if (curtains && iw >= 3) {
      px(ctx, x + 1, y + 1, 1, ih - 1, "#8c4a38");
      px(ctx, x + iw, y + 1, 1, ih - 1, "#8c4a38");
    }
    // Mullion bar
    if (ih >= 4) px(ctx, x + 1, y + 1 + Math.floor(ih / 2), iw, 1, "rgba(45,32,24,0.45)");
  }

  // Sill & optional tiny window flowerbox
  px(ctx, x, y + h, w, 1, "#9c978d");
  if (flowers && w >= 4) {
    px(ctx, x + 1, y + h - 1, w - 2, 1, "#2d6138");
    px(ctx, x + 1, y + h - 2, 1, 1, "#e86868");
    px(ctx, x + w - 2, y + h - 2, 1, 1, "#f2c95c");
  }
}

/**
 * Draw a lush multi-tone pixel tree whose lower canopy is warmly lit by
 * nearby streetlamps (signature nocturnal pixel-art look).
 */
export function drawPixelTree(ctx, cx, baseY, radius, seed = 1, lampLit = true) {
  const rng = mulberry32(seed);
  // Trunk
  px(ctx, cx - 1, baseY - Math.floor(radius * 0.8), 3, Math.floor(radius * 0.8), "#221a18");
  px(ctx, cx, baseY - Math.floor(radius * 0.8), 1, Math.floor(radius * 0.8), "#3a2c26");

  // Clustered leaf puffs
  const cy = baseY - Math.floor(radius * 1.15);
  const puffs = [
    [0, 0, radius],
    [-radius * 0.65, 2, radius * 0.72],
    [radius * 0.65, 2, radius * 0.72],
    [-radius * 0.35, -radius * 0.55, radius * 0.68],
    [radius * 0.35, -radius * 0.5, radius * 0.66],
  ];

  for (const [ox, oy, r] of puffs) {
    const px0 = Math.round(cx + ox);
    const py0 = Math.round(cy + oy);
    const ri = Math.round(r);
    for (let dy = -ri; dy <= ri; dy++) {
      for (let dx = -ri; dx <= ri; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 > ri * ri) continue;
        // Organic dappled pixel edge
        if (d2 > (ri - 1.4) * (ri - 1.4) && rng() < 0.42) continue;
        const relY = (py0 + dy - (cy - radius)) / (radius * 2.1);
        let col = "#0d1f1d";
        if (relY > 0.72 && lampLit) {
          col = rng() > 0.4 ? "#6b8744" : "#4a6b39";
        } else if (relY > 0.45) {
          col = rng() > 0.45 ? "#264731" : "#183326";
        } else {
          col = rng() > 0.65 ? "#193327" : "#0e201d";
        }
        ctx.fillStyle = col;
        ctx.fillRect(px0 + dx, py0 + dy, 1, 1);
      }
    }
  }
}

/**
 * Draw a vintage canal streetlamp with warm glowing globe & dithered light pool.
 */
export function drawStreetlamp(ctx, x, baseY, height = 14) {
  px(ctx, x, baseY - height, 1, height, "#1c1f2b");
  px(ctx, x - 1, baseY - 2, 3, 2, "#161924");
  // Lantern head
  px(ctx, x - 1, baseY - height - 2, 3, 3, "#ffe494");
  px(ctx, x, baseY - height - 1, 1, 1, "#fffbe6");
  px(ctx, x - 1, baseY - height - 3, 3, 1, "#1c1f2b");
  drawDitheredGlow(ctx, x, baseY - height - 1, 14, [255, 215, 130], 0.28);
}

/**
 * Render crisp 3x5 pixel uppercase letters (for CAFE / PUB / BAR signs).
 */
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
  J: ["001", "001", "001", "101", "010"],
  K: ["101", "101", "110", "101", "101"],
  L: ["100", "100", "100", "100", "111"],
  M: ["101", "111", "101", "101", "101"],
  N: ["110", "101", "101", "101", "101"],
  O: ["010", "101", "101", "101", "010"],
  P: ["110", "101", "110", "100", "100"],
  R: ["110", "101", "110", "101", "101"],
  S: ["011", "100", "010", "001", "110"],
  T: ["111", "010", "010", "010", "010"],
  U: ["101", "101", "101", "101", "111"],
  V: ["101", "101", "101", "101", "010"],
  W: ["101", "101", "101", "111", "101"],
  Y: ["101", "101", "010", "010", "010"],
};

export function drawPixelText(ctx, text, x, y, color = "#ffdf88") {
  ctx.fillStyle = color;
  let cx = Math.round(x);
  const cy = Math.round(y);
  for (const ch of text.toUpperCase()) {
    const g = FONT3X5[ch];
    if (!g) {
      cx += 2;
      continue;
    }
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (g[r][c] === "1") ctx.fillRect(cx + c, cy + r, 1, 1);
      }
    }
    cx += 4;
  }
}
