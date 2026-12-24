/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Curve, ArcInfo } from "../types.js";
import type { Constraint, Ellipse } from "./types.js";
import { dist } from "../../math/vector.js";

export const TAU = 2 * Math.PI;

/**
 * Solve a small dense linear system (Gaussian elimination, partial pivoting).
 */
function solve(m: number[][], v: number[]): number[] | null {
	const n = v.length;
	const a = m.map((row, i) => [ ...row, v[ i ] ]);

	for (let c = 0; c < n; c++) {
		let p = c;

		for (let r = c + 1; r < n; r++) {
			if (Math.abs(a[ r ][ c ]) > Math.abs(a[ p ][ c ])) {
				p = r;
			}
		}

		if (Math.abs(a[ p ][ c ]) < 1e-14) {
			return null;
		}

		[ a[ c ], a[ p ] ] = [ a[ p ], a[ c ] ];

		for (let r = c + 1; r < n; r++) {
			const f = a[ r ][ c ] / a[ c ][ c ];

			for (let k = c; k <= n; k++) {
				a[ r ][ k ] -= f * a[ c ][ k ];
			}
		}
	}

	const x = new Array<number>(n).fill(0);

	for (let r = n - 1; r >= 0; r--) {
		let s = a[ r ][ n ];

		for (let k = r + 1; k < n; k++) {
			s -= a[ r ][ k ] * x[ k ];
		}

		x[ r ] = s / a[ r ][ r ];
	}

	return x;
}

/**
 * Least-squares ellipse (conic with `A + C = 1`, which leaves out
 * hyperbolas and parabolas) through weighted points and tangents, or `null`
 * when the best conic is not a real ellipse. Curve end points and end
 * tangents of an arc approximation are exact, so weighting them heavily
 * recovers the original ellipse rather than its approximation.
 */
export function ellipseThrough(constraints: Constraint[]): Ellipse | null {
	let cx = 0;
	let cy = 0;
	let w = 0;

	for (const k of constraints) {
		cx += k.p.x * k.weight;
		cy += k.p.y * k.weight;
		w += k.weight;
	}

	cx /= w; cy /= w;

	let s = 0;

	for (const k of constraints) {
		s = Math.max(s, Math.abs(k.p.x - cx), Math.abs(k.p.y - cy));
	}

	if (!(s > 0)) {
		return null;
	}

	// Unknowns [C, B, D, E, F] of (1 − C) x² + B xy + C y² + D x + E y + F = 0.
	const N = Array.from({ length: 5 }, () => new Array<number>(5).fill(0));
	const r = new Array<number>(5).fill(0);

	const add = (row: number[], rhs: number, weight: number) => {
		for (let i = 0; i < 5; i++) {
			r[ i ] += weight * row[ i ] * rhs;

			for (let j = 0; j < 5; j++) {
				N[ i ][ j ] += weight * row[ i ] * row[ j ];
			}
		}
	};

	for (const k of constraints) {
		const x = (k.p.x - cx) / s;
		const y = (k.p.y - cy) / s;

		add([ y * y - x * x, x * y, x, y, 1 ], -x * x, k.weight);

		if (k.tangent) {
			// Gradient ⟂ tangent: (2Ax + By + D) tx + (Bx + 2Cy + E) ty = 0.
			const l = Math.hypot(k.tangent.x, k.tangent.y);

			if (l > 0) {
				const tx = k.tangent.x / l;
				const ty = k.tangent.y / l;

				add(
					[ -2 * x * tx + 2 * y * ty, y * tx + x * ty, tx, ty, 0 ],
					-2 * x * tx,
					k.weight
				);
			}
		}
	}

	const sol = solve(N, r);

	if (!sol) {
		return null;
	}

	const [ C, B, D, E, F ] = sol;
	const A = 1 - C;
	const det = 4 * A * C - B * B;

	if (!(det > 0)) {
		return null;
	}

	const x0 = (B * E - 2 * C * D) / det;
	const y0 = (B * D - 2 * A * E) / det;
	const f0 = A * x0 * x0 + B * x0 * y0 + C * y0 * y0 + D * x0 + E * y0 + F;
	const theta = 0.5 * Math.atan2(B, A - C);
	const ct = Math.cos(theta);
	const st = Math.sin(theta);
	const a1 = A * ct * ct + B * ct * st + C * st * st;
	const c1 = A * st * st - B * ct * st + C * ct * ct;

	if (!(-f0 / a1 > 0) || !(-f0 / c1 > 0)) {
		return null;
	}

	return {
		center: { x: cx + x0 * s, y: cy + y0 * s },
		rx: Math.sqrt(-f0 / a1) * s,
		ry: Math.sqrt(-f0 / c1) * s,
		rotation: theta
	};
}

