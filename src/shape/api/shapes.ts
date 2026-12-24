/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Path } from "../../path/path.js";
import type { Vector } from "../../types.js";
import { arcPath } from "../arc.js";
import { ellipsePath, circlePath } from "../ellipse.js";
import { linePath } from "../line.js";
import type { RectOptions } from "../options.js";
import { polygonPath } from "../polygon.js";
import { rectPath } from "../rect.js";
import { spiralPath } from "../spiral.js";
import { starPath } from "../star.js";

/**
 * Rectangle with optional per-corner radii, drawn clockwise from the top-left.
 */
export function rect(options: RectOptions): Path {
	return Path.fromCurves(rectPath(options));
}

/** Ellipse centred at `(cx, cy)`. */
export function ellipse(cx: number, cy: number, rx: number, ry = rx): Path {
	return Path.fromCurves(ellipsePath(cx, cy, rx, ry));
}

/** Circle centred at `(cx, cy)`. */
export function circle(cx: number, cy: number, r: number): Path {
	return Path.fromCurves(circlePath(cx, cy, r));
}

/**
 * Regular polygon; the first vertex points up, then rotated by `rotation`
 * degrees.
 */
export function polygon(
	cx: number,
	cy: number,
	radius: number,
	sides: number,
	rotation = 0
): Path {
	return Path.fromCurves(polygonPath(cx, cy, radius, sides, rotation));
}

/** Star with `points` tips; `inner` is the radius of the inner vertices. */
export function star(
	cx: number,
	cy: number,
	outer: number,
	inner: number,
	points: number,
	rotation = 0
): Path {
	return Path.fromCurves(starPath(cx, cy, outer, inner, points, rotation));
}

/**
 * Spiral of quarter-turn arcs whose radius is multiplied by `decay` each
 * quarter.
 */
export function spiral(
	cx: number,
	cy: number,
	radius: number,
	decay = 0.8,
	segments = 10,
	rotation = 0
): Path {
	return Path.fromCurves(spiralPath(
		cx,
		cy,
		radius,
		decay,
		segments,
		rotation
	));
}

/** Straight line from `a` to `b`. */
export function line(a: Vector, b: Vector): Path {
	return Path.fromCurves(linePath(a, b));
}

/**
 * Arc from `startAngle` to `endAngle` degrees; `pie: true` closes it through
 * the centre.
 */
export function arc(
	cx: number,
	cy: number,
	rx: number,
	ry: number,
	startAngle: number,
	endAngle: number,
	pie = false
): Path {
	return Path.fromCurves(arcPath(cx, cy, rx, ry, startAngle, endAngle, pie));
}
