// Curated SceneSpec presets for all 56 cities on tars.dj.
// Each city combines a regional theme + distinct landmark, palette, weather,
// and deterministic seed so every stop on the round-the-world route feels unique.

import { normalizeSceneSpec, hashSeed } from "./spec.js";

const THEMES = {
  neonEast: {
    archetype: "neon-metro",
    sky: { top: "#040514", mid: "#110e2e", horizon: "#36184a", stars: 0.45, moon: "crescent", moonPos: 0.78, clouds: 0.45, aurora: false },
    palette: { far: "#171436", mid: "#0e0c24", near: "#070614", windowWarm: "#ffd17a", windowCool: "#78eaff", accent: "#ff3385", accent2: "#2ef2d6", water: "#08061a" },
    city: { density: 0.92, height: 0.88, windowLit: 0.68, neon: 0.92, water: true, bridge: false, traffic: 0.82 },
    weather: { type: "rain", intensity: 0.55 },
    mood: "electric",
    energy: 0.68,
  },
  euroWarm: {
    archetype: "european",
    sky: { top: "#06081a", mid: "#131838", horizon: "#382848", stars: 0.7, moon: "full", moonPos: 0.72, clouds: 0.35, aurora: false },
    palette: { far: "#181c38", mid: "#101228", near: "#080916", windowWarm: "#ffc96b", windowCool: "#9cd8ff", accent: "#ff9e5e", accent2: "#70b8ff", water: "#080b1d" },
    city: { density: 0.78, height: 0.54, windowLit: 0.58, neon: 0.18, water: true, bridge: true, traffic: 0.42 },
    weather: { type: "clear", intensity: 0.3 },
    mood: "warm",
    energy: 0.45,
  },
  metroGrid: {
    archetype: "metropolis",
    sky: { top: "#040615", mid: "#0f1530", horizon: "#2a2346", stars: 0.5, moon: "crescent", moonPos: 0.24, clouds: 0.4, aurora: false },
    palette: { far: "#151a36", mid: "#0d1126", near: "#060814", windowWarm: "#ffd078", windowCool: "#8ae2ff", accent: "#ff6b4a", accent2: "#4ad8ff", water: "#070a1a" },
    city: { density: 0.9, height: 0.92, windowLit: 0.66, neon: 0.55, water: true, bridge: true, traffic: 0.75 },
    weather: { type: "clear", intensity: 0.3 },
    mood: "noir",
    energy: 0.6,
  },
  coastalDusk: {
    archetype: "coastal",
    sky: { top: "#07081e", mid: "#191840", horizon: "#4d2850", stars: 0.78, moon: "full", moonPos: 0.68, clouds: 0.32, aurora: false },
    palette: { far: "#1c1a3d", mid: "#11102a", near: "#080818", windowWarm: "#ffcf70", windowCool: "#80f0ff", accent: "#ff6e88", accent2: "#3de8c8", water: "#090b22" },
    city: { density: 0.68, height: 0.58, windowLit: 0.55, neon: 0.42, water: true, bridge: false, traffic: 0.48 },
    weather: { type: "clear", intensity: 0.25 },
    mood: "dreamy",
    energy: 0.48,
  },
  desertGold: {
    archetype: "desert",
    sky: { top: "#08061a", mid: "#1f1538", horizon: "#522b44", stars: 0.85, moon: "crescent", moonPos: 0.3, clouds: 0.22, aurora: false },
    palette: { far: "#241938", mid: "#171026", near: "#0c0816", windowWarm: "#ffbe5c", windowCool: "#ffdca0", accent: "#ff8c42", accent2: "#f5d76e", water: "#0c081a" },
    city: { density: 0.7, height: 0.52, windowLit: 0.54, neon: 0.22, water: false, bridge: false, traffic: 0.45 },
    weather: { type: "clear", intensity: 0.2 },
    mood: "warm",
    energy: 0.46,
  },
  nordicFrost: {
    archetype: "nordic",
    sky: { top: "#030916", mid: "#0a1c2e", horizon: "#14364a", stars: 0.88, moon: "crescent", moonPos: 0.22, clouds: 0.3, aurora: true },
    palette: { far: "#102336", mid: "#0a1626", near: "#050b16", windowWarm: "#ffd27d", windowCool: "#9af0ff", accent: "#3ff5b8", accent2: "#70b8ff", water: "#05101e" },
    city: { density: 0.62, height: 0.46, windowLit: 0.6, neon: 0.16, water: true, bridge: false, traffic: 0.32 },
    weather: { type: "snow", intensity: 0.45 },
    mood: "calm",
    energy: 0.36,
  },
  tropicalNight: {
    archetype: "tropical",
    sky: { top: "#050b1c", mid: "#10203e", horizon: "#2e2e58", stars: 0.82, moon: "full", moonPos: 0.76, clouds: 0.38, aurora: false },
    palette: { far: "#132240", mid: "#0b152a", near: "#050a16", windowWarm: "#ffd26a", windowCool: "#6cf2e8", accent: "#ff7266", accent2: "#38f5c8", water: "#061024" },
    city: { density: 0.6, height: 0.48, windowLit: 0.52, neon: 0.4, water: true, bridge: false, traffic: 0.42 },
    weather: { type: "clear", intensity: 0.25 },
    mood: "dreamy",
    energy: 0.44,
  },
  historicAsia: {
    archetype: "historic-asia",
    sky: { top: "#060618", mid: "#181332", horizon: "#422042", stars: 0.65, moon: "full", moonPos: 0.72, clouds: 0.4, aurora: false },
    palette: { far: "#1e1634", mid: "#130e24", near: "#090614", windowWarm: "#ffbe5e", windowCool: "#8fe4ff", accent: "#ff4b4b", accent2: "#ffb84d", water: "#09071a" },
    city: { density: 0.76, height: 0.58, windowLit: 0.62, neon: 0.52, water: true, bridge: false, traffic: 0.52 },
    weather: { type: "drizzle", intensity: 0.4 },
    mood: "warm",
    energy: 0.5,
  },
};

