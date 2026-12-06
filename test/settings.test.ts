// What Preferences ▸ HSL and the README promise. Core's pick-drag hands the
// target tool points in the canvas's buffer pixels, whose size on screen
// changes with the photo, the zoom and the dock, so the sensitivity can't be
// stated per pixel. Core's mask mixer weights a mask's bands with the default
// shaping (range and smoothness 1.0), so Colour range and Smoothness reach the
// photo's mixer only.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { HSL_SETTINGS } from "../src/settings";

const hint = (key: string) => HSL_SETTINGS.fields.find((f) => f.key === key)?.hint ?? "";

const readme = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "README.md"), "utf8").replace(/\s+/g, " ");

describe("Preferences ▸ HSL hints", () => {
  it("doesn't state the target sensitivity per pixel", () => {
    expect(hint("pickerSensitivity")).toMatch(/on-image drag/);
    expect(hint("pickerSensitivity")).not.toMatch(/pixel/i);
  });

  it.each(["hueRange", "smoothness"])("says %s leaves a mask's mixer at the default shaping", (key) => {
    expect(hint(key)).toMatch(/A mask's own mixer keeps 100\./);
  });

  // Safelight 3.2.8's Preferences search lists only the fields whose label,
  // hint or option labels hold the query once any does, so a field naming the
  // section would hide the rest of the section when searching its title.
  it("no field's searchable text names the section", () => {
    const title = (HSL_SETTINGS.title ?? "").toLowerCase();
    const terms = HSL_SETTINGS.fields.map((f) =>
      [f.label, f.hint ?? "", ...(f.type === "select" ? f.options.map((o) => o.label) : [])].join(" ").toLowerCase(),
    );
    expect(terms.filter((t) => t.includes(title))).toEqual([]);
  });
});

describe("the opening view choice", () => {
  const field = HSL_SETTINGS.fields.find((f) => f.key === "defaultView");
  const options = field?.type === "select" ? field.options : [];

  it("offers Tabs, All and Colour, opening on Tabs", () => {
    expect(options.map((o) => o.value)).toEqual(["tabs", "all", "colour"]);
    expect(options.find((o) => o.value === "colour")?.label).toBe("Colour");
    expect(field?.default).toBe("tabs");
  });

  it("names the Colour view in its hint", () => {
    expect(hint("defaultView")).toMatch(/Colour/);
  });
});

describe("README", () => {
  it("says the band shaping reaches the photo's mixer, not masks'", () => {
    expect(readme).toMatch(/Masks' own HSL keeps the default Colour range and Smoothness/);
  });
});
