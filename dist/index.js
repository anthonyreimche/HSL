//#region src/rt.ts
var e, t;
function n(n) {
	t = n, e = n.react;
}
//#endregion
//#region src/band-store.ts
function r(t) {
	let n = t, r = /* @__PURE__ */ new Set(), i = () => n, a = (e) => {
		if (e !== n) {
			n = e;
			for (let e of r) e();
		}
	}, o = (e) => (r.add(e), () => void r.delete(e));
	return {
		get: i,
		set: a,
		use: () => e.useSyncExternalStore(o, i)
	};
}
var i = r("hue"), a = i.get, o = i.set, s = i.use, c = r("red"), l = c.set, u = c.use, d = r(null), f = d.set, p = d.use, m = [
	"red",
	"orange",
	"yellow",
	"green",
	"aqua",
	"blue",
	"purple",
	"magenta"
], h = [
	0,
	30,
	60,
	120,
	180,
	240,
	280,
	320
], g = [
	40,
	30,
	30,
	60,
	60,
	60,
	40,
	40
], _ = [
	30,
	30,
	60,
	60,
	60,
	40,
	40,
	40
];
function v(e, t, n) {
	return h.map((r, i) => {
		let a = (e - r + 540) % 360 - 180, o = g[i] * t, s = _[i] * t, c;
		if (a <= 0) {
			if (a <= -o) return 0;
			c = (a + o) / o;
		} else {
			if (a >= s) return 0;
			c = 1 - a / s;
		}
		return (1 - n) * c + n * (c * c * (3 - 2 * c));
	});
}
function y(e, t, n) {
	let r = Math.max(e, t, n), i = Math.min(e, t, n);
	if (r === i) return 0;
	let a = r - i, o;
	return o = r === e ? ((t - n) / a + (t < n ? 6 : 0)) / 6 : r === t ? ((n - e) / a + 2) / 6 : ((e - t) / a + 4) / 6, o * 360;
}
//#endregion
//#region src/HSLMixer.tsx
var b = [
	{
		value: "hue",
		label: "Hue"
	},
	{
		value: "saturation",
		label: "Sat"
	},
	{
		value: "luminance",
		label: "Lum"
	}
], x = [
	{
		value: "hue",
		title: "Hue"
	},
	{
		value: "saturation",
		title: "Saturation"
	},
	{
		value: "luminance",
		title: "Luminance"
	}
], S = {
	red: "#e74c3c",
	orange: "#e67e22",
	yellow: "#f1c40f",
	green: "#2ecc71",
	aqua: "#1abc9c",
	blue: "#3498db",
	purple: "#9b59b6",
	magenta: "#e84393"
}, C = {
	red: "Red",
	orange: "Orange",
	yellow: "Yellow",
	green: "Green",
	aqua: "Aqua",
	blue: "Blue",
	purple: "Purple",
	magenta: "Magenta"
}, w = (e, t) => `${e} ${t}`, T = 1, E = (e) => {
	let t = Math.round(e / T) * T;
	return t === 0 ? 0 : t;
};
function D({ band: n, value: r, onChange: i, onCommit: a }) {
	let { Slider: o } = t.components, { ColourMark: s, Stack: c, Row: l } = t.ui, u = t.i18n.useT();
	return /* @__PURE__ */ e.createElement(c, { gap: 2 }, m.map((t) => /* @__PURE__ */ e.createElement(l, {
		key: t,
		gap: 6
	}, /* @__PURE__ */ e.createElement(s, {
		colour: S[t],
		title: u(C[t])
	}), /* @__PURE__ */ e.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ e.createElement(o, {
		label: "",
		ariaLabel: u(w(t, n)),
		value: E(r[n][t]),
		min: -100,
		max: 100,
		step: T,
		onChange: (e) => i(n, t, E(e)),
		onCommit: () => a(n, t)
	})))));
}
function O({ channel: n, value: r, onChange: i, onCommit: a }) {
	let { Slider: o } = t.components, { Stack: s } = t.ui, c = t.i18n.useT();
	return /* @__PURE__ */ e.createElement(s, { gap: 2 }, x.map(({ value: t, title: s }) => /* @__PURE__ */ e.createElement(o, {
		key: t,
		label: c(s),
		ariaLabel: c(w(n, t)),
		value: E(r[t][n]),
		min: -100,
		max: 100,
		step: T,
		onChange: (e) => i(t, n, E(e)),
		onCommit: () => a(t, n)
	})));
}
function k({ value: n, onChange: r, onCommit: i, selectedBand: a, onBandChange: o, selectedColour: s, onColourChange: c, view: l = "tabs" }) {
	let [u, d] = e.useState("hue"), [f, p] = e.useState("red"), h = a ?? u, g = o ?? d, _ = s ?? f, v = c ?? p, { SegmentedControl: y, Section: w, Stack: T, ColourSwatches: E } = t.ui, k = t.i18n.useT();
	return l === "colour" ? /* @__PURE__ */ e.createElement(T, { gap: 8 }, /* @__PURE__ */ e.createElement(E, {
		ariaLabel: k("Colour"),
		items: m.map((e) => ({
			id: e,
			label: k(C[e]),
			colour: S[e]
		})),
		value: _,
		onChange: (e) => v(e)
	}), /* @__PURE__ */ e.createElement(O, {
		channel: _,
		value: n,
		onChange: r,
		onCommit: i
	})) : l === "all" ? /* @__PURE__ */ e.createElement(T, { gap: 12 }, x.map((t) => /* @__PURE__ */ e.createElement(w, {
		key: t.value,
		title: k(t.title)
	}, /* @__PURE__ */ e.createElement(D, {
		band: t.value,
		value: n,
		onChange: r,
		onCommit: i
	})))) : /* @__PURE__ */ e.createElement(T, { gap: 8 }, /* @__PURE__ */ e.createElement("div", {
		role: "group",
		"aria-label": k("HSL band")
	}, /* @__PURE__ */ e.createElement(y, {
		size: "sm",
		value: h,
		onChange: (e) => {
			let t = b.find((t) => t.value === e);
			t && g(t.value);
		},
		options: b.map((e) => ({
			...e,
			label: k(e.label)
		}))
	})), /* @__PURE__ */ e.createElement(D, {
		band: h,
		value: n,
		onChange: r,
		onCommit: i
	}));
}
//#endregion
//#region src/settings.ts
var A = "tabs", j = .5, M = {
	title: "HSL",
	order: 60,
	keywords: [
		"hue",
		"saturation",
		"luminance",
		"colour mixer",
		"target",
		"tat"
	],
	fields: [
		{
			key: "defaultView",
			label: "Default layout",
			hint: "Tabs shows one band at a time; All stacks Hue, Saturation and Luminance; Colour shows one colour's Hue, Saturation and Luminance together.",
			type: "select",
			default: A,
			options: [
				{
					value: "tabs",
					label: "Tabs (one band)"
				},
				{
					value: "all",
					label: "All bands"
				},
				{
					value: "colour",
					label: "Colour"
				}
			]
		},
		{
			key: "hueRange",
			label: "Colour range",
			hint: "How wide each colour's selection reaches. Lower is more surgical (tighter bands); higher blends neighbouring colours. 100 is the default seamless tiling. A mask's own mixer keeps 100.",
			type: "number",
			default: 100,
			min: 50,
			max: 150,
			step: 5
		},
		{
			key: "smoothness",
			label: "Smoothness",
			hint: "How soft the transition between colours is. Lower gives more defined band edges; higher feathers them. 100 matches the default. A mask's own mixer keeps 100.",
			type: "number",
			default: 100,
			min: 0,
			max: 100,
			step: 5
		},
		{
			key: "pickerSensitivity",
			label: "Target tool sensitivity",
			hint: "How far an on-image drag moves the sliders. Higher moves them further.",
			type: "number",
			default: j,
			min: .1,
			max: 1.5,
			step: .05
		}
	]
}, N = "safelight.hsl.mix", P = [
	...[
		"uHslHue",
		"uHslSat",
		"uHslLum"
	].map((e) => ({
		key: e,
		glslType: "float",
		length: 8,
		default: [
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0
		]
	})),
	{
		key: "uHslRange",
		glslType: "float",
		default: 1
	},
	{
		key: "uHslSmooth",
		glslType: "float",
		default: 1
	}
], F = "vec3 applyHSL(vec3 c) {\n  vec3 hsl = rgb2hsl(c);\n  // Protect near-neutral pixels: an achromatic pixel has no real hue (rgb2hsl\n  // reports 0 = red), so without this gate the Red sliders would tint/relight\n  // every grey. Fades the whole effect in over a low saturation threshold, so\n  // genuinely coloured pixels (even pale skies/skin) still respond fully.\n  float chromaW = smoothstep(0.0, 0.10, hsl.y);\n  if (chromaW < 1e-4) return c;\n\n  float hueDeg = hsl.x * 360.0;\n\n  float hueShift = 0.0;\n  float satAdj = 0.0;\n  float lumAdj = 0.0;\n  for (int i = 0; i < 8; i++) {\n    float wi = hslBandWeight(hueDeg, HSL_CENTERS[i], HSL_DPREV[i], HSL_DNEXT[i], uHslRange, uHslSmooth);\n    hueShift += uHslHue[i] * wi;\n    satAdj   += uHslSat[i] * wi;\n    lumAdj   += uHslLum[i] * wi;\n  }\n  hueShift *= chromaW;\n  satAdj   *= chromaW;\n  lumAdj   *= chromaW;\n\n  // Hue: rotate in HSL (luminance-invariant), ±30° at full slider.\n  hsl.x = fract(hsl.x + hueShift * (30.0 / 360.0));\n  vec3 rgb = hsl2rgb(hsl);\n\n  // Saturation: perceptual. Scale chroma around the pixel's true luminance, so a\n  // cut collapses the colour to its actual grey (not HSL-L's mid-range grey) and\n  // a boost doesn't clip the bright channel into a different hue on the way up.\n  if (abs(satAdj) > 1e-4) {\n    float Lp = luma(rgb);\n    rgb = mix(vec3(Lp), rgb, clamp(1.0 + satAdj, 0.0, 2.0));\n  }\n\n  // Luminance: hue-preserving gain (ratio-scale). Darkening a blue sky or lifting\n  // reds keeps the hue and per-channel saturation intact, unlike an HSL-L add\n  // which greys and shifts the colour. Gentle factor so shadows don't blow out.\n  if (abs(lumAdj) > 1e-4) {\n    rgb *= 1.0 + lumAdj * 0.6;\n  }\n\n  return clamp(rgb, 0.0, 1.0);\n}", I = (e, t, n) => typeof e == "number" && Number.isFinite(e) ? Math.min(n, Math.max(t, e / 100)) : 1, L = (e) => [
	"hue",
	"saturation",
	"luminance"
].every((t) => m.every((n) => e[t][n] === 0));
function R(e) {
	let t = {
		id: N,
		name: "HSL",
		phase: "display-adjust",
		anchor: "hsl"
	}, n = ({ hsl: e }, t) => ({
		uHslHue: m.map((t) => e.hue[t] / 100),
		uHslSat: m.map((t) => e.saturation[t] / 100),
		uHslLum: m.map((t) => e.luminance[t] / 100),
		uHslRange: I(t.settings("hueRange", 100), .25, 2),
		uHslSmooth: I(t.settings("smoothness", 100), 0, 1)
	});
	return e === 1 ? {
		...t,
		glsl: "c = applyHSL(c);",
		helpers: F,
		uniforms: P,
		derive: n
	} : {
		...t,
		glsl: "if (uHslActive) c = applyHSL(clamp(c, 0.0, 1.0));",
		helpers: F,
		uniforms: [...P, {
			key: "uHslActive",
			glslType: "bool",
			default: !1
		}],
		dormantWhen: { uHslActive: !1 },
		derive: (e, t) => ({
			...n(e, t),
			uHslActive: !L(e.hsl)
		})
	};
}
//#endregion
//#region src/HSLPanel.tsx
var z = [
	{
		value: "tabs",
		label: "Tabs"
	},
	{
		value: "all",
		label: "All"
	},
	{
		value: "colour",
		label: "Colour"
	}
], B = {
	hue: "Click-drag up/down on the image to adjust hue",
	saturation: "Click-drag up/down on the image to adjust saturation",
	luminance: "Click-drag up/down on the image to adjust luminance"
}, V = (e, t, n, r) => ({
	...e,
	[t]: {
		...e[t],
		[n]: r
	}
}), H = 2e3, U = (e) => t.settings.onChange((t) => {
	t === "defaultView" && e();
}), W = () => t.settings.get("defaultView", A), G = () => e.useSyncExternalStore(U, W);
function K(e) {
	if (typeof requestIdleCallback == "function") {
		let t = requestIdleCallback(e, { timeout: H });
		return () => cancelIdleCallback(t);
	}
	let t = setTimeout(e, H);
	return () => clearTimeout(t);
}
function q(n) {
	return function() {
		let { Panel: r, PickerIcon: i } = t.components, { Button: a, SegmentedControl: c, Row: d, Stack: m } = t.ui, h = t.stores.useDevelopStore, g = h((e) => e.params.hsl), _ = h((e) => e.setParam), v = h((e) => e.commitEdit), y = h((e) => e.photoId), x = t.develop.usePickDragHeld(), S = s(), C = u(), w = G(), T = p() ?? w, E = L(g), D = t.i18n.useT();
		return e.useEffect(() => {
			if (y && E) return K(() => t.develop.prewarmStages());
		}, [y, E]), /* @__PURE__ */ e.createElement(r, {
			id: "HSL",
			title: D("HSL")
		}, /* @__PURE__ */ e.createElement(m, { gap: 8 }, /* @__PURE__ */ e.createElement(d, {
			justify: "space-between",
			align: "stretch",
			gap: 8
		}, /* @__PURE__ */ e.createElement(a, {
			size: "sm",
			active: x,
			"aria-pressed": x,
			title: D(B[S]),
			onClick: () => t.develop.setPickDrag(x ? null : n)
		}, /* @__PURE__ */ e.createElement(i, null), D("Target")), /* @__PURE__ */ e.createElement("div", {
			role: "group",
			"aria-label": D("HSL view")
		}, /* @__PURE__ */ e.createElement(c, {
			size: "sm",
			value: T,
			onChange: (e) => {
				let t = z.find((t) => t.value === e);
				t && f(t.value);
			},
			options: z.map((e) => ({
				...e,
				label: D(e.label)
			}))
		}))), T !== "tabs" && x && /* @__PURE__ */ e.createElement("div", {
			role: "group",
			"aria-label": D("Target band")
		}, /* @__PURE__ */ e.createElement(c, {
			size: "sm",
			value: S,
			onChange: (e) => {
				let t = b.find((t) => t.value === e);
				t && o(t.value);
			},
			options: b.map((e) => ({
				...e,
				label: D(e.label)
			}))
		})), /* @__PURE__ */ e.createElement(k, {
			value: g,
			onChange: (e, t, n) => _("hsl", V(g, e, t, n)),
			onCommit: (e, t) => void v(`HSL ${t} ${e}`),
			selectedBand: S,
			onBandChange: o,
			selectedColour: C,
			onColourChange: l,
			view: T
		})));
	};
}
var J = {
	red: 0,
	orange: 0,
	yellow: 0,
	green: 0,
	aqua: 0,
	blue: 0,
	purple: 0,
	magenta: 0
}, Y = {
	hue: J,
	saturation: J,
	luminance: J
};
function X() {
	let n = t.develop.useMaskScope(), r = n.hsl ?? Y;
	return /* @__PURE__ */ e.createElement(k, {
		value: r,
		onChange: (e, t, i) => n.setHsl(V(r, e, t, i)),
		onCommit: (e, t) => n.commit(`Mask HSL ${t} ${e}`)
	});
}
var ee = {
	component: X,
	order: 40,
	owns: ["hsl"]
}, te = .01, Z = {
	red: 0,
	orange: 0,
	yellow: 0,
	green: 0,
	aqua: 0,
	blue: 0,
	purple: 0,
	magenta: 0
}, ne = {
	hue: Z,
	saturation: Z,
	luminance: Z
}, re = (e) => Object.values(e).every((e) => Object.values(e).every((e) => e === 0)), Q = null, ie = (e, t) => {
	if (e.width < 1 || e.height < 1) return null;
	Q ??= new OffscreenCanvas(1, 1);
	let n = Q.getContext("2d", { willReadFrequently: !0 });
	if (!n) return null;
	let r = Math.min(e.width - 1, Math.max(0, Math.floor(t.x))), i = Math.min(e.height - 1, Math.max(0, Math.floor(t.y)));
	n.clearRect(0, 0, 1, 1), n.drawImage(e, r, i, 1, 1, 0, 0, 1, 1);
	let [a, o, s] = n.getImageData(0, 0, 1, 1).data;
	return [
		a / 255,
		o / 255,
		s / 255
	];
};
function ae(e, t = ie) {
	let n = null, r = null, i = e.stores.useDevelopStore, o = ([t, n, r]) => v(y(t, n, r), I(e.settings.get("hueRange", 100), .25, 2), I(e.settings.get("smoothness", 100), 0, 1)), s = (t) => {
		if (!t.weights || t.y === null) return;
		t.moved = !0;
		let n = -(t.y - t.startY) * e.settings.get("pickerSensitivity", j), { hsl: r } = i.getState().params, { band: a } = t, o = { ...r[a] };
		t.weights.forEach((e, r) => {
			e < te || (o[m[r]] = Math.round(Math.max(-100, Math.min(100, t.start[r] + n * e))));
		}), i.getState().setParam("hsl", {
			...r,
			[a]: o
		});
	}, c = (e) => {
		if (!e.moved || !e.weights) return;
		let t = e.weights, n = t.reduce((e, n, r) => n > t[e] ? r : e, 0);
		i.getState().commitEdit(`HSL Target ${m[n]} ${e.band}`);
	}, l = async (n, r) => {
		let a = await e.develop.captureFrame({
			...i.getState().params,
			hsl: ne
		});
		try {
			return t(a, r) ?? n;
		} finally {
			a.close();
		}
	};
	return {
		onDown(e, t) {
			let { hsl: u } = i.getState().params, d = a(), f = {
				band: d,
				startY: t.y,
				start: m.map((e) => u[d][e]),
				weights: null,
				y: null,
				moved: !1,
				released: !1
			};
			n = f, r = f, re(u) ? f.weights = o(e) : l(e, t).catch(() => e).then((e) => {
				r === f && (f.weights = o(e), s(f), f.released && c(f));
			});
		},
		onMove(e) {
			n && (n.y = e.y, s(n));
		},
		onUp() {
			let e = n;
			e && (n = null, e.released = !0, e.weights && c(e));
		}
	};
}
//#endregion
//#region src/index.tsx
var $ = "core.hsl", oe = /* @__PURE__ */ new Set(["hueRange", "smoothness"]);
function se(e) {
	let { photoId: t, params: n, setParam: r } = e.stores.useDevelopStore.getState();
	t && r("hsl", { ...n.hsl });
}
var ce = 3;
function le(e) {
	n(e), e.registerProcessingStage(R(3)), e.registerPanel({
		id: $,
		title: "HSL",
		component: q(ae(e)),
		defaultDock: {
			module: "develop",
			direction: "right",
			order: 11,
			width: 280,
			height: 220
		},
		modules: ["develop"],
		onReset: () => void e.stores.useDevelopStore.getState().resetParams(["hsl"], "Reset HSL"),
		mask: ee
	}), e.registerSettings(M), e.settings.onChange((t) => {
		t === "defaultView" && f(null), oe.has(t) && se(e);
	});
}
//#endregion
export { ce as LINE, $ as PANEL_ID, le as activate };

//# sourceMappingURL=index.js.map