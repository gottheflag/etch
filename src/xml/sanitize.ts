/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { isValidXMLChar } from "./names.js";

/**
 * Remove characters that are not allowed in XML documents.
 */
export function sanitizeXML(value: string): string {
	let out = "";

	for (const char of value) {
		if (isValidXMLChar(char)) {
			out += char;
		}
	}

	return out;
}
