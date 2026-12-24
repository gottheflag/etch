/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { SVGDocument, SVGNode, WalkHandler } from "./types.js";

/**
 * Walk `node` and its descendants depth-first. Returns `true` when stopped.
 */
export function walkNode(
	node: SVGNode,
	handler: WalkHandler
): boolean {
	const action = handler(node);

	if (action === "stop") {
		return true;
	}

	if (action === "skip") {
		return false;
	}

	if (node.type !== "element") {
		return false;
	}

	for (const child of node.children) {
		if (walkNode(child, handler)) {
			return true;
		}
	}

	return false;
}

/**
 * Walk every node of `document` depth-first, in document order.
 */
export function walk(
	document: SVGDocument,
	handler: WalkHandler
): void {
	for (const child of document.children) {
		if(walkNode(child, handler)) {
			return;
		}
	}
}
