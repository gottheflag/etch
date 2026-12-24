/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Command, Segment, Warning } from "../types.js";
import { isCommandChar, isSeparator, parseNumber } from "./chars.js";

/**
 * Tokenize a draw string into groups of segments.
 *
 * "groups" of segments means:
 * - One segment per command character (e.g. `M`, `L`, `C`)
 * - With a flag array of values (e.g. `[ x, y ]`)
 *
 * @param d Draw string
 * @param warnings Warnings collector
 * @returns An array of segments
 *
 * @example
 * ```
 * tokenizePath("M 10 10 L 20 20 30 30 40 40 Z", ...);
 *
 * [
 *     { command: "M", values: [ 10, 10 ] },
 *     { command: "L", values: [ 20, 20, 30, 30, 40, 40 ] },
 *     { command: "Z", values: [] }
 * ]
 * ```
 */
export function tokenizePath(
	d: string,
	warnings: Warning[] | null = null
): Segment[] {
	const segments: Segment[] = [];

	let index = 0;
	let currentCmd: Command | null = null;
	let currentNums: number[] = [];

	/**
	 * Flush the current active command into a segment.
	 * If there is no active command, do nothing.
	 *
	 * @returns
	 */
	const flush = () => {
		if (!currentCmd) {
			return;
		}

		segments.push({
			command: currentCmd,
			values: currentNums
		});

		currentNums = [];
	};

	while (index < d.length) {
		const char = d[ index ];

		// skip separators
		if (isSeparator(char)) {
			index++;
			continue;
		}

		// If char is a command, start a new segment group.
		if (isCommandChar(char)) {
			flush(); // flush the current segment (save it).

			currentCmd = char as Command;
			index++;
			continue;
		}

		/** Extract Arc flags (large, sweep) */
		if (currentCmd === "A" || currentCmd === "a") {
			const indexInArcGroup = currentNums.length % 7;
			const expectingFlag = indexInArcGroup /* large */ === 3 || indexInArcGroup /* sweep */ === 4;

			if (expectingFlag) {
				if (char === "0" || char === "1") {
					currentNums.push(char === "1" ? 1 : 0);
					index++;
					continue;
				} else {
					warnings?.push({
						code: "INVALID_COMMAND_VALUE",
						command: currentCmd!,
						value: char
					});
					flush();
					break;
				}
			}
		}

		// Otherwise, a number is expected

		// No segment is active, meaning the command is invalid
		if (currentCmd === null) {
			warnings?.push({ code: "INVALID_COMMAND", value: char as any });
			break;
		}

		// parse number at `index`
		const [ num, nextIndex ] = parseNumber(d, index);

		if (nextIndex === index || !Number.isFinite(num)) {
			// invalid number, stop parsing
			// Usually means malformed path draw data
			warnings?.push({ code: "MALFORMED_DRAW", index });
			break;
		}

		currentNums.push(num);
		index = nextIndex;
	}

	flush();

	return segments;
}
