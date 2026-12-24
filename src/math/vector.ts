/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../types.js";

/**
 * Find the midpoint between two vectors.
 *
 * 1 --- 2 --- 3 --- 4 --- 5 --- 6 --- 7
 * a                 ^                 b
 *                  mid
 *
 * a.x + b.x = 8 / 2 = 4
 *
 * @param a First vector
 * @param b Second vector
 * @returns Midpoint vector
 */
export function middle(a: Vector, b: Vector): Vector {
	return {
		x: (a.x + b.x) * 0.5,
		y: (a.y + b.y) * 0.5
	};
}

/**
 * Squared Euclidean distance between two vectors. Cheaper than
 * {@link distance} when only comparing distances.
 */
export function distanceSq(from: Vector, to: Vector): number {
	const dx = from.x - to.x;
	const dy = from.y - to.y;

	return dx * dx + dy * dy;
}

/**
 * Returns the Euclidean distance between two vectors.
 *
 * a = [X:12, Y:18]
 * b = [X:23, Y:37]
 *
 * dx = (a.x - b.x) = (12 - 23) = -11
 * dy = (a.y - b.y) = (18 - 37) = -19
 *
 * distance² = ((dx * dx) + (dy * dy)) = (dx² + dy²) = (121 + 361) = 482
 * distance = √482 ≈ 21.95
 *
 * @param from First vector
 * @param to Second vector
 * @returns Euclidean distance between the two vectors
 */
export function distance(from: Vector, to: Vector): number {
	return Math.sqrt(distanceSq(from, to));
}

/**
 * Compute the signed angle between two 2D vectors `u` and `v`.
 *
 * @param ux Position `x` of `u`
 * @param uy Position `y` of `u`
 * @param vx Position `x` of `v`
 * @param vy Position `y` of `v`
 * @returns angle in radians
 * - Positive > `v` is counter-clockwise from `u`
 * - Negative > `v` is clockwise from `u`
 *
 * @example
 * ```
 * u = (1, 0), v = (0, 1) // +π/2 (90° CCW)
 * u = (1, 0), v = (0, -1) // -π/2 (90° CW)
 * ```
 */
export function angleBetween(
	ux: number,
	uy: number,
	vx: number,
	vy: number
): number {
	/**
	 * Dot product: u∙v = |u||v|cos(θ)
	 *
	 * @example
	 * u = (1, 0), v = (0, 1)
	 * dot = 1*0 + 0*1 = 0 > cos(θ) = 0 > θ = 90°
	 */
	const dot = ux * vx + uy * vy;
	const len = Math.hypot(ux, uy) * Math.hypot(vx, vy); // |u||v|

	if (len === 0) {
		return 0;
	}

	let ang = Math.acos(Math.min(1, Math.max(-1, dot / len)));

	// acos of clamped cosine to avoid float drift.

	// Cross product sign decides clockwise/counter-clockwise.
	if (ux * vy - uy * vx < 0) {
		ang = -ang;
	}

	return ang;
}

/** Component-wise difference `a - b`. */
export function sub(a: Vector, b: Vector): Vector {
	return {
		x: a.x - b.x,
		y: a.y - b.y
	}
}

/** Euclidean length (magnitude) of `v`. */
export function length(v: Vector): number {
	return Math.sqrt(
		v.x * v.x +
		v.y * v.y
	)
}

/** Scale `v` by `scalar`. */
export function mul(v: Vector, scalar: number): Vector {
	return {
		x: v.x * scalar,
		y: v.y * scalar
	}
}

/** Component-wise sum `a + b`. */
export function add(a: Vector, b: Vector): Vector {
	return {
		x: a.x + b.x,
		y: a.y + b.y
	}
}

/**
 * Unit vector in the direction of `v`.
 *
 * @remarks
 * The zero vector has no direction; `normalize({ x: 0, y: 0 })` returns
 * `{ x: 0, y: 0 }` (never `NaN`). Check {@link length} first when a
 * direction is required.
 */
export function normalize(v: Vector): Vector {
	const len = length(v);

	if (len === 0) {
		return {
			x: 0,
			y: 0
		};
	}

	return {
		x: v.x / len,
		y: v.y / len
	}
}

// Short helpers used inside the library (not part of the public `math`
// exports).

/** A vector from its coordinates. */
export const v = (x: number, y: number): Vector => ({ x, y });

/** `a + b·s`. */
export const addScaled = (a: Vector, b: Vector, s: number): Vector => ({
	x: a.x + b.x * s,
	y: a.y + b.y * s
});

/** `a·s`. */
export const scale = (a: Vector, s: number): Vector => ({
	x: a.x * s,
	y: a.y * s
});

/** Dot product. */
export const dot = (a: Vector, b: Vector): number => a.x * b.x + a.y * b.y;

/** Cross product (z of the 3D cross product). */
export const cross = (a: Vector, b: Vector): number => a.x * b.y - a.y * b.x;

/** Length, overflow-safe (`Math.hypot`). */
export const len = (a: Vector): number => Math.hypot(a.x, a.y);

/** Distance, overflow-safe (`Math.hypot`). */
export const dist = (a: Vector, b: Vector): number => Math.hypot(
	a.x - b.x,
	a.y - b.y
);

/** Linear interpolation from `a` (`t = 0`) to `b` (`t = 1`). */
export const lerp = (a: Vector, b: Vector, t: number): Vector => ({
	x: a.x + (b.x - a.x) * t,
	y: a.y + (b.y - a.y) * t
});

/** Left normal of a direction: rotate by +90° (`(-y, x)`). */
export const perp = (a: Vector): Vector => ({ x: -a.y, y: a.x });

/** Unit vector in the direction of `a`; the zero vector stays zero. */
export const unit = (a: Vector): Vector => {
	const l = Math.hypot(a.x, a.y);

	return l > 0 ? { x: a.x / l, y: a.y / l } : { x: 0, y: 0 };
};

/** Whether `a` and `b` are within `eps` on both axes. */
export const near = (a: Vector, b: Vector, eps: number): boolean =>
	Math.abs(a.x - b.x) <= eps && Math.abs(a.y - b.y) <= eps;
