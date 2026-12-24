/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { SVGElementNode, SVGNode } from "../types.js";
import type { SerializeTreeOptions } from "../options.js";
import { serializeComment } from "./comment.js";
import { serializeElement } from "./element.js";
import { serializeText } from "./text.js";

/**
 * Serialize any tree node.
 */
export function serializeNode(
	node: SVGNode,
	options: SerializeTreeOptions = {},
	depth: number = 0,
	parent?: SVGElementNode
): string {
	if (node.type === "element") {
		return serializeElement(node, options, depth);
	}

	if (node.type === "text") {
		return serializeText(node, options, parent);
	}

	if (node.type === "comment") {
		return serializeComment(node);
	}

	return "";
}
