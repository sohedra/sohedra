import { describe, expect, it } from "vitest";

import { drawScrollArea } from "../../kit/kit-scroll-area.js";

describe("ScrollArea.Viewport", () => {
	it("scrolls its content by the wheel, as far as it goes", async () => {
		const { wheel, rows } = await drawScrollArea();
		expect(rows()).toEqual(["line 0", "line 1", "line 2", "line 3"]);
		await wheel("viewport", "up");
		expect(rows()[0]).toBe("line 0");
		await wheel("viewport", "down");
		expect(rows()[0]).toBe("line 1");
		for (let turns = 0; turns < 12; turns++) {
			await wheel("viewport", "down");
		}
		expect(rows()).toEqual(["line 8", "line 9", "line 10", "line 11"]);
	});

	it("scrolls by the keys while it has the focus", async () => {
		const { focus, press, rows } = await drawScrollArea();
		await press("Down");
		expect(rows()[0]).toBe("line 0");
		await focus("viewport");
		await press("Down");
		expect(rows()[0]).toBe("line 1");
		await press("PageDown");
		expect(rows()[0]).toBe("line 3");
		await press("End");
		expect(rows()[0]).toBe("line 8");
		await press("PageUp");
		await press("Up");
		expect(rows()[0]).toBe("line 5");
		await press("Home");
		expect(rows()[0]).toBe("line 0");
	});

	it("is a stop for Tab only while something overflows, and keeps the focus it has", async () => {
		const { focus, press, focused, props, act } = await drawScrollArea();
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("viewport");
		props.rows = 3;
		await act();
		expect(focused()).toBe("viewport");
		await press("Tab");
		expect(focused()).toBe("after");
		await press("Tab", { shift: true });
		expect(focused()).toBe("before");
	});

	it("shows the control Tab goes to, in both directions", async () => {
		const { focus, press, focused, rows } = await drawScrollArea({ controls: true });
		await focus("open 1");
		await press("Tab");
		expect(focused()).toBe("open 2");
		expect(rows()).toEqual(["line 1", "Open 1", "line 2", "Open 2"]);
		await focus("after");
		await press("Tab", { shift: true });
		expect(focused()).toBe("note");
		expect(rows().slice(0, 3)).toEqual(["Open 10", "line 11", "Open 11"]);
	});

	it("leaves the keys to a text field in it", async () => {
		const { focus, type, press, textIn, box } = await drawScrollArea({ controls: true });
		await focus("note");
		await type("jk");
		await press("Home");
		expect(textIn("note")).toBe("jk");
		expect(box().scrollTop).toBe(0);
	});

	it("scrolls where the app says, and its bar shows it", async () => {
		const { act, box, rows, screen } = await drawScrollArea();
		const bar = () => screen().slice(1, 5);
		const atTop = bar().map((line) => line.slice(24));
		await act(() => box().scrollTo(5));
		expect(rows()[0]).toBe("line 5");
		await act(() => box().scrollChildIntoView("content", { align: "end" }));
		expect(rows()[0]).toBe("line 8");
		expect(bar().map((line) => line.slice(24))).not.toEqual(atTop);
	});

	it("scrolls sideways with scrollX", async () => {
		const { focus, press, wheel, box, state } = await drawScrollArea({
			columns: 60,
			rows: 2,
			viewport: { scrollX: true },
		});
		expect(state()).toEqual(["hasOverflowX", "overflowXEnd"]);
		await focus("viewport");
		await press("Right");
		const { scrollLeft } = box();
		expect(scrollLeft).toBeGreaterThan(0);
		await wheel("viewport", "right");
		expect(box().scrollLeft).toBeGreaterThan(scrollLeft);
		expect(state()).toEqual(["scrolling", "hasOverflowX", "overflowXStart", "overflowXEnd"]);
	});

	it("scrolls the area inside first, and itself once that is at its end", async () => {
		const { wheel, boxOf, box, state } = await drawScrollArea({ inner: true });
		const [, top] = boxOf("inner");
		await wheel("inner", "down");
		await wheel("inner", "down");
		expect([box("inner").scrollTop, box().scrollTop]).toEqual([2, 0]);
		expect(state("inner state")).toContain("scrolling");
		expect(state()).not.toContain("scrolling");
		await wheel("inner", "down");
		expect([box("inner").scrollTop, box().scrollTop]).toEqual([2, 1]);
		expect(boxOf("inner")[1]).toBe(top - 1);
	});
});
