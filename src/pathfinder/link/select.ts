/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { reverseCurve } from "../../geometry/curve/split.js";
import type { Arrangement, Coverage, Directed } from "../types.js";

/**
 * Keep the pieces where `inside(mask)` differs between the two sides and
 * orient each so the kept region is on its left.
 */
export function select(
	arr: Arrangement,
	inside: (mask: Coverage) => boolean
): Directed[] {
	const out: Directed[] = [];

	for (const p of arr.pieces) {
		const l = inside(p.left);
		const r = inside(p.right);

		if (l === r) {
			continue;
		}

		if (l) {
			out.push({
				curve: p.curve,
				from: p.from,
				to: p.to,
				origin: p.origin,
				reversed: false
			});
		} else {
			out.push({
				curve: reverseCurve(p.curve),
				from: p.to,
				to: p.from,
				origin: p.origin,
				reversed: true
			});
		}
	}

	return out;
}
