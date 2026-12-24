/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Path } from "../../path/path.js";
import type { TraceOptions } from "../options.js";
import { detectShapes } from "../shapes.js";
import type { ImageInput } from "../types.js";
import type { Shape } from "./types.js";

/** Circles, ellipses, rectangles and polygons in an image. */
export function shapes(
	image: ImageInput,
	options: TraceOptions & { maxSides?: number } = {}
): Shape[] {
	return detectShapes(image, options).map(s => ({
		...s,
		path: Path.fromCurves(s.path)
	}));
}
