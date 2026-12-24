/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
	Edit,
	Geometry,
	Layout,
	Path,
	PathElement,
	Pathfinder,
	RectElement,
	SVG,
	Shape,
	Stroke,
	Transform,
	type CurvePath,
	type SVGElementNode
} from "../src/index.js";
import {
	expandSegments,
	segmentsToAST,
	segmentsToContours,
	serializePath,
	tokenizePath
} from "../src/path/index.js";
import {
	area,
	bounds,
	containsPoint,
	intersections,
	nearestPoint,
	pathLength,
	pointAtLength,
	toCurvePath,
	toPathData
} from "../src/geometry/index.js";
import {
	divide,
	exclude,
	intersect,
	merge,
	removeOverlaps,
	subtract,
	trim,
	unite
} from "../src/pathfinder/index.js";
import { outlineElement, outlineStroke } from "../src/stroke/index.js";
import {
	parseTransform,
	rotation,
	scaling,
	transformPath,
	translation
} from "../src/transform/index.js";
import {
	closePath,
	cutAt,
	fitCurve,
	offsetPath,
	reversePath,
	roundCorners,
	simplify,
	splitAt
} from "../src/edit/index.js";
import { rectPath, starPath } from "../src/shape/index.js";
import { alignBoxes } from "../src/layout/index.js";
import { PATH } from "../src/path/brand.js";

const SQUARE = "M0 0 H100 V100 H0 Z";
const OTHER = "M50 50 H150 V150 H50 Z";
const CURVE = "M0 0 C20 0 20 20 40 20 S60 40 80 40";

/** Curves without the `line` flag differences that don't affect geometry. */
const curves = (path: Path | CurvePath) => (path instanceof Path
	? path.toCurves()
	: path);

test("Path.parse exposes every representation of the same data", () => {
	const path = Path.parse("M0 0 10 10 20 0 Z");
	const segments = expandSegments(tokenizePath("M0 0 10 10 20 0 Z"));

	assert.deepEqual(path.segments, segments);
	assert.deepEqual(path.contours, segmentsToContours(segments));
	assert.deepEqual(path.toCurves(), toCurvePath("M0 0 10 10 20 0 Z"));
	assert.deepEqual(path.toAST(), segmentsToAST(segments));
	assert.equal(path.toString(), serializePath(segmentsToAST(segments)));
	assert.equal(`${path}`, path.toString());
});

test("Path caches each representation and hands out copies of curves", () => {
	const path = Path.parse(CURVE);

	assert.equal(path.segments, path.segments);
	assert.equal(path.contours, path.contours);
	assert.equal(path[ PATH ].curves(), path[ PATH ].curves());

	const copy = path.toCurves();

	copy[ 0 ].curves[ 0 ].p3.x = 999;

	assert.notEqual(path.toCurves()[ 0 ].curves[ 0 ].p3.x, 999);
	assert.notEqual(path.toCurves(), path.toCurves());
});

test("operations reuse a Path's cached curves instead of re-parsing", () => {
	const path = Path.parse(CURVE);
	const cached = path[ PATH ].curves();

	// The low-level conversion every operation goes through returns a copy of
	// the cache, not a fresh parse result.
	const converted = toCurvePath(path);

	assert.deepEqual(converted, cached);
	assert.notEqual(converted, cached);
	assert.equal(path[ PATH ].curves(), cached);
});

test("Path.toString keeps commands and supports precision", () => {
	const path = Path.parse("m10.123 20.456 l5.5 0 a5 5 0 0 1 10 0 z");

	assert.deepEqual(Path.parse(path.toString()).segments, path.segments);
	assert.match(path.toString(), /^m/);
	assert.match(path.toString(), /a/);
	assert.equal(
		path.toString({ precision: 1 }),
		"m10.1 20.5l5.5 0a5 5 0 0 1 10 0z"
	);
});

test("Path.from accepts every path input and copies arrays", () => {
	const parsed = Path.parse(CURVE);

	assert.equal(Path.from(parsed), parsed);
	assert.deepEqual(Path.from(CURVE).segments, parsed.segments);

	const segments = parsed.segments.map(s => ({
		command: s.command,
		values: [ ...s.values ]
	}));

	const fromSegments = Path.from(segments);

	segments[ 0 ].values[ 0 ] = 999;
	assert.equal(fromSegments.segments[ 0 ].values[ 0 ], 0);

	const fromContours = Path.from(parsed.contours);

	assert.deepEqual(fromContours.toCurves(), toCurvePath(parsed.contours));

	const curvePath = parsed.toCurves();
	const fromCurves = Path.from(curvePath);

	curvePath[ 0 ].start.x = 999;
	assert.equal(fromCurves.toCurves()[ 0 ].start.x, 0);

	assert.deepEqual(Path.from([]).segments, []);
});

test("paths built from curves report absolute M/L/C/Z segments", () => {
	const path = Path.from(toCurvePath("M0 0 L10 0 Q20 0 20 10 Z"));

	assert.ok(path.segments.every(s => [ "M", "L", "C", "Z" ].includes(s.command)));
	assert.deepEqual(path.toCurves(), toCurvePath("M0 0 L10 0 Q20 0 20 10 Z"));
});

