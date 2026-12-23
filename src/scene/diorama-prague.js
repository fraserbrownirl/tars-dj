// Flagship 480x270 authored pixel-art diorama: Prague (Charles Bridge & Vltava).
// Built on src/scene/kit.js — baroque terracotta rooftops, glowing Prague Castle
// & St. Vitus Cathedral on Hradčany hill, gothic Charles Bridge with statues &
// golden gas lamps, Old Town Bridge Tower, riverside BAR, and velvety Vltava reflections.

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

const QUAY_Y = 188;
const WATER_Y = 192;
const FOREGROUND_Y = 258;

// Lesser Town (Malá Strana) baroque riverside buildings under the castle hill
const TOWN_HOUSES = [
  { x: 108, w: 30, h: 48, col: "#7a4c3a", roof: "#6e2e28", winW: 5, winH: 8 },
  { x: 138, w: 26, h: 42, col: "#856a46", roof: "#662c26", winW: 5, winH: 8 },
  { x: 164, w: 32, h: 52, col: "#6b5548", roof: "#5c2a26", winW: 5, winH: 8 },
  { x: 196, w: 28, h: 44, col: "#7d5d44", roof: "#6e302a", winW: 5, winH: 8 },
  { x: 224, w: 30, h: 49, col: "#5a635a", roof: "#5a2824", winW: 5, winH: 8 },
  { x: 254, w: 28, h: 46, col: "#7a4938", roof: "#6b2d28", winW: 5, winH: 8 },
  { x: 282, w: 32, h: 54, col: "#8a6842", roof: "#642b26", winW: 5, winH: 8 },
  { x: 314, w: 28, h: 47, col: "#664940", roof: "#5d2925", winW: 5, winH: 8 },
  { x: 342, w: 34, h: 52, col: "#735846", roof: "#682c26", winW: 5, winH: 8 },
  { x: 376, w: 30, h: 58, col: "#5e4038", roof: "#562522", winW: 5, winH: 8 },
  { x: 406, w: 34, h: 62, col: "#7a533c", roof: "#662a24", winW: 6, winH: 9 },
  { x: 440, w: 42, h: 68, col: "#4f3a36", roof: "#4c2220", winW: 6, winH: 9 },
];

function drawPragueCastleHill(ctx) {
  // Silhouetted Hradčany wooded hillside rising behind Malá Strana (x: 110..395)
  for (let x = 95; x < 410; x++) {
    const u = (x - 245) / 155;
    const hillH = Math.max(0, Math.round((1 - u * u) * 76 + Math.sin(x * 0.045) * 4));
    if (hillH > 0) {
      px(ctx, x, QUAY_Y - 36 - hillH, 1, hillH + 36, "#14192b");
    }
  }

  // Prague Castle long glowing palatial wall (x: 156..336, y: 74..98)
  const cy = 78;
  px(ctx, 154, cy, 184, 24, "#5d5044");
  px(ctx, 154, cy, 184, 2, "#877664");
  px(ctx, 152, cy - 4, 188, 4, "#4b2624"); // red castle roofline
  // Warm floodlit palace gallery windows
  for (let wx = 160; wx < 332; wx += 8) {
    const lit = (wx / 8) % 3 !== 0;
    px(ctx, wx, cy + 5, 4, 6, lit ? "#f2c66d" : "#252028");
    px(ctx, wx, cy + 14, 4, 5, lit ? "#d9a452" : "#201c24");
  }
  drawSoftGlow(ctx, 246, cy + 6, 72, [255, 206, 120], 0.20);

  // St. Vitus Cathedral rising majestically behind the palace wall (cx = 238)
  const cx = 238;
  // Main cathedral nave & flying buttresses
  px(ctx, cx - 32, cy - 22, 64, 24, "#48424a");
  px(ctx, cx - 34, cy - 24, 68, 3, "#6d6670");
  for (let bx = cx - 28; bx <= cx + 26; bx += 7) {
    px(ctx, bx, cy - 30, 2, 10, "#5e5760");
    px(ctx, bx, cy - 33, 1, 4, "#857d88"); // gothic pinnacles
  }

  // Twin gothic front spires (left of main south tower)
  for (const sx of [cx - 24, cx - 10]) {
    px(ctx, sx - 4, cy - 44, 8, 24, "#5a5256");
    px(ctx, sx - 3, cy - 52, 6, 8, "#6b6164");
    for (let i = 0; i < 18; i++) {
      const hw = Math.max(1, Math.round((1 - i / 18) * 3));
      px(ctx, sx - hw, cy - 52 - i, hw * 2, 1, "#3b3a44");
    }
    px(ctx, sx, cy - 73, 1, 4, "#f0cb6e"); // golden finial
  }

  // Great South Tower (renaissance copper dome + warm clock lantern)
  const tx = cx + 14;
  px(ctx, tx - 6, cy - 50, 12, 30, "#6e5f50");
  px(ctx, tx - 5, cy - 46, 10, 12, "#87745e");
  px(ctx, tx - 2, cy - 43, 4, 6, "#f7cf78"); // lit belfry arch
  // Copper baroque onion dome
  px(ctx, tx - 5, cy - 58, 10, 8, "#2c4c48");
  px(ctx, tx - 3, cy - 64, 6, 6, "#37605a");
  px(ctx, tx - 1, cy - 72, 2, 8, "#e6c368");
  drawSoftGlow(ctx, cx, cy - 28, 48, [255, 215, 135], 0.24);
}

