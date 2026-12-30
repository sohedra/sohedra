import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import type { TabsIndicatorState } from "../../../src/index.js";
import { byId, isShown, tap } from "../../kit/kit-screen.js";
import { drawPhone, layOut } from "../../kit/kit-tabs.js";

const LIST = { left: 10, top: 100, width: 400, height: 40 };
const place = () =>
	["left", "top", "width", "height"].map((name) => parseFloat(byId("indicator").style(name)!));

/** What Lynx answers for the boxes from now on, of which it tells nobody. */
function answerBoxes(boxes: Record<string, { left: number; top: number; scale?: number }>): void {
	hostApp.answer("boundingClientRect", (_params, element) => {
		const { left, top, scale = 1 } = boxes[String(element.attribute("data-testid"))]!;
		const [width, height] = [(element === byId("list") ? 400 : 100) * scale, 40 * scale];
		return { left, top, width, height, right: left + width, bottom: top + height };
	});
}

describe("Tabs.Indicator", () => {
	it("shows once Lynx laid out the tabs, over the active one, and goes with it", async () => {
		await drawPhone({ defaultValue: "home" });
		expect(isShown("indicator")).toBe(false);
		await layOut(LIST);
		expect(byId("indicator").style("position")).toBe("absolute");
		expect(place()).toEqual([0, 0, 100, 40]);
		await tap("help");
		expect(place()).toEqual([300, 0, 100, 40]);
	});

	it("follows a tab that grows or moves", async () => {
		await drawPhone({ defaultValue: "mail" });
		await layOut(LIST);
		await fireEvent.layout(byId("mail"), { left: 230, top: 104, width: 130, height: 36 });
		expect(place()).toEqual([220, 4, 130, 36]);
	});

	it("isn't there without an active tab", async () => {
		const { rerender } = await drawPhone({ value: "home" });
		await layOut(LIST);
		await rerender({ value: null });
		expect(isShown("indicator")).toBe(false);
		await rerender({ value: "gone" });
		expect(isShown("indicator")).toBe(false);
		await rerender({ value: "mail" });
		expect(place()).toEqual([200, 0, 100, 40]);
	});

	it("takes the app's style over its place, and tells it where the tab is", async () => {
		const states: TabsIndicatorState[] = [];
		await drawPhone({
			defaultValue: "mail",
			indicator: {
				style: (state) => {
					states.push(state);
					return "top: 36px; height: 4px";
				},
			},
		});
		await layOut(LIST);
		expect(place()).toEqual([200, 36, 100, 4]);
		expect(states.at(-1)).toMatchObject({
			activeTabPosition: { left: 200, right: 100, top: 0, bottom: 0 },
			activeTabSize: { width: 100, height: 40 },
		});
	});

	it("stays on its tab when only the list moved, or the page was scrolled", async () => {
		await drawPhone({ defaultValue: "home" });
		await layOut(LIST);
		answerBoxes({ list: { left: 10, top: 300 }, home: { left: 10, top: 300 } });
		await fireEvent.layout(byId("list"), { ...LIST, top: 300 });
		expect(place()).toEqual([0, 0, 100, 40]);
		answerBoxes({ list: { left: 10, top: -50 }, mail: { left: 210, top: -50 } });
		await tap("mail");
		expect(place()).toEqual([200, 0, 100, 40]);
	});

	it("counts how far a list that scrolls was scrolled", async () => {
		await drawPhone({ defaultValue: "home", isListScrolling: true });
		await layOut(LIST);
		answerBoxes({ list: { left: 10, top: 100 }, help: { left: 60, top: 100 } });
		hostApp.answer("getScrollInfo", () => ({ scrollX: 250, scrollY: 0, scrollRange: 0 }));
		await tap("help");
		expect(place()).toEqual([300, 0, 100, 40]);
	});

	it("is right in a popup that still grows", async () => {
		await drawPhone({ defaultValue: "home" });
		await layOut(LIST);
		answerBoxes({
			list: { left: 50, top: 110, scale: 0.8 },
			mail: { left: 210, top: 110, scale: 0.8 },
		});
		await tap("mail");
		expect(place()).toEqual([200, 0, 100, 40]);
	});
});
