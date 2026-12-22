// Flagship 480x270 authored pixel-art diorama: Amsterdam Canal Night.
// High-density 480x270 pixel craft (4x integer scale on 1080p), velvety
// nocturnal radial bloom, deep receding side-canal perspective, and calm
// liquid-glass water reflections.

import {
  DW,
  DH,
  mulberry32,
  px,
  shadeHex,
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

const QUAY_Y = 186;
const WATER_Y = 190;
const FOREGROUND_Y = 258;

const LEFT_HOUSES = [
  { x: -3, w: 26, h: 78, col: "#452828", gable: "step", trim: "#c2bcb2", winW: 6, winH: 10 },
  { x: 23, w: 23, h: 84, col: "#2e384a", gable: "bell", trim: "#ccc6bc", winW: 6, winH: 10 },
  { x: 46, w: 27, h: 92, col: "#66342b", gable: "step", trim: "#d2ccc0", winW: 6, winH: 10 },
  { x: 73, w: 20, h: 82, col: "#52555e", gable: "neck", trim: "#ccc7be", winW: 6, winH: 10 },
  { x: 93, w: 24, h: 89, col: "#573b2b", gable: "step", trim: "#c5bfb4", winW: 6, winH: 10 },
  { x: 117, w: 21, h: 75, col: "#233832", gable: "bell", trim: "#c4c0b8", winW: 6, winH: 10 },
  { x: 138, w: 25, h: 83, col: "#485060", gable: "cornice", trim: "#d2cdc4", winW: 6, winH: 10 },
  { x: 163, w: 21, h: 79, col: "#612f29", gable: "bell", trim: "#cec8be", winW: 6, winH: 10 },
  { x: 184, w: 24, h: 85, col: "#232835", gable: "step", trim: "#c0bcb4", winW: 6, winH: 10 },
];

const RIGHT_HOUSES = [
  // Deep receding side-canal perspective (4 shrinking houses fading into night mist)
  { x: 294, w: 12, h: 36, col: "#2b2030", gable: "step", trim: "#7c7886", winW: 3, winH: 5, far: 2 },
  { x: 306, w: 14, h: 46, col: "#3c2630", gable: "bell", trim: "#8e8892", winW: 4, winH: 6, far: 2 },
  { x: 320, w: 16, h: 58, col: "#4e2e2d", gable: "step", trim: "#a8a2a0", winW: 4, winH: 7, far: 1 },
  { x: 336, w: 20, h: 76, col: "#66362c", gable: "step", trim: "#cbc5ba", winW: 5, winH: 9 },
  { x: 356, w: 24, h: 84, col: "#273143", gable: "bell", trim: "#ccc6bc", winW: 6, winH: 10 },
  { x: 380, w: 22, h: 81, col: "#573f30", gable: "step", trim: "#cfc9be", winW: 6, winH: 10 },
  { x: 402, w: 27, h: 90, col: "#65332a", gable: "step", trim: "#d4cec3", winW: 6, winH: 10 },
  { x: 429, w: 21, h: 82, col: "#414857", gable: "cornice", trim: "#c9c4ba", winW: 6, winH: 10 },
  { x: 450, w: 21, h: 79, col: "#223831", gable: "bell", trim: "#cbc5ba", winW: 6, winH: 10 },
  { x: 471, w: 16, h: 85, col: "#5f312a", gable: "step", trim: "#c9c3b8", winW: 6, winH: 10 },
];

function drawDutchGable(ctx, x, topY, w, col, style, trim) {
  const dark = shadeHex(col, 0.78);
  const cx = x + Math.floor(w / 2);

  if (style === "step") {
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const inset = i * 3 + 1;
      const sw = Math.max(4, w - inset * 2);
      const sy = topY - (i + 1) * 4;
      px(ctx, x + inset, sy, sw, 4, col);
      px(ctx, x + inset, sy, sw, 1, trim);
      px(ctx, x + inset, sy, 1, 4, trim);
      px(ctx, x + inset + sw - 1, sy, 1, 4, dark);
    }
    // Hoist beam + attic window
    px(ctx, cx, topY - 19, 1, 3, "#1f1816");
    px(ctx, cx - 2, topY - 11, 4, 6, "#141a29");
    px(ctx, cx - 2, topY - 11, 4, 1, trim);
  } else if (style === "bell") {
    px(ctx, x + 2, topY - 6, w - 4, 6, col);
    px(ctx, x + 4, topY - 12, w - 8, 6, col);
    px(ctx, x + 7, topY - 16, Math.max(4, w - 14), 4, col);
    px(ctx, x + 2, topY - 6, 3, 1, trim);
    px(ctx, x + w - 5, topY - 6, 3, 1, trim);
    px(ctx, x + 7, topY - 16, Math.max(4, w - 14), 1, trim);
    px(ctx, cx - 2, topY - 10, 4, 5, "#141a29");
  } else if (style === "neck") {
    px(ctx, x + 4, topY - 14, w - 8, 14, col);
    px(ctx, x + 4, topY - 14, w - 8, 1, trim);
    px(ctx, x + 1, topY - 5, 3, 5, trim);
    px(ctx, x + w - 4, topY - 5, 3, 5, trim);
    px(ctx, cx - 2, topY - 9, 4, 5, "#141a29");
  } else {
    px(ctx, x - 1, topY - 3, w + 2, 3, trim);
    px(ctx, x, topY - 6, w, 3, dark);
  }
}

