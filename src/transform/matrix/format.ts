/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { identityMatrix } from "./create.js";
import type { Matrix } from "./types.js";

/** Serialize as an SVG `matrix(...)` value (or `""` for the identity). */
export function formatTransform(m: Matrix, precision = 6): string {
	const id = identityMatrix();

	if ((Object.keys(id) as Array<keyof Matrix>).every(k => Math.abs(m[ k ] - id[ k ]) < 10 ** -precision)) {
		return "";
	}

	const f = (x: number) => String(Number(x.toFixed(precision)));

	return `matrix(${f(m.a)} ${f(m.b)} ${f(m.c)} ${f(m.d)} ${f(m.e)} ${f(m.f)})`;
}
