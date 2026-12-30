import { describe, expect, it } from "vitest";

import { drawTabs } from "../../kit/kit-tabs.js";

const PARTS = ["Root", "List", "Tab Home", "Panel Home", "Indicator"];

describe("Tabs.Root's activation direction", () => {
	it.each([
		{ orientation: "horizontal", direction: "ltr", onward: "right", back: "left" },
		{ orientation: "horizontal", direction: "rtl", onward: "left", back: "right" },
		{ orientation: "vertical", direction: "ltr", onward: "down", back: "up" },
	] as const)(
		"is $onward and then $back for $orientation tabs in $direction text",
		async ({ orientation, direction, onward, back }) => {
			const told: Record<string, object[]> = {};
			const { click, told: changes } = await drawTabs({
				root: { orientation, defaultValue: "Home" },
				direction,
				indicator: {},
				told,
			});
			const last = () => PARTS.map((part) => told[part]!.at(-1));
			const isGoing = (way: string) =>
				PARTS.map(() => expect.objectContaining({ orientation, tabActivationDirection: way }));
			expect(last()).toEqual(isGoing("none"));
			await click("tab Log");
			await click("tab Home");
			expect(last()).toEqual(isGoing(back));
			expect(changes()).toEqual([`Log:none:${onward}`, `Home:none:${back}`]);
		},
	);

	it("follows a tab that the app sets, also one it adds with that", async () => {
		const told: Record<string, object[]> = {};
		const { props, act, app } = await drawTabs({ value: "Files", told });
		const way = () => told["Root"]!.at(-1);
		await act(() => app.setValue("Home"));
		expect(way()).toMatchObject({ tabActivationDirection: "left" });
		await act(() => {
			props.tabs = [{ name: "Home" }, { name: "Files" }, { name: "Log" }, { name: "Zoom" }];
			app.setValue("Zoom");
		});
		expect(way()).toMatchObject({ tabActivationDirection: "right" });
		await act(() => app.setValue(null));
		expect(way()).toMatchObject({ tabActivationDirection: "none" });
	});
});
