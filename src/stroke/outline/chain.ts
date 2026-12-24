/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { reverse } from "../../math/bezier/split.js";
import { lineCubic } from "../../math/bezier/make.js";

import type { Cubic } from "../../math/bezier/types.js";
import type { Vector } from "../../types.js";
import { dist } from "../../math/vector.js";

export class Chain {
	readonly segments: Cubic[] = [];
	current: Vector;

	constructor(readonly start: Vector, readonly eps: number) {
		this.current = start;
	}

	lineTo(p: Vector): void {
		if (dist(this.current, p) <= this.eps) {
			return;
		}

		this.segments.push(lineCubic(this.current, p));
		this.current = p;
	}

	curve(c: Cubic): void {
		// Snap the start to the current point to keep the chain watertight.
		if (dist(c.p0, this.current) > this.eps) {
			this.lineTo(c.p0);
		}

		if (c.line) {
			this.lineTo(c.p3);

			return;
		}

		this.segments.push({ p0: this.current, p1: c.p1, p2: c.p2, p3: c.p3 });
		this.current = c.p3;
	}

	curves(cs: Cubic[]): void {
		for (const c of cs) {
			this.curve(c);
		}
	}
}

/** Reverse a list of segments (and each segment). */
export function reversed(cs: Cubic[]): Cubic[] {
	const out: Cubic[] = [];

	for (let i = cs.length - 1; i >= 0; i--) {
		out.push(reverse(cs[ i ]));
	}

	return out;
}
