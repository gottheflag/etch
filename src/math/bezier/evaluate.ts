/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { extent } from "./measure.js";
import type { Cubic } from "./types.js";

import { cross, len, scale, sub, unit } from "../vector.js";

/** Point at `t`. */
export function at(c: Cubic, t: number): Vector {
	const mt = 1 - t;
	const a = mt * mt * mt;
	const b = 3 * mt * mt * t;
	const cc = 3 * mt * t * t;
	const d = t * t * t;

	return {
		x: a * c.p0.x + b * c.p1.x + cc * c.p2.x + d * c.p3.x,
		y: a * c.p0.y + b * c.p1.y + cc * c.p2.y + d * c.p3.y
	};
}

/** First derivative at `t`. */
export function d1(c: Cubic, t: number): Vector {
	const mt = 1 - t;
	const a = 3 * mt * mt;
	const b = 6 * mt * t;
	const d = 3 * t * t;

	return {
		x: a * (c.p1.x - c.p0.x)
			+ b * (c.p2.x - c.p1.x)
			+ d * (c.p3.x - c.p2.x),
		y: a * (c.p1.y - c.p0.y) + b * (c.p2.y - c.p1.y) + d * (c.p3.y - c.p2.y)
	};
}

/** Second derivative at `t`. */
export function d2(c: Cubic, t: number): Vector {
	const mt = 1 - t;

	return {
		x: 6 * (mt * (c.p2.x
			- 2 * c.p1.x
			+ c.p0.x) + t * (c.p3.x - 2 * c.p2.x + c.p1.x)),
		y: 6 * (mt * (c.p2.y
			- 2 * c.p1.y
			+ c.p0.y) + t * (c.p3.y - 2 * c.p2.y + c.p1.y))
	};
}

/** Third derivative (constant). */
export function d3(c: Cubic): Vector {
	return {
		x: 6 * (c.p3.x - 3 * c.p2.x + 3 * c.p1.x - c.p0.x),
		y: 6 * (c.p3.y - 3 * c.p2.y + 3 * c.p1.y - c.p0.y)
	};
}

/**
 * Unit tangent at `t`, robust against vanishing derivatives (coincident
 * control points, cusps). `side` picks the one-sided limit: `"after"` is the
 * direction the curve leaves `t` in, `"before"` the direction it arrives in.
 * Returns `null` only for a fully degenerate (single point) segment.
 */
export function tangent(
	c: Cubic,
	t: number,
	side: "before" | "after" = "after"
): Vector | null {
	const e = extent(c) * 1e-9;
	const first = d1(c, t);

	if (len(first) > e) {
		return unit(first);
	}

	// B'(t) ≈ B''(t₀)(t - t₀) near a zero of B' — direction flips across t₀.
	const s = side === "after" ? 1 : -1;
	const second = d2(c, t);

	if (len(second) > e) {
		return unit(scale(second, s));
	}

	// B'(t) ≈ B'''(t - t₀)²/2 — same direction on both sides.
	const third = d3(c);

	if (len(third) > e) {
		return unit(third);
	}

	const chord = sub(c.p3, c.p0);

	return len(chord) > e ? unit(chord) : null;
}

/** Signed curvature at `t` (positive turns towards the left normal). */
export function curvature(c: Cubic, t: number): number {
	const a = d1(c, t);
	const l = len(a);

	if (l === 0) {
		return 0;
	}

	return cross(a, d2(c, t)) / (l * l * l);
}
