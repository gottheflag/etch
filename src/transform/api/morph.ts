/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import { type MorphOptions } from "../morph/options.js";
import { blend as blendPaths } from "../morph/blend.js";
import { morph as morphPaths } from "../morph/morph.js";

/**
 * **Path Morphing**: match the contours, points and holes of two shapes and
 * return the in-between shape at any `t` (0 → `from`, 1 → `to`).
 */
export function morph(
	from: PathInput,
	to: PathInput,
	options: MorphOptions = {}
): (t: number) => Path {
	const m = morphPaths(from, to, options);

	return t => Path.fromCurves(m(t));
}

/**
 * **Blend**: `steps` evenly spaced in-between shapes from `from` to `to` (ends
 * excluded).
 */
export function blend(
	from: PathInput,
	to: PathInput,
	steps: number,
	options: MorphOptions = {}
): Path[] {
	return blendPaths(from, to, steps, options).map(p => Path.fromCurves(p));
}
