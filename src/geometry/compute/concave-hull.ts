/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { delaunay } from "./delaunay.js";

import { dist } from "../../math/vector.js";

/**
 * A concave hull (alpha shape) of a point set: the union of the Delaunay
 * triangles whose edges are all at most `maxEdge` long, returned as
 * boundary polygons (outer boundaries and holes). The default `maxEdge` is
 * three times the median Delaunay edge.
 */
export function concaveHull(
	input: readonly Vector[],
	options: { maxEdge?: number } = {}
): Vector[][] {
	const { points, triangles } = delaunay(input);

	if (triangles.length === 0) {
		return [];
	}

	const lengths: number[] = [];

	for (const [ a, b, c ] of triangles) {
		lengths.push(
			dist(points[ a ], points[ b ]),
			dist(points[ b ], points[ c ]),
			dist(points[ c ], points[ a ])
		);
	}

	lengths.sort((x, y) => x - y);

	const max = options.maxEdge
		?? lengths[ Math.floor(lengths.length / 2) ] * 3;
	const kept = triangles.filter(([ a, b, c ]) => dist(points[ a ], points[ b ]) <= max
		&& dist(points[ b ], points[ c ]) <= max
		&& dist(points[ c ], points[ a ]) <= max);

	// Boundary: directed edges not matched by their reverse.
	const edges = new Map<string, [ number, number ]>();

	for (const [ a, b, c ] of kept) {
		for (const [ u, v ] of [ [ a, b ], [ b, c ], [ c, a ] ] as const) {
			const rev = `${v},${u}`;

			if (edges.has(rev)) {
				edges.delete(rev);
			} else {
				edges.set(`${u},${v}`, [ u, v ]);
			}
		}
	}

	// Link into loops; at a pinch vertex (several outgoing edges) take the
	// first unused one.
	const out = new Map<number, number[]>();

	for (const [ u, v ] of edges.values()) {
		const l = out.get(u);

		if (l) {
			l.push(v);
		} else {
			out.set(u, [ v ]);
		}
	}

	const loops: Vector[][] = [];

	for (const [ u0 ] of edges.values()) {
		if (!out.get(u0)?.length) {
			continue;
		}

		const loop: Vector[] = [];
		let u = u0;

		for (let guard = 0; guard <= edges.size; guard++) {
			const list = out.get(u);

			if (!list || list.length === 0) {
				break;
			}

			const v = list.shift()!;

			loop.push(points[ u ]);
			u = v;

			if (u === u0) {
				break;
			}
		}

		if (loop.length >= 3) {
			loops.push(loop);
		}
	}

	return loops;
}
