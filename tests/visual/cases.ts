/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { StrokeOptions } from "../../src/stroke/options.js";

/** A visual test case: path data in a 100×100 box plus stroke options. */
export interface StrokeCase {
	name: string;
	d: string;
	options: StrokeOptions;
	/**
	 * Set when Chromium/Skia knowingly differs from the exact geometric
	 * stroke (the reason is printed). Such cases are reported but do not
	 * fail the run.
	 */
	rendererDiffers?: string;
}

const JOINS = [ "miter", "round", "bevel" ] as const;

const CAPS = [ "butt", "round", "square" ] as const;

const zigzag = "M10 80 L25 20 L40 80 L55 20 L70 80 L85 20";

const spiral = (() => {
	let d = "M50 50";

	for (let i = 1; i <= 120; i++) {
		const a = i * 0.18;
		const r = 1.2 + i * 0.32;

		d += ` L${(50 + r * Math.cos(a)).toFixed(3)} ${(50 + r * Math.sin(a)).toFixed(3)}`;
	}

	return d;
})();

export const CASES: StrokeCase[] = [
	// joins × caps on a sharp polyline
	...JOINS.flatMap(join => CAPS.map(cap => ({
		name: `zigzag-${join}-${cap}`,
		d: zigzag,
		options: {
			width: 7,
			join,
			cap
		}
	}))),
	{
		name: "sharp-miter-limit",
		d: "M10 90 L50 10 L58 90",
		options: { width: 6, join: "miter", miterLimit: 10 }
	},
	{
		name: "sharp-miter-clipped",
		d: "M10 90 L50 10 L58 90",
		options: { width: 6, join: "miter", miterLimit: 3.5 }
	},
	{
		name: "closed-triangle-miter",
		d: "M20 80 L50 20 L80 80 Z",
		options: { width: 8, join: "miter" }
	},
	{
		name: "closed-triangle-round",
		d: "M20 80 L50 20 L80 80 Z",
		options: { width: 8, join: "round" }
	},
	{
		name: "s-curve",
		d: "M10 50 C 30 -10, 70 110, 90 50",
		options: { width: 10, cap: "round" }
	},
	{
		name: "s-curve-thin",
		d: "M10 50 C 30 -10, 70 110, 90 50",
		options: { width: 0.6 }
	},
	{
		name: "cubic-cusp",
		d: "M15 80 C 85 10, 15 10, 85 80",
		options: { width: 8, join: "round", cap: "round" }
	},
	{
		name: "cubic-loop",
		d: "M10 80 C 110 0, -10 0, 90 80",
		options: { width: 9, cap: "butt" }
	},
	{
		name: "cubic-exact-cusp",
		d: "M20 80 C 80 20, 20 20, 80 80",
		options: { width: 6, join: "miter", cap: "butt" }
	},
	{
		name: "tight-curve-wide",
		d: "M20 70 C 20 30, 40 30, 40 70",
		options: { width: 24, cap: "butt" }
	},
	{
		name: "tight-arc-wide",
		d: "M30 60 A 8 8 0 0 1 46 60",
		options: { width: 30, cap: "butt" }
	},
	{
		name: "spiral",
		d: spiral,
		options: { width: 3, join: "round", cap: "round" }
	},
	{ name: "spiral-miter", d: spiral, options: { width: 2.5, join: "miter" } },
	{
		name: "circle-thin",
		d: "M80 50 A30 30 0 1 1 20 50 A30 30 0 1 1 80 50 Z",
		options: { width: 2 }
	},
	{
		name: "circle-thick",
		d: "M80 50 A30 30 0 1 1 20 50 A30 30 0 1 1 80 50 Z",
		options: { width: 24 }
	},
	{
		name: "circle-r-lt-halfwidth",
		d: "M55 50 A5 5 0 1 1 45 50 A5 5 0 1 1 55 50 Z",
		options: {
			width: 40
		},
		rendererDiffers: "Skia leaves a hole of radius (width/2 - r) when the whole inner offset is reversed; the exact stroke (and Illustrator) is a solid disc"
	},
	{
		name: "circle-r-eq-halfwidth",
		d: "M60 50 A10 10 0 1 1 40 50 A10 10 0 1 1 60 50 Z",
		options: { width: 20 }
	},
	{
		name: "ellipse",
		d: "M85 50 A35 18 0 1 1 15 50 A35 18 0 1 1 85 50 Z",
		options: { width: 10 }
	},
	{
		name: "ellipse-tight",
		d: "M85 50 A35 6 0 1 1 15 50 A35 6 0 1 1 85 50 Z",
		options: { width: 16 }
	},
	{
		name: "rounded-rect-small-radius",
		d: "M24 15 H76 A4 4 0 0 1 80 19 V81 A4 4 0 0 1 76 85 H24 A4 4 0 0 1 20 81 V19 A4 4 0 0 1 24 15 Z",
		options: { width: 14, join: "miter" }
	},
	{
		name: "rect-miter",
		d: "M20 20 H80 V80 H20 Z",
		options: { width: 12, join: "miter" }
	},
	{
		name: "rect-bevel",
		d: "M20 20 H80 V80 H20 Z",
		options: { width: 12, join: "bevel" }
	},
	{
		name: "open-arc-square",
		d: "M20 70 A30 30 0 0 1 80 70",
		options: { width: 10, cap: "square" }
	},
	{
		name: "quadratic",
		d: "M10 80 Q 50 -20 90 80 T 170 80",
		options: { width: 6, join: "round" }
	},
	{
		name: "u-turn",
		d: "M20 30 L80 30 L20 32",
		options: { width: 8, join: "round", cap: "round" }
	},
	{
		name: "reversal-180",
		d: "M20 50 L80 50 L40 50",
		options: { width: 10, join: "round", cap: "butt" }
	},
	{
		name: "short-segments-thick",
		d: "M20 60 L24 40 L28 62 L32 38 L36 64 L40 36 L60 70",
		options: { width: 14, join: "miter" }
	},
	{
		name: "dots-round",
		d: "M20 50 Z M50 50 L50 50 M80 50 Z",
		options: { width: 16, cap: "round" }
	},
	{
		name: "dots-square",
		d: "M20 50 Z M50 50 L50 50",
		options: { width: 16, cap: "square" }
	},
	{
		name: "dash-line",
		d: "M10 50 L90 50",
		options: { width: 6, dashArray: [ 10, 6 ], cap: "butt" }
	},
	{
		name: "dash-round-dots",
		d: "M10 30 C 40 0, 60 100, 90 70",
		options: { width: 6, dashArray: [ 0, 10 ], cap: "round" }
	},
	{
		name: "dash-curve-offset",
		d: "M10 30 C 40 0, 60 100, 90 70",
		options: {
			width: 5,
			dashArray: [ 12, 5, 3, 5 ],
			dashOffset: 7,
			cap: "square",
			join: "round"
		}
	},
	{
		name: "dash-closed-rect",
		d: "M20 20 H80 V80 H20 Z",
		options: {
			width: 6,
			dashArray: [ 25, 10 ],
			dashOffset: 12,
			join: "miter"
		}
	},
	{
		name: "dash-circle",
		d: "M80 50 A30 30 0 1 1 20 50 A30 30 0 1 1 80 50 Z",
		options: { width: 6, dashArray: [ 8, 4 ] }
	},
	{
		name: "very-thin",
		d: "M10 10 C 90 10, 10 90, 90 90",
		options: { width: 0.25 }
	},
	{
		name: "very-thick",
		d: "M30 30 C 70 30, 30 70, 70 70",
		options: { width: 46, join: "round", cap: "round" }
	},
	{
		name: "degenerate-handles",
		d: "M10 80 C 10 80, 50 10, 90 80 C 90 80, 90 80, 50 90",
		options: { width: 6, join: "round" }
	},
	{
		name: "self-crossing",
		d: "M10 10 L90 90 M90 10 L10 90 M50 5 C 120 50, -20 50, 50 95",
		options: { width: 7, cap: "round" }
	},
	{
		name: "icon-feather-like",
		d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
		options: { width: 2, join: "round", cap: "round" }
	},
	{
		name: "icon-arc-small",
		d: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 8v4l3 3",
		options: { width: 2, join: "round", cap: "round" }
	},
	{
		name: "collinear-backtrack-cubic",
		d: "M10 50 C 90 50, 30 50, 60 50",
		options: { width: 8, cap: "butt" }
	},
	{
		name: "collinear-backtrack-round",
		d: "M10 50 C 90 50, 30 50, 60 50",
		options: { width: 8, cap: "round" }
	},
	{
		name: "zero-length-middle",
		d: "M10 80 L50 20 L50 20 L90 80",
		options: { width: 8, join: "miter" }
	},
	{
		name: "closed-with-cusp",
		d: "M20 80 C 80 20, 20 20, 80 80 Z",
		options: { width: 6, join: "round" }
	},
	{
		name: "closed-start-at-corner-round",
		d: "M50 15 L85 85 L15 85 Z",
		options: { width: 10, join: "round" }
	},
	{
		name: "acute-miter-high-limit",
		d: "M10 80 L90 50 L10 60",
		options: { width: 4, join: "miter", miterLimit: 100 }
	},
	{
		name: "short-seg-huge-width",
		d: "M30 50 L33 50 L36 53 L70 53",
		options: { width: 30, join: "miter" }
	},
	{
		name: "tight-quadratic",
		d: "M20 80 Q 50 -40 80 80",
		options: { width: 20, cap: "round" }
	},
	{
		name: "relative-and-after-z",
		d: "m20 20 h30 v30 z l40 10 l10 30",
		options: { width: 5, join: "bevel", cap: "square" }
	},
	{
		name: "large-coordinates",
		d: "M10000 50000 C 40000 0, 60000 100000, 90000 70000",
		options: { width: 6000, cap: "round" }
	},
	{
		name: "tiny-coordinates",
		d: "M0.10 0.30 C 0.40 0.00, 0.60 1.00, 0.90 0.70",
		options: { width: 0.06, cap: "square" }
	},
	{
		name: "s-curve-tight-wide",
		d: "M10 50 C 30 -10, 70 110, 90 50",
		options: { width: 40, join: "round", cap: "butt" }
	},
	{
		name: "arc-rotated-ellipse",
		d: "M20 60 A 40 15 30 1 1 80 40",
		options: { width: 9, cap: "round" }
	},
	{
		name: "dash-zero-gap-solid",
		d: "M10 30 C 40 0, 60 100, 90 70",
		options: { width: 6, dashArray: [ 5, 0 ] }
	},
	{
		name: "dash-negative-offset",
		d: "M10 50 L90 50 L90 80",
		options: {
			width: 6,
			dashArray: [ 9, 4 ],
			dashOffset: -3,
			join: "miter",
			cap: "round"
		}
	}
];

