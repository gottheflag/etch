/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { InkSource, RGB } from "./types.js";

/** Options for fitting traced outlines (shared by the tracers). */
export interface FitTraceOptions {
	/**
	 * Largest distance between the fitted curves and the (filtered) outline,
	 * pixels. Default `0.5`.
	 */
	tolerance?: number;
	/** Pixel-noise filtering before fitting curved runs, 0…1. Default `0.5`. */
	smoothing?: number;
	/** Turns sharper than this (degrees) stay corners. Default `60`. */
	cornerAngle?: number;
	/**
	 * Outlines enclosing less than this many square pixels are dropped
	 * (speckles and pinholes). Default `4`.
	 */
	minArea?: number;
	/**
	 * Replace outlines that are circles, ellipses, rectangles or polygons
	 * (within `shapeTolerance`) with the exact primitive. Default `false`.
	 */
	shapes?: boolean;
	/** Tolerance of `shapes`, pixels. Default `1`. */
	shapeTolerance?: number;
}

/** Options for {@link traceBitmap}. */
export interface TraceOptions extends FitTraceOptions {
	/** What counts as ink. Default `"luminance"` (dark on light). */
	source?: InkSource;
	/**
	 * Ink level separating inside from outside, 0…1, or `"otsu"` (chosen
	 * from the image). Default `0.5`. A shape whose ink is well below 1 (a
	 * mid-tone colour under `"luminance"`) comes out slightly inside its
	 * edge at 0.5; `"otsu"` puts the level midway between the shape and its
	 * background, so the outline sits on the edge.
	 */
	threshold?: number | "otsu";
	/** Trace the background instead of the ink. Default `false`. */
	invert?: boolean;
}

/** Options for {@link traceCenterlines}. */
export interface CenterlineOptions extends TraceOptions {
	/**
	 * Side branches shorter than this many pixels are removed. Default: twice
	 * the stroke width.
	 */
	prune?: number;
}

/** Options for {@link traceColors}. */
export interface TraceColorsOptions extends FitTraceOptions {
	/** Number of colours to reduce to. Default `8`. */
	colors?: number;
	/** Use these colours instead of finding them. */
	palette?: readonly RGB[];
	/**
	 * `"stacked"` (default): layers are painted in order (most pixels first)
	 * and each one also covers the layers above it, so no gaps can open
	 * between colours. `"separate"`: each layer covers exactly its own
	 * pixels (neighbouring layers meet within the tolerance).
	 */
	mode?: "stacked" | "separate";
	/**
	 * Leave out the colour that covers most of the image's border. Default
	 * `false`.
	 */
	dropBackground?: boolean;
}

/** Options for {@link silhouette}. */
export interface SilhouetteOptions extends FitTraceOptions {
	/**
	 * How far (RGB distance, 0…441) a colour may be from the background and
	 * still count as background, for opaque images. Default `48`.
	 */
	backgroundTolerance?: number;
	/** Keep the holes of the subject. Default `false`: a solid silhouette. */
	holes?: boolean;
	/** Keep only the largest part. Default `false`. */
	largest?: boolean;
}

/** Options for {@link cleanSketch}. */
export interface SketchOptions {
	/**
	 * Largest distance between the samples and a recognized shape. Default: 4 %
	 * of the stroke's size, at least 2.
	 */
	tolerance?: number;
	/**
	 * Ends closer than this share of the stroke's size close the stroke.
	 * Default `0.12`.
	 */
	closeGap?: number;
	/**
	 * Snap line, ellipse and rectangle angles to multiples of this many
	 * degrees. Default `15`; `0` disables.
	 */
	snapAngle?: number;
	/**
	 * How far (degrees) an angle may be from a multiple of `snapAngle` to snap.
	 * Default `4`.
	 */
	snapTolerance?: number;
	/**
	 * Recognize shapes (otherwise every stroke is fitted as a curve). Default
	 * `true`.
	 */
	recognize?: boolean;
	/** Largest polygon recognized. Default `8` sides. */
	maxSides?: number;
}
