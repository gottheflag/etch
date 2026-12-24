/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
	SVGDocument,
	SVGNode,
	FindPredicate,
	FindAllPredicate
} from "./types.js";
import { walk } from "./walk.js";

/**
 * First node (depth-first, document order) matching `predicate`.
 */
export function find(
	document: SVGDocument,
	predicate: FindPredicate
): SVGNode | undefined {
	let found: SVGNode | undefined;

	walk(document, node => {
		if (found) {
			return;
		}

		if (predicate(node)) {
			found = node;

			return "stop";
		}
	});

	return found;
}

/**
 * All nodes (depth-first, document order) matching `predicate`.
 */
export function findAll(
	document: SVGDocument,
	predicate: FindAllPredicate
): SVGNode[] {
	const matches: SVGNode[] = [];

	walk(document, node => {
		if (predicate(node)) {
			matches.push(node);
		}
	});

	return matches;
}
