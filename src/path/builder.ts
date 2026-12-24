/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathNode } from "./types.js";

/**
 * Fluent builder for {@link PathNode} lists.
 *
 * @example
 * ```ts
 * const d = serializePath([ ...new Builder().moveTo(0, 0).lineTo(10, 0).close() ]); // "M0 0L10 0Z"
 * ```
 */
export class Builder {
	private nodes: PathNode[] = [];

	moveTo(x: number, y: number, relative = false): this {
		this.nodes.push({
			type: "move",
			x,
			y,
			relative
		});

		return this;
	}

	lineTo(x: number, y: number, relative = false): this {
		this.nodes.push({
			type: "line",
			x,
			y,
			relative
		});

		return this;
	}

	horizontalTo(x: number, relative = false): this {
		this.nodes.push({
			type: "horizontal",
			x,
			relative
		});

		return this;
	}

	verticalTo(y: number, relative = false): this {
		this.nodes.push({
			type: "vertical",
			y,
			relative
		});

		return this;
	}

	cubicTo(
		cx1: number,
		cy1: number,
		cx2: number,
		cy2: number,
		x: number,
		y: number,
		relative = false
	): this {
		this.nodes.push({
			type: "cubic",
			cx1,
			cy1,
			cx2,
			cy2,
			x,
			y,
			relative
		});

		return this;
	}

	quadraticTo(
		cx: number,
		cy: number,
		x: number,
		y: number,
		relative = false
	): this {
		this.nodes.push({
			type: "quadratic",
			cx,
			cy,
			x,
			y,
			relative
		});

		return this;
	}

	smoothCubicTo(
		cx2: number,
		cy2: number,
		x: number,
		y: number,
		relative = false
	): this {
		this.nodes.push({
			type: "smoothCubic",
			cx2,
			cy2,
			x,
			y,
			relative
		});

		return this;
	}

	smoothQuadraticTo(x: number, y: number, relative = false): this {
		this.nodes.push({
			type: "smoothQuadratic",
			x,
			y,
			relative
		});

		return this;
	}

	arcTo(
		rx: number,
		ry: number,
		rotation: number,
		largeArc: boolean,
		sweep: boolean,
		x: number,
		y: number,
		relative = false
	): this {
		this.nodes.push({
			type: "arc",
			rx,
			ry,
			rotation,
			largeArc,
			sweep,
			x,
			y,
			relative
		});

		return this;
	}

	close(): this {
		this.nodes.push({
			type: "close"
		});

		return this;
	}

	add(node: PathNode): this {
		this.nodes.push(node);

		return this;
	}

	clear(): this {
		this.nodes.length = 0;

		return this;
	}

	[Symbol.iterator](): Iterator<PathNode> {
		return this.nodes[ Symbol.iterator ]();
	}
}