function drawHouse(ctx, h, rng) {
  const topY = QUAY_Y - h.h;
  drawTexturedFacade(ctx, h.x, topY, h.w, h.h, h.col, { brick: !h.far, trim: h.trim });
  drawDutchGable(ctx, h.x, topY, h.w, h.col, h.gable, h.trim);

  const cols = h.w >= 24 ? 3 : 2;
  const colGap = Math.max(2, Math.floor((h.w - cols * h.winW) / (cols + 1)));
  const rowStep = h.far === 2 ? 10 : h.far === 1 ? 12 : 16;
  // Restrained nocturnal palette: more dim/warm variety, fewer glaring cream blocks
  const warmths = ["amber", "dim", "amber", "peach", "cream", "dim", "cool"];

  for (let wy = topY + 7; wy < QUAY_Y - 18; wy += rowStep) {
    for (let c = 0; c < cols; c++) {
      const wx = h.x + colGap + c * (h.winW + colGap);
      // ~38% lit for calm velvety contrast
      const lit = rng() < (h.far ? 0.30 : 0.38);
      const warmth = warmths[Math.floor(rng() * warmths.length)];
      drawDetailedWindow(ctx, wx, wy, h.winW, h.winH, {
        lit,
        warmth,
        frame: h.far ? "#7e7a7e" : "#bfb9af",
        curtains: lit && !h.far && rng() < 0.42,
        flowers: !h.far && rng() < 0.22,
      });
    }
  }

  // Ground-floor door + parlor window
  if (!h.far) {
    const dx = h.x + 3;
    const doorCol = rng() < 0.5 ? "#182e28" : "#361e1d";
    px(ctx, dx, QUAY_Y - 15, 6, 15, "#b5afa4");
    px(ctx, dx + 1, QUAY_Y - 14, 4, 14, doorCol);
    px(ctx, dx + 2, QUAY_Y - 12, 2, 4, "#253042"); // transom light
    if (h.w >= 21) {
      drawDetailedWindow(ctx, h.x + h.w - 10, QUAY_Y - 15, 7, 11, {
        lit: rng() < 0.45,
        warmth: rng() < 0.5 ? "amber" : "dim",
        curtains: true,
      });
    }
  }
}

