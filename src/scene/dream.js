// Scene dreaming: turns a text prompt + optional reference image into a
// validated SceneSpec JSON.
// - Instant path: deterministic local synthesizer + offscreen <canvas> palette
//   extractor (0ms, works on every device, zero download).
// - QVAC Browser SDK path: optional lazy-loaded WebGPU/WASM LLM via @qvac/sdk
//   when configured (no COOP/COEP headers required).

import { normalizeSceneSpec, hashSeed, SCENE_SYSTEM_PROMPT } from "./spec.js";

function rgbToHex(r, g, b) {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
      .join("")
  );
}

function darken(rgb, factor) {
  return [rgb[0] * factor, rgb[1] * factor, rgb[2] * factor];
}

function brighten(rgb, factor) {
  return [
    Math.min(255, rgb[0] * factor + 28),
    Math.min(255, rgb[1] * factor + 24),
    Math.min(255, rgb[2] * factor + 20),
  ];
}

/**
 * Extract nocturnal sky/horizon/accent colors from a user-supplied reference
 * image entirely in-browser via an offscreen canvas.
 */
export async function extractImagePalette(file) {
  const bmp = await createImageBitmap(file);
  const w = 48;
  const h = 27;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();

  const { data } = ctx.getImageData(0, 0, w, h);
  const avgBand = (y0, y1) => {
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
      }
    }
    return n ? [r / n, g / n, b / n] : [12, 16, 40];
  };

  // Find most saturated pixel for neon accent
  let bestSat = -1;
  let accentRgb = [255, 100, 140];
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max > 40 ? (max - min) / max : 0;
    if (sat > bestSat) {
      bestSat = sat;
      accentRgb = [r, g, b];
    }
  }

  const topRaw = avgBand(0, 8);
  const midRaw = avgBand(8, 16);
  const horRaw = avgBand(16, 23);

  // Pull extracted colors into a rich nocturnal envelope so windows pop
  const top = darken(topRaw, 0.25);
  const mid = darken(midRaw, 0.42);
  const horizon = darken(horRaw, 0.62);

  return {
    sky: {
      top: rgbToHex(...top),
      mid: rgbToHex(...mid),
      horizon: rgbToHex(...horizon),
    },
    palette: {
      far: rgbToHex(...darken(midRaw, 0.36)),
      mid: rgbToHex(...darken(midRaw, 0.22)),
      near: rgbToHex(...darken(topRaw, 0.12)),
      accent: rgbToHex(...brighten(accentRgb, 1.05)),
      water: rgbToHex(...darken(topRaw, 0.18)),
    },
  };
}

/**
 * Deterministic prompt -> SceneSpec synthesis (zero latency fallback + offline mode).
 */
