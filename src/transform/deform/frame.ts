/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { bounds as pathBounds } from "../../geometry/measure/bounds.js";
import type { Box, CurvePath } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import type { DeformOptions } from "./options.js";

export function frame(path: CurvePath, options: DeformOptions): Box {
	const b = options.bounds
		?? pathBounds(path)
		?? { x: 0, y: 0, width: 0, height: 0 };

	return {
		x: b.x,
		y: b.y,
		width: b.width || 1,
		height: b.height || 1
	};
}

export const toUV = (b: Box, p: Vector) => ({
	u: (p.x - b.x) / b.width,
	v: (p.y - b.y) / b.height
});
