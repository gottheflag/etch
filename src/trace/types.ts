/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../geometry/types.js";
import type { Primitive } from "../geometry/recognize/types.js";

/** Result of {@link traceCenterlines}. */
export interface Centerlines {
	/** Open (or closed, for loops) centre lines. */
	path: CurvePath;
	/** Mean stroke width along each contour of `path`, pixels. */
	widths: number[];
	/** Mean stroke width overall (weighted by length). */
	width: number;
}

/** A colour layer (see {@link traceColors}). */
export interface ColorLayer {
	/** `#rrggbb`. */
	color: string;
	rgb: RGB;
	/** The layer's outline. */
	path: CurvePath;
	/** Pixels of exactly this colour (after quantization). */
	pixels: number;
}

/** Pixels: row-major, `channels` bytes per pixel. */
export interface ImageInput {
	width: number;
	height: number;
	/**
	 * Row-major pixel data. Default layout RGBA (`channels: 4`), like
	 * `ImageData`.
	 */
	data: ArrayLike<number>;
	/**
	 * 1 (gray), 2 (gray + alpha), 3 (RGB) or 4 (RGBA, default). Byte values
	 * 0…255.
	 */
	channels?: 1 | 2 | 3 | 4;
}

/**
 * A scalar field over the pixels: `width × height` values in [0, 1], 1 = ink.
 */
export interface Field {
	width: number;
	height: number;
	data: Float32Array;
}

/** What a pixel's "ink" is (see {@link inkField}). */
export type InkSource =
	/**
	 * Darkness over a white background: 1 − luminance (alpha composited over
	 * white). Default.
	 */
	"luminance"
	/** Opacity. */
	| "alpha"
	/**
	 * Closeness to a colour, `[r, g, b]` bytes: 1 at the colour, 0 at RGB
	 * distance `spread` (default 128) or beyond.
	 */
	| { color: readonly [ number, number, number ]; spread?: number };

/** An RGB colour, bytes. */
export type RGB = readonly [ number, number, number ];

/** Result of {@link quantize}. */
export interface Quantized {
	/** The colours found (or given). */
	palette: RGB[];
	/** Palette index per pixel; `-1` for (mostly) transparent pixels. */
	index: Int16Array;
	/** Pixels per palette entry. */
	counts: number[];
}

/** A shape found by {@link detectShapes}. */
export interface DetectedShape {
	primitive: Primitive;
	/** The primitive as a path (positive orientation). */
	path: CurvePath;
	/** Whether it is the outline of a hole (empty inside, ink around it). */
	hole: boolean;
}

/** What a stroke became (see {@link cleanSketch}). */
export type SketchKind = "line" | "ellipse" | "rect" | "polygon" | "curve";

/** One cleaned stroke. */
export interface CleanStroke {
	kind: SketchKind;
	path: CurvePath;
	/** The recognized primitive (closed shapes). */
	primitive?: Primitive;
	/** Whether the stroke was closed. */
	closed: boolean;
}

export interface Chain {
	pixels: number[];
	closed: boolean;
	degA: number;
	degB: number;
}
