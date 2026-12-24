/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Exact Euclidean distance from every pixel centre to the nearest pixel
 * centre outside the mask (0 outside). Felzenszwalb–Huttenlocher, linear
 * time.
 */
export function distanceTransform(
	mask: Uint8Array,
	width: number,
	height: number
): Float32Array {
	const INF = 1e20;
	const f = new Float64Array(Math.max(width, height));
	const d = new Float64Array(f.length);
	const v = new Int32Array(f.length);
	const z = new Float64Array(f.length + 1);
	const grid = new Float64Array(width * height);

	for (let i = 0; i < grid.length; i++) {
		grid[ i ] = mask[ i ] ? INF : 0;
	}

	const pass = (n: number) => {
		let k = 0;

		v[ 0 ] = 0;
		z[ 0 ] = -INF;
		z[ 1 ] = INF;

		for (let q = 1; q < n; q++) {
			let s = ((f[ q ] + q * q) - (f[ v[ k ] ] + v[ k ] * v[ k ])) / (2 * q - 2 * v[ k ]);

			while (s <= z[ k ]) {
				k--;
				s = ((f[ q ] + q * q) - (f[ v[ k ] ] + v[ k ] * v[ k ])) / (2 * q - 2 * v[ k ]);
			}

			k++;
			v[ k ] = q;
			z[ k ] = s;
			z[ k + 1 ] = INF;
		}

		k = 0;

		for (let q = 0; q < n; q++) {
			while (z[ k + 1 ] < q) {
				k++;
			}

			d[ q ] = (q - v[ k ]) ** 2 + f[ v[ k ] ];
		}
	};

	for (let x = 0; x < width; x++) {
		for (let y = 0; y < height; y++) {
			f[ y ] = grid[ y * width + x ];
		}

		pass(height);

		for (let y = 0; y < height; y++) {
			grid[ y * width + x ] = d[ y ];
		}
	}

	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			f[ x ] = grid[ y * width + x ];
		}

		pass(width);

		for (let x = 0; x < width; x++) {
			grid[ y * width + x ] = d[ x ];
		}
	}

	const out = new Float32Array(grid.length);
	// Pixels with no background anywhere stay at the image's diagonal.
	const cap = Math.hypot(width, height);

	for (let i = 0; i < out.length; i++) {
		out[ i ] = Math.min(cap, Math.sqrt(grid[ i ]));
	}

	return out;
}