function drawOldTownBridgeTower(ctx) {
  // Iconic Gothic Old Town Bridge Tower framing the left bank (x: 24..80)
  const tx = 34;
  const tw = 40;
  const baseY = QUAY_Y;

  // Stone tower body
  drawTexturedFacade(ctx, tx, baseY - 104, tw, 104, "#4b464c", { brick: true, trim: "#7c767c" });
  // Gothic archway leading onto Charles Bridge
  px(ctx, tx + 11, baseY - 34, 18, 34, "#12131c");
  px(ctx, tx + 13, baseY - 39, 14, 6, "#12131c");
  px(ctx, tx + 16, baseY - 42, 8, 4, "#12131c");
  // Warm golden lantern hanging inside the arch
  px(ctx, tx + 19, baseY - 35, 2, 4, "#ffe494");
  drawSoftGlow(ctx, tx + 20, baseY - 31, 18, [255, 210, 115], 0.34);

  // Decorative stone trefoil niches & heraldic shields
  for (let i = 0; i < 3; i++) {
    px(ctx, tx + 6 + i * 11, baseY - 78, 6, 12, "#2c2930");
    px(ctx, tx + 7 + i * 11, baseY - 76, 4, 8, i === 1 ? "#eab85c" : "#3b363e");
  }
  // Upper gallery cornice + corner turrets
  px(ctx, tx - 2, baseY - 106, tw + 4, 4, "#6b656c");
  // Steep hipped slate Gothic roof + 4 corner mini-spires
  for (let i = 0; i < 34; i++) {
    const inset = Math.floor((i / 34) * 14);
    px(ctx, tx - 1 + inset, baseY - 106 - i, tw + 2 - inset * 2, 1, i % 4 === 0 ? "#242938" : "#1c202e");
  }
  // Corner pinnacles + golden roof ridge finials
  for (const px0 of [tx - 1, tx + tw - 1]) {
    px(ctx, px0, baseY - 122, 3, 16, "#2c3142");
    px(ctx, px0 + 1, baseY - 127, 1, 5, "#f0ca68");
  }
  px(ctx, tx + 13, baseY - 144, 1, 5, "#f2ce6e");
  px(ctx, tx + 26, baseY - 144, 1, 5, "#f2ce6e");

  // Warm Old Town house tucked to the far left of the tower
  drawTexturedFacade(ctx, -4, baseY - 74, 38, 74, "#6e3c2e", { brick: true, trim: "#cfc6b8" });
  px(ctx, -4, baseY - 82, 38, 8, "#4c2220");
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      drawDetailedWindow(ctx, 2 + c * 11, baseY - 66 + r * 17, 6, 10, {
        lit: (r + c) % 2 === 0,
        warmth: r === 2 ? "amber" : "dim",
        curtains: true,
      });
    }
  }
  // Cozy riverside BAR storefront on the left quay
  px(ctx, 2, baseY - 22, 28, 22, "#1c1210");
  drawPixelText(ctx, "BAR", 10, baseY - 20, "#ffe48a", 1);
  px(ctx, 4, baseY - 12, 10, 12, "#f5c66c");
  px(ctx, 5, baseY - 11, 8, 10, "#ffe8ad");
  px(ctx, 16, baseY - 12, 12, 12, "#f5c66c");
  px(ctx, 17, baseY - 11, 10, 10, "#ffe8ad");
  drawSoftGlow(ctx, 16, baseY - 6, 26, [255, 200, 105], 0.30);
}

