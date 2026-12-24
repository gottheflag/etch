/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../types.js";

/** A translation. */
export interface Offset {
	dx: number;
	dy: number;
}

/** Alignment edges/centres. */
export type AlignMode = "left" | "center" | "right" | "top" | "middle" | "bottom";

/** Distribution modes. */
export type DistributeMode = "start" | "center" | "end" | "spacing";

/** Kinds of snap targets. */
export type SnapKind = "anchor" | "midpoint" | "center" | "bounds" | "intersection" | "path" | "grid";

/** A point that can be snapped to. */
export interface SnapTarget {
	point: Vector;
	kind: SnapKind;
	/** Index of the source path in the list given to {@link snapTargets}. */
	source?: number;
}

/** Result of {@link snapPoint}. */
export interface SnapResult {
	point: Vector;
	kind: SnapKind;
	distance: number;
	target?: SnapTarget;
}
