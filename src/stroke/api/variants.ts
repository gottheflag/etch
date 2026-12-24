/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import type { Matrix } from "../../transform/matrix/types.js";
import { alignedStroke } from "../aligned.js";
import { nonScalingStroke } from "../non-scaling.js";
import type {
	VariableStrokeOptions,
	AlignedStrokeOptions,
	StrokeOptions
} from "../options.js";
import { variableStroke } from "../variable/stroke.js";

/**
 * A stroke whose width varies along each subpath — width points, tapers,
 * pressure, asymmetric sides — with joins and caps (including custom cap
 * shapes). Returns a clean filled outline.
 *
 * @example
 * ```ts
 * Stroke.variable(path, { width: [ { at: 0, width: 0 }, { at: 0.5, width: 12 }, { at: 1, width: 0 } ], startCap: "round", endCap: "round" });
 * ```
 */
export function variable(
	path: PathInput,
	options: VariableStrokeOptions = {}
): Path {
	return Path.fromCurves(variableStroke(path, options));
}

/**
 * A stroke inside, outside, left or right of its path (Stroke Alignment). Clean
 * filled outline.
 */
export function aligned(
	path: PathInput,
	options: AlignedStrokeOptions = {}
): Path {
	return Path.fromCurves(alignedStroke(path, options));
}

/**
 * The outline of a non-scaling stroke (`vector-effect: non-scaling-stroke`):
 * the width applies after `transform`; the result is in the path's own
 * coordinates.
 */
export function nonScaling(
	path: PathInput,
	transform: Matrix,
	options: StrokeOptions = {}
): Path {
	return Path.fromCurves(nonScalingStroke(path, transform, options));
}