function drawBaroqueTown(ctx, rng) {
  const warmths = ["amber", "dim", "peach", "cream", "dim", "cool"];
  for (const h of TOWN_HOUSES) {
    const topY = QUAY_Y - h.h;
    // Pitched red-terracotta Prague roof + dormer windows
    for (let i = 0; i < 12; i++) {
      const inset = Math.floor((i / 12) * 6);
      px(ctx, h.x + inset, topY - i, h.w - inset * 2, 1, i % 3 === 0 ? shadeHex(h.roof, 0.85) : h.roof);
    }
    // Tiny roof dormer
    px(ctx, h.x + Math.floor(h.w / 2) - 2, topY - 8, 5, 5, h.col);
    px(ctx, h.x + Math.floor(h.w / 2) - 1, topY - 7, 3, 3, rng() < 0.4 ? "#f0c268" : "#181d2c");

    drawTexturedFacade(ctx, h.x, topY, h.w, h.h, h.col, { brick: true, trim: "#cfc4b2" });

    const cols = h.w >= 30 ? 3 : 2;
    const gap = Math.max(2, Math.floor((h.w - cols * h.winW) / (cols + 1)));
    for (let wy = topY + 6; wy < QUAY_Y - 12; wy += 13) {
      for (let c = 0; c < cols; c++) {
        const wx = h.x + gap + c * (h.winW + gap);
        const lit = rng() < 0.36;
        drawDetailedWindow(ctx, wx, wy, h.winW, h.winH, {
          lit,
          warmth: warmths[Math.floor(rng() * warmths.length)],
          frame: "#c7bdb0",
          curtains: lit && rng() < 0.35,
        });
      }
    }
  }
}