test("Path collects parse warnings instead of throwing", () => {
	const path = Path.parse("M0 0 L x 10");

	assert.ok(path.warnings.length > 0);
	assert.doesNotThrow(() => path.contours);
});

const DOCUMENT =
	`<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="10" stroke="#000" stroke-width="2"/>` +
	`<circle cx="12" cy="18" r="3"/><path d="M0 0 L5 5"/></svg>`;

test("SVG.parse returns a document; extract returns its geometry", () => {
	const svg = SVG.parse(DOCUMENT);

	assert.ok(svg instanceof SVG);
	assert.equal(svg.tree.children.length, 1);
	assert.deepEqual(
		svg.extract({ precision: 2 }),
		SVG.extract(DOCUMENT, { precision: 2 })
	);
	assert.equal(svg.extract().viewBox.width, 24);
	assert.equal(svg.tree, svg.tree);
});

test("SVG documents can be searched, walked and serialized", () => {
	const svg = SVG.parse(DOCUMENT);

	const isTag = (name: string) => (node: { type: string; name?: string }) => node.type === "element"
		&& node.name === name;

	assert.equal((svg.find(isTag("rect")) as SVGElementNode).name, "rect");
	assert.equal(svg.findAll(node => node.type === "element").length, 4);

	let count = 0;

	svg.walk(() => {
		count++;
	});
	assert.ok(count >= 4);

	assert.equal(String(SVG.parse(svg.toString())), svg.toString());
});

test("Stroke.outline matches outlineStroke and returns a Path", () => {
	const options = {
		width: 8,
		join: "round",
		cap: "round",
		clean: true
	} as const;

	const outline = Stroke.outline(Path.parse(CURVE), options);

	assert.ok(outline instanceof Path);
	assert.deepEqual(outline.segments, outlineStroke(CURVE, options).segments);
});

test("Stroke.outline gives the same result for every input kind", () => {
	const reference = outlineStroke(CURVE, { width: 6 }).segments;
	const path = Path.parse(CURVE);

	for (const input of [ CURVE, path, path.segments, path.toCurves() ]) {
		assert.deepEqual(
			Stroke.outline(input, { width: 6 }).segments,
			reference
		);
	}
});

test("Stroke.fromElement reads stroke attributes from nodes and element wrappers", () => {
	const svg = SVG.parse(DOCUMENT);

	const rect = svg.find(node => node.type === "element"
		&& node.name === "rect") as SVGElementNode;
	const circle = svg.find(node => node.type === "element"
		&& node.name === "circle") as SVGElementNode;

	const expected = outlineElement("rect", rect.attributes)!.segments;

	assert.deepEqual(Stroke.fromElement(rect)!.segments, expected);
	assert.deepEqual(
		Stroke.fromElement(RectElement.from(rect)!)!.segments,
		expected
	);
	assert.equal(Stroke.fromElement(circle), null);
	assert.equal(
		Stroke.fromElement(svg.tree.children[ 0 ]!),
		null
	); // <svg> is not strokable
	assert.equal(
		Stroke.fromElement({ type: "text", value: "x" } as never),
		null
	);
	assert.deepEqual(Stroke.options(rect.attributes), { width: 2 });
});

test("Geometry functions equal their low-level versions", () => {
	const path = Path.parse(CURVE);

	assert.deepEqual(Geometry.bounds(path), bounds(CURVE));
	assert.equal(Geometry.area(Path.parse(SQUARE)), area(SQUARE));
	assert.equal(Geometry.length(path), pathLength(CURVE));
	assert.deepEqual(
		Geometry.pointAtLength(path, 10),
		pointAtLength(CURVE, 10)
	);
	assert.deepEqual(
		Geometry.nearest(path, { x: 30, y: 0 }),
		nearestPoint(CURVE, { x: 30, y: 0 })
	);
	assert.equal(
		Geometry.contains(Path.parse(SQUARE), { x: 50, y: 50 }),
		containsPoint(SQUARE, { x: 50, y: 50 })
	);
	assert.deepEqual(
		Geometry.intersections(Path.parse(SQUARE), Path.parse(OTHER)),
		intersections(SQUARE, OTHER)
	);
});

test(
	"Pathfinder operations equal their low-level versions and return Paths",
	() => {
		const a = Path.parse(SQUARE);
		const b = Path.parse(OTHER);

		assert.deepEqual(
			curves(Pathfinder.unite([ a, b ])),
			unite([ SQUARE, OTHER ])
		);
		assert.deepEqual(
			curves(Pathfinder.intersect([ a, b ])),
			intersect([ SQUARE, OTHER ])
		);
		assert.deepEqual(
			curves(Pathfinder.subtract(a, b)),
			subtract(SQUARE, OTHER)
		);
		assert.deepEqual(
			curves(Pathfinder.exclude([ a, b ])),
			exclude([ SQUARE, OTHER ])
		);
		assert.deepEqual(
			curves(Pathfinder.removeOverlaps(Path.parse(SQUARE + OTHER))),
			removeOverlaps(SQUARE + OTHER)
		);

		const faces = Pathfinder.divide([ a, b ]);

		assert.equal(faces.length, divide([ SQUARE, OTHER ]).length);
		assert.ok(faces.every(face => face.path instanceof Path));

		assert.deepEqual(
			Pathfinder.trim([ a, b ]).map(curves),
			trim([ SQUARE, OTHER ])
		);
		assert.deepEqual(
			Pathfinder.merge(
				[ a, b ],
				{ groups: [ "x", "x" ] }
			).map(g => curves(g.path)),
			merge([ SQUARE, OTHER ], { groups: [ "x", "x" ] }).map(g => g.path)
		);
		assert.equal(
			Pathfinder.unite([ a, b ]).toString(),
			Path.from(unite([ SQUARE, OTHER ])).toString()
		);
	}
);

