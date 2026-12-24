/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Geometry validation and repair. {@link validatePath} only reports;
 * {@link repairPath} fixes what can be fixed without changing the shape
 * beyond `tolerance`, under a fixed policy, and reports every fix.
 */

export { validatePath } from "./validate.js";
export { repairPath } from "./repair.js";
export type { ValidateOptions } from "./options.js";
export type { PathIssueKind, PathIssue, RepairResult } from "./types.js";
