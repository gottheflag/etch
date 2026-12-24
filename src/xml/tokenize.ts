/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { parseAttributes } from "./attribute/parse.js";
import type { XMLToken, XMLTokenizeResult, XMLWarning } from "./types.js";
import { getPosition } from "./position.js";
import {
	findRawTextEnd,
	findTagEnd
} from "./scan.js";
import {
	isRawTextElement,
	isValidXMLChar,
	isXMLName
} from "./names.js";

/**
 * Tokenize XML markup. Never throws; problems are returned as warnings.
 */
export function tokenizeXML(
	content: string
): XMLTokenizeResult {
	content = content
		.replace(/\r\n/g, "\n")
		.replace(/\r/g, "\n");

	const tokens: XMLToken[] = [];
	const warnings: XMLWarning[] = [];

	let i = 0;

	while (i < content.length) {
		const start = i;

		if (content.startsWith("<!--", i)) {
			const start = getPosition(content, i);

			const end = content.indexOf(
				"-->",
				i
			);

			if (end === -1) {
				warnings.push({
					code: "UNCLOSED_COMMENT",
					position: getPosition(content, i),
					severity: "error"
				});

				break;
			}

			const endPos = getPosition(content, end + 1);

			tokens.push({
				type: "comment",
				value: content.slice(
					i + 4 /* <!-- */,
					end
				),
				span: {
					start,
					end: endPos
				}
			});

			i = end + 3 /* --> */;

			continue;
		}

		if (content.startsWith("<![CDATA[", i)) {
			const start = getPosition(content, i);

			const end = content.indexOf(
				"]]>",
				i
			);

			if (end === -1) {
				warnings.push({
					code: "UNCLOSED_CDATA",
					position: getPosition(content, i),
					severity: "error"
				});

				break;
			}

			const endPos = getPosition(content, end + 1);

			tokens.push({
				type: "cdata",
				value: content.slice(
					i + 9 /* <![CDATA[ */,
					end
				),
				span: {
					start,
					end: endPos
				}
			});

			i = end + 3 /* ]]> */;

			continue;
		}

		if (/^<\?xml(\s|\?>)/.test(content.slice(i))) {
			const start = getPosition(content, i);

			const end = content.indexOf("?>", i);

			if (end === -1) {
				warnings.push({
					code: "UNCLOSED_PI",
					position: getPosition(content, i),
					severity: "error"
				});

				break;
			}

			const endPos = getPosition(content, end + 1);

			const raw = content.slice(i, end + 2 /* ?> */);

			const version =
				raw.match(/version\s*=\s*["']([^"']+)["']/)?.[ 1 ];

			const encoding =
				raw.match(/encoding\s*=\s*["']([^"']+)["']/)?.[ 1 ];

			const standalone =
				raw.match(/standalone\s*=\s*["']([^"']+)["']/)?.[ 1 ];

			tokens.push({
				type: "xml",
				version,
				encoding,
				standalone,
				span: {
					start,
					end: endPos
				}
			});

			i = end + 2 /* ?> */;

			continue;
		}

		if (content.startsWith("<?", i)) {
			const start = getPosition(content, i);

			const end = content.indexOf("?>", i);

			if (end === -1) {
				warnings.push({
					code: "UNCLOSED_PI",
					position: getPosition(content, i),
					severity: "error"
				});

				break;
			}

			const endPos = getPosition(content, end + 1);

			const raw = content.slice(
				i + 2 /* <? */,
				end
			);

			const space = raw.search(/\s/);

			const target = space === -1
				? raw
				: raw.slice(0, space);

			const value = space === -1
				? ""
				: raw.slice(space + 1);

			tokens.push({
				type: "pi",
				target,
				value,
				span: {
					start,
					end: endPos
				}
			});

			i = end + 2;

			continue;
		}

		if (content.startsWith("</", i)) {
			const start = getPosition(content, i);

			const end = findTagEnd(content, i);

			if (end === -1) {
				warnings.push({
					code: "UNCLOSED_TAG",
					position: getPosition(content, i),
					severity: "error"
				});

				break;
			}

			const endPos = getPosition(content, end + 1);

			const raw = content.slice(
				i,
				end + 1
			);

			const name = raw.match(
				/^<\/\s*([^\s>]+)/
			)?.[ 1 ];

			if (name && isXMLName(name)) {
				tokens.push({
					type: "closeTag",
					name,
					span: {
						start,
						end: endPos
					}
				});
			}

			i = end + 1;

			continue;
		}

		if (content[ i ] === "<") {
			const start = getPosition(content, i);

			const end = findTagEnd(
				content,
				i
			);

			if (end === -1) {
				warnings.push({
					code: "UNCLOSED_TAG",
					position: getPosition(content, i),
					severity: "error"
				});

				break;
			}

			const endPos = getPosition(content, end + 1);

			const raw = content.slice(
				i,
				end + 1
			);

			const name = raw.match(
				/^<\s*([^\s/>]+)/
			)?.[ 1 ];

			if (!name) {
				warnings.push({
					code: "MISSING_TAG_NAME",
					position: getPosition(content, i),
					severity: "error"
				});

				i = end + 1;

				continue;
			}

			if (!isXMLName(name)) {
				warnings.push({
					code: "INVALID_TAG_NAME",
					position: getPosition(content, i),
					severity: "error"
				});

				i = end + 1;

				continue;
			}

			const attrStart = raw.match(
				/^<\s*[^\s/>]+/
			)?.[ 0 ].length ?? 0;

			const attrEnd = raw.endsWith("/>")
				? raw.length - 2 /* /> */
				: raw.length - 1 /* > */;

			const attrSource = raw.slice(attrStart, attrEnd);

			const attributes = parseAttributes(attrSource)
				.filter((attr) => {
					if (!isXMLName(attr.name)) {
						warnings.push({
							code: "INVALID_ATTRIBUTE_NAME",
							position: getPosition(
								content,
								i + attr.offset
							),
							severity: "error"
						});

						return false;
					}

					return true;
				});

			const seen = new Set<string>();

			for (const attr of attributes) {
				if (seen.has(attr.name)) {
					warnings.push({
						code: "DUPLICATE_ATTRIBUTE",
						name: attr.name,
						position: getPosition(
							content,
							i + attr.offset
						),
						severity: "warning"
					});
				}

				seen.add(attr.name);
			}

			tokens.push({
				type: "openTag",
				name,
				attributes: attributes,
				selfClosing: raw.endsWith("/>"),
				span: {
					start,
					end: endPos
				}
			});

			i = end + 1;

			const rawText = isRawTextElement(name);

			if (rawText && !raw.endsWith("/>")) {
				const close = findRawTextEnd(content, i, name);

				if (close === -1) {
					const value = content.slice(i);

					for (const char of value) {
						if (!isValidXMLChar(char)) {
							warnings.push({
								code: "INVALID_CHARACTER",
								character: char,
								position: getPosition(content, i),
								severity: "error"
							});
						}
					}

					tokens.push({
						type: "text",
						value,
						span: {
							start: getPosition(content, i),
							end: getPosition(content, content.length)
						}
					});

					break;
				}

				const value = content.slice(i, close);

				if (value) {
					for (const char of value) {
						if (!isValidXMLChar(char)) {
							warnings.push({
								code: "INVALID_CHARACTER",
								character: char,
								position: getPosition(content, i),
								severity: "error"
							});
						}
					}

					tokens.push({
						type: "text",
						value,
						span: {
							start: getPosition(content, i),
							end: getPosition(content, close)
						}
					});
				}

				tokens.push({
					type: "closeTag",
					name,
					span: {
						start: getPosition(content, close),
						end: getPosition(
							content,
							close + name.length + 3
						)
					}
				});

				i = close + name.length + 3;

				continue;
			}

			continue;
		}

		if (content[ i ] !== "<") {
			const start = getPosition(content, i);

			const next = content.indexOf("<", i);

			const end = next === -1
				? content.length
				: next;

			const endPos = getPosition(content, end);

			const value = content.slice(i, end);

			for (const char of value) {
				if (!isValidXMLChar(char)) {
					warnings.push({
						code: "INVALID_CHARACTER",
						character: char,
						position: getPosition(content, i),
						severity: "error"
					});
				}
			}

			tokens.push({
				type: "text",
				value,
				span: {
					start,
					end: endPos
				}
			});

			i = end;

			continue;
		}

		if (i <= start) {
			warnings.push({
				code: "STALLED_PARSER",
				position: getPosition(content, i),
				severity: "error"
			});

			i++;
		}
	}

	return {
		tokens,
		warnings
	};
}
