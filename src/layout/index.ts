/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Align, distribute and snapping helpers for editor tools. */

export { alignBoxes } from "./align.js";
export { distributeBoxes } from "./distribute.js";
export { snapTargets } from "./snap-targets.js";
export { snapPoint } from "./snap-point.js";
export { snapToGrid } from "./snap-grid.js";
export { snapAngle } from "./snap-angle.js";
export type {
	Offset,
	AlignMode,
	DistributeMode,
	SnapKind,
	SnapTarget,
	SnapResult
} from "./types.js";
export type { SnapTargetOptions, SnapOptions } from "./options.js";
