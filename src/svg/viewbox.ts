/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { num } from "../math/basic.js";
import { ViewBox, Warning } from "../types.js";
import { parseAttributes } from "../xml/attribute/parse.js";
import { SVG_OPEN_RE } from "./root/regex.js";

/** The `viewBox` attribute value (group 1). */
const VIEWBOX_RE = /viewbox\s*=\s*['"]([^'"]+)['"]/i;

/**
 * Parse a viewBox attribute value.
 *
 * Fallback to the width/height attributes
 * if the viewBox attribute is invalid.
 *
 * @param content The SVG content
 * @param warnings Warnings collector
 * @returns A `ViewBox` object
 */
export function parseViewBox(
	content: string,
	warnings: Warning[] | null = null
): ViewBox {
	const match = content.match(VIEWBOX_RE);

	if (match) {
		const vb = parseViewBoxValue(match[ 1 ], warnings);

		if (vb) {
			return vb;
		}
	}

	const svgMatch = content.match(SVG_OPEN_RE);

	if (svgMatch) {
		const attrs = parseAttributes(svgMatch[ 0 ]);
		const width = num(attrs.find(attr => attr.name === "width")?.value?.trim());
		const height = num(attrs.find(attr => attr.name === "height")?.value?.trim());

		return {
			x: 0,
			y: 0,
			width,
			height
		};
	}

	warnings?.push({ code: "NO_VIEWBOX" });

	return {
		x: 0,
		y: 0,
		width: 0,
		height: 0
	};
}

/**
 * Parse the raw viewBox value into a `ViewBox` object or `null` if invalid.
 *
 * @param raw The raw viewBox value (e.g. `"0 0 100 100"`)
 * @param warnings Warnings collector
 * @returns A `ViewBox` object or `null`
 */
export function parseViewBoxValue(
	raw: string,
	warnings: Warning[] | null = null
): ViewBox | null {
	const parts = raw.trim().split(/[\s,]+/).filter(Boolean);

	if (parts.length !== 4) {
		warnings?.push({ code: "INVALID_VIEWBOX", value: raw });

		return null;
	}

	const nums = parts.map(Number);

	if (nums.some(n => !Number.isFinite(n))) {
		warnings?.push({ code: "INVALID_VIEWBOX", value: raw });

		return null;
	}

	const [ x, y, width, height ] = nums;

	return {
		x,
		y,
		width,
		height
	};
}
