/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Stylize effects: long shadows, extrusions and multiple outlines, built
 * exactly from the shape's outline.
 */

export { longShadow } from "./long-shadow.js";
export { extrude } from "./extrude.js";
export { multiOutline } from "./multi-outline.js";
export type {
	LongShadowOptions,
	ExtrudeOptions,
	MultiOutlineOptions
} from "./options.js";
export type { Extrusion, OutlineRing } from "./types.js";
