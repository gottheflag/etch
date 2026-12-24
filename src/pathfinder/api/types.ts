/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Path } from "../../path/path.js";
import type { Vector } from "../../types.js";
import type { RegionFace, RegionEdge, PathfinderReport } from "../types.js";

/** A region produced by {@link divide}. */
export interface Face {
	/** The region (outer contour first, then holes). */
	path: Path;
	/** Indices of the operands covering this region. */
	operands: number[];
	/** Index of the topmost covering operand. */
	top: number;
}

/** A group produced by {@link merge}. */
export interface MergeGroup {
	/** The group key (from `options.groups`). */
	key: unknown;
	/** Indices of the operands in this group. */
	operands: number[];
	/** Visible area of the group. */
	path: Path;
}

/** An outline piece produced by {@link outline}. */
export interface OutlinePiece {
	/** One open curve. */
	path: Path;
	/** Operands covering the left side (left normal `(-ty, tx)`). */
	left: number[];
	/** Operands covering the right side. */
	right: number[];
}

/** A non-empty cell produced by {@link splitGrid}. */
export interface GridCell {
	/** Row index, from the top. */
	row: number;
	/** Column index, from the left. */
	column: number;
	/** The part of the shape inside the cell, holes kept. */
	path: Path;
}

/** A face of {@link Regions}. */
export interface Region extends Omit<RegionFace, "path"> {
	/** The region (outer contour, then holes). */
	path: Path;
}

/** The region graph of a set of shapes (see {@link regions}). */
export interface Regions {
	/** Vertices where edges meet. */
	vertices: Vector[];
	/**
	 * Edges with the faces on both sides and the input curve they come from.
	 */
	edges: RegionEdge[];
	/** Every face bounded by the shapes' outlines. */
	faces: Region[];
	/** Precision diagnostics. */
	report: PathfinderReport;
	/** The face under a point, or `-1`. */
	faceAt(point: Vector): number;
	/** The outline of several faces merged into one shape. */
	merge(faces: readonly number[]): Path;
	/**
	 * Shape Builder: merge each group, delete `remove`, keep every other face
	 * as its own shape.
	 */
	build(
		options: {
			merge?: readonly (readonly number[])[];
			remove?: readonly number[];
		}
	): Array<{ path: Path; faces: number[]; top: number }>;
}
