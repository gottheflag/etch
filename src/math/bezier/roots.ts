/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { d1, d2 } from "./evaluate.js";
import type { Cubic } from "./types.js";

import { cross, dot } from "../vector.js";

/** Real roots of `a t² + b t + c` (degenerate degrees handled). */
export function quadraticRoots(a: number, b: number, c: number): number[] {
	const scaleMax = Math.max(Math.abs(a), Math.abs(b), Math.abs(c));

	if (scaleMax === 0) {
		return [];
	}

	if (Math.abs(a) <= 1e-12 * scaleMax) {
		return Math.abs(b) <= 1e-12 * scaleMax ? [] : [ -c / b ];
	}

	const disc = b * b - 4 * a * c;

	if (disc < 0) {
		// Graze: treat a tiny negative discriminant as a double root.
		return disc > -1e-12 * b * b ? [ -b / (2 * a) ] : [];
	}

	const sq = Math.sqrt(disc);
	// Numerically stable form.
	const q = -0.5 * (b + (b >= 0 ? sq : -sq));
	const r1 = q / a;
	const r2 = q !== 0 ? c / q : -b / (2 * a);

	return r1 === r2 ? [ r1 ] : [ r1, r2 ];
}

/**
 * Parameters in `(0, 1)` of the inflection points of `c`
 * (zeros of `B'(t) × B''(t)`, which is a quadratic in `t`).
 */
export function inflections(c: Cubic): number[] {
	// f(t) = cross(B', B'') is exactly quadratic; recover it from 3 samples.
	const f = (t: number) => cross(d1(c, t), d2(c, t));
	const f0 = f(0);
	const fh = f(0.5);
	const f1 = f(1);
	const A = 2 * f0 - 4 * fh + 2 * f1;
	const B = -3 * f0 + 4 * fh - f1;
	const C = f0;

	return quadraticRoots(A, B, C).filter(t => t > 1e-9 && t < 1 - 1e-9);
}

/**
 * Parameters in `(0, 1)` where the derivative magnitude has a local minimum
 * (the places where curvature peaks, including cusps).
 */
export function speedMinima(c: Cubic): number[] {
	// g(t) = |B'(t)|²; g'(t) = 2 B'·B'' is a cubic in t. Sample + bisect.
	const g = (t: number) => dot(d1(c, t), d2(c, t));
	const out: number[] = [];
	const N = 32;
	let prevT = 0;
	let prev = g(0);

	for (let i = 1; i <= N; i++) {
		const t = i / N;
		const cur = g(t);

		if (prev < 0 && cur >= 0) {
			out.push(bisect(g, prevT, t));
		}

		prevT = t;
		prev = cur;
	}

	return out.filter(t => t > 1e-9 && t < 1 - 1e-9);
}

/** Root of a continuous `f` with a sign change on `[a, b]`. */
export function bisect(
	f: (t: number) => number,
	a: number,
	b: number,
	iterations = 60
): number {
	let fa = f(a);

	for (let i = 0; i < iterations; i++) {
		const m = (a + b) / 2;
		const fm = f(m);

		if ((fm < 0) === (fa < 0)) {
			a = m;
			fa = fm;
		} else {
			b = m;
		}

		if (b - a < 1e-15) {
			break;
		}
	}

	return (a + b) / 2;
}
