import { describe, expect, it } from "vitest";

import { drawTabs } from "../../kit/kit-tabs.js";

const DISABLED = [{ name: "Home" }, { name: "Files", props: { disabled: true } }, { name: "Log" }];

describe("Tabs.List's keys", () => {
	it.each([
		{ orientation: "horizontal", direction: "ltr", onward: "Right", back: "Left" },
		{ orientation: "horizontal", direction: "rtl", onward: "Left", back: "Right" },
		{ orientation: "vertical", direction: "ltr", onward: "Down", back: "Up" },
		{ orientation: "vertical", direction: "rtl", onward: "Down", back: "Up" },
	] as const)(
		"move focus with $onward and $back through $orientation tabs in $direction text",
		async ({ orientation, direction, onward, back }) => {
			const { focus, press, focused, active } = await drawTabs({
				root: { orientation },
				direction,
				tabs: DISABLED,
			});
			await focus("tab Home");
			const seen: (string | null)[] = [];
			for (const key of [onward, onward, onward, back, back] as const) {
				await press(key);
				seen.push(focused());
			}
			// A disabled tab takes focus too, and the ends meet.
			expect(seen).toEqual(["tab Files", "tab Log", "tab Home", "tab Log", "tab Files"]);
			for (const key of orientation === "vertical"
				? (["Left", "Right"] as const)
				: (["Up", "Down"] as const)) {
				await press(key);
				expect(focused()).toBe("tab Files");
			}
			expect(active()).toEqual(["Home"]);
		},
	);

	it("go to the first and the last tab with Home and End", async () => {
		const { focus, press, focused } = await drawTabs();
		await focus("tab Files");
		await press("End");
		expect(focused()).toBe("tab Log");
		await press("Home");
		expect(focused()).toBe("tab Home");
	});

	it("stop at the ends without `loopFocus`", async () => {
		const { focus, press, focused } = await drawTabs({ list: { loopFocus: false } });
		await focus("tab Home");
		await press("Left");
		expect(focused()).toBe("tab Home");
		await focus("tab Log");
		await press("Right");
		expect(focused()).toBe("tab Log");
	});

	it("do nothing with another key held", async () => {
		const { focus, press, focused } = await drawTabs();
		await focus("tab Home");
		for (const held of [{ shift: true }, { ctrl: true }, { meta: true }, { super: true }]) {
			await press("Right", held);
			await press("End", held);
			expect(focused()).toBe("tab Home");
		}
	});

	it("are the app's when it stops them on a tab", async () => {
		const { focus, press, focused } = await drawTabs({
			tabs: [
				{ name: "Home", props: { onKeyDown: (key) => key.stopPropagation() } },
				{ name: "Files", props: { onKeyDown: (key) => key.preventSohedraHandler() } },
				{ name: "Log" },
			],
		});
		await focus("tab Home");
		await press("Right");
		expect(focused()).toBe("tab Home");
		await focus("tab Files");
		await press("Right");
		expect(focused()).toBe("tab Files");
	});

	it("follow a new orientation and new tabs", async () => {
		const { props, act, focus, press, focused } = await drawTabs();
		await focus("tab Home");
		props.root = { orientation: "vertical" };
		props.tabs = [{ name: "Home" }, { name: "New" }, { name: "Files" }];
		await act();
		await press("Down");
		expect(focused()).toBe("tab New");
		props.tabs = [{ name: "Files" }, { name: "New" }, { name: "Home" }];
		await act();
		await press("Down");
		expect(focused()).toBe("tab Home");
	});

	describe("with `activateOnFocus`", () => {
		it("activate the tab they go to, but no disabled one", async () => {
			const { focus, press, active, panels, told } = await drawTabs({
				list: { activateOnFocus: true },
				tabs: DISABLED,
			});
			await focus("tab Home");
			told();
			await press("Right");
			expect(active()).toEqual(["Home"]);
			await press("Right");
			expect([active(), panels()]).toEqual([["Log"], ["Log"]]);
			await press("Home");
			expect(told()).toEqual(["Log:none:right", "Home:none:left"]);
		});

		it("go on from the focused tab while the app keeps its value", async () => {
			const { focus, press, focused, active } = await drawTabs({
				value: "Home",
				keepsValue: true,
				list: { activateOnFocus: true },
			});
			await focus("tab Home");
			await press("Right");
			await press("Right");
			expect(focused()).toBe("tab Log");
			expect(active()).toEqual(["Home"]);
		});
	});
});

describe("Tab", () => {
	it("stops once at the tabs, at the active one, and goes on into its panel", async () => {
		const { focus, press, focused } = await drawTabs({ root: { defaultValue: "Files" } });
		await focus("before");
		const seen: (string | null)[] = [];
		for (let i = 0; i < 3; i++) {
			await press("Tab");
			seen.push(focused());
		}
		expect(seen).toEqual(["tab Files", "input Files", "after"]);
		await press("Tab", { shift: true });
		await press("Tab", { shift: true });
		expect(focused()).toBe("tab Files");
	});

	it("comes back to the tab that had focus last", async () => {
		const { focus, press, focused } = await drawTabs();
		await focus("tab Home");
		await press("Right");
		await press("Tab");
		expect(focused()).toBe("input Home");
		await press("Tab", { shift: true });
		expect(focused()).toBe("tab Files");
	});

	it("goes to a tab that the app sets while focus is elsewhere, but not past one with focus", async () => {
		const { act, app, focus, press, focused } = await drawTabs({ value: "Home" });
		await act(() => app.setValue("Log"));
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("tab Log");
		await act(() => app.setValue("Home"));
		expect(focused()).toBe("tab Log");
		await press("Left");
		expect(focused()).toBe("tab Files");
	});

	it("still stops at the tabs once the one it stopped at goes", async () => {
		const { props, act, focus, press, focused } = await drawTabs({ value: "Log" });
		await focus("tab Log");
		props.tabs = [{ name: "Home" }, { name: "Files" }];
		await act();
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("tab Home");
	});
});
