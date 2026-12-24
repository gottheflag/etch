/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { convexHull } from "./convex-hull.js";
import type { ComputeOptions } from "./options.js";

import type { Points, OrientedBox } from "./types.js";
import { dist } from "../../math/vector.js";

/**
 * The smallest-area rectangle containing the points or path, at any angle
 * (rotating calipers over the convex hull; one side always lies on a hull
 * edge).
 */
export function orientedBoundingBox(
	input: Points,
	options: ComputeOptions = {}
): OrientedBox | null {
	const hull = convexHull(input, options);

	if (hull.length === 0) {
		return null;
	}

	let best: OrientedBox | null = null;
	let bestArea = Infinity;
	const n = hull.length;

	for (let i = 0; i < Math.max(1, n); i++) {
		const a = hull[ i ];
		const b = hull[ (i + 1) % n ];
		const l = dist(a, b);
		const ux = l > 0 ? (b.x - a.x) / l : 1;
		const uy = l > 0 ? (b.y - a.y) / l : 0;
		let u0 = Infinity;
		let u1 = -Infinity;
		let v0 = Infinity;
		let v1 = -Infinity;

		for (const p of hull) {
			const u = p.x * ux + p.y * uy;
			const v = -p.x * uy + p.y * ux;

			u0 = Math.min(u0, u);
			u1 = Math.max(u1, u);
			v0 = Math.min(v0, v);
			v1 = Math.max(v1, v);
		}

		const area = (u1 - u0) * (v1 - v0);

		if (area < bestArea - 1e-12 * Math.abs(area)) {
			bestArea = area;

			const at = (u: number, v: number): Vector => ({
				x: u * ux - v * uy,
				y: u * uy + v * ux
			});

			best = {
				center: at(
					(u0 + u1) / 2,
					(v0 + v1) / 2
				),
				width: u1 - u0,
				height: v1 - v0,
				rotation: Math.atan2(
					uy,
					ux
				),
				corners: [ at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1) ]
			};
		}
	}

	return best;
}
