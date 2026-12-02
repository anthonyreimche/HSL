// What activate() registers: the HSL panel under core's old panel id, title,
// dock spot, reset and mask instance (so saved layouts and masks keep it),
// Preferences ▸ HSL as core had it, and the mixer's stage of this release's
// line; no stylesheet. And what a Preferences ▸ HSL change does at once.

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { pickView } from "../src/band-store";
import { HSL_MASK_PANEL } from "../src/HSLPanel";
import { LINE, PANEL_ID, activate } from "../src/index";
import type { ProcessingStageContribution } from "../src/safelight";
import { HSL_SETTINGS } from "../src/settings";
import { hslStage } from "../src/stages";
import { React } from "../src/rt";
import manifest from "../safelight.json";
import { DEFAULT_HSL, fakeApi } from "./support/fake-api";

const text = ({ derive: _, ...rest }: ProcessingStageContribution) => rest;

const RED = { ...DEFAULT_HSL, hue: { ...DEFAULT_HSL.hue, red: 100 } };

/** The layout the panel's Tabs / All switch holds. */
const holding = () =>
  within(screen.getByRole("group", { name: "HSL view" }))
    .getAllByRole("button")
    .filter((b) => b.dataset.active === "true")
    .map((b) => b.textContent);

afterEach(() => {
  cleanup();
  pickView(null);
});

describe("activate", () => {
  it("registers the HSL panel, as core's core.hsl did", () => {
    const rig = fakeApi();
    activate(rig.api);
    expect(rig.panels).toEqual([
      {
        id: "core.hsl",
        title: "HSL",
        component: expect.any(Function),
        defaultDock: { module: "develop", direction: "right", order: 11, width: 280, height: 220 },
        modules: ["develop"],
        onReset: expect.any(Function),
        mask: HSL_MASK_PANEL,
      },
    ]);
    expect(PANEL_ID).toBe("core.hsl");
    expect(HSL_MASK_PANEL).toMatchObject({ order: 40, owns: ["hsl"] });
  });

  it("resets the bands as one step from the dock header", () => {
    const rig = fakeApi({ ...DEFAULT_HSL, hue: { ...DEFAULT_HSL.hue, red: 30 } });
    activate(rig.api);
    rig.panels[0].onReset?.();
    expect(rig.calls).toEqual([{ resetParams: ["hsl"], label: "Reset HSL" }]);
  });

  it("registers Preferences ▸ HSL with core's keys", () => {
    const rig = fakeApi();
    activate(rig.api);
    expect(rig.settingsSections).toEqual([HSL_SETTINGS]);
    expect(HSL_SETTINGS.fields.map((f) => [f.key, f.default])).toEqual([
      ["defaultView", "tabs"],
      ["hueRange", 100],
      ["smoothness", 100],
      ["pickerSensitivity", 0.5],
    ]);
  });

  it("registers the stage of the line its major version names", () => {
    const rig = fakeApi();
    activate(rig.api);
    expect(LINE).toBe(Number(manifest.version.split(".")[0]));
    expect(rig.stages.map(text)).toEqual([text(hslStage(LINE))]);
  });

  it("is a line 3 release", () => {
    expect(LINE).toBe(3);
  });

  it("registers no stylesheet: the kit lays the panel out", () => {
    const rig = fakeApi();
    activate(rig.api);
    expect(rig.stylesheets).toEqual([]);
  });
});

describe("a Preferences ▸ HSL change", () => {
  it("has the live view draw the band shaping (Colour range, Smoothness) at once", () => {
    const rig = fakeApi(RED);
    activate(rig.api);
    rig.changeSetting("hueRange", 50);
    rig.changeSetting("smoothness", 0);
    const redraws = rig.calls.filter((c) => "setParam" in c);
    expect(redraws).toEqual([
      { setParam: "hsl", value: RED },
      { setParam: "hsl", value: RED },
    ]);
    expect(redraws.every((c) => "value" in c && c.value !== RED)).toBe(true);
    expect(rig.calls.some((c) => "commitEdit" in c)).toBe(false);
  });

  it("draws nothing for the other settings, or with no photo open", () => {
    const rig = fakeApi(RED);
    activate(rig.api);
    rig.changeSetting("pickerSensitivity", 1);
    rig.changeSetting("defaultView", "all");
    rig.develop.setState({ photoId: null });
    rig.changeSetting("hueRange", 150);
    expect(rig.calls).toEqual([]);
  });

  it("puts the layout it names in place of one picked earlier this session, panel open or not", () => {
    const rig = fakeApi();
    activate(rig.api);
    const Panel = rig.panels[0].component;
    render(React.createElement(Panel));
    fireEvent.click(within(screen.getByRole("group", { name: "HSL view" })).getByRole("button", { name: "Tabs" }));
    act(() => rig.changeSetting("defaultView", "all"));
    expect(holding()).toEqual(["All"]);

    fireEvent.click(within(screen.getByRole("group", { name: "HSL view" })).getByRole("button", { name: "Tabs" }));
    cleanup();
    rig.changeSetting("defaultView", "all");
    render(React.createElement(Panel));
    expect(holding()).toEqual(["All"]);
  });
});
