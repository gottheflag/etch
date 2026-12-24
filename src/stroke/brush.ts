/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import type { PathInput, CurvePath } from "../geometry/types.js";
import { warpPath } from "../transform/warp.js";
import type { Vector } from "../types.js";
import { boundsOf, frameAlong } from "./frame-along.js";
import type { BrushOptions } from "./options.js";
import { left } from "./variable/geometry.js";
import { addScaled } from "../math/vector.js";

/**
 * Bend a brush shape along each subpath (Illustrator art brush): the
 * brush's length is stretched over the subpath, its height across it,
 * curves stay curves.
 */
export function brushAlongPath(
	input: PathInput,
	brush: PathInput,
	options: BrushOptions = {}
): CurvePath {
	const shape = toCurvePath(brush);
	const box = boundsOf(shape);

	if (!box || box.width === 0) {
		return [];
	}

	const width = options.width ?? box.height;
	const scale = box.height > 0 ? width / box.height : 1;
	const cy = box.y + box.height / 2;
	const out: CurvePath = [];

	for (const c of toCurvePath(input)) {
		if (c.curves.length === 0) {
			continue;
		}

		const frame = frameAlong(c);

		const map = (q: Vector): Vector => {
			const f = frame((q.x - box.x) / box.width);

			// y grows downwards on screen: brush "up" (smaller y) goes to the
			// path's left.
			// The brush's up (smaller y) goes to the left of the path.
			return addScaled(f.p, left(f.t), (cy - q.y) * scale);
		};

		out.push(...warpPath(
			shape,
			map,
			{ tolerance: options.tolerance ?? width / 500 }
		));
	}

	return out;
}
