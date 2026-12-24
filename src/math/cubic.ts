/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector, Quadratic } from "../types.js";
import { middle } from "./vector.js";

/**
 * Point of a cubic Bézier at `t` (0…1):
 * `B(t) = (1 − t)³·P₀ + 3(1 − t)²t·P₁ + 3(1 − t)t²·P₂ + t³·P₃`.
 *
 * @see {@link https://en.wikipedia.org/wiki/B%C3%A9zier_curve | Bézier curve}
 */
export function cubicAt(
	p0: Vector,
	p1: Vector,
	p2: Vector,
	p3: Vector,
	t: number
): Vector {
	const mt = 1 - t;
	const mt2 = mt * mt;
	const t2 = t * t;

	// Bernstein weights of the four points.
	const a = mt2 * mt;
	const b = 3 * mt2 * t;
	const c = 3 * mt * t2;
	const d = t2 * t;

	return {
		x: (a * p0.x) + (b * p1.x) + (c * p2.x) + (d * p3.x),
		y: (a * p0.y) + (b * p1.y) + (c * p2.y) + (d * p3.y)
	};
}

/**
 * Approximates a cubic bezier curve with a single quadratic bezier segment.
 *
 * @param p0 Cubic start point
 * @param p1 Cubic control point 1
 * @param p2 Cubic control point 2
 * @param p3 Cubic end point
 * @returns Quadratic Bezier segment
 *
 * @see {@link quadAt} for the quadratic bezier formula.
 * @see {@link cubicAt} for the cubic bezier formula.
 */
export function approxCubicOnce(
	p0: Vector,
	p1: Vector,
	p2: Vector,
	p3: Vector
): Quadratic {
	const t = 0.5;
	const midControl = cubicAt(p0, p1, p2, p3, t);

	const q1 = {
		x: 2 * midControl.x - 0.5 * (p0.x + p3.x),
		y: 2 * midControl.y - 0.5 * (p0.y + p3.y)
	};

	return {
		p0, // start point
		p1: q1, // quadratic control
		p2: p3 // end point
	};
}

/**
 * Splits a cubic bezier curve into two cubic bezier curves (t=0.5).
 *
 * This function uses **de Casteljau's algorithm**, which recursively
 * finds the midpoints between control points. The algorithm guarantees:
 * - The left cubic runs from p0 > p0123.
 * - The right cubic runs from p0123 > p3.
 * - Both curves together exactly reconstruct the original curve.
 *
 * @param p0 Start point of cubic
 * @param p1 First control point
 * @param p2 Second control point
 * @param p3 End point of the cubic
 * @returns Eight points: the 4 control points of the left cubic (0-3),
 * 			and the 4 control points of the right cubic (4-7).
 *
 * @see {@link middle} for the midpoint helper used by de Casteljau's algorithm.
 * @see {@link cubicAt} for the original cubic bezier formula.
 *
 * @example
 * ```
 * // Cubic control points
 *
 *   p0 -------- p1 -------- p2 -------- p3
 *
 * // Midpoints between them
 *
 *   p0 ---- p01 ---- p1 ---- p12 ---- p2 ---- p23 ---- p3
 *
 * // Midpoints between midpoints
 *
 *   p0 ---- p01 ---- p012 ---- p0123 ---- p123 ---- p23 ---- p3
 * ```
 */
export function splitCubic(
	p0: Vector,
	p1: Vector,
	p2: Vector,
	p3: Vector
): [ Vector, Vector, Vector, Vector, Vector, Vector, Vector, Vector ] {
	const p01 = middle(p0, p1);
	const p12 = middle(p1, p2);
	const p23 = middle(p2, p3);
	const p012 = middle(p01, p12);
	const p123 = middle(p12, p23);
	const p0123 = middle(p012, p123); // cubic midpoint

	return [
		// left half
		p0, p01, p012, p0123,
		// right half
		p0123, p123, p23, p3
	];
}
