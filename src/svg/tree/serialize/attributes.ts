/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Attributes } from "../../../xml/attribute/types.js";
import { escapeAttribute } from "../../../xml/escape.js";
import { sanitizeXML } from "../../../xml/sanitize.js";
import type { SerializeTreeOptions } from "../options.js";

/**
 * Serialize an attribute list (with a leading space when non-empty).
 */
export function serializeAttributes(
	attributes: Attributes,
	options: SerializeTreeOptions = {}
): string {
	return attributes
		.map(attr => {
			if (attr.value === "") {
				return attr.name;
			}

			const quote = attr.quote ?? '"';

			const value =
				options.preserveRawEntities &&
				attr.raw
					? attr.raw
					: escapeAttribute(
						sanitizeXML(attr.value)
					);

			return `${attr.name}=${quote}${value}${quote}`;
		})
		.join(" ");
}
