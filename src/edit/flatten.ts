/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { isFlat } from "../geometry/curve/flatness.js";
import { splitCurve } from "../geometry/curve/split.js";
import type { PathInput, Curve } from "../geometry/types.js";
import type { Vector } from "../types.js";
import type { FlatPolyline } from "./types.js";

/** Approximate geometry with polylines within `tolerance` (default `0.1`). */
export function flatten(input: PathInput, tolerance = 0.1): FlatPolyline[] {
	return toCurvePath(input).map(c => {
		const points: Vector[] = [ { ...c.start } ];

		const rec = (s: Curve, depth: number) => {
			if (s.line || depth > 16 || isFlat(s, tolerance)) {
				points.push({ ...s.p3 });

				return;
			}

			const [ a, b ] = splitCurve(s, 0.5);

			rec(a, depth + 1);
			rec(b, depth + 1);
		};

		for (const s of c.curves) {
			rec(s, 0);
		}

		return {
			points,
			closed: c.closed
		};
	});
}
