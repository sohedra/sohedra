import type { ScrollBoxRenderable } from "@opentui/core";
import { describe, expect, it, onTestFinished } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import { drawTabs } from "../../kit/kit-tabs.js";
import TabsLong from "./fixtures/tabs-long.svelte";
import TabsMany from "./fixtures/tabs-many.svelte";

describe("Tabs.List", () => {
	it("lays its tabs out along the orientation, unless the app says how", async () => {
		const { props, act, boxOf, linesOf } = await drawTabs();
		expect(linesOf("list")).toEqual(["*Home  Files  Log"]);
		props.root = { orientation: "vertical" };
		await act();
		expect(linesOf("list")).toEqual(["*Home", "Files", "Log"]);
		props.list = { flexDirection: "row" };
		await act();
		expect(boxOf("tab Home")[1]).toBe(boxOf("tab Log")[1]);
	});

	it("starts at the right in right-to-left text", async () => {
		const { linesOf } = await drawTabs({ direction: "rtl" });
		expect(linesOf("list")).toEqual(["Log  Files *Home"]);
	});

	it("shows the active tab of a long list, and each tab that a key goes to", async () => {
		const { act, find, linesOf, focus, press } = await drawScreen(TabsLong, { value: "Tab 6" });
		const scrollPage = (to: number) =>
			act(() => (find("page") as ScrollBoxRenderable).scrollTo(to));
		const shown = () => linesOf("list")![0]!.match(/Tab \d/g);
		await scrollPage(6);
		expect(shown()).toContain("Tab 6");
		await focus("Tab 6");
		await press("Right");
		await press("Right");
		expect(shown()).toContain("Tab 8");
		// The page around the list shows it too.
		await scrollPage(0);
		expect(linesOf("page")).toEqual(["Above"]);
		await press("Home");
		expect(linesOf("page")!.join()).toContain("Tab 0");
	});

	it("leaves the page around it where it is as it starts, also when it comes later", async () => {
		const { props, act, linesOf } = await drawScreen(TabsLong, { value: "Tab 6" });
		expect(linesOf("page")).toEqual(["Above"]);
		props.hasTabs = false;
		await act();
		props.hasTabs = true;
		await act();
		expect(linesOf("page")).toEqual(["Above"]);
	});

	it("makes Node.js warn of no leak, however many there are", async () => {
		const warned: string[] = [];
		const onWarning = ({ message }: Error) => void warned.push(message);
		process.on("warning", onWarning);
		onTestFinished(() => void process.off("warning", onWarning));
		await drawScreen(TabsMany, {});
		await new Promise((resolve) => setImmediate(resolve));
		expect(warned.filter((message) => message.includes("leak"))).toEqual([]);
	});
});
