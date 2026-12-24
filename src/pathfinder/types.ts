/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
	PathInput,
	Curve,
	CurvePath,
	CurveContour
} from "../geometry/types.js";
import type { Vector } from "../types.js";
import type { FillRule } from "../geometry/types.js";

/**
 * An operand of a boolean operation: geometry plus the fill rule it is filled
 * with.
 */
export interface Operand {
	/** The geometry. Open subpaths are implicitly closed (fill semantics). */
	path: PathInput;
	/**
	 * Fill rule of this operand. Default: the operation's `fillRule`, else
	 * `"nonzero"`.
	 */
	fillRule?: FillRule;
}

/** Anything accepted as an operand. */
export type OperandInput = PathInput | Operand;

/** Where a result curve comes from in the input. */
export interface CurveSource extends SourceInfo {
	/** Parameter range on the input curve (`t0 > t1` never; see `reversed`). */
	t0: number;
	t1: number;
	/** `true` when the result runs against the input curve. */
	reversed: boolean;
}

/**
 * Precision diagnostics of one Pathfinder operation. `exact` is `true` when
 * nothing had to be decided within the tolerance: every vertex was shared
 * by construction or met within `tolerance`, every piece had an unambiguous
 * inside and outside, and every selected piece closed into a contour.
 */
export interface PathfinderReport {
	/** Vertex merge tolerance used, in user units. */
	tolerance: number;
	/** Vertices of the arrangement. */
	vertices: number;
	/** Outline pieces of the arrangement. */
	pieces: number;
	/** Largest distance a curve end was moved to meet a shared vertex. */
	maxSnap: number;
	/**
	 * Pieces whose sides could not be classified unanimously (sampled near
	 * other outlines).
	 */
	ambiguousSides: number;
	/**
	 * Selected pieces left out because they did not close into a contour (would
	 * be a silent partial result).
	 */
	unlinked: number;
	/**
	 * Contours dropped because they enclosed no more than the tolerance (debris
	 * from nearly coincident outlines).
	 */
	slivers: number;
	/** `true` when `ambiguousSides` and `unlinked` are zero. */
	exact: boolean;
}

/** Where a piece came from, used to merge pieces back into original curves. */
export interface Origin {
	/** Index of the source curve in the arrangement's source list. */
	source: number;
	/** Start parameter on the source curve. */
	t0: number;
	/** End parameter on the source curve. */
	t1: number;
}

/**
 * Where a source curve comes from in the input: operand, contour and curve
 * index. The implicit closing segment of a contour has index
 * `curves.length`. Blade curves of `slice` have `operand: -1` and `blade`.
 */
export interface SourceInfo {
	/** Operand index, or `-1` for a blade. */
	operand: number;
	/** Blade index (slice only). */
	blade?: number;
	/** Contour index in the operand (or blade). */
	contour: number;
	/** Curve index in the contour. */
	curve: number;
}

/** One piece of outline between two vertices. */
export interface Piece {
	/** Geometry (endpoints snapped to the vertices). */
	curve: Curve;
	/** Start vertex index. */
	from: number;
	/** End vertex index. */
	to: number;
	/**
	 * Operands covering the region left of the piece (left normal `(-ty, tx)`).
	 */
	left: Coverage;
	/** Operands covering the region right of the piece. */
	right: Coverage;
	/**
	 * Whether the piece comes from a cut curve (see {@link arrange}) rather
	 * than an operand outline.
	 */
	cut: boolean;
	/** Origin on the source curve. */
	origin: Origin;
}

/** The computed arrangement. */
export interface Arrangement {
	/** Vertex positions. */
	nodes: Vector[];
	/** Outline pieces (deduplicated). */
	pieces: Piece[];
	/** Source curves (closed fill contours of all operands). */
	sources: Curve[];
	/**
	 * Where each source curve comes from in the input, parallel to `sources`.
	 */
	provenance: SourceInfo[];
	/** Number of operands. */
	count: number;
	/** Vertex merge tolerance used. */
	tolerance: number;
	/** Diagnostics collected while building and using the arrangement. */
	report: PathfinderReport;
}

