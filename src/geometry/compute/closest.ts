/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { toCurvePath } from "../convert/to-curve-path.js";
import { nearestOnCurve } from "../curve/nearest.js";
import { pointAt } from "../curve/evaluate.js";
import { intersections } from "../intersect/path.js";
import { fillCurves } from "../measure/fill-curves.js";
import type { PathInput, Curve } from "../types.js";

import type { ClosestPoints } from "./types.js";
import { dist } from "../../math/vector.js";

/**
 * The shortest distance between the outlines of two paths and the points
 * where it is reached (0 with the meeting point when they touch or cross).
 */
export function closestPoints(
	first: PathInput,
	second: PathInput
): ClosestPoints | null {
	const pa = toCurvePath(first);
	const pb = toCurvePath(second);
	const ca = pa.flatMap(c => (c.closed ? fillCurves(c) : c.curves));
	const cb = pb.flatMap(c => (c.closed ? fillCurves(c) : c.curves));

	if (ca.length === 0 || cb.length === 0) {
		return null;
	}

	const hit = intersections(pa, pb)[ 0 ];

	if (hit) {
		return {
			distance: 0,
			a: { ...hit.point },
			b: { ...hit.point }
		};
	}

	const nearest = (p: Vector, curves: Curve[]) => {
		let best = {
			d: Infinity,
			q: p
		};

		for (const c of curves) {
			const r = nearestOnCurve(c, p);

			if (r.distance < best.d) {
				best = {
					d: r.distance,
					q: r.point
				};
			}
		}

		return best;
	};

	let best: ClosestPoints = {
		distance: Infinity,
		a: ca[ 0 ].p0,
		b: cb[ 0 ].p0
	};

	const consider = (p: Vector) => {
		// Alternate projections from a sample: a → b → a … converges to a local
		// minimum.
		let a = p;
		let b = nearest(a, cb).q;

		for (let i = 0; i < 30; i++) {
			const na = nearest(b, ca).q;
			const nb = nearest(na, cb).q;
			const moved = dist(na, a) + dist(nb, b);

			a = na;
			b = nb;

			if (moved < 1e-12) {
				break;
			}
		}

		const d = dist(a, b);

		if (d < best.distance) {
			best = {
				distance: d,
				a: { ...a },
				b: { ...b }
			};
		}
	};

	for (const c of ca) {
		for (let k = 0; k <= 8; k++) {
			consider(pointAt(c, k / 8));
		}
	}

	for (const c of cb) {
		for (let k = 0; k <= 8; k++) {
			const p = pointAt(c, k / 8);
			const q = nearest(p, ca).q;

			consider(q);
		}
	}

	return best;
}
