import { KeyEvent, MouseEvent } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it } from "vitest";

import type { TabsRootChangeEventDetails, TabsRootProps } from "../../../src/index.js";
import { type AppTab, drawTabs } from "../../kit/kit-tabs.js";

/** Tabs with these names; those in `disabled` are. */
const tabs = (names: string[], ...disabled: string[]): AppTab[] =>
	names.map((name) => ({ name, props: { disabled: disabled.includes(name) } }));
const ALL = ["Home", "Files", "Log"];

describe("Tabs.Root", () => {
	it("starts on the first tab, and says so", async () => {
		const { active, panels, told, app } = await drawTabs();
		expect(active()).toEqual(["Home"]);
		expect(panels()).toEqual(["Home"]);
		expect(told()).toEqual(["Home:initial:none"]);
		expect(app.valueNow()).toBe("Home");
	});

	it("starts past disabled tabs, or on none when all are", async () => {
		const some = await drawTabs({ tabs: tabs(ALL, "Home", "Files") });
		expect(some.active()).toEqual(["Log"]);
		expect(some.told()).toEqual(["Log:initial:none"]);
		const none = await drawTabs({ tabs: tabs(ALL, ...ALL) });
		expect([none.active(), none.panels()]).toEqual([[], []]);
		expect(none.told()).toEqual(["null:initial:none"]);
	});

	it("starts on the `defaultValue`, also a disabled one, and says nothing", async () => {
		const { active, told } = await drawTabs({
			root: { defaultValue: "Files" },
			tabs: tabs(ALL, "Files"),
		});
		expect(active()).toEqual(["Files"]);
		expect(told()).toEqual([]);
	});

	it("starts on no tab with `null`, and Tab goes to the first", async () => {
		const { active, panels, focus, press, focused, told } = await drawTabs({
			root: { defaultValue: null },
		});
		expect([active(), panels()]).toEqual([[], []]);
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("tab Home");
		await press("Enter");
		expect(active()).toEqual(["Home"]);
		expect(told()).toEqual(["Home:none:none"]);
	});

	it("starts on the first tab for a `defaultValue` that no tab has", async () => {
		const { active, told } = await drawTabs({ root: { defaultValue: "Gone" } });
		expect(active()).toEqual(["Home"]);
		expect(told()).toEqual(["Home:missing:none"]);
	});

	it("asks the app once for a tab that it gives the focus as the tab arrives", async () => {
		const [home, files] = tabs(ALL);
		const { props, act, active, focused, told } = await drawTabs({
			value: "Home",
			keepsValue: true,
			list: { activateOnFocus: true },
			tabs: [home!],
		});
		const focusIt = { [createAttachmentKey()]: (element: OpenTUIElement) => element.focus() };
		props.tabs = [home!, { ...files!, props: focusIt }];
		await act();
		expect([focused(), active()]).toEqual(["tab Files", ["Home"]]);
		expect(told()).toHaveLength(1);
	});

	it("goes to the first enabled tab as the active one is disabled or goes", async () => {
		const { props, act, active, panels, told } = await drawTabs({ root: { defaultValue: "Log" } });
		props.tabs = tabs(ALL, "Log");
		await act();
		expect([active(), panels()]).toEqual([["Home"], ["Home"]]);
		props.tabs = tabs(["Files", "Log"]);
		await act();
		expect([active(), panels()]).toEqual([["Files"], ["Files"]]);
		props.tabs = [];
		await act();
		expect(told()).toEqual(["Home:disabled:none", "Files:missing:none", "null:missing:none"]);
	});

	it("gives a change its reason and what caused it", async () => {
		const heard: TabsRootChangeEventDetails[] = [];
		const onValueChange: TabsRootProps["onValueChange"] = (_value, details) =>
			void heard.push(details);
		const { click, press } = await drawTabs({ root: { defaultValue: "Home", onValueChange } });
		await click("tab Log");
		await press("Home");
		await press("Enter");
		expect(heard.map(({ reason }) => reason)).toEqual(["none", "none"]);
		expect(heard[0]!.event).toBeInstanceOf(MouseEvent);
		expect(heard[1]!.event).toBeInstanceOf(KeyEvent);
	});

	it("stays as it was when the app cancels a change, but not an automatic one", async () => {
		const onValueChange: TabsRootProps["onValueChange"] = (_value, details) => details.cancel();
		const { click, active, panels, app } = await drawTabs({
			root: { onValueChange },
			tabs: tabs(ALL, "Home"),
		});
		expect(active()).toEqual(["Files"]);
		await click("tab Log");
		expect([active(), panels()]).toEqual([["Files"], ["Files"]]);
		expect(app.valueNow()).toBe("Files");
	});

	it("shows the tab that the app sets, and calls nothing for it", async () => {
		const { act, app, active, panels, told } = await drawTabs({ value: "Home" });
		await act(() => app.setValue("Log"));
		expect([active(), panels()]).toEqual([["Log"], ["Log"]]);
		await act(() => app.setValue(null));
		expect([active(), panels()]).toEqual([[], []]);
		expect(told()).toEqual([]);
	});

	it("keeps the app's value when the app drops the change", async () => {
		const { click, active, told } = await drawTabs({ value: "Home", keepsValue: true });
		await click("tab Files");
		expect(told()).toEqual(["Files:none:right"]);
		expect(active()).toEqual(["Home"]);
	});

	it("leaves the app's value on a tab that is disabled or goes", async () => {
		const { props, act, active, panels, focus, press, focused, told } = await drawTabs({
			value: "Log",
		});
		props.tabs = tabs(ALL, "Log");
		await act();
		expect(active()).toEqual(["Log"]);
		props.tabs = tabs(["Home", "Files"]);
		await act();
		expect([active(), panels()]).toEqual([[], []]);
		expect(told()).toEqual([]);
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("tab Home");
	});

	it("takes numbers and objects for values", async () => {
		const board = { id: 1 };
		const { click, panels, app } = await drawTabs({
			root: { defaultValue: 0 },
			tabs: [
				{ name: "Zero", props: { value: 0 } },
				{ name: "Board", props: { value: board } },
			],
		});
		expect(panels()).toEqual(["Zero"]);
		await click("tab Board");
		expect(panels()).toEqual(["Board"]);
		expect(app.valueNow()).toBe(board);
	});
});