// Per-city overrides keyed by city id from src/cities/index.js
const CITY_OVERRIDES = {
  agra: { theme: "desertGold", landmark: "dome", city: { water: true, height: 0.45 }, sky: { horizon: "#4c2b4e", moon: "full" } },
  amsterdam: { theme: "euroWarm", landmark: "spire", city: { water: true, bridge: true, height: 0.44 }, weather: { type: "drizzle", intensity: 0.42 } },
  athens: { theme: "coastalDusk", landmark: "mountain", city: { water: false, height: 0.46 }, sky: { horizon: "#46294a" } },
  bali: { theme: "tropicalNight", landmark: "pagoda", city: { density: 0.45, height: 0.36, water: true }, sky: { stars: 0.92 } },
  bangkok: { theme: "historicAsia", landmark: "pagoda", city: { density: 0.86, height: 0.76, neon: 0.78, water: true, traffic: 0.75 }, weather: { type: "rain", intensity: 0.5 } },
  barcelona: { theme: "coastalDusk", landmark: "spire", city: { height: 0.56, water: true }, sky: { horizon: "#542a48" } },
  berlin: { theme: "euroWarm", landmark: "tower", city: { water: false, height: 0.62, neon: 0.42 }, weather: { type: "drizzle", intensity: 0.45 }, mood: "noir" },
  boston: { theme: "metroGrid", landmark: "bridge", city: { height: 0.68, water: true }, weather: { type: "snow", intensity: 0.35 } },
  budapest: { theme: "euroWarm", landmark: "dome", city: { water: true, bridge: true, height: 0.52 }, palette: { accent: "#ffbe55" } },
  "buenos-aires": { theme: "coastalDusk", landmark: "spire", city: { height: 0.66, neon: 0.48, water: false }, sky: { horizon: "#48264c" } },
  cairo: { theme: "desertGold", landmark: "pyramid", city: { height: 0.46, water: true }, sky: { stars: 0.9, horizon: "#5c3040" } },
  "cape-town": { theme: "coastalDusk", landmark: "mountain", city: { height: 0.52, water: true }, sky: { stars: 0.85 } },
  chicago: { theme: "metroGrid", landmark: "tower", city: { height: 0.94, density: 0.92, water: true, bridge: false }, weather: { type: "snow", intensity: 0.4 } },
  chongqing: { theme: "neonEast", landmark: "bridge", city: { height: 0.95, density: 0.96, neon: 0.96, water: true, bridge: true }, weather: { type: "fog", intensity: 0.62 }, palette: { accent: "#ff3c5f", accent2: "#ff9d3b" } },
  copenhagen: { theme: "nordicFrost", landmark: "spire", sky: { aurora: false }, city: { water: true, bridge: true, height: 0.46 }, weather: { type: "drizzle", intensity: 0.38 } },
  dubai: { theme: "desertGold", landmark: "burj", city: { height: 0.95, density: 0.88, neon: 0.72, water: true }, palette: { accent: "#4de8ff", accent2: "#ffc86e" }, sky: { horizon: "#3c2348" } },
  dublin: { theme: "euroWarm", landmark: "spire", city: { water: true, bridge: true, height: 0.46 }, weather: { type: "rain", intensity: 0.52 }, mood: "melancholic" },
  florence: { theme: "euroWarm", landmark: "dome", city: { water: true, bridge: true, height: 0.48 }, sky: { horizon: "#482942" } },
  hamburg: { theme: "euroWarm", landmark: "spire", city: { water: true, bridge: false, height: 0.54 }, weather: { type: "fog", intensity: 0.5 } },
  havana: { theme: "tropicalNight", landmark: "lighthouse", city: { height: 0.44, water: true, neon: 0.38 }, sky: { horizon: "#542a46" }, palette: { accent: "#ff6b6b", accent2: "#4cf2d6" } },
  "hong-kong": { theme: "neonEast", landmark: "mountain", city: { height: 0.95, density: 0.96, neon: 0.96, water: true, traffic: 0.85 }, weather: { type: "drizzle", intensity: 0.45 } },
  honolulu: { theme: "tropicalNight", landmark: "mountain", city: { height: 0.56, water: true, density: 0.58 }, sky: { stars: 0.9, horizon: "#402652" } },
  istanbul: { theme: "desertGold", landmark: "dome", city: { water: true, bridge: true, height: 0.56 }, sky: { horizon: "#4e2848" } },
  "kuala-lumpur": { theme: "neonEast", landmark: "petronas", city: { height: 0.92, neon: 0.78, water: false }, weather: { type: "storm", intensity: 0.5 } },
  kyoto: { theme: "historicAsia", landmark: "pagoda", city: { height: 0.42, density: 0.64, neon: 0.32, water: true, traffic: 0.28 }, weather: { type: "drizzle", intensity: 0.35 }, mood: "calm" },
  "las-vegas": { theme: "desertGold", landmark: "pyramid", city: { height: 0.76, neon: 0.98, water: false, traffic: 0.88 }, palette: { accent: "#ff2f92", accent2: "#ffcf40" }, mood: "electric", energy: 0.75 },
  lisbon: { theme: "coastalDusk", landmark: "bridge", city: { height: 0.5, water: true, bridge: true }, sky: { horizon: "#4e2a46" } },
  london: { theme: "euroWarm", landmark: "ferris", city: { height: 0.68, water: true, bridge: true, neon: 0.34 }, weather: { type: "drizzle", intensity: 0.48 }, mood: "melancholic" },
  "los-angeles": { theme: "coastalDusk", landmark: "mountain", city: { height: 0.68, neon: 0.62, water: false, traffic: 0.85 }, sky: { horizon: "#5c2752" }, palette: { accent: "#ff5ca8", accent2: "#46e6ff" } },
  madrid: { theme: "euroWarm", landmark: "dome", city: { height: 0.56, water: false, bridge: false }, sky: { horizon: "#482644" } },
  marrakech: { theme: "desertGold", landmark: "dome", city: { height: 0.42, water: false, density: 0.66 }, sky: { stars: 0.92, horizon: "#5a2b3c" } },
  melbourne: { theme: "metroGrid", landmark: "tower", city: { height: 0.78, water: true, bridge: true, neon: 0.52 }, weather: { type: "clear", intensity: 0.3 } },
  "mexico-city": { theme: "coastalDusk", landmark: "tower", city: { height: 0.72, density: 0.88, water: false, traffic: 0.78 }, sky: { horizon: "#4a2448" } },
  miami: { theme: "tropicalNight", landmark: "lighthouse", city: { height: 0.74, neon: 0.84, water: true }, palette: { accent: "#ff44a8", accent2: "#38f5e0" }, sky: { horizon: "#442254" } },
  munich: { theme: "euroWarm", landmark: "spire", city: { height: 0.48, water: false, bridge: false }, weather: { type: "snow", intensity: 0.4 } },
  "new-delhi": { theme: "desertGold", landmark: "dome", city: { height: 0.58, density: 0.82, water: false, traffic: 0.74 }, weather: { type: "fog", intensity: 0.42 } },
  "new-orleans": { theme: "tropicalNight", landmark: "bridge", city: { height: 0.5, neon: 0.62, water: true, bridge: true }, palette: { accent: "#ffb84d", accent2: "#b46bff" }, weather: { type: "drizzle", intensity: 0.35 } },
  "new-york": { theme: "metroGrid", landmark: "spire", city: { height: 0.95, density: 0.96, water: true, bridge: true, neon: 0.7, traffic: 0.86 }, weather: { type: "clear", intensity: 0.3 }, energy: 0.65 },
  osaka: { theme: "neonEast", landmark: "ferris", city: { height: 0.82, neon: 0.96, water: true }, palette: { accent: "#ff5533", accent2: "#38f5d5" }, weather: { type: "rain", intensity: 0.48 } },
  paris: { theme: "euroWarm", landmark: "eiffel", city: { height: 0.52, water: true, bridge: true, neon: 0.18 }, sky: { horizon: "#3c2648", moon: "full" } },
  porto: { theme: "coastalDusk", landmark: "bridge", city: { height: 0.48, water: true, bridge: true }, weather: { type: "fog", intensity: 0.38 } },
  prague: { theme: "euroWarm", landmark: "spire", city: { height: 0.5, water: true, bridge: true }, weather: { type: "snow", intensity: 0.36 }, sky: { moon: "full" } },
  reykjavik: { theme: "nordicFrost", landmark: "mountain", city: { height: 0.36, density: 0.48, water: true }, sky: { aurora: true, stars: 0.95 }, weather: { type: "snow", intensity: 0.5 } },
  rio: { theme: "tropicalNight", landmark: "christ", city: { height: 0.62, water: true }, sky: { horizon: "#482652", stars: 0.85 } },
  rome: { theme: "euroWarm", landmark: "dome", city: { height: 0.48, water: true, bridge: true }, sky: { horizon: "#4c2a42" } },
  "san-francisco": { theme: "coastalDusk", landmark: "bridge", city: { height: 0.72, water: true, bridge: true }, weather: { type: "fog", intensity: 0.58 }, palette: { accent: "#ff5c42", accent2: "#70d8ff" } },
  seattle: { theme: "metroGrid", landmark: "tower", city: { height: 0.74, water: true, bridge: false }, weather: { type: "rain", intensity: 0.65 }, sky: { top: "#050914", mid: "#101c2c", horizon: "#203444" }, mood: "melancholic" },
  seoul: { theme: "neonEast", landmark: "tower", city: { height: 0.88, neon: 0.9, water: true, bridge: true }, weather: { type: "rain", intensity: 0.5 }, palette: { accent: "#ff4893", accent2: "#48d8ff" } },
  singapore: { theme: "neonEast", landmark: "ferris", city: { height: 0.9, neon: 0.85, water: true }, palette: { accent: "#3ff5c8", accent2: "#ff5ea8" }, weather: { type: "storm", intensity: 0.45 } },
  stockholm: { theme: "nordicFrost", landmark: "spire", city: { height: 0.48, water: true, bridge: true }, sky: { aurora: true }, weather: { type: "snow", intensity: 0.4 } },
  sydney: { theme: "coastalDusk", landmark: "opera", city: { height: 0.76, water: true, bridge: true }, sky: { horizon: "#362452", stars: 0.82 } },
  taipei: { theme: "neonEast", landmark: "burj", city: { height: 0.9, neon: 0.88, water: false }, weather: { type: "rain", intensity: 0.6 } },
  tokyo: { theme: "neonEast", landmark: "tower", city: { height: 0.92, density: 0.95, neon: 0.95, water: true, bridge: false, traffic: 0.86 }, weather: { type: "rain", intensity: 0.58 }, palette: { accent: "#ff3377", accent2: "#30f0e0" } },
  toronto: { theme: "metroGrid", landmark: "cn-tower", city: { height: 0.88, water: true, bridge: false }, weather: { type: "snow", intensity: 0.42 } },
  vancouver: { theme: "coastalDusk", landmark: "mountain", city: { height: 0.76, water: true, bridge: false }, weather: { type: "rain", intensity: 0.55 }, sky: { top: "#050a18", mid: "#111f34", horizon: "#23364c" } },
  venice: { theme: "euroWarm", landmark: "dome", city: { height: 0.42, water: true, bridge: true, traffic: 0.25 }, sky: { moon: "full", horizon: "#3e2648" }, mood: "dreamy" },
};

function merge(base, ov) {
  return {
    ...base,
    ...ov,
    sky: { ...base.sky, ...(ov.sky || {}) },
    palette: { ...base.palette, ...(ov.palette || {}) },
    city: { ...base.city, ...(ov.city || {}) },
    weather: { ...base.weather, ...(ov.weather || {}) },
  };
}

/**
 * Return a normalized SceneSpec for any city object `{ id, label }`.
 */
export function citySceneSpec(city) {
  const ov = CITY_OVERRIDES[city.id] || { theme: "metroGrid", landmark: "tower" };
  const base = THEMES[ov.theme] || THEMES.metroGrid;
  const merged = merge(base, {
    id: city.id,
    title: city.label,
    seed: hashSeed(`tars:${city.id}`),
    landmark: ov.landmark || "tower",
    ...ov,
  });
  return normalizeSceneSpec(merged);
}
