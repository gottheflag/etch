/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import { brushAlongPath } from "../brush.js";
import type { BrushOptions, PatternOptions } from "../options.js";
import { patternAlongPath } from "../pattern.js";

/** Bend a brush shape along each subpath (art brush). */
export function brush(
	path: PathInput,
	shape: PathInput,
	options: BrushOptions = {}
): Path {
	return Path.fromCurves(brushAlongPath(path, shape, options));
}

/** Repeat a tile along each subpath, placed rigidly or bent (pattern brush). */
export function pattern(
	path: PathInput,
	tile: PathInput,
	options: PatternOptions = {}
): Path {
	return Path.fromCurves(patternAlongPath(path, tile, options));
}
