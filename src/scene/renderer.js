// Procedural nocturnal pixel-art cityscape renderer for #screen.
// Renders to a crisp 480x270 (16:9) internal pixel buffer and scales cleanly
// with imageSmoothingEnabled = false. Accepts any normalized SceneSpec plus
// live { energy, mood } inputs (zero Web Audio coupling).

import { normalizeSceneSpec } from "./spec.js";
import { AmsterdamDiorama } from "./diorama-amsterdam.js";

const PW = 480;
const PH = 270;

// 4x4 Bayer ordered dithering matrix (normalized 0..1)
const BAYER4 = [
  [0 / 16, 8 / 16, 2 / 16, 10 / 16],
  [12 / 16, 4 / 16, 14 / 16, 6 / 16],
  [3 / 16, 11 / 16, 1 / 16, 9 / 16],
  [15 / 16, 7 / 16, 13 / 16, 5 / 16],
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseHex(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function rgbCss(c, alpha = 1) {
  return alpha >= 1
    ? `rgb(${c[0]},${c[1]},${c[2]})`
    : `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}

export class ProceduralCityRenderer {
  constructor(spec) {
    this.buf = document.createElement("canvas");
    this.buf.width = PW;
    this.buf.height = PH;
    this.bctx = this.buf.getContext("2d", { alpha: false });

    // Pre-baked static sky buffer (dithered gradient) so per-frame draw is ultra-fast
    this.skyBuf = document.createElement("canvas");
    this.skyBuf.width = PW;
    this.skyBuf.height = PH;
    this.sctx = this.skyBuf.getContext("2d", { alpha: false });

    // Scratch strip for live water reflection scanline ripples
    this.reflBuf = document.createElement("canvas");
    this.reflBuf.width = PW;
    this.reflBuf.height = 96;
    this.rctx = this.reflBuf.getContext("2d", { alpha: false });

    this.liveEnergy = 0.5;
    this.targetEnergy = 0.5;
    this.time = 0;
    this.lightning = 0;
    this.nextLightning = 6;
    this.amsterdam = null;

    this.setSpec(spec);
  }

  setLiveState({ energy } = {}) {
    if (typeof energy === "number" && Number.isFinite(energy)) {
      this.targetEnergy = Math.max(0, Math.min(1, energy));
      if (this.amsterdam) this.amsterdam.setLiveState({ energy: this.targetEnergy });
    }
  }

  setSpec(rawSpec) {
    this.spec = normalizeSceneSpec(rawSpec);
    this.targetEnergy = this.spec.energy;
    this.liveEnergy = this.spec.energy;
    if (this.spec.id === "amsterdam") {
      if (!this.amsterdam) this.amsterdam = new AmsterdamDiorama();
      this.amsterdam.setLiveState({ energy: this.spec.energy, weather: this.spec.weather });
    }
    this.waterY = this.spec.city.water ? Math.round(PH * 0.74) : Math.round(PH * 0.87);
    this._buildScene();
  }

  _buildScene() {
    const s = this.spec;
    const rng = mulberry32(s.seed);

    this._bakeSky(s);

    // Stars
    const starCount = Math.round(s.sky.stars * 150);
    this.stars = [];
    for (let i = 0; i < starCount; i++) {
      this.stars.push({
        x: Math.floor(rng() * PW),
        y: Math.floor(rng() * (this.waterY * 0.72)),
        phase: rng() * Math.PI * 2,
        speed: 0.6 + rng() * 1.8,
        bright: rng() > 0.86,
      });
    }

    // Drifting clouds
    const cloudCount = Math.round(s.sky.clouds * 14);
    this.clouds = [];
    for (let i = 0; i < cloudCount; i++) {
      this.clouds.push({
        x: rng() * PW,
        y: 14 + rng() * (this.waterY * 0.45),
        w: 36 + rng() * 74,
        h: 7 + rng() * 11,
        speed: 1.2 + rng() * 2.6,
        alpha: 0.08 + rng() * 0.14,
      });
    }

    // 3 skyline layers: far, mid, near
    this.layers = [
      this._buildLayer(rng, "far", 0.52, 0.92, s.palette.far, 0.35),
      this._buildLayer(rng, "mid", 0.76, 1.0, s.palette.mid, 0.68),
      this._buildLayer(rng, "near", 0.94, 0.62, s.palette.near, 0.92),
    ];

    // Moving traffic (cars / trains)
    const carCount = Math.round(s.city.traffic * 28);
    this.traffic = [];
    for (let i = 0; i < carCount; i++) {
      const dir = rng() > 0.5 ? 1 : -1;
      const lane = rng() > 0.35 ? 0 : 1; // 0 = promenade, 1 = bridge
      this.traffic.push({
        x: rng() * PW,
        dir,
        lane,
        speed: (14 + rng() * 22) * dir,
        len: 2 + Math.floor(rng() * 3),
      });
    }

    // Boats on water
    this.boats = [];
    if (s.city.water) {
      const boatCount = 2 + Math.floor(rng() * 4);
      for (let i = 0; i < boatCount; i++) {
        const dir = rng() > 0.5 ? 1 : -1;
        this.boats.push({
          x: rng() * PW,
          y: this.waterY + 10 + Math.floor(rng() * (PH - this.waterY - 22)),
          dir,
          speed: (2.2 + rng() * 3.5) * dir,
        });
      }
    }

    // Occasional distant plane
    this.plane = {
      x: rng() * PW,
      y: 16 + rng() * 36,
      speed: (rng() > 0.5 ? 1 : -1) * (5 + rng() * 4),
    };

    // Weather particles
    const wx = s.weather;
    this.particles = [];
    if (wx.type === "rain" || wx.type === "drizzle" || wx.type === "storm") {
      const count = Math.round((wx.type === "drizzle" ? 65 : wx.type === "storm" ? 210 : 140) * (0.35 + wx.intensity));
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: rng() * PW,
          y: rng() * PH,
          len: wx.type === "drizzle" ? 4 + rng() * 3 : 7 + rng() * 7,
          speed: wx.type === "drizzle" ? 130 + rng() * 50 : 210 + rng() * 90,
          alpha: 0.16 + rng() * 0.25,
        });
      }
    } else if (wx.type === "snow") {
      const count = Math.round(110 * (0.35 + wx.intensity));
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: rng() * PW,
          y: rng() * PH,
          r: rng() > 0.78 ? 2 : 1,
          speed: 12 + rng() * 20,
          phase: rng() * Math.PI * 2,
          alpha: 0.35 + rng() * 0.5,
        });
      }
    }

    // Landmark anchor x (avoid dead center where text/HUD might sit, sit in golden thirds)
    this.landmarkX = Math.round(PW * (s.sky.moonPos > 0.5 ? 0.32 : 0.68));
  }

  _bakeSky(s) {
    const top = parseHex(s.sky.top);
    const mid = parseHex(s.sky.mid);
    const hor = parseHex(s.sky.horizon);
    const img = this.sctx.createImageData(PW, PH);
    const data = img.data;
    const hMax = this.waterY;

    for (let y = 0; y < PH; y++) {
      const t = Math.min(1, y / Math.max(1, hMax));
      // 2-stage blend: top -> mid -> horizon
      const cA = t < 0.55 ? top : mid;
      const cB = t < 0.55 ? mid : hor;
      const localT = t < 0.55 ? t / 0.55 : (t - 0.55) / 0.45;
      // Quantize into 18 palette bands with 4x4 Bayer dithering for authentic pixel-art sky
      const steps = 18;
      const scaled = localT * steps;
      const band = Math.floor(scaled);
      const frac = scaled - band;

      for (let x = 0; x < PW; x++) {
        const threshold = BAYER4[y & 3][x & 3];
        const q = Math.min(steps, band + (frac > threshold ? 1 : 0)) / steps;
        const rgb = mixRgb(cA, cB, q);
        const idx = (y * PW + x) * 4;
        data[idx] = rgb[0];
        data[idx + 1] = rgb[1];
        data[idx + 2] = rgb[2];
        data[idx + 3] = 255;
      }
    }
    this.sctx.putImageData(img, 0, 0);
  }

  _buildLayer(rng, depth, heightScale, coverage, color, winScale) {
    const s = this.spec;
    const buildings = [];
    const baseY = this.waterY;
    const maxH = Math.round(baseY * 0.72 * s.city.height * heightScale);
    const minH = Math.max(12, Math.round(maxH * 0.24));
    const arch = s.archetype;

    let x = -6;
    while (x < PW + 10) {
      const gap = rng() > s.city.density * coverage ? Math.floor(4 + rng() * 18) : 0;
      x += gap;
      const w =
        arch === "european" || arch === "nordic" || arch === "historic-asia"
          ? Math.floor(11 + rng() * 17)
          : Math.floor(12 + rng() * 24);
      // Gentle skyline envelope: taller near center-thirds, tapering slightly at edges
      const centerWeight = 0.72 + 0.36 * Math.sin(((x + w / 2) / PW) * Math.PI);
      const h = Math.max(minH, Math.min(maxH, Math.floor((minH + rng() * (maxH - minH)) * centerWeight)));

      // Roof style by archetype
      let roof = "flat";
      const rPick = rng();
      if (arch === "european" || arch === "nordic") {
        roof = rPick < 0.45 ? "gable" : rPick < 0.62 ? "spire" : "flat";
      } else if (arch === "desert") {
        roof = rPick < 0.38 ? "dome" : "flat";
      } else if (arch === "historic-asia") {
        roof = rPick < 0.42 ? "pagoda" : "flat";
      } else if (arch === "metropolis" || arch === "neon-metro") {
        roof = rPick < 0.35 ? "stepped" : rPick < 0.55 ? "slant" : "flat";
      } else if (arch === "coastal" || arch === "tropical") {
        roof = rPick < 0.25 ? "slant" : "flat";
      }

      const antenna = (arch === "metropolis" || arch === "neon-metro") && h > maxH * 0.55 && rng() < 0.45;
      const beacon = antenna && rng() < 0.7;

      // Windows
      const windows = [];
      const colStep = depth === "far" ? 3 : 4;
      const rowStep = depth === "far" ? 4 : 5;
      const winW = depth === "far" ? 1 : 2;
      const winH = depth === "far" ? 2 : 2;
      const litProb = s.city.windowLit * winScale;
      for (let wy = baseY - h + 5; wy < baseY - 4; wy += rowStep) {
        // Floor-level coherence: some floors are brighter than others
        const floorBoost = rng() < 0.22 ? 0.25 : 0;
        for (let wx = x + 2; wx < x + w - 3; wx += colStep) {
          if (rng() < litProb + floorBoost) {
            const cool = rng() < (arch === "neon-metro" ? 0.42 : 0.22);
            windows.push({
              x: wx,
              y: wy,
              w: winW,
              h: winH,
              cool,
              flickerSeed: rng() * 100,
              canToggle: rng() < 0.12,
            });
          }
        }
      }

      // Neon signs / rooftop light strips
      let neon = null;
      if (depth !== "far" && s.city.neon > 0.15 && rng() < s.city.neon * 0.55) {
        const vertical = (arch === "neon-metro" || arch === "historic-asia") && rng() < 0.65;
        neon = {
          vertical,
          x: x + (vertical ? (rng() > 0.5 ? 1 : w - 4) : 2),
          y: baseY - h + (vertical ? 6 : 2),
          w: vertical ? 2 : Math.max(4, w - 4),
          h: vertical ? Math.min(h - 10, 10 + Math.floor(rng() * 18)) : 2,
          alt: rng() > 0.5,
          phase: rng() * Math.PI * 2,
        };
      }

      buildings.push({ x, w, h, roof, antenna, beacon, beaconPhase: rng() * 6, windows, neon });
      x += Math.max(6, Math.floor(w * (0.72 + rng() * 0.35)));
    }

    return { depth, color, buildings };
  }

  draw(ctx, cw, ch, dt = 1 / 60) {
    if (this.spec.id === "amsterdam" && this.amsterdam) {
      this.amsterdam.draw(ctx, cw, ch, dt);
      return;
    }
    // Smoothly approach live energy
    this.liveEnergy += (this.targetEnergy - this.liveEnergy) * Math.min(1, dt * 2.5);
    const pace = 0.65 + this.liveEnergy * 0.75;
    this.time += dt * pace;

    const b = this.bctx;
    const s = this.spec;
    const t = this.time;

    // 1. Pre-baked dithered sky
    b.drawImage(this.skyBuf, 0, 0);

    // Storm distant sheet lightning
    if (s.weather.type === "storm") {
      this.nextLightning -= dt;
      if (this.nextLightning <= 0) {
        this.lightning = 0.75;
        this.nextLightning = 6 + ((Math.sin(t * 17.3) + 1) * 0.5) * 12;
      }
      if (this.lightning > 0.01) {
        b.fillStyle = `rgba(195,215,255,${(this.lightning * 0.28).toFixed(3)})`;
        b.fillRect(0, 0, PW, this.waterY);
        this.lightning *= Math.pow(0.06, dt);
      }
    }

    // 2. Stars
    for (const st of this.stars) {
      const tw = 0.45 + 0.55 * Math.sin(t * st.speed + st.phase);
      b.fillStyle = `rgba(235,242,255,${(tw * (st.bright ? 0.95 : 0.6)).toFixed(2)})`;
      b.fillRect(st.x, st.y, 1, 1);
      if (st.bright && tw > 0.85) {
        b.fillStyle = `rgba(200,220,255,0.28)`;
        b.fillRect(st.x - 1, st.y, 3, 1);
        b.fillRect(st.x, st.y - 1, 1, 3);
      }
    }

    // 3. Aurora ribbons (Nordic / Arctic skies)
    if (s.sky.aurora) {
      this._drawAurora(b, t);
    }

    // 4. Moon
    if (s.sky.moon !== "none") {
      this._drawMoon(b, s);
    }

    // 5. Drifting clouds
    const horRgb = parseHex(s.sky.horizon);
    for (const cl of this.clouds) {
      cl.x = (cl.x + cl.speed * dt * (0.6 + this.liveEnergy * 0.5)) % (PW + cl.w * 2);
      const cx = Math.floor(cl.x - cl.w);
      const cy = Math.floor(cl.y);
      b.fillStyle = rgbCss(mixRgb(horRgb, [210, 218, 255], 0.25), cl.alpha);
      b.fillRect(cx, cy, Math.floor(cl.w), Math.floor(cl.h * 0.55));
      b.fillRect(cx + Math.floor(cl.w * 0.14), cy - 3, Math.floor(cl.w * 0.66), 4);
      b.fillRect(cx + Math.floor(cl.w * 0.28), cy - 5, Math.floor(cl.w * 0.34), 3);
    }

    // 6. Distant plane with blinking wingtip
    this.plane.x += this.plane.speed * dt;
    if (this.plane.x < -20) this.plane.x = PW + 20;
    if (this.plane.x > PW + 20) this.plane.x = -20;
    const px = Math.floor(this.plane.x);
    const py = Math.floor(this.plane.y);
    b.fillStyle = "rgba(255,255,255,0.55)";
    b.fillRect(px, py, 2, 1);
    if (Math.sin(t * 5.2) > 0.35) {
      b.fillStyle = "#ff4555";
      b.fillRect(px - 1, py, 1, 1);
    }

    // 7. Far skyline + landmark (behind midground)
    this._drawLayer(b, this.layers[0], t);
    this._drawLandmark(b, s, t);

    // Subtle mist band between far and mid layers for atmospheric depth
    b.fillStyle = rgbCss(horRgb, s.weather.type === "fog" ? 0.26 : 0.11);
    b.fillRect(0, this.waterY - 46, PW, 46);

    // 8. Mid skyline
    this._drawLayer(b, this.layers[1], t);

    // 9. Optional illuminated bridge across midground/waterfront
    if (s.city.bridge) {
      this._drawBridge(b, s, t);
    }

    // 10. Near skyline
    this._drawLayer(b, this.layers[2], t);

    // 11. Waterfront promenade lights & moving traffic
    this._drawPromenadeAndTraffic(b, s, t, dt);

    // 12. Water reflection OR wet foreground street
    if (s.city.water) {
      this._drawWaterReflection(b, s, t, dt);
    } else {
      this._drawForegroundStreet(b, s, t);
    }

    // 13. Weather foreground (rain / snow / fog)
    this._drawWeather(b, s, t, dt);

    // 14. Subtle vignette & crisp pixel upscale to display canvas (cover fit)
    const scale = Math.max(cw / PW, ch / PH);
    const dw = Math.ceil(PW * scale);
    const dh = Math.ceil(PH * scale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.buf, Math.floor((cw - dw) / 2), Math.floor((ch - dh) / 2), dw, dh);
  }

  _drawAurora(b, t) {
    for (let x = 0; x < PW; x += 3) {
      const wave = Math.sin(x * 0.025 + t * 0.55) * 14 + Math.cos(x * 0.06 - t * 0.3) * 7;
      const topY = Math.floor(14 + wave + 14);
      const h = Math.floor(26 + 18 * Math.sin(x * 0.04 + t * 0.8));
      const a = 0.08 + 0.08 * Math.sin(x * 0.035 + t * 0.9);
      b.fillStyle = `rgba(56,245,180,${a.toFixed(3)})`;
      b.fillRect(x, topY, 3, h);
      b.fillStyle = `rgba(125,130,255,${(a * 0.65).toFixed(3)})`;
      b.fillRect(x, topY - 8, 3, Math.floor(h * 0.45));
    }
  }

  _drawMoon(b, s) {
    const mx = Math.floor(PW * s.sky.moonPos);
    const my = 36;
    const r = 11;
    const moonColor = s.sky.moon === "blood" ? "#ff7058" : "#fff2cc";
    const glowColor = s.sky.moon === "blood" ? "rgba(255,95,70,0.12)" : "rgba(255,240,195,0.10)";

    // Soft pixel halo
    b.fillStyle = glowColor;
    for (let dy = -r - 8; dy <= r + 8; dy++) {
      for (let dx = -r - 8; dx <= r + 8; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 <= (r + 7) * (r + 7) && ((dx + dy) & 1) === 0) {
          b.fillRect(mx + dx, my + dy, 1, 1);
        }
      }
    }

    // Moon disc
    b.fillStyle = moonColor;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r * r) {
          if (s.sky.moon === "crescent") {
            const cx = dx - 4;
            const cy = dy + 2;
            if (cx * cx + cy * cy <= (r - 1) * (r - 1)) continue;
          }
          b.fillRect(mx + dx, my + dy, 1, 1);
        }
      }
    }
  }

  _drawLayer(b, layer, t) {
    const s = this.spec;
    const baseY = this.waterY;
    const warm = s.palette.windowWarm;
    const cool = s.palette.windowCool;
    const acc1 = s.palette.accent;
    const acc2 = s.palette.accent2;

    for (const bd of layer.buildings) {
      const topY = baseY - bd.h;
      b.fillStyle = layer.color;
      b.fillRect(bd.x, topY, bd.w, bd.h);

      // Rooflines
      if (bd.roof === "gable") {
        const midX = bd.x + Math.floor(bd.w / 2);
        const rh = Math.min(10, Math.floor(bd.w * 0.45));
        for (let ry = 0; ry < rh; ry++) {
          const half = Math.floor(((ry + 1) / rh) * (bd.w / 2));
          b.fillRect(midX - half, topY - rh + ry, half * 2, 1);
        }
      } else if (bd.roof === "stepped") {
        b.fillRect(bd.x + 2, topY - 4, Math.max(2, bd.w - 4), 4);
        b.fillRect(bd.x + 4, topY - 8, Math.max(2, bd.w - 8), 4);
      } else if (bd.roof === "slant") {
        for (let i = 0; i < 6; i++) {
          b.fillRect(bd.x, topY - 6 + i, Math.max(2, Math.floor((bd.w * (i + 1)) / 6)), 1);
        }
      } else if (bd.roof === "dome") {
        const r = Math.max(3, Math.floor(bd.w * 0.36));
        const cx = bd.x + Math.floor(bd.w / 2);
        for (let dy = 0; dy <= r; dy++) {
          const span = Math.floor(Math.sqrt(r * r - dy * dy));
          b.fillRect(cx - span, topY - dy, span * 2, 1);
        }
      } else if (bd.roof === "pagoda") {
        b.fillRect(bd.x - 2, topY - 2, bd.w + 4, 2);
        b.fillRect(bd.x + 1, topY - 5, Math.max(2, bd.w - 2), 3);
      } else if (bd.roof === "spire") {
        const cx = bd.x + Math.floor(bd.w / 2);
        b.fillRect(cx - 1, topY - 9, 3, 5);
        b.fillRect(cx, topY - 16, 1, 8);
      }

      if (bd.antenna) {
        const ax = bd.x + Math.floor(bd.w / 2);
        b.fillRect(ax, topY - 12, 1, 12);
        if (bd.beacon && Math.sin(t * 2.2 + bd.beaconPhase) > 0.2) {
          b.fillStyle = "#ff3b4e";
          b.fillRect(ax, topY - 13, 1, 1);
        }
      }

      // Windows
      for (const w of bd.windows) {
        if (w.canToggle && Math.sin(t * 0.18 + w.flickerSeed) < -0.78) continue;
        b.fillStyle = w.cool ? cool : warm;
        b.fillRect(w.x, w.y, w.w, w.h);
      }

      // Neon sign / strip
      if (bd.neon) {
        const pulse = 0.78 + 0.22 * Math.sin(t * (1.8 + this.liveEnergy * 2) + bd.neon.phase);
        const col = parseHex(bd.neon.alt ? acc2 : acc1);
        b.fillStyle = rgbCss(col, pulse);
        b.fillRect(bd.neon.x, bd.neon.y, bd.neon.w, bd.neon.h);
        // Subtle neon halo
        b.fillStyle = rgbCss(col, pulse * 0.22);
        b.fillRect(bd.neon.x - 1, bd.neon.y - 1, bd.neon.w + 2, bd.neon.h + 2);
      }
    }
  }

  _drawLandmark(b, s, t) {
    const lm = s.landmark;
    if (lm === "none") return;
    const x = this.landmarkX;
    const baseY = this.waterY;
    const sil = s.palette.far;
    const warm = s.palette.windowWarm;
    const acc = s.palette.accent;

    b.fillStyle = sil;

    if (lm === "eiffel") {
      const h = 112;
      for (let i = 0; i < h; i++) {
        const f = i / h;
        const half = Math.max(1, Math.round(1 + Math.pow(f, 2.2) * 20));
        b.fillRect(x - half, baseY - h + i, half * 2, 1);
      }
      // Arch cutout
      b.fillStyle = s.sky.horizon;
      b.fillRect(x - 7, baseY - 14, 14, 14);
      // Sparkling lattice lights
      b.fillStyle = warm;
      for (let i = 10; i < h - 8; i += 8) {
        if (Math.sin(t * 3 + i) > -0.3) b.fillRect(x - 1, baseY - h + i, 2, 1);
      }
      b.fillRect(x - 8, baseY - 46, 16, 2);
      b.fillRect(x - 5, baseY - 72, 10, 2);
      // Summit beacon
      b.fillStyle = "#fff4cc";
      b.fillRect(x - 1, baseY - h - 2, 2, 2);
    } else if (lm === "tower" || lm === "cn-tower") {
      const h = lm === "cn-tower" ? 124 : 114;
      b.fillRect(x - 3, baseY - h + 28, 6, h - 28);
      b.fillRect(x - 1, baseY - h, 2, 28);
      // Observation deck pod
      const podY = baseY - h + 30;
      b.fillRect(x - 10, podY, 20, 6);
      b.fillStyle = acc;
      b.fillRect(x - 9, podY + 2, 18, 2);
      b.fillStyle = warm;
      b.fillRect(x - 6, podY + 1, 12, 1);
      if (Math.sin(t * 2.5) > 0) {
        b.fillStyle = "#ff3b4e";
        b.fillRect(x, baseY - h - 2, 1, 2);
      }
    } else if (lm === "burj") {
      const h = 132;
      for (let i = 0; i < h; i++) {
        const f = i / h;
        const half = Math.max(1, Math.round(1 + Math.pow(f, 2.5) * 14));
        b.fillRect(x - half, baseY - h + i, half * 2, 1);
      }
      b.fillStyle = s.palette.accent;
      for (let i = 16; i < h - 6; i += 10) {
        b.fillRect(x - 1, baseY - h + i, 2, 2);
      }
    } else if (lm === "petronas") {
      const h = 114;
      for (const dx of [-16, 16]) {
        b.fillRect(x + dx - 6, baseY - h + 20, 12, h - 20);
        b.fillRect(x + dx - 3, baseY - h + 10, 6, 10);
        b.fillRect(x + dx, baseY - h, 1, 12);
        b.fillStyle = warm;
        for (let y = baseY - h + 24; y < baseY - 6; y += 6) {
          b.fillRect(x + dx - 4, y, 8, 1);
        }
        b.fillStyle = sil;
      }
      // Skybridge
      b.fillStyle = s.palette.accent2;
      b.fillRect(x - 10, baseY - 56, 20, 3);
    } else if (lm === "pagoda") {
      const tiers = 5;
      for (let i = 0; i < tiers; i++) {
        const tw = 34 - i * 5;
        const ty = baseY - 14 - i * 16;
        b.fillStyle = sil;
        b.fillRect(x - Math.floor(tw / 2), ty, tw, 12);
        b.fillRect(x - Math.floor(tw / 2) - 4, ty, tw + 8, 3);
        b.fillStyle = warm;
        b.fillRect(x - Math.floor(tw / 2) + 3, ty + 5, tw - 6, 2);
      }
      b.fillStyle = sil;
      b.fillRect(x, baseY - 102, 1, 16);
    } else if (lm === "dome") {
      const r = 24;
      b.fillRect(x - 32, baseY - 26, 64, 26);
      for (let dy = 0; dy <= r; dy++) {
        const span = Math.floor(Math.sqrt(r * r - dy * dy));
        b.fillRect(x - span, baseY - 26 - dy, span * 2, 1);
      }
      // Flanking minarets / spires
      for (const dx of [-36, 36]) {
        b.fillRect(x + dx - 2, baseY - 64, 4, 64);
        b.fillRect(x + dx, baseY - 72, 1, 8);
      }
      b.fillStyle = warm;
      for (let wx = x - 24; wx <= x + 22; wx += 6) {
        b.fillRect(wx, baseY - 16, 2, 5);
      }
    } else if (lm === "pyramid") {
      for (const [px, ph] of [[x - 26, 54], [x + 22, 38]]) {
        for (let i = 0; i < ph; i++) {
          b.fillRect(px - i, baseY - ph + i, i * 2 + 1, 1);
        }
      }
    } else if (lm === "opera") {
      // Ribbed backlit sails
      for (const [sx, sh, sw] of [[x - 24, 34, 24], [x - 4, 42, 28], [x + 20, 26, 20]]) {
        for (let i = 0; i < sh; i++) {
          const f = i / sh;
          const w = Math.floor(sw * Math.sin(f * Math.PI * 0.72));
          b.fillStyle = sil;
          b.fillRect(sx, baseY - sh + i, w, 1);
          if (i % 4 === 0 && w > 3) {
            b.fillStyle = "rgba(255,220,165,0.35)";
            b.fillRect(sx + 1, baseY - sh + i, Math.max(1, w - 3), 1);
          }
        }
      }
    } else if (lm === "ferris") {
      const cy = baseY - 56;
      const r = 34;
      // Support legs
      b.fillStyle = sil;
      b.fillRect(x - 2, cy, 4, 56);
      // Rim + rotating glowing pods
      for (let a = 0; a < 36; a++) {
        const ang = (a / 36) * Math.PI * 2 + t * 0.14;
        const rx = Math.round(x + Math.cos(ang) * r);
        const ry = Math.round(cy + Math.sin(ang) * r);
        b.fillStyle = sil;
        b.fillRect(rx - 1, ry - 1, 2, 2);
        if (a % 3 === 0) {
          b.fillStyle = a % 6 === 0 ? acc : warm;
          b.fillRect(rx, ry, 2, 2);
        }
      }
    } else if (lm === "lighthouse") {
      const h = 72;
      b.fillRect(x - 4, baseY - h, 8, h);
      b.fillStyle = warm;
      b.fillRect(x - 3, baseY - h + 4, 6, 4);
      // Sweeping beam
      const sweep = Math.sin(t * 0.85);
      const beamLen = 95;
      const dir = sweep >= 0 ? 1 : -1;
      const alpha = Math.abs(sweep) * 0.16;
      b.fillStyle = `rgba(255,235,170,${alpha.toFixed(3)})`;
      for (let i = 4; i < beamLen; i += 2) {
        const spread = Math.floor(1 + (i / beamLen) * 14);
        b.fillRect(x + dir * i, baseY - h + 5 - Math.floor(spread / 2), 2, spread);
      }
    } else if (lm === "mountain" || lm === "christ") {
      const peakH = 84;
      for (let px = 0; px < PW; px += 2) {
        const d = Math.abs(px - x);
        const ridge = Math.max(0, peakH - d * 0.72 + Math.sin(px * 0.05) * 8);
        if (ridge > 2) b.fillRect(px, baseY - Math.floor(ridge), 2, Math.floor(ridge));
      }
      if (lm === "christ") {
        b.fillStyle = warm;
        b.fillRect(x - 1, baseY - peakH - 12, 2, 12);
        b.fillRect(x - 6, baseY - peakH - 9, 12, 2);
      }
    } else if (lm === "spire") {
      const h = 118;
      b.fillRect(x - 10, baseY - h + 38, 20, h - 38);
      b.fillRect(x - 6, baseY - h + 22, 12, 16);
      b.fillRect(x - 3, baseY - h + 12, 6, 10);
      b.fillRect(x, baseY - h, 1, 14);
      b.fillStyle = warm;
      for (let wy = baseY - h + 42; wy < baseY - 8; wy += 5) {
        b.fillRect(x - 7, wy, 14, 1);
      }
    }
  }

  _drawBridge(b, s, t) {
    const deckY = this.waterY - 12;
    const t1 = Math.floor(PW * 0.24);
    const t2 = Math.floor(PW * 0.76);
    const towerH = 42;

    b.fillStyle = s.palette.mid;
    // Deck
    b.fillRect(0, deckY, PW, 3);
    // Towers
    for (const tx of [t1, t2]) {
      b.fillRect(tx - 3, deckY - towerH, 6, towerH + 14);
      b.fillRect(tx - 5, deckY - towerH + 12, 10, 2);
      if (Math.sin(t * 2.4 + tx) > 0) {
        b.fillStyle = "#ff4055";
        b.fillRect(tx, deckY - towerH - 2, 1, 2);
        b.fillStyle = s.palette.mid;
      }
    }
    // Suspension catenary cables with warm lights
    for (let x = 0; x < PW; x += 4) {
      let cy;
      if (x < t1) {
        const f = x / t1;
        cy = deckY - Math.pow(f, 1.8) * towerH;
      } else if (x > t2) {
        const f = (PW - x) / (PW - t2);
        cy = deckY - Math.pow(f, 1.8) * towerH;
      } else {
        const f = ((x - t1) / (t2 - t1)) * 2 - 1;
        cy = deckY - 6 - (f * f) * (towerH - 6);
      }
      b.fillStyle = s.palette.windowWarm;
      b.fillRect(x, Math.round(cy), 1, 1);
      if (x % 12 === 0) {
        b.fillStyle = "rgba(255,215,140,0.3)";
        b.fillRect(x, Math.round(cy), 1, Math.max(1, deckY - Math.round(cy)));
      }
    }
  }

  _drawPromenadeAndTraffic(b, s, t, dt) {
    const baseY = this.waterY;
    // Promenade embankment + warm streetlamps
    b.fillStyle = s.palette.near;
    b.fillRect(0, baseY - 3, PW, 4);
    for (let x = 8; x < PW; x += 22) {
      b.fillStyle = s.palette.windowWarm;
      b.fillRect(x, baseY - 5, 1, 2);
      b.fillStyle = "rgba(255,210,130,0.18)";
      b.fillRect(x - 2, baseY - 6, 5, 4);
    }

    // Traffic streams
    const speedScale = 0.7 + this.liveEnergy * 0.7;
    for (const car of this.traffic) {
      car.x += car.speed * speedScale * dt;
      if (car.x > PW + 10) car.x = -10;
      if (car.x < -10) car.x = PW + 10;
      const y = car.lane === 1 && s.city.bridge ? baseY - 13 : baseY - 3;
      b.fillStyle = car.dir > 0 ? "#fff3cf" : "#ff3d4d";
      b.fillRect(Math.floor(car.x), y, car.len, 1);
    }
  }

  _drawWaterReflection(b, s, t, dt) {
    const wy = this.waterY;
    const wh = PH - wy;
    const sampleH = Math.min(wh, 80);

    // Copy skyline band above waterline into scratch buffer
    this.rctx.drawImage(this.buf, 0, wy - sampleH, PW, sampleH, 0, 0, PW, sampleH);

    // Dark water base
    b.fillStyle = s.palette.water;
    b.fillRect(0, wy, PW, wh);

    // Scanline-by-scanline flipped reflection with sinusoidal pixel ripples
    for (let dy = 0; dy < wh; dy++) {
      const srcY = Math.max(0, sampleH - 1 - Math.floor((dy / wh) * sampleH));
      const amp = 1 + (dy / wh) * 3.5;
      const shift = Math.round(Math.sin(dy * 0.48 + t * 2.4) * amp + Math.cos(dy * 0.21 - t * 1.3) * 1.2);
      b.globalAlpha = 0.42 * (1 - (dy / wh) * 0.45);
      b.drawImage(this.reflBuf, 0, srcY, PW, 1, shift, wy + dy, PW, 1);
    }
    b.globalAlpha = 1;

    // Moon shimmer column on water
    if (s.sky.moon !== "none") {
      const mx = Math.floor(PW * s.sky.moonPos);
      b.fillStyle = "rgba(255,240,195,0.22)";
      for (let dy = 3; dy < wh; dy += 4) {
        const w = 6 + Math.floor(Math.sin(dy * 0.5 + t * 3) * 4 + (dy / wh) * 10);
        b.fillRect(mx - Math.floor(w / 2), wy + dy, w, 1);
      }
    }

    // Slowly drifting boats
    for (const boat of this.boats) {
      boat.x += boat.speed * dt;
      if (boat.x > PW + 12) boat.x = -12;
      if (boat.x < -12) boat.x = PW + 12;
      const bx = Math.floor(boat.x);
      b.fillStyle = s.palette.near;
      b.fillRect(bx, boat.y, 7, 2);
      b.fillStyle = s.palette.windowWarm;
      b.fillRect(bx + 2, boat.y - 1, 2, 1);
      b.fillStyle = "rgba(255,215,130,0.3)";
      b.fillRect(bx + 1, boat.y + 3, 4, 1);
    }
  }

  _drawForegroundStreet(b, s, t) {
    const wy = this.waterY;
    const wh = PH - wy;
    b.fillStyle = s.palette.near;
    b.fillRect(0, wy, PW, wh);
    // Road lane dashes
    b.fillStyle = "rgba(255,220,150,0.18)";
    const offset = Math.floor((t * 10) % 24);
    for (let x = -offset; x < PW; x += 24) {
      b.fillRect(x, wy + Math.floor(wh * 0.45), 10, 1);
    }
  }

  _drawWeather(b, s, t, dt) {
    const wx = s.weather;
    if (wx.type === "rain" || wx.type === "drizzle" || wx.type === "storm") {
      const wind = wx.type === "storm" ? -42 : -18;
      for (const p of this.particles) {
        p.y += p.speed * dt;
        p.x += wind * dt;
        if (p.y > PH) {
          p.y = -p.len;
          p.x = (p.x + PW * 1.5) % PW;
        }
        b.fillStyle = `rgba(185,215,255,${p.alpha.toFixed(2)})`;
        const steps = Math.max(2, Math.floor(p.len / 2));
        for (let k = 0; k < steps; k++) {
          b.fillRect(Math.floor(p.x - k * 0.4), Math.floor(p.y + k * 2), 1, 2);
        }
      }
    } else if (wx.type === "snow") {
      for (const p of this.particles) {
        p.y += p.speed * dt;
        p.x += Math.sin(t * 1.4 + p.phase) * 10 * dt;
        if (p.y > PH) {
          p.y = -2;
          p.x = (p.x + PW) % PW;
        }
        b.fillStyle = `rgba(235,244,255,${p.alpha.toFixed(2)})`;
        b.fillRect(Math.floor(p.x), Math.floor(p.y), p.r, p.r);
      }
    } else if (wx.type === "fog") {
      const horRgb = parseHex(s.sky.horizon);
      for (let i = 0; i < 4; i++) {
        const y = this.waterY - 22 + i * 14;
        const drift = Math.sin(t * 0.35 + i * 1.7) * 20;
        b.fillStyle = rgbCss(mixRgb(horRgb, [210, 220, 240], 0.3), 0.11 * (0.5 + wx.intensity * 0.5));
        b.fillRect(Math.floor(drift) - 20, y, PW + 40, 10);
      }
    }
  }
}
