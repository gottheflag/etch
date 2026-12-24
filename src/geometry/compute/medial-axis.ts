/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { toCurvePath } from "../convert/to-curve-path.js";
import { WindingIndex } from "../measure/winding.js";
import { nearestPoint } from "../measure/nearest.js";
import type { PathInput } from "../types.js";
import { delaunay } from "./delaunay.js";
import { defaultTolerance, polylines } from "./polylines.js";
import type { ComputeOptions } from "./options.js";
import type { MedialAxis } from "./types.js";
import { dist } from "../../math/vector.js";

/**
 * Medial axis (skeleton) of a filled path: centres of maximal inscribed
 * circles, approximated from the Voronoi diagram of boundary samples spaced
 * `spacing` apart. Branches shorter than `prune` (default: 2 × spacing) are
 * removed, which drops the noise every sampled boundary produces.
 */
export function medialAxis(
	input: PathInput,
	options: ComputeOptions & { spacing?: number; prune?: number } = {}
): MedialAxis {
	const path = toCurvePath(input);
	const tol = options.tolerance ?? defaultTolerance(path);
	const polys = polylines(path, tol).filter(c => c.closed);
	let perimeter = 0;

	for (const c of polys) {
		for (let i = 0; i < c.points.length; i++) {
			perimeter += dist(
				c.points[ i ],
				c.points[ (i + 1) % c.points.length ]
			);
		}
	}

	const spacing = options.spacing ?? perimeter / 400;
	const samples: Vector[] = [];

	for (const c of polys) {
		for (let i = 0; i < c.points.length; i++) {
			const a = c.points[ i ];
			const b = c.points[ (i + 1) % c.points.length ];
			const n = Math.max(1, Math.ceil(dist(a, b) / spacing));

			for (let k = 0; k < n; k++) {
				samples.push({
					x: a.x + ((b.x - a.x) * k) / n,
					y: a.y + ((b.y - a.y) * k) / n
				});
			}
		}
	}

	const { points, triangles } = delaunay(samples);
	const index = new WindingIndex(path);

	const centres = triangles.map(([ a, b, c ]) => circumcenter(
		points[ a ],
		points[ b ],
		points[ c ]
	));

	const keep = centres.map(p => p !== null && index.winding(p) !== 0);
	const vertexOf = new Map<number, number>();
	const vertices: MedialAxis[ "vertices" ] = [];

	const vid = (t: number) => {
		let v = vertexOf.get(t);

		if (v === undefined) {
			v = vertices.length;
			vertexOf.set(t, v);

			const p = centres[ t ]!;

			vertices.push({
				point: p,
				radius: nearestPoint(path, p)?.distance ?? 0
			});
		}

		return v;
	};

	const byEdge = new Map<string, number[]>();

	triangles.forEach(([ a, b, c ], t) => {
		for (const [ u, v ] of [ [ a, b ], [ b, c ], [ c, a ] ] as const) {
			const key = u < v ? `${u},${v}` : `${v},${u}`;
			const l = byEdge.get(key);

			if (l) {
				l.push(t);
			} else {
				byEdge.set(key, [ t ]);
			}
		}
	});

	let edges: Array<[ number, number ]> = [];

	for (const list of byEdge.values()) {
		if (list.length === 2 && keep[ list[ 0 ] ] && keep[ list[ 1 ] ]) {
			edges.push([ vid(list[ 0 ]), vid(list[ 1 ]) ]);
		}
	}

	// Prune short branches (leaf chains shorter than `prune`).
	const prune = options.prune ?? spacing * 2;

	for (let pass = 0; pass < 8; pass++) {
		const deg = new Map<number, number[]>();

		edges.forEach(([ a, b ], i) => {
			(deg.get(a) ?? deg.set(a, []).get(a)!).push(i);
			(deg.get(b) ?? deg.set(b, []).get(b)!).push(i);
		});

		const drop = new Set<number>();

		for (const [ v, list ] of deg) {
			if (list.length !== 1) {
				continue;
			}

			// Walk from the leaf to the first junction.
			let cur = v;
			let e = list[ 0 ];
			let length = 0;
			const chain: number[] = [];

			while (true) {
				chain.push(e);

				const [ a, b ] = edges[ e ];
				const next = a === cur ? b : a;

				length += dist(vertices[ cur ].point, vertices[ next ].point);

				const nl = deg.get(next)!;

				if (nl.length !== 2 || length > prune) {
					cur = next;
					break;
				}

				e = nl[ 0 ] === e ? nl[ 1 ] : nl[ 0 ];
				cur = next;
			}

			if (length <= prune && (deg.get(cur)?.length ?? 0) > 2) {
				chain.forEach(i => drop.add(i));
			}
		}

		if (drop.size === 0) {
			break;
		}

		edges = edges.filter((_, i) => !drop.has(i));
	}

	// Renumber the vertices still used.
	const used = new Map<number, number>();
	const outV: MedialAxis[ "vertices" ] = [];

	const map = (v: number) => {
		let k = used.get(v);

		if (k === undefined) {
			k = outV.length;
			used.set(v, k);
			outV.push(vertices[ v ]);
		}

		return k;
	};

	return {
		vertices: outV,
		edges: edges.map(([ a, b ]) => [ map(a), map(b) ])
	};
}

function circumcenter(a: Vector, b: Vector, c: Vector): Vector | null {
	const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));

	if (d === 0) {
		return null;
	}

	const a2 = a.x * a.x + a.y * a.y;
	const b2 = b.x * b.x + b.y * b.y;
	const c2 = c.x * c.x + c.y * c.y;

	return {
		x: (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d,
		y: (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d
	};
}
