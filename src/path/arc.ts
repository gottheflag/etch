/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { angleBetween } from "../math/vector.js";
import type { Cubic } from "./types.js";

/**
 * Convert an SVG elliptical arc command into a sequence of cubic beziers.
 *
 * This follows the SVG spec algorithm:
 * - normalize radii.
 * - transform into arc's local coordinates system.
 * - compute center and angles.
 * - split into <= 90 degree chunks.
 * - approximate each chunk with a cubic bezier.
 *
 * @param x0 Start x
 * @param y0 Start y
 * @param rx Arc radius x
 * @param ry Arc radius y
 * @param phiDeg Rotation of the ellipse in degrees.
 * @param largeArc `large-arc-flag` (1/0).
 * @param sweep `sweep-flag` (1/0).
 * @param x End x
 * @param y End y
 * @param maxSegmentAngle Maximum angle (radians) covered by one cubic. Default
 *   `π/2`
 * (radial error ≈ 0.027 % of the radius); smaller values are more accurate.
 * @returns Cubic segments from the start point to `(x, y)`; empty when the
 *   endpoints coincide.
 *
 * @see {@link https://www.w3.org/TR/SVG2/implnote.html#ArcSyntax | W3C SVG 2
 * (Arc Syntax)}
 * @see {@link https://svgwg.org/svg2-draft/geometry.html | SVG 2 Geometry}
 */
