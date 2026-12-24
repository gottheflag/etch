/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../types.js";

/**
 * Point of a quadratic Bézier at `t` (0…1):
 * `B(t) = (1 − t)²·P₀ + 2(1 − t)t·P₁ + t²·P₂`.
 */
export function quadAt(p0: Vector, p1: Vector, p2: Vector, t: number): Vector {
	const mt = 1 - t;

	// Bernstein weights of the three points.
	const a = mt * mt;
	const b = 2 * mt * t;
	const c = t * t;

	return {
		x: (a * p0.x) + (b * p1.x) + (c * p2.x),
		y: (a * p0.y) + (b * p1.y) + (c * p2.y)
	};
}
