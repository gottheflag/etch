/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { splitCurve } from "../geometry/curve/split.js";
import type { PathInput, CurvePath } from "../geometry/types.js";
import type { PathLocation } from "../geometry/types.js";

/**
 * Insert an anchor at a location without changing the shape (Add Anchor
 * Point). Returns a new path; the new anchor is the start of curve
 * `loc.curve + 1` of that contour.
 */
export function splitAt(input: PathInput, loc: PathLocation): CurvePath {
	const path = toCurvePath(input);
	const c = path[ loc.contour ];
	const s = c?.curves[ loc.curve ];

	if (!s || loc.t <= 0 || loc.t >= 1) {
		return path;
	}

	const [ a, b ] = splitCurve(s, loc.t);

	c.curves.splice(loc.curve, 1, a, b);

	return path;
}

/** Alias of {@link splitAt}. */
export const insertAnchor = splitAt;
