/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ImageInput } from "../types.js";

/** RGBA of a pixel, bytes, with missing channels filled in. */
export function pixel(
	img: ImageInput,
	i: number
): [ number, number, number, number ] {
	const c = img.channels ?? 4;
	const d = img.data;
	const k = i * c;

	switch (c) {
		case 1: return [ d[ k ], d[ k ], d[ k ], 255 ];
		case 2: return [ d[ k ], d[ k ], d[ k ], d[ k + 1 ] ];
		case 3: return [ d[ k ], d[ k + 1 ], d[ k + 2 ], 255 ];
		default: return [ d[ k ], d[ k + 1 ], d[ k + 2 ], d[ k + 3 ] ];
	}
}

export function check(img: ImageInput): void {
	const c = img.channels ?? 4;

	if (!(img.width > 0 && img.height > 0)
		|| img.data.length < img.width * img.height * c) {
		throw new RangeError(`trace: image data is shorter than ${img.width} × ${img.height} × ${c}`);
	}
}
