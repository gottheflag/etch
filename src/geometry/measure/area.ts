/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { arcAt } from "../arc/evaluate.js";
import { arcAreaTerm } from "../arc/measure.js";
import { pointAt } from "../curve/evaluate.js";
import type { Curve, CurveContour, PathInput } from "../types.js";
import { fillCurves, asPath } from "./fill-curves.js";

// Gauss–Legendre nodes on [0,1] (used for centroids).
const GL5: number[][] = (() => {
	const x = [
		0,
		-0.5384693101056831,
		0.5384693101056831,
		-0.906179845938664,
		0.906179845938664
	];

	const w = [
		0.5688888888888889,
		0.4786286704993665,
		0.4786286704993665,
		0.2369268850561891,
		0.2369268850561891
	];

	return x.map((xi, i) => [ 0.5 + xi / 2, w[ i ] / 2 ]);
})();

function deriv(c: Curve, t: number): Vector {
	const mt = 1 - t;

	return {
		x: 3 * (mt * mt * (c.p1.x - c.p0.x)
			+ 2 * mt * t * (c.p2.x - c.p1.x)
			+ t * t * (c.p3.x - c.p2.x)),
		y: 3 * (mt * mt * (c.p1.y - c.p0.y)
			+ 2 * mt * t * (c.p2.y - c.p1.y)
			+ t * t * (c.p3.y - c.p2.y))
	};
}

/** Exact signed area contribution `½∮(x dy − y dx)` of one curve. */
export function curveArea(c: Curve): number {
	return curveAreaFrom(c, 0, 0);
}

/** {@link curveArea} measured with `(ox, oy)` as the origin. */
function curveAreaFrom(c: Curve, ox: number, oy: number): number {
	if (c.arc) {
		// Exact for the arc; the chord from the arc's ends to the stored end
		// points (bit-level differences) is added so contours still close.
		const a = arcAreaTerm(c.arc, ox, oy);
		const s = arcAt(c.arc, 0);
		const e = arcAt(c.arc, 1);
		const seg = (p: Vector, q: Vector) => ((p.x - ox) * (q.y - oy) - (q.x - ox) * (p.y - oy)) / 2;

		return seg(c.p0, s) + a + seg(e, c.p3);
	}

	const x0 = c.p0.x - ox;
	const y0 = c.p0.y - oy;
	const x3 = c.p3.x - ox;
	const y3 = c.p3.y - oy;

	if (c.line) {
		return (x0 * y3 - x3 * y0) / 2;
	}

	const x1 = c.p1.x - ox;
	const y1 = c.p1.y - oy;
	const x2 = c.p2.x - ox;
	const y2 = c.p2.y - oy;

	// Closed form of ½∮(x dy − y dx) over the cubic (exact for any cubic).
	return 3 * ((y3 - y0) * (x1 + x2) - (x3 - x0) * (y1 + y2)
		+ y1 * (x0 - x2) - x1 * (y0 - y2)
		+ y3 * (x2 + x0 / 3) - x3 * (y2 + y0 / 3)) / 20;
}

/**
 * Signed area of a contour treated as closed. Positive when the contour turns
 * counter-clockwise in a y-up system (clockwise on screen with SVG's y-down
 * axis).
 */
export function contourArea(c: CurveContour): number {
	// The area of a closed contour does not depend on the origin; measuring
	// from the
	// contour's own start avoids cancellation far from (0, 0).
	const { x, y } = c.start;
	let a = 0;

	for (const s of fillCurves(c)) {
		a += curveAreaFrom(s, x, y);
	}

	return a;
}

/**
 * Signed area of the whole path: the sum of the contours' signed areas. For a
 * region with holes that wind opposite to their outer contour this is the
 * filled area (with sign). Use {@link filledArea} for the absolute area under a
 * fill rule regardless of orientation.
 */
export function area(input: PathInput): number {
	let a = 0;

	for (const c of asPath(input)) {
		a += contourArea(c);
	}

	return a;
}

/**
 * Orientation of a contour: `1` (positive signed area), `-1`, or `0`
 * (degenerate).
 */
export function orientation(c: CurveContour): 1 | -1 | 0 {
	const a = contourArea(c);

	return a > 0 ? 1 : a < 0 ? -1 : 0;
}

/**
 * Area centroid of the filled path (exact for cubic geometry, assuming the
 * contours are oriented consistently: holes opposite to outer contours).
 * Returns `null` for zero-area geometry.
 */
export function centroid(input: PathInput): Vector | null {
	let A = 0;
	let cx = 0;
	let cy = 0;

	for (const c of asPath(input)) {
		for (const s of fillCurves(c)) {
			for (const [ t, w ] of GL5) {
				const p = pointAt(s, t);
				const d = deriv(s, t);
				const cr = p.x * d.y - p.y * d.x;

				A += w * cr / 2;
				cx += w * p.x * cr / 3;
				cy += w * p.y * cr / 3;
			}
		}
	}

	if (Math.abs(A) < 1e-300) {
		return null;
	}

	return {
		x: cx / A,
		y: cy / A
	};
}
