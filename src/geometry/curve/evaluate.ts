/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import {
	at,
	d1,
	d2,
	curvature as cubicCurvature
} from "../../math/bezier/evaluate.js";
import type { Vector } from "../../types.js";
import { arcAt, arcD1, arcD2 } from "../arc/evaluate.js";
import type { Curve } from "../types.js";

/** Point on the curve at parameter `t` (on the exact arc for arc curves). */
export function pointAt(c: Curve, t: number): Vector {
	return c.arc ? arcAt(c.arc, t) : at(c, t);
}

/** First derivative at `t` (not normalized). */
export function derivativeAt(c: Curve, t: number): Vector {
	return c.arc ? arcD1(c.arc, t) : d1(c, t);
}

/** Second derivative at `t`. */
export function secondDerivativeAt(c: Curve, t: number): Vector {
	return c.arc ? arcD2(c.arc, t) : d2(c, t);
}

/**
 * Signed curvature at `t` (positive when turning towards the left normal
 * `(-dy, dx)`).
 */
export function curvatureAt(c: Curve, t: number): number {
	if (!c.arc) {
		return cubicCurvature(c, t);
	}

	const v = arcD1(c.arc, t);
	const w = arcD2(c.arc, t);
	const l = Math.hypot(v.x, v.y);

	return l > 0 ? (v.x * w.y - v.y * w.x) / (l * l * l) : 0;
}

/**
 * Unit tangent at `t`. Degenerate derivatives (coincident control points)
 * fall back to the direction of the next distinct control point, so cusps
 * and zero-length handles still yield a direction. Returns `{0,0}` only for
 * a curve that is a single point.
 */
export function tangentAt(c: Curve, t: number): Vector {
	let d = derivativeAt(c, t);
	let l = Math.hypot(d.x, d.y);

	const scale = Math.max(
		1e-300,
		Math.abs(c.p0.x)
			+ Math.abs(c.p0.y)
			+ Math.abs(c.p3.x)
			+ Math.abs(c.p3.y)
	);

	if (l <= 1e-12 * scale) {
		// Zero-length handle: B'' points along travel at t=0 and against it at
		// t=1.
		d = d2(c, t);

		if (t > 0.5) {
			d = {
				x: -d.x,
				y: -d.y
			};
		}

		l = Math.hypot(d.x, d.y);

		if (l <= 1e-12 * scale) {
			d = {
				x: c.p3.x - c.p0.x,
				y: c.p3.y - c.p0.y
			};
			l = Math.hypot(d.x, d.y);

			if (l === 0) {
				return {
					x: 0,
					y: 0
				};
			}
		}
	}

	return {
		x: d.x / l,
		y: d.y / l
	};
}

/** Unit left normal `(-ty, tx)` at `t`. */
export function normalAt(c: Curve, t: number): Vector {
	const tg = tangentAt(c, t);

	return {
		x: -tg.y,
		y: tg.x
	};
}
