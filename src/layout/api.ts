/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Layout: aligning and distributing boxes, and snapping points — the
 * geometry behind align panels, smart guides and grids.
 *
 * @example
 * import { Geometry, Layout } from "@gottheflag/etch";
 *
 * const offsets = Layout.align(boxes, "left");
 * const targets = Layout.snapTargets(paths);
 * const hit = Layout.snap(pointer, targets, { radius: 6 });
 *
 * @module
 */

export { alignBoxes as align } from "./align.js";
export { distributeBoxes as distribute } from "./distribute.js";
export { snapTargets } from "./snap-targets.js";
export { snapPoint as snap } from "./snap-point.js";
export { snapToGrid } from "./snap-grid.js";
export { snapAngle } from "./snap-angle.js";
export type {
	AlignMode,
	DistributeMode,
	Offset,
	SnapKind,
	SnapResult,
	SnapTarget
} from "./types.js";
export type { SnapOptions, SnapTargetOptions } from "./options.js";
export type { Box } from "../geometry/types.js";