function drawWesterkerkTower(ctx) {
  const tx = 213;
  const tw = 24;
  const baseY = QUAY_Y;

  // Lower stone pavilion next to tower
  drawTexturedFacade(ctx, 204, baseY - 41, 33, 41, "#7b7974", { brick: false, trim: "#cfc9be" });
  for (let i = 0; i < 3; i++) {
    drawDetailedWindow(ctx, 207 + i * 10, baseY - 34, 7, 11, { lit: i !== 1, warmth: i === 0 ? "dim" : "cream" });
    drawDetailedWindow(ctx, 207 + i * 10, baseY - 17, 7, 12, { lit: i === 2, warmth: "amber" });
  }

  // Main brick shaft (y: 78..145)
  drawTexturedFacade(ctx, tx, 78, tw, 68, "#72362b", { brick: true, trim: "#dad0be" });
  for (let y = 80; y < 145; y += 5) {
    px(ctx, tx, y, 3, 3, "#c7bca9");
    px(ctx, tx + tw - 3, y, 3, 3, "#ab9f8c");
  }
  // Tall recessed gothic lancet window
  px(ctx, tx + 8, 92, 8, 42, "#3a201c");
  px(ctx, tx + 9, 94, 6, 39, "#221417");
  px(ctx, tx + 10, 90, 4, 3, "#3a201c");
  px(ctx, tx + 11, 96, 2, 34, "#472822");

  // Clock stage (y: 57..78) — warm sandstone
  px(ctx, tx - 1, 57, tw + 2, 21, "#cdc0a6");
  px(ctx, tx - 1, 57, tw + 2, 2, "#ece0c8");
  px(ctx, tx + tw, 57, 1, 21, "#94866f");
  // Royal blue clock face + gold rim + delicate hands
  const cx = tx + 12;
  const cy = 67;
  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -6; dx <= 6; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 <= 36) {
        ctx.fillStyle = d2 > 26 ? "#e0bc64" : "#183372";
        ctx.fillRect(cx + dx, cy + dy, 1, 1);
      }
    }
  }
  // Gold hour ticks + hands
  px(ctx, cx, cy - 4, 1, 1, "#ffe48f");
  px(ctx, cx, cy + 4, 1, 1, "#ffe48f");
  px(ctx, cx - 4, cy, 1, 1, "#ffe48f");
  px(ctx, cx + 4, cy, 1, 1, "#ffe48f");
  px(ctx, cx, cy - 3, 1, 4, "#fff0ad");
  px(ctx, cx, cy, 4, 1, "#fff0ad");

  // Upper belfry lantern (y: 35..57)
  px(ctx, tx + 3, 35, tw - 6, 22, "#d2c4aa");
  px(ctx, tx + 2, 54, tw - 4, 3, "#ab9d85");
  px(ctx, tx + 7, 40, 10, 11, "#45392f");
  px(ctx, tx + 9, 41, 6, 9, "#82694a");
  px(ctx, tx + 10, 43, 4, 6, "#ffd678");
  drawSoftGlow(ctx, tx + 12, 46, 12, [255, 215, 130], 0.22);

  // Iconic blue Imperial Crown dome (y: 20..35)
  px(ctx, tx + 5, 32, tw - 10, 3, "#e0bc64");
  px(ctx, tx + 6, 22, tw - 12, 10, "#214eb8");
  px(ctx, tx + 8, 20, tw - 16, 3, "#366ee8");
  px(ctx, tx + 8, 22, 1, 10, "#f2cf6c");
  px(ctx, tx + 12, 20, 1, 12, "#f2cf6c");
  px(ctx, tx + 15, 22, 1, 10, "#f2cf6c");

  // Golden weathervane spire (y: 6..20)
  px(ctx, tx + 11, 16, 2, 4, "#ecc866");
  px(ctx, tx + 12, 6, 1, 12, "#ffe68e");
  px(ctx, tx + 12, 7, 5, 3, "#ffd059");
}

