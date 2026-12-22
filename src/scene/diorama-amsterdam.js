// Flagship 320x180 authored pixel-art diorama: Amsterdam Canal Night.
// Built on src/scene/kit.js — proves the visual bar for TARS's procedural
// engine (zero MP4s, 60fps, dynamic weather/energy/mood).

import {
  DW,
  DH,
  mulberry32,
  px,
  shadeHex,
  bakeDitheredSky,
  drawDitheredGlow,
  drawPixelMoon,
  drawRimCloud,
  drawTexturedFacade,
  drawDetailedWindow,
  drawPixelTree,
  drawStreetlamp,
  drawPixelText,
} from "./kit.js";

const QUAY_Y = 123;
const WATER_Y = 126;
const FOREGROUND_Y = 172;

// 14 distinct narrow Dutch canal houses with rich architectural colors & gable styles
const LEFT_HOUSES = [
  { x: -2, w: 17, h: 52, col: "#4a2a28", gable: "step", trim: "#c9c3b8", winW: 4, winH: 7 },
  { x: 15, w: 15, h: 56, col: "#313b4d", gable: "bell", trim: "#d4cec2", winW: 4, winH: 7 },
  { x: 30, w: 18, h: 61, col: "#6c362c", gable: "step", trim: "#d8d1c5", winW: 4, winH: 7 },
  { x: 48, w: 13, h: 54, col: "#5b5c62", gable: "neck", trim: "#d5d0c7", winW: 4, winH: 7 },
  { x: 61, w: 16, h: 59, col: "#5e3e2c", gable: "step", trim: "#c9c3b8", winW: 4, winH: 7 },
  { x: 77, w: 14, h: 50, col: "#253b35", gable: "bell", trim: "#c8c4bc", winW: 4, winH: 7 },
  { x: 91, w: 17, h: 55, col: "#4c5464", gable: "cornice", trim: "#dad5cc", winW: 4, winH: 7 },
  { x: 108, w: 14, h: 52, col: "#66312a", gable: "bell", trim: "#d6d0c6", winW: 4, winH: 7 },
  { x: 122, w: 17, h: 56, col: "#262b38", gable: "step", trim: "#c7c3ba", winW: 4, winH: 7 },
];

const RIGHT_HOUSES = [
  // Side-canal receding perspective houses behind the arched bridge
  { x: 204, w: 10, h: 35, col: "#3c2832", gable: "step", trim: "#9e989a", winW: 3, winH: 5, far: true },
  { x: 214, w: 11, h: 42, col: "#4e302e", gable: "bell", trim: "#ada7a2", winW: 3, winH: 5, far: true },
  { x: 225, w: 13, h: 52, col: "#6b382d", gable: "step", trim: "#d0cabf", winW: 4, winH: 7 },
  { x: 238, w: 16, h: 56, col: "#293345", gable: "bell", trim: "#d2ccc2", winW: 4, winH: 7 },
  { x: 254, w: 15, h: 54, col: "#5c4232", gable: "step", trim: "#d5cfc4", winW: 4, winH: 7 },
  { x: 269, w: 18, h: 60, col: "#6b352c", gable: "step", trim: "#dad4c9", winW: 4, winH: 7 },
  { x: 287, w: 14, h: 55, col: "#454c5a", gable: "cornice", trim: "#cfcac0", winW: 4, winH: 7 },
  { x: 301, w: 14, h: 53, col: "#243b34", gable: "bell", trim: "#d1cbc0", winW: 4, winH: 7 },
  { x: 315, w: 12, h: 56, col: "#64332b", gable: "step", trim: "#d0cabf", winW: 4, winH: 7 },
];

