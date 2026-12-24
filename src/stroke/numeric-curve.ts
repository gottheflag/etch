/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../types.js";
import type { ParametricCurve } from "./types.js";
import { len, scale, sub, unit } from "../math/vector.js";

/**
 * Numerically-differentiated parametric curve from a point function.
 * Used for evolutes, whose analytic derivative is not needed elsewhere.
 */
export function numericCurve(
	point: (t: number) => Vector,
	a: number,
	b: number
): ParametricCurve {
	const h = Math.max(1e-7, (b - a) * 1e-5);

	const d1 = (t: number): Vector => {
		const lo = Math.max(a, t - h);
		const hi = Math.min(b, t + h);

		return scale(sub(point(hi), point(lo)), 1 / (hi - lo));
	};

	return {
		at: point,
		d1,
		tangent(t, side) {
			const d = d1(t);

			if (len(d) > 1e-12) {
				return unit(d);
			}

			// One-sided difference across a stationary point.
			const step = (b - a) * 1e-3 * (side === "after" ? 1 : -1);
			const q = sub(point(Math.min(b, Math.max(a, t + step))), point(t));

			return len(q) > 0
				? unit(side === "after" ? q : scale(q, -1))
				: null;
		}
	};
}
