import { MouseButtons } from "@opentui/core/testing";
import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import { drawTabs } from "../../kit/kit-tabs.js";
import TabsAsButtons from "./fixtures/tabs-as-buttons.svelte";
import TabsClosable from "./fixtures/tabs-closable.svelte";
import TabsInFieldset from "./fixtures/tabs-in-fieldset.svelte";

const { RIGHT } = MouseButtons;

describe("Tabs.Tab", () => {
	it("is activated by a click, and takes the focus", async () => {
		const { click, active, panels, focused, told } = await drawTabs({ value: "Home" });
		await click("tab Log");
		expect([active(), panels()]).toEqual([["Log"], ["Log"]]);
		expect(focused()).toBe("tab Log");
		await click("tab Log");
		expect(told()).toEqual(["Log:none:right"]);
	});

	it.each(["Enter", "Space"] as const)("is activated by %s", async (key) => {
		const { focus, press, active, told } = await drawTabs({ value: "Home" });
		await focus("tab Files");
		expect(active()).toEqual(["Home"]);
		await press(key);
		expect(active()).toEqual(["Files"]);
		await press(key);
		expect(told()).toEqual(["Files:none:right"]);
	});

	it("is activated neither by another button nor by a press released beside it", async () => {
		const { hold, letGo, moveTo, told } = await drawTabs({ value: "Home" });
		await hold("tab Log", { button: RIGHT });
		await letGo("tab Log", { button: RIGHT });
		await hold("tab Log");
		await moveTo("tab Home");
		await letGo("tab Home");
		expect(told()).toEqual([]);
	});

	it("takes focus but stays inactive while it is disabled", async () => {
		const { click, press, hover, focused, told } = await drawTabs({
			value: "Home",
			list: { activateOnFocus: true },
			tabs: [{ name: "Home" }, { name: "Files", props: { disabled: true } }],
		});
		await hover("tab Files");
		await click("tab Files");
		await press("Enter");
		await press("Space");
		expect(focused()).toBe("tab Files");
		expect(told()).toEqual([]);
	});

	it("is left alone by the app's handlers that say so", async () => {
		const heard: string[] = [];
		const { props, act, click, told } = await drawTabs({
			value: "Home",
			tabs: [
				{ name: "Home" },
				{ name: "Files", props: { onPress: (event) => event.preventSohedraHandler() } },
			],
		});
		await click("tab Files");
		expect(told()).toEqual([]);
		props.tabs = [
			{ name: "Home" },
			{ name: "Files", props: { onPress: () => void heard.push("pressed") } },
		];
		await act();
		await click("tab Files");
		expect(heard).toEqual(["pressed"]);
		expect(told()).toEqual(["Files:none:right"]);
	});

	it("is turned off by a disabled fieldset around it, which leaves its panel", async () => {
		const { props, act, click, press, focus, focused, linesOf, told } = await drawEntry(
			TabsInFieldset,
			{ disabled: true },
		);
		await click("Files");
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("before");
		expect(told()).toEqual([]);
		expect(linesOf("tabs")).toEqual(["(Home)(Files)", "Home panel"]);
		props.disabled = false;
		await act();
		await click("Files");
		expect(linesOf("tabs")).toEqual(["Home Files", "Files panel"]);
	});

	describe("with `activateOnFocus`", () => {
		it("is activated as the mouse button goes down, once", async () => {
			const { hold, letGo, active, told } = await drawTabs({
				value: "Home",
				list: { activateOnFocus: true },
			});
			await hold("tab Log");
			expect(active()).toEqual(["Log"]);
			await letGo("tab Log");
			expect(told()).toEqual(["Log:none:right"]);
		});

		it("isn't activated by the focus that the app gives it for another button", async () => {
			const { hold, letGo, active, focused } = await drawTabs({
				value: "Home",
				list: { activateOnFocus: true, onMouseDown: ({ target }) => target?.parent?.focus() },
			});
			await hold("tab Log", { button: RIGHT, dx: 1 });
			await letGo("tab Log", { button: RIGHT, dx: 1 });
			expect(focused()).toBe("tab Log");
			expect(active()).toEqual(["Home"]);
		});

		it("is activated by a key after another button was pressed on it and released elsewhere", async () => {
			const { hold, moveTo, letGo, focus, press, active } = await drawTabs({
				value: "Home",
				list: { activateOnFocus: true },
			});
			await hold("tab Log", { button: RIGHT });
			expect(active()).toEqual(["Home"]);
			await moveTo("after");
			await letGo("after", { button: RIGHT });
			await focus("tab Home");
			await press("Left");
			expect(active()).toEqual(["Log"]);
		});
	});
});

describe("a tab as the app's own button", () => {
	it("works as a tab, and is disabled with it, but still takes focus", async () => {
		const { click, focus, press, focused, linesOf, told } = await drawEntry(TabsAsButtons, {});
		expect(linesOf("Log")).toEqual(["(Log)"]);
		await focus("Home");
		await press("Right");
		expect(focused()).toBe("Files");
		await press("Enter");
		await press("Right");
		expect(focused()).toBe("Log");
		await click("Log");
		expect(told()).toEqual(["Files:none"]);
	});
});

describe("a button in a tab that closes it", () => {
	it("closes the tab by a click alone, and the tabs go on", async () => {
		const { click, told, linesOf, focus, press, focused } = await drawEntry(TabsClosable, {});
		await click("close b");
		expect(told()).toEqual(["closed b"]);
		expect(linesOf("tabs")).toEqual(["a x c x"]);
		await focus("a");
		await press("Right");
		expect(focused()).toBe("c");
	});

	it("closes the active tab, and the first one is active then", async () => {
		const { click, told } = await drawEntry(TabsClosable, { value: "c" });
		await click("close c");
		expect(told()).toEqual(["closed c", "a:missing"]);
	});

	it("is reached by Tab, and pressed by a key alone", async () => {
		const { focus, press, focused, told } = await drawEntry(TabsClosable, {});
		await focus("a");
		await press("Tab");
		expect(focused()).toBe("close a");
		await press("Tab");
		expect(focused()).toBe("close b");
		await press("Enter");
		expect(told()).toEqual(["closed b"]);
	});
});
