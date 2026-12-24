/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Options for {@link recognizeArcs}. */
export interface RecognizeArcsOptions {
	/**
	 * Largest distance between the input and the recognized arcs. Default
	 * `1e-3`.
	 */
	tolerance?: number;
	/** Also recognize elliptical (not only circular) arcs. Default `true`. */
	ellipses?: boolean;
}

/** Options for {@link recognizeShape}. */
export interface RecognizeShapeOptions {
	/**
	 * Largest distance between the contour and the recognized primitive.
	 * Default `1e-3`.
	 */
	tolerance?: number;
}
