/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { SVGDocument } from "../types.js";
import type { SerializeTreeOptions } from "../options.js";
import { serializeNode } from "./node.js";

/**
 * Serialize a whole document back to markup.
 */
export function serializeTree(
	document: SVGDocument,
	options: SerializeTreeOptions = {}
): string {
	const pretty = options.pretty ?? false;
	const newline = options.newline ?? "\n";

	let out = "";

	if (document.declaration) {
		const attrs: string[] = [];

		if (document.declaration.version) {
			attrs.push(
				`version="${document.declaration.version}"`
			);
		}

		if (document.declaration.encoding) {
			attrs.push(
				`encoding="${document.declaration.encoding}"`
			);
		}

		if (document.declaration.standalone) {
			attrs.push(
				`standalone="${document.declaration.standalone}"`
			);
		}

		out += `<?xml ${attrs.join(" ")}?>`;

		if (pretty && document.children.length) {
			out += newline;
		}
	}

	out += document.children
		.map(node =>
			serializeNode(node, options, 0)
		)
		.join(pretty ? newline : "");

	return out;
}
