/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import type { PathInput, CurvePath } from "../../geometry/types.js";
import { warpPath } from "../warp.js";
import { frame } from "./frame.js";
import type { RippleOptions } from "./options.js";

/**
 * Ripple: concentric waves, displacing points towards or away from the centre.
 */
export function ripple(input: PathInput, options: RippleOptions): CurvePath {
	const path = toCurvePath(input);
	const b = frame(path, {});
	const c = options.center ?? { x: b.x + b.width / 2, y: b.y + b.height / 2 };
	const k = (2 * Math.PI) / options.wavelength;
	const ph = ((options.phase ?? 0) * Math.PI) / 180;

	return warpPath(path, p => {
		const dx = p.x - c.x;
		const dy = p.y - c.y;
		const r = Math.hypot(dx, dy);

		if (r === 0) {
			return p;
		}

		// sin(k r) vanishes at r = 0, so the centre stays put and the mapping
		// stays smooth there.
		const a = options.amplitude * (options.decay
			? 0.5 ** (r / options.decay)
			: 1) * Math.sin(k * r + ph) * Math.min(1, r * k);

		return {
			x: p.x + (dx / r) * a,
			y: p.y + (dy / r) * a
		};
	}, options);
}
