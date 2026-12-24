/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Pathfinder: boolean operations on filled paths (Illustrator **Pathfinder**).
 *
 * Operands are any path input, or `{ path, fillRule }`. Results are clean
 * (contours never overlap), so they fill the same under `nonzero` and
 * `evenodd`. Operands are in paint order: the last one is on top.
 *
 * @example
 * import { Path, Pathfinder } from "@gottheflag/etch";
 *
 * const square = Path.parse("M0 0 H100 V100 H0 Z");
 * const united = Pathfinder.unite([ square, Path.parse("M50 50 H150 V150 H50
 * Z") ]);
 * united.toString();
 *
 * @module
 */

export {
	unite,
	intersect,
	subtract,
	exclude,
	minusFront,
	minusBack,
	removeOverlaps
} from "./shape-modes.js";
export { divide, trim, merge, crop, outline } from "./pathfinders.js";
export { slice, splitGrid } from "./slice.js";
export { regions, boundaries } from "./regions.js";
export type {
	Operand,
	OperandInput,
	PathfinderReport,
	RegionEdge,
	CurveSource,
	SourceInfo,
	Overlap,
	Collision,
	CollisionKind
} from "../types.js";
export type {
	PathfinderOptions,
	MergeOptions,
	SliceOptions,
	SplitGridOptions,
	CollisionOptions
} from "../options.js";
export type { FillRule } from "../../geometry/types.js";
export { overlap } from "../overlap.js";
export { collisions } from "../collisions.js";
export type {
	Face,
	MergeGroup,
	OutlinePiece,
	GridCell,
	Region,
	Regions
} from "./types.js";
