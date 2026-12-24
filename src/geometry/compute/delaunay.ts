/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { orient2d, incircle } from "../../math/predicates.js";
import type { Vector } from "../../types.js";
import type { Triangulation } from "./types.js";

/**
 * Delaunay triangulation of a point set (Bowyer–Watson with exact
 * in-circle tests). Duplicate points are merged (the first one is kept);
 * collinear input gives no triangles.
 */
export function delaunay(input: readonly Vector[]): Triangulation {
	const points: Vector[] = [];
	const seen = new Map<string, number>();

	for (const p of input) {
		const key = `${p.x},${p.y}`;

		if (!seen.has(key)) {
			seen.set(key, points.length);
			points.push({ x: p.x, y: p.y });
		}
	}

	const n = points.length;

	if (n < 3) {
		return {
			points,
			triangles: []
		};
	}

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

	const size = Math.max(x1 - x0, y1 - y0, 1e-9);
	const cx = (x0 + x1) / 2;
	const cy = (y0 + y1) / 2;
	// Super triangle far outside (the predicates are exact, so its size costs
	// no precision).
	const R = 1e5 * size;

	const all = [
		...points,
		{ x: cx - 2 * R, y: cy - R },
		{ x: cx + 2 * R, y: cy - R },
		{ x: cx, y: cy + 2 * R }
	];

	// Triangles: vertices v (orient2d > 0) and neighbours nb, nb[i] across edge
	// (v[i], v[i+1]).
	const V: number[] = [];
	const NB: number[] = [];
	const alive: boolean[] = [];

	const add = (a: number, b: number, c: number) => {
		const t = alive.length;

		V.push(a, b, c);
		NB.push(-1, -1, -1);
		alive.push(true);

		return t;
	};

	let last = orient2d(all[ n ], all[ n + 1 ], all[ n + 2 ]) > 0
		? add(n, n + 1, n + 2)
		: add(n, n + 2, n + 1);

	const locate = (p: Vector) => {
		let t = last;

		for (let guard = 0; guard < 4 * alive.length + 16; guard++) {
			let moved = false;

			for (let e = 0; e < 3; e++) {
				const a = all[ V[ 3 * t + e ] ];
				const b = all[ V[ 3 * t + ((e + 1) % 3) ] ];

				if (orient2d(a, b, p) < 0 && NB[ 3 * t + e ] >= 0) {
					t = NB[ 3 * t + e ];
					moved = true;
					break;
				}
			}

			if (!moved) {
				return t;
			}
		}

		// The walk can only fail on broken input; fall back to a scan.
		for (let k = 0; k < alive.length; k++) {
			if (alive[ k ]
				&& [ 0, 1, 2 ].every(e => orient2d(
					all[ V[ 3 * k + e ] ],
					all[ V[ 3 * k + ((e + 1) % 3) ] ],
					p
				) >= 0)) {
				return k;
			}
		}

		return t;
	};

	// Insert along x (consecutive points are near each other, so walks are
	// short).
	const order = points.map((_, i) => i).sort((a, b) => points[ a ].x - points[ b ].x
		|| points[ a ].y - points[ b ].y);

	for (const i of order) {
		const p = all[ i ];
		const start = locate(p);
		// Cavity: triangles whose circumcircle holds p, grown from the one
		// containing it.
		const bad = new Set<number>([ start ]);
		const stack = [ start ];

		while (stack.length) {
			const t = stack.pop()!;

			for (let e = 0; e < 3; e++) {
				const o = NB[ 3 * t + e ];

				if (o < 0 || bad.has(o)) {
					continue;
				}

				if (incircle(
					all[ V[ 3 * o ] ],
					all[ V[ 3 * o + 1 ] ],
					all[ V[ 3 * o + 2 ] ],
					p
				) > 0) {
					bad.add(o);
					stack.push(o);
				}
			}
		}

		const byStart = new Map<number, number>();
		const byEnd = new Map<number, number>();
		const created: number[] = [];

		for (const t of bad) {
			alive[ t ] = false;

			for (let e = 0; e < 3; e++) {
				const o = NB[ 3 * t + e ];

				if (o >= 0 && bad.has(o)) {
					continue;
				}

				const a = V[ 3 * t + e ];
				const b = V[ 3 * t + ((e + 1) % 3) ];
				const k = add(a, b, i);

				NB[ 3 * k ] = o;

				if (o >= 0) {
					for (let f = 0; f < 3; f++) {
						if (NB[ 3 * o + f ] === t) {
							NB[ 3 * o + f ] = k;
						}
					}
				}

				byStart.set(a, k);
				byEnd.set(b, k);
				created.push(k);
			}
		}

		for (const k of created) {
			NB[ 3 * k + 1 ] = byStart.get(V[ 3 * k + 1 ]) ?? -1;
			NB[ 3 * k + 2 ] = byEnd.get(V[ 3 * k ]) ?? -1;
		}

		last = created[ 0 ] ?? last;
	}

	const triangles: Array<[ number, number, number ]> = [];

	for (let t = 0; t < alive.length; t++) {
		if (!alive[ t ]) {
			continue;
		}

		const a = V[ 3 * t ];
		const b = V[ 3 * t + 1 ];
		const c = V[ 3 * t + 2 ];

		// orient2d > 0 is the positive orientation of area() (clockwise on
		// screen).
		if (a < n && b < n && c < n) {
			triangles.push([ a, b, c ]);
		}
	}

	return {
		points,
		triangles
	};
}
