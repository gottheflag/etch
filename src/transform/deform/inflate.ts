/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import type { PathInput, CurvePath } from "../../geometry/types.js";
import { warpPath } from "../warp.js";
import { frame } from "./frame.js";
import type { InflateOptions } from "./options.js";

/**
 * Inflate (`amount > 0`) or deflate (`amount < 0`): push points away from
 * or pull them towards the centre, most near the centre and not at all at
 * `radius` (a fisheye / pinch). `amount` is the relative change of the
 * centre's scale: 0.5 makes the middle 1.5 × larger. Keep `amount` above
 * −1 and below about 2 for the mapping to stay one-to-one.
 */
export function inflate(
	input: PathInput,
	amount: number,
	options: InflateOptions = {}
): CurvePath {
	const path = toCurvePath(input);
	const b = frame(path, {});
	const c = options.center ?? { x: b.x + b.width / 2, y: b.y + b.height / 2 };
	const R = options.radius ?? Math.hypot(b.width, b.height) / 2;

	return warpPath(path, p => {
		const dx = p.x - c.x;
		const dy = p.y - c.y;
		const r = Math.hypot(dx, dy);

		if (r >= R) {
			return p;
		}

		const q = r / R;
		const f = 1 + amount * (1 - q * q) * (1 - q * q);

		return {
			x: c.x + dx * f,
			y: c.y + dy * f
		};
	}, options);
}
