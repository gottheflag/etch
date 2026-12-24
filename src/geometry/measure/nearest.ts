/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { nearestOnCurve } from "../curve/nearest.js";
import type { PathInput } from "../types.js";
import { asPath } from "./fill-curves.js";
import type { NearestResult } from "./types.js";

/**
 * Nearest point on the path's outline to `p` (closing lines of open contours
 * excluded).
 */
export function nearestPoint(
	input: PathInput,
	p: Vector
): NearestResult | null {
	let best: NearestResult | null = null;

	asPath(input).forEach((c, ci) => c.curves.forEach((s, i) => {
		const r = nearestOnCurve(s, p);

		if (!best || r.distance < best.distance) {
			best = {
				contour: ci,
				curve: i,
				t: r.t,
				point: r.point,
				distance: r.distance
			};
		}
	}));

	return best;
}
