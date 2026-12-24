/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { WidthProfile } from "../types.js";
import { widthAt } from "./width.js";

/**
 * A width profile between two others (Stroke Morphing): `t = 0` is `a`, `t = 1`
 * is `b`.
 */
export function morphProfile(
	a: WidthProfile,
	b: WidthProfile,
	t: number,
	interpolation: "linear" | "smooth" = "smooth"
): (at: number) => readonly [ number, number ] {
	return at => {
		const x = widthAt(a, at, interpolation);
		const y = widthAt(b, at, interpolation);

		return [
			x[ 0 ] + (y[ 0 ] - x[ 0 ]) * t,
			x[ 1 ] + (y[ 1 ] - x[ 1 ]) * t
		];
	};
}
