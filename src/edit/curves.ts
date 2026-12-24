/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Curve, CurveContour } from "../geometry/types.js";

import { addScaled, sub } from "../math/vector.js";

/**
 * A cubic with the same trace as `c` but free handles (lines and arcs become
 * plain cubics).
 */
export function asCubic(c: Curve): Curve {
	if (c.line) {
		return {
			p0: c.p0,
			p1: addScaled(c.p0, sub(c.p3, c.p0), 1 / 3),
			p2: addScaled(c.p0, sub(c.p3, c.p0), 2 / 3),
			p3: c.p3
		};
	}

	return {
		p0: c.p0,
		p1: c.p1,
		p2: c.p2,
		p3: c.p3
	};
}

export function append(a: CurveContour, b: CurveContour): CurveContour {
	const end = a.curves[ a.curves.length - 1 ].p3;
	const rest = b.curves.map((s, i) => (i === 0 ? { ...s, p0: end } : s));

	return {
		start: a.start,
		curves: [ ...a.curves, ...rest ],
		closed: false
	};
}
