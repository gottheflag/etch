/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Box } from "../types.js";
import { delaunay } from "./delaunay.js";
import type { VoronoiCell } from "./types.js";

/**
 * Voronoi diagram of a point set, each cell clipped to `bounds` (default:
 * the points' bounds with a 10 % margin). Built from the Delaunay
 * triangulation: a cell is its site's box cut by the bisectors with its
 * Delaunay neighbours.
 */
export function voronoi(
	input: readonly Vector[],
	options: { bounds?: Box } = {}
): VoronoiCell[] {
	const { points, triangles } = delaunay(input);

	if (points.length === 0) {
		return [];
	}

	let box = options.bounds;

	if (!box) {
		let x0 = Infinity;
		let y0 = Infinity;
		let x1 = -Infinity;
		let y1 = -Infinity;

		for (const p of points) {
			x0 = Math.min(x0, p.x);
			y0 = Math.min(y0, p.y);
			x1 = Math.max(x1, p.x);
			y1 = Math.max(y1, p.y);
		}

		const m = Math.max(x1 - x0, y1 - y0, 1) * 0.1;

		box = {
			x: x0 - m,
			y: y0 - m,
			width: x1 - x0 + 2 * m,
			height: y1 - y0 + 2 * m
		};
	}

	const neighbors = points.map(() => new Set<number>());

	for (const [ a, b, c ] of triangles) {
		neighbors[ a ].add(b).add(c);
		neighbors[ b ].add(a).add(c);
		neighbors[ c ].add(a).add(b);
	}

	// With fewer than 3 non-collinear points there are no triangles: every pair
	// are neighbours.
	if (triangles.length === 0) {
		points.forEach((_, i) => points.forEach((__, j) => {
			if (i !== j) {
				neighbors[ i ].add(j);
			}
		}));
	}

	const b = box;

	return points.map((p, i) => {
		let poly: Vector[] = [
			{ x: b.x, y: b.y },
			{ x: b.x + b.width, y: b.y },
			{ x: b.x + b.width, y: b.y + b.height },
			{ x: b.x, y: b.y + b.height }
		];

		for (const j of neighbors[ i ]) {
			const q = points[ j ];
			// Keep the half-plane closer to p: (x − m) · (q − p) ≤ 0.
			const mx = (p.x + q.x) / 2;
			const my = (p.y + q.y) / 2;
			const nx = q.x - p.x;
			const ny = q.y - p.y;
			const side = (v: Vector) => (v.x - mx) * nx + (v.y - my) * ny;
			const out: Vector[] = [];

			for (let k = 0; k < poly.length; k++) {
				const a = poly[ k ];
				const c = poly[ (k + 1) % poly.length ];
				const sa = side(a);
				const sc = side(c);

				if (sa <= 0) {
					out.push(a);
				}

				if ((sa < 0 && sc > 0) || (sa > 0 && sc < 0)) {
					const t = sa / (sa - sc);

					out.push({
						x: a.x + (c.x - a.x) * t,
						y: a.y + (c.y - a.y) * t
					});
				}
			}

			poly = out;

			if (poly.length === 0) {
				break;
			}
		}

		return {
			site: i,
			polygon: poly,
			neighbors: [ ...neighbors[ i ] ].sort((x, y) => x - y)
		};
	});
}
