/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Warning } from "../../types.js";
import { multiplyMatrix } from "./compose.js";
import {
	identityMatrix,
	translation,
	scaling,
	rotation,
	skewing
} from "./create.js";
import type { Matrix } from "./types.js";

const TRANSFORM_RE = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/gi;

/** Allowed argument counts of each transform function. */
const ARGUMENTS: Record<string, readonly number[]> = {
	matrix: [ 6 ],
	translate: [ 1, 2 ],
	scale: [ 1, 2 ],
	rotate: [ 1, 3 ],
	skewx: [ 1 ],
	skewy: [ 1 ]
};

/**
 * Parse an SVG `transform` attribute (`matrix`, `translate`, `scale`,
 * `rotate(a [cx cy])`, `skewX`, `skewY`) into one matrix.
 *
 * Parsing is lenient: a function with non-numeric arguments is skipped and
 * missing arguments take their defaults. When `warnings` is given, a
 * malformed value (bad or missing arguments, or anything but transform
 * functions and separators) adds one `INVALID_TRANSFORM` warning, so a
 * strict caller can ignore the whole attribute.
 *
 * @see {@link https://www.w3.org/TR/css-transforms-1/#svg-transform | SVG transform}
 */
export function parseTransform(value: string, warnings: Warning[] | null = null): Matrix {
	let m = identityMatrix();
	let malformed = false;

	for (const [ , name, body ] of value.matchAll(TRANSFORM_RE)) {
		const v = body.split(/[\s,]+/).filter(Boolean).map(Number);
		const kind = name.toLowerCase();

		if (v.some(n => !Number.isFinite(n))) {
			malformed = true;
			continue;
		}

		if (!ARGUMENTS[ kind ].includes(v.length)) {
			malformed = true;
		}

		let t: Matrix | null = null;

		switch (kind) {
			case "matrix": {
				if (v.length === 6) {
					t = {
						a: v[ 0 ],
						b: v[ 1 ],
						c: v[ 2 ],
						d: v[ 3 ],
						e: v[ 4 ],
						f: v[ 5 ]
					};
				}

				break;
			}

			case "translate": {
				t = translation(v[ 0 ] ?? 0, v[ 1 ] ?? 0);
				break;
			}

			case "scale": {
				t = scaling(v[ 0 ] ?? 1, v[ 1 ] ?? v[ 0 ] ?? 1);
				break;
			}

			case "rotate": {
				t = rotation(
					v[ 0 ] ?? 0,
					v.length >= 3
						? {
							x: v[ 1 ],
							y: v[ 2 ]
						}
						: undefined
				);

				break;
			}

			case "skewx": {
				t = skewing(v[ 0 ] ?? 0, 0);
				break;
			}

			case "skewy": {
				t = skewing(0, v[ 0 ] ?? 0);
				break;
			}
		}

		if (t) {
			m = multiplyMatrix(m, t);
		}
	}

	// Anything but transform functions and separators is malformed.
	if (value.replace(TRANSFORM_RE, "").replace(/[\s,]/g, "") !== "") {
		malformed = true;
	}

	if (malformed) {
		warnings?.push({
			code: "INVALID_TRANSFORM",
			value
		});
	}

	return m;
}
