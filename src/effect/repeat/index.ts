/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Repeat effects: copies of a shape around a circle, in a grid, mirrored or
 * scattered. Each copy carries its transform, so an editor can keep them as
 * live instances of the original.
 */

export { repeatRadial } from "./radial.js";
export { repeatGrid } from "./grid.js";
export { repeatMirror } from "./mirror.js";
export { scatter } from "./scatter.js";
export type {
	RepeatRadialOptions,
	RepeatGridOptions,
	RepeatMirrorOptions,
	ScatterOptions
} from "./options.js";
export type { RepeatCopy, GridCopy } from "./types.js";
