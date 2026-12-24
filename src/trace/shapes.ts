/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { isoContours } from "./contours.js";
import { polygonArea } from "./polygon.js";
import type { DetectedShape, ImageInput } from "./types.js";
import type { TraceOptions } from "./options.js";
import { fieldFor } from "./field.js";
import { primitivePath } from "./primitives/path.js";
import { detectPrimitive } from "./primitives/detect.js";

/**
 * Find geometric shapes in an image: every traced outline that is a
 * circle or ellipse, a rectangle (at any angle) or a polygon of at most
 * `maxSides` sides, within `shapeTolerance` pixels (default `1`).
 */
export function detectShapes(
	img: ImageInput,
	options: TraceOptions & { maxSides?: number } = {}
): DetectedShape[] {
	const { field, level } = fieldFor(img, options);
	const tol = options.shapeTolerance ?? 1;
	const out: DetectedShape[] = [];

	for (const poly of isoContours(field, level)) {
		const a = polygonArea(poly);

		if (Math.abs(a) < (options.minArea ?? 4)) {
			continue;
		}

		const prim = detectPrimitive(poly, tol, options.maxSides ?? 12);

		if (prim) {
			out.push({
				primitive: prim,
				path: primitivePath(prim, true),
				hole: a < 0
			});
		}
	}

	return out;
}
