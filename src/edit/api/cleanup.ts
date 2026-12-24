/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { repairPath } from "../../geometry/validate/repair.js";
import { recognizeArcs as recognizeArcCurves } from "../../geometry/recognize/arcs.js";
import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import { type ValidateOptions } from "../../geometry/validate/options.js";
import { type PathIssue } from "../../geometry/validate/types.js";
import { type RecognizeArcsOptions } from "../../geometry/recognize/options.js";
import { cleanPath } from "../clean.js";
import { normalizePath } from "../normalize.js";
import type {
	CleanOptions,
	NormalizeOptions,
	SimplifyOptions
} from "../options.js";
import { simplify as simplifyCurves } from "../simplify.js";

/**
 * Lossless cleanup: drops zero-length curves and empty contours, turns
 * straight cubics into lines, and joins collinear lines and cubics that are
 * parts of one cubic. The geometry does not change (compare {@link simplify}).
 */
export function clean(path: PathInput, options: CleanOptions = {}): Path {
	return Path.fromCurves(cleanPath(path, options));
}

/**
 * Repair invalid geometry without changing the shape beyond `tolerance`
 * (non-finite points, zero-length and tiny curves, gaps, invalid arc data,
 * empty contours) and list every fix. See `Geometry.validate` for finding
 * problems without changing anything.
 */
export function repair(
	path: PathInput,
	options: ValidateOptions = {}
): { path: Path; fixes: PathIssue[] } {
	const r = repairPath(path, options);

	return {
		path: Path.fromCurves(r.path),
		fixes: r.fixes
	};
}

/**
 * Turn cubics that follow circles or ellipses within `tolerance` into exact
 * arcs.
 */
export function recognizeArcs(
	path: PathInput,
	options: RecognizeArcsOptions = {}
): Path {
	return Path.fromCurves(recognizeArcCurves(path, options));
}

/**
 * Repair, then losslessly clean a path (optionally recognizing arcs): a
 * consistent form with the same shape.
 */
export function normalize(
	path: PathInput,
	options: NormalizeOptions = {}
): Path {
	return Path.fromCurves(normalizePath(path, options));
}

/**
 * Fewer anchors within `tolerance` of the original; corners, arcs and contours
 * are kept (Simplify).
 */
export function simplify(path: PathInput, options: SimplifyOptions = {}): Path {
	return Path.fromCurves(simplifyCurves(path, options));
}
