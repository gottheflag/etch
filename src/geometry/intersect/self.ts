/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Curve } from "../types.js";
import { monoPieces, cubicCubicPieces, refine } from "./cubic.js";
import type { IntersectOptions } from "./options.js";
import { defaultEps, dedupe } from "./tolerance.js";
import type { CurveHit } from "./types.js";

/**
 * Self-intersections of a single cubic (a loop crossing). Returns pairs of
 * parameters `ta < tb` on the same curve.
 */
export function selfIntersectCurve(
	c: Curve,
	options: IntersectOptions = {}
): CurveHit[] {
	if (c.line || c.arc) {
		return [];
	} // arcs are stored in pieces of at most 90°

	const eps = options.tolerance ?? defaultEps(c, c);
	const pieces = monoPieces(c);
	const raw: CurveHit[] = [];

	for (let i = 0; i < pieces.length; i++) {
		for (let j = i + 1; j < pieces.length; j++) {
			const hits: CurveHit[] = [];

			cubicCubicPieces(pieces[ i ], pieces[ j ], eps, hits, 0);

			for (const h of hits) {
				const r = refine(c, c, h);

				if (Math.abs(r.ta - r.tb) < 1e-7) {
					continue;
				} // shared piece boundary

				raw.push(r.ta < r.tb
					? r
					: { ta: r.tb, tb: r.ta, point: r.point });
			}
		}
	}

	return dedupe(raw, eps);
}