function drawDutchGable(ctx, x, topY, w, col, style, trim) {
  const dark = shadeHex(col, 0.8);
  const cx = x + Math.floor(w / 2);

  if (style === "step") {
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const inset = i * 2 + 1;
      const sw = Math.max(3, w - inset * 2);
      const sy = topY - (i + 1) * 3;
      px(ctx, x + inset, sy, sw, 3, col);
      px(ctx, x + inset, sy, sw, 1, trim);
      px(ctx, x + inset, sy, 1, 3, trim);
      px(ctx, x + inset + sw - 1, sy, 1, 3, dark);
    }
    // Hoist beam + attic window
    px(ctx, cx, topY - 13, 1, 2, "#241d1a");
    px(ctx, cx - 1, topY - 7, 3, 4, "#171d2e");
  } else if (style === "bell") {
    px(ctx, x + 2, topY - 4, w - 4, 4, col);
    px(ctx, x + 3, topY - 8, w - 6, 4, col);
    px(ctx, x + 5, topY - 11, Math.max(3, w - 10), 3, col);
    px(ctx, x + 2, topY - 4, 2, 1, trim);
    px(ctx, x + w - 4, topY - 4, 2, 1, trim);
    px(ctx, x + 5, topY - 11, Math.max(3, w - 10), 1, trim);
    px(ctx, cx - 1, topY - 6, 3, 3, "#171d2e");
  } else if (style === "neck") {
    px(ctx, x + 3, topY - 9, w - 6, 9, col);
    px(ctx, x + 3, topY - 9, w - 6, 1, trim);
    px(ctx, x + 1, topY - 3, 2, 3, trim);
    px(ctx, x + w - 3, topY - 3, 2, 3, trim);
    px(ctx, cx - 1, topY - 6, 3, 4, "#171d2e");
  } else {
    // Classic flat Amsterdam cornice with roof balustrade
    px(ctx, x - 1, topY - 2, w + 2, 2, trim);
    px(ctx, x, topY - 4, w, 2, dark);
  }
}

function drawHouse(ctx, h, rng) {
  const topY = QUAY_Y - h.h;
  drawTexturedFacade(ctx, h.x, topY, h.w, h.h, h.col, { brick: true, trim: h.trim });
  drawDutchGable(ctx, h.x, topY, h.w, h.col, h.gable, h.trim);

  const cols = h.w >= 16 ? 3 : 2;
  const colGap = Math.floor((h.w - cols * h.winW) / (cols + 1));
  const rowStep = h.far ? 8 : 11;
  const warmths = ["amber", "cream", "peach", "cool"];

  for (let wy = topY + 5; wy < QUAY_Y - 12; wy += rowStep) {
    for (let c = 0; c < cols; c++) {
      const wx = h.x + colGap + c * (h.winW + colGap);
      const lit = rng() < (h.far ? 0.35 : 0.48);
      const warmth = warmths[Math.floor(rng() * (rng() < 0.85 ? 3 : 4))];
      drawDetailedWindow(ctx, wx, wy, h.winW, h.winH, {
        lit,
        warmth,
        frame: h.far ? "#8f8b88" : "#ccc7bd",
        curtains: lit && !h.far && rng() < 0.35,
        flowers: !h.far && rng() < 0.25,
      });
    }
  }

  // Ground-floor door + stoop
  if (!h.far) {
    const dx = h.x + 2;
    const doorCol = rng() < 0.5 ? "#1b332c" : "#3b2220";
    px(ctx, dx, QUAY_Y - 10, 4, 10, "#bfb9ae");
    px(ctx, dx + 1, QUAY_Y - 9, 2, 9, doorCol);
    // Ground-floor parlor window
    if (h.w >= 14) {
      drawDetailedWindow(ctx, h.x + h.w - 7, QUAY_Y - 10, 5, 8, {
        lit: rng() < 0.55,
        warmth: "amber",
        curtains: true,
      });
    }
  }
}

