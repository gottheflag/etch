/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput, CurvePath } from "../../../geometry/types.js";
import { warpPath } from "../../warp.js";
import type { FromPolarOptions } from "./options.js";

/**
 * The inverse of {@link polarWarp}: unwrap a ring section into a rectangle.
 * Angles are cut in the middle of the gap the section leaves; for a full
 * ring (`sweep` 360) the cut is at `startAngle`, and the path should not
 * cross it.
 */
export function fromPolar(
	input: PathInput,
	options: FromPolarOptions
): CurvePath {
	const { center: c, bounds: b, innerRadius: r0, outerRadius: r1 } = options;
	const sweep = ((options.sweep ?? 360) * Math.PI) / 180;
	const a0 = ((options.startAngle ?? -90) * Math.PI) / 180;

	return warpPath(input, p => {
		// Put the cut in the middle of the gap the section leaves (at
		// `startAngle` only for a full ring).
		const gap = Math.max(0, 2 * Math.PI - Math.abs(sweep)) / 2;
		let a = Math.atan2(p.y - c.y, p.x - c.x) - a0 + gap;

		a = (((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - gap;

		const r = Math.hypot(p.x - c.x, p.y - c.y);

		return {
			x: b.x + (a / sweep) * b.width,
			y: b.y + ((r1 - r) / (r1 - r0)) * b.height
		};
	}, options);
}
