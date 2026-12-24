/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../geometry/types.js";
import { isoContours } from "./contours.js";
import { polygonArea, inPolygon } from "./polygon.js";
import { fitOutlines } from "./fit.js";
import { inkField } from "./image/ink.js";
import { pixel } from "./image/pixel.js";
import type { ImageInput, Field, RGB } from "./types.js";
import type { SilhouetteOptions } from "./options.js";

/**
 * The outline of the subject of an image: the opaque pixels when the image
 * has transparency, otherwise every pixel that differs from the background
 * (the most common colour along the border).
 */
export function silhouette(
	img: ImageInput,
	options: SilhouetteOptions = {}
): CurvePath {
	const n = img.width * img.height;
	let transparent = false;

	for (let i = 0; i < n && !transparent; i++) {
		if (pixel(img, i)[ 3 ] < 255) {
			transparent = true;
		}
	}

	let field: Field;

	if (transparent) {
		field = inkField(img, "alpha");
	} else {
		const counts = new Map<string, { c: RGB; n: number }>();

		const add = (i: number) => {
			const [ r, g, b ] = pixel(img, i);
			const k = `${r},${g},${b}`;
			const e = counts.get(k);

			if (e) {
				e.n++;
			} else {
				counts.set(k, { c: [ r, g, b ], n: 1 });
			}
		};

		for (let x = 0; x < img.width; x++) {
			add(x);
			add((img.height - 1) * img.width + x);
		}

		for (let y = 0; y < img.height; y++) {
			add(y * img.width);
			add(y * img.width + img.width - 1);
		}

		let bg: RGB = [ 255, 255, 255 ];
		let most = 0;

		for (const e of counts.values()) {
			if (e.n > most) {
				most = e.n;
				bg = e.c;
			}
		}

		const tol = options.backgroundTolerance ?? 48;

		// Closeness falls from 1 at the background to 0 at twice the tolerance,
		// so the 0.5 level sits at the tolerance.
		field = inkField(img, { color: bg, spread: 2 * tol });

		for (let i = 0; i < n; i++) {
			field.data[ i ] = 1 - field.data[ i ];
		}
	}

	let loops = isoContours(field, 0.5).filter(l => Math.abs(polygonArea(l)) >= (options.minArea
		?? 4));

	if (!options.holes) {
		loops = loops.filter(l => polygonArea(l) > 0);
		// Without holes, parts inside other parts add nothing.
		loops = loops.filter(l => !loops.some(o => o !== l
			&& polygonArea(o) > polygonArea(l)
			&& inPolygon(o, l[ 0 ])));
	}

	if (options.largest && loops.length) {
		const outer = loops.filter(l => polygonArea(l) > 0).sort((a, b) => polygonArea(b) - polygonArea(a))[ 0 ];

		loops = loops.filter(l => l === outer
			|| (polygonArea(l) < 0 && inPolygon(outer, l[ 0 ])));
	}

	return fitOutlines(loops, options);
}