test("Transform matches transformPath and the matrix builders", () => {
	const path = Path.parse(CURVE);

	assert.deepEqual(
		curves(Transform.translate(path, 5, 7)),
		transformPath(CURVE, translation(5, 7))
	);
	assert.deepEqual(
		curves(Transform.rotate(path, 30, { x: 1, y: 2 })),
		transformPath(CURVE, rotation(30, { x: 1, y: 2 }))
	);
	assert.deepEqual(
		curves(Transform.scale(path, 2)),
		transformPath(CURVE, scaling(2, 2))
	);
	assert.deepEqual(
		Transform.parse("translate(10 0) scale(2)"),
		parseTransform("translate(10 0) scale(2)")
	);
	assert.deepEqual(
		curves(Transform.apply(path, Transform.parse("rotate(90)"))),
		transformPath(CURVE, rotation(90))
	);
	assert.equal(
		Transform.format(Transform.translation(3, 4)),
		"matrix(1 0 0 1 3 4)"
	);
});

test("Edit operations match their low-level versions and return Paths", () => {
	const path = Path.parse(CURVE);
	const square = Path.parse(SQUARE);

	const location = {
		contour: 0,
		curve: 0,
		t: 0.5
	};

	assert.deepEqual(
		curves(Edit.insertAnchor(path, location)),
		splitAt(CURVE, location)
	);
	assert.deepEqual(
		curves(Edit.cut(path, [ location ])),
		cutAt(CURVE, [ location ])
	);
	assert.deepEqual(curves(Edit.reverse(path)), reversePath(CURVE));
	assert.deepEqual(curves(Edit.close(path)), closePath(CURVE));
	assert.deepEqual(
		curves(Edit.simplify(path, { tolerance: 0.5 })),
		simplify(CURVE, { tolerance: 0.5 })
	);
	assert.deepEqual(
		curves(Edit.offset(square, 4, { join: "round" })),
		offsetPath(SQUARE, 4, { join: "round" })
	);
	assert.deepEqual(
		curves(Edit.roundCorners(square, 10)),
		roundCorners(SQUARE, 10)
	);

	const points = Array.from(
		{ length: 20 },
		(_, i) => ({ x: i * 5, y: Math.sin(i / 3) * 20 })
	);

	assert.deepEqual(
		curves(Edit.fit(points, { tolerance: 0.5 })),
		[ fitCurve(points, { tolerance: 0.5 }) ]
	);
});

test("Shape and Layout match their low-level versions", () => {
	const options = {
		x: 0,
		y: 0,
		width: 100,
		height: 60,
		radius: 8
	};

	assert.deepEqual(curves(Shape.rect(options)), rectPath(options));
	assert.deepEqual(
		curves(Shape.star(50, 50, 40, 18, 5)),
		starPath(50, 50, 40, 18, 5)
	);

	const boxes = [
		{ x: 0, y: 0, width: 10, height: 10 },
		{ x: 30, y: 5, width: 20, height: 5 }
	];

	assert.deepEqual(Layout.align(boxes, "left"), alignBoxes(boxes, "left"));
});

test("results flow between modules without conversions", () => {
	const square = Path.parse(SQUARE);
	const moved = Transform.translate(square, 50, 50);
	const united = Pathfinder.unite([ square, moved ]);
	const outline = Stroke.outline(united, { width: 2 });

	assert.equal(Geometry.area(united), area(unite([ SQUARE, OTHER ])));
	assert.ok(Geometry.bounds(outline)!.width > 150);
	assert.equal(toPathData(united), toPathData(unite([ SQUARE, OTHER ])));
});

test("element wrappers convert to a <path> element or to path data", () => {
	const svg = SVG.parse(DOCUMENT);

	const rectNode = svg.find(node => node.type === "element"
		&& node.name === "rect") as SVGElementNode;
	const pathNode = svg.find(node => node.type === "element"
		&& node.name === "path") as SVGElementNode;

	const rect = RectElement.from(rectNode)!;
	const element = rect.toPathElement()!;

	assert.ok(element instanceof PathElement);
	assert.ok(rect.toPath() instanceof Path);
	assert.deepEqual(rect.toPath()!.segments, Path.parse(element.d).segments);
	assert.equal(PathElement.from(pathNode)!.toPath()!.toString(), "M0 0L5 5");
	assert.equal(RectElement.from(pathNode), null);
});
