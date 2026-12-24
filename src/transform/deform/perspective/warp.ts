/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../../geometry/convert/to-curve-path.js";
import type { PathInput, CurvePath } from "../../../geometry/types.js";
import type { Vector } from "../../../types.js";
import { warpPath } from "../../warp.js";
import { frame } from "../frame.js";
import type { DeformOptions } from "../options.js";
import { homography } from "./homography.js";

/**
 * Perspective distortion: move the frame's corners (top-left, top-right,
 * bottom-right, bottom-left) to `corners`. Straight lines stay straight
 * lines; curves are re-fitted within `tolerance` (a perspective image of a
 * cubic is rational, not a cubic).
 */
export function perspective(
	input: PathInput,
	corners: readonly [ Vector, Vector, Vector, Vector ],
	options: DeformOptions = {}
): CurvePath {
	const path = toCurvePath(input);
	const b = frame(path, options);

	const H = homography(
		[
			{ x: b.x, y: b.y },
			{ x: b.x + b.width, y: b.y },
			{ x: b.x + b.width, y: b.y + b.height },
			{ x: b.x, y: b.y + b.height }
		],
		corners
	);

	if (!H) {
		throw new RangeError("perspective: the corners are degenerate");
	}

	return warpPath(path, p => {
		const w = H[ 6 ] * p.x + H[ 7 ] * p.y + H[ 8 ];

		return {
			x: (H[ 0 ] * p.x + H[ 1 ] * p.y + H[ 2 ]) / w,
			y: (H[ 3 ] * p.x + H[ 4 ] * p.y + H[ 5 ]) / w
		};
	}, options);
}
