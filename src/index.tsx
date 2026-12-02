// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

// Registers the Develop "HSL" panel with its mask instance, Preferences ▸ HSL,
// and the mixer's stage of this release's line. It was core's built-in
// `core.hsl` until Safelight 3.2.0 and keeps that panel id, so saved layouts
// keep it where it was.

import { pickView } from "./band-store";
import { HSL_MASK_PANEL, hslPanel } from "./HSLPanel";
import { initRuntime } from "./rt";
import type { Line, SafelightAPI } from "./safelight";
import { HSL_SETTINGS } from "./settings";
import { hslStage } from "./stages";
import { targetTool } from "./target";

export const PANEL_ID = "core.hsl";

/** The settings the stage derives its uniforms from. */
const SHAPING_KEYS = new Set(["hueRange", "smoothness"]);

/** Core up to 3.2.9 hands the live view a stage's uniforms derived again from
 *  a changed setting without drawing a frame, so the new shaping would show
 *  only at the next edit. The bands set again, the same values in a new
 *  object, have it draw; history compares values, so this is no edit. */
function redrawLive(host: SafelightAPI): void {
  const { photoId, params, setParam } = host.stores.useDevelopStore.getState();
  if (photoId) setParam("hsl", { ...params.hsl });
}

/** The release line: this release's major version (vite.config.ts). */
export const LINE = __SAFELIGHT_LINE__ as Line;

export function activate(host: SafelightAPI): void {
  initRuntime(host);
  host.registerProcessingStage(hslStage(LINE));
  host.registerPanel({
    id: PANEL_ID,
    title: "HSL",
    component: hslPanel(targetTool(host)),
    defaultDock: { module: "develop", direction: "right", order: 11, width: 280, height: 220 },
    modules: ["develop"],
    onReset: () => void host.stores.useDevelopStore.getState().resetParams(["hsl"], "Reset HSL"),
    mask: HSL_MASK_PANEL,
  });
  host.registerSettings(HSL_SETTINGS);
  // Preferences says its changes apply at once, so a changed default layout
  // replaces one picked earlier this session.
  host.settings.onChange((key) => {
    if (key === "defaultView") pickView(null);
    if (SHAPING_KEYS.has(key)) redrawLive(host);
  });
}
