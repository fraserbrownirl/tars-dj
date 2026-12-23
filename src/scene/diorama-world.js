// World-class 480x270 composable diorama engine for ALL cities + QVAC-dreamed
// SceneSpecs. Replaces the old flat-box v1 skyline with textured architecture,
// regional foreground storytelling, velvety radial bloom, iconic landmarks,
// and liquid-glass water/wet-street reflections.

import {
  DW,
  DH,
  mulberry32,
  parseHex,
  mixRgb,
  shadeHex,
  px,
  bakeDitheredSky,
  drawSoftGlow,
  drawPixelMoon,
  drawRimCloud,
  drawTexturedFacade,
  drawDetailedWindow,
  drawPixelTree,
  drawStreetlamp,
  drawPixelText,
} from "./kit.js";
import { normalizeSceneSpec } from "./spec.js";

// Regional architectural wall color palettes (rich muted nocturnal materials, never flat black)
const ARCH_WALLS = {
  european: ["#69372e", "#5a5652", "#755a40", "#3a4254", "#66463a", "#2b3e38", "#704d3e"],
  "neon-metro": ["#262a42", "#1e2238", "#302848", "#232d45", "#2b2540", "#1c243a"],
  metropolis: ["#31374c", "#262b3e", "#3d3b4a", "#2a3348", "#3a3f54", "#222738"],
  coastal: ["#6e4b42", "#7a6148", "#4d566b", "#75444a", "#5c635c", "#3a455c"],
  tropical: ["#6e4848", "#7d6044", "#3d5e58", "#73424c", "#54635c", "#444c64"],
  "historic-asia": ["#4a322c", "#3a2826", "#593e32", "#2d2428", "#614232", "#3e2c2a"],
  desert: ["#7d5940", "#8a6748", "#6b4838", "#755240", "#614438", "#82614a"],
  nordic: ["#6b332e", "#7a5e36", "#2e4659", "#2a4a3f", "#5e3d36", "#3d485c"],
};

function drawPalmTree(ctx, cx, baseY, height, sway, lean = 1) {
  // Curved trunk
  let tx = cx;
  let ty = baseY;
  for (let i = 0; i < height; i++) {
    const f = i / height;
    tx = cx + Math.round(lean * f * f * 12 + sway * f * 2);
    ty = baseY - i;
    px(ctx, tx, ty, i < height * 0.4 ? 3 : 2, 1, i % 4 === 0 ? "#2c2020" : "#18141c");
  }
  // 6 arching palm fronds
  const fronds = [
    [-1, -0.3, 18], [-0.8, -0.75, 16], [-0.2, -0.95, 14],
    [0.3, -0.9, 14], [0.85, -0.65, 17], [1.0, -0.2, 18],
  ];
  for (const [dx, dy, len] of fronds) {
    for (let k = 0; k < len; k++) {
      const f = k / len;
      const fx = Math.round(tx + dx * k + sway * f * 1.5);
      const fy = Math.round(ty + dy * k + f * f * 9);
      px(ctx, fx, fy, 2, 2, f < 0.5 ? "#132924" : "#0b1a1c");
      if (k % 3 === 0) px(ctx, fx, fy + 2, 1, 3, "#0d1f1e");
    }
  }
}

