/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { pointAt } from "../curve/evaluate.js";
import { curveLength } from "../curve/length.js";
import { bounds } from "../measure/bounds.js";
import { fillCurves } from "../measure/fill-curves.js";
import type { CurvePath } from "../types.js";

export function size(path: CurvePath): number {
	const b = bounds(path);

	return b ? Math.max(b.width, b.height) : 0;
}

/** Second moments of the outline (used for candidate directions). */
export function principalAngle(path: CurvePath, c: Vector): number {
	let sxx = 0;
	let syy = 0;
	let sxy = 0;

	for (const k of path) {
		for (const s of k.closed ? fillCurves(k) : k.curves) {
			const n = 16;
			const l = curveLength(s) / n;

			for (let i = 0; i < n; i++) {
				const p = pointAt(s, (i + 0.5) / n);
				const dx = p.x - c.x;
				const dy = p.y - c.y;

				sxx += dx * dx * l;
				syy += dy * dy * l;
				sxy += dx * dy * l;
			}
		}
	}

	return 0.5 * Math.atan2(2 * sxy, sxx - syy);
}
