/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../../geometry/convert/make.js";
import { tangentAt } from "../../geometry/curve/evaluate.js";
import type { CurveContour, Curve } from "../../geometry/types.js";
import type { Vector } from "../../types.js";

/**
 * Normal to the left of `t` in screen coordinates (y down): `(t.y, −t.x)`.
 * "Left" and "right" in this module always mean as seen on screen when
 * travelling along the path.
 */
export const left = (t: Vector): Vector => ({ x: t.y, y: -t.x });

export function polygon(points: Vector[]): CurveContour {
	return {
		start: { ...points[ 0 ] },
		curves: points.map((p, i) => lineCurve(
			p,
			points[ (i + 1) % points.length ]
		)),
		closed: true
	};
}

export function close(curves: Curve[]): CurveContour {
	for (let i = 1; i < curves.length; i++) {
		curves[ i ] = {
			...curves[ i ],
			p0: curves[ i - 1 ].p3
		};
	}

	curves[ curves.length - 1 ] = {
		...curves[ curves.length - 1 ],
		p3: curves[ 0 ].p0
	};

	return {
		start: curves[ 0 ].p0,
		curves,
		closed: true
	};
}

export function dotT(c: Curve, a: number, b: number): number {
	const u = tangentAt(c, a);
	const v = tangentAt(c, b);

	return u.x * v.x + u.y * v.y;
}
