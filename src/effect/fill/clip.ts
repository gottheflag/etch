/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { pointAt } from "../../geometry/curve/evaluate.js";
import { curveBounds } from "../../geometry/curve/bounds.js";
import { subCurve } from "../../geometry/curve/split.js";
import { intersectCurves } from "../../geometry/intersect/curves.js";
import { WindingIndex } from "../../geometry/measure/winding.js";
import type {
	Box,
	Curve,
	CurveContour,
	CurvePath
} from "../../geometry/types.js";
import { boxesOverlap } from "../polygon.js";

/**
 * The parts of open lines and curves that lie inside a filled region
 * (nonzero), as open contours. Pieces that follow each other stay joined.
 */
export function clipInside(lines: CurvePath, region: CurvePath): CurvePath {
	const inside = new WindingIndex(region);

	const edges: Array<{ curve: Curve; box: Box }> = region.flatMap(c => c.curves.map(curve => ({
		curve,
		box: curveBounds(curve)
	})));

	const out: CurvePath = [];

	for (const contour of lines) {
		let current: CurveContour | null = null;

		for (const curve of contour.curves) {
			const box = curveBounds(curve);
			const cuts = [ 0, 1 ];

			for (const e of edges) {
				if (!boxesOverlap(box, e.box)) {
					continue;
				}

				for (const hit of intersectCurves(curve, e.curve)) {
					cuts.push(hit.ta);
				}
			}

			cuts.sort((a, b) => a - b);

			for (let i = 0; i + 1 < cuts.length; i++) {
				const t0 = cuts[ i ];
				const t1 = cuts[ i + 1 ];

				if (t1 - t0 < 1e-9) {
					continue;
				}

				if (!inside.contains(pointAt(curve, (t0 + t1) / 2))) {
					current = null;
					continue;
				}

				const piece = subCurve(curve, t0, t1);

				// Continue the open contour when the piece starts where it
				// ends.
				if (current && t0 === 0) {
					current.curves.push(piece);
				} else {
					current = {
						start: piece.p0,
						closed: false,
						curves: [ piece ]
					};

					out.push(current);
				}

				if (t1 !== 1) {
					current = null;
				}
			}
		}
	}

	return out;
}
