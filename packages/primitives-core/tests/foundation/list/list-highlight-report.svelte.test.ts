// ListHighlightReport: each change of the highlighted item reported once, with the input behind the
// move as its reason, an index without a registered value held back, and the event a change
// without one gets.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
import {
	defaultItemEquality,
	type ItemEqualityComparer,
	ListHighlightReport,
} from "../../../src/foundation/list/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

const NONE_EVENT = event("none");

/** A report over a list whose highlight and values the test sets, connected. */
function setup(
	values: unknown[] = ["a", "b", "c"],
	comparer: ItemEqualityComparer = defaultItemEquality,
) {
	const onHighlight = vi.fn();
	const list = $state({ activeIndex: null as number | null, values });
	const report = new ListHighlightReport(() => ({ onHighlight, isItemEqualToValue: comparer }), {
		list: {
			get activeIndex() {
				return list.activeIndex;
			},
			valueAt: (index) => list.values[index],
		},
		changeEvent: () => NONE_EVENT,
		extra: (index) => ({ index: index ?? -1 }),
	});
	root(() => report.connect());
	flushSync();
	/** Each call's value, reason and index. */
	const calls = () =>
		onHighlight.mock.calls.map(([value, details]) => [value, details.reason, details.index]);
	return { list, report, onHighlight, calls };
}

describe("ListHighlightReport", () => {
	it("reports nothing until the highlight moves", () => {
		const { onHighlight } = setup();
		expect(onHighlight).not.toHaveBeenCalled();
	});

	it("reports each move with the input behind it as its reason, and the move's event", () => {
		const { list, report, onHighlight, calls } = setup();
		const key = event("keydown");
		report.moved("keyboard", key);
		list.activeIndex = 1;
		flushSync();
		report.moved("pointer", event("pointermove"));
		list.activeIndex = null;
		flushSync();

		expect(calls()).toEqual([
			["b", REASONS.keyboard, 1],
			[undefined, REASONS.pointer, -1],
		]);
		expect(onHighlight.mock.calls[0]![1].event).toBe(key);
	});

	it("reports a move without an input as `none`, with the platform's event when it has none", () => {
		const { list, report, onHighlight, calls } = setup();
		list.activeIndex = 0;
		flushSync();
		const focus = event("focus");
		report.moved(undefined, focus);
		list.activeIndex = 2;
		flushSync();

		expect(calls()).toEqual([
			["a", REASONS.none, 0],
			["c", REASONS.none, 2],
		]);
		expect(onHighlight.mock.calls[0]![1].event).toBe(NONE_EVENT);
		expect(onHighlight.mock.calls[1]![1].event).toBe(focus);
	});

	it("uses a move's input once: the change after it is `none` again", () => {
		const { list, report, calls } = setup();
		report.moved("keyboard", event("keydown"));
		list.activeIndex = 0;
		flushSync();
		list.activeIndex = 1;
		flushSync();

		expect(calls()).toEqual([
			["a", REASONS.keyboard, 0],
			["b", REASONS.none, 1],
		]);
	});

	it("reports another item moving into the highlighted index, but not an equal value", () => {
		const byId: ItemEqualityComparer = (a, b) =>
			(a as { id: string }).id === (b as { id: string }).id;
		const { list, calls } = setup([{ id: "a" }, { id: "b" }], byId);
		list.activeIndex = 0;
		flushSync();
		list.values = [{ id: "a" }, { id: "b" }];
		flushSync();
		list.values = [{ id: "b" }];
		flushSync();

		expect(calls()).toEqual([
			[{ id: "a" }, REASONS.none, 0],
			[{ id: "b" }, REASONS.none, 0],
		]);
	});

	it("waits for the highlighted index's item to register its value", () => {
		const { list, report, calls } = setup(["a"]);
		report.moved("keyboard", event("keydown"));
		list.activeIndex = 1;
		flushSync();
		expect(calls()).toEqual([]);

		list.values = ["a", "b"];
		flushSync();

		expect(calls()).toEqual([["b", REASONS.keyboard, 1]]);
	});

	it("moves on without a callback", () => {
		const list = $state({ activeIndex: null as number | null });
		const report = new ListHighlightReport(
			() => ({
				onHighlight: undefined,
				isItemEqualToValue: defaultItemEquality,
			}),
			{
				list: {
					get activeIndex() {
						return list.activeIndex;
					},
					valueAt: () => "a",
				},
				changeEvent: () => NONE_EVENT,
				extra: (index) => ({ index: index ?? -1 }),
			},
		);
		root(() => report.connect());
		flushSync();

		expect(() => {
			list.activeIndex = 0;
			flushSync();
		}).not.toThrow();
	});
});
