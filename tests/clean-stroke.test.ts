/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { outlineStroke } from "../src/stroke/index.js";
import {
	WindingIndex,
	intersections,
	nearestPoint
} from "../src/geometry/index.js";
import { CASES } from "./visual/cases.js";

test("outlineStroke({ clean: true }) covers the same region with non-overlapping contours", () => {
	let checked = 0;

	for (const c of CASES) {
		const raw = outlineStroke(c.d, c.options);

		if (!raw.d) {
			continue;
		}

		const clean = outlineStroke(c.d, { ...c.options, clean: true });
		const a = new WindingIndex(raw.d);
		const b = new WindingIndex(clean.d);

		for (let y = 0.37; y < 100; y += 3.1) {
			for (let x = 0.29; x < 100; x += 3.1) {
				const p = {
					x,
					y
				};

				const want = a.contains(p, "nonzero");

				if (b.contains(p, "nonzero") === want
					&& b.contains(p, "evenodd") === want) {
					continue;
				}

				// Both outlines are within the stroke tolerance of the exact
				// boundary.
				const near = nearestPoint(raw.d, p)?.distance ?? Infinity;

				assert.ok(
					near < 2 * (c.options.tolerance
						?? (c.options.width ?? 1) / 200),
					`${c.name}: mismatch at ${x.toFixed(2)},${y.toFixed(2)}`
				);
			}
		}

		for (const h of intersections(clean.d)) {
			assert.ok(
				(h.a.t === 0 || h.a.t === 1) && (h.b.t === 0 || h.b.t === 1),
				`${c.name}: crossing in clean outline`
			);
		}

		checked++;
	}

	assert.ok(checked > 40);
});

test("clean outline of a self-crossing stroke is a single contour", () => {
	const clean = outlineStroke(
		"M10 10 L90 90 M90 10 L10 90",
		{ width: 10, clean: true }
	);

	assert.equal(clean.contours.length, 1);

	const raw = outlineStroke("M10 10 L90 90 M90 10 L10 90", { width: 10 });

	assert.equal(raw.contours.length, 2);
});
