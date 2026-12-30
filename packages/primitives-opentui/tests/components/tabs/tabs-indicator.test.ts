import { describe, expect, it } from "vitest";

import type { TabsIndicatorState } from "../../../src/index.js";
import { drawTabs } from "../../kit/kit-tabs.js";

const UNDERLINE = { top: 1, height: 1 };
const NAMED = (name: string, width?: number) => ({ name, props: { width } });

describe("Tabs.Indicator", () => {
	it("lies over the active tab, and follows it", async () => {
		const { click, boxOf } = await drawTabs({ indicator: {} });
		expect(boxOf("indicator")).toEqual(boxOf("tab Home"));
		await click("tab Files");
		expect(boxOf("indicator")).toEqual(boxOf("tab Files"));
	});

	it("is an underline where the app's own options say so", async () => {
		const { linesOf } = await drawTabs({ indicator: UNDERLINE, list: { height: 2 } });
		expect(linesOf("list")).toEqual(["*Home  Files  Log", "======"]);
	});

	it("follows vertical tabs, and tabs that turn right to left", async () => {
		const { props, act, click, boxOf } = await drawTabs({
			indicator: {},
			root: { orientation: "vertical" },
		});
		await click("tab Files");
		expect(boxOf("indicator")).toEqual(boxOf("tab Files"));
		props.root = {};
		props.direction = "rtl";
		await act();
		expect(boxOf("indicator")).toEqual(boxOf("tab Files"));
	});

	it("is measured from inside the list's border and padding, and tells the distances", async () => {
		const told: Record<string, object[]> = {};
		const { boxOf } = await drawTabs({
			indicator: {},
			list: { border: true, paddingLeft: 2, width: 40, height: 5 },
			told,
		});
		const [x, y, width, height] = boxOf("tab Home");
		expect(boxOf("indicator")).toEqual([x, y, width, height]);
		expect(told["Indicator"]!.at(-1) as TabsIndicatorState).toMatchObject({
			activeTabPosition: { left: 2, right: 38 - 2 - width, top: 0, bottom: 3 - height },
			activeTabSize: { width, height },
		});
	});

	it("follows as the tabs around it grow, come and go, and as the terminal is resized", async () => {
		const { props, act, setup, boxOf } = await drawTabs({
			value: "Log",
			indicator: {},
			root: { width: "100%" },
			list: { justifyContent: "center" },
			tabs: [NAMED("Home"), NAMED("Log")],
		});
		const follows = (from: number) => {
			expect(boxOf("indicator")).toEqual(boxOf("tab Log"));
			expect(boxOf("tab Log")[0]).not.toBe(from);
			return boxOf("tab Log")[0];
		};
		let at = follows(0);
		props.tabs = [NAMED("Home", 12), NAMED("Log")];
		await act();
		at = follows(at);
		props.tabs = [NAMED("New"), NAMED("Home", 12), NAMED("Log")];
		await act();
		at = follows(at);
		await act(() => setup.resize(70, 20));
		follows(at);
	});

	it("isn't there without an active tab, and not shown while no tab has the value", async () => {
		const { act, app, find, linesOf } = await drawTabs({ value: null, indicator: {} });
		expect(find("indicator")).toBeUndefined();
		await act(() => app.setValue("Gone"));
		expect(linesOf("indicator")).toBeNull();
		await act(() => app.setValue("Home"));
		expect(linesOf("indicator")).not.toBeNull();
	});
});
