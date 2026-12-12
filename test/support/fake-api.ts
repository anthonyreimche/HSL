// A stand-in Safelight API over real React and zustand. The develop store holds
// the HSL params the way core's does and records every write; the settings are
// a plain map; the pick-drag tool is held as core holds it, by this extension.
// Core's Panel draws its children, and core's Slider is replaced by a stub that
// keeps the props it was last rendered with, so a test can drive a drag and its
// commit the way the real one would. The UI kit's Button and segmented control
// mark what they hold the way core's fill it; its Section is a group named by
// its title, and Stack and Row are plain boxes (a Row marks its alignment).

import * as React from "react";
import { create } from "zustand";
import type {
  ButtonProps,
  ColourMarkProps,
  ColourSwatchesProps,
  DevelopParams,
  DevelopStoreState,
  HSLAdjustments,
  MaskScope,
  PanelContribution,
  PanelProps,
  PickDragTool,
  ProcessingStageContribution,
  RowProps,
  SafelightAPI,
  SectionProps,
  SegmentedControlProps,
  SettingsContribution,
  SliderProps,
  StackProps,
  StoreApi,
  StylesheetContribution,
  UiTokens,
} from "../../src/safelight";

export type DevelopCall =
  | { setParam: keyof DevelopParams; value: HSLAdjustments }
  | { commitEdit: string }
  | { resetParams: (keyof DevelopParams)[]; label: string };

const BAND = { red: 0, orange: 0, yellow: 0, green: 0, aqua: 0, blue: 0, purple: 0, magenta: 0 };
export const DEFAULT_HSL: HSLAdjustments = { hue: BAND, saturation: BAND, luminance: BAND };

export const TOKENS: UiTokens = {
  textMuted: "var(--color-text-muted)",
};

export interface Rig {
  api: SafelightAPI;
  develop: StoreApi<DevelopStoreState>;
  /** Every develop store write, in order. */
  calls: DevelopCall[];
  panels: PanelContribution[];
  stages: ProcessingStageContribution[];
  stylesheets: StylesheetContribution[];
  settingsSections: SettingsContribution[];
  /** The extension's settings, as api.settings reads them. */
  settings: Map<string, unknown>;
  /** Change a setting as Preferences does: write it, then tell api.settings.onChange. */
  changeSetting(key: string, value: unknown): void;
  /** The params each captureFrame was asked to draw, in order. */
  captures: DevelopParams[];
  /** The tool this extension holds on the canvas, or null. */
  held(): PickDragTool | null;
  /** The mask sub-panel's scope: its bands and its commits. */
  mask: { hsl: HSLAdjustments | undefined; commits: string[] };
  /** The latest props of each slider drawn in `root`, in document order. */
  sliders(root: ParentNode): SliderProps[];
  /** How many times the live view was asked to build this extension's stages ahead. */
  prewarms(): number;
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
}

