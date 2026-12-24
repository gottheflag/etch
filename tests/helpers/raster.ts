/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { WindingIndex } from "../../src/geometry/measure/winding.js";
import { fillCurves } from "../../src/geometry/measure/fill-curves.js";
import { toCurvePath, type PathInput } from "../../src/geometry/index.js";

/**
 * RGBA pixels of filled paths: coverage from `ss × ss` samples per pixel,
 * painted in order over `background` (test fixtures for the tracers).
 */
export function rasterize(
	width: number,
	height: number,
	layers: Array<{
		path: PathInput;
		color: readonly [ number, number, number ];
		fillRule?: "nonzero" | "evenodd";
	}>,
	options: {
		ss?: number;
		background?: readonly [ number, number, number, number ];
	} = {}
) {
	const ss = options.ss ?? 4;
	const bg = options.background ?? [ 255, 255, 255, 255 ];
	const acc = new Float64Array(width * height * 4);

	for (let i = 0; i < width * height; i++) {
		for (let k = 0; k < 4; k++) {
			acc[ 4 * i + k ] = bg[ k ];
		}
	}

	for (const layer of layers) {
		const path = toCurvePath(layer.path).filter(c => c.curves.length).map(c => ({
			...c,
			curves: fillCurves(c),
			closed: true
		}));

		const index = new WindingIndex(path);

		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				let cov = 0;

				for (let sy = 0; sy < ss; sy++) {
					for (let sx = 0; sx < ss; sx++) {
						const w = index.winding({
							x: x + (sx + 0.5) / ss,
							y: y + (sy + 0.5) / ss
						});

						if (layer.fillRule === "evenodd" ? w & 1 : w !== 0) {
							cov++;
						}
					}
				}

				cov /= ss * ss;

				if (!cov) {
					continue;
				}

				const i = 4 * (y * width + x);

				for (let k = 0; k < 3; k++) {
					acc[ i + k ] = acc[ i + k ] * (1 - cov) + layer.color[ k ] * cov;
				}

				acc[ i + 3 ] = acc[ i + 3 ] * (1 - cov) + 255 * cov;
			}
		}
	}

	const data = new Uint8ClampedArray(acc.length);

	for (let i = 0; i < data.length; i++) {
		data[ i ] = Math.round(acc[ i ]);
	}

	return {
		width,
		height,
		data
	};
}