function drawHeroLandmark(ctx, s, lx, baseY, t) {
  const lm = s.landmark;
  if (lm === "none") return;
  const warm = s.palette.windowWarm;
  const acc = s.palette.accent;
  const acc2 = s.palette.accent2;

  if (lm === "eiffel") {
    const h = 148;
    // Sparkling golden-lit Eiffel lattice
    for (let i = 0; i < h; i++) {
      const f = i / h;
      const half = Math.max(1, Math.round(1 + Math.pow(f, 2.2) * 26));
      px(ctx, lx - half, baseY - h + i, half * 2, 1, i % 3 === 0 ? "#c99848" : "#876332");
      if (half > 5 && i % 4 === 0) {
        px(ctx, lx - half + 3, baseY - h + i, Math.max(1, half * 2 - 6), 1, "#2a2034");
      }
    }
    px(ctx, lx - 10, baseY - 22, 20, 22, s.sky.horizon);
    px(ctx, lx - 13, baseY - 62, 26, 3, "#f7cf74");
    px(ctx, lx - 8, baseY - 96, 16, 3, "#f7cf74");
    px(ctx, lx - 2, baseY - h - 4, 4, 4, "#fff6cc");
    drawSoftGlow(ctx, lx, baseY - h * 0.45, 58, [255, 204, 110], 0.24);
  } else if (lm === "ferris") {
    // Glowing London Eye / Osaka Ferris Wheel
    const cy = baseY - 78;
    const r = 48;
    px(ctx, lx - 3, cy, 6, 78, "#2a2e42");
    for (let a = 0; a < 48; a++) {
      const ang = (a / 48) * Math.PI * 2 + t * 0.08;
      const rx = Math.round(lx + Math.cos(ang) * r);
      const ry = Math.round(cy + Math.sin(ang) * r);
      px(ctx, rx - 1, ry - 1, 2, 2, acc);
      if (a % 3 === 0) {
        px(ctx, rx - 1, ry - 1, 3, 3, "#fff0d4");
        // Spokes
        for (let k = 4; k < r; k += 5) {
          px(ctx, Math.round(lx + Math.cos(ang) * k), Math.round(cy + Math.sin(ang) * k), 1, 1, "rgba(210,200,225,0.28)");
        }
      }
    }
    drawSoftGlow(ctx, lx, cy, 56, parseHex(acc), 0.18);
  } else if (lm === "tower" || lm === "cn-tower") {
    const h = lm === "cn-tower" ? 164 : 158;
    const isTokyo = s.id === "tokyo" || s.archetype === "neon-metro";
    if (isTokyo && lm === "tower") {
      // Red-and-white glowing Tokyo Tower lattice
      for (let i = 0; i < h; i++) {
        const f = i / h;
        const half = Math.max(1, Math.round(1 + Math.pow(f, 2.1) * 24));
        const band = Math.floor(f * 7) % 2 === 0 ? "#e04638" : "#f0ece4";
        px(ctx, lx - half, baseY - h + i, half * 2, 1, band);
      }
      px(ctx, lx - 12, baseY - 94, 24, 7, "#ffe8a4");
      drawSoftGlow(ctx, lx, baseY - 88, 56, [255, 95, 70], 0.28);
    } else {
      px(ctx, lx - 4, baseY - h + 36, 8, h - 36, "#3a425a");
      px(ctx, lx - 2, baseY - h, 4, 36, "#4d5672");
      px(ctx, lx - 16, baseY - h + 38, 32, 8, "#4c546e");
      px(ctx, lx - 14, baseY - h + 41, 28, 3, acc);
      drawSoftGlow(ctx, lx, baseY - h + 42, 34, parseHex(acc), 0.26);
    }
  } else if (lm === "pagoda") {
    // 5-tiered illuminated Japanese pagoda
    for (let i = 0; i < 5; i++) {
      const tw = 46 - i * 6;
      const ty = baseY - 22 - i * 22;
      px(ctx, lx - Math.floor(tw / 2), ty, tw, 18, "#422726");
      // Curved eaves
      px(ctx, lx - Math.floor(tw / 2) - 6, ty, tw + 12, 4, "#241d26");
      px(ctx, lx - Math.floor(tw / 2) - 8, ty - 1, 4, 2, "#241d26");
      px(ctx, lx + Math.floor(tw / 2) + 4, ty - 1, 4, 2, "#241d26");
      // Warm shoji glow under eaves
      px(ctx, lx - Math.floor(tw / 2) + 4, ty + 7, tw - 8, 5, "#ffcf70");
    }
    px(ctx, lx - 1, baseY - 148, 2, 24, "#d9b868");
    drawSoftGlow(ctx, lx, baseY - 68, 56, [255, 190, 95], 0.24);
  } else if (lm === "dome") {
    // Illuminated grand cathedral / mosque dome + flanking minarets
    const r = 34;
    px(ctx, lx - 44, baseY - 38, 88, 38, "#6e5846");
    for (let dy = 0; dy <= r; dy++) {
      const span = Math.floor(Math.sqrt(r * r - dy * dy));
      px(ctx, lx - span, baseY - 38 - dy, span * 2, 1, dy % 5 === 0 ? "#8a7158" : "#614d3e");
    }
    px(ctx, lx - 2, baseY - 82, 4, 10, "#e6c368");
    for (const dx of [-52, 52]) {
      px(ctx, lx + dx - 3, baseY - 96, 6, 96, "#755f4a");
      px(ctx, lx + dx - 1, baseY - 108, 2, 12, "#e6c368");
    }
    for (let wx = lx - 34; wx <= lx + 30; wx += 8) {
      px(ctx, wx, baseY - 26, 4, 10, "#f5cc74");
    }
    drawSoftGlow(ctx, lx, baseY - 46, 68, [255, 206, 118], 0.24);
  } else if (lm === "pyramid") {
    for (const [px0, ph] of [[lx - 38, 76], [lx + 34, 54]]) {
      for (let i = 0; i < ph; i++) {
        px(ctx, px0 - i, baseY - ph + i, i * 2 + 1, 1, "#5c4338");
        px(ctx, px0, baseY - ph + i, i + 1, 1, "#3b2a28"); // shadow side
      }
    }
    drawSoftGlow(ctx, lx, baseY - 20, 70, [255, 170, 90], 0.18);
  } else if (lm === "opera") {
    // Glowing Sydney Opera House ribbed sails
    for (const [sx, sh, sw] of [[lx - 38, 48, 36], [lx - 6, 60, 42], [lx + 30, 38, 30]]) {
      for (let i = 0; i < sh; i++) {
        const w = Math.floor(sw * Math.sin((i / sh) * Math.PI * 0.72));
        px(ctx, sx, baseY - sh + i, w, 1, "#c9c4be");
        if (i % 4 === 0 && w > 4) px(ctx, sx + 2, baseY - sh + i, w - 4, 1, "#ffe6b8");
      }
    }
    drawSoftGlow(ctx, lx, baseY - 24, 62, [255, 224, 165], 0.24);
  } else if (lm === "burj" || lm === "petronas" || lm === "spire") {
    const h = 158;
    if (lm === "petronas") {
      for (const dx of [-22, 22]) {
        px(ctx, lx + dx - 8, baseY - h + 28, 16, h - 28, "#3e4860");
        px(ctx, lx + dx - 4, baseY - h + 14, 8, 14, "#546280");
        px(ctx, lx + dx, baseY - h, 2, 16, "#d9e4f5");
        for (let y = baseY - h + 32; y < baseY - 8; y += 7) px(ctx, lx + dx - 6, y, 12, 2, warm);
      }
      px(ctx, lx - 14, baseY - 82, 28, 4, acc2);
      drawSoftGlow(ctx, lx, baseY - 82, 50, parseHex(acc2), 0.22);
    } else {
      for (let i = 0; i < h; i++) {
        const half = Math.max(1, Math.round(1 + Math.pow(i / h, 2.3) * 18));
        px(ctx, lx - half, baseY - h + i, half * 2, 1, "#384056");
      }
      for (let i = 20; i < h - 8; i += 10) px(ctx, lx - 2, baseY - h + i, 4, 2, warm);
      drawSoftGlow(ctx, lx, baseY - h * 0.55, 52, parseHex(acc), 0.20);
    }
  } else if (lm === "lighthouse") {
    const h = 98;
    px(ctx, lx - 6, baseY - h, 12, h, "#cfc8bc");
    for (let y = baseY - h + 16; y < baseY; y += 22) px(ctx, lx - 6, y, 12, 8, "#8c3232");
    px(ctx, lx - 5, baseY - h + 4, 10, 8, "#fff2bd");
    drawSoftGlow(ctx, lx, baseY - h + 8, 28, [255, 235, 165], 0.36);
  } else if (lm === "mountain" || lm === "christ") {
    const peakH = 112;
    for (let x = 0; x < DW; x += 2) {
      const d = Math.abs(x - lx);
      const ridge = Math.max(0, peakH - d * 0.55 + Math.sin(x * 0.04) * 10);
      if (ridge > 2) px(ctx, x, baseY - Math.floor(ridge), 2, Math.floor(ridge), "#161b30");
    }
    if (lm === "christ") {
      px(ctx, lx - 2, baseY - peakH - 16, 4, 16, "#ffe8b0");
      px(ctx, lx - 9, baseY - peakH - 12, 18, 3, "#ffe8b0");
      drawSoftGlow(ctx, lx, baseY - peakH - 10, 26, [255, 224, 145], 0.32);
    }
  }
}

