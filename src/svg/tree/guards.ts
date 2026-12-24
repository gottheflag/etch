/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import {
	SVGCommentNode,
	SVGElementNode,
	SVGNode,
	SVGTextNode
} from "./types.js";

/**
 * Whether `node` is an element.
 */
export function isElement(
	node: SVGNode
): node is SVGElementNode {
	return node.type === "element";
}

/**
 * Whether `node` is a text node.
 */
export function isText(
	node: SVGNode
): node is SVGTextNode {
	return node.type === "text";
}

/**
 * Whether `node` is a comment.
 */
export function isComment(
	node: SVGNode
): node is SVGCommentNode {
	return node.type === "comment";
}
