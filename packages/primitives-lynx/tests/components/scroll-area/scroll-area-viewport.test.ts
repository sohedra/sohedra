import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	draw,
	layOutContent,
	scrollTo,
	state,
	tap,
} from "../../kit/kit-scroll-area.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import ScrollAreaNested from "./fixtures/scroll-area-nested.svelte";

holdTimers();

const isScrolling = () => state().includes("scrolling");
const sideways = { "scroll-orientation": "horizontal" } as const;
const WIDE = { width: 500, height: 100 };

describe("ScrollArea's edges", () => {
	it("say what is behind them as the user scrolls, with a class on every part", async () => {
		await draw();
		expect(state()).toBe("hasOverflowY overflowYEnd");
		await scrollTo({ top: 50 });
		expect(state()).toBe("hasOverflowY overflowYStart overflowYEnd");
		for (const id of ["root", "viewport", "content"]) {
			expect(classesOf(id)).toEqual(
				expect.arrayContaining(["ui-has-overflow-y", "ui-overflow-y-start", "ui-overflow-y-end"]),
			);
		}
		await scrollTo({ top: 200 });
		expect(state()).toBe("hasOverflowY overflowYStart");
		expect(classesOf("root")).not.toContain("ui-overflow-y-end");
	});

	it.each([
		[0.6, "hasOverflowY overflowYEnd"],
		[199.4, "hasOverflowY overflowYStart"],
		[-30, "hasOverflowY overflowYEnd"],
		[230, "hasOverflowY overflowYStart"],
	])("count a scroll to %d as one to the end that it is at", async (top, expected) => {
		await draw();
		await scrollTo({ top });
		expect(state()).toBe(expected);
	});

	it("follow content that grows and shrinks", async () => {
		await draw({}, { content: { height: 80 } });
		expect(state()).toBe("nothing");
		await layOutContent({ height: 300 });
		expect(state()).toBe("hasOverflowY overflowYEnd");
		await layOutContent({ height: 0 });
		expect(state()).toBe("nothing");
	});

	it("follow a viewport that grows", async () => {
		await draw();
		await fireEvent.layout(byId("viewport"), { left: 0, top: 0, width: 200, height: 320 });
		expect(state()).toBe("nothing");
	});

	it("are those at the sides for one that scrolls sideways", async () => {
		await draw({ viewport: sideways }, { content: WIDE });
		expect(state()).toBe("hasOverflowX overflowXEnd");
		await scrollTo({ left: 100 }, WIDE);
		expect(classesOf("viewport")).toEqual(
			expect.arrayContaining(["ui-overflow-x-start", "ui-overflow-x-end"]),
		);
		await scrollTo({ left: 300 }, WIDE);
		expect(state()).toBe("hasOverflowX overflowXStart");
	});

	it("start at the right where the text does, and turn around with it", async () => {
		await draw({ direction: "rtl", viewport: sideways }, { content: WIDE });
		expect(state()).toBe("hasOverflowX overflowXEnd");
		await scrollTo({ left: 300 }, WIDE);
		expect(state()).toBe("hasOverflowX overflowXEnd");
		await scrollTo({ left: 100 }, WIDE);
		expect(state()).toBe("hasOverflowX overflowXStart overflowXEnd");
		await scrollTo({ left: 0 }, WIDE);
		expect(state()).toBe("hasOverflowX overflowXStart");
		await tap("translate");
		expect(state()).toBe("hasOverflowX overflowXEnd");
	});

	it("count only past the app's threshold, one for all or one for each", async () => {
		const { rerender } = await draw({ overflowEdgeThreshold: 60 });
		await scrollTo({ top: 50 });
		expect(state()).toBe("hasOverflowY overflowYEnd");
		await rerender({ overflowEdgeThreshold: 20 });
		expect(state()).toBe("hasOverflowY overflowYStart overflowYEnd");
		await rerender({ overflowEdgeThreshold: { yEnd: 150 } });
		expect(state()).toBe("hasOverflowY overflowYStart");
	});

	it("are each scroll area's own, one in another", async () => {
		await render(ScrollAreaNested);
		for (const id of ["outer-viewport", "inner-viewport"]) {
			await fireEvent.layout(byId(id), { left: 0, top: 0, width: 200, height: 100 });
		}
		await layOutContent({}, byId("inner-viewport"));
		expect(classesOf("inner")).toContain("ui-has-overflow-y");
		expect(classesOf("outer")).not.toContain("ui-has-overflow-y");
		await fireEvent(byId("row"), "touchstart");
		await scrollTo({ top: 10 }, {}, byId("inner-viewport"));
		expect([classesOf("inner"), classesOf("outer")]).toEqual([
			expect.arrayContaining(["ui-scrolling"]),
			expect.not.arrayContaining(["ui-scrolling"]),
		]);
	});
});

describe("ScrollArea that scrolls", () => {
	it("says so for a finger and what goes on after it, for half a second", async () => {
		await draw();
		await fireEvent(byId("content"), "touchstart");
		await scrollTo({ top: 20 });
		expect([isScrolling(), classesOf("root").includes("ui-scrolling")]).toEqual([true, true]);
		await fireEvent(byId("content"), "touchend");
		await later(400);
		await scrollTo({ top: 60 });
		await later(400);
		expect(isScrolling()).toBe(true);
		await later(100);
		expect(isScrolling()).toBe(false);
	});

	it.each(["Android", "macOS"] as const)(
		"says nothing when the app scrolls it on %s",
		async (platform) => {
			await draw({}, { platform });
			await scrollTo({ top: 20 });
			expect(state()).toBe("hasOverflowY overflowYStart overflowYEnd");
		},
	);

	it.each([
		["the wheel", "wheel", {}],
		["the mouse on it", "mouseover", {}],
		["a key", "keydown", { key: "ArrowDown" }],
	])(
		"says so on a desktop for %s, and not for the app's next one",
		async (_name, event, detail) => {
			await draw({}, { platform: "macOS" });
			await fireEvent(byId("content"), event, detail);
			await scrollTo({ top: 20 });
			expect(isScrolling()).toBe(true);
			await later(500);
			expect(isScrolling()).toBe(false);
			await scrollTo({ top: 60 });
			expect(isScrolling()).toBe(false);
		},
	);

	it("runs the app's own handlers first, which can keep it still", async () => {
		const heard: string[] = [];
		await draw({
			viewport: {
				onlayoutchange: () => void heard.push("layout"),
				oncontentsizechanged: () => void heard.push("content"),
				onscroll(event) {
					heard.push(`scroll ${event.detail.scrollTop}`);
					event.preventSohedraHandler();
				},
			},
		});
		await scrollTo({ top: 50 });
		expect(heard).toEqual(["content", "layout", "scroll 50"]);
		expect(state()).toBe("hasOverflowY overflowYEnd");
	});

	it("comes to rest when the app takes its viewport away meanwhile", async () => {
		const { rerender } = await draw();
		await fireEvent(byId("content"), "touchstart");
		await scrollTo({ top: 20 });
		await rerender({ hasViewport: false });
		await later(500);
		expect(isScrolling()).toBe(false);
	});
});
