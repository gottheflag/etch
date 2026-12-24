/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import { cubicCurve } from "../../geometry/convert/make.js";
import type { Curve, CurvePath, PathInput } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import { curveLengths, sampleBetweenCorners } from "../sample.js";
import { cornerContour } from "./build.js";
import type { ZigZagOptions } from "./options.js";

/**
 * **Zig Zag**: turn a path into evenly spaced ridges on alternating sides
 * (Illustrator's Zig Zag). Corners stay points of the pattern and the
 * points between them are spaced by arc length; `"corner"` joins
 * them with straight lines, `"smooth"` with curves whose peaks run parallel
 * to the path (a wave). Closed contours always get an even number of
 * points, so the pattern closes cleanly.
 *
 * @throws RangeError when `ridges` is not a non-negative integer.
 */
export function zigZag(
	input: PathInput,
	options: ZigZagOptions = {}
): CurvePath {
	const { size = 5, ridges = 4, points = "corner" } = options;

	if (!Number.isInteger(ridges) || ridges < 0) {
		throw new RangeError(`zigZag: ridges must be a non-negative integer (got ${ridges})`);
	}

	const out: CurvePath = [];

	for (const contour of toCurvePath(input)) {
		if (contour.curves.length === 0) {
			continue;
		}

		const samples = sampleBetweenCorners(
			contour,
			(_, curves) => curves * (ridges + 1),
			{ even: true }
		);

		if (samples.length < 2) {
			continue;
		}

		const moved = samples.map((s, k): Vector => {
			const side = k % 2 === 0 ? size : -size;

			return {
				x: s.point.x - s.tangent.y * side,
				y: s.point.y + s.tangent.x * side
			};
		});

		if (points === "corner") {
			out.push(cornerContour(moved, contour.closed));
			continue;
		}

		// Smooth: handles along the path's own direction at each point.
		const total = curveLengths(contour).reduce((a, b) => a + b, 0);

		const handle = total / (contour.closed
			? samples.length
			: samples.length - 1) / 3;

		const curves: Curve[] = [];
		const last = contour.closed ? moved.length : moved.length - 1;

		for (let i = 0; i < last; i++) {
			const j = (i + 1) % moved.length;
			const a = moved[ i ];
			const b = moved[ j ];
			const ta = samples[ i ].tangent;
			const tb = samples[ j ].tangent;

			curves.push(cubicCurve(
				a,
				{
					x: a.x + ta.x * handle,
					y: a.y + ta.y * handle
				},
				{
					x: b.x - tb.x * handle,
					y: b.y - tb.y * handle
				},
				b
			));
		}

		out.push({
			start: moved[ 0 ],
			closed: contour.closed,
			curves
		});
	}

	return out;
}
