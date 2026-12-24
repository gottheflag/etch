/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { orient2d, incircle } from "../../math/predicates.js";
import type { Vector } from "../../types.js";
import { toCurvePath } from "../convert/to-curve-path.js";
import { WindingIndex } from "../measure/winding.js";
import type { PathInput } from "../types.js";
import type { Triangulation } from "./types.js";
import { polylines } from "./polylines.js";
import type { ComputeOptions } from "./options.js";
import { dist } from "../../math/vector.js";

/**
 * Triangulate the filled region of a path, holes and several parts
 * included (curves are flattened within `tolerance`). Ear clipping with
 * hole bridges, then edge flips to make the triangulation Delaunay where
 * the outline allows (constrained Delaunay): no slivers where avoidable.
 */
export function triangulate(
	input: PathInput,
	options: ComputeOptions & { fillRule?: "nonzero" | "evenodd" } = {}
): Triangulation {
	// Regions: outer contours with their holes. Contours are assumed not to
	// cross (pass the result of removeOverlaps for arbitrary paths).
	const polys = polylines(
		input,
		options.tolerance
	).filter(c => c.points.length >= 3).map(c => c.points);

	const signed = (p: Vector[]) => {
		let a = 0;

		for (let i = 0; i < p.length; i++) {
			const q = p[ i ];
			const r = p[ (i + 1) % p.length ];

			a += q.x * r.y - r.x * q.y;
		}

		return a / 2;
	};

	const index = new WindingIndex(toCurvePath(input));

	const filled = (p: Vector) => {
		const w = index.winding(p);

		return options.fillRule === "evenodd" ? (w & 1) === 1 : w !== 0;
	};

	// A contour is an outer boundary if the fill is just inside it.
	const inner = (poly: Vector[]) => {
		const a = poly[ 0 ];
		const b = poly[ 1 ];

		const m = {
			x: (a.x + b.x) / 2,
			y: (a.y + b.y) / 2
		};

		const l = dist(a, b) || 1;
		const s = signed(poly) > 0 ? 1 : -1;

		// The inside of a positive polygon is on the (−dy, dx) side of each
		// edge.
		const n = {
			x: (-(b.y - a.y) / l) * s,
			y: ((b.x - a.x) / l) * s
		};

		const e = Math.max(l * 1e-6, 1e-9);

		return filled({ x: m.x + n.x * e, y: m.y + n.y * e });
	};

	const outers: Vector[][] = [];
	const holes: Vector[][] = [];

	for (const p of polys) {
		(inner(p) ? outers : holes).push(signed(p) > 0
			? p
			: p.slice().reverse());
	}

	const points: Vector[] = [];
	const triangles: Array<[ number, number, number ]> = [];
	const constraint = new Set<string>();

	for (const outer of outers) {
		const mine = holes.filter(h => containsPoly(outer, h[ 0 ])
			&& !outers.some(o => o !== outer
				&& containsPoly(o, h[ 0 ])
				&& Math.abs(signed(o)) < Math.abs(signed(outer))));

		const base = points.length;
		const ring = bridgeHoles(outer, mine.map(h => h.slice().reverse()));

		const ids = ring.map(p => {
			const k = points.findIndex(q => q.x === p.x && q.y === p.y);

			if (k >= base) {
				return k;
			}

			points.push({ ...p });

			return points.length - 1;
		});

		for (let i = 0; i < ring.length; i++) {
			const a = ids[ i ];
			const b = ids[ (i + 1) % ids.length ];

			constraint.add(a < b ? `${a},${b}` : `${b},${a}`);
		}

		earClip(ids, points, triangles);
	}

	flipToDelaunay(points, triangles, constraint);

	return {
		points,
		triangles
	};
}

