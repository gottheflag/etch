/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ArcInfo } from "../types.js";

/** The part of the arc between parameters `t0` and `t1`. */
export function subArc(a: ArcInfo, t0: number, t1: number): ArcInfo {
	return {
		center: a.center,
		rx: a.rx,
		ry: a.ry,
		rotation: a.rotation,
		start: a.start + t0 * a.sweep,
		sweep: (t1 - t0) * a.sweep
	};
}

/** The arc traversed the other way. */
export function reverseArc(a: ArcInfo): ArcInfo {
	return {
		center: a.center,
		rx: a.rx,
		ry: a.ry,
		rotation: a.rotation,
		start: a.start + a.sweep,
		sweep: -a.sweep
	};
}

/**
 * The image of an arc under the affine map `x' = a x + c y + e`,
 * `y' = b x + d y + f` (an elliptical arc again, exactly).
 */
export function transformArc(
	arc: ArcInfo,
	m: { a: number; b: number; c: number; d: number; e: number; f: number }
): ArcInfo {
	// Linear part of the ellipse: E = L · R(rotation) · diag(rx, ry).
	const cr = Math.cos(arc.rotation);
	const sr = Math.sin(arc.rotation);
	const e00 = cr * arc.rx;
	const e01 = -sr * arc.ry;
	const e10 = sr * arc.rx;
	const e11 = cr * arc.ry;
	const m00 = m.a * e00 + m.c * e10;
	const m01 = m.a * e01 + m.c * e11;
	const m10 = m.b * e00 + m.d * e10;
	const m11 = m.b * e01 + m.d * e11;
	// 2×2 SVD: M = R(φ) · diag(s1, s2) · R(ψ), with s2 < 0 when M mirrors.
	const E = (m00 + m11) / 2;
	const F = (m00 - m11) / 2;
	const G = (m10 + m01) / 2;
	const H = (m10 - m01) / 2;
	const Q = Math.hypot(E, H);
	const R = Math.hypot(F, G);
	const s1 = Q + R;
	const s2 = Q - R;
	const a1 = Math.atan2(G, F);
	const a2 = Math.atan2(H, E);
	const psi = (a2 - a1) / 2;
	const phi = (a2 + a1) / 2;

	const center = {
		x: m.a * arc.center.x + m.c * arc.center.y + m.e,
		y: m.b * arc.center.x + m.d * arc.center.y + m.f
	};

	// M (cos θ, sin θ) = R(φ) · diag(s1, s2) · (cos(θ + ψ), sin(θ + ψ)).
	if (s2 >= 0) {
		return {
			center,
			rx: s1,
			ry: s2,
			rotation: phi,
			start: arc.start + psi,
			sweep: arc.sweep
		};
	}

	// (s1 cos u, s2 sin u) = (s1 cos(−u), |s2| sin(−u)).
	return {
		center,
		rx: s1,
		ry: -s2,
		rotation: phi,
		start: -(arc.start + psi),
		sweep: -arc.sweep
	};
}

/** The arc moved by `(dx, dy)`. */
export function translateArc(a: ArcInfo, dx: number, dy: number): ArcInfo {
	return {
		...a,
		center: { x: a.center.x + dx, y: a.center.y + dy }
	};
}
