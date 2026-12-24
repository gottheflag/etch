/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../geometry/convert/make.js";
import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { isFlat } from "../geometry/curve/flatness.js";
import { pointAt, tangentAt } from "../geometry/curve/evaluate.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { PathInput, CurvePath } from "../geometry/types.js";
import type { Vector } from "../types.js";
import { fitSingleCubic } from "./fit/single.js";

/**
 * Delete an anchor while keeping the shape as close as possible (Delete
 * Anchor Point): its two curves are replaced by one cubic fitted to them with
 * the outer tangents preserved. Removing an end anchor of an open contour
 * drops the end curve.
 */
export function removeAnchor(
	input: PathInput,
	contour: number,
	anchor: number
): CurvePath {
	const path = toCurvePath(input);
	const c = path[ contour ];

	if (!c) {
		return path;
	}

	const curves = c.closed ? fillCurves(c) : [ ...c.curves ];
	const n = curves.length;

	if (n < 2) {
		return path;
	}

	if (!c.closed && (anchor === 0 || anchor === n)) {
		if (anchor === 0) {
			curves.shift();
			c.start = curves[ 0 ].p0;
		} else {
			curves.pop();
		}

		c.curves = curves;

		return path;
	}

	const i = ((anchor % n) + n) % n;
	const bi = (i - 1 + n) % n;
	const before = curves[ bi ];
	const after = curves[ i ];
	const samples: Vector[] = [];

	for (let k = 0; k <= 16; k++) {
		samples.push(pointAt(before, k / 16));
	}

	for (let k = 1; k <= 16; k++) {
		samples.push(pointAt(after, k / 16));
	}

	const merged = before.line && after.line && isFlat({ p0: before.p0, p1: before.p3, p2: before.p3, p3: after.p3 }, 1e-9)
		? lineCurve(before.p0, after.p3)
		: fitSingleCubic(samples, tangentAt(before, 0), { x: -tangentAt(after, 1).x, y: -tangentAt(after, 1).y });

	if (i === 0) {
		curves.splice(n - 1, 1);
		curves.splice(0, 1, merged);
		// The contour now starts at the merged curve's start.
		c.start = merged.p0;

		const last = curves.pop()!;

		curves.unshift(last);
		c.start = curves[ 0 ].p0;
	} else {
		curves.splice(bi, 2, merged);
	}

	c.curves = curves;

	return path;
}
