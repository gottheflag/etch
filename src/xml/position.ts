/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { XMLPosition } from "./types.js";

/**
 * Line/column of an offset. @internal
 */
export function getPosition(
	content: string,
	offset: number
): XMLPosition {
	let line = 1;
	let column = 1;

	for (let i = 0; i < offset; i++) {
		if (content[ i ] === "\n") {
			line++;
			column = 1;
		} else {
			column++;
		}
	}

	return {
		offset,
		line,
		column
	};
}