/**
 * Seeded random cases (random lines, quadratics, arcs and cubics with random
 * stroke properties) for fuzzing against the renderer: `FUZZ=200 SEED=7`.
 */
export function randomCases(count: number, seed = 1): StrokeCase[] {
	let s = seed % 2147483647 || 1;
	const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
	const P = () => `${(rnd() * 100).toFixed(2)} ${(rnd() * 100).toFixed(2)}`;
	const out: StrokeCase[] = [];

	for (let k = 0; k < count; k++) {
		let d = `M${P()}`;
		const n = 1 + Math.floor(rnd() * 3);

		for (let i = 0; i < n; i++) {
			const r = rnd();

			if (r < 0.2) {
				d += ` L${P()}`;
			} else if (r < 0.35) {
				d += ` Q${P()} ${P()}`;
			} else if (r < 0.5) {
				d += ` A${(5 + rnd() * 40).toFixed(1)} ${(5 + rnd() * 40).toFixed(1)} ${(rnd() * 90).toFixed(0)} ${rnd() < 0.5 ? 1 : 0} ${rnd() < 0.5 ? 1 : 0} ${P()}`;
			} else {
				d += ` C${P()} ${P()} ${P()}`;
			}
		}

		if (rnd() < 0.3) {
			d += " Z";
		}

		const options: StrokeOptions = {
			width: 0.5 + rnd() * 30,
			join: JOINS[ Math.floor(rnd() * 3) ],
			cap: CAPS[ Math.floor(rnd() * 3) ],
			miterLimit: 1 + rnd() * 9
		};

		if (rnd() < 0.2) {
			options.dashArray = [ 2 + rnd() * 20, 1 + rnd() * 10 ];
		}

		out.push({ name: `fuzz-${seed}-${k}`, d, options });
	}

	return out;
}
