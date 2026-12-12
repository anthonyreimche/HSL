// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

// The controlled 8-colour hue/saturation/luminance mixer, shared by the HSL
// panel and its per-mask instance; the caller holds the values. Core's own
// until Safelight 3.2.0.

import { HSL_CHANNELS } from "./bands";
import { React, api } from "./rt";
import type { HSLAdjustments, HSLBand, HSLChannel } from "./safelight";
import type { HslView } from "./settings";

export const BAND_OPTIONS: { value: HSLBand; label: string }[] = [
  { value: "hue", label: "Hue" },
  { value: "saturation", label: "Sat" },
  { value: "luminance", label: "Lum" },
];

const ALL_BANDS: { value: HSLBand; title: string }[] = [
  { value: "hue", title: "Hue" },
  { value: "saturation", title: "Saturation" },
  { value: "luminance", title: "Luminance" },
];

export const HSL_CHANNEL_COLORS: Record<HSLChannel, string> = {
  red: "#e74c3c",
  orange: "#e67e22",
  yellow: "#f1c40f",
  green: "#2ecc71",
  aqua: "#1abc9c",
  blue: "#3498db",
  purple: "#9b59b6",
  magenta: "#e84393",
};

const CHANNEL_NAMES: Record<HSLChannel, string> = {
  red: "Red",
  orange: "Orange",
  yellow: "Yellow",
  green: "Green",
  aqua: "Aqua",
  blue: "Blue",
  purple: "Purple",
  magenta: "Magenta",
};

/** A slider's accessible name, "red hue": one message per colour and band, so
 *  each language words the pair as a whole. */
const sliderName = (channel: HSLChannel, band: HSLBand): string => `${channel} ${band}`;

const STEP = 1;

/** `v` on the sliders' step: core's Slider prints its value raw, and a value
 *  off the step (a paste, a preset, a typed 12.7) would show its decimals. A
 *  -0.4 lands on 0, not -0, so it neither shows nor stores as moved. */
const onStep = (v: number): number => {
  const snapped = Math.round(v / STEP) * STEP;
  return snapped === 0 ? 0 : snapped;
};

export interface HSLMixerProps {
  value: HSLAdjustments;
  onChange: (band: HSLBand, channel: HSLChannel, value: number) => void;
  onCommit: (band: HSLBand, channel: HSLChannel) => void;
  /** Controlled band selection (shared with the target tool). */
  selectedBand?: HSLBand;
  onBandChange?: (band: HSLBand) => void;
  /** Controlled colour selection of the Colour layout. */
  selectedColour?: HSLChannel;
  onColourChange?: (colour: HSLChannel) => void;
  /** "tabs": one band at a time (Hue|Sat|Lum). "all": every band stacked.
   *  "colour": one colour's three bands, picked from a row of swatches.
   *  Defaults to "tabs". */
  view?: HslView;
}

/** The 8 colour sliders for one band. */
function BandSliders({
  band,
  value,
  onChange,
  onCommit,
}: {
  band: HSLBand;
  value: HSLAdjustments;
  onChange: HSLMixerProps["onChange"];
  onCommit: HSLMixerProps["onCommit"];
}) {
  const { Slider } = api.components;
  const { ColourMark, Stack, Row } = api.ui;
  const t = api.i18n.useT();
  return (
    <Stack gap={2}>
      {HSL_CHANNELS.map((channel) => (
        <Row key={channel} gap={6}>
          <ColourMark colour={HSL_CHANNEL_COLORS[channel]} title={t(CHANNEL_NAMES[channel])} />
          <div style={{ flex: 1 }}>
            <Slider
              label=""
              ariaLabel={t(sliderName(channel, band))}
              value={onStep(value[band][channel])}
              min={-100}
              max={100}
              step={STEP}
              onChange={(v) => onChange(band, channel, onStep(v))}
              onCommit={() => onCommit(band, channel)}
            />
          </div>
        </Row>
      ))}
    </Stack>
  );
}

/** One colour's Hue, Saturation and Luminance sliders. */
function ColourSliders({
  channel,
  value,
  onChange,
  onCommit,
}: {
  channel: HSLChannel;
  value: HSLAdjustments;
  onChange: HSLMixerProps["onChange"];
  onCommit: HSLMixerProps["onCommit"];
}) {
  const { Slider } = api.components;
  const { Stack } = api.ui;
  const t = api.i18n.useT();
  return (
    <Stack gap={2}>
      {ALL_BANDS.map(({ value: band, title }) => (
        <Slider
          key={band}
          label={t(title)}
          ariaLabel={t(sliderName(channel, band))}
          value={onStep(value[band][channel])}
          min={-100}
          max={100}
          step={STEP}
          onChange={(v) => onChange(band, channel, onStep(v))}
          onCommit={() => onCommit(band, channel)}
        />
      ))}
    </Stack>
  );
}

export function HSLMixer({
  value,
  onChange,
  onCommit,
  selectedBand,
  onBandChange,
  selectedColour,
  onColourChange,
  view = "tabs",
}: HSLMixerProps) {
  const [internalBand, setInternalBand] = React.useState<HSLBand>("hue");
  const [internalColour, setInternalColour] = React.useState<HSLChannel>("red");
  const band = selectedBand ?? internalBand;
  const setBand = onBandChange ?? setInternalBand;
  const colour = selectedColour ?? internalColour;
  const setColour = onColourChange ?? setInternalColour;
  const { SegmentedControl, Section, Stack, ColourSwatches } = api.ui;
  const t = api.i18n.useT();

  if (view === "colour") {
    return (
      <Stack gap={8}>
        <ColourSwatches
          ariaLabel={t("Colour")}
          items={HSL_CHANNELS.map((channel) => ({ id: channel, label: t(CHANNEL_NAMES[channel]), colour: HSL_CHANNEL_COLORS[channel] }))}
          value={colour}
          onChange={(id) => setColour(id as HSLChannel)}
        />
        <ColourSliders channel={colour} value={value} onChange={onChange} onCommit={onCommit} />
      </Stack>
    );
  }

  if (view === "all") {
    return (
      <Stack gap={12}>
        {ALL_BANDS.map((b) => (
          <Section key={b.value} title={t(b.title)}>
            <BandSliders band={b.value} value={value} onChange={onChange} onCommit={onCommit} />
          </Section>
        ))}
      </Stack>
    );
  }

  return (
    <Stack gap={8}>
      <div role="group" aria-label={t("HSL band")}>
        <SegmentedControl
          size="sm"
          value={band}
          onChange={(b) => {
            const picked = BAND_OPTIONS.find((o) => o.value === b);
            if (picked) setBand(picked.value);
          }}
          options={BAND_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
        />
      </div>
      <BandSliders band={band} value={value} onChange={onChange} onCommit={onCommit} />
    </Stack>
  );
}
