import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import { drawToggles } from "../../kit/kit-toggle-group.js";
import ToggleGroupWithMenu from "./fixtures/toggle-group-with-menu.svelte";

describe("ToggleGroup's keys", () => {
	it.each([
		{ orientation: "horizontal", direction: "ltr", onward: "Right", back: "Left" },
		{ orientation: "horizontal", direction: "rtl", onward: "Left", back: "Right" },
		{ orientation: "vertical", direction: "ltr", onward: "Down", back: "Up" },
		{ orientation: "vertical", direction: "rtl", onward: "Down", back: "Up" },
	] as const)(
		"move focus with $onward and $back through $orientation toggles in $direction text",
		async ({ orientation, direction, onward, back }) => {
			const { boxOf, focus, press, focused, told } = await drawToggles({
				group: { orientation },
				direction,
			});
			const place = (id: string) => boxOf(id)[orientation === "vertical" ? 1 : 0];
			expect(place("Left") > place("Right")).toBe(onward === "Left");
			await focus("Left");
			const seen: (string | null)[] = [];
			for (const key of [onward, onward, onward, back] as const) {
				await press(key);
				seen.push(focused());
			}
			expect(seen).toEqual(["Center", "Right", "Left", "Right"]);
			for (const key of orientation === "vertical"
				? (["Left", "Right"] as const)
				: (["Up", "Down"] as const)) {
				await press(key);
				expect(focused()).toBe("Right");
			}
			expect(told()).toEqual([]);
		},
	);

	it("go to the first and the last toggle with Home and End, past disabled ones", async () => {
		const { focus, press, focused } = await drawToggles({
			toggles: [
				{ name: "Left", props: { disabled: true } },
				{ name: "Center" },
				{ name: "Middle", props: { disabled: true } },
				{ name: "Right" },
				{ name: "Justify" },
			],
		});
		await focus("Right");
		await press("Home");
		expect(focused()).toBe("Center");
		await press("End");
		expect(focused()).toBe("Justify");
		await press("Home");
		await press("Right");
		expect(focused()).toBe("Right");
	});

	it("stop at the ends without `loopFocus`", async () => {
		const { focus, press, focused } = await drawToggles({ group: { loopFocus: false } });
		await focus("Left");
		await press("Left");
		expect(focused()).toBe("Left");
	});

	it.each(["Enter", "Space"] as const)("turn a toggle on and off with %s", async (key) => {
		const { focus, press, on, told } = await drawToggles();
		await focus("Center");
		await press(key);
		expect(on()).toEqual(["Center"]);
		await press(key);
		expect(on()).toEqual([]);
		expect(told()).toEqual(["Center:none", "none:none"]);
	});

	it("reach the group once with Tab, at the toggle that had focus last", async () => {
		const { props, act, focus, press, focused } = await drawToggles();
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("Left");
		await press("Right");
		await press("Tab");
		expect(focused()).toBe("after");
		await press("Tab", { shift: true });
		expect(focused()).toBe("Center");
		props.toggles = [{ name: "Left" }, { name: "Center", props: { disabled: true } }];
		await act();
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("Left");
	});

	it.each([
		{ what: "toggle", id: "align", next: "bold" },
		{ what: "tab", id: "file", next: "edit" },
	])("open the menu of a $what that has one, before they go on", async ({ id, next }) => {
		const heard: string[] = [];
		const { find, focus, press, focused, told } = await drawEntry(ToggleGroupWithMenu, {});
		find(next)!.on("focused", () => void heard.push(next));
		await focus(id);
		await press("Down");
		expect([focused(), told()]).toEqual([`${id} item`, [`${id}:true`]]);
		expect(heard).toEqual([]);
		await press("Escape");
		await focus(next);
		await press("Up");
		expect(focused()).toBe(id);
	});
});