export class WorldDiorama {
  constructor(spec) {
    this.buf = document.createElement("canvas");
    this.buf.width = DW;
    this.buf.height = DH;
    this.bctx = this.buf.getContext("2d", { alpha: false });

    this.staticBuf = document.createElement("canvas");
    this.staticBuf.width = DW;
    this.staticBuf.height = DH;
    this.sctx = this.staticBuf.getContext("2d", { alpha: false });

    this.reflBuf = document.createElement("canvas");
    this.reflBuf.width = DW;
    this.reflBuf.height = 84;
    this.rctx = this.reflBuf.getContext("2d", { alpha: false });

    this.time = 0;
    this.liveEnergy = 0.5;
    this.targetEnergy = 0.5;
    this.lightning = 0;
    this.nextLightning = 7;

    this.setSpec(spec);
  }

  setLiveState({ energy } = {}) {
    if (typeof energy === "number" && Number.isFinite(energy)) {
      this.targetEnergy = Math.max(0, Math.min(1, energy));
    }
  }

  setSpec(rawSpec) {
    this.spec = normalizeSceneSpec(rawSpec);
    this.liveEnergy = this.spec.energy;
    this.targetEnergy = this.spec.energy;
    this.quayY = this.spec.city.water ? 188 : 212;
    this.waterY = this.quayY + 4;
    this.fgY = 258;
    this.landmarkX = Math.round(DW * (this.spec.sky.moonPos > 0.5 ? 0.36 : 0.64));
    this._bakeStatic();
    this._initDynamic();
  }

