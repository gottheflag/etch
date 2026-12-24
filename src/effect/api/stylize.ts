/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Path } from "../../path/path.js";
import type { OperandInput } from "../../pathfinder/types.js";
import { extrude as extrudeCurves } from "../stylize/extrude.js";
import { longShadow as longShadowCurves } from "../stylize/long-shadow.js";
import { multiOutline as multiOutlineCurves } from "../stylize/multi-outline.js";
import type {
	ExtrudeOptions,
	LongShadowOptions,
	MultiOutlineOptions
} from "../stylize/options.js";
import type { Extrusion, OutlineRing } from "../stylize/types.js";

/**
 * The flat-design shadow a shape casts in one direction (**Long Shadow**).
 *
 * @example
 * ```ts
 * const shadow = Effect.longShadow(icon, { length: 200, angle: 45 });
 * ```
 */
export function longShadow(
	shape: OperandInput,
	options: LongShadowOptions
): Path {
	return Path.fromCurves(longShadowCurves(shape, options));
}

/**
 * Push a shape back for a 3D look: front, back, body and side walls in
 * painting order (**Extrude**). `null` for an empty shape.
 *
 * @example
 * ```ts
 * const solid = Effect.extrude(letter, { depth: 12, angle: 60 });
 * ```
 */
export function extrude(
	shape: OperandInput,
	options: ExtrudeOptions
): Extrusion<Path> | null {
	const e = extrudeCurves(shape, options);

	return e
		? {
			front: Path.fromCurves(e.front),
			back: Path.fromCurves(e.back),
			body: Path.fromCurves(e.body),
			sides: e.sides.map(side => Path.fromCurves(side))
		}
		: null;
}

/**
 * Rings around a shape, or inside it (an inline) (**Multi Outline**).
 *
 * @example
 * ```ts
 * const rings = Effect.multiOutline(text, { count: 2, width: 3, gap: 2 });
 * ```
 */
export function multiOutline(
	shape: OperandInput,
	options: MultiOutlineOptions = {}
): OutlineRing<Path>[] {
	return multiOutlineCurves(shape, options).map(ring => ({
		...ring,
		path: Path.fromCurves(ring.path)
	}));
}
