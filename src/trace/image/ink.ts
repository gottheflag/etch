/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ImageInput, InkSource, Field } from "../types.js";
import { check, pixel } from "./pixel.js";

/** A field of ink amounts in [0, 1] (see {@link InkSource}). */
export function inkField(
	img: ImageInput,
	source: InkSource = "luminance"
): Field {
	check(img);

	const n = img.width * img.height;
	const out = new Float32Array(n);

	for (let i = 0; i < n; i++) {
		const [ r, g, b, a ] = pixel(img, i);

		if (source === "alpha") {
			out[ i ] = a / 255;
		} else if (source === "luminance") {
			// Rec. 709 luma of the colour composited over white.
			const al = a / 255;
			const l = (2126 * r + 7152 * g + 722 * b) / 2550000;

			out[ i ] = Math.min(1, Math.max(0, 1 - (l * al + (1 - al))));
		} else {
			const [ R, G, B ] = source.color;
			const s = source.spread ?? 128;
			const d = Math.hypot(r - R, g - G, b - B);

			out[ i ] = (a / 255) * Math.max(0, 1 - d / s);
		}
	}

	return {
		width: img.width,
		height: img.height,
		data: out
	};
}
