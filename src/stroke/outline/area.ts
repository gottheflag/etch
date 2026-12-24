/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Cubic } from "../../math/bezier/types.js";
import type { Vector } from "../../types.js";
import { cross } from "../../math/vector.js";

/** Shoelace area of a contour, using the cubic's exact area formula. */
export function signedArea(start: Vector, segs: Cubic[]): number {
	let a = 0;

	for (const c of segs) {
		const { p0, p1, p2, p3 } = c;

		// Exact signed area contribution of a cubic Bézier (Green's theorem),
		// times 2.
		a += (
			6 * cross(p0, p1) + 3 * cross(p0, p2) + cross(p0, p3) +
			3 * cross(p1, p2) + 3 * cross(p1, p3) + 6 * cross(p2, p3)
		) / 10;
	}

	return a / 2;
}
