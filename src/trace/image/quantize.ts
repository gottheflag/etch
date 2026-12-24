/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ImageInput, RGB, Quantized } from "../types.js";
import { check, pixel } from "./pixel.js";

/**
 * Reduce an image to a few colours: k-means in RGB, seeded by k-means++
 * (deterministic), on a sample of up to 40 000 pixels, then every pixel is
 * assigned to its nearest colour. Pass `palette` to skip the clustering.
 * Pixels with alpha below `alphaCutoff` (default 128) are left out.
 */
export function quantize(
	img: ImageInput,
	options: {
		colors?: number;
		palette?: readonly RGB[];
		alphaCutoff?: number;
	} = {}
): Quantized {
	check(img);

	const n = img.width * img.height;
	const cutoff = options.alphaCutoff ?? 128;
	const rgb = new Float64Array(n * 3);
	const opaque: number[] = [];

	for (let i = 0; i < n; i++) {
		const [ r, g, b, a ] = pixel(img, i);

		rgb[ 3 * i ] = r;
		rgb[ 3 * i + 1 ] = g;
		rgb[ 3 * i + 2 ] = b;

		if (a >= cutoff) {
			opaque.push(i);
		}
	}

	let palette: number[][];

	if (options.palette) {
		palette = options.palette.map(c => [ c[ 0 ], c[ 1 ], c[ 2 ] ]);
	} else {
		const k = Math.max(1, Math.min(64, Math.floor(options.colors ?? 8)));
		let seed = 0x2545f491;

		const rand = () => {
			seed = (seed * 1664525 + 1013904223) >>> 0;

			return seed / 2 ** 32;
		};

		const step = Math.max(1, Math.floor(opaque.length / 40000));
		const sample = opaque.filter((_, i) => i % step === 0);

		const d2 = (i: number, c: number[]) => (rgb[ 3 * i ] - c[ 0 ]) ** 2
			+ (rgb[ 3 * i + 1 ] - c[ 1 ]) ** 2
			+ (rgb[ 3 * i + 2 ] - c[ 2 ]) ** 2;

		palette = [];

		if (sample.length) {
			const first = sample[ Math.floor(rand() * sample.length) ];

			palette.push([
				rgb[ 3 * first ],
				rgb[ 3 * first + 1 ],
				rgb[ 3 * first + 2 ]
			]);

			const near = sample.map(i => d2(i, palette[ 0 ]));

			while (palette.length < k) {
				const total = near.reduce((s, x) => s + x, 0);

				if (total === 0) {
					break;
				} // fewer distinct colours than k

				let r = rand() * total;
				let pick = 0;

				for (; pick < near.length - 1 && r > near[ pick ]; pick++) {
					r -= near[ pick ];
				}

				const i = sample[ pick ];
				const c = [ rgb[ 3 * i ], rgb[ 3 * i + 1 ], rgb[ 3 * i + 2 ] ];

				palette.push(c);
				sample.forEach((s, j) => {
					near[ j ] = Math.min(near[ j ], d2(s, c));
				});
			}

			for (let iter = 0; iter < 20; iter++) {
				const sums = palette.map(() => [ 0, 0, 0, 0 ]);

				for (const i of sample) {
					let best = 0;
					let bd = Infinity;

					palette.forEach((c, j) => {
						const d = d2(i, c);

						if (d < bd) {
							bd = d;
							best = j;
						}
					});

					const s = sums[ best ];

					s[ 0 ] += rgb[ 3 * i ];
					s[ 1 ] += rgb[ 3 * i + 1 ];
					s[ 2 ] += rgb[ 3 * i + 2 ];
					s[ 3 ]++;
				}

				let moved = 0;

				palette = palette.map((c, j) => {
					const s = sums[ j ];

					if (!s[ 3 ]) {
						return c;
					}

					const nc = [
						s[ 0 ] / s[ 3 ],
						s[ 1 ] / s[ 3 ],
						s[ 2 ] / s[ 3 ]
					];

					moved = Math.max(
						moved,
						Math.hypot(
							nc[ 0 ] - c[ 0 ],
							nc[ 1 ] - c[ 1 ],
							nc[ 2 ] - c[ 2 ]
						)
					);

					return nc;
				});

				if (moved < 0.5) {
					break;
				}
			}
		}
	}

	const index = new Int16Array(n).fill(-1);
	const counts = palette.map(() => 0);
	const isOpaque = new Uint8Array(n);

	for (const i of opaque) {
		isOpaque[ i ] = 1;
	}

	for (let i = 0; i < n; i++) {
		if (!isOpaque[ i ]) {
			continue;
		}

		let best = 0;
		let bd = Infinity;

		for (let j = 0; j < palette.length; j++) {
			const c = palette[ j ];

			const d = (rgb[ 3 * i ] - c[ 0 ]) ** 2
				+ (rgb[ 3 * i + 1 ] - c[ 1 ]) ** 2
				+ (rgb[ 3 * i + 2 ] - c[ 2 ]) ** 2;

			if (d < bd) {
				bd = d;
				best = j;
			}
		}

		index[ i ] = best;
		counts[ best ]++;
	}

	return {
		palette: palette.map(c => [
			Math.round(c[ 0 ]),
			Math.round(c[ 1 ]),
			Math.round(c[ 2 ])
		] as const),
		index,
		counts
	};
}

/** `#rrggbb` of a colour. */
export function hex(c: RGB): string {
	return "#" + c.map(v => Math.max(
		0,
		Math.min(255, Math.round(v))
	).toString(16).padStart(2, "0")).join("");
}