export function arcToCubics(
	x0: number, y0: number,
	rx: number, ry: number,
	phiDeg: number,
	largeArc: number, sweep: number,
	x: number, y: number,
	maxSegmentAngle: number = Math.PI / 2
): Cubic[] {
	// If end points are identical (arc has zero length)
	if (x0 === x && y0 === y) {
		return [];
	}

	// Flags must be 0/1
	largeArc = largeArc ? 1 : 0;
	sweep = sweep ? 1 : 0;

	// Radii are always treated as positive magnitudes.
	rx = Math.abs(rx);
	ry = Math.abs(ry);

	const EPS = 1e-12;

	// Degenerate radii (treat as straight line approximated by one cubic).
	if (rx < EPS || ry < EPS) {
		// 1/3 along the line
		const c1x = x0 + (x - x0) / 3;
		const c1y = y0 + (y - y0) / 3;
		// 2/3 along the line
		const c2x = x0 + 2 * (x - x0) / 3;
		const c2y = y0 + 2 * (y - y0) / 3;

		return [ {
			x1: c1x,
			y1: c1y,
			x2: c2x,
			y2: c2y,
			x,
			y
		} ];
	}

	// Convert axis rotation to radians (JS doesn't understand degrees)
	const phi = (phiDeg * Math.PI) / 180; // deg > rad

	const cosPhi = Math.cos(phi); // cos(phi)
	const sinPhi = Math.sin(phi); // sin(phi)

	// Midpoint delta in global coords.
	// half the horizontal distance start->end
	const dx2 = (x0 - x) / 2;
	// half the vertical distance start->end
	const dy2 = (y0 - y) / 2;

	// Rotate into the ellipse's local frame (x1', y1')
	// ' means after transformation
	const x1p = cosPhi * dx2 + sinPhi * dy2;
	const y1p = -sinPhi * dx2 + cosPhi * dy2;

	const rx2 = rx * rx;
	const ry2 = ry * ry;

	// lambda checks whether radii are big enough to reach endpoints.
	const lambda =
		// normalized x-distance squared
		(x1p * x1p) / rx2 +
		// normalized y-distance squared
		(y1p * y1p) / ry2;

	// If lambda > 1, scale radii up uniformly (spec requirement)
	if (lambda > 1) {
		// minimal scale to make `lambda == 1`
		const scale = Math.sqrt(lambda);

		rx *= scale;
		ry *= scale;
	}

	const RX2 = rx * rx;
	const RY2 = ry * ry;

	// Compute center in local coordinates
	const num = RX2 * RY2 - RX2 * y1p * y1p - RY2 * x1p * x1p;
	// num = r_x^2 * r_y^2 - r_x^2 y1'^2 - r_y^2 x1'^2

	const den = RX2 * y1p * y1p + RY2 * x1p * x1p;
	// den = r_x^2 y1'^2 + r_y^2 x1'^2

	// avoid division by zero
	const ratio = den === 0 ? 0 : num / den;
	// clamp to 0 to avoid NaN
	let c = Math.sqrt(Math.max(0, ratio));

	// Choose sign based on flags (spec)
	if (largeArc === sweep) {
		c = -c;
	}

	// Center (cx', cy') in local coordinates.
	const cxp = c * (rx * y1p) / ry;
	const cyp = c * (-ry * x1p) / rx;

	// Map center back to global coordinates.
	const cx = cosPhi * cxp - sinPhi * cyp + (x0 + x) / 2;
	// rotate back + add midpoint
	const cy = sinPhi * cxp + cosPhi * cyp + (y0 + y) / 2;

	// Functions to map local ellipse points to global points.
	const mapX = (xp: number, yp: number) =>
		// rotate + translate
		cosPhi * xp - sinPhi * yp + cx;

	const mapY = (xp: number, yp: number) =>
		sinPhi * xp + cosPhi * yp + cy;

	// Unit vectors from center to endpoints in local coordinates.
	const ux = (x1p - cxp) / rx;
	const uy = (y1p - cyp) / ry;

	const vx = (-x1p - cxp) / rx;
	const vy = (-y1p - cyp) / ry;

	let theta1 = angleBetween(1, 0, ux, uy);
	let dtheta = angleBetween(ux, uy, vx, vy);

	// Ensure dtheta direction matches sweep flag.
	if (!sweep && dtheta > 0) {
		dtheta -= 2 * Math.PI; // go the other way around
	}

	if (sweep && dtheta < 0) {
		dtheta += 2 * Math.PI;
	}

	// Split the arc so each segment covers at most `maxAngle`.
	const maxAngle = maxSegmentAngle > 0
		? Math.min(maxSegmentAngle, Math.PI / 2)
		: Math.PI / 2;

	const segmentsCount = Math.max(
		1,
		Math.ceil(Math.abs(dtheta) / maxAngle - 1e-9)
	);

	// angle per segment
	const delta = dtheta / segmentsCount;

	const cubics: Cubic[] = [];

	for (let i = 0; i < segmentsCount; i++) {
		const t1 = theta1 + i * delta; // segment start angle
		const t2 = t1 + delta; // segment end angle

		const cosT1 = Math.cos(t1);
		const sinT1 = Math.sin(t1);
		const cosT2 = Math.cos(t2);
		const sinT2 = Math.sin(t2);

		// Endpoints in local ellipse coordinates.
		const e1x = rx * cosT1; // parametric ellipse x = rx cos t
		const e1y = ry * sinT1; // parametric ellipse y = ry sin t
		const e2x = rx * cosT2;
		const e2y = ry * sinT2;

		// Alpha controls bezier handle length for arc approximation.
		const alpha = (4 / 3) * Math.tan((t2 - t1) / 4);
		// Derived from matching tangent at endpoints.

		// Control points in local coordinates.
		const c1x = e1x - alpha * rx * sinT1; // subtract along tangent
		const c1y = e1y + alpha * ry * cosT1;

		const c2x = e2x + alpha * rx * sinT2; // add along tangent
		const c2y = e2y - alpha * ry * cosT2;

		cubics.push({
			x1: mapX(c1x, c1y),
			y1: mapY(c1x, c1y),

			x2: mapX(c2x, c2y),
			y2: mapY(c2x, c2y),

			x: mapX(e2x, e2y),
			y: mapY(e2x, e2y),

			arc: {
				center: { x: cx, y: cy },
				rx,
				ry,
				rotation: phi,
				start: t1,
				sweep: delta
			}
		});
	}

	return cubics;
}