function drawCharlesBridge(ctx, t) {
  // Sweeping gothic stone bridge from Old Town Tower (x=72) across Vltava to right bank (x=480)
  const deckY = QUAY_Y - 12;
  const arches = [110, 178, 246, 314, 382, 448];

  // Solid stone bridge deck & parapet
  px(ctx, 72, deckY, DW - 72, WATER_Y - deckY, "#4c474c");
  px(ctx, 72, deckY, DW - 72, 2, "#7d7678");
  px(ctx, 72, deckY - 4, DW - 72, 4, "#3b373e");
  px(ctx, 72, deckY - 4, DW - 72, 1, "#6b6468");

  // Cut out gothic semi-circular arches over the Vltava
  for (const ax of arches) {
    const r = 24;
    for (let dx = -r; dx <= r; dx++) {
      const archH = Math.round(Math.sqrt(r * r - dx * dx) * 0.68);
      const yTop = WATER_Y - archH;
      if (archH > 1) {
        px(ctx, ax + dx, yTop, 1, archH, "#080d1e");
        px(ctx, ax + dx, yTop, 1, 1, "#9a928c"); // stone voussoir arch ring
      }
    }
    // Weathered stone ice-breaker pier between arches
    const pierX = ax + 34;
    if (pierX < DW - 8) {
      px(ctx, pierX - 4, deckY + 6, 8, WATER_Y - deckY - 6, "#3a353c");
      px(ctx, pierX - 2, deckY + 8, 2, WATER_Y - deckY - 8, "#595258");

      // Silhouetted Baroque statue on pedestal above each pier
      px(ctx, pierX - 3, deckY - 10, 6, 6, "#2c2934");
      px(ctx, pierX - 2, deckY - 18, 4, 8, "#1d1b26");
      px(ctx, pierX - 4, deckY - 16, 8, 2, "#1d1b26"); // outstretched statue arms/cross
      px(ctx, pierX - 1, deckY - 21, 2, 3, "#1d1b26");

      // Warm vintage bridge gas lantern next to statue
      const lx = pierX + 10;
      px(ctx, lx, deckY - 14, 1, 10, "#1c1e28");
      const tw = 0.85 + 0.15 * Math.sin(t * 2.4 + lx);
      px(ctx, lx - 1, deckY - 16, 3, 3, "#ffe494");
      px(ctx, lx, deckY - 15, 1, 1, "#fffdf0");
      drawSoftGlow(ctx, lx, deckY - 14, 16, [255, 206, 115], 0.28 * tw);
    }
  }
}

function drawOverhangingOak(ctx, rng) {
  // Subtle autumn-tinted dark oak branch framing the top-right sky
  for (let i = 0; i < 150; i++) {
    const x = DW - 1 - i;
    const y = Math.round(4 + Math.sin(i * 0.04) * 5 + (i < 55 ? i * 0.22 : 12 + (i - 55) * 0.06));
    px(ctx, x, y, 2, i < 45 ? 3 : 2, "#121016");
  }
  const clusters = [
    [345, 14, 10], [370, 20, 12], [395, 12, 13], [420, 22, 14],
    [448, 16, 15], [468, 28, 14], [428, 36, 10], [385, 30, 9],
  ];
  for (const [cx, cy, r] of clusters) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 > r * r) continue;
        if (rng() < 0.38 || (d2 > (r - 2.5) * (r - 2.5) && rng() < 0.62)) continue;
        if (cy + dy < 0 || cx + dx >= DW) continue;
        // Deep bronze / nocturnal autumn foliage
        ctx.fillStyle = rng() < 0.24 ? "#5e3d28" : rng() < 0.62 ? "#2c2224" : "#13121c";
        ctx.fillRect(cx + dx, cy + dy, 1, 1);
      }
    }
  }
}

export class PragueDiorama {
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
    this.reflBuf.height = 88;
    this.rctx = this.reflBuf.getContext("2d", { alpha: false });

    this.time = 0;
    this.energy = 0.45;
    this.targetEnergy = 0.45;
    this.weather = { type: "snow", intensity: 0.36 };

