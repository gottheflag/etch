/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { arcLength, paramAtLength } from "../../math/bezier/length.js";
import { arcD1 } from "../arc/evaluate.js";
import type { Curve } from "../types.js";

/** Arc length between parameters `t0` and `t1` (adaptive Gauss–Legendre). */
export function curveLength(c: Curve, t0 = 0, t1 = 1): number {
	if (c.line) {
		return Math.hypot(c.p3.x - c.p0.x, c.p3.y - c.p0.y) * Math.abs(t1 - t0);
	}

	if (c.arc) {
		return ellipticLength(c, t0, t1);
	}

	return arcLength(c, t0, t1);
}

// 16-point Gauss–Legendre nodes and weights on [-1, 1] (positive half).
const GX = [
	0.0950125098376374,
	0.2816035507792589,
	0.4580167776572274,
	0.6178762444026438,
	0.7554044083550030,
	0.8656312023878318,
	0.9445750230732326,
	0.9894009349916499
];

const GW = [
	0.1894506104550685,
	0.1826034150449236,
	0.1691565193950025,
	0.1495959888165767,
	0.1246289712555339,
	0.0951585116824928,
	0.0622535239386479,
	0.0271524594117541
];

/**
 * Length of an arc curve: Gauss–Legendre on 4 sub-intervals (smooth integrand).
 */
function ellipticLength(c: Curve, t0: number, t1: number): number {
	const a = c.arc!;

	const speed = (t: number) => {
		const v = arcD1(a, t);

		return Math.hypot(v.x, v.y);
	};

	if (a.rx === a.ry) {
		return Math.abs(a.rx * a.sweep * (t1 - t0));
	}

	let sum = 0;
	const n = 4;
	const h = (t1 - t0) / n;

	for (let k = 0; k < n; k++) {
		const m = t0 + h * (k + 0.5);
		const r = h / 2;

		for (let i = 0; i < GX.length; i++) {
			sum += GW[ i ] * (speed(m - r * GX[ i ]) + speed(m + r * GX[ i ])) * r;
		}
	}

	return Math.abs(sum);
}

/** Parameter at arc length `s` from the start of the curve. */
export function curveParamAtLength(c: Curve, s: number): number {
	if (c.line) {
		const l = Math.hypot(c.p3.x - c.p0.x, c.p3.y - c.p0.y);

		return l > 0 ? Math.min(1, Math.max(0, s / l)) : 0;
	}

	if (c.arc) {
		const total = ellipticLength(c, 0, 1);

		if (!(total > 0)) {
			return 0;
		}

		if (s <= 0) {
			return 0;
		}

		if (s >= total) {
			return 1;
		}

		// Newton on L(t) = s, bracketed.
		let lo = 0;
		let hi = 1;
		let t = s / total;

		for (let i = 0; i < 40; i++) {
			const f = ellipticLength(c, 0, t) - s;

			if (Math.abs(f) <= total * 1e-13) {
				break;
			}

			if (f > 0) {
				hi = t;
			} else {
				lo = t;
			}

			const v = arcD1(c.arc, t);
			const sp = Math.hypot(v.x, v.y);
			let nt = sp > 0 ? t - f / sp : (lo + hi) / 2;

			if (!(nt > lo && nt < hi)) {
				nt = (lo + hi) / 2;
			}

			t = nt;
		}

		return t;
	}

	return paramAtLength(c, s);
}
