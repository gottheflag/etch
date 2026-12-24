/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Attributes } from "../xml/attribute/types.js";
import type { Tags } from "../svg/elements/types.js";
import type { Contour, Segment, Vector } from "../types.js";
import type { Cubic } from "../math/bezier/types.js";
import type { PathInput } from "../geometry/types.js";

/**
 * Corner shape at joints (`stroke-linejoin`). `"miter-clip"` (SVG 2) clips
 * the miter at the miter limit instead of falling back to a bevel.
 */
export type LineJoin = "miter" | "round" | "bevel" | "miter-clip";

/** Shape drawn at the ends of open subpaths (`stroke-linecap`). */
export type LineCap = "butt" | "round" | "square";

/**
 * Result of {@link outlineStroke}: the filled outline of a stroke.
 *
 * The outline must be filled with `fill-rule="nonzero"`. It is made of
 * closed contours that may overlap each other (e.g. where a path crosses
 * itself); overlaps always have the same orientation, so they never cancel
 * out under the nonzero rule. Overlaps are not merged.
 */
export interface StrokeOutline {
	/** Path data (`M`, `L`, `C`, `Z` only, absolute coordinates). */
	d: string;
	/** The same outline as absolute path segments. */
	segments: Segment[];
	/** The same outline as closed contours (on/off-curve points). */
	contours: Contour[];
}

/** Where a stroke lies relative to its path. */
export type StrokeAlignment = "center" | "inside" | "outside" | "left" | "right";

/** Element attributes as parsed by etch, or a plain name → value map. */
export type AttributeSource = Attributes | Readonly<Record<string, string | undefined>>;

/** Tag names accepted by {@link outlineElement}. */
export type StrokableTag = "path" | Tags;

/** A smooth parametric curve on some parameter interval. */
export interface ParametricCurve {
	/** Point at `t`. */
	at(t: number): Vector;
	/** Derivative at `t` (magnitude may be approximate; direction matters). */
	d1(t: number): Vector;
	/**
	 * Unit tangent at `t`; `side` selects the one-sided limit at points where
	 * the derivative vanishes.
	 */
	tangent(t: number, side: "before" | "after"): Vector | null;
}

/** A closed output contour: a start point and a chain of segments. */
export interface OutContour {
	start: Vector;
	segments: Cubic[];
}

/** Resolved stroke parameters. @internal */
export interface StrokeParams {
	halfWidth: number;
	join: LineJoin;
	cap: LineCap;
	miterLimit: number;
	tolerance: number;
}

/** A width at a position along a subpath (as a fraction 0–1 of its length). */
export interface WidthStop {
	/** Position along the subpath, 0 (start) to 1 (end). */
	at: number;
	/** Full width there. */
	width: number;
	/**
	 * Distance on the left side, as seen on screen when travelling along the
	 * path (overrides `width / 2`).
	 */
	left?: number;
	/** Distance on the right side (overrides `width / 2`). */
	right?: number;
}

/**
 * Width along a subpath: a constant, stops interpolated between (like
 * Illustrator's width points), or a function of the position (0–1) returning
 * the full width or `[left, right]` half widths.
 */
export type WidthProfile = number | readonly WidthStop[] | ((
	at: number
) => number | readonly [ number, number ]);

/** A cap: an SVG cap name, or a shape drawn at the end. */
export type CapStyle = LineCap | CapShape;

/**
 * A custom cap: a closed shape in the end's own frame — origin at the
 * middle of the end, x pointing out along the path, y towards the right
 * side (as on screen, y down), in units of the stroke width there.
 * `"M0 -0.5H0.5L1 0L0.5 0.5H0Z"`
 * is a pointed cap; `"M0 -1L1.5 0L0 1Z"` an arrowhead.
 */
export interface CapShape {
	shape: PathInput;
}

export type Half = [ number, number ];
