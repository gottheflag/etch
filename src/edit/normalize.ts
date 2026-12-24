/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath, PathInput } from "../geometry/types.js";
import { repairPath } from "../geometry/validate/repair.js";
import { recognizeArcs } from "../geometry/recognize/arcs.js";
import { cleanPath } from "./clean.js";
import type { NormalizeOptions } from "./options.js";

/**
 * A clean, consistent form of a path without changing its shape:
 * invalid geometry repaired (see `repairPath`), then a lossless cleanup
 * (see `cleanPath`): no zero-length curves, no gaps, no empty contours,
 * collinear lines and split curves joined, straight cubics as lines, and
 * optionally arcs recognized. Running it twice gives the same result.
 */
export function normalizePath(
	input: PathInput,
	options: NormalizeOptions = {}
): CurvePath {
	let path = repairPath(input, { tolerance: options.tolerance }).path;

	if (options.arcs !== undefined) {
		path = recognizeArcs(path, { tolerance: options.arcs });
	}

	return cleanPath(path, { tolerance: options.tolerance });
}
