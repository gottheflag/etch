/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { escapeComment } from "../../../xml/escape.js";
import { sanitizeXML } from "../../../xml/sanitize.js";
import { SVGCommentNode } from "../types.js";

/**
 * Serialize a comment node.
 */
export function serializeComment(node: SVGCommentNode): string {
	const text = escapeComment(sanitizeXML(node.value));

	return `<!--${text}-->`;
}
