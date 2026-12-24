/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../geometry/convert/make.js";
import type { CurvePath } from "../geometry/types.js";
import { arcCurves, DEG, chain } from "./curves.js";

/**
 * Circular (or elliptical) arc from `startAngle` to `endAngle` degrees
 * (clockwise on screen). With `pie: true` the arc is closed through the centre.
 */
export function arcPath(
	cx: number,
	cy: number,
	rx: number,
	ry: number,
	startAngle: number,
	endAngle: number,
	pie = false
): CurvePath {
	const curves = arcCurves(
		{ x: cx, y: cy },
		rx,
		ry,
		startAngle * DEG,
		endAngle * DEG
	);

	if (pie) {
		const c = {
			x: cx,
			y: cy
		};

		curves.push(
			lineCurve(curves[ curves.length - 1 ].p3, c),
			lineCurve(c, curves[ 0 ].p0)
		);
	}

	return [ chain(curves, pie) ];
}