/** Fills `{name}` placeholders the way core does; plural forms aren't needed here. */
const fill = (text: string, values?: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

export interface Language {
  language?: string;
  messages?: Record<string, string>;
}

function Button({ active, variant: _variant, size: _size, full: _full, type = "button", children, ...rest }: ButtonProps) {
  return React.createElement("button", { ...rest, type, "data-active": active ? "true" : undefined }, children);
}

function SegmentedControl({ value, onChange, options }: SegmentedControlProps) {
  return React.createElement(
    "div",
    { "data-segmented": "" },
    options.map((o) =>
      React.createElement(
        "button",
        { key: o.value, type: "button", title: o.title, "data-active": value === o.value ? "true" : undefined, onClick: () => onChange(o.value) },
        o.label,
      ),
    ),
  );
}

function ColourSwatches({ items, value, onChange, ariaLabel }: ColourSwatchesProps) {
  return React.createElement(
    "div",
    { role: "group", "aria-label": ariaLabel },
    items.map((i) =>
      React.createElement("button", {
        key: i.id,
        type: "button",
        title: i.label,
        "aria-label": i.label,
        "data-active": value === i.id ? "true" : undefined,
        onClick: () => onChange(i.id),
      }),
    ),
  );
}

function ColourMark({ colour, filled, title }: ColourMarkProps) {
  return React.createElement("span", { title, "data-mark": colour, "data-filled": filled ? "true" : undefined });
}

function Section({ title, right, children }: SectionProps) {
  return React.createElement(
    "div",
    { role: "group", "aria-label": typeof title === "string" ? title : undefined },
    React.createElement("span", null, title),
    right,
    children,
  );
}

function Stack({ children, gap, style }: StackProps) {
  return React.createElement("div", { "data-stack": gap, style }, children);
}

function Row({ children, gap, align, style }: RowProps) {
  return React.createElement("div", { "data-row": gap, "data-align": align, style }, children);
}

export function fakeApi(hsl: HSLAdjustments = DEFAULT_HSL, { language = "en", messages = {} }: Language = {}): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  const calls: DevelopCall[] = [];
  const panels: PanelContribution[] = [];
  const stages: ProcessingStageContribution[] = [];
  const stylesheets: StylesheetContribution[] = [];
  const settingsSections: SettingsContribution[] = [];
  const settings = new Map<string, unknown>();
  const settingsListeners = new Set<(key: string, value: unknown) => void>();
  const captures: DevelopParams[] = [];
  const pick = create<{ tool: PickDragTool | null }>(() => ({ tool: null }));
  const mask: Rig["mask"] = { hsl: undefined, commits: [] };
  const sliderProps = new Map<number, SliderProps>();
  let nextSlider = 0;
  let prewarms = 0;

  const develop: StoreApi<DevelopStoreState> = create<DevelopStoreState>()((set) => ({
    photoId: "photo-1",
    params: { hsl },
    setParam: (key, value) => {
      calls.push({ setParam: key, value });
      set((s) => ({ params: { ...s.params, [key]: value } }));
    },
    commitEdit: async (label) => {
      calls.push({ commitEdit: label });
    },
    resetParams: async (keys, label) => {
      calls.push({ resetParams: keys, label });
      set({ params: { hsl: DEFAULT_HSL } });
    },
  }));

  function Panel({ children, title }: PanelProps) {
    return React.createElement("section", { "aria-label": title }, children);
  }

  function Slider(props: SliderProps) {
    const id = React.useRef(nextSlider++).current;
    sliderProps.set(id, props);
    return React.createElement("div", { "data-slider": id }, `${props.ariaLabel ?? props.label} ${props.value}`);
  }

  const PickerIcon = () => React.createElement("svg", { "data-testid": "picker-icon" });

  const maskStore = create<{ hsl: HSLAdjustments | undefined }>(() => ({ hsl: undefined }));

  const api: SafelightAPI = {
    version: 1,
    extensionId: "safelight.hsl",
    react: React,
    registerPanel: (c) => void panels.push(c),
    registerProcessingStage: (c) => void stages.push(c),
    registerStylesheet: (c) => void stylesheets.push(c),
    registerSettings: (c) => void settingsSections.push(c),
    settings: {
      get: <T,>(key: string, fallback: T) => (settings.has(key) ? (settings.get(key) as T) : fallback),
      onChange: (cb) => {
        settingsListeners.add(cb);
        return () => void settingsListeners.delete(cb);
      },
    },
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
    components: { Panel, Slider, PickerIcon },
    stores: { useDevelopStore: develop },
    develop: {
      captureFrame: async (params) => {
        captures.push(params);
        return { width: 100, height: 100, close: () => {} } as unknown as ImageBitmap;
      },
      setPickDrag: (tool) => pick.setState({ tool }),
      prewarmStages: () => void prewarms++,
      usePickDragHeld: () => pick((s) => s.tool !== null),
      useMaskScope: (): MaskScope => {
        const value = maskStore((s) => s.hsl);
        return {
          hsl: value,
          setHsl: (next) => {
            mask.hsl = next;
            maskStore.setState({ hsl: next });
          },
          commit: (label) => void mask.commits.push(label),
        };
      },
    },
    ui: { tokens: TOKENS, Button, SegmentedControl, ColourSwatches, ColourMark, Section, Stack, Row },
  };

  return {
    api,
    develop,
    calls,
    panels,
    stages,
    stylesheets,
    settingsSections,
    settings,
    changeSetting: (key, value) => {
      settings.set(key, value);
      for (const listener of settingsListeners) listener(key, value);
    },
    captures,
    held: () => pick.getState().tool,
    mask,
    sliders: (root) =>
      [...root.querySelectorAll("[data-slider]")].map((el) => {
        const props = sliderProps.get(Number(el.getAttribute("data-slider")));
        if (!props) throw new Error("a slider without props");
        return props;
      }),
    prewarms: () => prewarms,
    asked,
  };
}