function containsPoly(poly: Vector[], p: Vector): boolean {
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

/**
 * Join holes into the outer ring with zero-width bridges (rightmost hole vertex
 * first).
 */
function bridgeHoles(outer: Vector[], holes: Vector[][]): Vector[] {
	let ring = outer.slice();

	const sorted = holes.map(h => {
		let k = 0;

		h.forEach((p, i) => {
			if (p.x > h[ k ].x) {
				k = i;
			}
		});

		return {
			h,
			k
		};
	}).sort((a, b) => b.h[ b.k ].x - a.h[ a.k ].x);

	for (const { h, k } of sorted) {
		const m = h[ k ];
		// Closest ring vertex visible from m (no ring edge crosses the bridge).
		let best = -1;
		let bestD = Infinity;

		for (let i = 0; i < ring.length; i++) {
			const d = dist(ring[ i ], m);

			if (d >= bestD) {
				continue;
			}

			let blocked = false;

			for (let j = 0; j < ring.length && !blocked; j++) {
				const a = ring[ j ];
				const b = ring[ (j + 1) % ring.length ];

				if (j === i || (j + 1) % ring.length === i) {
					continue;
				}

				blocked = segmentsCross(m, ring[ i ], a, b);
			}

			for (let j = 0; j < h.length && !blocked; j++) {
				const a = h[ j ];
				const b = h[ (j + 1) % h.length ];

				if (j === k || (j + 1) % h.length === k) {
					continue;
				}

				blocked = segmentsCross(m, ring[ i ], a, b);
			}

			if (!blocked) {
				best = i;
				bestD = d;
			}
		}

		if (best < 0) {
			continue;
		}

		const loop = [ ...h.slice(k), ...h.slice(0, k + 1) ];

		ring = [
			...ring.slice(0, best + 1),
			...loop,
			{ ...ring[ best ] },
			...ring.slice(best + 1)
		];
	}

	return ring;
}

function segmentsCross(p: Vector, q: Vector, a: Vector, b: Vector): boolean {
	const o1 = orient2d(p, q, a);
	const o2 = orient2d(p, q, b);
	const o3 = orient2d(a, b, p);
	const o4 = orient2d(a, b, q);

	return o1 * o2 < 0 && o3 * o4 < 0;
}

/**
 * Ear clipping of a simple (possibly bridged) ring of point ids, positive
 * orientation.
 */
function earClip(
	ring: number[],
	points: Vector[],
	out: Array<[ number, number, number ]>
): void {
	const ids = ring.slice();

	// The ring has the positive orientation of area() (orient2d > 0): convex
	// corners turn that way.
	const convex = (a: number, b: number, c: number) => orient2d(
		points[ a ],
		points[ b ],
		points[ c ]
	) > 0;

	const inTri = (
		p: Vector,
		a: Vector,
		b: Vector,
		c: Vector
	) => orient2d(a, b, p) >= 0
		&& orient2d(b, c, p) >= 0
		&& orient2d(c, a, p) >= 0;

	let guard = 0;

	while (ids.length > 3 && guard++ < 100000) {
		let clipped = false;

		for (let i = 0; i < ids.length; i++) {
			const a = ids[ (i + ids.length - 1) % ids.length ];
			const b = ids[ i ];
			const c = ids[ (i + 1) % ids.length ];

			if (!convex(a, b, c)) {
				continue;
			}

			const A = points[ a ];
			const B = points[ b ];
			const C = points[ c ];
			let empty = true;

			for (const j of ids) {
				if (j === a || j === b || j === c) {
					continue;
				}

				const P = points[ j ];

				if ((P.x === A.x && P.y === A.y)
					|| (P.x === B.x && P.y === B.y)
					|| (P.x === C.x && P.y === C.y)) {
					continue;
				}

				if (inTri(P, A, B, C)) {
					empty = false;
					break;
				}
			}

			if (!empty) {
				continue;
			}

			out.push([ a, b, c ]);
			ids.splice(i, 1);
			clipped = true;
			break;
		}

		if (!clipped) {
			// Degenerate remainder (collinear runs): drop a vertex with zero
			// area.
			const k = ids.findIndex((b, i) => orient2d(
				points[ ids[ (i + ids.length - 1) % ids.length ] ],
				points[ b ],
				points[ ids[ (i + 1) % ids.length ] ]
			) === 0);

			if (k < 0) {
				break;
			}

			ids.splice(k, 1);
		}
	}

	if (ids.length === 3
		&& orient2d(
			points[ ids[ 0 ] ],
			points[ ids[ 1 ] ],
			points[ ids[ 2 ] ]
		) > 0) {
		out.push([ ids[ 0 ], ids[ 1 ], ids[ 2 ] ]);
	}
}

/** Flip non-constraint edges until every triangle pair is locally Delaunay. */
function flipToDelaunay(
	points: Vector[],
	tris: Array<[ number, number, number ]>,
	constraint: Set<string>
): void {
	for (let pass = 0; pass < 50; pass++) {
		let flipped = false;
		const byEdge = new Map<string, Array<{ t: number; opp: number }>>();

		tris.forEach((t, k) => {
			for (let e = 0; e < 3; e++) {
				const a = t[ e ];
				const b = t[ (e + 1) % 3 ];
				const opp = t[ (e + 2) % 3 ];
				const key = a < b ? `${a},${b}` : `${b},${a}`;
				const l = byEdge.get(key);

				if (l) {
					l.push({ t: k, opp });
				} else {
					byEdge.set(key, [ { t: k, opp } ]);
				}
			}
		});

		const touched = new Set<number>();

		for (const [ key, list ] of byEdge) {
			if (list.length !== 2 || constraint.has(key)) {
				continue;
			}

			const [ x, y ] = list;

			if (touched.has(x.t) || touched.has(y.t)) {
				continue;
			}

			const [ a, b ] = key.split(",").map(Number);
			const t = tris[ x.t ];

			const inside = incircle(
				points[ t[ 0 ] ],
				points[ t[ 1 ] ],
				points[ t[ 2 ] ],
				points[ y.opp ]
			) > 0;

			if (!inside) {
				continue;
			}

			// The flipped edge must make a convex quad.
			const p = x.opp;
			const q = y.opp;
			const t1: [ number, number, number ] = [ p, a, q ];
			const t2: [ number, number, number ] = [ q, b, p ];

			const fix = (tri: [ number, number, number ]): [ number, number, number ] | null => {
				const o = orient2d(
					points[ tri[ 0 ] ],
					points[ tri[ 1 ] ],
					points[ tri[ 2 ] ]
				);

				return o === 0
					? null
					: o > 0 ? tri : [ tri[ 0 ], tri[ 2 ], tri[ 1 ] ];
			};

			const f1 = fix(t1);
			const f2 = fix(t2);

			if (!f1
				|| !f2
				|| orient2d(
					points[ a ],
					points[ b ],
					points[ p ]
				) * orient2d(points[ a ], points[ b ], points[ q ]) >= 0) {
				continue;
			}

			if (orient2d(
				points[ p ],
				points[ q ],
				points[ a ]
			) * orient2d(points[ p ], points[ q ], points[ b ]) >= 0) {
				continue;
			}

			tris[ x.t ] = f1; tris[ y.t ] = f2;
			touched.add(x.t); touched.add(y.t);
			flipped = true;
		}

		if (!flipped) {
			break;
		}
	}
}