/**
 * The circle a cubic exactly approximates in the standard way (handles
 * perpendicular to the radii, of length `4/3 · tan(θ/4) · r`), recovered
 * exactly, or `null`.
 */
export function standardCircle(c: Curve, tol: number): Ellipse | null {
	const t0 = {
		x: c.p1.x - c.p0.x,
		y: c.p1.y - c.p0.y
	};

	const t1 = {
		x: c.p3.x - c.p2.x,
		y: c.p3.y - c.p2.y
	};

	const l0 = Math.hypot(t0.x, t0.y);
	const l1 = Math.hypot(t1.x, t1.y);

	if (l0 === 0 || l1 === 0) {
		return null;
	}

	// Centre: where the normals at both ends meet.
	const n0 = {
		x: -t0.y / l0,
		y: t0.x / l0
	};

	const n1 = {
		x: -t1.y / l1,
		y: t1.x / l1
	};

	const den = n0.x * n1.y - n0.y * n1.x;

	if (Math.abs(den) < 1e-12) {
		return null;
	}

	const q = {
		x: c.p3.x - c.p0.x,
		y: c.p3.y - c.p0.y
	};

	const a = (q.x * n1.y - q.y * n1.x) / den;

	const center = {
		x: c.p0.x + n0.x * a,
		y: c.p0.y + n0.y * a
	};

	const r = dist(center, c.p0);

	if (Math.abs(dist(center, c.p3) - r) > tol) {
		return null;
	}

	const ang = Math.atan2(
		(c.p0.x - center.x) * (c.p3.y - center.y) - (c.p0.y - center.y) * (c.p3.x - center.x),
		(c.p0.x - center.x) * (c.p3.x - center.x) + (c.p0.y - center.y) * (c.p3.y - center.y)
	);

	const k = (4 / 3) * Math.tan(Math.abs(ang) / 4) * r;

	if (Math.abs(l0 - k) > tol || Math.abs(l1 - k) > tol) {
		return null;
	}

	return {
		center,
		rx: r,
		ry: r,
		rotation: 0
	};
}

/** Parametric angle of `p` on the ellipse. */
function angleOf(e: Ellipse, p: Vector): number {
	const cr = Math.cos(e.rotation);
	const sr = Math.sin(e.rotation);
	const dx = p.x - e.center.x;
	const dy = p.y - e.center.y;

	return Math.atan2((-sr * dx + cr * dy) / e.ry, (cr * dx + sr * dy) / e.rx);
}

/**
 * Largest distance of the points from the ellipse (exact for circles, a close
 * bound otherwise).
 */
export function offEllipse(e: Ellipse, pts: Vector[]): number {
	const cr = Math.cos(e.rotation);
	const sr = Math.sin(e.rotation);
	let m = 0;

	for (const p of pts) {
		const dx = p.x - e.center.x;
		const dy = p.y - e.center.y;
		const u = (cr * dx + sr * dy) / e.rx;
		const v = (-sr * dx + cr * dy) / e.ry;
		const k = Math.hypot(u, v);

		if (k === 0) {
			return Infinity;
		}

		// Radial distance in the ellipse's metric, scaled by the local radius.
		const q = {
			x: u / k,
			y: v / k
		};

		const r = Math.hypot(q.x * e.rx, q.y * e.ry);

		m = Math.max(m, Math.abs(k - 1) * r);
	}

	return m;
}

/** The arc of `e` from `p0` to `p3` that passes through `mid`. */
export function arcBetween(
	e: Ellipse,
	p0: Vector,
	mid: Vector,
	p3: Vector
): ArcInfo {
	const t0 = angleOf(e, p0);
	const tm = angleOf(e, mid);
	const t1 = angleOf(e, p3);
	const mod = (x: number) => ((x % TAU) + TAU) % TAU;
	const ccw = mod(t1 - t0) || TAU;
	const m = mod(tm - t0);
	const sweep = m < ccw ? ccw : ccw - TAU;

	return {
		center: e.center,
		rx: e.rx,
		ry: e.ry,
		rotation: e.rotation,
		start: t0,
		sweep
	};
}