function drawCafeBuilding(ctx) {
  const x = 237;
  const w = 34;
  const h = 66;
  const topY = QUAY_Y - h;
  drawTexturedFacade(ctx, x, topY, w, h, "#6e3829", { brick: true, trim: "#d6cdbe" });
  drawDutchGable(ctx, x, topY, w, "#6e3829", "step", "#d6cdbe");

  for (let i = 0; i < 3; i++) {
    drawDetailedWindow(ctx, x + 4 + i * 10, topY + 9, 6, 10, { lit: i === 0, warmth: "dim" });
    drawDetailedWindow(ctx, x + 4 + i * 10, topY + 24, 6, 10, { lit: i !== 1, warmth: "amber", curtains: true });
  }

  // Ground-floor glowing CAFE storefront
  px(ctx, x + 2, QUAY_Y - 25, w - 4, 25, "#1c110f");
  px(ctx, x + 3, QUAY_Y - 24, w - 6, 10, "#261511");
  drawPixelText(ctx, "CAFE", x + 10, QUAY_Y - 21, "#ffe690", 1);

  // Glowing interior + silhouettes
  px(ctx, x + 3, QUAY_Y - 12, 12, 12, "#fccf72");
  px(ctx, x + 4, QUAY_Y - 11, 10, 10, "#ffebb8");
  px(ctx, x + 7, QUAY_Y - 8, 3, 6, "#6b3d22"); // patron silhouette
  px(ctx, x + 16, QUAY_Y - 12, 6, 12, "#381f16"); // door
  px(ctx, x + 17, QUAY_Y - 10, 4, 6, "#f7c86b");
  px(ctx, x + 23, QUAY_Y - 12, 8, 12, "#fccf72");
  px(ctx, x + 24, QUAY_Y - 11, 6, 10, "#ffebb8");

  drawSoftGlow(ctx, x + 17, QUAY_Y - 6, 34, [255, 200, 105], 0.32);
}

function drawArchedBridge(ctx, t) {
  const x0 = 266;
  const x1 = 354;
  const cx = (x0 + x1) / 2;
  const span = x1 - x0;

  for (let x = x0; x <= x1; x++) {
    const u = (x - cx) / (span / 2);
    const deckY = Math.round(QUAY_Y - 11 + u * u * 9);
    const archY = Math.round(QUAY_Y - 2 + u * u * 15);
    const bottomY = WATER_Y;

    // Delicate iron railing
    px(ctx, x, deckY - 5, 1, 1, "#9c958d");
    if (x % 3 === 0) px(ctx, x, deckY - 4, 1, 4, "#5d5654");

    // Brick bridge body
    px(ctx, x, deckY, 1, Math.max(1, Math.min(bottomY, archY) - deckY), "#573936");
    px(ctx, x, deckY, 1, 2, "#b5aca0");

    // Dark arch cutout with stone trim
    if (archY < bottomY) {
      px(ctx, x, archY, 1, bottomY - archY, "#080e20");
      px(ctx, x, archY, 1, 1, "#d8cfbe");
    }
  }

  // Animated glowing fairy lights along the bridge railing
  for (let x = x0 + 3; x <= x1 - 3; x += 5) {
    const u = (x - cx) / (span / 2);
    const ly = Math.round(QUAY_Y - 15 + u * u * 9);
    const tw = 0.72 + 0.28 * Math.sin(t * 2.1 + x * 0.3);
    drawSoftGlow(ctx, x, ly, 4, [255, 220, 130], tw * 0.28);
    ctx.fillStyle = `rgba(255,242,188,${tw.toFixed(2)})`;
    ctx.fillRect(x, ly, 1, 1);
  }
}

