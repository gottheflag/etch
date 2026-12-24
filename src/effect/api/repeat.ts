/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import { repeatGrid as repeatGridCurves } from "../repeat/grid.js";
import { repeatMirror as repeatMirrorCurves } from "../repeat/mirror.js";
import type {
	RepeatGridOptions,
	RepeatMirrorOptions,
	RepeatRadialOptions,
	ScatterOptions
} from "../repeat/options.js";
import { repeatRadial as repeatRadialCurves } from "../repeat/radial.js";
import { scatter as scatterCurves } from "../repeat/scatter.js";
import type { GridCopy, RepeatCopy } from "../repeat/types.js";

/**
 * Copies around a circle, each turned to face the centre (**Radial
 * Repeat**).
 *
 * @example
 * ```ts
 * const petals = Effect.repeatRadial(petal, { count: 12 });
 * ```
 */
export function repeatRadial(
	input: PathInput,
	options: RepeatRadialOptions
): RepeatCopy<Path>[] {
	return repeatRadialCurves(input, options).map(c => ({
		...c,
		path: Path.fromCurves(c.path)
	}));
}

/**
 * Copies in rows and columns, optionally staggered (**Grid Repeat**).
 *
 * @example
 * ```ts
 * const tiles = Effect.repeatGrid(tile, { rows: 4, columns: 6, gap: 2, shift: { x: 10 } });
 * ```
 */
export function repeatGrid(
	input: PathInput,
	options: RepeatGridOptions
): GridCopy<Path>[] {
	return repeatGridCurves(input, options).map(c => ({
		...c,
		path: Path.fromCurves(c.path)
	}));
}

/**
 * The shape and its mirror image across a line (**Mirror Repeat**).
 *
 * @example
 * ```ts
 * const [ half, other ] = Effect.repeatMirror(half, { axis: { point: { x: 100, y: 0 }, angle: 90 } });
 * ```
 */
export function repeatMirror(
	input: PathInput,
	options: RepeatMirrorOptions = {}
): RepeatCopy<Path>[] {
	return repeatMirrorCurves(input, options).map(c => ({
		...c,
		path: Path.fromCurves(c.path)
	}));
}

/**
 * Copies spread along a path or inside a shape, with seeded random scale
 * and rotation (**Scatter**).
 *
 * @example
 * ```ts
 * const confetti = Effect.scatter(dot, { count: 40, inside: card, scale: [ 0.5, 1.5 ], rotation: [ 0, 360 ] });
 * ```
 */
export function scatter(
	input: PathInput,
	options: ScatterOptions
): RepeatCopy<Path>[] {
	return scatterCurves(input, options).map(c => ({
		...c,
		path: Path.fromCurves(c.path)
	}));
}