function drawWesterkerkTower(ctx) {
  const tx = 142;
  const tw = 16;
  const baseY = QUAY_Y;

  // Lower stone pavilion next to tower
  drawTexturedFacade(ctx, 136, baseY - 27, 22, 27, "#82807a", { brick: false, trim: "#d6d1c6" });
  for (let i = 0; i < 3; i++) {
    drawDetailedWindow(ctx, 138 + i * 7, baseY - 22, 5, 8, { lit: i !== 1, warmth: "cream" });
    drawDetailedWindow(ctx, 138 + i * 7, baseY - 11, 5, 8, { lit: i === 2, warmth: "amber" });
  }

  // Main brick shaft (y: 52..96)
  drawTexturedFacade(ctx, tx, 52, tw, 45, "#783a2e", { brick: true, trim: "#dfd6c5" });
  // Sandstone vertical corner quoins
  for (let y = 54; y < 96; y += 4) {
    px(ctx, tx, y, 2, 2, "#cfc4b2");
    px(ctx, tx + tw - 2, y, 2, 2, "#b5a996");
  }
  // Tall recessed gothic lancet window
  px(ctx, tx + 5, 62, 6, 28, "#3e221e");
  px(ctx, tx + 6, 63, 4, 26, "#261618");
  px(ctx, tx + 7, 61, 2, 2, "#3e221e");
  px(ctx, tx + 7, 65, 2, 22, "#4a2a24");

  // Clock stage (y: 38..52) — warm sandstone
  px(ctx, tx - 1, 38, tw + 2, 14, "#d2c4aa");
  px(ctx, tx - 1, 38, tw + 2, 1, "#f0e5ce");
  px(ctx, tx + tw, 38, 1, 14, "#9e9078");
  // Royal blue clock face + gold hands
  const cx = tx + 8;
  const cy = 45;
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      if (dx * dx + dy * dy <= 16) {
        ctx.fillStyle = dx * dx + dy * dy > 11 ? "#e6c36a" : "#1c387a";
        ctx.fillRect(cx + dx, cy + dy, 1, 1);
      }
    }
  }
  // Gold clock hands (10:10)
  px(ctx, cx, cy - 2, 1, 3, "#ffe48f");
  px(ctx, cx, cy, 3, 1, "#ffe48f");

  // Upper belfry lantern (y: 23..38)
  px(ctx, tx + 2, 23, tw - 4, 15, "#d8cab0");
  px(ctx, tx + 1, 36, tw - 2, 2, "#b5a68e");
  px(ctx, tx + 5, 26, 6, 8, "#4a3e34");
  px(ctx, tx + 6, 27, 4, 6, "#8c7250");
  px(ctx, tx + 7, 28, 2, 4, "#ffd578"); // warm bell lantern glow

  // Iconic blue Imperial Crown dome (y: 13..23)
  px(ctx, tx + 3, 21, tw - 6, 2, "#e8c468");
  px(ctx, tx + 4, 15, tw - 8, 6, "#2454c4");
  px(ctx, tx + 5, 14, tw - 10, 2, "#3872f0");
  // Gold crown ribs
  px(ctx, tx + 5, 15, 1, 6, "#f5d370");
  px(ctx, tx + 8, 14, 1, 7, "#f5d370");
  px(ctx, tx + 10, 15, 1, 6, "#f5d370");

  // Golden weathervane spire (y: 4..14)
  px(ctx, tx + 7, 11, 2, 3, "#f2ce6b");
  px(ctx, tx + 8, 4, 1, 8, "#ffe48a");
  px(ctx, tx + 8, 5, 3, 2, "#ffd059");
}

function drawCafeBuilding(ctx) {
  const x = 158;
  const w = 23;
  const h = 44;
  const topY = QUAY_Y - h;
  drawTexturedFacade(ctx, x, topY, w, h, "#743c2c", { brick: true, trim: "#dfd6c7" });
  drawDutchGable(ctx, x, topY, w, "#743c2c", "step", "#dfd6c7");

  // Upper apartment windows
  for (let i = 0; i < 3; i++) {
    drawDetailedWindow(ctx, x + 2 + i * 7, topY + 6, 5, 7, { lit: i === 0, warmth: "cream" });
    drawDetailedWindow(ctx, x + 2 + i * 7, topY + 16, 5, 7, { lit: i !== 1, warmth: "amber", curtains: true });
  }

  // Ground-floor glowing CAFE storefront
  px(ctx, x + 1, QUAY_Y - 17, w - 2, 17, "#1e1210");
  // Signboard + razor-sharp pixel "CAFE"
  px(ctx, x + 2, QUAY_Y - 16, w - 4, 7, "#281713");
  drawPixelText(ctx, "CAFE", x + 4, QUAY_Y - 15, "#ffe48a");
  // Glowing warm interior windows + silhouettes
  px(ctx, x + 2, QUAY_Y - 8, 8, 8, "#ffd578");
  px(ctx, x + 3, QUAY_Y - 7, 6, 6, "#ffedba");
  px(ctx, x + 5, QUAY_Y - 5, 2, 4, "#6e3f24"); // seated patron silhouette
  px(ctx, x + 11, QUAY_Y - 8, 4, 8, "#3e2218"); // café door
  px(ctx, x + 12, QUAY_Y - 7, 2, 4, "#ffcf70");
  px(ctx, x + 16, QUAY_Y - 8, 5, 8, "#ffd578");
  px(ctx, x + 17, QUAY_Y - 7, 3, 6, "#ffedba");

  drawDitheredGlow(ctx, x + 11, QUAY_Y - 3, 22, [255, 205, 110], 0.30);
}

