/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Curve } from "../types.js";

/** A straight curve from `a` to `b`. */
export function lineCurve(a: Vector, b: Vector): Curve {
	return {
		p0: { x: a.x, y: a.y },
		p1: { x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3 },
		p2: { x: a.x + 2 * (b.x - a.x) / 3, y: a.y + 2 * (b.y - a.y) / 3 },
		p3: { x: b.x, y: b.y },
		line: true
	};
}

/** A cubic curve. */
export function cubicCurve(
	p0: Vector,
	p1: Vector,
	p2: Vector,
	p3: Vector
): Curve {
	return {
		p0: { ...p0 },
		p1: { ...p1 },
		p2: { ...p2 },
		p3: { ...p3 }
	};
}

/** A quadratic curve, stored exactly as a cubic. */
export function quadCurve(p0: Vector, c: Vector, p2: Vector): Curve {
	return {
		p0: { ...p0 },
		p1: { x: p0.x + 2 / 3 * (c.x - p0.x), y: p0.y + 2 / 3 * (c.y - p0.y) },
		p2: { x: p2.x + 2 / 3 * (c.x - p2.x), y: p2.y + 2 / 3 * (c.y - p2.y) },
		p3: { ...p2 }
	};
}
