// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

// HSL in the interface's language (Safelight 3.2.11, #326). Its text is keyed
// by the English: the panel reads it through api.i18n, and what it registers
// (the panel's title, Preferences ▸ HSL) Safelight translates under the same
// keys. Every locale file translates every key the extension shows.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { pickView, selectBand, selectColour } from "../src/band-store";
import { HSL_MASK_PANEL, hslPanel } from "../src/HSLPanel";
import { activate } from "../src/index";
import { React, initRuntime } from "../src/rt";
import type { HSLBand } from "../src/safelight";
import type { HslView } from "../src/settings";
import { targetTool } from "../src/target";
import manifest from "../safelight.json";
import { DEFAULT_HSL, fakeApi } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> =>
  JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const VIEWS: HslView[] = ["tabs", "all", "colour"];
const BANDS: HSLBand[] = ["hue", "saturation", "luminance"];

afterEach(() => {
  cleanup();
  selectBand("hue");
  selectColour("red");
  pickView(null);
});

/** Every key HSL shows: what it registers, and what its panels ask for in
 *  every layout, band and target-tool state they have. */
function shownKeys(): Set<string> {
  const keys = new Set<string>();
  const rig = fakeApi();
  activate(rig.api);
  for (const p of rig.panels) keys.add(p.title);
  for (const s of rig.settingsSections) {
    if (s.title) keys.add(s.title);
    for (const f of s.fields) {
      keys.add(f.label);
      if (f.hint) keys.add(f.hint);
      if (f.type === "select") for (const o of f.options) keys.add(o.label);
    }
  }
  keys.add(manifest.name);
  const Panel = hslPanel(targetTool(rig.api));
  for (const view of VIEWS) {
    for (const band of BANDS) {
      pickView(view);
      selectBand(band);
      render(<Panel />);
      fireEvent.click(screen.getByRole("button", { name: "Target" }));
      cleanup();
      act(() => rig.api.develop.setPickDrag(null));
    }
  }
  const Mask = HSL_MASK_PANEL.component;
  render(<Mask />);
  for (const k of rig.asked) keys.add(k);
  return keys;
}

describe("HSL in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("names its controls and sliders in the language in use", () => {
    const fr = locale("fr");
    const rig = fakeApi(DEFAULT_HSL, { language: "fr", messages: fr });
    initRuntime(rig.api);
    const Panel = hslPanel(targetTool(rig.api));
    const { container } = render(<Panel />);
    expect(screen.getByRole("region", { name: fr.HSL })).toBeTruthy();
    const target = screen.getByRole("button", { name: fr.Target });
    expect(target.title).toBe(fr["Click-drag up/down on the image to adjust hue"]);
    const views = within(screen.getByRole("group", { name: fr["HSL view"] })).getAllByRole("button");
    expect(views.map((b) => b.textContent)).toEqual([fr.Tabs, fr.All, fr.Colour]);
    const bands = within(screen.getByRole("group", { name: fr["HSL band"] })).getAllByRole("button");
    expect(bands.map((b) => b.textContent)).toEqual([fr.Hue, fr.Sat, fr.Lum]);
    expect(rig.sliders(container)[0].ariaLabel).toBe(fr["red hue"]);
    expect(container.querySelector("[data-mark]")?.getAttribute("title")).toBe(fr.Red);
  });

  it("keeps Undo's step names in English", () => {
    const de = locale("de");
    const rig = fakeApi(DEFAULT_HSL, { language: "de", messages: de });
    initRuntime(rig.api);
    const Panel = hslPanel(targetTool(rig.api));
    const { container } = render(<Panel />);
    const red = rig.sliders(container)[0];
    expect(red.ariaLabel).toBe(de["red hue"]);
    act(() => {
      red.onChange(20);
      red.onCommit?.();
    });
    expect(rig.calls.at(-1)).toEqual({ commitEdit: "HSL red hue" });
  });
});
