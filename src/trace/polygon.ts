/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../types.js";

/**
 * Signed area of a polygon, positive when clockwise on screen (like `area()`).
 */
export function polygonArea(p: readonly Vector[]): number {
	let a = 0;

	for (let i = 0; i < p.length; i++) {
		const q = p[ i ];
		const r = p[ (i + 1) % p.length ];

		a += q.x * r.y - r.x * q.y;
	}

	return a / 2;
}

/** Whether a point is inside a polygon (even–odd). */
export function inPolygon(poly: readonly Vector[], p: Vector): boolean {
	let inside = false;

	for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
		const a = poly[ i ];
		const b = poly[ j ];

		if ((a.y > p.y) !== (b.y > p.y)
			&& p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
			inside = !inside;
		}
	}

	return inside;
}
