/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../types.js";

/** Round a point to the nearest grid intersection. */
export function snapToGrid(
	p: Vector,
	size: number,
	origin: Vector = { x: 0, y: 0 }
): Vector {
	return {
		x: origin.x + Math.round((p.x - origin.x) / size) * size,
		y: origin.y + Math.round((p.y - origin.y) / size) * size
	};
}
