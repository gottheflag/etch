/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import type { PathInput, CurvePath } from "../../geometry/types.js";
import { warpPath } from "../warp.js";
import { frame, toUV } from "./frame.js";
import type { TaperOptions } from "./options.js";

/**
 * Taper: scale the path across an axis, linearly from `start` to `end` along
 * it, about the frame's centre line.
 */
export function taper(input: PathInput, options: TaperOptions = {}): CurvePath {
	const path = toCurvePath(input);
	const b = frame(path, options);
	const s0 = options.start ?? 1;
	const s1 = options.end ?? 0;
	const cx = b.x + b.width / 2;
	const cy = b.y + b.height / 2;

	return warpPath(path, p => {
		const { u, v } = toUV(b, p);

		if (options.axis === "y") {
			return {
				x: cx + (p.x - cx) * (s0 + (s1 - s0) * v),
				y: p.y
			};
		}

		return {
			x: p.x,
			y: cy + (p.y - cy) * (s0 + (s1 - s0) * u)
		};
	}, options);
}
