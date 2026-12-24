/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Command } from "../types.js";

/**
 * Check if a character is a valid SVG command.
 *
 * @param c A valid command type
 * @returns Boolean
 */
export function isCommandChar(c: string): c is Command {
	return /[MmLlHhVvCcSsQqTtAaZz]/.test(c)
}

/**
 * Check if a character is a supported SVG draw path separator.
 *
 * @param c Character to test
 * @returns Boolean
 */
export function isSeparator(c: string): boolean {
	// direct check is faster (instead of regex)
	return c === " " || c === "\n" || c === "\t" || c === "\r" || c === ",";
}

/**
 * Parse a single number from a draw `d` string
 * starting `s` at index `i`.
 *
 * @param d The draw string
 * @param i The index to start parsing from
 * @returns An array of the parsed number and the next index (for the next
 *   parse)
 */
export function parseNumber(d: string, i: number): [ number, number ] {
	// start index
	let s = i;

	// optional sign
	if (d[ i ] === "+" || d[ i ] === "-") {
		i++;
	}

	// digits before decimal
	while (i < d.length && d[ i ] >= "0" && d[ i ] <= "9") {
		i++;
	}

	// decimal part
	if (d[ i ] === ".") {
		i++;

		while (i < d.length && d[ i ] >= "0" && d[ i ] <= "9") {
			i++;
		}
	}

	// exponent part
	if (d[ i ] === "e" || d[ i ] === "E") {
		i++;

		// exponent sign (+/-)
		if (d[ i ] === "-" || d[ i ] === "+") {
			i++;
		}

		// exponent digits
		while (i < d.length && d[ i ] >= "0" && d[ i ] <= "9") {
			i++;
		}
	}

	// extract substring (forms the number)
	const value = Number(d.slice(s, i));

	return [ value, i ];
}
