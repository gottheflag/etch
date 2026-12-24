/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { cubicCurve, lineCurve } from "../../geometry/convert/make.js";
import type { Curve, CurveContour } from "../../geometry/types.js";
import type { Vector } from "../../types.js";

/** A contour of straight lines through `points`. */
export function cornerContour(
	points: readonly Vector[],
	closed: boolean
): CurveContour {
	const curves: Curve[] = [];
	const n = points.length;
	const last = closed ? n : n - 1;

	for (let i = 0; i < last; i++) {
		curves.push(lineCurve(points[ i ], points[ (i + 1) % n ]));
	}

	return {
		start: points[ 0 ],
		closed,
		curves
	};
}

/**
 * A smooth contour through `points` (uniform Catmull–Rom spline as cubics),
 * with the end points as their own neighbours on open contours.
 */
export function smoothContour(
	points: readonly Vector[],
	closed: boolean
): CurveContour {
	const n = points.length;
	const curves: Curve[] = [];
	const last = closed ? n : n - 1;

	const at = (i: number) => closed
		? points[ (i + n) % n ]
		: points[ Math.max(0, Math.min(n - 1, i)) ];

	for (let i = 0; i < last; i++) {
		const p0 = at(i - 1);
		const p1 = at(i);
		const p2 = at(i + 1);
		const p3 = at(i + 2);

		curves.push(cubicCurve(
			p1,
			{
				x: p1.x + (p2.x - p0.x) / 6,
				y: p1.y + (p2.y - p0.y) / 6
			},
			{
				x: p2.x - (p3.x - p1.x) / 6,
				y: p2.y - (p3.y - p1.y) / 6
			},
			p2
		));
	}

	return {
		start: points[ 0 ],
		closed,
		curves
	};
}