  _bakeStatic() {
    const ctx = this.sctx;
    const s = this.spec;
    const rng = mulberry32(s.seed);
    const arch = s.archetype;
    const walls = ARCH_WALLS[arch] || ARCH_WALLS.metropolis;

    // 1. Velvety Bayer-dithered nocturnal sky
    const sky = bakeDitheredSky(DW, DH, this.quayY, s.sky.top, s.sky.mid, s.sky.horizon);
    ctx.drawImage(sky, 0, 0);

    // 2. Moon
    if (s.sky.moon !== "none") {
      drawPixelMoon(ctx, Math.round(DW * s.sky.moonPos), 40, 9, s.sky.moon === "crescent");
    }

    // 3. Far silhouetted skyline for deep layering
    let fx = -8;
    while (fx < DW + 8) {
      const w = Math.floor(18 + rng() * 26);
      const h = Math.floor(32 + rng() * (88 * s.city.height));
      px(ctx, fx, this.quayY - h, w, h, s.palette.far);
      fx += Math.floor(w * 0.85);
    }

    // 4. Hero landmark (static landmarks baked; rotating ferris drawn live)
    if (s.landmark !== "ferris") {
      drawHeroLandmark(ctx, s, this.landmarkX, this.quayY, 0);
    }

    // Atmospheric mist veil separating far skyline/landmark from foreground buildings
    drawSoftGlow(ctx, DW / 2, this.quayY - 34, 180, parseHex(s.sky.horizon), 0.28);

    // 5. Midground textured architectural row (left & right framing the landmark gap)
    const warmths = ["amber", "dim", "cream", "peach", "dim", "cool"];
    let x = -4;
    while (x < DW + 6) {
      // Leave a gentle visual window around the hero landmark
      if (s.landmark !== "none" && Math.abs(x + 12 - this.landmarkX) < 30 && rng() < 0.72) {
        x += 22;
        continue;
      }
      const isLow = arch === "european" || arch === "nordic" || arch === "historic-asia" || arch === "desert";
      const w = isLow ? Math.floor(20 + rng() * 16) : Math.floor(22 + rng() * 24);
      const maxH = Math.round((isLow ? 92 : 132) * (0.65 + s.city.height * 0.45));
      const h = Math.floor(38 + rng() * Math.max(24, maxH - 38));
      const topY = this.quayY - h;
      const col = walls[Math.floor(rng() * walls.length)];
      const trim = isLow ? "#cfc8bc" : shadeHex(col, 1.25);

      drawTexturedFacade(ctx, x, topY, w, h, col, { brick: true, trim });

      // Archetype rooflines
      if (arch === "european" || arch === "nordic") {
        // Pitched / stepped roof
        for (let i = 0; i < 10; i++) {
          const inset = Math.floor((i / 10) * (w * 0.42));
          px(ctx, x + inset, topY - i, Math.max(2, w - inset * 2), 1, shadeHex(col, 0.72));
        }
        px(ctx, x, topY, w, 1, trim);
      } else if (arch === "historic-asia") {
        px(ctx, x - 3, topY - 3, w + 6, 3, "#1f1a24");
        px(ctx, x + 2, topY - 7, Math.max(4, w - 4), 4, "#2c222a");
      } else if (arch === "desert") {
        const r = Math.min(10, Math.floor(w * 0.34));
        const cx = x + Math.floor(w / 2);
        for (let dy = 0; dy <= r; dy++) {
          const span = Math.floor(Math.sqrt(r * r - dy * dy));
          px(ctx, cx - span, topY - dy, span * 2, 1, shadeHex(col, 0.92));
        }
      } else if (arch === "metropolis" || arch === "neon-metro") {
        px(ctx, x + 4, topY - 6, Math.max(4, w - 8), 6, shadeHex(col, 0.85));
        if (rng() < 0.45) px(ctx, x + Math.floor(w / 2), topY - 18, 1, 14, "#68708a");
      }

      // Delicate multi-pane windows (~38% lit, calm variance)
      const winW = w >= 28 ? 6 : 5;
      const winH = 9;
      const cols = Math.max(2, Math.floor((w - 4) / (winW + 3)));
      const gap = Math.max(2, Math.floor((w - cols * winW) / (cols + 1)));
      for (let wy = topY + 7; wy < this.quayY - 22; wy += 14) {
        for (let c = 0; c < cols; c++) {
          const wx = x + gap + c * (winW + gap);
          const lit = rng() < Math.min(0.45, s.city.windowLit * 0.68);
          drawDetailedWindow(ctx, wx, wy, winW, winH, {
            lit,
            warmth: warmths[Math.floor(rng() * warmths.length)],
            frame: isLow ? "#bfb9ae" : shadeHex(col, 1.32),
            curtains: lit && isLow && rng() < 0.35,
            flowers: isLow && rng() < 0.18,
          });
        }
      }

      // Ground-floor warm shopfront / café / izakaya
      if (rng() < 0.45) {
        px(ctx, x + 2, this.quayY - 19, w - 4, 19, "#1c1214");
        px(ctx, x + 4, this.quayY - 11, w - 8, 11, "#f2c46c");
        px(ctx, x + 5, this.quayY - 10, w - 10, 9, "#ffe9b2");
        if (w >= 26) {
          const sign = arch === "neon-metro" || arch === "historic-asia" ? "BAR" : "CAFE";
          drawPixelText(ctx, sign, x + 5, this.quayY - 17, arch === "neon-metro" ? s.palette.accent : "#ffe48a", 1);
        }
        drawSoftGlow(ctx, x + w / 2, this.quayY - 6, 22, [255, 200, 110], 0.24);
      }

      // Vertical neon signage for neon-metro / historic-asia
      if ((arch === "neon-metro" || arch === "historic-asia") && s.city.neon > 0.35 && rng() < 0.62) {
        const colN = rng() > 0.45 ? s.palette.accent : s.palette.accent2;
        const nx = x + (rng() > 0.5 ? 2 : w - 7);
        const nh = Math.min(h - 24, 18 + Math.floor(rng() * 28));
        const ny = topY + 10;
        px(ctx, nx, ny, 5, nh, "#141022");
        px(ctx, nx + 1, ny + 1, 3, nh - 2, colN);
        for (let gy = ny + 3; gy < ny + nh - 2; gy += 4) px(ctx, nx + 1, gy, 3, 1, "#141022");
        drawSoftGlow(ctx, nx + 2, ny + nh / 2, 18, parseHex(colN), 0.26);
      }

      x += w + (rng() < 0.15 ? 4 : 0);
    }

    // 6. Stone quay / promenade embankment
    px(ctx, 0, this.quayY, DW, 4, "#464652");
    px(ctx, 0, this.quayY, DW, 1, "#7b7986");

    // 7. Regional streetlamps & foliage
    const lampXs = [54, 152, 268, 376, 448];
    for (const lx of lampXs) {
      drawStreetlamp(ctx, lx, this.quayY, 22);
    }
    if (arch === "european" || arch === "nordic" || arch === "historic-asia") {
      drawPixelTree(ctx, 96, this.quayY, 19, s.seed + 1, true);
      drawPixelTree(ctx, 326, this.quayY, 18, s.seed + 2, true);
    }

    // 8. Illuminated bridge when enabled
    if (s.city.bridge) {
      const bx0 = 160;
      const bx1 = 330;
      const bcx = (bx0 + bx1) / 2;
      for (let bx = bx0; bx <= bx1; bx++) {
        const u = (bx - bcx) / ((bx1 - bx0) / 2);
        const deckY = Math.round(this.quayY - 10 + u * u * 8);
        const archY = Math.round(this.quayY - 1 + u * u * 14);
        px(ctx, bx, deckY - 4, 1, 1, "#9c958d");
        px(ctx, bx, deckY, 1, Math.max(1, Math.min(this.waterY, archY) - deckY), "#543c3c");
        if (archY < this.waterY) {
          px(ctx, bx, archY, 1, this.waterY - archY, "#080e20");
          px(ctx, bx, archY, 1, 1, "#cfc6b6");
        }
      }
    }

    // 9. Elevated rail viaduct for neon-metro
    if (arch === "neon-metro") {
      const vy = this.quayY - 26;
      px(ctx, 0, vy, DW, 6, "#1f2234");
      px(ctx, 0, vy, DW, 1, "#484e6c");
      for (let px0 = 24; px0 < DW; px0 += 64) {
        px(ctx, px0, vy + 6, 8, 22, "#191c2b");
      }
    }
  }