function drawHouseboat(ctx, t) {
  const bob = Math.round(Math.sin(t * 1.05) * 0.8);
  const bx = 4;
  const bw = 148;
  const hullY = 234 + bob;
  const cabinY = 208 + bob;

  // Cabin wall (deep Dutch green)
  px(ctx, bx, cabinY, bw, 26, "#21362a");
  px(ctx, bx, cabinY, bw, 3, "#365240");
  px(ctx, bx, cabinY + 25, bw, 1, "#132019");

  // 5 cozy houseboat windows
  const wins = [
    { x: bx + 9, w: 18, h: 16, lit: true, plant: true },
    { x: bx + 34, w: 16, h: 16, lit: true, plant: false },
    { x: bx + 57, w: 16, h: 16, lit: true, plant: false },
    { x: bx + 80, w: 16, h: 16, lit: false, plant: false },
    { x: bx + 103, w: 16, h: 16, lit: true, plant: true },
  ];
  for (const w of wins) {
    px(ctx, w.x, cabinY + 5, w.w, w.h, "#bfb5a2");
    if (w.lit) {
      px(ctx, w.x + 1, cabinY + 6, w.w - 2, w.h - 2, "#f2bf68");
      px(ctx, w.x + 1, cabinY + 6, w.w - 2, 5, "#ffe6a8");
      px(ctx, w.x + 1, cabinY + 6, 3, w.h - 3, "#9c593a"); // curtain
      px(ctx, w.x + w.w - 3, cabinY + 6, 2, w.h - 3, "#9c593a");
      if (w.plant) {
        px(ctx, w.x + 6, cabinY + 15, 6, 4, "#296036");
        px(ctx, w.x + 7, cabinY + 13, 4, 3, "#458747");
      }
    } else {
      px(ctx, w.x + 1, cabinY + 6, w.w - 2, w.h - 2, "#111828");
      px(ctx, w.x + 1, cabinY + 6, w.w - 2, 4, "#192338");
    }
  }
  // Wooden door + red/white lifebuoy
  px(ctx, bx + 125, cabinY + 4, 11, 20, "#633e26");
  px(ctx, bx + 127, cabinY + 6, 7, 8, "#f7cf78");
  px(ctx, bx + 140, cabinY + 11, 6, 6, "#cf3636");
  px(ctx, bx + 142, cabinY + 13, 2, 2, "#21362a");
  px(ctx, bx + 140, cabinY + 13, 2, 2, "#edeae4");
  px(ctx, bx + 144, cabinY + 13, 2, 2, "#edeae4");

  // Dark hull + red waterline + brass portholes
  px(ctx, bx - 2, hullY, bw + 6, 12, "#161b24");
  px(ctx, bx, hullY, bw + 3, 2, "#464e5c");
  px(ctx, bx, hullY + 9, bw + 2, 3, "#662828");
  px(ctx, bx + 54, hullY + 3, 4, 4, "#f7cc6e");
  px(ctx, bx + 116, hullY + 3, 5, 5, "#ffe08c");
  drawSoftGlow(ctx, bx + 118, hullY + 5, 16, [255, 210, 120], 0.28);

  // Roof garden: terracotta pot, flower box, wooden chair, potted tree
  px(ctx, bx + 8, cabinY - 6, 10, 6, "#73402e");
  px(ctx, bx + 7, cabinY - 7, 12, 2, "#94563f");
  for (const [px0, py0] of [[bx + 9, cabinY - 12], [bx + 12, cabinY - 14], [bx + 15, cabinY - 11], [bx + 10, cabinY - 9], [bx + 14, cabinY - 9]]) {
    px(ctx, px0, py0, 4, 3, "#214f2d");
    px(ctx, px0 + 1, py0, 2, 1, "#418046");
  }
  px(ctx, bx + 36, cabinY - 5, 22, 5, "#543829");
  px(ctx, bx + 37, cabinY - 7, 20, 2, "#265430");
  px(ctx, bx + 39, cabinY - 8, 3, 2, "#e06478");
  px(ctx, bx + 45, cabinY - 8, 3, 2, "#ebc352");
  px(ctx, bx + 51, cabinY - 8, 3, 2, "#9c6ee6");

  // Tiny wooden roof chair
  px(ctx, bx + 108, cabinY - 9, 2, 9, "#704d34");
  px(ctx, bx + 108, cabinY - 5, 8, 2, "#875f40");
  px(ctx, bx + 114, cabinY - 5, 2, 5, "#704d34");

  // Potted roof sapling
  px(ctx, bx + 126, cabinY - 6, 8, 6, "#633e2e");
  px(ctx, bx + 129, cabinY - 13, 2, 7, "#422d24");
  drawPixelTree(ctx, bx + 130, cabinY - 9, 6, 51, false);

  // Refined Grey Heron perched on the roof
  const hx = bx + 86;
  const hy = cabinY;
  const headShift = Math.sin(t * 0.7) > 0.75 ? 1 : 0;
  px(ctx, hx, hy - 12, 1, 12, "#bda668");
  px(ctx, hx + 3, hy - 12, 1, 12, "#bda668");
  px(ctx, hx - 5, hy - 20, 12, 8, "#8295ad");
  px(ctx, hx - 6, hy - 18, 9, 5, "#b5c5d8");
  px(ctx, hx - 8, hy - 15, 3, 3, "#4e5d73");
  px(ctx, hx + 4, hy - 25, 3, 6, "#d9e2ec");
  px(ctx, hx + 3, hy - 29, 3, 5, "#e8eef5");
  px(ctx, hx + 3 + headShift, hy - 31, 6, 3, "#f4f7fb");
  px(ctx, hx + 3 + headShift, hy - 31, 2, 1, "#2a3345");
  px(ctx, hx + 9 + headShift, hy - 30, 6, 2, "#f0b446");
}

