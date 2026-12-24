/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { num } from "../../math/basic.js";
import type { Attributes } from "../../xml/attribute/types.js";
import type { SVGNode } from "../tree/types.js";
import { PathElement } from "./path.js";
import { ShapeElement } from "./shape.js";

/**
 * Convert `<rect>` to path.
 *
 * @remarks
 * Supports rounded contours via `rx`/`ry`.
 *
 * @param attrs `x`, `y`, `width`, `height`, `rx`, `ry`.
 *
 * @see {@link https://www.w3.org/TR/SVG/shapes.html#RectElement | SVG spec
 * (rect)}
 */
export function rect(attrs: Attributes): string | null {
	/**
	 * The position of the rectangle on the x/y-axis
	 */
	const x = num(attrs.find(attr => attr.name === "x")?.value?.trim());
	const y = num(attrs.find(attr => attr.name === "y")?.value?.trim());
	/**
	 * The width/height of the rectangle
	 */
	const w = num(attrs.find(attr => attr.name === "width")?.value?.trim());
	const h = num(attrs.find(attr => attr.name === "height")?.value?.trim());
	/**
	 * The horizontal/vertical radius of the rectangle
	 */
	const rx_raw = attrs.find(attr => attr.name === "rx")?.value?.trim();
	const ry_raw = attrs.find(attr => attr.name === "ry")?.value?.trim();
	const rx = num(rx_raw ?? ry_raw);
	const ry = num(ry_raw ?? rx_raw);

	if (!(w > 0 && h > 0)) {
		return null;
	}

	// rounded rect if any radius present
	if (rx > 0 || ry > 0) {
		// crx/cry are clamped so radii never exceed half the w/h.
		/**
		 * w/2 is max feasible horizontal radius
		 */
		const crx = Math.min(rx || ry, w / 2);
		/**
		 * h/2 is max feasible vertical radius
		 */
		const cry = Math.min(ry || rx, h / 2);

		/**
		 * x0 is the left edge of the rectangle
		 */
		const x0 = x
		/**
		 * y0 is the top edge of the rectangle
		 */
		const y0 = y;
		/**
		 * x1 is the right edge of the rectangle
		 */
		const x1 = x + w;
		/**
		 * y1 is the bottom edge of the rectangle
		 */
		const y1 = y + h;

		return [
			// move to the top edge after left corner arc
			`M${x0 + crx} ${y0}`,
			// horizontal line to before top-right corner
			`H${x1 - crx}`,
			// arc to the right side
			`A${crx} ${cry} 0 0 1 ${x1} ${y0 + cry}`,
			// vertical line downward
			`V${y1 - cry}`,
			// arc to bottom edge
			`A${crx} ${cry} 0 0 1 ${x1 - crx} ${y1}`,
			// horizontal back to left
			`H${x0 + crx}`,
			// arc up left side
			`A${crx} ${cry} 0 0 1 ${x0} ${y1 - cry}`,
			// vertical up
			`V${y0 + cry}`,
			// arc back to start
			`A${crx} ${cry} 0 0 1 ${x0 + crx} ${y0}`,
			`Z`
		].join("");
	}

	// simple rectangle (clockwise)
	return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
}

/**
 * Wrapper around a `<rect>` element.
 */
export class RectElement extends ShapeElement {
	static tagName = "rect";

	/** Wrap `node` if it is a `<rect>` element. */
	static from(node: SVGNode): RectElement | null {
		return this.is(node, "rect") ? new RectElement(node) : null;
	}

	/**
	 * Convert to an equivalent `<path>`; presentation attributes are kept.
	 *
	 * @returns A new `Path`, or `null` when the shape renders nothing.
	 */
	toPathElement(): PathElement | null {
		const d = rect(this.node.attributes);

		return d
			? new PathElement(this.buildPathNode(
				d,
				[ "x", "y", "width", "height", "rx", "ry" ]
			))
			: null;
	}
}
