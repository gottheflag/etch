/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { quadraticRoots } from "../../math/bezier/roots.js";

/**
 * Power-basis coefficients `[a, b, c, d]` of one coordinate:
 * `a t³ + b t² + c t + d`.
 */
export function coefficients(
	p0: number,
	p1: number,
	p2: number,
	p3: number
): [ number, number, number, number ] {
	return [
		-p0 + 3 * p1 - 3 * p2 + p3,
		3 * p0 - 6 * p1 + 3 * p2,
		-3 * p0 + 3 * p1,
		p0
	];
}

/**
 * Real roots of `a t³ + b t² + c t + d` (any degree ≤ 3), polished with Newton
 * steps. Returned unsorted and possibly outside `[0, 1]`.
 */
export function cubicRoots(
	a: number,
	b: number,
	c: number,
	d: number
): number[] {
	const m = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));

	if (m === 0) {
		return [];
	}

	if (Math.abs(a) <= 1e-12 * m) {
		return quadraticRoots(b, c, d);
	}

	const A = b / a;
	const B = c / a;
	const C = d / a;
	const Q = (A * A - 3 * B) / 9;
	const R = (2 * A * A * A - 9 * A * B + 27 * C) / 54;
	const Q3 = Q * Q * Q;
	let roots: number[];

	if (R * R < Q3) {
		const th = Math.acos(Math.max(-1, Math.min(1, R / Math.sqrt(Q3))));
		const s = -2 * Math.sqrt(Q);

		roots = [
			s * Math.cos(th / 3) - A / 3,
			s * Math.cos((th + 2 * Math.PI) / 3) - A / 3,
			s * Math.cos((th - 2 * Math.PI) / 3) - A / 3
		];
	} else {
		const Aa = -Math.sign(R) * Math.cbrt(Math.abs(R) + Math.sqrt(R * R - Q3));
		const Bb = Aa !== 0 ? Q / Aa : 0;

		roots = [ Aa + Bb - A / 3 ];

		// Double root when the discriminant vanishes.
		if (Math.abs(R * R - Q3) <= 1e-14 * Math.max(1, R * R)) {
			roots.push(-(Aa + Bb) / 2 - A / 3);
		}
	}

	return roots.map(t => {
		for (let i = 0; i < 4; i++) {
			const f = ((a * t + b) * t + c) * t + d;
			const df = (3 * a * t + 2 * b) * t + c;

			if (df === 0) {
				break;
			}

			const nt = t - f / df;

			if (!Number.isFinite(nt)) {
				break;
			}

			t = nt;
		}

		return t;
	});
}
