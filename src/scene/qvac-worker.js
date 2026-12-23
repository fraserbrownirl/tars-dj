// Dedicated Worker running @qvac/llm-llamacpp@0.82.0 (WASM + WebGPU) with
// VisionPsy2-490M cached in OPFS. Loaded lazily only when a listener opts into
// QVAC WebGPU inside the Dream panel — zero bytes fetched on normal page load.

import LlmLlamacpp from "@qvac/llm-llamacpp";
import { SCENE_SYSTEM_PROMPT } from "./spec.js";

const MODEL_URL =
  "https://huggingface.co/qvac/VisionPsy2-490M-GGUF/resolve/6cf5815fe06c87445e4870523d0d27b4225416c9/VisionPsy2-490M-q4_k_m-imat.gguf";
const MMPROJ_URL =
  "https://huggingface.co/qvac/VisionPsy2-490M-GGUF/resolve/6cf5815fe06c87445e4870523d0d27b4225416c9/mmproj-VisionPsy2-490M-q8.gguf";

const MODEL_FILE = "VisionPsy2-490M-q4_k_m-imat.gguf";
const MMPROJ_FILE = "mmproj-VisionPsy2-490M-q8.gguf";

let model = null;
let loading = null;

async function ensureOpfsFile(url, filename, label) {
  const root = await navigator.storage.getDirectory();
  const dir = await root.getDirectoryHandle("qvac-models", { create: true });

  try {
    const existing = await dir.getFileHandle(filename);
    const f = await existing.getFile();
    if (f.size > 10_000_000) {
      self.postMessage({ type: "status", text: `${label}: cached (${(f.size / 1e6).toFixed(0)} MB)` });
      return;
    }
  } catch {
    /* not cached yet */
  }

  self.postMessage({ type: "status", text: `downloading ${label}…` });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${label}`);
  const total = Number(res.headers.get("content-length") || 0);
  const fh = await dir.getFileHandle(filename, { create: true });
  const writable = await fh.createWritable();
  const reader = res.body.getReader();
  let received = 0;
  let lastReport = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    await writable.write(value);
    received += value.byteLength;
    const now = performance.now();
    if (now - lastReport > 250) {
      lastReport = now;
      const pct = total ? ` ${Math.round((received / total) * 100)}%` : "";
      self.postMessage({
        type: "status",
        text: `downloading ${label}:${pct} (${(received / 1e6).toFixed(0)} MB)`,
      });
    }
  }
  await writable.close();
}

async function ensureModelLoaded() {
  if (model) return model;
  if (!loading) {
    loading = (async () => {
      await ensureOpfsFile(MODEL_URL, MODEL_FILE, "VisionPsy2-490M");
      await ensureOpfsFile(MMPROJ_URL, MMPROJ_FILE, "vision projector");
      self.postMessage({ type: "status", text: "loading QVAC WebGPU…" });
      const inst = new LlmLlamacpp({
        files: {
          model: [`/qvac-models/${MODEL_FILE}`],
          projectionModel: `/qvac-models/${MMPROJ_FILE}`,
        },
        config: {
          device: "gpu",
          backend: "webgpu",
          gpu_layers: "99",
          ctx_size: "4096",
          flash_attn: "on",
        },
        opts: { stats: true },
      });
      await inst.load();
      model = inst;
      self.postMessage({ type: "ready" });
      return inst;
    })().catch((err) => {
      loading = null;
      throw err;
    });
  }
  return loading;
}

self.onmessage = async (ev) => {
  const { id, type, prompt, imageBytes, paletteHint } = ev.data || {};
  try {
    if (type === "preload") {
      await ensureModelLoaded();
      self.postMessage({ id, type: "result", ok: true });
      return;
    }
    if (type === "dream") {
      const m = await ensureModelLoaded();
      self.postMessage({ type: "status", text: imageBytes ? "QVAC Vision reading photo…" : "QVAC dreaming scene…" });

      const messages = [];
      if (imageBytes) {
        messages.push({ role: "user", type: "media", content: new Uint8Array(imageBytes) });
      }
      const userLine = [
        SCENE_SYSTEM_PROMPT,
        "",
        `Listener request: ${prompt || "turn this scene into a cozy nocturnal pixel-art city"}`,
        paletteHint ? `Color hint: ${paletteHint}` : "",
        "Respond with ONLY the JSON object:",
      ]
        .filter(Boolean)
        .join("\n");
      messages.push({ role: "user", content: userLine });

      const response = await m.run(messages, {
        generationParams: { predict: 320, temp: 0.45 },
      });
      let text = "";
      response.onUpdate((chunk) => {
        text += chunk;
      });
      const final = await response.await();
      const raw = text || final?.text || "";
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("QVAC output contained no JSON object");
      const parsed = JSON.parse(match[0]);
      self.postMessage({
        id,
        type: "result",
        ok: true,
        spec: parsed,
        device: final?.stats?.backendDevice || response?.stats?.backendDevice || "webgpu",
      });
    }
  } catch (err) {
    self.postMessage({
      id,
      type: "result",
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