function drawArchedBridge(ctx, t) {
  const x0 = 178;
  const x1 = 236;
  const cx = (x0 + x1) / 2;
  const span = x1 - x0;

  // Stone bridge body & arch cutout
  for (let x = x0; x <= x1; x++) {
    const u = ((x - cx) / (span / 2)); // -1..1
    const deckY = Math.round(QUAY_Y - 7 + u * u * 6);
    const archY = Math.round(QUAY_Y - 1 + u * u * 10);
    const bottomY = WATER_Y;

    // Railing
    px(ctx, x, deckY - 3, 1, 1, "#9c948c");
    if ((x & 1) === 0) px(ctx, x, deckY - 2, 1, 2, "#635c5a");

    // Brick bridge deck
    px(ctx, x, deckY, 1, Math.max(1, Math.min(bottomY, archY) - deckY), "#5b3b38");
    px(ctx, x, deckY, 1, 1, "#b8afa4");

    // Dark arch opening over canal
    if (archY < bottomY) {
      px(ctx, x, archY, 1, bottomY - archY, "#090f22");
      px(ctx, x, archY, 1, 1, "#d8cfbe"); // lit stone arch rim
    }
  }

  // Animated glowing fairy lights along the bridge railing with soft warm halo
  for (let x = x0 + 2; x <= x1 - 2; x += 3) {
    const u = (x - cx) / (span / 2);
    const ly = Math.round(QUAY_Y - 10 + u * u * 6);
    const tw = 0.72 + 0.28 * Math.sin(t * 2.2 + x * 0.4);
    ctx.fillStyle = `rgba(255,215,120,${(tw * 0.22).toFixed(2)})`;
    ctx.fillRect(x - 1, ly - 1, 3, 3);
    ctx.fillStyle = `rgba(255,238,175,${tw.toFixed(2)})`;
    ctx.fillRect(x, ly, 1, 1);
  }
}

