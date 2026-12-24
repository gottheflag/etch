/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { SVGDocument, SVGElementNode, SVGNode } from "./types.js";

function linkNodeParents(node: SVGNode, parent?: SVGElementNode): void {
	if (node.type !== "text") {
		node.parent = parent;
	}

	if (node.type !== "element") {
		return;
	}

	for (const child of node.children) {
		linkNodeParents(child, node);
	}
}

/**
 * Set the `parent` back-reference on every element and comment node.
 *
 * @remarks
 * Linking makes the tree cyclic, so `JSON.stringify` will no longer work on it.
 * Serialization with {@link serializeTree} is unaffected.
 *
 * @param document A parsed document.
 */
export function linkParents(document: SVGDocument): void {
	for (const child of document.children) {
		linkNodeParents(child);
	}
}
