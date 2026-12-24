/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { subCurve } from "../geometry/curve/split.js";
import { intersections } from "../geometry/intersect/path.js";
import { nearestPoint } from "../geometry/measure/nearest.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type {
	PathInput,
	CurvePath,
	PathLocation,
	CurveContour,
	Curve
} from "../geometry/types.js";
import type { Vector } from "../types.js";

/**
 * Remove the piece of a path between intersections that lies nearest to
 * `pick` (Trim to Intersection, like a CAD trim or a vector eraser): the
 * path is split wherever it crosses `cutters` (or itself), and the piece
 * closest to `pick` is dropped. Closed contours become open.
 */
export function trimAt(
	input: PathInput,
	cutters: PathInput | null,
	pick: Vector
): CurvePath {
	const path = toCurvePath(input);

	const hits = intersections(
		path,
		cutters ?? null
	).filter(h => h.kind !== "overlap");

	const near = nearestPoint(path, pick);

	if (!near) {
		return path;
	}

	const target: PathLocation = near;

	return path.flatMap((c, ci) => {
		if (ci !== target.contour) {
			return [ c ];
		}

		const curves = c.closed ? fillCurves(c) : c.curves;
		const own: PathLocation[] = [];

		for (const h of hits) {
			if (h.a.contour === ci) {
				own.push(h.a);
			}

			if (!cutters && h.b.contour === ci) {
				own.push(h.b);
			}
		}

		// Parameter along the contour: curve index + t.
		const pos = (l: PathLocation) => l.curve + l.t;

		const cuts = [ ...new Set(own.map(pos)) ].sort((a, b) => a - b).filter(x => x > 1e-9
			&& x < curves.length - 1e-9);

		const p = pos(target);

		if (c.closed) {
			// One cut or none: the picked piece is the whole loop.
			if (cuts.length < 2) {
				return [];
			}

			const lo = cuts.filter(x => x <= p).pop()
				?? cuts[ cuts.length - 1 ] - curves.length;

			const hi = cuts.find(x => x > p) ?? cuts[ 0 ] + curves.length;
			// Keep the rest of the loop: from `hi` round to `lo`.
			const keep = span(curves, hi, lo + curves.length, true);

			return keep ? [ keep ] : [];
		}

		let lo = 0;
		let hi = curves.length;

		for (const x of cuts) {
			if (x <= p) {
				lo = x;
			} else {
				hi = x;
				break;
			}
		}

		const out: CurveContour[] = [];
		const before = lo > 0 ? span(curves, 0, lo, false) : null;

		const after = hi < curves.length
			? span(curves, hi, curves.length, false)
			: null;

		if (before) {
			out.push(before);
		}

		if (after) {
			out.push(after);
		}

		return out;
	});
}

/**
 * The contour piece between positions `a` and `b` (curve index + t), wrapping
 * if `wrap`.
 */
function span(
	curves: Curve[],
	a: number,
	b: number,
	wrap: boolean
): CurveContour | null {
	const n = curves.length;
	const out: Curve[] = [];
	let x = a;

	while (x < b - 1e-12) {
		const i = Math.floor(x + 1e-12) % n;
		const base = Math.floor(x + 1e-12);
		const t0 = x - base;
		const end = Math.min(b, base + 1);
		const t1 = end - base;

		if (!wrap && i >= n) {
			break;
		}

		if (t1 - t0 > 1e-12) {
			out.push(subCurve(curves[ i ], t0, t1));
		}

		x = end;
	}

	if (out.length === 0) {
		return null;
	}

	for (let i = 1; i < out.length; i++) {
		out[ i ] = {
			...out[ i ],
			p0: out[ i - 1 ].p3
		};
	}

	return {
		start: out[ 0 ].p0,
		curves: out,
		closed: false
	};
}
