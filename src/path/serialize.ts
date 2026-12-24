/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathNode } from "./types.js";
import { round } from "../math/basic.js";
import type { SerializePathOptions } from "./options.js";

/**
 * Write {@link PathNode}s as compact path data (`d` attribute).
 */
export function serializePath(
	nodes: readonly PathNode[],
	options: SerializePathOptions = {}
): string {
	const precision = options.precision;

	const f = (value: number): number => precision === undefined
		? value
		: round(value, precision);

	const parts: string[] = [];

	for (const node of nodes) {
		switch (node.type) {
			case "move":
				parts.push(`${node.relative ? "m" : "M"}${f(node.x)} ${f(node.y)}`);
				break;

			case "line":
				parts.push(`${node.relative ? "l" : "L"}${f(node.x)} ${f(node.y)}`);
				break;

			case "horizontal":
				parts.push(`${node.relative ? "h" : "H"}${f(node.x)}`);
				break;

			case "vertical":
				parts.push(`${node.relative ? "v" : "V"}${f(node.y)}`);
				break;

			case "cubic":
				parts.push(`${node.relative ? "c" : "C"}${f(node.cx1)} ${f(node.cy1)} ${f(node.cx2)} ${f(node.cy2)} ${f(node.x)} ${f(node.y)}`);
				break;

			case "smoothCubic":
				parts.push(`${node.relative ? "s" : "S"}${f(node.cx2)} ${f(node.cy2)} ${f(node.x)} ${f(node.y)}`);
				break;
			case "quadratic":
				parts.push(`${node.relative ? "q" : "Q"}${f(node.cx)} ${f(node.cy)} ${f(node.x)} ${f(node.y)}`);
				break;
			case "smoothQuadratic":
				parts.push(`${node.relative ? "t" : "T"}${f(node.x)} ${f(node.y)}`);
				break;
			case "arc":
				parts.push(`${node.relative ? "a" : "A"}${f(node.rx)} ${f(node.ry)} ${f(node.rotation)} ${Number(node.largeArc)} ${Number(node.sweep)} ${f(node.x)} ${f(node.y)}`);
				break;
			case "close":
				parts.push(node.relative ? "z" : "Z");
				break;
		}
	}

	return parts.join("");
}
