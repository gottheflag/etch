/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Path } from "../../path/path.js";
import type { Vector } from "../../types.js";
import { traceCenterlines } from "../centerline.js";
import type { CenterlineOptions, SketchOptions } from "../options.js";
import { cleanSketch } from "../sketch.js";
import type { ImageInput } from "../types.js";
import type { Stroke } from "./types.js";

/** Centre lines of strokes (line art, handwriting) with their widths. */
export function centerlines(
	image: ImageInput,
	options: CenterlineOptions = {}
): { path: Path; widths: number[]; width: number } {
	const r = traceCenterlines(image, options);

	return {
		...r,
		path: Path.fromCurves(r.path)
	};
}

/**
 * Hand-drawn strokes to clean lines, circles, ellipses, rectangles, polygons or
 * smooth curves.
 */
export function sketch(
	strokes: readonly (readonly Vector[])[],
	options: SketchOptions = {}
): Stroke[] {
	return cleanSketch(strokes, options).map(s => ({
		...s,
		path: Path.fromCurves(s.path)
	}));
}
