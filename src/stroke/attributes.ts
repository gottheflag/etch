/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Attributes } from "../xml/attribute/types.js";
import type {
	AttributeSource,
	LineCap,
	LineJoin} from "./types.js";
import type { StrokeOptions } from "./options.js";

const CAPS: readonly LineCap[] = [ "butt", "round", "square" ];

const JOINS: readonly LineJoin[] = [ "miter", "round", "bevel" ];

/**
 * Resolve presentation attributes into a lookup, letting declarations in an
 * inline `style` attribute win over attributes (as in CSS).
 */
export function lookup(
	source: AttributeSource
): (name: string) => string | undefined {
	const map = new Map<string, string>();

	if (Array.isArray(source)) {
		for (const a of source as Attributes) {
			map.set(a.name.toLowerCase(), a.value);
		}
	} else {
		for (const [ k, v ] of Object.entries(source)) {
			if (v !== undefined) {
				map.set(k.toLowerCase(), v);
			}
		}
	}

	const style = map.get("style");

	if (style) {
		for (const decl of style.split(";")) {
			const i = decl.indexOf(":");

			if (i <= 0) {
				continue;
			}

			const key = decl.slice(0, i).trim().toLowerCase();

			const value = decl.slice(i + 1).replace(
				/!important\s*$/i,
				""
			).trim();

			if (key && value) {
				map.set(key, value);
			}
		}
	}

	return name => map.get(name)?.trim();
}

/**
 * Leading number of a CSS length (`"2"`, `"2px"`, `"1.5e1"`); `undefined` if
 * none.
 */
function length(value: string | undefined): number | undefined {
	if (value === undefined) {
		return undefined;
	}

	const m = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/i.exec(value);

	if (!m) {
		return undefined;
	}

	const n = Number(m[ 0 ]);

	return Number.isFinite(n) ? n : undefined;
}

/**
 * Read the stroke presentation attributes of an element
 * (`stroke`, `stroke-width`, `stroke-linejoin`, `stroke-linecap`,
 * `stroke-miterlimit`, `stroke-dasharray`, `stroke-dashoffset`,
 * including declarations inside an inline `style`) into {@link StrokeOptions}.
 *
 * Inherited values (from parent `<g>` elements or stylesheets) are not
 * resolved — pass the computed attributes if you need them. Percentages and
 * `em` units are not resolved either; their leading number is used.
 *
 * @param attributes The element's attributes.
 * @returns The stroke options, or `null` when the element is not stroked
 * (`stroke` missing or `none`, or a non-positive `stroke-width`).
 */
export function strokeOptionsFromAttributes(
	attributes: AttributeSource
): StrokeOptions | null {
	const get = lookup(attributes);
	const stroke = get("stroke");

	if (stroke === undefined || stroke === "none" || stroke === "transparent") {
		return null;
	}

	const width = length(get("stroke-width")) ?? 1;

	if (!(width > 0)) {
		return null;
	}

	const options: StrokeOptions = { width };

	const join = get("stroke-linejoin");

	// SVG 2 values `miter-clip` and `arcs` fall back to `miter`, as in
	// browsers.
	if (join && (JOINS as readonly string[]).includes(join)) {
		options.join = join as LineJoin;
	}

	const cap = get("stroke-linecap");

	if (cap && (CAPS as readonly string[]).includes(cap)) {
		options.cap = cap as LineCap;
	}

	const miter = length(get("stroke-miterlimit"));

	if (miter !== undefined) {
		options.miterLimit = miter;
	}

	const dash = get("stroke-dasharray");

	if (dash && dash !== "none") {
		const values = dash.split(/[\s,]+/).filter(Boolean).map(v => length(v)
			?? NaN);

		options.dashArray = values;
	}

	const offset = length(get("stroke-dashoffset"));

	if (offset !== undefined) {
		options.dashOffset = offset;
	}

	return options;
}
