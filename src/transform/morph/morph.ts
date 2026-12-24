/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import { curveLength } from "../../geometry/curve/length.js";
import { splitCurve, reverseCurve } from "../../geometry/curve/split.js";
import { centroid, contourArea } from "../../geometry/measure/area.js";
import { fillCurves } from "../../geometry/measure/fill-curves.js";
import { nesting } from "../../geometry/nesting.js";
import type {
	Curve,
	CurvePath,
	PathInput,
	CurveContour
} from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import type { MorphOptions } from "./options.js";
import type { Prepared } from "./types.js";

const cubicOf = (c: Curve): Curve => (c.line
	? {
		p0: c.p0,
		p1: {
			x: c.p0.x + (c.p3.x - c.p0.x) / 3,
			y: c.p0.y + (c.p3.y - c.p0.y) / 3
		},
		p2: {
			x: c.p0.x + (2 * (c.p3.x - c.p0.x)) / 3,
			y: c.p0.y + (2 * (c.p3.y - c.p0.y)) / 3
		},
		p3: c.p3,
		line: true
	}
	: { p0: c.p0, p1: c.p1, p2: c.p2, p3: c.p3 });

function prepare(path: CurvePath, fillRule: "nonzero" | "evenodd"): Prepared[] {
	const contours = path.filter(c => c.curves.length > 0);
	const roles = nesting(contours, fillRule);

	return contours.map((c, i) => {
		const curves = (c.closed ? fillCurves(c) : c.curves).map(cubicOf);
		const center = centroid([ c ]) ?? averagePoint(curves);

		return {
			curves,
			closed: c.closed,
			area: Math.abs(contourArea(c)),
			center,
			hole: roles[ i ]?.role === "hole"
		};
	});
}

function averagePoint(curves: Curve[]): Vector {
	let x = 0;
	let y = 0;

	for (const c of curves) {
		x += c.p0.x;
		y += c.p0.y;
	}

	return {
		x: x / Math.max(1, curves.length),
		y: y / Math.max(1, curves.length)
	};
}

/** Split the longest curves until there are `n`. */
function toCount(curves: Curve[], n: number): Curve[] {
	const out = curves.slice();

	while (out.length < n) {
		let k = 0;
		let best = -1;

		out.forEach((c, i) => {
			const l = curveLength(c);

			if (l > best) {
				best = l;
				k = i;
			}
		});

		const [ a, b ] = splitCurve(out[ k ], 0.5);
		const line = out[ k ].line;

		out.splice(
			k,
			1,
			{ ...cubicOf(a), ...(line ? { line } : {}) },
			{ ...cubicOf(b), ...(line ? { line } : {}) }
		);
	}

	return out;
}

const collapsed = (p: Vector, n: number, closed: boolean): Prepared => ({
	curves: Array.from(
		{ length: n },
		() => ({ p0: p, p1: p, p2: p, p3: p, line: true })
	),
	closed,
	area: 0,
	center: p,
	hole: false
});

/** Rotate / reverse `b` so its anchors line up with `a`'s (same count). */
function align(a: Prepared, b: Prepared): Curve[] {
	const n = a.curves.length;
	const reversed = (cs: Curve[]) => cs.slice().reverse().map(reverseCurve);
	let candidates: Curve[][];

	if (a.closed && b.closed) {
		// Same orientation first (a reversed copy would turn inside out half
		// way).
		const sa = signedArea(a.curves);
		const sb = signedArea(b.curves);
		const base = sa * sb < 0 ? reversed(b.curves) : b.curves;

		candidates = Array.from(
			{ length: n },
			(_, k) => [ ...base.slice(k), ...base.slice(0, k) ]
		);
	} else {
		candidates = [ b.curves, reversed(b.curves) ];
	}

	// Compare shapes, not positions: measure relative to each centre.
	let best = candidates[ 0 ];
	let bestCost = Infinity;

	for (const cs of candidates) {
		let cost = 0;

		for (let i = 0; i < n; i++) {
			const p = a.curves[ i ].p0;
			const q = cs[ i ].p0;

			cost += (p.x
				- a.center.x
				- (q.x - b.center.x)) ** 2 + (p.y
					- a.center.y
					- (q.y - b.center.y)) ** 2;
		}

		if (!a.closed || !b.closed) {
			const p = a.curves[ n - 1 ].p3;
			const q = cs[ n - 1 ].p3;

			cost += (p.x
				- a.center.x
				- (q.x - b.center.x)) ** 2 + (p.y
					- a.center.y
					- (q.y - b.center.y)) ** 2;
		}

		if (cost < bestCost) {
			bestCost = cost;
			best = cs;
		}
	}

	return best;
}

