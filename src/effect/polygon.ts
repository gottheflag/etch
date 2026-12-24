/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../geometry/convert/make.js";
import type { Box, CurvePath } from "../geometry/types.js";
import type { Vector } from "../types.js";

/** A closed polygon as a path of straight lines. */
export function polygonCurves(points: readonly Vector[]): CurvePath {
	const n = points.length;

	return [
		{
			start: points[ 0 ],
			closed: true,
			curves: points.map((p, i) => lineCurve(p, points[ (i + 1) % n ]))
		}
	];
}

/** Twice the signed area of a polygon (positive: clockwise on screen). */
export function polygonArea2(points: readonly Vector[]): number {
	let s = 0;

	for (let i = 0; i < points.length; i++) {
		const a = points[ i ];
		const b = points[ (i + 1) % points.length ];

		s += a.x * b.y - b.x * a.y;
	}

	return s;
}

/** Area centroid of a simple polygon (its vertex mean when degenerate). */
export function polygonCentroid(points: readonly Vector[]): Vector {
	let cx = 0;
	let cy = 0;

	const a2 = polygonArea2(points);

	if (Math.abs(a2) < 1e-12) {
		for (const p of points) {
			cx += p.x;
			cy += p.y;
		}

		return {
			x: cx / points.length,
			y: cy / points.length
		};
	}

	for (let i = 0; i < points.length; i++) {
		const a = points[ i ];
		const b = points[ (i + 1) % points.length ];
		const k = a.x * b.y - b.x * a.y;

		cx += (a.x + b.x) * k;
		cy += (a.y + b.y) * k;
	}

	return {
		x: cx / (3 * a2),
		y: cy / (3 * a2)
	};
}

/**
 * Shrink a convex polygon by moving every edge `d` inwards (the
 * intersection of the moved half-planes, so short edges may vanish).
 * `null` when nothing is left.
 */
export function insetConvex(
	points: readonly Vector[],
	d: number
): Vector[] | null {
	if (d <= 0) {
		return points.slice();
	}

	const n = points.length;
	const sign = polygonArea2(points) > 0 ? 1 : -1;
	let poly: Vector[] = points.slice();

	for (let i = 0; i < n && poly.length >= 3; i++) {
		const a = points[ i ];
		const b = points[ (i + 1) % n ];
		const len = Math.hypot(b.x - a.x, b.y - a.y);

		if (len < 1e-12) {
			continue;
		}

		// Inward unit normal (left of the edge for a positive polygon).
		const nx = (-(b.y - a.y) / len) * sign;
		const ny = ((b.x - a.x) / len) * sign;
		const limit = a.x * nx + a.y * ny + d;
		const side = (p: Vector) => p.x * nx + p.y * ny - limit;
		const next: Vector[] = [];

		for (let k = 0; k < poly.length; k++) {
			const p = poly[ k ];
			const q = poly[ (k + 1) % poly.length ];
			const sp = side(p);
			const sq = side(q);

			if (sp >= 0) {
				next.push(p);
			}

			if ((sp >= 0) !== (sq >= 0)) {
				const t = sp / (sp - sq);

				next.push({
					x: p.x + (q.x - p.x) * t,
					y: p.y + (q.y - p.y) * t
				});
			}
		}

		poly = next;
	}

	return poly.length >= 3 && Math.abs(polygonArea2(poly)) > 1e-12
		? poly
		: null;
}

/** The four corners of a box, grown by `margin` on every side. */
export function boxCorners(box: Box, margin = 0): Vector[] {
	const x0 = box.x - margin;
	const y0 = box.y - margin;
	const x1 = box.x + box.width + margin;
	const y1 = box.y + box.height + margin;

	return [
		{ x: x0, y: y0 },
		{ x: x1, y: y0 },
		{ x: x1, y: y1 },
		{ x: x0, y: y1 }
	];
}

/** Whether two boxes overlap (touching counts). */
export function boxesOverlap(a: Box, b: Box): boolean {
	return a.x <= b.x + b.width
		&& b.x <= a.x + a.width
		&& a.y <= b.y + b.height
		&& b.y <= a.y + a.height;
}
