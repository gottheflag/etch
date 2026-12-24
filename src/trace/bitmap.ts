/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../geometry/types.js";
import { isoContours } from "./contours.js";
import { fitOutlines } from "./fit.js";
import type { ImageInput } from "./types.js";
import type { TraceOptions } from "./options.js";
import { fieldFor } from "./field.js";

/**
 * Trace an image into filled outlines: where the ink (see `source`) is
 * above `threshold`. Anti-aliased edges give sub-pixel accurate outlines.
 *
 * @example
 * ```ts
 * const path = traceBitmap({ width, height, data }, { threshold: "otsu" });
 * ```
 */
export function traceBitmap(
	img: ImageInput,
	options: TraceOptions = {}
): CurvePath {
	const { field, level } = fieldFor(img, options);

	return fitOutlines(isoContours(field, level), options);
}
