/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Adaptive cubic approximation of arbitrary smooth parametric curves, used for
 * offset curves (and evolutes) of Bézier segments.
 *
 * Each candidate cubic interpolates the curve's endpoints, end tangent
 * directions and midpoint. It is accepted only when its measured two-sided
 * distance to the true curve (sampled both ways, with Newton projection) is
 * within the tolerance; otherwise the interval is halved.
 *
 * @internal
 * @module
 */

import type { Vector } from "../types.js";
import { at as cubicAt, d1 as cubicD1 } from "../math/bezier/evaluate.js";
import { lineCubic } from "../math/bezier/make.js";

import type { Cubic } from "../math/bezier/types.js";
import type { ParametricCurve } from "./types.js";
import {
	add,
	cross,
	dist,
	dot,
	len,
	scale,
	sub,
	unit
} from "../math/vector.js";

const SAMPLES = 8;

const MAX_DEPTH = 18;

const CUBIC_SEEDS = [ 0, -0.1, 0.1, -0.25, 0.25 ];

const CURVE_SEEDS = [ 0, -0.1, 0.1, -0.25, 0.25 ];

/**
 * Nearest parameter on cubic `c` to `p`, seeded near `s0` (only at `s0` when
 * `quick`).
 */
function nearestOnCubic(
	c: Cubic,
	p: Vector,
	s0: number,
	quick = false
): number {
	let best = s0;
	let bestD = Infinity;

	// Coarse seeds around the expected location (and the ends) for robustness.
	for (const k of quick ? [ 0 ] : CUBIC_SEEDS) {
		const ss = Math.min(1, Math.max(0, s0 + k));
		const d = dist(cubicAt(c, ss), p);

		if (d < bestD) {
			bestD = d;
			best = ss;
		}
	}

	if (!quick) {
		for (const s of [ 0, 1 ]) {
			const ss = Math.min(1, Math.max(0, s));
			const d = dist(cubicAt(c, ss), p);

			if (d < bestD) {
				bestD = d;
				best = ss;
			}
		}
	}

	let s = best;

	for (let i = 0; i < 8; i++) {
		const q = cubicAt(c, s);
		const dq = cubicD1(c, s);
		const denom = dot(dq, dq);

		if (denom <= 1e-30) {
			break;
		}

		const next = Math.min(1, Math.max(0, s - dot(sub(q, p), dq) / denom));

		if (Math.abs(next - s) < 1e-12) {
			s = next;
			break;
		}

		s = next;
	}

	return dist(cubicAt(c, s), p) <= bestD ? s : best;
}

/**
 * Nearest parameter on curve `f` (within `[a, b]`) to `p`, seeded at `t0` (only
 * there when `quick`).
 */
function nearestOnCurve(
	f: ParametricCurve,
	a: number,
	b: number,
	p: Vector,
	t0: number,
	quick = false
): number {
	const span = b - a;
	let best = t0;
	let bestD = Infinity;

	for (const k of quick ? [ 0 ] : CURVE_SEEDS) {
		const t = Math.min(b, Math.max(a, t0 + k * span));
		const d = dist(f.at(t), p);

		if (d < bestD) {
			bestD = d;
			best = t;
		}
	}

	let t = best;

	for (let i = 0; i < 8; i++) {
		const q = f.at(t);
		const dq = f.d1(t);
		const denom = dot(dq, dq);

		if (denom <= 1e-30) {
			break;
		}

		const next = Math.min(b, Math.max(a, t - dot(sub(q, p), dq) / denom));

		if (Math.abs(next - t) < 1e-14 * Math.max(1, Math.abs(t))) {
			t = next;
			break;
		}

		t = next;
	}

	return dist(f.at(t), p) <= bestD ? t : best;
}

