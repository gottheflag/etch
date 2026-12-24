/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { decodeXML } from "../../xml/decode.js";
import { tokenizeXML } from "../../xml/tokenize.js";
import type { SVGDocument, SVGElementNode, SVGNode } from "./types.js";
import type { TreeOptions } from "./options.js";

/**
 * Parse SVG/XML markup into a document tree. Never throws: malformed
 * markup is recovered and reported in `document.diagnostics`.
 */
export function parseTree(
	content: string,
	options: TreeOptions = {}
): SVGDocument {
	const document: SVGDocument = {
		type: "document",
		children: [],
		diagnostics: []
	};

	const stack: SVGElementNode[] = [];

	const result = tokenizeXML(content);
	const tokens = result.tokens;

	document.diagnostics.push(...result.warnings);

	for (const token of tokens) {
		if (token.type === "xml") {
			document.declaration = {
				version: token.version,
				encoding: token.encoding,
				standalone: token.standalone
			};
		}

		if (token.type === "text") {
			const decoded = options.decodeEntities === false
				? {
					value: token.value,
					diagnostics: []
				}
				: decodeXML(token.value);

			document.diagnostics.push(...decoded.diagnostics);

			const value = decoded.value;

			if (!(
				options.preserveWhitespace
					? value
					: value.trim()
			)) {
				continue;
			}

			appendNode(document, stack, {
				type: "text",
				value,
				raw: decoded.value !== token.value
					? token.value
					: undefined
			});

			continue;
		}

		if (token.type === "comment") {
			if (
				!options.comment?.keepEmpty
				&& !token.value.trim()
			) {
				continue;
			}

			appendNode(
				document,
				stack, {
				type: "comment",
				value: token.value
			});

			continue;
		}

		if (token.type === "cdata") {
			appendNode(
				document,
				stack, {
				type: "text",
				value: token.value
			});

			continue;
		}

		if (token.type === "closeTag") {
			const current = stack[ stack.length - 1 ];

			if (!current) {
				document.diagnostics.push({
					code: "UNEXPECTED_CLOSE_TAG",
					tag: token.name
				});

				continue;
			}

			// exact match
			if (current.name === token.name) {
				stack.pop();

				continue;
			}

			// search upward
			let index = -1;

			for (let i = stack.length - 1; i >= 0; i--) {
				if (stack[ i ].name === token.name) {
					index = i;
					break;
				}
			}

			// no matching open tag
			if (index === -1) {
				document.diagnostics.push({
					code: "UNEXPECTED_CLOSE_TAG",
					tag: token.name
				});

				continue;
			}

			document.diagnostics.push({
				code: "MISMATCHED_CLOSE_TAG",
				expected: current.name,
				got: token.name
			});

			while (stack.length - 1 > index) {
				const node = stack.pop()!;

				document.diagnostics.push({
					code: "AUTO_CLOSED_TAG",
					tag: node.name
				});
			}

			stack.pop();

			continue;
		}

		if (token.type === "openTag") {
			const node: SVGElementNode = {
				type: "element",
				name: token.name,
				attributes: token.attributes.map(attr => {
					if (options.decodeEntities === false) {
						return attr;
					}

					const decoded = decodeXML(attr.value ?? "");

					document.diagnostics.push(...decoded.diagnostics);

					return {
						...attr,
						value: decoded.value,
						raw: decoded.value !== attr.value
							? attr.value
							: undefined
					};
				}
				),
				children: []
			};

			appendNode(
				document,
				stack,
				node
			);

			if (!token.selfClosing) {
				stack.push(node);
			}

			continue;
		}
	}

	while (stack.length) {
		const node = stack.pop()!;

		document.diagnostics.push({
			code: "UNCLOSED_TAG",
			tag: node.name,
			severity: "error"
		});
	}

	return document;
}

function appendNode(
	document: SVGDocument,
	stack: SVGElementNode[],
	node: SVGNode
): void {
	const parent = stack[ stack.length - 1 ];

	if (parent) {
		parent.children.push(node);
	} else {
		document.children.push(node);
	}
}
