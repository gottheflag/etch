/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { escapeText } from "../../../xml/escape.js";
import { sanitizeXML } from "../../../xml/sanitize.js";
import type { SVGElementNode, SVGTextNode } from "../types.js";
import type { SerializeTreeOptions } from "../options.js";

const RAW_TEXT_ELEMENTS = new Set([
	"script",
	"style"
]);

/**
 * Serialize a text node (escaped unless inside a raw-text element).
 */
export function serializeText(
	node: SVGTextNode,
	options: SerializeTreeOptions = {},
	parent?: SVGElementNode
): string {
	if (
		options.preserveRawEntities &&
		node.raw
	) {
		return node.raw;
	}

	const value = sanitizeXML(node.value);

	if (
		parent &&
		RAW_TEXT_ELEMENTS.has(parent.name)
	) {
		return value;
	}

	return escapeText(value);
}
