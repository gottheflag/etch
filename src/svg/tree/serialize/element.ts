/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { SVGElementNode } from "../types.js";
import type { SerializeTreeOptions } from "../options.js";
import { serializeAttributes } from "./attributes.js";
import { serializeNode } from "./node.js";

/**
 * Serialize an element and its children.
 */
export function serializeElement(
	node: SVGElementNode,
	options: SerializeTreeOptions = {},
	depth: number = 0
): string {
	const pretty = options.pretty ?? false;
	const indent = options.indent ?? "    ";
	const newline = options.newline ?? "\n";
	const selfClose = options.selfClose ?? true;

	const pad = pretty
		? indent.repeat(depth)
		: "";

	const attributes = serializeAttributes(
		node.attributes
	);

	const open = attributes
		? `<${node.name} ${attributes}`
		: `<${node.name}`;

	const children = node.children
		.map(child =>
			serializeNode(
				child,
				options,
				depth + 1,
				node
			)
		)
		.join(pretty ? newline : "");

	const multiline =
		pretty
		&& node.children.some(
			child => child.type !== "text"
		);

	if (!node.children.length) {
		return selfClose
			? `${pad}${open}/>`
			: `${pad}${open}></${node.name}>`;
	}

	if (!multiline) {
		return `${pad}${open}>${children}</${node.name}>`;
	}

	return `${pad}${open}>${newline}${children}${newline}${pad}</${node.name}>`;
}
