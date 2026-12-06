// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

// The panel's choices for the session, held outside it so they outlive a
// remount (Library and back): the band the panel shows and the target tool
// drags (Hue, Saturation or Luminance), which starts at Hue as core's did, and
// the colour the Colour layout shows (red until picked), and the Tabs / All / Colour
// layout picked, which until a pick, and again after a change to
// it, follows Preferences ▸ HSL.

import { React } from "./rt";
import type { HSLBand, HSLChannel } from "./safelight";
import type { HslView } from "./settings";

function sessionValue<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const get = (): T => value;
  const set = (next: T): void => {
    if (next === value) return;
    value = next;
    for (const listener of listeners) listener();
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  const use = (): T => React.useSyncExternalStore(subscribe, get);
  return { get, set, use };
}

const band = sessionValue<HSLBand>("hue");

export const selectedBand = band.get;
export const selectBand = band.set;
/** React hook: the selected band. */
export const useSelectedBand = band.use;

const colour = sessionValue<HSLChannel>("red");

export const selectColour = colour.set;
/** React hook: the colour the Colour layout shows. */
export const useSelectedColour = colour.use;

const view = sessionValue<HslView | null>(null);

/** Pick the layout for the session; null goes back to the preference's. */
export const pickView = view.set;
/** React hook: the layout picked this session, or null for none yet. */
export const usePickedView = view.use;
