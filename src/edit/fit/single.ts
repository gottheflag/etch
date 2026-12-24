/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Curve } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import { dedupe, chordParams, generate, reparam } from "./least-squares.js";
import { unit } from "../../math/vector.js";

/**
 * Fit one cubic through `points` with fixed end points and end tangent
 * directions (used when deleting an anchor).
 */
export function fitSingleCubic(
	points: readonly Vector[],
	t1: Vector,
	t2: Vector
): Curve {
	const pts = dedupe(points);
	let u = chordParams(pts);
	let c = generate(pts, u, unit(t1), unit(t2));

	for (let i = 0; i < 12; i++) {
		u = reparam(pts, u, c);
		c = generate(pts, u, unit(t1), unit(t2));
	}

	return {
		p0: pts[ 0 ],
		p1: c[ 1 ],
		p2: c[ 2 ],
		p3: pts[ pts.length - 1 ]
	};
}
