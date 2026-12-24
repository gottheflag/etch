/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import type { CurvePath, PathInput } from "../../geometry/types.js";
import { createRandom } from "../../math/random.js";
import { curveLengths, sampleContour } from "../sample.js";
import { cornerContour, smoothContour } from "./build.js";
import type { RoughenOptions } from "./options.js";

/**
 * **Roughen**: give a path an irregular, hand-made edge (Illustrator's
 * Roughen). Points are placed evenly along each contour (`detail` per 100
 * units) and each moves randomly up to `size` horizontally and vertically.
 * Seeded: the same seed always gives the same edge.
 *
 * @throws RangeError when `detail` is not positive.
 */
export function roughen(
	input: PathInput,
	options: RoughenOptions = {}
): CurvePath {
	const { size = 5, detail = 10, points = "corner", seed = 1 } = options;

	if (!(detail > 0)) {
		throw new RangeError("roughen: detail must be positive");
	}

	const random = createRandom(seed);
	const out: CurvePath = [];

	for (const contour of toCurvePath(input)) {
		const length = curveLengths(contour).reduce((a, b) => a + b, 0);

		if (!(length > 0)) {
			continue;
		}

		const n = Math.max(
			contour.closed ? 3 : 1,
			Math.round((length * detail) / 100)
		);

		const moved = sampleContour(contour, n).map(s => ({
			x: s.point.x + (random() * 2 - 1) * size,
			y: s.point.y + (random() * 2 - 1) * size
		}));

		out.push(points === "smooth"
			? smoothContour(moved, contour.closed)
			: cornerContour(moved, contour.closed));
	}

	return out;
}
