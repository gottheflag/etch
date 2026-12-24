/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Box } from "../geometry/types.js";
import type { FillRule } from "../geometry/types.js";
import type { PathfinderReport, CurveSource } from "./types.js";

/** Options shared by all boolean operations. */
export interface PathfinderOptions {
	/**
	 * Default fill rule for operands that do not specify one. Default
	 * `"nonzero"`.
	 */
	fillRule?: FillRule;
	/**
	 * Distance under which points are merged into one vertex. Defaults to
	 * `1e-7 ×` the size of the geometry (never below what its coordinates can
	 * resolve).
	 */
	tolerance?: number;
	/**
	 * Called once with a {@link PathfinderReport} describing how confidently
	 * the operation was resolved (precision diagnostics).
	 */
	report?: (report: PathfinderReport) => void;
	/**
	 * Called with where every curve of the result comes from:
	 * `sources[contour][curve]` is the input operand, contour, curve and
	 * parameter range, or `null` for a straight line joined from collinear
	 * pieces of different inputs (Boolean Provenance). Supported by the
	 * single-result operations and `slice`.
	 */
	provenance?: (sources: Array<Array<CurveSource | null>>) => void;
}

/** Options for {@link merge}. */
export interface MergeOptions extends PathfinderOptions {
	/**
	 * Group key per operand (typically its fill). Operands with equal keys are
	 * merged after trimming. Default: every operand is its own group (same as
	 * trim).
	 */
	groups?: readonly unknown[];
}

/** Options for {@link slice}. */
export interface SliceOptions extends Omit<PathfinderOptions, "provenance"> {
	/**
	 * Called with where every curve of every piece comes from:
	 * `sources[piece][contour][curve]`. Curves on a blade have
	 * `operand: -1` and the blade's index in `blade`.
	 */
	provenance?: (sources: Array<Array<Array<CurveSource | null>>>) => void;
}

/** Options for {@link splitGrid}. */
export interface SplitGridOptions extends PathfinderOptions {
	/** Number of rows (a positive integer). */
	rows: number;
	/** Number of columns (a positive integer). */
	columns: number;
	/**
	 * Space between cells: one value for both directions, or `{ x, y }`.
	 * Default `0`.
	 */
	gap?: number | { x?: number; y?: number };
	/**
	 * The area divided into cells. Default: the bounds of the shape's filled
	 * region.
	 */
	bounds?: Box;
}

/** Options for {@link collisions}. */
export interface CollisionOptions extends PathfinderOptions {
	/**
	 * Report touching pairs (outlines meet, no shared area). Default `true`.
	 */
	touching?: boolean;
}
