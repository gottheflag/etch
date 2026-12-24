/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { sameEllipse } from "../geometry/arc/same-ellipse.js";
import { MAX_ARC_SWEEP, arcCurve } from "../geometry/arc/curves.js";
import { lineCurve } from "../geometry/convert/make.js";
import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { subCurve } from "../geometry/curve/split.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { PathInput, CurvePath, Curve } from "../geometry/types.js";
import type { Vector } from "../types.js";
import type { CleanOptions } from "./options.js";

import { dist } from "../math/vector.js";

/**
 * Lossless cleanup: removes structure that does not change the geometry.
 *
 * - drops zero-length curves and empty contours;
 * - turns cubics that are straight (handles on the segment, no overshoot)
 *   into exact line segments;
 * - joins consecutive collinear lines running the same way;
 * - joins consecutive cubics that are two parts of one cubic (the inverse of
 *   inserting an anchor), including across the start of closed contours.
 *
 * Unlike {@link simplify}, which refits within a tolerance, the result
 * traces the same geometry as the input.
 */
export function cleanPath(
	input: PathInput,
	options: CleanOptions = {}
): CurvePath {
	const path = toCurvePath(input);
	let magnitude = 0;

	for (const c of path) {
		for (const s of c.curves) {
			for (const p of [ s.p0, s.p1, s.p2, s.p3 ]) {
				magnitude = Math.max(magnitude, Math.abs(p.x), Math.abs(p.y));
			}
		}
	}

	const tol = options.tolerance ?? Math.max(magnitude, 1) * 1e-9;
	const out: CurvePath = [];

	for (const c of path) {
		let curves = (c.closed
			? fillCurves(c)
			: c.curves).map(s => straighten(
				s,
				tol
			)).filter(s => !isPoint(s, tol));

		if (curves.length === 0) {
			continue;
		}

		curves = joinRun(curves, tol);

		const end = curves[ curves.length - 1 ].p3;

		if (c.closed && curves.length > 1 && dist(end, curves[ 0 ].p0) <= tol) {
			// Across the start: rotate so the seam can be joined too.
			const joined = joinPair(
				curves[ curves.length - 1 ],
				curves[ 0 ],
				tol
			);

			if (joined) {
				curves = [ joined, ...curves.slice(1, -1) ];
			}
		}

		for (let i = 1; i < curves.length; i++) {
			curves[ i ] = {
				...curves[ i ],
				p0: curves[ i - 1 ].p3
			};
		}

		out.push({ start: { ...curves[ 0 ].p0 }, curves, closed: c.closed });
	}

	return out;
}

function isPoint(c: Curve, tol: number): boolean {
	return dist(c.p0, c.p3) <= tol
		&& dist(c.p0, c.p1) <= tol
		&& dist(c.p0, c.p2) <= tol;
}

/**
 * A cubic whose handles lie on its chord, in order, traces the chord exactly.
 */
function straighten(c: Curve, tol: number): Curve {
	if (c.line || c.arc) {
		return c;
	}

	const d = {
		x: c.p3.x - c.p0.x,
		y: c.p3.y - c.p0.y
	};

	const l = Math.hypot(d.x, d.y);

	if (l <= tol) {
		return c;
	}

	const along = (p: Vector) => ((p.x - c.p0.x) * d.x + (p.y - c.p0.y) * d.y) / (l * l);
	const off = (p: Vector) => Math.abs((p.x - c.p0.x) * d.y - (p.y - c.p0.y) * d.x) / l;
	const a = along(c.p1);
	const b = along(c.p2);

	if (off(c.p1) > tol
		|| off(c.p2) > tol
		|| a < 0
		|| b > 1
		|| a > b + tol / l) {
		return c;
	}

	// The handles may sit anywhere on the chord: the trace is the same, only
	// the speed differs.
	return lineCurve(c.p0, c.p3);
}

function joinRun(curves: Curve[], tol: number): Curve[] {
	const out: Curve[] = [ curves[ 0 ] ];

	for (let i = 1; i < curves.length; i++) {
		const joined = joinPair(out[ out.length - 1 ], curves[ i ], tol);

		if (joined) {
			out[ out.length - 1 ] = joined;
		} else {
			out.push(curves[ i ]);
		}
	}

	return out;
}

/** One curve tracing exactly `a` then `b`, or `null`. */
function joinPair(a: Curve, b: Curve, tol: number): Curve | null {
	if (a.arc || b.arc) {
		// Two pieces of one arc, still within one stored piece (≤ 90°).
		if (!a.arc
			|| !b.arc
			|| !sameEllipse(a.arc, b.arc, tol)
			|| Math.sign(a.arc.sweep) !== Math.sign(b.arc.sweep)) {
			return null;
		}

		const gap = b.arc.start - (a.arc.start + a.arc.sweep);

		if (Math.abs(gap - 2 * Math.PI * Math.round(gap / (2 * Math.PI))) > 1e-9) {
			return null;
		}

		const sweep = a.arc.sweep + b.arc.sweep;

		if (Math.abs(sweep) > MAX_ARC_SWEEP + 1e-12) {
			return null;
		}

		return arcCurve({ ...a.arc, sweep }, a.p0, b.p3);
	}

	if (a.line && b.line) {
		const u = {
			x: a.p3.x - a.p0.x,
			y: a.p3.y - a.p0.y
		};

		const v = {
			x: b.p3.x - b.p0.x,
			y: b.p3.y - b.p0.y
		};

		// Same direction, and the joint on the joined segment.
		if (u.x * v.x + u.y * v.y <= 0) {
			return null;
		}

		const d = {
			x: b.p3.x - a.p0.x,
			y: b.p3.y - a.p0.y
		};

		const l = Math.hypot(d.x, d.y);

		if (l === 0 || Math.abs(u.x * d.y - u.y * d.x) / l > tol) {
			return null;
		}

		return lineCurve(a.p0, b.p3);
	}

	if (a.line || b.line) {
		return null;
	}

	// a = C[0, t] and b = C[t, 1] for some cubic C: the joint's handles are
	// collinear and
	// their lengths give t.
	const h1 = dist(a.p2, a.p3);
	const h2 = dist(b.p0, b.p1);

	if (h1 <= tol || h2 <= tol) {
		return null;
	}

	const t = h1 / (h1 + h2);

	const p1 = {
		x: a.p0.x + (a.p1.x - a.p0.x) / t,
		y: a.p0.y + (a.p1.y - a.p0.y) / t
	};

	const p2 = {
		x: b.p3.x + (b.p2.x - b.p3.x) / (1 - t),
		y: b.p3.y + (b.p2.y - b.p3.y) / (1 - t)
	};

	const whole: Curve = {
		p0: a.p0,
		p1,
		p2,
		p3: b.p3
	};

	const same = (x: Curve, y: Curve) => dist(x.p0, y.p0) <= tol
		&& dist(x.p1, y.p1) <= tol
		&& dist(x.p2, y.p2) <= tol
		&& dist(x.p3, y.p3) <= tol;

	return same(subCurve(whole, 0, t), a) && same(subCurve(whole, t, 1), b)
		? whole
		: null;
}