/** A region produced by {@link divide}. */
export interface CurveFace {
	/** Closed contours of the region (outer contour first, then holes). */
	path: CurvePath;
	/** Indices of the operands covering this region. */
	operands: number[];
	/** Index of the topmost covering operand (paint order: last is top). */
	top: number;
}

/** One filled region found by {@link boundaries}. */
export interface Boundary {
	/** The outer boundary (counter-clockwise in y-up, clockwise on screen). */
	outer: CurveContour;
	/** Its holes (opposite orientation). */
	holes: CurveContour[];
	/** Filled area (outer minus holes). */
	area: number;
}

/** A non-empty cell produced by {@link splitGrid}. */
export interface GridCell {
	/** Row index, from the top. */
	row: number;
	/** Column index, from the left. */
	column: number;
	/**
	 * The part of the shape inside the cell (outer contours first per region,
	 * holes kept).
	 */
	path: CurvePath;
}

/** Result of {@link overlap}. */
export interface Overlap {
	/** Filled area of `a`. */
	areaA: number;
	/** Filled area of `b`. */
	areaB: number;
	/** Area covered by both. */
	intersection: number;
	/** Area covered by either. */
	union: number;
	/**
	 * `intersection / areaA`: the share of `a` covered by `b` (0 when `a` is
	 * empty).
	 */
	ofA: number;
	/** `intersection / areaB`: the share of `b` covered by `a`. */
	ofB: number;
	/** `intersection / union` (intersection over union, Jaccard index). */
	iou: number;
}

/** How two shapes meet (see {@link collisions}). */
export type CollisionKind =
	/** The fills share area. */
	"overlap"
	/** The outlines meet but no area is shared. */
	| "touch"
	/** One shape lies wholly inside the other (`a` is the outer one). */
	| "contain";

/** One colliding pair (see {@link collisions}). */
export interface Collision {
	/** Index of the first shape. */
	a: number;
	/** Index of the second shape. */
	b: number;
	kind: CollisionKind;
	/** Shared area (0 for `"touch"`). */
	area: number;
}

/** One region (face) of the arrangement. */
export interface RegionFace {
	/** Index in `faces`. */
	id: number;
	/** The region: outer contour first, then holes. */
	path: CurvePath;
	/** Operands covering the region (in paint order). */
	operands: number[];
	/** Topmost covering operand. */
	top: number;
	/** Absolute area. */
	area: number;
	/** Edges on the region's boundary. */
	edges: number[];
	/** Faces sharing at least one edge with this one. */
	neighbors: number[];
}

/** One edge between two regions (or a region and the outside). */
export interface RegionEdge {
	/** Index in `edges`. */
	id: number;
	/** Geometry, from vertex `from` to vertex `to`. */
	curve: Curve;
	/** Start vertex. */
	from: number;
	/** End vertex. */
	to: number;
	/** Face on the left (`-1` outside every operand). */
	left: number;
	/** Face on the right (`-1` outside every operand). */
	right: number;
	/** The input curve the edge lies on. */
	source: CurveSource;
}

/** The region graph built by {@link regionGraph}. */
export interface RegionGraph {
	vertices: Vector[];
	edges: RegionEdge[];
	faces: RegionFace[];
	/** Precision diagnostics of the arrangement. */
	report: PathfinderReport;
	/** @internal The arrangement behind the graph. */
	arrangement: Arrangement;
}

/** A shape produced by {@link buildShapes}. */
export interface BuiltShape {
	/** The shape (outer contours and holes). */
	path: CurvePath;
	/** The faces it is made of. */
	faces: number[];
	/** Topmost operand among those faces (for its style). */
	top: number;
}

/** A directed piece ready for linking. */
export interface Directed {
	curve: Curve;
	from: number;
	to: number;
	origin: Origin;
	/** `true` when the piece runs against its source curve. */
	reversed: boolean;
	/**
	 * Index of the same piece in the opposite direction, when both directions
	 * are linked (cut edges between two faces). Linking never turns back onto
	 * it.
	 */
	twin?: number;
	/** Index of the arrangement piece this comes from (region graph). */
	piece?: number;
}

/**
 * The set of operands covering a region, as a bit set: bit `i` is set when
 * operand `i` covers it. A `bigint`, so there is no limit on the number of
 * operands.
 */
export type Coverage = bigint;
