/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import type { PathInput, CurvePath } from "../../geometry/types.js";
import { warpPath } from "../warp.js";
import { frame } from "./frame.js";
import type { TwistOptions } from "./options.js";

/**
 * Twist: rotate by `degrees` at the centre, fading smoothly to no rotation at
 * `radius`.
 */
export function twist(
	input: PathInput,
	degrees: number,
	options: TwistOptions = {}
): CurvePath {
	const path = toCurvePath(input);
	const b = frame(path, {});
	const c = options.center ?? { x: b.x + b.width / 2, y: b.y + b.height / 2 };
	const R = options.radius ?? Math.hypot(b.width, b.height) / 2;
	const a = (degrees * Math.PI) / 180;

	return warpPath(path, p => {
		const dx = p.x - c.x;
		const dy = p.y - c.y;
		const r = Math.hypot(dx, dy);

		if (r >= R) {
			return p;
		}

		const f = 1 - r / R;
		const th = a * f * f * (3 - 2 * f);
		const cos = Math.cos(th);
		const sin = Math.sin(th);

		return {
			x: c.x + dx * cos - dy * sin,
			y: c.y + dx * sin + dy * cos
		};
	}, options);
}
