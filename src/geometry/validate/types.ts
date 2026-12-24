/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { CurvePath } from "../types.js";

/** Kinds of problems {@link validatePath} reports. */
export type PathIssueKind =
	/** A point is `NaN` or infinite. */
	"non-finite"
	/** A curve whose points all coincide. */
	| "zero-length"
	/** A curve shorter than the tolerance (not zero). */
	| "tiny"
	/** A curve does not start where the previous one ends. */
	| "gap"
	/**
	 * Arc data that cannot describe an ellipse (non-positive or non-finite
	 * radius, …).
	 */
	| "invalid-arc"
	/** A contour with no curves. */
	| "empty-contour"
	/** A closed contour enclosing no area (it fills nothing). */
	| "zero-area"
	/**
	 * A contour crossing itself or another contour (fill depends on the fill
	 * rule).
	 */
	| "self-intersection";

/** One problem found in a path. */
export interface PathIssue {
	kind: PathIssueKind;
	/** Contour index. */
	contour: number;
	/** Curve index in the contour, when the issue is about one curve. */
	curve?: number;
	/** Where, when it has a position. */
	point?: Vector;
	/** What was done about it (only in {@link repairPath} results). */
	fix?: "removed" | "snapped" | "bridged" | "dropped-arc" | "kept";
}

/** Result of {@link repairPath}. */
export interface RepairResult {
	/** The repaired path. */
	path: CurvePath;
	/** Every change made (and issues kept on purpose), with what was done. */
	fixes: PathIssue[];
}