  _initDynamic() {
    const s = this.spec;
    const rng = mulberry32(s.seed ^ 0x55aa33);
    this.stars = [];
    const sc = Math.round(s.sky.stars * 75);
    for (let i = 0; i < sc; i++) {
      this.stars.push({
        x: Math.floor(rng() * DW),
        y: Math.floor(rng() * 92),
        phase: rng() * Math.PI * 2,
        speed: 0.7 + rng() * 1.5,
      });
    }
    this.clouds = [
      { x: 24, y: 42, w: 96, h: 8, speed: 0.9 },
      { x: 184, y: 64, w: 84, h: 7, speed: 0.72 },
      { x: 344, y: 50, w: 80, h: 7, speed: 0.8 },
    ];
    // Traffic / elevated train
    this.trainX = -120;
    this.cars = [];
    const cc = Math.round(s.city.traffic * 16);
    for (let i = 0; i < cc; i++) {
      const dir = rng() > 0.5 ? 1 : -1;
      this.cars.push({ x: rng() * DW, dir, speed: (18 + rng() * 24) * dir });
    }
    // Weather drops
    this.drops = [];
    for (let i = 0; i < 160; i++) {
      this.drops.push({
        x: rng() * DW,
        y: rng() * DH,
        len: 5 + rng() * 6,
        speed: 140 + rng() * 80,
        phase: rng() * Math.PI * 2,
      });
    }
  }

