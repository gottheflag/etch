/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../geometry/convert/make.js";
import type { CurvePath } from "../geometry/types.js";
import type { Vector } from "../types.js";
import { DEG, chain } from "./curves.js";

/** Star with `points` tips; `inner` is the radius of the inner vertices. */
export function starPath(
	cx: number,
	cy: number,
	outer: number,
	inner: number,
	points: number,
	rotation = 0
): CurvePath {
	const n = Math.max(2, Math.floor(points)) * 2;
	const pts: Vector[] = [];

	for (let i = 0; i < n; i++) {
		const a = (rotation - 90) * DEG + (i / n) * Math.PI * 2;
		const r = i % 2 === 0 ? outer : inner;

		pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
	}

	return [ chain(pts.map((p, i) => lineCurve(p, pts[ (i + 1) % n ])), true) ];
}
