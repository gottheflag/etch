/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput, CurvePath } from "../../geometry/types.js";
import { morph } from "./morph.js";
import type { MorphOptions } from "./options.js";

/**
 * Blend between two shapes: `steps` evenly spaced in-between shapes (the
 * end shapes are not included).
 */
export function blend(
	from: PathInput,
	to: PathInput,
	steps: number,
	options: MorphOptions = {}
): CurvePath[] {
	const m = morph(from, to, options);
	const n = Math.max(0, Math.floor(steps));

	return Array.from({ length: n }, (_, i) => m((i + 1) / (n + 1)));
}
