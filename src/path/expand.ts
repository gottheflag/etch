/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Command, Segment, Warning } from "../types.js";

/**
 * Numbers each path command takes (SVG 2 path grammar):
 *
 * | Command | Values                                   | Draws                       |
 * |:--------|:-----------------------------------------|:----------------------------|
 * | `M`/`m` | x y                                      | moves the pen (new subpath) |
 * | `L`/`l` | x y                                      | a line                      |
 * | `H`/`h` | x                                        | a horizontal line           |
 * | `V`/`v` | y                                        | a vertical line             |
 * | `C`/`c` | x1 y1 x2 y2 x y                          | a cubic Bézier              |
 * | `S`/`s` | x2 y2 x y                                | a cubic, first control mirrored |
 * | `Q`/`q` | x1 y1 x y                                | a quadratic Bézier          |
 * | `T`/`t` | x y                                      | a quadratic, control mirrored |
 * | `A`/`a` | rx ry rotation large-arc sweep x y       | an elliptical arc           |
 * | `Z`/`z` | —                                        | closes the subpath          |
 *
 * Uppercase commands take absolute coordinates, lowercase ones relative.
 *
 * @see {@link https://svgwg.org/svg2-draft/paths.html | SVG 2 paths}
 */
const ARITY: Record<Command, number> = {
	M: 2, m: 2,
	L: 2, l: 2,
	H: 1, h: 1,
	V: 1, v: 1,
	C: 6, c: 6,
	S: 4, s: 4,
	Q: 4, q: 4,
	T: 2, t: 2,
	A: 7, a: 7,
	Z: 0, z: 0
};

/**
 * Expand grouped segments into one segment per command: SVG lets one
 * command repeat (`L 10 10 20 20 30 30` draws three lines), and this
 * writes each repetition as its own segment. A count that does not fit the
 * command is reported in `warnings`.
 *
 * @example
 * ```
 * expandSegments([
 * 	{ command: "L", values: [ 10, 10, 20, 20, 30, 30 ] }
 * ], ...);
 *
 * [
 *     { command: "L", values: [ 10, 10 ] },
 *     { command: "L", values: [ 20, 20 ] },
 *     { command: "L", values: [ 30, 30 ] }
 * ]
 * ```
 *
 * @internal
 */
export function expandSegments(
	grouped: Segment[],
	warnings: Warning[] | null = null
): Segment[] {
	const expanded: Segment[] = [];

	for (const { command, values } of grouped) {
		const arity = ARITY[ command ]; // number of values per command

		// if the command has no values (e.g. `Z`), just push it
		if (arity === 0) {
			expanded.push({ command, values });
			continue;
		}

		/**
		 * If the number of values is not a multiple of the arity.
		 *
		 * @example
		 * ```
		 * values = [ 10, 20, 30]; // values.length = 3
		 * arity = 2; // `M` takes 2 values
		 * // values.length % arity !== 0 => true
		 * // 3 % 2 = 1 => true
		 * // 3 is not a multiple of 2
		 * ```
		 */
		if (values.length % arity !== 0) {
			warnings?.push({
				code: "INVALID_VALUE_COUNT",
				value: command,
				expected: arity
			});
		}

		// divide the values into groups of arity
		const count = Math.floor(values.length / arity);

		for (let index = 0; index < count; index++) {
			// slice the values into a group
			const slice = values.slice(index * arity, (index + 1) * arity);

			// SVG rule: after the first M/m, all remaining pairs of M/m treated
			// as L/l
			if ((command === "M" || command === "m") && index > 0) {
				// determine the command variant (absolute/relative)
				const lineCmd: Command = command === "M" ? "L" : "l";

				expanded.push({ command: lineCmd, values: slice });
			} else {
				expanded.push({ command, values: slice });
			}
		}
	}

	return expanded;
}
