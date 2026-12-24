/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { at } from "./evaluate.js";
import type { Cubic } from "./types.js";

import { lerp } from "../vector.js";

/** Split at `t` with de Casteljau's algorithm. */
export function split(c: Cubic, t: number): [ Cubic, Cubic ] {
	const p01 = lerp(c.p0, c.p1, t);
	const p12 = lerp(c.p1, c.p2, t);
	const p23 = lerp(c.p2, c.p3, t);
	const p012 = lerp(p01, p12, t);
	const p123 = lerp(p12, p23, t);
	const m = lerp(p012, p123, t);

	return [
		{ p0: c.p0, p1: p01, p2: p012, p3: m, line: c.line },
		{ p0: m, p1: p123, p2: p23, p3: c.p3, line: c.line }
	];
}

/**
 * The part of `c` between parameters `a < b`. Endpoints are evaluated exactly.
 */
export function segment(c: Cubic, a: number, b: number): Cubic {
	if (a <= 0 && b >= 1) {
		return c;
	}

	let out = c;

	if (b < 1) {
		out = split(out, b)[ 0 ];
	}

	if (a > 0) {
		out = split(out, a / Math.min(b, 1))[ 1 ];
	}

	return {
		...out,
		p0: a <= 0 ? c.p0 : at(c, a),
		p3: b >= 1 ? c.p3 : at(c, b),
		line: c.line
	};
}

/** Reverse the direction of a cubic. */
export function reverse(c: Cubic): Cubic {
	return {
		p0: c.p3,
		p1: c.p2,
		p2: c.p1,
		p3: c.p0,
		line: c.line
	};
}
