/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Primitive } from "../../geometry/recognize/types.js";
import { segmentDistance } from "./measure.js";
import { dist } from "../../math/vector.js";

/** Douglas–Peucker on a closed loop. */
export function simplifyLoop(points: readonly Vector[], tol: number): Vector[] {
	const n = points.length;

	if (n < 4) {
		return points.slice();
	}

	// Split at two far-apart points so the loop has two open halves.
	let a = 0;
	let b = 0;
	let far = -1;

	for (let i = 0; i < n; i++) {
		const d = dist(points[ 0 ], points[ i ]);

		if (d > far) {
			far = d;
			b = i;
		}
	}

	far = -1;

	for (let i = 0; i < n; i++) {
		const d = dist(points[ b ], points[ i ]);

		if (d > far) {
			far = d;
			a = i;
		}
	}

	if (a === b) {
		return points.slice(0, 1);
	}

	const keep = new Uint8Array(n);

	keep[ a ] = keep[ b ] = 1;

	const rec = (i: number, j: number) => {
		let best = -1;
		let bd = tol;

		for (let k = (i + 1) % n; k !== j; k = (k + 1) % n) {
			const d = segmentDistance(points[ k ], points[ i ], points[ j ]);

			if (d > bd) {
				bd = d;
				best = k;
			}
		}

		if (best >= 0) {
			keep[ best ] = 1;
			rec(i, best);
			rec(best, j);
		}
	};

	rec(a, b); rec(b, a);

	return points.filter((_, i) => keep[ i ]);
}

function minSide(p: Vector, poly: readonly Vector[]): number {
	let d = Infinity;

	for (let i = 0; i < poly.length; i++) {
		d = Math.min(
			d,
			segmentDistance(p, poly[ i ], poly[ (i + 1) % poly.length ])
		);
	}

	return d;
}

const turnAt = (poly: readonly Vector[], i: number) => {
	const p = poly[ (i + poly.length - 1) % poly.length ];
	const q = poly[ i ];
	const r = poly[ (i + 1) % poly.length ];

	return Math.atan2(
		(q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x),
		(q.x - p.x) * (r.x - q.x) + (q.y - p.y) * (r.y - q.y)
	);
};

/**
 * A polygon through the loop's corners, if every point is within `tol` of its
 * sides and it has at most `maxSides` sides.
 */
export function fitPolygon(
	points: readonly Vector[],
	tol: number,
	maxSides = 12
): (Primitive & { kind: "polygon"; }) | null {
	let poly = simplifyLoop(points, tol);

	// Drop vertices where the outline barely turns (noise, not corners), while
	// every point stays near a side.
	for (let changed = true; changed && poly.length > 3;) {
		changed = false;

		for (let i = 0; i < poly.length && poly.length > 3; i++) {
			if (Math.abs(turnAt(poly, i)) >= (12 * Math.PI) / 180) {
				continue;
			}

			const without = poly.filter((_, k) => k !== i);

			if (points.every(pt => minSide(pt, without) <= tol)) {
				poly = without;
				changed = true;
				break;
			}
		}
	}

	if (poly.length < 3 || poly.length > maxSides) {
		return null;
	}

	if (!points.every(pt => minSide(pt, poly) <= tol)) {
		return null;
	}

	const sides = poly.map((p, i) => dist(p, poly[ (i + 1) % poly.length ]));

	if (Math.min(...sides) < 3 * tol) {
		return null;
	}

	const mean = sides.reduce((s, x) => s + x, 0) / sides.length;
	const angles = poly.map((_, i) => turnAt(poly, i));

	const regular = sides.every(s => Math.abs(s - mean) <= 2 * tol)
		&& angles.every(a => Math.abs(a - angles[ 0 ]) <= (4 * Math.PI) / 180);

	return {
		kind: "polygon",
		points: poly.map(p => ({ ...p })),
		regular
	};
}
