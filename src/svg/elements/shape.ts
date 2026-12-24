/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Attribute, Attributes } from "../../xml/attribute/types.js";
import { isElement } from "../tree/guards.js";
import type { SVGElementNode, SVGNode } from "../tree/types.js";
import type { PathElement } from "./path.js";
import { Path } from "../../path/path.js";

/**
 * Base class for object wrappers around SVG shape elements
 * (`<rect>`, `<circle>`, …) in a parsed tree.
 */
export abstract class ShapeElement {
	/** Element name this class wraps (e.g. `"rect"`). */
	static tagName: string;

	/**
	 * @param node The wrapped element node.
	 */
	constructor(readonly node: SVGElementNode) { }

	/**
	 * Wrap `node` if it is an element of this shape's type.
	 *
	 * @param node Any tree node.
	 * @returns A wrapper, or `null` when the node is not of this type.
	 */
	static from(_node: SVGNode): ShapeElement | null {
		return null;
	}

	/**
	 * Whether `node` is an element named `name`.
	 */
	protected static is(node: SVGNode, name: string): node is SVGElementNode {
		return isElement(node) && node.name === name;
	}

	/**
	 * Convert this shape to an equivalent `<path>` element.
	 *
	 * @returns A new {@link PathElement} carrying the shape's other attributes
	 * (the original node is not modified), or `null` when the shape is
	 * degenerate (e.g. zero width) and renders nothing.
	 */
	abstract toPathElement(): PathElement | null;

	/**
	 * The shape's geometry as path data.
	 *
	 * @returns A {@link Path}, or `null` when the shape renders nothing.
	 */
	toPath(): Path | null {
		const element = this.toPathElement();

		return element ? Path.parse(element.d) : null;
	}

	/**
	 * Get an attribute value by name.
	 */
	getAttribute(name: string): string | undefined {
		return this.node.attributes.find(attr => attr.name === name)?.value;
	}

	/**
	 * Create a new element of this shape's type.
	 *
	 * @param attributes Initial attributes.
	 * @param children Initial children.
	 */
	static create<T extends (new (node: SVGElementNode) => ShapeElement) & typeof ShapeElement>(
		this: T,
		attributes: Attributes = [],
		children: SVGNode[] = []
	): InstanceType<T> {
		return new this({
			type: "element",
			name: this.tagName,
			attributes,
			children
		}) as InstanceType<T>;
	}

	/**
	 * Build a `<path>` node carrying `d` and every attribute of this
	 * element except the geometry attributes listed in `geometry`.
	 *
	 * @internal
	 */
	protected buildPathNode(
		d: string,
		geometry: readonly string[]
	): SVGElementNode {
		const d_attr: Attribute = {
			name: "d",
			value: d,
			offset: -1,
			quote: '"'
		};

		const attributes: Attributes = [
			d_attr,
			...this.node.attributes.filter(attr => !geometry.includes(attr.name))
		];

		return {
			type: "element",
			name: "path",
			attributes,
			children: []
		};
	}
}