  draw(ctx, cw, ch, dt = 1 / 60) {
    this.liveEnergy += (this.targetEnergy - this.liveEnergy) * Math.min(1, dt * 2.5);
    this.time += dt * (0.75 + this.liveEnergy * 0.55);
    const t = this.time;
    const b = this.bctx;
    const s = this.spec;

    // 1. Static baked scene
    b.drawImage(this.staticBuf, 0, 0);

    // 2. Storm distant sheet lightning
    if (s.weather.type === "storm") {
      this.nextLightning -= dt;
      if (this.nextLightning <= 0) {
        this.lightning = 0.7;
        this.nextLightning = 6 + ((Math.sin(t * 17.3) + 1) * 0.5) * 11;
      }
      if (this.lightning > 0.01) {
        b.fillStyle = `rgba(195,215,255,${(this.lightning * 0.24).toFixed(3)})`;
        b.fillRect(0, 0, DW, this.quayY);
        this.lightning *= Math.pow(0.06, dt);
      }
    }

    // 3. Stars & Aurora
    for (const st of this.stars) {
      const a = 0.3 + 0.7 * Math.sin(t * st.speed + st.phase);
      b.fillStyle = `rgba(235,244,255,${(a * 0.72).toFixed(2)})`;
      b.fillRect(st.x, st.y, 1, 1);
    }
    if (s.sky.aurora) {
      for (let x = 0; x < DW; x += 4) {
        const wave = Math.sin(x * 0.02 + t * 0.5) * 16 + Math.cos(x * 0.05 - t * 0.3) * 8;
        const y0 = Math.floor(20 + wave + 16);
        const h = Math.floor(34 + 20 * Math.sin(x * 0.03 + t * 0.8));
        const a = 0.09 + 0.08 * Math.sin(x * 0.03 + t * 0.9);
        b.fillStyle = `rgba(56,245,180,${a.toFixed(3)})`;
        b.fillRect(x, y0, 4, h);
        b.fillStyle = `rgba(130,125,255,${(a * 0.6).toFixed(3)})`;
        b.fillRect(x, y0 - 10, 4, Math.floor(h * 0.45));
      }
    }

    // 4. Drifting clouds
    b.save();
    b.globalAlpha = 0.72;
    for (const cl of this.clouds) {
      cl.x = (cl.x + cl.speed * dt) % (DW + cl.w * 2);
      drawRimCloud(b, cl.x - cl.w, cl.y, cl.w, cl.h);
    }
    b.restore();

    // 5. Rotating ferris landmark if applicable
    if (s.landmark === "ferris") {
      drawHeroLandmark(b, s, this.landmarkX, this.quayY, t);
    }

    // 6. Elevated lit commuter train (neon-metro)
    if (s.archetype === "neon-metro") {
      this.trainX += (36 + this.liveEnergy * 24) * dt;
      if (this.trainX > DW + 140) this.trainX = -150;
      const ty = this.quayY - 35;
      for (let car = 0; car < 4; car++) {
        const cx = Math.floor(this.trainX + car * 32);
        px(b, cx, ty, 30, 9, "#2d344c");
        px(b, cx, ty + 6, 30, 2, s.palette.accent2);
        for (let wx = cx + 3; wx < cx + 27; wx += 5) {
          px(b, wx, ty + 2, 3, 3, "#ffeaad");
        }
      }
    }

    // 7. Traffic on quay
    for (const c of this.cars) {
      c.x += c.speed * (0.7 + this.liveEnergy * 0.5) * dt;
      if (c.x > DW + 12) c.x = -12;
      if (c.x < -12) c.x = DW + 12;
      px(b, Math.floor(c.x), this.quayY - 3, 4, 2, c.dir > 0 ? "#fff0c4" : "#ff4050");
    }

    // 8. Velvety water reflections OR wet nocturnal boulevard
    if (s.city.water) {
      const sampleH = 82;
      this.rctx.drawImage(this.buf, 0, this.waterY - sampleH, DW, sampleH, 0, 0, DW, sampleH);
      px(b, 0, this.waterY, DW, this.fgY - this.waterY, s.palette.water);
      const wh = this.fgY - this.waterY;
      for (let dy = 0; dy < wh; dy++) {
        const srcY = Math.max(0, sampleH - 1 - Math.floor((dy / wh) * sampleH));
        const amp = 0.4 + (dy / wh) * 1.4;
        const shift = Math.round(Math.sin(dy * 0.36 + t * 1.8) * amp);
        b.globalAlpha = 0.32 * (1 - (dy / wh) * 0.45);
        b.drawImage(this.reflBuf, 0, srcY, DW, 1, shift, this.waterY + dy, DW, 1);
      }
      b.globalAlpha = 1;
      for (let y = this.waterY + 1; y < this.fgY; y += 2) {
        b.fillStyle = (y & 2) ? "rgba(6,10,24,0.42)" : "rgba(10,16,34,0.20)";
        b.fillRect(0, y, DW, 1);
      }
      for (const lx of [54, 152, 268, 376, 448]) {
        for (let dy = 2; dy < wh - 4; dy += 3) {
          const w = 4 + Math.floor(Math.sin(dy * 0.6 + t * 2.0 + lx) * 3 + (dy / wh) * 5);
          b.fillStyle = `rgba(255,220,138,${(0.25 * (1 - dy / wh)).toFixed(2)})`;
          b.fillRect(lx - Math.floor(w / 2), this.waterY + dy, Math.max(2, w), 1);
        }
      }
    } else {
      px(b, 0, this.waterY, DW, DH - this.waterY, "#121522");
      for (let x = 0; x < DW; x += 28) {
        px(b, x, this.waterY + 18, 12, 2, "rgba(255,220,150,0.22)");
      }
    }

    // 9. Regional foreground framing (palms for coastal/tropical, hanging lanterns for historic-asia/desert)
    if (s.archetype === "tropical" || s.archetype === "coastal") {
      const sway = Math.sin(t * 1.1);
      drawPalmTree(b, 18, this.fgY, 128, sway, 1.35);
      drawPalmTree(b, 462, this.fgY, 112, sway * 0.9, -1.35);
    } else if (s.archetype === "historic-asia" || s.archetype === "desert") {
      // Swaying foreground lanterns hung from top eaves
      px(b, 0, 0, DW, 6, "#141016");
      for (const lx of [68, 168, 312, 412]) {
        const sw = Math.round(Math.sin(t * 1.3 + lx) * 1.5);
        px(b, lx, 6, 1, 10, "#241d22");
        px(b, lx - 3 + sw, 16, 7, 10, s.archetype === "historic-asia" ? "#d93c3c" : "#d9923c");
        px(b, lx - 2 + sw, 18, 5, 6, "#ffe49e");
        drawSoftGlow(b, lx + sw, 21, 20, s.archetype === "historic-asia" ? [255, 95, 70] : [255, 195, 95], 0.30);
      }
    }

    // Stone foreground rail/embankment
    px(b, 0, this.fgY, DW, DH - this.fgY, "#1a1e2a");
    px(b, 0, this.fgY, DW, 2, "#464c5e");

    // 10. Dynamic weather
    const wx = s.weather.type;
    if (wx === "rain" || wx === "drizzle" || wx === "storm") {
      const count = wx === "drizzle" ? 60 : wx === "storm" ? 155 : 105;
      for (let i = 0; i < count; i++) {
        const d = this.drops[i];
        d.y += d.speed * dt;
        d.x -= 24 * dt;
        if (d.y > DH) { d.y = -d.len; d.x = (d.x + DW * 1.5) % DW; }
        b.fillStyle = "rgba(185,212,255,0.26)";
        b.fillRect(Math.floor(d.x), Math.floor(d.y), 1, Math.floor(d.len));
      }
    } else if (wx === "snow") {
      for (let i = 0; i < 95; i++) {
        const d = this.drops[i];
        d.y += 20 * dt;
        d.x += Math.sin(t * 1.3 + d.phase) * 8 * dt;
        if (d.y > DH) d.y = -2;
        b.fillStyle = "rgba(235,244,255,0.72)";
        b.fillRect(Math.floor((d.x + DW) % DW), Math.floor(d.y), 1, 1);
      }
    } else if (wx === "fog") {
      b.fillStyle = "rgba(185,198,225,0.12)";
      b.fillRect(0, this.quayY - 22, DW, 44);
    }

    // 11. Crisp integer upscale (cover fit)
    const scale = Math.max(cw / DW, ch / DH);
    const dw = Math.ceil(DW * scale);
    const dh = Math.ceil(DH * scale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.buf, Math.floor((cw - dw) / 2), Math.floor((ch - dh) / 2), dw, dh);
  }
}
