/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { curveLength } from "../../geometry/curve/length.js";
import { pointAt, normalAt } from "../../geometry/curve/evaluate.js";
import type { Curve } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import { NONE } from "../coverage.js";
import type { Coverage } from "../types.js";

/**
 * Coverage masks just left and right of a curve, sampled at a few interior
 * parameters; the majority wins, which protects against a sample landing
 * exactly on another outline.
 */
const SIDE_SAMPLES = [ 0.5, 0.31, 0.73 ];

export function sides(
	c: Curve,
	mask: (p: Vector) => Coverage,
	tolerance: number
): [ Coverage, Coverage, boolean ] {
	const len = curveLength(c);
	const delta = Math.min(tolerance * 8, len * 0.01) || tolerance;
	// Votes per distinct (left, right) pair; at most three samples, so a list
	// beats a map
	// (and avoids turning large bit sets into strings).
	const votes: Array<{ l: Coverage; r: Coverage; n: number }> = [];
	let best: [ Coverage, Coverage ] = [ NONE, NONE ];
	let bestCount = 0;

	for (const t of SIDE_SAMPLES) {
		const p = pointAt(c, t);
		const n = normalAt(c, t);
		const l = mask({ x: p.x + n.x * delta, y: p.y + n.y * delta });
		const r = mask({ x: p.x - n.x * delta, y: p.y - n.y * delta });
		let vote = votes.find(v => v.l === l && v.r === r);

		if (!vote) {
			vote = {
				l,
				r,
				n: 0
			};
			votes.push(vote);
		}

		vote.n++;

		if (vote.n > bestCount) {
			bestCount = vote.n;
			best = [ l, r ];
		}

		if (bestCount >= 2) {
			break;
		}
	}

	return [ best[ 0 ], best[ 1 ], votes.length === 1 ];
}