    this._bakeStatic();
    this._initDynamic();
  }

  setLiveState({ energy, weather } = {}) {
    if (typeof energy === "number" && Number.isFinite(energy)) {
      this.targetEnergy = Math.max(0, Math.min(1, energy));
    }
    if (weather && typeof weather === "object") {
      this.weather = {
        type: weather.type || "snow",
        intensity: typeof weather.intensity === "number" ? weather.intensity : 0.4,
      };
    }
  }

  _bakeStatic() {
    const ctx = this.sctx;
    const rng = mulberry32(1442026);

    // 1. Deep nocturnal indigo-violet Prague sky
    const sky = bakeDitheredSky(DW, DH, QUAY_Y, "#06081a", "#111636", "#2c2142");
    ctx.drawImage(sky, 0, 0);

    // 2. Full glowing Prague moon
    drawPixelMoon(ctx, 118, 38, 10, false);

    // 3. Prague Castle & St. Vitus Cathedral on Hradčany Hill
    drawPragueCastleHill(ctx);

    // Soft atmospheric valley mist between castle hill and riverside town
    drawSoftGlow(ctx, 250, QUAY_Y - 46, 120, [56, 46, 86], 0.28);

    // 4. Malá Strana baroque houses + riverside trees
    drawBaroqueTown(ctx, rng);
    drawPixelTree(ctx, 124, QUAY_Y - 12, 16, 41, true);
    drawPixelTree(ctx, 358, QUAY_Y - 12, 17, 42, true);

    // 5. Old Town Bridge Tower & riverside BAR (left bank)
    drawOldTownBridgeTower(ctx);
    drawStreetlamp(ctx, 90, QUAY_Y, 22);
    drawStreetlamp(ctx, 434, QUAY_Y, 22);

    // 6. Top-right autumn oak framing branch
    drawOverhangingOak(ctx, rng);
  }

  _initDynamic() {
    const rng = mulberry32(88311);
    this.stars = [];
    for (let i = 0; i < 60; i++) {
      this.stars.push({
        x: Math.floor(rng() * DW),
        y: Math.floor(rng() * 84),
        phase: rng() * Math.PI * 2,
        speed: 0.7 + rng() * 1.4,
      });
    }
    this.clouds = [
      { x: 20, y: 46, w: 92, h: 8, speed: 0.85 },
      { x: 170, y: 34, w: 84, h: 7, speed: 0.7 },
      { x: 310, y: 52, w: 80, h: 7, speed: 0.8 },
    ];
    // Drifting river boat with warm cabin light
    this.boat = { x: 185, y: 224, speed: 3.2 };
    // Snow / rain particles
    this.drops = [];
    for (let i = 0; i < 150; i++) {
      this.drops.push({
        x: rng() * DW,
        y: rng() * DH,
        len: 5 + rng() * 5,
        speed: 120 + rng() * 75,
        phase: rng() * Math.PI * 2,
      });
    }
  }

  draw(ctx, cw, ch, dt = 1 / 60) {
    this.energy += (this.targetEnergy - this.energy) * Math.min(1, dt * 2.5);
    this.time += dt * (0.75 + this.energy * 0.5);
    const t = this.time;
    const b = this.bctx;

    // 1. Static architecture & sky
    b.drawImage(this.staticBuf, 0, 0);

    // 2. Twinkling stars
    for (const st of this.stars) {
      if (st.x > 335 && st.y < 48) continue;
      const a = 0.3 + 0.7 * Math.sin(t * st.speed + st.phase);
      b.fillStyle = `rgba(240,242,255,${(a * 0.7).toFixed(2)})`;
      b.fillRect(st.x, st.y, 1, 1);
    }

    // 3. Drifting moonlit clouds (re-stamp castle spires & tower over them)
    b.save();
    b.globalAlpha = 0.72;
    for (const cl of this.clouds) {
      cl.x = (cl.x + cl.speed * dt) % (DW + cl.w * 2);
      drawRimCloud(b, cl.x - cl.w, cl.y, cl.w, cl.h, "#141630", "#222446", "#44426e");
    }
    b.restore();
    b.drawImage(this.staticBuf, 28, 36, 54, 152, 28, 36, 54, 152);
    b.drawImage(this.staticBuf, 200, 0, 76, 82, 200, 0, 76, 82);
    b.drawImage(this.staticBuf, 330, 0, 150, 52, 330, 0, 150, 52);

    // 4. Charles Bridge + flickering gas lanterns
    drawCharlesBridge(b, t);

    // 5. Velvety Vltava River reflections
    const sampleH = 84;
    this.rctx.drawImage(this.buf, 0, WATER_Y - sampleH, DW, sampleH, 0, 0, DW, sampleH);
    px(b, 0, WATER_Y, DW, FOREGROUND_Y - WATER_Y, "#080c1e");
    const wh = FOREGROUND_Y - WATER_Y;
    for (let dy = 0; dy < wh; dy++) {
      const srcY = Math.max(0, sampleH - 1 - Math.floor((dy / wh) * sampleH));
      const amp = 0.4 + (dy / wh) * 1.45;
      const shift = Math.round(Math.sin(dy * 0.36 + t * 1.7) * amp + Math.cos(dy * 0.16 - t * 0.9) * 0.6);
      b.globalAlpha = 0.32 * (1 - (dy / wh) * 0.44);
      b.drawImage(this.reflBuf, 0, srcY, DW, 1, shift, WATER_Y + dy, DW, 1);
    }
    b.globalAlpha = 1;

    // Dark river ripple bars + golden Charles Bridge lantern shimmer columns
    for (let y = WATER_Y + 1; y < FOREGROUND_Y; y += 2) {
      b.fillStyle = (y & 2) ? "rgba(6,9,22,0.44)" : "rgba(10,15,32,0.22)";
      b.fillRect(0, y, DW, 1);
    }
    for (const lx of [16, 90, 154, 222, 290, 358, 426]) {
      for (let dy = 2; dy < wh - 4; dy += 3) {
        const w = 4 + Math.floor(Math.sin(dy * 0.55 + t * 2.0 + lx) * 3 + (dy / wh) * 6);
        const a = 0.28 * (1 - dy / wh);
        b.fillStyle = `rgba(255,216,132,${a.toFixed(2)})`;
        b.fillRect(lx - Math.floor(w / 2), WATER_Y + dy, Math.max(2, w), 1);
      }
    }

    // 6. Quiet Vltava riverboat gliding across the reflection
    this.boat.x = (this.boat.x + this.boat.speed * dt) % (DW + 60);
    const bx = Math.floor(this.boat.x - 30);
    const by = this.boat.y;
    px(b, bx, by, 26, 4, "#181b28");
    px(b, bx + 4, by - 4, 16, 4, "#2c2832");
    for (let i = 0; i < 4; i++) {
      px(b, bx + 6 + i * 3, by - 3, 2, 2, "#ffe296");
    }
    drawSoftGlow(b, bx + 12, by - 1, 10, [255, 210, 120], 0.22);

    // 7. Cobblestone foreground embankment
    px(b, 0, FOREGROUND_Y, DW, DH - FOREGROUND_Y, "#1b1d28");
    px(b, 0, FOREGROUND_Y, DW, 2, "#4d4c5c");
    for (let y = FOREGROUND_Y + 3; y < DH; y += 3) {
      const off = (y & 1) * 5;
      for (let x = off; x < DW; x += 10) {
        px(b, x, y, 7, 2, "#242736");
      }
    }

    // 8. Weather (default gentle Prague winter snow, or rain/fog/clear via SceneSpec)
    const wx = this.weather.type;
    if (wx === "snow") {
      const count = Math.round(90 * (0.4 + this.weather.intensity));
      for (let i = 0; i < count; i++) {
        const d = this.drops[i];
        d.y += 18 * dt;
        d.x += Math.sin(t * 1.2 + d.phase) * 8 * dt;
        if (d.y > DH) d.y = -2;
        b.fillStyle = "rgba(236,244,255,0.72)";
        b.fillRect(Math.floor((d.x + DW) % DW), Math.floor(d.y), 1, 1);
      }
    } else if (wx === "rain" || wx === "drizzle" || wx === "storm") {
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
    } else if (wx === "fog") {
      b.fillStyle = "rgba(185,196,225,0.12)";
      b.fillRect(0, QUAY_Y - 22, DW, 44);
    }

    // 9. Crisp pixel upscale (cover fit)
    const scale = Math.max(cw / DW, ch / DH);
    const dw = Math.ceil(DW * scale);
    const dh = Math.ceil(DH * scale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.buf, Math.floor((cw - dw) / 2), Math.floor((ch - dh) / 2), dw, dh);
  }
}