function drawOverhangingBranch(ctx, rng) {
  // Delicate gnarled upper-right branch with airy dappled leaves
  for (let i = 0; i < 165; i++) {
    const x = DW - 1 - i;
    const y = Math.round(3 + Math.sin(i * 0.035) * 6 + (i < 60 ? i * 0.24 : 14 + (i - 60) * 0.07));
    px(ctx, x, y, 2, i < 50 ? 3 : 2, "#091214");
    if (i % 24 === 8) {
      for (let t = 0; t < 18; t++) {
        px(ctx, x - Math.floor(t * 0.45), y + t, 1, 1, "#0b1617");
      }
    }
  }
  const clusters = [
    [332, 14, 10], [356, 20, 12], [380, 10, 13], [402, 24, 14],
    [426, 16, 15], [448, 30, 15], [468, 22, 16], [416, 40, 10],
    [372, 32, 9], [442, 46, 10], [468, 44, 12],
  ];
  for (const [cx, cy, r] of clusters) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 > r * r) continue;
        if (rng() < 0.36 || (d2 > (r - 2.5) * (r - 2.5) && rng() < 0.62)) continue;
        if (cy + dy < 0 || cx + dx >= DW) continue;
        ctx.fillStyle = rng() < 0.26 ? "#294b31" : rng() < 0.66 ? "#132820" : "#081415";
        ctx.fillRect(cx + dx, cy + dy, 1, 1);
      }
    }
  }
}

export class AmsterdamDiorama {
  constructor() {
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
    this.energy = 0.45;
    this.targetEnergy = 0.45;
    this.weather = { type: "clear", intensity: 0.35 };

    this._bakeStatic();
    this._initDynamic();
  }

  setLiveState({ energy, weather } = {}) {
    if (typeof energy === "number" && Number.isFinite(energy)) {
      this.targetEnergy = Math.max(0, Math.min(1, energy));
    }
    if (weather && typeof weather === "object") {
      this.weather = {
        type: weather.type || "clear",
        intensity: typeof weather.intensity === "number" ? weather.intensity : 0.45,
      };
    }
  }

  _bakeStatic() {
    const ctx = this.sctx;
    const rng = mulberry32(4902026);

    // 1. Velvety Bayer-dithered Amsterdam night sky
    const sky = bakeDitheredSky(DW, DH, QUAY_Y, "#050919", "#0d1633", "#1b274b");
    ctx.drawImage(sky, 0, 0);

    // 2. Crescent moon
    drawPixelMoon(ctx, 74, 40, 9, true);

    // 3. Distant misty tree & atmospheric horizon haze behind side-canal
    drawPixelTree(ctx, 294, QUAY_Y - 2, 16, 71, false);
    drawSoftGlow(ctx, 304, QUAY_Y - 12, 46, [44, 62, 108], 0.32);

    // 4. Westerkerk clock tower centerpiece
    drawWesterkerkTower(ctx);

    // 5. Left & right canal houses + glowing corner CAFE
    for (const h of LEFT_HOUSES) drawHouse(ctx, h, rng);
    drawCafeBuilding(ctx);
    for (const h of RIGHT_HOUSES) drawHouse(ctx, h, rng);

    // 6. Canal quay stone embankment
    px(ctx, 0, QUAY_Y, DW, 4, "#474652");
    px(ctx, 0, QUAY_Y, DW, 1, "#7b7985");

    // 7. Canal trees + vintage streetlamps with velvety radial bloom
    drawPixelTree(ctx, 32, QUAY_Y, 19, 11, true);
    drawPixelTree(ctx, 132, QUAY_Y, 21, 22, true);
    drawPixelTree(ctx, 414, QUAY_Y, 20, 33, true);
    drawStreetlamp(ctx, 84, QUAY_Y, 22);
    drawStreetlamp(ctx, 260, QUAY_Y, 22);
    drawStreetlamp(ctx, 360, QUAY_Y, 22);
    drawStreetlamp(ctx, 442, QUAY_Y, 22);

    // 8. Delicate overhanging top-right branch
    drawOverhangingBranch(ctx, rng);
  }

