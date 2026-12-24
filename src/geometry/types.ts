/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Contour, Segment, Vector } from "../types.js";
import type { Path } from "../path/path.js";
import type { Cubic } from "../math/bezier/types.js";

/**
 * One segment of a path as a cubic Bézier.
 *
 * Straight segments are flagged with `line: true`; their control points sit on
 * the chord (at ⅓ and ⅔), so every curve can be evaluated as a cubic while
 * algorithms that care (intersections, serialization) can treat lines exactly.
 * Quadratics are stored exactly by degree elevation.
 */
export interface Curve {
	/** Start point (on-curve). */
	p0: Vector;
	/** First control point. */
	p1: Vector;
	/** Second control point. */
	p2: Vector;
	/** End point (on-curve). */
	p3: Vector;
	/** `true` for a straight segment. */
	line?: boolean;
	/**
	 * The exact elliptical arc this curve traces, when it is one (from SVG
	 * `A` commands, circles, ellipses, rounded corners and arc shapes). The
	 * control points are then the usual cubic approximation of the arc
	 * (radial error ≤ 0.03 % for a quarter turn), kept for code that only
	 * understands cubics; arc-aware operations (evaluation, splitting,
	 * intersections, area, bounds, transforms, serialization) use the arc.
	 *
	 * On an arc curve the parameter `t` is proportional to the angle:
	 * `θ = start + t · sweep`.
	 */
	arc?: ArcInfo;
}

/**
 * An elliptical arc: the points `center + R(rotation) · (rx cos θ, ry sin θ)`
 * for `θ` from `start` to `start + sweep`.
 */
export interface ArcInfo {
	/** Centre of the ellipse. */
	center: Vector;
	/** Radius along the ellipse's own x axis (> 0). */
	rx: number;
	/** Radius along the ellipse's own y axis (> 0). */
	ry: number;
	/** Rotation of the ellipse's x axis, in radians. */
	rotation: number;
	/** Parametric start angle, in radians. */
	start: number;
	/** Signed parametric sweep, in radians (|sweep| ≤ π/2 per curve). */
	sweep: number;
}

/**
 * A subpath: a start point followed by connected curves.
 *
 * `curves[i].p0` equals the end of the previous curve (or `start`). When
 * `closed` is true the last curve ends at `start`.
 */
export interface CurveContour {
	/** Start point of the subpath. */
	start: Vector;
	/** Connected curves in drawing order. */
	curves: Curve[];
	/** Whether the subpath is closed (`Z`). */
	closed: boolean;
}

/** A path as a list of subpaths. This is etch's working geometry model. */
export type CurvePath = CurveContour[];

/**
 * Any path geometry etch accepts: a {@link Path}, SVG path data, path segments,
 * on/off-curve contours, or a {@link CurvePath}.
 *
 * @remarks
 * Passing a `Path` reuses the representations it has already computed, so the
 * same path is never parsed twice.
 */
export type PathInput = Path | string | readonly Segment[] | readonly Contour[] | CurvePath;

/** SVG fill rule. */
export type FillRule = "nonzero" | "evenodd";

/** Axis-aligned rectangle. */
export interface Box {
	/** Left edge. */
	x: number;
	/** Top edge (smallest y). */
	y: number;
	/** Width (≥ 0). */
	width: number;
	/** Height (≥ 0). */
	height: number;
}

/** A location on a path: contour index, curve index and curve parameter. */
export interface PathLocation {
	/** Index of the contour in the path. */
	contour: number;
	/** Index of the curve in the contour. */
	curve: number;
	/** Curve parameter in `[0, 1]`. */
	t: number;
}

/** A subpath normalized to absolute cubic/line segments. @internal */
export interface Subpath {
	segments: Cubic[];
	closed: boolean;
	/** Start point (used for zero-length subpaths). */
	start: Vector;
	/**
	 * Whether at least one drawing command followed the moveto (zero-length
	 * subpaths get caps).
	 */
	drawn: boolean;
	/** Direction of a zero-length dash (square caps are oriented along it). */
	direction?: Vector;
}

/** What a contour is for the filled shape. */
export type ContourRole =
	/** The inside is filled and the outside is not: an outer boundary. */
	"outer"
	/** The inside is empty and the outside is filled: a hole. */
	| "hole"
	/**
	 * Filled on both sides or on neither: the contour changes nothing in the
	 * fill.
	 */
	| "none";

/** Nesting information for one contour (see {@link nesting}). */
export interface ContourNesting {
	/** Contour index. */
	contour: number;
	/** The smallest contour enclosing this one, or `-1`. */
	parent: number;
	/** Number of contours enclosing this one. */
	depth: number;
	/** Role in the filled shape under the fill rule. */
	role: ContourRole;
	/**
	 * `1` counter-clockwise (y-up) / clockwise on screen, `-1` the other way,
	 * `0` degenerate.
	 */
	orientation: 1 | -1 | 0;
	/** Absolute enclosed area. */
	area: number;
}

/**
 * Continuity level at a joint: `0` position only, `1` tangent direction, `2`
 * curvature too.
 */
export type ContinuityLevel = 0 | 1 | 2;

/** Continuity at one anchor where two curves meet. */
export interface Joint {
	/** Contour index. */
	contour: number;
	/**
	 * Anchor index: the joint between curve `anchor - 1` and curve `anchor`.
	 */
	anchor: number;
	/** The anchor point. */
	point: Vector;
	/** Highest continuity reached (within the options' tolerances). */
	level: ContinuityLevel;
	/**
	 * Turn of the tangent direction through the joint, in degrees (0 when
	 * smooth).
	 */
	angle: number;
	/** Signed curvature just before and just after the joint. */
	curvature: [ number, number ];
}

/** Result of {@link deviation}. */
export interface Deviation {
	/** Largest distance from a point of `a` to `b`. */
	aToB: number;
	/** Largest distance from a point of `b` to `a`. */
	bToA: number;
	/** `max(aToB, bToA)`: the (sampled) Hausdorff distance. */
	max: number;
	/** Where the largest distance occurs. */
	at: Vector;
}

export interface Indexed {
	c: Curve;
	x0: number;
	y0: number;
	x1: number;
	y1: number;
}
