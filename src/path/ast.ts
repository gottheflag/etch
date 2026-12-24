/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Command, Segment } from "../types.js";
import type { PathNode } from "./types.js";

/**
 * Convert expanded segments (one command each) into typed {@link PathNode}s.
 */
export function segmentsToAST(segments: readonly Segment[]): PathNode[] {
	const nodes: PathNode[] = [];

	for (const { command, values } of segments) {
		const relative = command === command.toLowerCase();

		switch (command.toUpperCase() as Command) {
			case "M":
				nodes.push({
					type: "move",
					x: values[ 0 ],
					y: values[ 1 ],
					relative
				});
				break;

			case "L":
				nodes.push({
					type: "line",
					x: values[ 0 ],
					y: values[ 1 ],
					relative
				});
				break;

			case "H":
				nodes.push({
					type: "horizontal",
					x: values[ 0 ],
					relative
				});
				break;

			case "V":
				nodes.push({
					type: "vertical",
					y: values[ 0 ],
					relative
				});
				break;

			case "C":
				nodes.push({
					type: "cubic",
					cx1: values[ 0 ],
					cy1: values[ 1 ],
					cx2: values[ 2 ],
					cy2: values[ 3 ],
					x: values[ 4 ],
					y: values[ 5 ],
					relative
				});
				break;

			case "S":
				nodes.push({
					type: "smoothCubic",
					cx2: values[ 0 ],
					cy2: values[ 1 ],
					x: values[ 2 ],
					y: values[ 3 ],
					relative
				});
				break;

			case "Q":
				nodes.push({
					type: "quadratic",
					cx: values[ 0 ],
					cy: values[ 1 ],
					x: values[ 2 ],
					y: values[ 3 ],
					relative
				});
				break;

			case "T":
				nodes.push({
					type: "smoothQuadratic",
					x: values[ 0 ],
					y: values[ 1 ],
					relative
				});
				break;

			case "A":
				nodes.push({
					type: "arc",
					rx: values[ 0 ],
					ry: values[ 1 ],
					rotation: values[ 2 ],
					largeArc: Boolean(values[ 3 ]),
					sweep: Boolean(values[ 4 ]),
					x: values[ 5 ],
					y: values[ 6 ],
					relative
				});
				break;

			case "Z":
				nodes.push({
					type: "close",
					...(relative ? { relative } : {})
				});
				break;
		}
	}

	return nodes;
}
