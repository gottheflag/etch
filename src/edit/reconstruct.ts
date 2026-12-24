/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput, CurvePath, CurveContour } from "../geometry/types.js";
import { reverseContour } from "./reverse.js";
import { cleanPath } from "./clean.js";
import { normalizePath } from "./normalize.js";

import { append } from "./curves.js";
import type { ReconstructOptions } from "./options.js";
import { dist } from "../math/vector.js";

/**
 * Rebuild a fragmented path (Curve Reconstruction): open pieces whose ends
 * meet within `gap` are chained into contours (reversing pieces where
 * needed), chains whose ends meet are closed, then the result is repaired
 * and cleaned losslessly (split curves rejoined, zero-length pieces dropped).
 */
export function reconstruct(
	input: PathInput,
	options: ReconstructOptions = {}
): CurvePath {
	const path = normalizePath(input);
	let size = 0;

	for (const c of path) {
		for (const s of c.curves) {
			size = Math.max(
				size,
				Math.abs(s.p0.x),
				Math.abs(s.p0.y),
				Math.abs(s.p3.x),
				Math.abs(s.p3.y)
			);
		}
	}

	const gap = options.gap ?? Math.max(size, 1) * 1e-6;
	const closedOut = path.filter(c => c.closed);
	const open = path.filter(c => !c.closed && c.curves.length > 0);
	const endOf = (c: CurveContour) => c.curves[ c.curves.length - 1 ].p3;
	const chains: CurveContour[] = [];

	while (open.length) {
		let chain = open.shift()!;

		for (let grown = true; grown;) {
			grown = false;

			for (let i = 0; i < open.length; i++) {
				const o = open[ i ];
				const e = endOf(chain);
				const s = chain.start;
				let joined: CurveContour | null = null;

				if (dist(e, o.start) <= gap) {
					joined = append(chain, o);
				} else if (dist(e, endOf(o)) <= gap) {
					joined = append(chain, reverseContour(o));
				} else if (dist(s, endOf(o)) <= gap) {
					joined = append(o, chain);
				} else if (dist(s, o.start) <= gap) {
					joined = append(reverseContour(o), chain);
				}

				if (joined) {
					chain = joined;
					open.splice(i, 1);
					grown = true;
					break;
				}
			}
		}

		if ((options.close ?? true)
			&& chain.curves.length > 1
			&& dist(endOf(chain), chain.start) <= gap) {
			const curves = chain.curves.slice();

			curves[ curves.length - 1 ] = {
				...curves[ curves.length - 1 ],
				p3: chain.start
			};
			chain = {
				start: chain.start,
				curves,
				closed: true
			};
		}

		chains.push(chain);
	}

	return cleanPath([ ...closedOut, ...chains ]);
}
