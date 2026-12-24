/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Index of the `>` that ends the tag starting at `start`, honoring quotes.
 * @internal
 */
export function findTagEnd(content: string, start: number): number {
	let quote: string | null = null;

	for (let i = start; i < content.length; i++) {
		const char = content[ i ];

		if (quote) {
			if (char === quote) {
				quote = null;
			}

			continue;
		}

		if (char === `"` || char === `'`) {
			quote = char;

			continue;
		}

		if (char === ">") {
			return i;
		}
	}

	return -1;
}

/**
 * Index where the raw text content of an element ends. @internal
 */
export function findRawTextEnd(
	content: string,
	start: number,
	tag: string
): number {
	const close = `</${tag.toLowerCase()}>`;

	let quote: string | null = null;

	for (let i = start; i < content.length; i++) {
		const char = content[ i ];

		// inside string
		if (quote) {
			// escaped quote
			if (char === "\\" && (i + 1) < content.length) {
				i++;
				continue;
			}

			if (char === quote) {
				quote = null;
			}

			continue;
		}

		// start string
		if (char === `"` || char === `'`) {
			quote = char;
			continue;
		}

		// actual closing tag
		if (content
			.slice(i, i + close.length)
			.toLowerCase() === close
		) {
			return i;
		}
	}

	return -1;
}
