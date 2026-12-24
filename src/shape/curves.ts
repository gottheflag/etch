/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { arcCurves as exactArcCurves } from "../geometry/arc/curves.js";
import type { Curve, CurveContour } from "../geometry/types.js";
import type { Vector } from "../types.js";

export const DEG = Math.PI / 180;

/**
 * Exact arc curves (≤ 90° per piece) around `c` from angle `a0` to `a1`
 * (radians).
 */
export function arcCurves(
	c: Vector,
	rx: number,
	ry: number,
	a0: number,
	a1: number
): Curve[] {
	return exactArcCurves({
		center: c,
		rx,
		ry,
		rotation: 0,
		start: a0,
		sweep: a1 - a0
	});
}

export function chain(curves: Curve[], closed: boolean): CurveContour {
	for (let i = 1; i < curves.length; i++) {
		curves[ i ].p0 = curves[ i - 1 ].p3;
	}

	if (closed && curves.length) {
		curves[ curves.length - 1 ].p3 = curves[ 0 ].p0;
	}

	return {
		start: curves[ 0 ]?.p0 ?? { x: 0, y: 0 },
		curves,
		closed
	};
}
