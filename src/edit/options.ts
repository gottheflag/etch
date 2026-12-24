/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { FillRule } from "../geometry/types.js";
import type { LineJoin } from "../stroke/types.js";
import type { CornerKind } from "./types.js";

/** Options for {@link simplify}. */
export interface SimplifyOptions {
	/** Maximum deviation from the original. Default `0.5`. */
	tolerance?: number;
	/** Turning angle (degrees) kept as a corner. Default `45`. */
	cornerAngle?: number;
	/**
	 * Keep corners (anchors turning more than `cornerAngle`) in place. Default
	 * `true`.
	 */
	preserveCorners?: boolean;
	/**
	 * Keep exact arcs (`Curve.arc`) as arcs instead of refitting them as
	 * cubics. Default `true`.
	 */
	preserveArcs?: boolean;
}

/** Options for {@link cleanPath}. */
export interface CleanOptions {
	/**
	 * How far points may be from where the merged geometry puts them and
	 * still count as the same. Default: `1e-9` of the largest coordinate, so
	 * only numerically identical geometry is merged.
	 */
	tolerance?: number;
}

/** Options for {@link offsetPath}. */
export interface OffsetOptions {
	/** Corner style. Default `"miter"`. */
	join?: LineJoin;
	/** Miter limit (as in SVG). Default `4`. */
	miterLimit?: number;
	/**
	 * Accuracy for curves that are neither lines nor circular arcs, in user
	 * units. Default `|distance| / 200`.
	 */
	tolerance?: number;
	/** Fill rule of the input region. Default `"nonzero"`. */
	fillRule?: FillRule;
}

/** Options for {@link smoothJoints}. */
export interface SmoothOptions {
	/**
	 * Continuity to reach: `"g1"` (tangent) or `"g2"` (tangent and curvature).
	 * Default `"g1"`.
	 */
	continuity?: "g1" | "g2";
	/**
	 * Joints turning more than this many degrees are corners and stay as they
	 * are. Default `15`.
	 */
	angle?: number;
	/**
	 * Largest allowed change of the outline; a joint whose smoothing would move
	 * it further is left alone. Default: no limit.
	 */
	tolerance?: number;
}

/** Options for {@link normalizePath}. */
export interface NormalizeOptions {
	/**
	 * Distance up to which points count as the same. Default `1e-9 ×` the
	 * largest coordinate.
	 */
	tolerance?: number;
	/**
	 * Also turn cubics that follow circles or ellipses within this distance
	 * into exact arcs. Default: off.
	 */
	arcs?: number;
}

/** Options for {@link autoSmooth}. */
export interface AutoSmoothOptions {
	/**
	 * Anchors to smooth, as `[contour, anchor]` (anchor `i` starts curve `i`).
	 * Default: all.
	 */
	anchors?: ReadonlyArray<readonly [ number, number ]>;
	/**
	 * Handle length as a fraction of the distance to the neighbouring anchor.
	 * Default `1/3`.
	 */
	tension?: number;
}

/** Options for {@link reconstruct}. */
export interface ReconstructOptions {
	/**
	 * Open ends closer than this are joined. Default: 1e-6 of the path's size.
	 */
	gap?: number;
	/** Close an open chain whose ends meet within `gap`. Default `true`. */
	close?: boolean;
}

/** Options for {@link joinSmooth}. */
export interface JoinOptions {
	/**
	 * Continuity at both ends of the bridge: `"g0"` (straight line), `"g1"`,
	 * `"g2"`. Default `"g1"`.
	 */
	continuity?: "g0" | "g1" | "g2";
	/** Handle length of a G1 bridge as a fraction of the gap. Default `1/3`. */
	tension?: number;
}

/** Options for {@link extendPath}. */
export interface ExtendOptions {
	/** Which ends of open contours to extend. Default `"end"`. */
	at?: "start" | "end" | "both";
	/**
	 * `"line"`: straight along the end tangent; `"curve"`: continue the end
	 * curve itself (an arc stays on its circle, a cubic follows its own
	 * polynomial). Default `"line"`.
	 */
	mode?: "line" | "curve";
}

/** Options for {@link subdivide}. */
export interface SubdivideOptions {
	/** Largest distance of a piece from its chord. Default: none. */
	tolerance?: number;
	/** Largest turn of the tangent within a piece, in degrees. Default `30`. */
	maxAngle?: number;
	/** Longest piece. Default: none. */
	maxLength?: number;
}

/** Options for {@link resample}. */
export interface ResampleOptions {
	/** Distance between samples. */
	spacing?: number;
	/** Number of samples per contour (evenly spaced; overrides `spacing`). */
	count?: number;
	/**
	 * Adaptive density instead: samples closer where the path bends, so the
	 * polyline through them stays within this distance of the path.
	 */
	tolerance?: number;
}

/** Options for {@link fair}. */
export interface FairOptions {
	/**
	 * Largest distance the outline may move. Default: 1/500 of the path's size.
	 */
	tolerance?: number;
	/** Strength of the fairing, 0–1. Default `0.5`. */
	strength?: number;
	/** Corners sharper than this (degrees) are kept. Default `45`. */
	cornerAngle?: number;
}

/** Options for {@link shapeCorners}. */
export interface CornerOptions {
	/**
	 * `"round"` (fillet), `"chamfer"` (straight cut) or `"inverted"` (concave
	 * arc around the corner). Default `"round"`.
	 */
	kind?: CornerKind;
	/**
	 * Size: the distance cut from each side of the corner along the path, as
	 * one number, `[before, after]` for asymmetric corners, or a function of
	 * `(contour, anchor)` returning either (`0` keeps the corner).
	 */
	size: number | readonly [ number, number ] | ((
		contour: number,
		anchor: number
	) => number | readonly [ number, number ]);
	/**
	 * Only anchors turning more than this many degrees are corners. Default
	 * `1`.
	 */
	minAngle?: number;
}
