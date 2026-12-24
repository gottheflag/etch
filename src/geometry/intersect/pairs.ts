/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Candidate pairs whose boxes overlap (sweep on x). */
export function overlappingPairs<T extends {
	box: { x0: number; y0: number; x1: number; y1: number };
}>(
	a: T[], b: T[] | null, eps: number
): Array<[ T, T ]> {
	const out: Array<[ T, T ]> = [];

	if (b === null) {
		const s = [ ...a ].sort((p, q) => p.box.x0 - q.box.x0);

		for (let i = 0; i < s.length; i++) {
			for (let j = i + 1; j < s.length
				&& s[ j ].box.x0 <= s[ i ].box.x1 + eps; j++) {
				const p = s[ i ].box;
				const q = s[ j ].box;

				if (p.y0 > q.y1 + eps || q.y0 > p.y1 + eps) {
					continue;
				}

				out.push([ s[ i ], s[ j ] ]);
			}
		}

		return out;
	}

	const sb = [ ...b ].sort((p, q) => p.box.x0 - q.box.x0);

	for (const r of a) {
		for (const q of sb) {
			if (q.box.x0 > r.box.x1 + eps) {
				break;
			}

			if (q.box.x1 < r.box.x0 - eps
				|| q.box.y0 > r.box.y1 + eps
				|| r.box.y0 > q.box.y1 + eps) {
				continue;
			}

			out.push([ r, q ]);
		}
	}

	return out;
}
