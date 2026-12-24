/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { otsu } from "./image/threshold.js";
import { inkField } from "./image/ink.js";
import type { ImageInput, Field } from "./types.js";
import type { TraceOptions } from "./options.js";

export function fieldFor(
	img: ImageInput,
	options: TraceOptions
): { field: Field; level: number } {
	const field = inkField(img, options.source ?? "luminance");

	if (options.invert) {
		for (let i = 0; i < field.data.length; i++) {
			field.data[ i ] = 1 - field.data[ i ];
		}
	}

	const level = options.threshold === "otsu"
		? otsu(field)
		: options.threshold ?? 0.5;

	return {
		field,
		level
	};
}
