/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import { slice as sliceCurves } from "../operations/slice.js";
import { splitGrid as splitGridCurves } from "../operations/split-grid.js";
import type { SliceOptions, SplitGridOptions } from "../options.js";
import type { OperandInput } from "../types.js";
import type { GridCell } from "./types.js";

/**
 * Cut a shape along one or more blades into separate pieces (**Slice** /
 * knife). Cuts have zero width: neighbouring pieces share the same edge, so
 * no material is lost. Blades may be open or closed, cross each other or
 * themselves, and pass through holes; parts of a blade that end inside the
 * shape without reaching another edge are ignored.
 *
 * @example
 * ```ts
 * const [ left, right ] = Pathfinder.slice(Shape.rect({ width: 100, height: 100 }), "M50 -10V110");
 * ```
 */
export function slice(
	shape: OperandInput,
	blades: PathInput | readonly PathInput[],
	options: SliceOptions = {}
): Path[] {
	return sliceCurves(
		shape,
		blades,
		options
	).map(path => Path.fromCurves(path));
}

/**
 * Cut the filled region of a shape into a grid of cells (**Split Grid**).
 * Each cell is the exact part of the shape inside its rectangle (curves and
 * holes kept); cells the shape does not reach are left out. Without a gap,
 * neighbouring cells share their edges exactly.
 *
 * @example
 * ```ts
 * const cells = Pathfinder.splitGrid(shape, { rows: 3, columns: 4, gap: { x: 8, y: 4 } });
 * ```
 */
export function splitGrid(
	shape: OperandInput,
	options: SplitGridOptions
): GridCell[] {
	return splitGridCurves(shape, options).map(cell => ({
		...cell,
		path: Path.fromCurves(cell.path)
	}));
}
