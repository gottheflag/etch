/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
	ExtractResult,
	Segment,
	Warning
} from "../types.js";
import type { ExtractOptions } from "../options.js";
import { Extractor } from "./extractor.js";
import { tokenizePath } from "../path/tokenize.js";
import { expandSegments } from "../path/expand.js";
import { segmentsToContours } from "../path/interpret.js";
import { round } from "../math/basic.js";
import { parseViewBox } from "./viewbox.js";
import { parseRoot } from "./root/parse.js";
import { parseTree } from "./tree/parse.js";
import { serializeTree } from "./tree/serialize/tree.js";
import {
	find,
	findAll} from "./tree/find.js";
import type { FindAllPredicate, FindPredicate } from "./tree/types.js";
import { walk } from "./tree/walk.js";
import type { WalkHandler } from "./tree/types.js";
import type { SVGDocument, SVGNode } from "./tree/types.js";
import type { TreeOptions } from "./tree/options.js";

/**
 * An SVG document.
 *
 * `SVG.parse()` reads a document into a tree you can search, walk and write
 * back out; `extract()` pulls the drawable geometry out of it. For geometry
 * alone, `SVG.extract()` skips building the tree.
 *
 * @example
 * const svg = SVG.parse(source);
 * svg.findAll(node => node.type === "element" && node.name === "path");
 * const { contours, viewBox } = svg.extract({ precision: 2 });
 *
 * @example
 * const { contours } = SVG.extract(source, { precision: 2 });
 */
export class SVG {
	readonly #source: string;
	readonly #options: TreeOptions;

	#tree?: SVGDocument;

	/**
	 * @param source Raw SVG text.
	 * @param options How to build the tree (parsed lazily, on first use).
	 */
	constructor(source: string, options: TreeOptions = {}) {
		this.#source = source;
		this.#options = options;
	}

	/**
	 * Parses an SVG document.
	 *
	 * @param source Raw SVG text.
	 * @param options How to build the tree.
	 */
	static parse(source: string, options: TreeOptions = {}): SVG {
		const svg = new SVG(source, options);

		void svg.tree;

		return svg;
	}

	/**
	 * Extracts the drawable geometry of an SVG document without building a
	 * tree.
	 *
	 * @param source Raw SVG text.
	 * @param options Extraction options.
	 */
	static extract(
		source: string,
		options: ExtractOptions = {}
	): ExtractResult {
		return extract(source, options);
	}

	/** The raw SVG text. */
	get source(): string {
		return this.#source;
	}

	/** The document tree (built on first access, then reused). */
	get tree(): SVGDocument {
		return this.#tree ??= parseTree(this.#source, this.#options);
	}

	/**
	 * Extracts the drawable geometry: every shape as path segments and
	 * contours, plus the viewBox and root attributes.
	 *
	 * @remarks
	 * Steps: parse the viewBox (or fall back to `<svg>` width/height), collect
	 * shapes as path data, tokenize and expand it into segments, interpret the
	 * segments into contours, and optionally round the contour points.
	 */
	extract(options: ExtractOptions = {}): ExtractResult {
		return extract(this.#source, options);
	}

	/** The first node matching `predicate`, depth-first. */
	find(predicate: FindPredicate): SVGNode | undefined {
		return find(this.tree, predicate);
	}

	/** Every node matching `predicate`, depth-first. */
	findAll(predicate: FindAllPredicate): SVGNode[] {
		return findAll(this.tree, predicate);
	}

	/** Visits every node depth-first; the handler can skip children or stop. */
	walk(handler: WalkHandler): void {
		walk(this.tree, handler);
	}

	/** The document serialized from its tree. */
	toString(): string {
		return serializeTree(this.tree);
	}

	[ Symbol.toPrimitive ](): string {
		return this.toString();
	}
}

function extract(source: string, options: ExtractOptions): ExtractResult {
	const warnings: Warning[] = [];

	const viewBox = parseViewBox(source, warnings);
	const draws = Extractor.extractDraws(source, warnings);

	const commands: Segment[] = [];

	for (const { draw } of draws) {
		commands.push(...expandSegments(
			tokenizePath(draw, warnings),
			warnings
		));
	}

	const contours = segmentsToContours(commands, warnings);

	/**
	 * The SVG spec recommends rounding to a fixed precision to avoid
	 * round-off errors.
	 *
	 * @see {@link https://svgwg.org/svg2-draft/types.html#Precision | SVGWG
	 * Precision}
	 */
	const precision = options.precision;

	if (typeof precision === "number") {
		for (const contour of contours) {
			for (const point of contour.points) {
				point.x = round(point.x, precision);
				point.y = round(point.y, precision);
			}
		}
	}

	return {
		viewBox,
		width: viewBox.width,
		height: viewBox.height,
		commands,
		contours,
		advanceWidth: viewBox.width || undefined,
		attributes: parseRoot(source)?.attributes ?? [],
		warnings
	};
}
