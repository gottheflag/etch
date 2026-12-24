/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import type { PathInput, CurvePath } from "../geometry/types.js";
import {
	removeOverlaps,
	intersect,
	subtract,
	unite
} from "../pathfinder/operations/shape-modes.js";
import type { AlignedStrokeOptions } from "./options.js";
import { variableStroke } from "./variable/stroke.js";

/**
 * A stroke placed inside, outside, left or right of its path (Stroke
 * Alignment).
 */
export function alignedStroke(
	input: PathInput,
	options: AlignedStrokeOptions = {}
): CurvePath {
	const align = options.align ?? "center";
	const w = options.width ?? 1;
	const path = toCurvePath(input).filter(c => c.curves.length > 0);

	const base = {
		join: options.join ?? "miter",
		miterLimit: options.miterLimit,
		tolerance: options.tolerance
	};

	if (align === "left" || align === "right") {
		const side = align === "left" ? [ w, 0 ] as const : [ 0, w ] as const;

		return variableStroke(
			path,
			{
				...base,
				width: () => side,
				startCap: options.cap === "square" || options.cap === "round"
					? options.cap
					: "butt",
				endCap: options.cap === "square" || options.cap === "round"
					? options.cap
					: "butt"
			}
		);
	}

	const caps = options.cap ?? "butt";

	if (align === "center") {
		return variableStroke(
			path,
			{ ...base, width: w, startCap: caps, endCap: caps }
		);
	}

	const closed = path.filter(c => c.closed);
	const open = path.filter(c => !c.closed);
	const parts: CurvePath[] = [];

	if (closed.length) {
		// The band reaching `w` to both sides, cut down to the inside or the
		// outside.
		const wide = variableStroke(closed, { ...base, width: 2 * w });
		const fill = removeOverlaps(closed);

		parts.push(align === "inside"
			? intersect([ wide, fill ])
			: subtract(wide, [ fill ]));
	}

	if (open.length) {
		parts.push(variableStroke(
			open,
			{ ...base, width: w, startCap: caps, endCap: caps }
		));
	}

	return parts.length === 1 ? parts[ 0 ] : unite(parts);
}
