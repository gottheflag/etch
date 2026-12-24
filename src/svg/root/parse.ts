/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { parseAttributes } from "../../xml/attribute/parse.js";
import type { Attributes } from "../../xml/attribute/types.js";
import { SVG_OPEN_RE } from "./regex.js";

/**
 * Parse the attributes of the first `<svg>` opening tag in `content`.
 *
 * @param content Raw SVG text.
 * @returns The root attributes, or `null` when no `<svg>` tag is found.
 */
export function parseRoot(content: string): { attributes: Attributes } | null {
	const match = content.match(SVG_OPEN_RE)

	if (!match) {
		return null;
	}

	return {
		attributes: parseAttributes(match[ 0 ])
	};
}
