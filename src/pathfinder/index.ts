/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Boolean path operations (Illustrator Pathfinder): unite, intersect,
 * subtract, exclude, divide, trim, merge, crop, outline and removeOverlaps.
 */

export { arrange } from "./arrangement/index.js";
export type {
	Arrangement,
	PathfinderReport,
	Operand,
	OperandInput,
	Origin,
	Piece,
	CurveFace,
	GridCell,
	Boundary,
	Coverage,
	RegionGraph,
	RegionFace,
	RegionEdge,
	BuiltShape,
	SourceInfo,
	CurveSource,
	Overlap,
	Collision,
	CollisionKind
} from "./types.js";
export type {
	PathfinderOptions,
	MergeOptions,
	SplitGridOptions,
	SliceOptions,
	CollisionOptions
} from "./options.js";
export {
	unite,
	intersect,
	subtract,
	exclude,
	minusFront,
	minusBack,
	removeOverlaps,
	simplifyRegion,
	divide,
	trim,
	merge,
	crop,
	outline,
	slice,
	splitGrid,
	splitRegions,
	boundaries
} from "./operations/index.js";
export {
	has as covers,
	members as coverageMembers,
	top as coverageTop
} from "./coverage.js";
export {
	regionGraph,
	faceAt,
	mergeFaces,
	buildShapes
} from "./regions/index.js";
export { overlap } from "./overlap.js";
export { collisions } from "./collisions.js";