  _initDynamic() {
    const rng = mulberry32(99117);
    this.stars = [];
    for (let i = 0; i < 64; i++) {
      this.stars.push({
        x: Math.floor(rng() * DW),
        y: Math.floor(rng() * 88),
        phase: rng() * Math.PI * 2,
        speed: 0.7 + rng() * 1.5,
      });
    }
    this.clouds = [
      { x: 26, y: 48, w: 94, h: 8, speed: 0.9 },
      { x: 142, y: 70, w: 82, h: 7, speed: 0.7 },
      { x: 282, y: 64, w: 74, h: 7, speed: 0.8 },
      { x: 396, y: 74, w: 70, h: 6, speed: 0.65 },
    ];
    this.fireflies = [];
    for (let i = 0; i < 20; i++) {
      this.fireflies.push({
        x: rng() * DW,
        y: 16 + rng() * 218,
        vx: (rng() - 0.5) * 5,
        vy: (rng() - 0.5) * 3,
        phase: rng() * Math.PI * 2,
        big: rng() > 0.55,
      });
    }
    this.drops = [];
    for (let i = 0; i < 150; i++) {
      this.drops.push({
        x: rng() * DW,
        y: rng() * DH,
        len: 5 + rng() * 6,
        speed: 135 + rng() * 85,
        phase: rng() * Math.PI * 2,
      });
    }
  }

