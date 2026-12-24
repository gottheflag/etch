/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Path } from "../../path/path.js";
import { traceBitmap } from "../bitmap.js";
import { traceColors } from "../colors.js";
import type {
	TraceOptions,
	TraceColorsOptions,
	SilhouetteOptions
} from "../options.js";
import { silhouette as traceSilhouette } from "../silhouette.js";
import type { ImageInput } from "../types.js";
import type { Layer } from "./types.js";

/** Trace an image into filled outlines (dark on light by default). */
export function bitmap(image: ImageInput, options: TraceOptions = {}): Path {
	return Path.fromCurves(traceBitmap(image, options));
}

/**
 * Trace an image in a few colours: one path per colour, in paint order, stacked
 * without gaps.
 */
export function colors(
	image: ImageInput,
	options: TraceColorsOptions = {}
): Layer[] {
	return traceColors(image, options).map(l => ({
		...l,
		path: Path.fromCurves(l.path)
	}));
}

/** The outline of the subject against transparency or the border colour. */
export function silhouette(
	image: ImageInput,
	options: SilhouetteOptions = {}
): Path {
	return Path.fromCurves(traceSilhouette(image, options));
}
