// Unified 480x270 procedural diorama router for #screen.
// Delegates flagship bespoke dioramas (Amsterdam, Prague) to their dedicated
// modules and renders every other city + QVAC/wish SceneSpec through the
// composable 480x270 WorldDiorama engine (zero Web Audio coupling).

import { normalizeSceneSpec } from "./spec.js";
import { AmsterdamDiorama } from "./diorama-amsterdam.js";
import { PragueDiorama } from "./diorama-prague.js";
import { WorldDiorama } from "./diorama-world.js";

export class ProceduralCityRenderer {
  constructor(spec) {
    this.amsterdam = null;
    this.prague = null;
    this.world = null;
    this.active = null;
    this.setSpec(spec);
  }

  setLiveState({ energy } = {}) {
    if (typeof energy !== "number" || !Number.isFinite(energy)) return;
    if (this.active && typeof this.active.setLiveState === "function") {
      this.active.setLiveState({ energy });
    }
  }

  setSpec(rawSpec) {
    this.spec = normalizeSceneSpec(rawSpec);
    if (this.spec.id === "amsterdam") {
      if (!this.amsterdam) this.amsterdam = new AmsterdamDiorama();
      this.amsterdam.setLiveState({ energy: this.spec.energy, weather: this.spec.weather });
      this.active = this.amsterdam;
    } else if (this.spec.id === "prague") {
      if (!this.prague) this.prague = new PragueDiorama();
      this.prague.setLiveState({ energy: this.spec.energy, weather: this.spec.weather });
      this.active = this.prague;
    } else {
      if (!this.world) this.world = new WorldDiorama(this.spec);
      else this.world.setSpec(this.spec);
      this.active = this.world;
    }
  }

  draw(ctx, cw, ch, dt = 1 / 60) {
    if (this.active) this.active.draw(ctx, cw, ch, dt);
  }
}
