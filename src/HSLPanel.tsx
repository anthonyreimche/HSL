// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

// The Develop "HSL" panel: the target tool's switch, the Tabs / All / Colour layout
// switch and the mixer over the photo's bands; and its per-mask instance, the
// same mixer over a mask's own bands. The target tool drives the photo's bands
// only.

import { pickView, selectBand, selectColour, usePickedView, useSelectedBand, useSelectedColour } from "./band-store";
import { BAND_OPTIONS, HSLMixer } from "./HSLMixer";
import { React, api } from "./rt";
import type { HSLAdjustments, HSLBand, HSLChannel, MaskPanelContribution, PickDragTool } from "./safelight";
import { VIEW_DEFAULT, type HslView } from "./settings";
import { isDefaultHSL } from "./stages";

const VIEWS: { value: HslView; label: string }[] = [
  { value: "tabs", label: "Tabs" },
  { value: "all", label: "All" },
  { value: "colour", label: "Colour" },
];

const TARGET_TITLES: Record<HSLBand, string> = {
  hue: "Click-drag up/down on the image to adjust hue",
  saturation: "Click-drag up/down on the image to adjust saturation",
  luminance: "Click-drag up/down on the image to adjust luminance",
};

const withValue = (hsl: HSLAdjustments, band: HSLBand, channel: HSLChannel, value: number): HSLAdjustments => ({
  ...hsl,
  [band]: { ...hsl[band], [channel]: value },
});

// How long an ask to build ahead waits for the window to fall idle at most.
const WARM_WAIT_MS = 2000;

const subscribeDefaultView = (onChange: () => void) =>
  api.settings.onChange((key) => {
    if (key === "defaultView") onChange();
  });

const defaultView = () => api.settings.get<HslView>("defaultView", VIEW_DEFAULT);

/** React hook: Preferences ▸ HSL's default layout, following a change made
 *  while the panel is open. */
const useDefaultView = () => React.useSyncExternalStore(subscribeDefaultView, defaultView);

function whenIdle(fn: () => void): () => void {
  if (typeof requestIdleCallback === "function") {
    const id = requestIdleCallback(fn, { timeout: WARM_WAIT_MS });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(fn, WARM_WAIT_MS);
  return () => clearTimeout(id);
}

/** The panel, with the target tool it switches on. */
export function hslPanel(target: PickDragTool) {
  return function HSLPanel() {
    const { Panel, PickerIcon } = api.components;
    const { Button, SegmentedControl, Row, Stack } = api.ui;
    const useDevelopStore = api.stores.useDevelopStore;
    const hsl = useDevelopStore((s) => s.params.hsl);
    const setParam = useDevelopStore((s) => s.setParam);
    const commitEdit = useDevelopStore((s) => s.commitEdit);
    const photoId = useDevelopStore((s) => s.photoId);
    const picking = api.develop.usePickDragHeld();
    const band = useSelectedBand();
    const colour = useSelectedColour();
    const preferred = useDefaultView();
    const view = usePickedView() ?? preferred;
    const resting = isDefaultHSL(hsl);
    const t = api.i18n.useT();

    // While every band rests at 0 the stage is out of the program, and the
    // first band moved builds it in, which takes over a second on some GPUs.
    React.useEffect(() => {
      if (!photoId || !resting) return;
      return whenIdle(() => api.develop.prewarmStages());
    }, [photoId, resting]);

    return (
      <Panel id="HSL" title={t("HSL")}>
        <Stack gap={8}>
          <Row justify="space-between" align="stretch" gap={8}>
            <Button
              size="sm"
              active={picking}
              aria-pressed={picking}
              title={t(TARGET_TITLES[band])}
              onClick={() => api.develop.setPickDrag(picking ? null : target)}
            >
              <PickerIcon />
              {t("Target")}
            </Button>

            <div role="group" aria-label={t("HSL view")}>
              <SegmentedControl
                size="sm"
                value={view}
                onChange={(v) => {
                  const picked = VIEWS.find((o) => o.value === v);
                  if (picked) pickView(picked.value);
                }}
                options={VIEWS.map((o) => ({ ...o, label: t(o.label) }))}
              />
            </div>
          </Row>

          {/* The All and Colour layouts have no band tabs, so while the target tool is on a
              compact band switch gives the drag its target. */}
          {view !== "tabs" && picking && (
            <div role="group" aria-label={t("Target band")}>
              <SegmentedControl
                size="sm"
                value={band}
                onChange={(b) => {
                  const picked = BAND_OPTIONS.find((o) => o.value === b);
                  if (picked) selectBand(picked.value);
                }}
                options={BAND_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
              />
            </div>
          )}

          <HSLMixer
            value={hsl}
            onChange={(b, channel, v) => setParam("hsl", withValue(hsl, b, channel, v))}
            // Undo's step names are stored with the edit, so they stay English.
            onCommit={(b, channel) => void commitEdit(`HSL ${channel} ${b}`)}
            selectedBand={band}
            onBandChange={selectBand}
            selectedColour={colour}
            onColourChange={selectColour}
            view={view}
          />
        </Stack>
      </Panel>
    );
  };
}

const DEFAULT_BAND = { red: 0, orange: 0, yellow: 0, green: 0, aqua: 0, blue: 0, purple: 0, magenta: 0 };
const DEFAULT_HSL: HSLAdjustments = { hue: DEFAULT_BAND, saturation: DEFAULT_BAND, luminance: DEFAULT_BAND };

function HSLMaskPanel() {
  const scope = api.develop.useMaskScope();
  const hsl = scope.hsl ?? DEFAULT_HSL;
  return (
    <HSLMixer
      value={hsl}
      onChange={(band, channel, v) => scope.setHsl(withValue(hsl, band, channel, v))}
      onCommit={(band, channel) => scope.commit(`Mask HSL ${channel} ${band}`)}
    />
  );
}

export const HSL_MASK_PANEL: MaskPanelContribution = {
  component: HSLMaskPanel,
  order: 40,
  owns: ["hsl"],
};
