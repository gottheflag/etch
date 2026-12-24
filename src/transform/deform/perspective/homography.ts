/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../../types.js";

/**
 * The 3 × 3 homography taking four points to four others (row-major, last entry
 * 1), or `null` if degenerate.
 */
export function homography(
	from: readonly Vector[],
	to: readonly Vector[]
): number[] | null {
	// Solve the 8 × 8 linear system by Gaussian elimination with partial
	// pivoting.
	const A: number[][] = [];

	for (let k = 0; k < 4; k++) {
		const { x, y } = from[ k ];
		const { x: X, y: Y } = to[ k ];

		A.push([ x, y, 1, 0, 0, 0, -x * X, -y * X, X ]);
		A.push([ 0, 0, 0, x, y, 1, -x * Y, -y * Y, Y ]);
	}

	for (let c = 0; c < 8; c++) {
		let p = c;

		for (let r = c + 1; r < 8; r++) {
			if (Math.abs(A[ r ][ c ]) > Math.abs(A[ p ][ c ])) {
				p = r;
			}
		}

		if (Math.abs(A[ p ][ c ]) < 1e-14) {
			return null;
		}

		[ A[ c ], A[ p ] ] = [ A[ p ], A[ c ] ];

		for (let r = 0; r < 8; r++) {
			if (r === c) {
				continue;
			}

			const f = A[ r ][ c ] / A[ c ][ c ];

			for (let k = c; k < 9; k++) {
				A[ r ][ k ] -= f * A[ c ][ k ];
			}
		}
	}

	return [ ...A.map((r, i) => r[ 8 ] / r[ i ]), 1 ];
}
