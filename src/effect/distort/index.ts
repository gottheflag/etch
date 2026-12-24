/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Distort effects: change the outline itself (zig-zag, roughen, pucker and
 * bloat, scallops). They work on open paths as well as closed ones.
 */

export { zigZag } from "./zig-zag.js";
export { roughen } from "./roughen.js";
export { puckerBloat } from "./pucker-bloat.js";
export { scallop } from "./scallop.js";
export type {
	PointStyle,
	ZigZagOptions,
	RoughenOptions,
	PuckerBloatOptions,
	ScallopOptions
} from "./options.js";
