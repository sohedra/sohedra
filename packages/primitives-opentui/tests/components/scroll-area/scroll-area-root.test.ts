import { describe, expect, it } from "vitest";

import { drawScrollArea } from "../../kit/kit-scroll-area.js";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("ScrollArea.Root's state", () => {
	it("says which edges have more behind them, to the row", async () => {
		const { act, box, state } = await drawScrollArea();
		expect(state()).toEqual(["hasOverflowY", "overflowYEnd"]);
		await act(() => box().scrollTo(1));
		expect(state()).toEqual(["hasOverflowY", "overflowYStart", "overflowYEnd"]);
		await act(() => box().scrollTo(8));
		expect(state()).toEqual(["hasOverflowY", "overflowYStart"]);
	});

	it("follows its content and the terminal as they change size", async () => {
		const { props, act, setup, state } = await drawScrollArea({
			rows: 4,
			columns: 20,
			viewport: { scrollX: true, height: "50%" },
			root: { height: 10 },
		});
		expect(state()).toEqual(["nothing"]);
		props.rows = 6;
		await act();
		expect(state()).toEqual(["hasOverflowY", "overflowYEnd"]);
		await act(() => setup.resize(24, 20));
		expect(state()).toEqual(["hasOverflowX", "hasOverflowY", "overflowXEnd", "overflowYEnd"]);
		await act(() => setup.resize(60, 20));
		props.rows = 0;
		await act();
		expect(state()).toEqual(["nothing"]);
	});

	it("says so when the end moves away, as rows are added or less room is left", async () => {
		const { props, act, box, state } = await drawScrollArea();
		await act(() => box().scrollTo(8));
		expect(state()).not.toContain("overflowYEnd");
		props.rows = 14;
		await act();
		expect(state()).toContain("overflowYEnd");
		await act(() => box().scrollTo(10));
		expect(state()).not.toContain("overflowYEnd");
		props.viewport = { height: 3 };
		await act();
		expect(state()).toContain("overflowYEnd");
	});

	it("counts an edge only past overflowEdgeThreshold, for each edge or all, and as it changes", async () => {
		const { act, box, props, state } = await drawScrollArea({ root: { overflowEdgeThreshold: 2 } });
		await act(() => box().scrollTo(2));
		expect(state()).toEqual(["hasOverflowY", "overflowYEnd"]);
		await act(() => box().scrollTo(3));
		expect(state()).toEqual(["hasOverflowY", "overflowYStart", "overflowYEnd"]);
		props.root = { overflowEdgeThreshold: { yStart: 3, yEnd: 4 } };
		await act();
		expect(state()).toEqual(["hasOverflowY", "overflowYEnd"]);
		await act(() => box().scrollTo(4));
		expect(state()).toEqual(["hasOverflowY", "overflowYStart"]);
	});

	it("starts at the right for a language read that way, and turns with the direction", async () => {
		const { act, box, props, state } = await drawScrollArea({
			columns: 60,
			rows: 2,
			viewport: { scrollX: true },
			direction: "rtl",
		});
		expect(state()).toEqual(["hasOverflowX", "overflowXStart"]);
		props.direction = "ltr";
		await act();
		expect(state()).toEqual(["hasOverflowX", "overflowXEnd"]);
		props.direction = "rtl";
		await act(() => void (box().scrollLeft = 60));
		expect(state()).toEqual(["hasOverflowX", "overflowXEnd"]);
	});

	it("says that the user scrolls, by the wheel, a key or the bar, until a while after", async () => {
		const { wheel, focus, press, hold, moveTo, letGo, act, state } = await drawScrollArea();
		const settled = async () => {
			await act(() => wait(550));
			expect(state()).not.toContain("scrolling");
		};
		await wheel("viewport", "down");
		expect(state()).toContain("scrolling");
		await settled();
		await focus("viewport");
		await press("Down");
		expect(state()).toContain("scrolling");
		await settled();
		// A slow drag of the bar, whose press lies long back.
		await hold("viewport", { dx: 24 });
		await moveTo("viewport", { dx: 24, dy: 1 });
		await settled();
		await moveTo("viewport", { dx: 24, dy: 3 });
		expect(state()).toContain("scrolling");
		await letGo("viewport", { dx: 24, dy: 3 });
		await settled();
		// A press on the track goes there at once.
		await hold("viewport", { dx: 24 });
		expect(state()).toContain("scrolling");
		await letGo("viewport", { dx: 24 });
	});

	it("doesn't call it scrolling as the app scrolls, also after the user did", async () => {
		const { wheel, act, box, state } = await drawScrollArea();
		await act(() => box().scrollTo(3));
		expect(state()).not.toContain("scrolling");
		await wheel("viewport", "down");
		await act(() => wait(550));
		await act(() => box().scrollTo(6));
		expect(state()).toEqual(["hasOverflowY", "overflowYStart", "overflowYEnd"]);
	});

	it("leaves no timer as it goes while it is scrolled, and comes back at its top", async () => {
		const { wheel, props, act, rows, state } = await drawScrollArea();
		const timers = () => process.getActiveResourcesInfo().filter((name) => name === "Timeout");
		const before = timers().length;
		await wheel("viewport", "down");
		expect(timers().length).toBeGreaterThan(before);
		props.mounted = false;
		await act();
		expect(timers()).toHaveLength(before);
		props.mounted = true;
		await act();
		expect(rows()[0]).toBe("line 0");
		expect(state()).toEqual(["hasOverflowY", "overflowYEnd"]);
	});
});
