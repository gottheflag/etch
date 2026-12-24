/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { isoContours } from "./contours.js";
import { fitOutlines } from "./fit.js";
import { quantize, hex } from "./image/quantize.js";
import type { ImageInput } from "./types.js";
import type { TraceColorsOptions } from "./options.js";
import type { ColorLayer } from "./types.js";

/**
 * Trace an image in several colours: reduce it to a few colours, then
 * trace each colour into a path. Layers come in paint order.
 */
export function traceColors(
	img: ImageInput,
	options: TraceColorsOptions = {}
): ColorLayer[] {
	const q = quantize(
		img,
		{ colors: options.colors, palette: options.palette }
	);

	const { width: W, height: H } = img;

	let order = q.palette.map((_, i) => i).filter(i => q.counts[ i ] > 0).sort((a, b) => q.counts[ b ] - q.counts[ a ]
		|| a - b);

	if (options.dropBackground) {
		const border = new Map<number, number>();

		const add = (i: number) => {
			const k = q.index[ i ];

			border.set(k, (border.get(k) ?? 0) + 1);
		};

		for (let x = 0; x < W; x++) {
			add(x);
			add((H - 1) * W + x);
		}

		for (let y = 0; y < H; y++) {
			add(y * W);
			add(y * W + W - 1);
		}

		let bg = -1;
		let most = 0;

		for (const [ k, c ] of border) {
			if (k >= 0 && c > most) {
				most = c;
				bg = k;
			}
		}

		order = order.filter(i => i !== bg);
	}

	const rank = new Int16Array(q.palette.length).fill(-1);

	order.forEach((c, r) => {
		rank[ c ] = r;
	});

	const stacked = (options.mode ?? "stacked") === "stacked";

	return order.map((c, r) => {
		const data = new Float32Array(W * H);

		for (let i = 0; i < data.length; i++) {
			const k = q.index[ i ];

			if (k < 0) {
				continue;
			}

			data[ i ] = stacked ? (rank[ k ] >= r ? 1 : 0) : (k === c ? 1 : 0);
		}

		const path = fitOutlines(
			isoContours({ width: W, height: H, data }, 0.5),
			options
		);

		return {
			color: hex(q.palette[ c ]),
			rgb: q.palette[ c ],
			path,
			pixels: q.counts[ c ]
		};
	}).filter(l => l.path.length > 0);
}
