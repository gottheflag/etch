/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../geometry/types.js";
import type { Vector } from "../types.js";

/** Anchor kinds for {@link convertAnchor}. */
export type AnchorKind = "corner" | "smooth" | "symmetric";

/** A polyline produced by {@link flatten}. */
export interface FlatPolyline {
	/** The points, starting with the contour start. */
	points: Vector[];
	/** Whether the polyline is closed. */
	closed: boolean;
}

/** Result of {@link removeAnchors}. */
export interface RemoveAnchorsResult {
	path: CurvePath;
	/** Anchors removed, as `[contour, anchor]` in the input's numbering. */
	removed: Array<[ number, number ]>;
	/** Anchors kept because removing them would exceed `tolerance`. */
	kept: Array<[ number, number ]>;
	/**
	 * Distance between the result and the input outline (sampled Hausdorff).
	 */
	deviation: number;
}

/** A sample from {@link resample}. */
export interface Sample {
	x: number;
	y: number;
	/** Unit tangent. */
	tangent: Vector;
	/** Distance along the contour. */
	distance: number;
}

/** Corner shapes for {@link shapeCorners}. */
export type CornerKind = "round" | "chamfer" | "inverted";