function signedArea(curves: Curve[]): number {
	if (curves.length === 0) {
		return 0;
	}

	return contourArea({ start: curves[ 0 ].p0, curves, closed: true });
}

/** Pairs of contours to interpolate. */
function match(a: Prepared[], b: Prepared[]): Array<[ Prepared, Prepared ]> {
	const scale = Math.max(
		1e-9,
		...[ ...a, ...b ].map(c => Math.sqrt(c.area)),
		...[ ...a, ...b ].flatMap(c => c.curves.map(s => Math.hypot(
			s.p3.x - s.p0.x,
			s.p3.y - s.p0.y
		)))
	);

	const cost = (x: Prepared, y: Prepared) => Math.hypot(x.center.x - y.center.x, x.center.y - y.center.y) / scale
		+ Math.abs(Math.log((x.area + 1e-9 * scale * scale) / (y.area + 1e-9 * scale * scale))) * 0.5
		+ (x.hole !== y.hole ? 1e6 : 0)
		+ (x.closed !== y.closed ? 1e6 : 0);

	const pairs: Array<{ i: number; j: number; c: number }> = [];

	a.forEach((x, i) => b.forEach((y, j) => {
		const c = cost(x, y);

		if (c < 1e5) {
			pairs.push({ i, j, c });
		}
	}));
	pairs.sort((p, q) => p.c - q.c);

	const usedA = new Set<number>();
	const usedB = new Set<number>();
	const out: Array<[ Prepared, Prepared ]> = [];

	for (const { i, j } of pairs) {
		if (usedA.has(i) || usedB.has(j)) {
			continue;
		}

		usedA.add(i);
		usedB.add(j);
		out.push([ a[ i ], b[ j ] ]);
	}

	a.forEach((x, i) => {
		if (!usedA.has(i)) {
			out.push([ x, collapsed(x.center, x.curves.length, x.closed) ]);
		}
	});
	b.forEach((y, j) => {
		if (!usedB.has(j)) {
			out.push([ collapsed(y.center, y.curves.length, y.closed), y ]);
		}
	});

	return out;
}

/**
 * Prepare a morph from `from` to `to`; the returned function gives the
 * shape at `t` (0 → `from`, 1 → `to`; values outside extrapolate).
 *
 * @example
 * ```ts
 * const m = morph(square, star);
 * const half = m(0.5);
 * ```
 */
export function morph(
	from: PathInput,
	to: PathInput,
	options: MorphOptions = {}
): (t: number) => CurvePath {
	const rule = options.fillRule ?? "nonzero";

	const pairs = match(
		prepare(toCurvePath(from), rule),
		prepare(toCurvePath(to), rule)
	).map(([ x, y ]) => {
		const n = Math.max(x.curves.length, y.curves.length);

		const a: Prepared = {
			...x,
			curves: toCount(x.curves, n)
		};

		const b: Prepared = {
			...y,
			curves: toCount(y.curves, n)
		};

		return {
			a: a.curves,
			b: align(a, b),
			closed: x.closed && y.closed
		};
	});

	return (t: number) => {
		if (t === 0) {
			return toCurvePath(from).map(c => ({
				...c,
				curves: c.curves.slice()
			}));
		}

		if (t === 1) {
			return toCurvePath(to).map(c => ({
				...c,
				curves: c.curves.slice()
			}));
		}

		const mix = (p: Vector, q: Vector): Vector => ({
			x: p.x + (q.x - p.x) * t,
			y: p.y + (q.y - p.y) * t
		});

		return pairs.map(({ a, b, closed }): CurveContour => {
			const curves: Curve[] = [];

			for (let i = 0; i < a.length; i++) {
				const c: Curve = {
					p0: curves[ i - 1 ]?.p3 ?? mix(a[ i ].p0, b[ i ].p0),
					p1: mix(a[ i ].p1, b[ i ].p1),
					p2: mix(a[ i ].p2, b[ i ].p2),
					p3: mix(a[ i ].p3, b[ i ].p3)
				};

				// Two lines (handles at the thirds) mix into a line.
				if (a[ i ].line && b[ i ].line) {
					c.line = true;
				}

				curves.push(c);
			}

			if (closed && curves.length) {
				curves[ curves.length - 1 ] = {
					...curves[ curves.length - 1 ],
					p3: curves[ 0 ].p0
				};
			}

			return {
				start: curves[ 0 ]?.p0 ?? { x: 0, y: 0 },
				curves,
				closed
			};
		}).filter(c => c.curves.length > 0);
	};
}
