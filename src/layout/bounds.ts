/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Box } from "../geometry/types.js";

export function unionOf(boxes: readonly Box[]): Box {
	const x0 = Math.min(...boxes.map(b => b.x));
	const y0 = Math.min(...boxes.map(b => b.y));
	const x1 = Math.max(...boxes.map(b => b.x + b.width));
	const y1 = Math.max(...boxes.map(b => b.y + b.height));

	return {
		x: x0,
		y: y0,
		width: x1 - x0,
		height: y1 - y0
	};
}
