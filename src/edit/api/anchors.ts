/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import { type PathLocation } from "../../geometry/types.js";
import { convertAnchor as convertAnchorCurves } from "../convert-anchor.js";
import { removeAnchor as removeAnchorCurves } from "../remove-anchor.js";
import { removeAnchors as removeAnchorsReport } from "../remove-anchors.js";
import { splitAt } from "../split-at.js";
import type { AnchorKind } from "../types.js";

/**
 * Adds an anchor at a location without changing the shape (Add Anchor Point).
 * The new anchor starts curve `location.curve + 1` of that contour.
 */
export function insertAnchor(path: PathInput, location: PathLocation): Path {
	return Path.fromCurves(splitAt(path, location));
}

/**
 * Removes an anchor, refitting the neighbouring curves (Delete Anchor Point).
 */
export function removeAnchor(
	path: PathInput,
	contour: number,
	anchor: number
): Path {
	return Path.fromCurves(removeAnchorCurves(path, contour, anchor));
}

/**
 * Converts an anchor to `"corner"`, `"smooth"` or `"symmetric"` (Convert Anchor
 * Point).
 */
export function convertAnchor(
	path: PathInput,
	contour: number,
	anchor: number,
	kind: AnchorKind
): Path {
	return Path.fromCurves(convertAnchorCurves(path, contour, anchor, kind));
}

/**
 * Remove anchors with the smallest change of shape and report how far the
 * outline moved.
 */
export function removeAnchors(
	path: PathInput,
	anchors: ReadonlyArray<readonly [ number, number ]>,
	options: { tolerance?: number } = {}
): {
	path: Path;
	removed: Array<[ number, number ]>;
	kept: Array<[ number, number ]>;
	deviation: number;
} {
	const r = removeAnchorsReport(path, anchors, options);

	return {
		...r,
		path: Path.fromCurves(r.path)
	};
}
