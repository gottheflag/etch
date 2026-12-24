/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Cubic } from "./types.js";

import { lerp } from "../vector.js";

/** A straight segment as a cubic. */
export function lineCubic(a: Vector, b: Vector): Cubic {
	return {
		p0: a,
		p1: lerp(a, b, 1 / 3),
		p2: lerp(a, b, 2 / 3),
		p3: b,
		line: true
	};
}

/** Exact degree elevation of a quadratic. */
export function quadCubic(a: Vector, c: Vector, b: Vector): Cubic {
	return {
		p0: a,
		p1: { x: a.x + (2 / 3) * (c.x - a.x), y: a.y + (2 / 3) * (c.y - a.y) },
		p2: { x: b.x + (2 / 3) * (c.x - b.x), y: b.y + (2 / 3) * (c.y - b.y) },
		p3: b
	};
}
