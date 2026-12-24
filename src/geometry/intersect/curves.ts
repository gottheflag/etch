/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { pointAt } from "../curve/evaluate.js";
import { nearestOnCurve } from "../curve/nearest.js";
import type { Curve } from "../types.js";
import { boxOf, cubicCubic } from "./cubic.js";
import { lineLine, lineCubic } from "./line.js";
import type { IntersectOptions } from "./options.js";
import { defaultEps, dedupe } from "./tolerance.js";
import type { CurveHit } from "./types.js";
import { dist } from "../../math/vector.js";

/**
 * Whether `p` is within `eps` of the convex hull of a curve's control
 * points (a curve never leaves that hull): a cheap filter before the
 * nearest-point search.
 */
function nearHull(c: Curve, p: Vector, tol: number): boolean {
	// An arc curve follows the true arc, which bulges past its cubic control
	// points by a hair.
	const eps = c.arc ? tol + 1e-3 * Math.max(c.arc.rx, c.arc.ry) : tol;
	const q = [ c.p0, c.p1, c.p2, c.p3 ];
	const cross = (a: Vector, b: Vector, r: Vector) => (b.x - a.x) * (r.y - a.y) - (b.y - a.y) * (r.x - a.x);

	for (let i = 0; i < 4; i++) {
		for (let j = i + 1; j < 4; j++) {
			const a = q[ i ];
			const b = q[ j ];
			const dx = b.x - a.x;
			const dy = b.y - a.y;
			const l2 = dx * dx + dy * dy;

			const t = l2 > 0
				? Math.max(
					0,
					Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)
				)
				: 0;

			if (Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t) <= eps) {
				return true;
			}
		}
	}

	for (const [ i, j, k ] of HULL_TRIANGLES) {
		const d1 = cross(q[ i ], q[ j ], p);
		const d2 = cross(q[ j ], q[ k ], p);
		const d3 = cross(q[ k ], q[ i ], p);

		if ((d1 >= 0 && d2 >= 0 && d3 >= 0)
			|| (d1 <= 0 && d2 <= 0 && d3 <= 0)) {
			return true;
		}
	}

	return false;
}

const HULL_TRIANGLES = [
	[ 0, 1, 2 ],
	[ 0, 2, 3 ],
	[ 0, 1, 3 ],
	[ 1, 2, 3 ]
] as const;

/** Endpoint-on-curve events (T-junctions, shared vertices and overlap ends). */
function endpointEvents(a: Curve, b: Curve, eps: number): CurveHit[] {
	const out: CurveHit[] = [];
	const ba = boxOf(a);
	const bb = boxOf(b);

	const outside = (p: Vector, box: typeof ba) => p.x < box.x0 - eps
		|| p.x > box.x1 + eps
		|| p.y < box.y0 - eps
		|| p.y > box.y1 + eps;

	for (const [ ta, p ] of [ [ 0, a.p0 ], [ 1, a.p3 ] ] as const) {
		if (outside(p, bb) || !nearHull(b, p, eps)) {
			continue;
		}

		const r = nearestOnCurve(b, p);

		if (r.distance <= eps) {
			out.push({ ta, tb: snapEnd(r.t, b, p, eps), point: p });
		}
	}

	for (const [ tb, p ] of [ [ 0, b.p0 ], [ 1, b.p3 ] ] as const) {
		if (outside(p, ba) || !nearHull(a, p, eps)) {
			continue;
		}

		const r = nearestOnCurve(a, p);

		if (r.distance <= eps) {
			out.push({ ta: snapEnd(r.t, a, p, eps), tb, point: p });
		}
	}

	return out;
}

function snapEnd(t: number, c: Curve, p: Vector, eps: number): number {
	if (dist(c.p0, p) <= eps) {
		return 0;
	}

	if (dist(c.p3, p) <= eps) {
		return 1;
	}

	return t;
}

/**
 * Whether the curves coincide between the parameter ranges spanned by `events`.
 */
function overlapping(
	a: Curve,
	b: Curve,
	events: CurveHit[],
	eps: number
): boolean {
	if (events.length < 2) {
		return false;
	}

	const sorted = [ ...events ].sort((p, q) => p.ta - q.ta);
	const lo = sorted[ 0 ];
	const hi = sorted[ sorted.length - 1 ];

	if (hi.ta - lo.ta < 1e-9 && Math.abs(hi.tb - lo.tb) < 1e-9) {
		return false;
	}

	for (const f of [ 0.25, 0.5, 0.75 ]) {
		const pa = pointAt(a, lo.ta + (hi.ta - lo.ta) * f);

		if (nearestOnCurve(b, pa).distance > eps * 4) {
			return false;
		}

		const pb = pointAt(b, lo.tb + (hi.tb - lo.tb) * f);

		if (nearestOnCurve(a, pb).distance > eps * 4) {
			return false;
		}
	}

	return true;
}

/**
 * All intersections of two curves, including tangencies, endpoint contacts
 * and the end points of coincident (overlapping) stretches.
 */
export function intersectCurves(
	a: Curve,
	b: Curve,
	options: IntersectOptions = {}
): CurveHit[] {
	const eps = options.tolerance ?? defaultEps(a, b);
	const ba = boxOf(a);
	const bb = boxOf(b);

	if (ba.x0 > bb.x1 + eps
		|| bb.x0 > ba.x1 + eps
		|| ba.y0 > bb.y1 + eps
		|| bb.y0 > ba.y1 + eps) {
		return [];
	}

	const events = endpointEvents(a, b, eps);

	if (overlapping(a, b, events, eps)) {
		return dedupe(events.map(e => ({ ...e, overlap: true })), eps);
	}

	let hits: CurveHit[];

	if (a.line && b.line) {
		hits = lineLine(a, b);
	} else if (a.line) {
		hits = lineCubic(a, b, eps);
	} else if (b.line) {
		hits = lineCubic(b, a, eps).map(h => ({
			ta: h.tb,
			tb: h.ta,
			point: h.point
		}));
	} else {
		hits = cubicCubic(a, b, eps);
	}

	hits = hits.filter(h => dist(
		pointAt(a, h.ta),
		pointAt(b, h.tb)
	) <= eps * 64);

	return dedupe([ ...events, ...hits ], eps);
}
