/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Attributes } from "./types.js";

/**
 * Parse the attributes of a tag, or of a tag's attribute source.
 *
 * Accepts double-quoted, single-quoted, unquoted and boolean attributes.
 * Parsing stops at the first `>` or `/` outside a value.
 *
 * @param input A full tag (`<rect x="1"/>`) or just its attributes
 *   (`x="1" y='2'`).
 * @returns Attributes in source order.
 */
export function parseAttributes(input: string): Attributes {
	const attrs: Attributes = [];

	// Skip a leading tag name (`<rect`), if present.
	let i = input.match(/^\s*<[^\s/>]*/)?.[ 0 ].length ?? 0;

	while (i < input.length) {
		// skip whitespace
		while (
			i < input.length
			&& /\s/.test(input[ i ]!)
		) {
			i++;
		}

		if (
			i >= input.length
			|| input[ i ] === ">"
			|| input[ i ] === "/"
		) {
			break;
		}

		// read attribute name
		const start = i;

		while (
			i < input.length
			&& !/[\s=/>]/.test(input[ i ]!)
		) {
			i++;
		}

		const name = input.slice(start, i);

		if (!name) {
			i++;

			continue;
		}

		// skip whitespace
		while (
			i < input.length
			&& /\s/.test(input[ i ]!)
		) {
			i++;
		}

		// attribute without value (boolean)
		if (input[ i ] !== "=") {
			attrs.push({
				name,
				value: "",
				offset: start,
				quote: null
			});

			continue;
		}

		// skip =
		i++;

		// skip whitespace
		while (
			i < input.length
			&& /\s/.test(input[ i ]!)
		) {
			i++;
		}

		const quote = input[ i ];

		// Unquoted attribute
		if (quote !== '"' && quote !== "'") {
			const valueStart = i;

			while (
				i < input.length
				&& !/[\s>]/.test(input[ i ]!)
				&& !(input[ i ] === "/" && input[ i + 1 ] === ">")
			) {
				i++;
			}

			attrs.push({
				name,
				value: input.slice(valueStart, i),
				offset: start,
				quote: null
			});

			continue;
		}

		// skip ending quote
		i++;

		const valueStart = i;

		while (
			i < input.length
			&& input[ i ] !== quote
		) {
			i++;
		}

		const value = input.slice(valueStart, i);

		attrs.push({
			name,
			value,
			offset: start,
			quote
		});

		// skip closing quote
		if (input[ i ] === quote) {
			i++;
		}
	}

	return attrs;
}