  draw(ctx, cw, ch, dt = 1 / 60) {
    this.energy += (this.targetEnergy - this.energy) * Math.min(1, dt * 2.5);
    this.time += dt * (0.75 + this.energy * 0.5);
    const t = this.time;
    const b = this.bctx;

    // 1. Static baked architecture & sky
    b.drawImage(this.staticBuf, 0, 0);

    // 2. Twinkling stars
    for (const st of this.stars) {
      if (st.x > 325 && st.y < 54) continue;
      const a = 0.3 + 0.7 * Math.sin(t * st.speed + st.phase);
      b.fillStyle = `rgba(235,244,255,${(a * 0.72).toFixed(2)})`;
      b.fillRect(st.x, st.y, 1, 1);
    }

    // 3. Drifting moonlit clouds behind tower & branch
    b.save();
    b.globalAlpha = 0.76;
    for (const cl of this.clouds) {
      cl.x = (cl.x + cl.speed * dt) % (DW + cl.w * 2);
      drawRimCloud(b, cl.x - cl.w, cl.y, cl.w, cl.h);
    }
    b.restore();
    b.drawImage(this.staticBuf, 206, 0, 38, 90, 206, 0, 38, 90);
    b.drawImage(this.staticBuf, 320, 0, 160, 62, 320, 0, 160, 62);

    // 4. Fairy-lit arched canal bridge
    drawArchedBridge(b, t);

    // 5. Velvety liquid-glass canal water reflections
    const sampleH = 82;
    this.rctx.drawImage(this.buf, 0, WATER_Y - sampleH, DW, sampleH, 0, 0, DW, sampleH);
    px(b, 0, WATER_Y, DW, FOREGROUND_Y - WATER_Y, "#080e20");
    const wh = FOREGROUND_Y - WATER_Y;
    for (let dy = 0; dy < wh; dy++) {
      const srcY = Math.max(0, sampleH - 1 - Math.floor((dy / wh) * sampleH));
      const amp = 0.4 + (dy / wh) * 1.4;
      const shift = Math.round(Math.sin(dy * 0.36 + t * 1.8) * amp + Math.cos(dy * 0.16 - t * 0.9) * 0.6);
      // Darker, softer reflection so water feels deep and velvety
      b.globalAlpha = 0.30 * (1 - (dy / wh) * 0.45);
      b.drawImage(this.reflBuf, 0, srcY, DW, 1, shift, WATER_Y + dy, DW, 1);
    }
    b.globalAlpha = 1;

    // Fine dark water ripples + dappled golden lamp & cafe shimmer columns
    for (let y = WATER_Y + 1; y < FOREGROUND_Y; y += 2) {
      b.fillStyle = (y & 2) ? "rgba(6,10,24,0.44)" : "rgba(10,16,34,0.22)";
      b.fillRect(0, y, DW, 1);
    }
    const lampXs = [84, 254, 260, 310, 360, 442];
    for (const lx of lampXs) {
      for (let dy = 2; dy < wh - 4; dy += 3) {
        const w = 4 + Math.floor(Math.sin(dy * 0.6 + t * 2.1 + lx) * 3 + (dy / wh) * 6);
        const a = 0.28 * (1 - dy / wh);
        b.fillStyle = `rgba(255,222,140,${a.toFixed(2)})`;
        b.fillRect(lx - Math.floor(w / 2), WATER_Y + dy, Math.max(2, w), 1);
      }
    }

    // 6. Foreground houseboat + roof garden + heron
    drawHouseboat(b, t);

    // 7. Stone foreground embankment
    px(b, 0, FOREGROUND_Y, DW, DH - FOREGROUND_Y, "#1b1f2b");
    px(b, 0, FOREGROUND_Y, DW, 2, "#464c5e");
    px(b, 0, FOREGROUND_Y + 2, DW, 1, "#292e3d");
    for (let x = 10; x < DW; x += 42) {
      px(b, x, FOREGROUND_Y, 1, 3, "#212533");
    }

    // 8. Soft glowing bokeh fireflies / evening light motes
    for (const f of this.fireflies) {
      f.x = (f.x + f.vx * dt + DW) % DW;
      f.y = (f.y + f.vy * dt + FOREGROUND_Y) % FOREGROUND_Y;
      const glow = 0.4 + 0.6 * Math.sin(t * 2.0 + f.phase);
      if (f.big) {
        drawSoftGlow(b, f.x, f.y, 4.5, [255, 244, 180], glow * 0.38);
      }
      b.fillStyle = `rgba(255,248,210,${(glow * 0.92).toFixed(2)})`;
      b.fillRect(Math.floor(f.x), Math.floor(f.y), f.big ? 2 : 1, f.big ? 2 : 1);
    }

    // 9. Optional dynamic weather overlay
    const wx = this.weather.type;
    if (wx === "rain" || wx === "drizzle" || wx === "storm") {
      const count = wx === "drizzle" ? 60 : wx === "storm" ? 150 : 105;
      for (let i = 0; i < count; i++) {
        const d = this.drops[i];
        d.y += d.speed * dt;
        d.x -= 24 * dt;
        if (d.y > DH) {
          d.y = -d.len;
          d.x = (d.x + DW * 1.5) % DW;
        }
        b.fillStyle = "rgba(185,212,255,0.26)";
        b.fillRect(Math.floor(d.x), Math.floor(d.y), 1, Math.floor(d.len));
      }
    } else if (wx === "snow") {
      for (let i = 0; i < 95; i++) {
        const d = this.drops[i];
        d.y += 22 * dt;
        d.x += Math.sin(t * 1.3 + d.phase) * 9 * dt;
        if (d.y > DH) d.y = -2;
        b.fillStyle = "rgba(235,244,255,0.72)";
        b.fillRect(Math.floor((d.x + DW) % DW), Math.floor(d.y), 1, 1);
      }
    } else if (wx === "fog") {
      b.fillStyle = "rgba(180,198,224,0.11)";
      b.fillRect(0, QUAY_Y - 20, DW, 40);
    }

    // 10. Crisp pixel upscale (cover fit)
    const scale = Math.max(cw / DW, ch / DH);
    const dw = Math.ceil(DW * scale);
    const dh = Math.ceil(DH * scale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.buf, Math.floor((cw - dw) / 2), Math.floor((ch - dh) / 2), dw, dh);
  }
}