export function synthesizeSceneFromPrompt(prompt, imagePalette = null) {
  const p = String(prompt || "").toLowerCase();
  const seed = hashSeed(`dream:${p || "night"}`);

  let archetype = "metropolis";
  if (/tokyo|shibuya|cyber|neon|seoul|hong kong|osaka|chongqing|blade/.test(p)) archetype = "neon-metro";
  else if (/paris|venice|prague|london|europe|canal|old town|cobble/.test(p)) archetype = "european";
  else if (/kyoto|temple|pagoda|lantern|shrine|japan/.test(p)) archetype = "historic-asia";
  else if (/nordic|iceland|reykjavik|fjord|oslo|stockholm|arctic|aurora/.test(p)) archetype = "nordic";
  else if (/desert|cairo|dubai|dune|morocco|sand|oasis|marrakech/.test(p)) archetype = "desert";
  else if (/beach|bali|tropical|miami|island|palm|hawaii|rio|havana/.test(p)) archetype = "tropical";
  else if (/coast|harbor|harbour|sea|ocean|bay|lisbon|sydney/.test(p)) archetype = "coastal";

  let landmark = "tower";
  if (/eiffel|paris/.test(p)) landmark = "eiffel";
  else if (/bridge|golden gate|brooklyn/.test(p)) landmark = "bridge";
  else if (/pagoda|kyoto|temple|shrine/.test(p)) landmark = "pagoda";
  else if (/pyramid|cairo|giza/.test(p)) landmark = "pyramid";
  else if (/dome|mosque|cathedral|istanbul|rome|florence/.test(p)) landmark = "dome";
  else if (/opera|sydney/.test(p)) landmark = "opera";
  else if (/ferris|wheel|london/.test(p)) landmark = "ferris";
  else if (/lighthouse|beacon|coast/.test(p)) landmark = "lighthouse";
  else if (/mountain|fuji|peak|alps|fjord/.test(p)) landmark = "mountain";
  else if (/burj|dubai/.test(p)) landmark = "burj";
  else if (/petronas|twin/.test(p)) landmark = "petronas";
  else if (/spire|gothic|cathedral|new york/.test(p)) landmark = "spire";

  let weather = "clear";
  let intensity = 0.45;
  if (/storm|thunder|lightning/.test(p)) { weather = "storm"; intensity = 0.72; }
  else if (/rain|downpour|wet/.test(p)) { weather = "rain"; intensity = 0.62; }
  else if (/drizzle|misty rain/.test(p)) { weather = "drizzle"; intensity = 0.45; }
  else if (/snow|blizzard|winter|frost/.test(p)) { weather = "snow"; intensity = 0.58; }
  else if (/fog|mist|haze/.test(p)) { weather = "fog"; intensity = 0.6; }

  const aurora = /aurora|northern lights|iceland|arctic|reykjavik/.test(p);
  const neon = /neon|cyber|tokyo|shibuya|miami|vegas|synth/.test(p) ? 0.92 : /warm|quiet|old|historic/.test(p) ? 0.2 : 0.5;
  const water = !/desert|inland|alley|street only/.test(p);
  const bridge = /bridge|river|harbor|bay/.test(p);
  const moon = /blood moon|red moon/.test(p) ? "blood" : /full moon/.test(p) ? "full" : /no moon|moonless/.test(p) ? "none" : "crescent";

  const title = prompt && prompt.trim()
    ? prompt.trim().split(/\s+/).slice(0, 3).join(" ")
    : "Dreamed City";

  const base = {
    id: `dream-${seed.toString(36).slice(0, 6)}`,
    title,
    seed,
    archetype,
    landmark,
    sky: {
      top: aurora ? "#030a18" : neon > 0.7 ? "#050416" : "#06081c",
      mid: aurora ? "#0a2034" : neon > 0.7 ? "#160e34" : "#14183a",
      horizon: /sunset|dusk|warm|amber|gold/.test(p) ? "#5a2c44" : neon > 0.7 ? "#3c1852" : "#2e244c",
      stars: weather === "clear" ? 0.82 : 0.45,
      moon,
      moonPos: 0.2 + ((seed % 60) / 100),
      clouds: weather === "clear" ? 0.3 : 0.62,
      aurora,
    },
    palette: {
      far: "#161938",
      mid: "#0e1026",
      near: "#060714",
      windowWarm: "#ffca6a",
      windowCool: "#7ee8ff",
      accent: /pink|magenta|cyber|neon|tokyo/.test(p) ? "#ff388c" : /cyan|teal|blue/.test(p) ? "#34e8ff" : "#ff884d",
      accent2: "#3ef2d0",
      water: "#07091b",
    },
    city: {
      density: /dense|cyber|tokyo|new york/.test(p) ? 0.92 : /quiet|village|island/.test(p) ? 0.5 : 0.78,
      height: /skyscrap|cyber|tower|metro/.test(p) ? 0.9 : /village|canal|kyoto/.test(p) ? 0.44 : 0.68,
      windowLit: 0.6,
      neon,
      water,
      bridge,
      traffic: /busy|rush|cyber/.test(p) ? 0.85 : /quiet|calm|sleepy/.test(p) ? 0.25 : 0.55,
    },
    weather: { type: weather, intensity },
    mood: neon > 0.7 ? "electric" : weather === "rain" ? "melancholic" : "dreamy",
    energy: neon > 0.7 ? 0.68 : 0.46,
  };

  if (imagePalette) {
    base.sky = { ...base.sky, ...imagePalette.sky };
    base.palette = { ...base.palette, ...imagePalette.palette };
  }

  return normalizeSceneSpec(base);
}

/**
 * Optional QVAC Browser SDK path (lazy-loaded only when a GGUF model URL is
 * configured via ?qvacModel=... or localStorage["tars:qvacModel"]).
 * Falls back cleanly to synthesizeSceneFromPrompt() if unavailable.
 */
export async function dreamScene(prompt, { imageFile = null, onStatus = () => {} } = {}) {
  let imagePalette = null;
  if (imageFile) {
    onStatus("reading image palette…");
    try {
      imagePalette = await extractImagePalette(imageFile);
    } catch {
      imagePalette = null;
    }
  }

  const qvacModel =
    new URLSearchParams(location.search).get("qvacModel") ||
    localStorage.getItem("tars:qvacModel") ||
    "";

  if (qvacModel && typeof navigator !== "undefined" && navigator.gpu) {
    try {
      onStatus("loading QVAC WebGPU…");
      // Dynamic import keeps @qvac/sdk out of the default 15KB bundle until enabled.
      const sdkName = "@qvac/sdk";
      const qvac = await import(/* @vite-ignore */ sdkName);
      if (typeof qvac.loadModel === "function" && typeof qvac.completion === "function") {
        const modelId = await qvac.loadModel(qvacModel);
        onStatus("dreaming on QVAC WebGPU…");
        const paletteHint = imagePalette
          ? ` Reference photo palette: sky ${imagePalette.sky.top}/${imagePalette.sky.horizon}, accent ${imagePalette.palette.accent}.`
          : "";
        const res = await qvac.completion({
          modelId,
          prompt: `${SCENE_SYSTEM_PROMPT}\n\nUser request: ${prompt || "nocturnal lofi city"}${paletteHint}\nJSON:`,
          max_tokens: 260,
          temperature: 0.7,
        });
        const text = typeof res === "string" ? res : res?.text || res?.content || "";
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          return { spec: normalizeSceneSpec(parsed), engine: "qvac-webgpu" };
        }
      }
    } catch {
      /* fall through to instant local synthesizer */
    }
  }

  return {
    spec: synthesizeSceneFromPrompt(prompt, imagePalette),
    engine: imagePalette ? "local+palette" : "local",
  };
}
