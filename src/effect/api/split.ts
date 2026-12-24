/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import type { OperandInput } from "../../pathfinder/types.js";
import { lowPoly as lowPolyCurves } from "../split/low-poly.js";
import type {
	LowPolyOptions,
	ShatterOptions,
	SplitRadialOptions,
	SplitRingsOptions,
	SplitStripesOptions
} from "../split/options.js";
import { splitRadial as splitRadialCurves } from "../split/radial.js";
import { splitRings as splitRingsCurves } from "../split/rings.js";
import { shatter as shatterCurves } from "../split/shatter.js";
import { splitStripes as splitStripesCurves } from "../split/stripes.js";
import type {
	LowPolyPiece,
	RadialPiece,
	RingPiece,
	ShatterPiece,
	StripePiece
} from "../split/types.js";

/** Replace each piece's curves with a {@link Path}. */
function withPaths<T extends { path: CurvePath }>(
	pieces: T[]
): Array<Omit<T, "path"> & { path: Path }> {
	return pieces.map(piece => ({
		...piece,
		path: Path.fromCurves(piece.path)
	}));
}

/**
 * Cut a shape into slices around a centre, like a pie (**Split Radial**).
 * Slices are exact; without a gap they share their edges.
 *
 * @example
 * ```ts
 * const slices = Effect.splitRadial(Shape.circle(0, 0, 50), { count: 8, gap: 4 });
 * ```
 */
export function splitRadial(
	shape: OperandInput,
	options: SplitRadialOptions
): RadialPiece<Path>[] {
	return withPaths(splitRadialCurves(shape, options));
}

/**
 * Cut a shape into concentric rings: circles around a centre, or bands
 * that follow the outline (`mode: "contour"`) (**Split Rings**).
 *
 * @example
 * ```ts
 * const rings = Effect.splitRings(shape, { mode: "contour", width: 6, gap: 2 });
 * ```
 */
export function splitRings(
	shape: OperandInput,
	options: SplitRingsOptions = {}
): RingPiece<Path>[] {
	return withPaths(splitRingsCurves(shape, options));
}

/**
 * Cut a shape into parallel stripes at any angle (**Split Stripes**).
 *
 * @example
 * ```ts
 * const stripes = Effect.splitStripes(shape, { count: 7, angle: -30, gap: 3 });
 * ```
 */
export function splitStripes(
	shape: OperandInput,
	options: SplitStripesOptions = {}
): StripePiece<Path>[] {
	return withPaths(splitStripesCurves(shape, options));
}

/**
 * Break a shape into pieces like glass, Voronoi cells around seeded random
 * sites (**Shatter**).
 *
 * @example
 * ```ts
 * const shards = Effect.shatter(shape, { count: 24, gap: 2, seed: 7 });
 * ```
 */
export function shatter(
	shape: OperandInput,
	options: ShatterOptions = {}
): ShatterPiece<Path>[] {
	return withPaths(shatterCurves(shape, options));
}

/**
 * Cut a shape into triangles for the faceted low-poly look (**Low Poly**).
 *
 * @example
 * ```ts
 * const facets = Effect.lowPoly(shape, { count: 60, seed: 3 });
 * ```
 */
export function lowPoly(
	shape: OperandInput,
	options: LowPolyOptions = {}
): LowPolyPiece<Path>[] {
	return withPaths(lowPolyCurves(shape, options));
}
