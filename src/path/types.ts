/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ArcInfo, CurvePath } from "../geometry/types.js";
import type { PATH } from "./brand.js";
import type { Segment, Contour } from "../types.js";

/**
 * A cubic bezier segment (control points + end point).
 */
export type Cubic = {
	// First control point
	x1: number; y1: number;
	// Second control point
	x2: number; y2: number;
	// End point
	x: number; y: number;
	/**
	 * The exact arc piece this cubic approximates (absent for degenerate
	 * radii).
	 */
	arc?: ArcInfo;
};

/**
 * `M`/`m`: start a new subpath at (x, y).
 */
export type MoveTo = {
	x: number;
	y: number;
	relative?: boolean;
};

/**
 * `L`/`l`: straight line to (x, y).
 */
export type LineTo = {
	x: number;
	y: number;
	relative?: boolean;
};

/**
 * `H`/`h`: horizontal line to x.
 */
export type HorizontalTo = {
	x: number;
	relative?: boolean;
};

/**
 * `V`/`v`: vertical line to y.
 */
export type VerticalTo = {
	y: number;
	relative?: boolean;
};

/**
 * `C`/`c`: cubic Bézier with controls (cx1, cy1), (cx2, cy2) to (x, y).
 */
export type CubicTo = {
	cx1: number;
	cy1: number;
	cx2: number;
	cy2: number;
	x: number;
	y: number;
	relative?: boolean;
};

/**
 * `S`/`s`: cubic Bézier whose first control reflects the previous one.
 */
export type SmoothCubicTo = {
	cx2: number;
	cy2: number;
	x: number;
	y: number;
	relative?: boolean;
};

/**
 * `Q`/`q`: quadratic Bézier with control (cx, cy) to (x, y).
 */
export type QuadraticTo = {
	cx: number;
	cy: number;
	x: number;
	y: number;
	relative?: boolean;
};

/**
 * `T`/`t`: quadratic Bézier whose control reflects the previous one.
 */
export type SmoothQuadraticTo = {
	x: number;
	y: number;
	relative?: boolean;
};

/**
 * `A`/`a`: elliptical arc to (x, y).
 */
export type ArcTo = {
	rx: number;
	ry: number;
	rotation: number;
	largeArc: boolean;
	sweep: boolean;
	x: number;
	y: number;
	relative?: boolean;
};

/**
 * `Z`/`z`: close the current subpath (`relative` marks `z`; both mean the
 * same).
 */
export type Close = {
	relative?: boolean;
};

/**
 * A path command as a typed node (`relative` marks lowercase commands).
 */
export type PathNode = ({ type: "move"; } & MoveTo)
	| ({ type: "line"; } & LineTo)
	| ({ type: "horizontal"; } & HorizontalTo)
	| ({ type: "vertical"; } & VerticalTo)
	| ({ type: "cubic"; } & CubicTo)
	| ({ type: "smoothCubic"; } & SmoothCubicTo)
	| ({ type: "quadratic"; } & QuadraticTo)
	| ({ type: "smoothQuadratic"; } & SmoothQuadraticTo)
	| ({ type: "arc"; } & ArcTo)
	| ({ type: "close"; } & Close);

/** @internal */
export interface PathCache {
	/** Cached curve representation. Callers must not mutate it. */
	curves(): CurvePath;
	/** Cached segments. Callers must not mutate them. */
	segments(): readonly Segment[];
	/** Cached contours. Callers must not mutate them. */
	contours(): readonly Contour[];
}

/** @internal */
export interface Branded {
	readonly [ PATH ]: PathCache;
}

export type Source = { kind: "string"; d: string }
	| { kind: "segments"; segments: readonly Segment[] }
	| { kind: "contours"; contours: readonly Contour[] }
	| { kind: "curves"; curves: CurvePath };
