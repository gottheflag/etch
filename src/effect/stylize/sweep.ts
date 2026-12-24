/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../../geometry/convert/make.js";
import { reverseCurve, splitCurve } from "../../geometry/curve/split.js";
import type { Curve, CurvePath } from "../../geometry/types.js";
import { quadraticRoots } from "../../math/bezier/roots.js";
import type { Vector } from "../../types.js";

/** A curve moved by `v`. */
export function translateCurve(c: Curve, v: Vector): Curve {
	const move = (p: Vector) => ({
		x: p.x + v.x,
		y: p.y + v.y
	});

	return {
		...c,
		p0: move(c.p0),
		p1: move(c.p1),
		p2: move(c.p2),
		p3: move(c.p3),
		arc: c.arc
			? {
				...c.arc,
				center: move(c.arc.center)
			}
			: undefined
	};
}

/**
 * The area a curve sweeps when moved along `v`, as closed ribbons: the
 * curve is first cut where it runs parallel to `v`, so each ribbon (piece,
 * side, moved piece backwards, side) is a simple loop.
 */
export function sweepRibbons(curve: Curve, v: Vector): CurvePath {
	const len = Math.hypot(v.x, v.y);

	// Across `v`: a piece must only go one way across it.
	const n = {
		x: -v.y / len,
		y: v.x / len
	};

	const across = (p: Vector) => p.x * n.x + p.y * n.y;
	const ts: number[] = [];

	if (!curve.line) {
		const a = across(curve.p0);
		const b = across(curve.p1);
		const c = across(curve.p2);
		const d = across(curve.p3);

		// Derivative of the cubic (divided by 3): quadratic in t.
		const qa = -a + 3 * b - 3 * c + d;
		const qb = 2 * (a - 2 * b + c);
		const qc = b - a;

		for (const t of quadraticRoots(qa, qb, qc)) {
			if (t > 1e-9 && t < 1 - 1e-9) {
				ts.push(t);
			}
		}

		ts.sort((x, y) => x - y);
	}

	const pieces: Curve[] = [];
	let rest = curve;
	let done = 0;

	for (const t of ts) {
		const [ left, right ] = splitCurve(rest, (t - done) / (1 - done));

		pieces.push(left);
		rest = right;
		done = t;
	}

	pieces.push(rest);

	return pieces.map(piece => {
		const moved = translateCurve(piece, v);

		return {
			start: piece.p0,
			closed: true,
			curves: [
				piece,
				lineCurve(piece.p3, moved.p3),
				reverseCurve(moved),
				lineCurve(moved.p0, piece.p0)
			]
		};
	});
}
