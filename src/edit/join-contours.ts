/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../geometry/convert/make.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { CurveContour } from "../geometry/types.js";
import { reverseContour } from "./reverse.js";

import { dist } from "../math/vector.js";

/**
 * Join two open contours end to end (Illustrator **Join**). The closest pair
 * of end points is joined; if they are within `tolerance` they are merged
 * into one anchor, otherwise a straight segment connects them. When `b` is
 * omitted, the contour's own ends are joined (closing it).
 */
export function joinContours(
	a: CurveContour,
	b?: CurveContour,
	tolerance = 1e-6
): CurveContour {
	if (!b) {
		const curves = [ ...a.curves ];
		const end = curves[ curves.length - 1 ]?.p3 ?? a.start;

		if (curves.length && dist(end, a.start) <= tolerance) {
			curves[ curves.length - 1 ] = {
				...curves[ curves.length - 1 ],
				p3: a.start
			};
		}

		return {
			start: a.start,
			curves: dist(end, a.start) <= tolerance ? curves : fillCurves(a),
			closed: true
		};
	}

	const ends = (c: CurveContour) => [
		c.start,
		c.curves[ c.curves.length - 1 ]?.p3 ?? c.start
	];

	const [ a0, a1 ] = ends(a);
	const [ b0, b1 ] = ends(b);

	const options: Array<[ number, CurveContour, CurveContour ]> = [
		[ dist(a1, b0), a, b ],
		[ dist(a1, b1), a, reverseContour(b) ],
		[ dist(a0, b0), reverseContour(a), b ],
		[ dist(a0, b1), b, a ]
	];

	const [ d, first, second ] = options.sort((x, y) => x[ 0 ] - y[ 0 ])[ 0 ];
	const end = first.curves[ first.curves.length - 1 ]?.p3 ?? first.start;
	const curves = [ ...first.curves ];

	if (d > tolerance) {
		curves.push(lineCurve(end, second.start));
	}

	const rest = second.curves.map((c, i) => (i === 0 && d <= tolerance
		? { ...c, p0: end }
		: c));

	return {
		start: first.start,
		curves: [ ...curves, ...rest ],
		closed: false
	};
}
