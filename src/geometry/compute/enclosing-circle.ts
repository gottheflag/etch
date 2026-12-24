/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { convexHull } from "./convex-hull.js";
import type { ComputeOptions } from "./options.js";

import type { Points } from "./types.js";
import { dist } from "../../math/vector.js";

/**
 * The smallest circle containing the points or path (Welzl's algorithm,
 * expected linear time).
 */
export function minimumEnclosingCircle(
	input: Points,
	options: ComputeOptions = {}
): { center: Vector; radius: number } | null {
	const pts = convexHull(input, options);

	if (pts.length === 0) {
		return null;
	}

	// Deterministic shuffle (the expected-linear bound needs a random order).
	let seed = 0x9e3779b9;

	for (let i = pts.length - 1; i > 0; i--) {
		seed = (seed * 1664525 + 1013904223) >>> 0;

		const j = seed % (i + 1);

		[ pts[ i ], pts[ j ] ] = [ pts[ j ], pts[ i ] ];
	}

	const eps = 1e-12;

	const inside = (
		c: { center: Vector; radius: number },
		p: Vector
	) => dist(c.center, p) <= c.radius * (1 + eps) + eps;

	const two = (a: Vector, b: Vector) => ({
		center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
		radius: dist(a, b) / 2
	});

	const three = (a: Vector, b: Vector, c: Vector) => {
		const d = 2 * (a.x * (b.y - c.y)
			+ b.x * (c.y - a.y)
			+ c.x * (a.y - b.y));

		if (d === 0) {
			const pairs = [
				two(a, b),
				two(a, c),
				two(b, c)
			].sort((x, y) => y.radius - x.radius);

			return pairs[ 0 ];
		}

		const a2 = a.x * a.x + a.y * a.y;
		const b2 = b.x * b.x + b.y * b.y;
		const c2 = c.x * c.x + c.y * c.y;

		const center = {
			x: (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d,
			y: (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d
		};

		return {
			center,
			radius: Math.max(dist(center, a), dist(center, b), dist(center, c))
		};
	};

	let c = {
		center: pts[ 0 ],
		radius: 0
	};

	for (let i = 1; i < pts.length; i++) {
		if (inside(c, pts[ i ])) {
			continue;
		}

		c = {
			center: pts[ i ],
			radius: 0
		};

		for (let j = 0; j < i; j++) {
			if (inside(c, pts[ j ])) {
				continue;
			}

			c = two(pts[ i ], pts[ j ]);

			for (let k = 0; k < j; k++) {
				if (!inside(c, pts[ k ])) {
					c = three(pts[ i ], pts[ j ], pts[ k ]);
				}
			}
		}
	}

	return {
		center: { ...c.center },
		radius: c.radius
	};
}
