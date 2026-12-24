/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import type {
	PuckerBloatOptions,
	RoughenOptions,
	ScallopOptions,
	ZigZagOptions
} from "../distort/options.js";
import { puckerBloat as puckerBloatCurves } from "../distort/pucker-bloat.js";
import { roughen as roughenCurves } from "../distort/roughen.js";
import { scallop as scallopCurves } from "../distort/scallop.js";
import { zigZag as zigZagCurves } from "../distort/zig-zag.js";

/**
 * Evenly spaced ridges on alternating sides of a path (**Zig Zag**);
 * `points: "smooth"` makes waves.
 *
 * @example
 * ```ts
 * const wavy = Effect.zigZag(path, { size: 4, ridges: 6, points: "smooth" });
 * ```
 */
export function zigZag(input: PathInput, options: ZigZagOptions = {}): Path {
	return Path.fromCurves(zigZagCurves(input, options));
}

/**
 * An irregular, hand-made edge (**Roughen**). Seeded.
 *
 * @example
 * ```ts
 * const rough = Effect.roughen(path, { size: 3, detail: 20, seed: 2 });
 * ```
 */
export function roughen(input: PathInput, options: RoughenOptions = {}): Path {
	return Path.fromCurves(roughenCurves(input, options));
}

/**
 * Pull handles towards a centre (pucker) or push them out (bloat), anchors
 * kept (**Pucker & Bloat**).
 *
 * @example
 * ```ts
 * const flower = Effect.puckerBloat(Shape.polygon(0, 0, 50, 6), { amount: 0.6 });
 * ```
 */
export function puckerBloat(
	input: PathInput,
	options: PuckerBloatOptions
): Path {
	return Path.fromCurves(puckerBloatCurves(input, options));
}

/**
 * Replace the outline with a row of exact circular arcs (**Scallop**).
 *
 * @example
 * ```ts
 * const badge = Effect.scallop(Shape.circle(0, 0, 50), { count: 16, depth: 0.6 });
 * ```
 */
export function scallop(input: PathInput, options: ScallopOptions = {}): Path {
	return Path.fromCurves(scallopCurves(input, options));
}