/** Two-sided sampled distance between `f` on `[a, b]` and the cubic `c`. */
function fitError(
	f: ParametricCurve,
	a: number,
	b: number,
	c: Cubic,
	limit: number
): number {
	let max = 0;

	for (let k = 1; k < SAMPLES; k++) {
		const u = k / SAMPLES;
		// curve → candidate. Newton from the matching parameter first: any
		// distance it finds is
		// an upper bound, so within the limit it settles the sample; otherwise
		// search properly.
		const p = f.at(a + (b - a) * u);
		let e1 = dist(p, cubicAt(c, nearestOnCubic(c, p, u, true)));

		if (e1 > limit) {
			e1 = dist(p, cubicAt(c, nearestOnCubic(c, p, u)));
		}

		if (e1 > max) {
			max = e1;
		}

		if (max > limit) {
			return max;
		}

		// candidate → curve
		const q = cubicAt(c, u);

		let e2 = dist(
			q,
			f.at(nearestOnCurve(f, a, b, q, a + (b - a) * u, true))
		);

		if (e2 > limit) {
			e2 = dist(q, f.at(nearestOnCurve(f, a, b, q, a + (b - a) * u)));
		}

		if (e2 > max) {
			max = e2;
		}

		if (max > limit) {
			return max;
		}
	}

	return max;
}

/**
 * Candidate cubic through `P0`, `P3` with end directions `T0`, `T3` that also
 * passes through `M` at `s = 1/2`. Returns `null` when the handle lengths are
 * not positive / not finite (the interval must be split).
 */
function candidate(
	P0: Vector,
	T0: Vector,
	P3: Vector,
	T3: Vector,
	M: Vector
): Cubic | null {
	const chord = dist(P0, P3);
	// a·T0 − b·T3 = 8/3 · (M − (P0 + P3) / 2)
	const V = scale(sub(M, scale(add(P0, P3), 0.5)), 8 / 3);
	const det = cross(T0, T3);
	let a: number;
	let b: number;

	if (Math.abs(det) < 1e-9) {
		// (Nearly) parallel end tangents.
		if (dot(T0, T3) < 0) {
			return null;
		} // U-turn inside the interval

		a = b = chord / 3;
	} else {
		a = cross(V, T3) / det;
		b = -cross(T0, V) / det;
	}

	if (!(a >= 0 && b >= 0) || !Number.isFinite(a) || !Number.isFinite(b)) {
		return null;
	}

	const cap = Math.max(chord, len(V)) * 4 + 1e-12;

	if (a > cap || b > cap) {
		return null;
	}

	return {
		p0: P0,
		p1: add(P0, scale(T0, a)),
		p2: sub(P3, scale(T3, b)),
		p3: P3
	};
}

/**
 * Approximate `f` on `[a, b]` with cubics within `tolerance`, appending them
 * to `out`. The first cubic starts exactly at `f(a)` and the last one ends
 * exactly at `f(b)`.
 */
export function fitCurve(
	f: ParametricCurve,
	a: number,
	b: number,
	tolerance: number,
	out: Cubic[],
	depth = 0
): void {
	const P0 = f.at(a);
	const P3 = f.at(b);
	const m = (a + b) / 2;
	const M = f.at(m);

	// Degenerate (point-like) interval.
	if (dist(P0, P3) <= tolerance * 1e-3 && dist(P0, M) <= tolerance * 1e-3) {
		if (dist(P0, P3) > 0) {
			out.push(lineCubic(P0, P3));
		}

		return;
	}

	const T0 = f.tangent(a, "after");
	const T3 = f.tangent(b, "before");
	const c = T0 && T3 ? candidate(P0, unit(T0), P3, unit(T3), M) : null;

	if (c) {
		const err = fitError(
			f,
			a,
			b,
			c,
			depth >= MAX_DEPTH ? Infinity : tolerance
		);

		if (err <= tolerance || depth >= MAX_DEPTH) {
			out.push(c);

			return;
		}
	} else if (depth >= MAX_DEPTH || b - a < 1e-12) {
		out.push(lineCubic(P0, P3));

		return;
	}

	fitCurve(f, a, m, tolerance, out, depth + 1);
	fitCurve(f, m, b, tolerance, out, depth + 1);
}
