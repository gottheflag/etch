/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { fillCurves } from "../geometry/measure/fill-curves.js";
import { curveLength, curveParamAtLength } from "../geometry/curve/length.js";
import { tangentAt, pointAt } from "../geometry/curve/evaluate.js";
import { curveBounds } from "../geometry/curve/bounds.js";
import type { CurveContour, CurvePath } from "../geometry/types.js";
import type { Vector } from "../types.js";

import { addScaled } from "../math/vector.js";

/**
 * Position, tangent and normal along a subpath, by fraction of its length
 * (extrapolated beyond the ends).
 */
export function frameAlong(
	contour: CurveContour
): (at: number) => { p: Vector; t: Vector } {
	const curves = contour.closed ? fillCurves(contour) : contour.curves;
	const lengths = curves.map(s => curveLength(s));
	const total = lengths.reduce((a, b) => a + b, 0);

	return at => {
		const closed = contour.closed;
		let d = at * total;

		if (closed) {
			d = ((d % total) + total) % total;
		}

		if (!closed && d < 0) {
			const t = tangentAt(curves[ 0 ], 0);

			return {
				p: addScaled(curves[ 0 ].p0, t, d),
				t
			};
		}

		if (!closed && d > total) {
			const last = curves[ curves.length - 1 ];
			const t = tangentAt(last, 1);

			return {
				p: addScaled(last.p3, t, d - total),
				t
			};
		}

		let i = 0;

		while (i < curves.length - 1 && d > lengths[ i ]) {
			d -= lengths[ i ];
			i++;
		}

		const u = curveParamAtLength(curves[ i ], d);

		return {
			p: pointAt(curves[ i ], u),
			t: tangentAt(curves[ i ], u)
		};
	};
}

export function boundsOf(
	path: CurvePath
): { x: number; y: number; width: number; height: number } | null {
	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -Infinity;
	let y1 = -Infinity;

	for (const c of path) {
		for (const s of c.curves) {
			const b = curveBounds(s);

			x0 = Math.min(x0, b.x);
			y0 = Math.min(y0, b.y);
			x1 = Math.max(x1, b.x + b.width);
			y1 = Math.max(y1, b.y + b.height);
		}
	}

	return x0 <= x1 ? { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } : null;
}
