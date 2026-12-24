/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Curve, PathLocation } from "../types.js";

/** An intersection between two curves: parameters on both and the point. */
export interface CurveHit {
	/** Parameter on the first curve. */
	ta: number;
	/** Parameter on the second curve. */
	tb: number;
	/** Intersection point. */
	point: Vector;
	/**
	 * `true` when the hit bounds a stretch where the curves coincide (overlap
	 * end).
	 */
	overlap?: boolean;
}

/** An intersection between two paths (or within one path). */
export interface PathIntersection {
	/** The intersection point. */
	point: Vector;
	/** Location on the first path. */
	a: PathLocation;
	/** Location on the second path (the same path for self-intersections). */
	b: PathLocation;
	/**
	 * `true` when the location bounds a stretch where the outlines coincide.
	 */
	overlap?: boolean;
	/**
	 * How the outlines meet here:
	 * - `"crossing"`: they pass through each other;
	 * - `"tangent"`: they touch and stay on the same side (including touching
	 *   corners);
	 * - `"overlap"`: start or end of a stretch where they coincide;
	 * - `"endpoint"`: an open path starts or ends on the other outline.
	 */
	kind: IntersectionKind;
}

/** See {@link PathIntersection.kind}. */
export type IntersectionKind = "crossing" | "tangent" | "overlap" | "endpoint";

export interface Piece {
	c: Curve;
	t0: number;
	t1: number;
	box?: { x0: number; y0: number; x1: number; y1: number };
}

export interface Ref {
	contour: number;
	curve: number;
	c: Curve;
	box: { x0: number; y0: number; x1: number; y1: number };
}

export type Hit = Omit<PathIntersection, "kind">;
