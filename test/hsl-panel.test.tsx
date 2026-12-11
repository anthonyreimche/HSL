// The panel: the Target switch holds and lets go of the canvas's pick-drag
// tool (the core lets go on Escape), Tabs / All switch the layout (the preference picks
// the first), All shows a band switch while the target tool is on, and the
// mixer writes the photo's bands, each gesture one step. The mask instance
// writes the mask's own bands.

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pickView, selectBand, selectColour } from "../src/band-store";
import { HSL_MASK_PANEL, hslPanel } from "../src/HSLPanel";
import { HSL_CHANNEL_COLORS } from "../src/HSLMixer";
import { React, initRuntime } from "../src/rt";
import { targetTool } from "../src/target";
import { DEFAULT_HSL, fakeApi } from "./support/fake-api";

const MIXED = { ...DEFAULT_HSL, saturation: { ...DEFAULT_HSL.saturation, blue: -30 } };

function setup(prefs: Record<string, unknown> = {}) {
  const rig = fakeApi(MIXED);
  for (const [k, v] of Object.entries(prefs)) rig.settings.set(k, v);
  initRuntime(rig.api);
  const tool = targetTool(rig.api);
  const Panel = hslPanel(tool);
  const view = render(<Panel />);
  return { rig, tool, view };
}

afterEach(() => {
  cleanup();
  selectBand("hue");
  selectColour("red");
  pickView(null);
  vi.useRealTimers();
});

const pressed = (name: string) => screen.getByRole("button", { name }).getAttribute("aria-pressed");

/** The option a kit segmented control in the named group holds. */
const holding = (group: string) =>
  within(screen.getByRole("group", { name: group }))
    .getAllByRole("button")
    .filter((b) => b.dataset.active === "true")
    .map((b) => b.textContent);

