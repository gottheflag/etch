/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Curve } from "../types.js";
import type { CurveHit } from "./types.js";
import { dist } from "../../math/vector.js";

/** Scale-aware default tolerance for a pair of curves. */
export function defaultEps(a: Curve, b: Curve): number {
	const m = Math.max(
		1,
		...[ a.p0, a.p3, b.p0, b.p3 ].map(p => Math.max(
			Math.abs(p.x),
			Math.abs(p.y)
		))
	);

	return m * 1e-9;
}

/** Merge hits that describe the same intersection. */
export function dedupe(hits: CurveHit[], eps: number): CurveHit[] {
	const out: CurveHit[] = [];

	for (const h of hits.sort((p, q) => p.ta - q.ta)) {
		const dup = out.find(o => dist(o.point, h.point) <= eps * 16
			&& Math.abs(o.ta - h.ta) < 1e-6
			&& Math.abs(o.tb - h.tb) < 1e-6);

		if (dup) {
			if (h.overlap) {
				dup.overlap = true;
			}

			// Prefer exact endpoint parameters.
			if (h.ta === 0 || h.ta === 1) {
				dup.ta = h.ta;
			}

			if (h.tb === 0 || h.tb === 1) {
				dup.tb = h.tb;
			}

			continue;
		}

		out.push({ ...h });
	}

	return out;
}