function drawHouseboat(ctx, t) {
  const bob = Math.round(Math.sin(t * 1.1) * 0.7);
  const bx = 2;
  const bw = 100;
  const hullY = 156 + bob;
  const cabinY = 139 + bob;

  // Cabin wall (deep Dutch canal green)
  px(ctx, bx, cabinY, bw, 17, "#243a2e");
  px(ctx, bx, cabinY, bw, 2, "#3a5744");
  px(ctx, bx, cabinY + 16, bw, 1, "#16241d");

  // 4 cozy houseboat windows + wooden cabin door
  const wins = [
    { x: bx + 6, w: 12, h: 11, lit: true, plant: true },
    { x: bx + 23, w: 11, h: 11, lit: true, plant: false },
    { x: bx + 39, w: 11, h: 11, lit: true, plant: false },
    { x: bx + 55, w: 11, h: 11, lit: false, plant: false },
    { x: bx + 71, w: 11, h: 11, lit: true, plant: true },
  ];
  for (const w of wins) {
    px(ctx, w.x, cabinY + 3, w.w, w.h, "#c4baa6");
    if (w.lit) {
      px(ctx, w.x + 1, cabinY + 4, w.w - 2, w.h - 2, "#ffcf78");
      px(ctx, w.x + 1, cabinY + 4, w.w - 2, 4, "#ffebb0");
      // Curtain edge
      px(ctx, w.x + 1, cabinY + 4, 2, w.h - 3, "#a86240");
      if (w.plant) {
        px(ctx, w.x + 4, cabinY + 10, 4, 3, "#2f6b3c");
        px(ctx, w.x + 5, cabinY + 9, 2, 2, "#4b914d");
      }
    } else {
      px(ctx, w.x + 1, cabinY + 4, w.w - 2, w.h - 2, "#131b2c");
    }
  }
  // Wooden door + red/white lifebuoy ring on stern
  px(ctx, bx + 85, cabinY + 3, 7, 13, "#6b442a");
  px(ctx, bx + 86, cabinY + 4, 5, 5, "#ffdc8a");
  px(ctx, bx + 95, cabinY + 7, 4, 4, "#d93b3b");
  px(ctx, bx + 96, cabinY + 8, 2, 2, "#243a2e");
  px(ctx, bx + 95, cabinY + 8, 1, 1, "#f2efe9");
  px(ctx, bx + 98, cabinY + 8, 1, 1, "#f2efe9");

  // Dark hull + brass portholes
  px(ctx, bx - 1, hullY, bw + 4, 8, "#181d26");
  px(ctx, bx, hullY, bw + 2, 1, "#4c5460");
  px(ctx, bx, hullY + 6, bw + 1, 2, "#6c2c2c"); // red waterline stripe
  // Warm brass porthole lights
  px(ctx, bx + 36, hullY + 2, 3, 3, "#ffd778");
  px(ctx, bx + 78, hullY + 2, 4, 4, "#ffe394");
  drawDitheredGlow(ctx, bx + 80, hullY + 4, 9, [255, 215, 130], 0.22);

  // Roof garden: organic potted plants, flowers, tiny wooden chair
  // Left terracotta pot + leafy shrub
  px(ctx, bx + 5, cabinY - 4, 7, 4, "#7a4432");
  px(ctx, bx + 4, cabinY - 5, 9, 1, "#9c5c44");
  const bush = [[bx + 6, cabinY - 8], [bx + 8, cabinY - 9], [bx + 10, cabinY - 8], [bx + 7, cabinY - 6], [bx + 9, cabinY - 6]];
  for (const [px0, py0] of bush) {
    px(ctx, px0, py0, 3, 2, "#245430");
    px(ctx, px0 + 1, py0, 1, 1, "#45874a");
  }
  // Center flower planter box
  px(ctx, bx + 24, cabinY - 3, 15, 3, "#5a3d2d");
  px(ctx, bx + 25, cabinY - 4, 13, 1, "#2a5c34");
  px(ctx, bx + 26, cabinY - 5, 2, 1, "#eb6b7f");
  px(ctx, bx + 30, cabinY - 5, 2, 1, "#f5cc58");
  px(ctx, bx + 34, cabinY - 5, 2, 1, "#a675f0");
  // Tiny wooden deck chair
  px(ctx, bx + 73, cabinY - 6, 1, 6, "#785338");
  px(ctx, bx + 73, cabinY - 3, 5, 1, "#8f6545");
  px(ctx, bx + 77, cabinY - 3, 1, 3, "#785338");
  // Right slender potted tree
  px(ctx, bx + 85, cabinY - 4, 5, 4, "#6b4332");
  px(ctx, bx + 87, cabinY - 8, 1, 4, "#473128");
  px(ctx, bx + 85, cabinY - 11, 5, 4, "#245430");
  px(ctx, bx + 86, cabinY - 12, 3, 2, "#468749");
  px(ctx, bx + 84, cabinY - 9, 7, 2, "#1c4228");

  // Standing Grey Heron perched on the houseboat roof (slender S-neck + beak)
  const hx = bx + 58;
  const hy = cabinY;
  const headShift = Math.sin(t * 0.7) > 0.75 ? 1 : 0;
  px(ctx, hx, hy - 8, 1, 8, "#bda668"); // legs
  px(ctx, hx + 2, hy - 8, 1, 8, "#bda668");
  px(ctx, hx - 3, hy - 13, 8, 5, "#8799b0"); // body
  px(ctx, hx - 4, hy - 12, 6, 3, "#b9c8da"); // wing light
  px(ctx, hx - 5, hy - 10, 2, 2, "#546378"); // tail feathers
  px(ctx, hx + 3, hy - 16, 2, 4, "#dce4ee"); // lower neck
  px(ctx, hx + 2, hy - 19, 2, 4, "#e8eef5"); // upper S-neck
  px(ctx, hx + 2 + headShift, hy - 20, 4, 2, "#f4f7fb"); // head
  px(ctx, hx + 2 + headShift, hy - 20, 1, 1, "#2a3345"); // crest
  px(ctx, hx + 6 + headShift, hy - 19, 4, 1, "#f2b84b"); // beak
  // Subtle warm hull reflection glow in water below porthole
  drawDitheredGlow(ctx, bx + 80, hullY + 9, 8, [255, 200, 110], 0.16);
}

