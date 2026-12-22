// SceneSpec v1 — shared JSON contract for procedural nocturnal cityscapes.
// Designed so BOTH the Mac mini QVAC LLM (wish scenes via GET /api/now) and
// in-browser QVAC SDK (personal "dream a scene") output the exact same schema.

export const ARCHETYPES = [
  "neon-metro",
  "european",
  "metropolis",
  "coastal",
  "desert",
  "nordic",
  "tropical",
  "historic-asia",
];

export const LANDMARKS = [
  "none",
  "tower",
  "eiffel",
  "bridge",
  "dome",
  "pagoda",
  "pyramid",
  "opera",
  "spire",
  "ferris",
  "lighthouse",
  "mountain",
  "christ",
  "burj",
  "petronas",
  "cn-tower",
];

export const WEATHERS = ["clear", "drizzle", "rain", "snow", "fog", "storm"];
export const MOONS = ["none", "full", "crescent", "blood"];
export const MOODS = ["calm", "warm", "melancholic", "electric", "dreamy", "noir"];

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function clamp01(v, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function pick(list, v, fallback) {
  return list.includes(v) ? v : fallback;
}

function hex(v, fallback) {
  return typeof v === "string" && HEX_RE.test(v.trim()) ? v.trim() : fallback;
}

export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const DEFAULT_SPEC = {
  v: 1,
  id: "night-city",
  title: "Night City",
  seed: 424242,
  archetype: "metropolis",
  landmark: "tower",
  sky: {
    top: "#05071a",
    mid: "#111638",
    horizon: "#2b2048",
    stars: 0.65,
    moon: "crescent",
    moonPos: 0.74,
    clouds: 0.4,
    aurora: false,
  },
  palette: {
    far: "#141838",
    mid: "#0c0f26",
    near: "#060816",
    windowWarm: "#ffca6a",
    windowCool: "#7be6ff",
    accent: "#ff4f8b",
    accent2: "#3ef2d0",
    water: "#07091b",
  },
  city: {
    density: 0.78,
    height: 0.72,
    windowLit: 0.55,
    neon: 0.45,
    water: true,
    bridge: false,
    traffic: 0.55,
  },
  weather: {
    type: "clear",
    intensity: 0.45,
  },
  mood: "calm",
  energy: 0.5,
};

/**
 * Normalize any partial or LLM-generated JSON into a safe, complete SceneSpec.
 * Never throws; invalid fields fall back to sane defaults.
 */
export function normalizeSceneSpec(raw, fallback = DEFAULT_SPEC) {
  const r = raw && typeof raw === "object" ? raw : {};
  const id = typeof r.id === "string" && r.id.trim() ? r.id.trim().slice(0, 48) : fallback.id;
  const title = typeof r.title === "string" && r.title.trim() ? r.title.trim().slice(0, 48) : fallback.title;
  const seed = Number.isFinite(Number(r.seed)) ? (Number(r.seed) >>> 0) : hashSeed(id + title);
  const sky = r.sky && typeof r.sky === "object" ? r.sky : {};
  const pal = r.palette && typeof r.palette === "object" ? r.palette : {};
  const city = r.city && typeof r.city === "object" ? r.city : {};
  const wx = r.weather && typeof r.weather === "object" ? r.weather : {};

  return {
    v: 1,
    id,
    title,
    seed,
    archetype: pick(ARCHETYPES, r.archetype, fallback.archetype),
    landmark: pick(LANDMARKS, r.landmark, fallback.landmark),
    sky: {
      top: hex(sky.top, fallback.sky.top),
      mid: hex(sky.mid, fallback.sky.mid),
      horizon: hex(sky.horizon, fallback.sky.horizon),
      stars: clamp01(sky.stars, fallback.sky.stars),
      moon: pick(MOONS, sky.moon, fallback.sky.moon),
      moonPos: Math.max(0.1, Math.min(0.9, clamp01(sky.moonPos, fallback.sky.moonPos))),
      clouds: clamp01(sky.clouds, fallback.sky.clouds),
      aurora: typeof sky.aurora === "boolean" ? sky.aurora : fallback.sky.aurora,
    },
    palette: {
      far: hex(pal.far, fallback.palette.far),
      mid: hex(pal.mid, fallback.palette.mid),
      near: hex(pal.near, fallback.palette.near),
      windowWarm: hex(pal.windowWarm, fallback.palette.windowWarm),
      windowCool: hex(pal.windowCool, fallback.palette.windowCool),
      accent: hex(pal.accent, fallback.palette.accent),
      accent2: hex(pal.accent2, fallback.palette.accent2),
      water: hex(pal.water, fallback.palette.water),
    },
    city: {
      density: Math.max(0.25, clamp01(city.density, fallback.city.density)),
      height: Math.max(0.22, Math.min(0.95, clamp01(city.height, fallback.city.height))),
      windowLit: clamp01(city.windowLit, fallback.city.windowLit),
      neon: clamp01(city.neon, fallback.city.neon),
      water: typeof city.water === "boolean" ? city.water : fallback.city.water,
      bridge: typeof city.bridge === "boolean" ? city.bridge : fallback.city.bridge,
      traffic: clamp01(city.traffic, fallback.city.traffic),
    },
    weather: {
      type: pick(WEATHERS, wx.type, fallback.weather.type),
      intensity: clamp01(wx.intensity, fallback.weather.intensity),
    },
    mood: pick(MOODS, r.mood, fallback.mood),
    energy: clamp01(r.energy, fallback.energy),
  };
}

/**
 * Compact system prompt for QVAC LLMs (Mac mini or in-browser) to emit a
 * valid SceneSpec JSON from a listener prompt (plus optional image mood).
 */
export const SCENE_SYSTEM_PROMPT = `You design nocturnal pixel-art cityscapes for TARS DJ radio.
Return ONLY a single compact JSON object matching this schema (no markdown, no prose):
{
  "title": "short 1-3 word name",
  "archetype": "${ARCHETYPES.join("|")}",
  "landmark": "${LANDMARKS.join("|")}",
  "sky": { "top": "#hex", "mid": "#hex", "horizon": "#hex", "stars": 0-1, "moon": "${MOONS.join("|")}", "moonPos": 0.15-0.85, "clouds": 0-1, "aurora": true|false },
  "palette": { "far": "#hex", "mid": "#hex", "near": "#hex", "windowWarm": "#hex", "windowCool": "#hex", "accent": "#hex", "accent2": "#hex", "water": "#hex" },
  "city": { "density": 0.3-1, "height": 0.25-0.95, "windowLit": 0.15-0.9, "neon": 0-1, "water": true|false, "bridge": true|false, "traffic": 0-1 },
  "weather": { "type": "${WEATHERS.join("|")}", "intensity": 0-1 },
  "mood": "${MOODS.join("|")}",
  "energy": 0-1
}
Keep sky/buildings dark nocturnal tones so lit windows and accents glow richly.`;
