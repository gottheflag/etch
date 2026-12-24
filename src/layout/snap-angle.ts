/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../types.js";

/**
 * Snap a direction from `from` to `to` to multiples of `stepDegrees`
 * (Shift-constrained drawing), keeping the distance.
 */
export function snapAngle(from: Vector, to: Vector, stepDegrees = 45): Vector {
	const dx = to.x - from.x;
	const dy = to.y - from.y;
	const r = Math.hypot(dx, dy);
	const step = (stepDegrees * Math.PI) / 180;
	const a = Math.round(Math.atan2(dy, dx) / step) * step;
	const fix = (v: number) => (Math.abs(v) < 1e-12 ? 0 : v);

	return {
		x: from.x + fix(r * Math.cos(a)),
		y: from.y + fix(r * Math.sin(a))
	};
}
