// Each op is given operands that make its action throw where that is possible, and is followed by
// ops that add a view to the root. If a case had not read all its operands before the throw, the
// reader would be out of step and the view would not come.
import { describe, expect, it, rstest } from "@rstest/core";

import { AfterFlushQueues } from "../../src/main-thread/after-flush.ts";
import { ElementTreeMainThread } from "../../src/main-thread/elements/element-tree.ts";
import { Op, OpReader, ROOT_ID } from "../../src/shared/messages/ops.ts";
import { pageElements, treeDeps } from "../helpers/drawn.ts";
import { TestEngine } from "../helpers/engine.ts";

const NONE = 999;

/** Each op with operands of an element or row that isn't there, or JSON that can't be read. */
const CASES: Record<keyof typeof Op, readonly unknown[]> = {
	CreateElement: [901, "view"],
	CreateText: [902, "t"],
	SetText: [NONE, "t"],
	SetAttribute: [NONE, "title", "x"],
	Insert: [NONE, 998, 0],
	Remove: [NONE, 998],
	Release: [NONE],
	Invoke: [NONE, 1, "scrollTo", "{"],
	ComputedStyle: [NONE, 1, "color"],
	QuerySelector: [NONE, 1, "view"],
	QuerySelectorAll: [NONE, 1, "view"],
	SetAttributeJson: [NONE, "title", "{"],
	SetStyles: [NONE, { color: "red" }],
	Listen: [NONE, "bindEvent", "tap"],
	Unlisten: [NONE, "bindEvent", "tap"],
	Row: [950, []],
	Hold: [NONE],
	WholeRow: [NONE, []],
	Run: [1, "{"],
	Reply: [{ t: "reply", call: 77, ok: true }],
	FreeFunction: [5],
	FreeRef: [5],
	SetValue: [NONE, "a", "b"],
	Animate: [NONE, 1, []],
	ControlAnimation: [NONE, []],
	SetMainThreadEvent: [NONE, "bindEvent", "tap", "{"],
	SetMainThreadRef: [NONE, "{"],
	SetGesture: [NONE, "{"],
	SetRowAttribute: [NONE, "full-span", true],
	SetFirstValue: [NONE, "t"],
	InvokeSetValue: [NONE, 1, "{"],
};

describe("the op reader stays in step when an op's action throws", () => {
	it("has a case here for each of the 31 ops", () => {
		expect(Object.keys(CASES).sort()).toEqual(Object.keys(Op).sort());
		expect(Object.keys(Op)).toHaveLength(31);
	});

	it.each(Object.keys(CASES) as (keyof typeof Op)[])("%s", (name) => {
		const engine = new TestEngine();
		const errors: string[] = [];
		const report = (error: unknown): void => void errors.push(String(error));
		const tree = new ElementTreeMainThread(
			engine,
			engine.page,
			new AfterFlushQueues(engine, () => {}),
			pageElements(engine, report),
			treeDeps(report),
		);

		const codes = rstest.spyOn(OpReader.prototype, "op");

		tree.apply([
			Op[name],
			...CASES[name],
			Op.CreateElement,
			500,
			"view",
			Op.Insert,
			ROOT_ID,
			500,
			0,
		]);

		const read = codes.mock.results.map(({ value }) => value as unknown);
		expect(read).toEqual([Op[name], Op.CreateElement, Op.Insert]);
		expect(engine.markup()).toBe("<view></view>");
		expect(errors.length).toBeLessThanOrEqual(1);
		expect(errors.join()).not.toContain("No op has the code");
	});

	it("reports a code that no case has, and goes on", () => {
		const engine = new TestEngine();
		const errors: string[] = [];
		const report = (error: unknown): void => void errors.push(String(error));
		const tree = new ElementTreeMainThread(
			engine,
			engine.page,
			new AfterFlushQueues(engine, () => {}),
			pageElements(engine, report),
			treeDeps(report),
		);

		tree.apply([99, Op.CreateElement, 500, "view", Op.Insert, ROOT_ID, 500, 0]);

		expect(errors).toEqual(["Error: No op has the code 99."]);
		expect(engine.markup()).toBe("<view></view>");
	});
});
