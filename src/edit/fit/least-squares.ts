/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Curve } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import { add, dot, len, mul, sub, unit } from "../../math/vector.js";

function bez(c: Vector[], t: number): Vector {
	const mt = 1 - t;

	return {
		x: mt * mt * mt * c[ 0 ].x
			+ 3 * mt * mt * t * c[ 1 ].x
			+ 3 * mt * t * t * c[ 2 ].x
			+ t * t * t * c[ 3 ].x,
		y: mt * mt * mt * c[ 0 ].y
			+ 3 * mt * mt * t * c[ 1 ].y
			+ 3 * mt * t * t * c[ 2 ].y
			+ t * t * t * c[ 3 ].y
	};
}

function bezD1(c: Vector[], t: number): Vector {
	const mt = 1 - t;

	return {
		x: 3 * (mt * mt * (c[ 1 ].x - c[ 0 ].x)
			+ 2 * mt * t * (c[ 2 ].x - c[ 1 ].x)
			+ t * t * (c[ 3 ].x - c[ 2 ].x)),
		y: 3 * (mt * mt * (c[ 1 ].y - c[ 0 ].y)
			+ 2 * mt * t * (c[ 2 ].y - c[ 1 ].y)
			+ t * t * (c[ 3 ].y - c[ 2 ].y))
	};
}

function bezD2(c: Vector[], t: number): Vector {
	return {
		x: 6 * ((1 - t) * (c[ 2 ].x
			- 2 * c[ 1 ].x
			+ c[ 0 ].x) + t * (c[ 3 ].x - 2 * c[ 2 ].x + c[ 1 ].x)),
		y: 6 * ((1 - t) * (c[ 2 ].y
			- 2 * c[ 1 ].y
			+ c[ 0 ].y) + t * (c[ 3 ].y - 2 * c[ 2 ].y + c[ 1 ].y))
	};
}

export function chordParams(pts: Vector[]): number[] {
	const u = [ 0 ];

	for (let i = 1; i < pts.length; i++) {
		u.push(u[ i - 1 ] + len(sub(pts[ i ], pts[ i - 1 ])));
	}

	const total = u[ u.length - 1 ] || 1;

	return u.map(v => v / total);
}

export function generate(
	pts: Vector[],
	u: number[],
	t1: Vector,
	t2: Vector
): Vector[] {
	const first = pts[ 0 ];
	const last = pts[ pts.length - 1 ];
	const C = [ [ 0, 0 ], [ 0, 0 ] ];
	const X = [ 0, 0 ];

	for (let i = 0; i < pts.length; i++) {
		const t = u[ i ];
		const mt = 1 - t;
		const a1 = mul(t1, 3 * mt * mt * t);
		const a2 = mul(t2, 3 * mt * t * t);

		C[ 0 ][ 0 ] += dot(a1, a1);
		C[ 0 ][ 1 ] += dot(a1, a2);
		C[ 1 ][ 1 ] += dot(a2, a2);

		const tmp = sub(pts[ i ], bez([ first, first, last, last ], t));

		X[ 0 ] += dot(a1, tmp);
		X[ 1 ] += dot(a2, tmp);
	}

	C[ 1 ][ 0 ] = C[ 0 ][ 1 ];

	const det = C[ 0 ][ 0 ] * C[ 1 ][ 1 ] - C[ 0 ][ 1 ] * C[ 1 ][ 0 ];
	let alpha1 = 0;
	let alpha2 = 0;

	if (Math.abs(det) > 1e-12) {
		alpha1 = (X[ 0 ] * C[ 1 ][ 1 ] - X[ 1 ] * C[ 0 ][ 1 ]) / det;
		alpha2 = (C[ 0 ][ 0 ] * X[ 1 ] - C[ 1 ][ 0 ] * X[ 0 ]) / det;
	}

	const seg = len(sub(last, first));
	const eps = 1e-6 * seg;

	if (alpha1 < eps || alpha2 < eps) {
		alpha1 = alpha2 = seg / 3;
	}

	return [
		first,
		add(first, mul(t1, alpha1)),
		add(last, mul(t2, alpha2)),
		last
	];
}

function maxError(pts: Vector[], c: Vector[], u: number[]): [ number, number ] {
	let max = 0;
	let at = Math.floor(pts.length / 2);

	for (let i = 1; i < pts.length - 1; i++) {
		const d = len(sub(bez(c, u[ i ]), pts[ i ]));

		if (d > max) {
			max = d;
			at = i;
		}
	}

	return [ max, at ];
}

export function reparam(pts: Vector[], u: number[], c: Vector[]): number[] {
	return u.map((t, i) => {
		const d = sub(bez(c, t), pts[ i ]);
		const d1 = bezD1(c, t);
		const d2 = bezD2(c, t);
		const den = dot(d1, d1) + dot(d, d2);

		if (den === 0) {
			return t;
		}

		return Math.min(1, Math.max(0, t - dot(d, d1) / den));
	});
}

export function fitRange(
	pts: Vector[],
	t1: Vector,
	t2: Vector,
	error: number,
	out: Curve[],
	depth: number
): void {
	if (pts.length === 2) {
		const d = len(sub(pts[ 1 ], pts[ 0 ])) / 3;

		const c = [
			pts[ 0 ],
			add(pts[ 0 ], mul(t1, d)),
			add(pts[ 1 ], mul(t2, d)),
			pts[ 1 ]
		];

		out.push({ p0: c[ 0 ], p1: c[ 1 ], p2: c[ 2 ], p3: c[ 3 ] });

		return;
	}

	let u = chordParams(pts);
	let c = generate(pts, u, t1, t2);
	let [ err, split ] = maxError(pts, c, u);

	if (err <= error) {
		out.push({ p0: c[ 0 ], p1: c[ 1 ], p2: c[ 2 ], p3: c[ 3 ] });

		return;
	}

	if (err <= error * 4) {
		for (let i = 0; i < 20; i++) {
			u = reparam(pts, u, c);
			c = generate(pts, u, t1, t2);
			[ err, split ] = maxError(pts, c, u);

			if (err <= error) {
				out.push({ p0: c[ 0 ], p1: c[ 1 ], p2: c[ 2 ], p3: c[ 3 ] });

				return;
			}
		}
	}

	if (depth > 40) {
		out.push({ p0: c[ 0 ], p1: c[ 1 ], p2: c[ 2 ], p3: c[ 3 ] });

		return;
	}

	split = Math.min(pts.length - 2, Math.max(1, split));

	let tc = unit(sub(pts[ split - 1 ], pts[ split + 1 ]));

	if (len(tc) === 0) {
		tc = unit({
			x: -(pts[ split ].y - pts[ split - 1 ].y),
			y: pts[ split ].x - pts[ split - 1 ].x
		});
	}

	fitRange(pts.slice(0, split + 1), t1, tc, error, out, depth + 1);
	fitRange(pts.slice(split), mul(tc, -1), t2, error, out, depth + 1);
}

export function dedupe(points: readonly Vector[]): Vector[] {
	const out: Vector[] = [];

	for (const p of points) {
		if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
			continue;
		}

		const q = out[ out.length - 1 ];

		if (!q || q.x !== p.x || q.y !== p.y) {
			out.push({ x: p.x, y: p.y });
		}
	}

	return out;
}