function drawOverhangingBranch(ctx, rng) {
  // Airy gnarled overhanging branch in upper-right corner with sky peeking through
  // Main crooked bough
  for (let i = 0; i < 110; i++) {
    const x = DW - 1 - i;
    const y = Math.round(2 + Math.sin(i * 0.05) * 4 + (i < 40 ? i * 0.25 : 10 + (i - 40) * 0.08));
    px(ctx, x, y, 2, i < 35 ? 3 : 2, "#091214");
    if (i % 18 === 6) {
      // Twigs drooping down
      for (let t = 0; t < 12; t++) {
        px(ctx, x - Math.floor(t * 0.4), y + t, 1, 1, "#0b1617");
      }
    }
  }
  // Scattered dappled leaf clusters (sky visible between clusters)
  const clusters = [
    [224, 9, 7], [239, 13, 8], [255, 7, 9], [268, 16, 9],
    [284, 11, 10], [298, 20, 10], [312, 14, 11], [278, 26, 7],
    [248, 21, 6], [295, 31, 7], [313, 29, 8],
  ];
  for (const [cx, cy, r] of clusters) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 > r * r) continue;
        // High porosity so leaves look delicate and organic
        if (rng() < 0.34 || (d2 > (r - 2) * (r - 2) && rng() < 0.6)) continue;
        if (cy + dy < 0 || cx + dx >= DW) continue;
        ctx.fillStyle = rng() < 0.28 ? "#2b4d32" : rng() < 0.68 ? "#142921" : "#091516";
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

    // Pre-baked static scene above the waterline (sky, architecture, trees, lamps, branch)
    this.staticBuf = document.createElement("canvas");
    this.staticBuf.width = DW;
    this.staticBuf.height = DH;
    this.sctx = this.staticBuf.getContext("2d", { alpha: false });

    // Scratch buffer for water reflection scanlines
    this.reflBuf = document.createElement("canvas");
    this.reflBuf.width = DW;
    this.reflBuf.height = 60;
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

    // 1. Dithered deep Amsterdam night sky
    const sky = bakeDitheredSky(DW, DH, QUAY_Y, "#060a1c", "#0e1736", "#1c284e");
    ctx.drawImage(sky, 0, 0);

    // 2. Crescent moon
    drawPixelMoon(ctx, 50, 26, 6, true);

    // 3. Distant dark treeline behind the side-canal gap
    drawPixelTree(ctx, 198, QUAY_Y - 2, 11, 71, false);

    // 4. Westerkerk clock tower centerpiece
    drawWesterkerkTower(ctx);

    // 5. Left & right canal houses + glowing corner CAFE
    for (const h of LEFT_HOUSES) drawHouse(ctx, h, rng);
    drawCafeBuilding(ctx);
    for (const h of RIGHT_HOUSES) drawHouse(ctx, h, rng);

    // 6. Canal quay stone embankment
    px(ctx, 0, QUAY_Y, DW, 3, "#4e4d57");
    px(ctx, 0, QUAY_Y, DW, 1, "#82808b");

    // 7. Canal trees + warm vintage streetlamps illuminating lower canopies
    drawPixelTree(ctx, 22, QUAY_Y, 13, 11, true);
    drawPixelTree(ctx, 88, QUAY_Y, 14, 22, true);
    drawPixelTree(ctx, 276, QUAY_Y, 13, 33, true);
    drawStreetlamp(ctx, 57, QUAY_Y, 14);
    drawStreetlamp(ctx, 173, QUAY_Y, 14);
    drawStreetlamp(ctx, 240, QUAY_Y, 14);
    drawStreetlamp(ctx, 294, QUAY_Y, 14);

    // 8. Overhanging foreground tree branch (top-right framing)
    drawOverhangingBranch(ctx, rng);
  }

  _initDynamic() {
    const rng = mulberry32(99117);
    // Stars
    this.stars = [];
    for (let i = 0; i < 42; i++) {
      this.stars.push({
        x: Math.floor(rng() * DW),
        y: Math.floor(rng() * 56),
        phase: rng() * Math.PI * 2,
        speed: 0.8 + rng() * 1.6,
      });
    }
    // Moonlit rim-lit clouds
    this.clouds = [
      { x: 18, y: 31, w: 62, h: 6, speed: 0.7 },
      { x: 96, y: 46, w: 54, h: 5, speed: 0.55 },
      { x: 188, y: 42, w: 48, h: 5, speed: 0.65 },
      { x: 268, y: 48, w: 46, h: 4, speed: 0.5 },
    ];
    // Warm golden fireflies / floating evening motes
    this.fireflies = [];
    for (let i = 0; i < 16; i++) {
      this.fireflies.push({
        x: rng() * DW,
        y: 12 + rng() * 145,
        vx: (rng() - 0.5) * 4,
        vy: (rng() - 0.5) * 2.5,
        phase: rng() * Math.PI * 2,
        big: rng() > 0.6,
      });
    }
    // Weather particles (rain / snow)
    this.drops = [];
    for (let i = 0; i < 120; i++) {
      this.drops.push({
        x: rng() * DW,
        y: rng() * DH,
        len: 4 + rng() * 5,
        speed: 95 + rng() * 65,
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

    // 2. Twinkling stars in upper sky (avoiding overhanging branch)
    for (const st of this.stars) {
      if (st.x > 215 && st.y < 36) continue;
      const a = 0.35 + 0.65 * Math.sin(t * st.speed + st.phase);
      b.fillStyle = `rgba(235,244,255,${(a * 0.75).toFixed(2)})`;
      b.fillRect(st.x, st.y, 1, 1);
    }

    // 3. Slowly drifting rim-lit clouds (behind tower/houses — subtle alpha)
    b.save();
    b.globalAlpha = 0.75;
    for (const cl of this.clouds) {
      cl.x = (cl.x + cl.speed * dt) % (DW + cl.w * 2);
      drawRimCloud(b, cl.x - cl.w, cl.y, cl.w, cl.h);
    }
    b.restore();

    // Re-stamp tower top & overhanging branch over clouds so clouds drift behind them
    b.drawImage(this.staticBuf, 136, 0, 26, 60, 136, 0, 26, 60);
    b.drawImage(this.staticBuf, 212, 0, 108, 42, 212, 0, 108, 42);

    // 4. Fairy-lit arched canal bridge
    drawArchedBridge(b, t);

    // 5. Animated canal water reflections (calm liquid-glass horizontal shimmer)
    const sampleH = 54;
    this.rctx.drawImage(this.buf, 0, WATER_Y - sampleH, DW, sampleH, 0, 0, DW, sampleH);
    px(b, 0, WATER_Y, DW, FOREGROUND_Y - WATER_Y, "#091024");
    const wh = FOREGROUND_Y - WATER_Y;
    for (let dy = 0; dy < wh; dy++) {
      const srcY = Math.max(0, sampleH - 1 - Math.floor((dy / wh) * sampleH));
      const amp = 0.35 + (dy / wh) * 1.15;
      const shift = Math.round(Math.sin(dy * 0.42 + t * 1.8) * amp + Math.cos(dy * 0.19 - t * 0.9) * 0.5);
      b.globalAlpha = 0.38 * (1 - (dy / wh) * 0.42);
      b.drawImage(this.reflBuf, 0, srcY, DW, 1, shift, WATER_Y + dy, DW, 1);
    }
    b.globalAlpha = 1;

    // Deep dark-navy water ripple bars + warm golden lamp & cafe shimmer dashes
    for (let y = WATER_Y + 1; y < FOREGROUND_Y; y += 2) {
      b.fillStyle = (y & 2) ? "rgba(7,12,28,0.42)" : "rgba(11,18,38,0.22)";
      b.fillRect(0, y, DW, 1);
    }
    const lampXs = [57, 169, 173, 207, 240, 294];
    for (const lx of lampXs) {
      for (let dy = 2; dy < wh - 4; dy += 3) {
        const w = 3 + Math.floor(Math.sin(dy * 0.7 + t * 2.2 + lx) * 2.5 + (dy / wh) * 4);
        const a = 0.24 * (1 - dy / wh);
        b.fillStyle = `rgba(255,222,140,${a.toFixed(2)})`;
        b.fillRect(lx - Math.floor(w / 2), WATER_Y + dy, Math.max(2, w), 1);
      }
    }

    // 6. Foreground houseboat + roof garden + heron
    drawHouseboat(b, t);

    // 7. Stone foreground embankment (bottom edge grounding)
    px(b, 0, FOREGROUND_Y, DW, DH - FOREGROUND_Y, "#1e222e");
    px(b, 0, FOREGROUND_Y, DW, 2, "#4b5163");
    px(b, 0, FOREGROUND_Y + 2, DW, 1, "#2c3140");
    for (let x = 6; x < DW; x += 28) {
      px(b, x, FOREGROUND_Y, 1, 2, "#232735");
    }

    // 8. Floating warm fireflies / evening light motes
    for (const f of this.fireflies) {
      f.x = (f.x + f.vx * dt + DW) % DW;
      f.y = (f.y + f.vy * dt + FOREGROUND_Y) % FOREGROUND_Y;
      const glow = 0.4 + 0.6 * Math.sin(t * 2.2 + f.phase);
      if (f.big) {
        b.fillStyle = `rgba(255,244,180,${(glow * 0.28).toFixed(2)})`;
        b.fillRect(Math.floor(f.x) - 1, Math.floor(f.y) - 1, 3, 3);
      }
      b.fillStyle = `rgba(255,248,205,${(glow * 0.9).toFixed(2)})`;
      b.fillRect(Math.floor(f.x), Math.floor(f.y), 1, 1);
    }

    // 9. Optional dynamic weather overlay (rain / drizzle / snow / fog / storm)
    const wx = this.weather.type;
    if (wx === "rain" || wx === "drizzle" || wx === "storm") {
      const count = wx === "drizzle" ? 50 : wx === "storm" ? 120 : 85;
      for (let i = 0; i < count; i++) {
        const d = this.drops[i];
        d.y += d.speed * dt;
        d.x -= 18 * dt;
        if (d.y > DH) {
          d.y = -d.len;
          d.x = (d.x + DW * 1.5) % DW;
        }
        b.fillStyle = "rgba(185,212,255,0.28)";
        b.fillRect(Math.floor(d.x), Math.floor(d.y), 1, Math.floor(d.len));
      }
    } else if (wx === "snow") {
      for (let i = 0; i < 75; i++) {
        const d = this.drops[i];
        d.y += 16 * dt;
        d.x += Math.sin(t * 1.4 + d.phase) * 7 * dt;
        if (d.y > DH) d.y = -2;
        b.fillStyle = "rgba(235,244,255,0.72)";
        b.fillRect(Math.floor((d.x + DW) % DW), Math.floor(d.y), 1, 1);
      }
    } else if (wx === "fog") {
      b.fillStyle = "rgba(180,198,224,0.12)";
      b.fillRect(0, QUAY_Y - 14, DW, 28);
    }

    // 10. Crisp pixel upscale (cover fit) onto display canvas
    const scale = Math.max(cw / DW, ch / DH);
    const dw = Math.ceil(DW * scale);
    const dh = Math.ceil(DH * scale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.buf, Math.floor((cw - dw) / 2), Math.floor((ch - dh) / 2), dw, dh);
  }
}
