/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Path } from "../../path/path.js";
import type { OperandInput } from "../../pathfinder/types.js";
import type { Vector } from "../../types.js";
import { contourFill as contourFillCurves } from "../fill/contour-fill.js";
import {
	crossHatch as crossHatchCurves,
	hatch as hatchCurves
} from "../fill/hatch.js";
import type {
	ContourFillOptions,
	CrossHatchOptions,
	HatchOptions,
	SpiralFillOptions,
	StippleOptions
} from "../fill/options.js";
import { spiralFill as spiralFillCurves } from "../fill/spiral-fill.js";
import {
	dots as dotsCurves,
	stipple as stipplePoints
} from "../fill/stipple.js";

/**
 * Parallel lines clipped to a shape, to be stroked (**Hatch**).
 *
 * @example
 * ```ts
 * const lines = Effect.hatch(shape, { spacing: 4, angle: 30 });
 * ```
 */
export function hatch(shape: OperandInput, options: HatchOptions): Path {
	return Path.fromCurves(hatchCurves(shape, options));
}

/**
 * Hatching in several directions, two crossing layers by default (**Cross
 * Hatch**).
 *
 * @example
 * ```ts
 * const lines = Effect.crossHatch(shape, { spacing: 5 });
 * ```
 */
export function crossHatch(
	shape: OperandInput,
	options: CrossHatchOptions
): Path {
	return Path.fromCurves(crossHatchCurves(shape, options));
}

/**
 * Rings that follow the outline inwards, to be stroked (**Contour Fill**).
 *
 * @example
 * ```ts
 * const rings = Effect.contourFill(shape, { spacing: 3 });
 * ```
 */
export function contourFill(
	shape: OperandInput,
	options: ContourFillOptions
): Path {
	return Path.fromCurves(contourFillCurves(shape, options));
}

/**
 * An Archimedean spiral clipped to a shape, to be stroked (**Spiral
 * Fill**).
 *
 * @example
 * ```ts
 * const spiral = Effect.spiralFill(shape, { spacing: 3 });
 * ```
 */
export function spiralFill(
	shape: OperandInput,
	options: SpiralFillOptions
): Path {
	return Path.fromCurves(spiralFillCurves(shape, options));
}

/**
 * Evenly spread random points inside a shape, optionally shaded by a
 * density function (**Stipple**). Seeded.
 *
 * @example
 * ```ts
 * const points = Effect.stipple(shape, { spacing: 3, density: p => p.y / 100 });
 * const drawn = Effect.dots(points, 0.8);
 * ```
 */
export function stipple(
	shape: OperandInput,
	options: StippleOptions
): Vector[] {
	return stipplePoints(shape, options);
}

/** A circle at each point, as one path. */
export function dots(points: readonly Vector[], radius: number): Path {
	return Path.fromCurves(dotsCurves(points, radius));
}
