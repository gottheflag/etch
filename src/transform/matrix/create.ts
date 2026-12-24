/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { composeMatrices } from "./compose.js";
import type { Matrix } from "./types.js";

export const DEG = Math.PI / 180;

/** The identity matrix. */
export function identityMatrix(): Matrix {
	return {
		a: 1,
		b: 0,
		c: 0,
		d: 1,
		e: 0,
		f: 0
	};
}

/** Translation by `(tx, ty)`. */
export function translation(tx: number, ty = 0): Matrix {
	return {
		a: 1,
		b: 0,
		c: 0,
		d: 1,
		e: tx,
		f: ty
	};
}

/** Wrap `m` so it acts about `origin` instead of `(0, 0)`. */
export function aboutOrigin(m: Matrix, origin?: Vector): Matrix {
	if (!origin || (origin.x === 0 && origin.y === 0)) {
		return m;
	}

	return composeMatrices(
		translation(origin.x, origin.y),
		m,
		translation(-origin.x, -origin.y)
	);
}

/** Scale by `sx` (and `sy`, default `sx`) about `origin`. */
export function scaling(sx: number, sy = sx, origin?: Vector): Matrix {
	return aboutOrigin({ a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 }, origin);
}

/** Rotation by `degrees` (clockwise on screen, as in SVG) about `origin`. */
export function rotation(degrees: number, origin?: Vector): Matrix {
	const r = degrees * DEG;
	const cos = Math.cos(r);
	const sin = Math.sin(r);

	// Snap exact quarter turns so rotated axis-aligned shapes stay exact.
	const fix = (v: number) => (Math.abs(v) < 1e-15
		? 0
		: Math.abs(Math.abs(v) - 1) < 1e-15 ? Math.sign(v) : v);

	return aboutOrigin(
		{ a: fix(cos), b: fix(sin), c: fix(-sin), d: fix(cos), e: 0, f: 0 },
		origin
	);
}

/** Skew by `ax` degrees along x and `ay` along y, about `origin`. */
export function skewing(ax: number, ay = 0, origin?: Vector): Matrix {
	return aboutOrigin(
		{
			a: 1,
			b: Math.tan(ay * DEG),
			c: Math.tan(ax * DEG),
			d: 1,
			e: 0,
			f: 0
		},
		origin
	);
}

/**
 * Mirror across the vertical (`"x"`, flips left/right) or horizontal (`"y"`)
 * axis through `origin`.
 */
export function reflection(axis: "x" | "y", origin?: Vector): Matrix {
	return scaling(axis === "x" ? -1 : 1, axis === "y" ? -1 : 1, origin);
}