describe("the HSL panel", () => {
  it("holds the target tool while Target is on", () => {
    const { rig, tool } = setup();
    expect(pressed("Target")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "Target" }));
    expect(rig.held()).toBe(tool);
    expect(pressed("Target")).toBe("true");
    expect(screen.getByRole("button", { name: "Target" }).dataset.active).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Target" }));
    expect(rig.held()).toBeNull();
  });

  it("leaves Escape to the core while the target tool is held", () => {
    const added = vi.spyOn(window, "addEventListener");
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Target" }));
    expect(added.mock.calls.filter(([type]) => type === "keydown")).toEqual([]);
    added.mockRestore();
  });

  it("switches layout with the kit's segmented control, opening on Tabs", () => {
    setup();
    expect(holding("HSL view")).toEqual(["Tabs"]);
    fireEvent.click(within(screen.getByRole("group", { name: "HSL view" })).getByRole("button", { name: "All" }));
    expect(holding("HSL view")).toEqual(["All"]);
  });

  it("opens on the layout Preferences ▸ HSL picks", () => {
    setup({ defaultView: "all" });
    expect(holding("HSL view")).toEqual(["All"]);
    expect(screen.queryByRole("group", { name: "HSL band" })).toBeNull();
  });

  it("shows one band in Tabs, eight sliders, and switches band", () => {
    const { rig, view } = setup();
    expect(rig.sliders(view.container).map((s) => s.ariaLabel)).toEqual([
      "red hue",
      "orange hue",
      "yellow hue",
      "green hue",
      "aqua hue",
      "blue hue",
      "purple hue",
      "magenta hue",
    ]);
    expect(holding("HSL band")).toEqual(["Hue"]);
    fireEvent.click(within(screen.getByRole("group", { name: "HSL band" })).getByRole("button", { name: "Sat" }));
    expect(holding("HSL band")).toEqual(["Sat"]);
    expect(rig.sliders(view.container)[5]).toMatchObject({ ariaLabel: "blue saturation", value: -30 });
  });

  it("shows every band in All, and a band switch only while the target tool is on", () => {
    const { rig, view } = setup();
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    expect(rig.sliders(view.container)).toHaveLength(24);
    expect(screen.queryByRole("group", { name: "Target band" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Target" }));
    const target = screen.getByRole("group", { name: "Target band" });
    fireEvent.click(within(target).getByRole("button", { name: "Lum" }));
    expect(holding("Target band")).toEqual(["Lum"]);
  });

  it("titles each band of All with the kit's section, in full", () => {
    const { rig } = setup({ defaultView: "all" });
    const sections = screen.getAllByRole("group", { name: /^(Hue|Saturation|Luminance)$/ });
    expect(sections.map((s) => s.getAttribute("aria-label"))).toEqual(["Hue", "Saturation", "Luminance"]);
    expect(rig.sliders(sections[1]).map((s) => s.ariaLabel)).toContain("blue saturation");
  });

  it("writes a slider into the photo's bands and commits under its colour and band", () => {
    const { rig, view } = setup();
    const orange = rig.sliders(view.container)[1];
    act(() => {
      orange.onChange(25);
      orange.onCommit?.();
    });
    expect(rig.calls).toEqual([
      { setParam: "hsl", value: { ...MIXED, hue: { ...MIXED.hue, orange: 25 } } },
      { commitEdit: "HSL orange hue" },
    ]);
  });

  it("names the band in the history label, so a saturation edit reads apart from a hue edit", () => {
    const { rig, view } = setup({ defaultView: "all" });
    const blueSat = rig.sliders(view.container).find((s) => s.ariaLabel === "blue saturation");
    act(() => {
      blueSat?.onChange(-100);
      blueSat?.onCommit?.();
    });
    expect(rig.calls.at(-1)).toEqual({ commitEdit: "HSL blue saturation" });
  });

  it("shows an off-step value on the slider's step, and writes whole units", () => {
    const fractional = { ...DEFAULT_HSL, hue: { ...DEFAULT_HSL.hue, red: 12.7, orange: 33.333, yellow: -0.4 } };
    const rig = fakeApi(fractional);
    initRuntime(rig.api);
    const Panel = hslPanel(targetTool(rig.api));
    const view = render(<Panel />);
    const [red, orange, yellow] = rig.sliders(view.container);
    expect([red.value, orange.value, yellow.value]).toEqual([13, 33, 0]);
    expect(red.step).toBe(1);
    act(() => red.onChange(12.7));
    expect(rig.develop.getState().params.hsl.hue.red).toBe(13);
  });

  it("names each colour in a tooltip on its dot", () => {
    setup();
    expect(["Red", "Orange", "Yellow", "Green", "Aqua", "Blue", "Purple", "Magenta"].map((c) => screen.getAllByTitle(c).length)).toEqual([
      1, 1, 1, 1, 1, 1, 1, 1,
    ]);
  });

  it("marks each colour's row with the kit's ring in that colour, not a filled dot (#369)", () => {
    setup();
    const mark = screen.getByTitle("Red");
    expect(mark.getAttribute("data-mark")).toBe(HSL_CHANNEL_COLORS.red);
    expect(mark.getAttribute("data-filled")).toBeNull();
  });

  it("stretches the toolbar row, so Target stands as tall as the Tabs / All switch", () => {
    setup();
    const row = screen.getByRole("button", { name: "Target" }).closest("[data-row]");
    expect(row?.getAttribute("data-align")).toBe("stretch");
  });

  it("keeps the Tabs / All pick when the panel mounts again", () => {
    const { rig } = setup();
    fireEvent.click(within(screen.getByRole("group", { name: "HSL view" })).getByRole("button", { name: "All" }));
    cleanup();
    const Panel = hslPanel(targetTool(rig.api));
    render(<Panel />);
    expect(holding("HSL view")).toEqual(["All"]);
  });

  it("follows Preferences ▸ HSL until a layout is picked", () => {
    const { rig } = setup();
    cleanup();
    rig.settings.set("defaultView", "all");
    const Panel = hslPanel(targetTool(rig.api));
    render(<Panel />);
    expect(holding("HSL view")).toEqual(["All"]);
  });

  it("follows a Preferences ▸ HSL change while it is open, before a pick", () => {
    const { rig } = setup();
    expect(holding("HSL view")).toEqual(["Tabs"]);
    act(() => rig.changeSetting("defaultView", "all"));
    expect(holding("HSL view")).toEqual(["All"]);
    act(() => rig.changeSetting("defaultView", "tabs"));
    expect(holding("HSL view")).toEqual(["Tabs"]);
  });
});

describe("the Colour view", () => {
  const COLOURS = ["Red", "Orange", "Yellow", "Green", "Aqua", "Blue", "Purple", "Magenta"];
  const swatch = (name: string) => within(screen.getByRole("group", { name: "Colour" })).getByRole("button", { name });
  const marked = () =>
    within(screen.getByRole("group", { name: "Colour" }))
      .getAllByRole("button")
      .filter((b) => b.dataset.active === "true")
      .map((b) => b.getAttribute("aria-label"));

  it("is a third choice of the view switch, after Tabs and All", () => {
    setup();
    const labels = within(screen.getByRole("group", { name: "HSL view" }))
      .getAllByRole("button")
      .map((b) => b.textContent);
    expect(labels).toEqual(["Tabs", "All", "Colour"]);
    fireEvent.click(screen.getByRole("button", { name: "Colour" }));
    expect(holding("HSL view")).toEqual(["Colour"]);
  });

  it("opens when Preferences picks it, with no band tabs", () => {
    setup({ defaultView: "colour" });
    expect(holding("HSL view")).toEqual(["Colour"]);
    expect(screen.queryByRole("group", { name: "HSL band" })).toBeNull();
  });

  it("shows eight swatches, each named in a tooltip, red marked first", () => {
    setup({ defaultView: "colour" });
    const buttons = within(screen.getByRole("group", { name: "Colour" })).getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(COLOURS);
    expect(buttons.map((b) => b.title)).toEqual(COLOURS);
    expect(marked()).toEqual(["Red"]);
  });

  it("shows only the chosen colour's Hue, Saturation and Luminance sliders", () => {
    const { rig, view } = setup({ defaultView: "colour" });
    expect(rig.sliders(view.container).map((s) => s.ariaLabel)).toEqual(["red hue", "red saturation", "red luminance"]);
    fireEvent.click(swatch("Blue"));
    expect(marked()).toEqual(["Blue"]);
    expect(rig.sliders(view.container)).toMatchObject([
      { ariaLabel: "blue hue", value: 0 },
      { ariaLabel: "blue saturation", value: -30 },
      { ariaLabel: "blue luminance", value: 0 },
    ]);
  });

  it("styles the sliders as the others: whole steps from -100 to 100", () => {
    const { rig, view } = setup({ defaultView: "colour" });
    for (const s of rig.sliders(view.container)) expect([s.min, s.max, s.step]).toEqual([-100, 100, 1]);
  });

  it("writes the chosen colour's band and commits under its colour and band", () => {
    const { rig, view } = setup({ defaultView: "colour" });
    fireEvent.click(swatch("Green"));
    const lum = rig.sliders(view.container)[2];
    act(() => {
      lum.onChange(40);
      lum.onCommit?.();
    });
    expect(rig.calls).toEqual([
      { setParam: "hsl", value: { ...MIXED, luminance: { ...MIXED.luminance, green: 40 } } },
      { commitEdit: "HSL green luminance" },
    ]);
  });

  it("keeps the chosen colour when the panel mounts again", () => {
    const { rig } = setup({ defaultView: "colour" });
    fireEvent.click(swatch("Aqua"));
    cleanup();
    const Panel = hslPanel(targetTool(rig.api));
    render(<Panel />);
    expect(marked()).toEqual(["Aqua"]);
  });

  it("gives the target tool a band switch, as All does", () => {
    setup({ defaultView: "colour" });
    expect(screen.queryByRole("group", { name: "Target band" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Target" }));
    expect(screen.getByRole("group", { name: "Target band" })).toBeTruthy();
  });

  it("leaves the mask instance on Tabs", () => {
    const rig = fakeApi(MIXED);
    rig.settings.set("defaultView", "colour");
    initRuntime(rig.api);
    const Mask = HSL_MASK_PANEL.component;
    const view = render(<Mask />);
    expect(rig.sliders(view.container)).toHaveLength(8);
    expect(screen.queryByRole("group", { name: "Colour" })).toBeNull();
  });
});

describe("building ahead", () => {
  function mount(hsl = DEFAULT_HSL) {
    vi.useFakeTimers();
    const rig = fakeApi(hsl);
    initRuntime(rig.api);
    const Panel = hslPanel(targetTool(rig.api));
    render(<Panel />);
    return rig;
  }

  it("asks the live view to build the mixer in once Develop is idle, while every band rests", () => {
    const rig = mount();
    expect(rig.prewarms()).toBe(0);
    act(() => void vi.advanceTimersByTime(2000));
    expect(rig.prewarms()).toBe(1);
  });

  it("asks again for another photo", () => {
    const rig = mount();
    act(() => void vi.advanceTimersByTime(2000));
    act(() => rig.develop.setState({ photoId: "photo-2" }));
    act(() => void vi.advanceTimersByTime(2000));
    expect(rig.prewarms()).toBe(2);
  });

  it("asks nothing while a band is moved: the mixer is in the program already", () => {
    const rig = mount(MIXED);
    act(() => void vi.advanceTimersByTime(2000));
    expect(rig.prewarms()).toBe(0);
  });
});

describe("the mask instance", () => {
  it("writes the mask's own bands from defaults, and commits under the mask", () => {
    const rig = fakeApi(MIXED);
    initRuntime(rig.api);
    const Mask = HSL_MASK_PANEL.component;
    const view = render(<Mask />);
    const red = rig.sliders(view.container)[0];
    expect(red.value).toBe(0);
    act(() => {
      red.onChange(-15);
      red.onCommit?.();
    });
    expect(rig.mask.hsl).toEqual({ ...DEFAULT_HSL, hue: { ...DEFAULT_HSL.hue, red: -15 } });
    expect(rig.mask.commits).toEqual(["Mask HSL red hue"]);
    expect(rig.calls).toEqual([]);
  });
});
