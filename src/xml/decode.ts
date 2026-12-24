/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { DecodeResult, XMLWarning } from "./types.js";

const NAMED_ENTITIES: Record<string, string> = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: `"`,
	apos: `'`
};

/**
 * Decode character references and the five predefined XML entities.
 * Unknown or invalid references are kept as written and reported.
 */
export function decodeXML(
	value: string
): DecodeResult {
	const diagnostics: XMLWarning[] = [];

	value = value.replace(
		/&#(\d+);/g,
		(entity, code) => {
			const num = Number(code);

			if (!Number.isFinite(num)) {
				diagnostics.push({
					code: "INVALID_CHAR_REFERENCE",
					entity,
					severity: "error"
				});

				return entity;
			}

			return String.fromCodePoint(num);
		}
	);

	value = value.replace(
		/&#x([0-9a-fA-F]+);/g,
		(entity, code) => {
			const num = parseInt(code, 16);

			if (!Number.isFinite(num)) {
				diagnostics.push({
					code: "INVALID_CHAR_REFERENCE",
					entity,
					severity: "error"
				});

				return entity;
			}

			return String.fromCodePoint(num);
		}
	);

	value = value.replace(
		/&([a-zA-Z_:][a-zA-Z0-9_.:-]*);/g,
		(entity, name) => {
			const decoded = NAMED_ENTITIES[ name ];

			if (!decoded) {
				diagnostics.push({
					code: "INVALID_ENTITY",
					entity,
					severity: "warning"
				});

				return entity;
			}

			return decoded;
		}
	);

	return {
		value,
		diagnostics
	};
}
