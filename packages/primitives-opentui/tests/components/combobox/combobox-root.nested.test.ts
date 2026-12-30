import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { readList } from "../../kit/kit-combobox.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ComboboxInPopup from "./fixtures/combobox-in-popup.svelte";

const AROUND = ["popover", "dialog", "menu"] as const;

async function draw(props: ComponentProps<typeof ComboboxInPopup>) {
	const screen = await drawScreen(ComboboxInPopup, props);
	const { act, mouse, linesOf } = screen;
	return {
		...screen,
		...readList(screen),
		/** Whether the popup around the combobox is open. */
		isAroundOpen: () => linesOf("panel") !== null,
		clickOutside: () => act(() => mouse.click(38, 19)),
	};
}

describe("Combobox.Root", () => {
	it.each(
		AROUND.flatMap((around) => [
			{ around, inside: false },
			{ around, inside: true },
		]),
	)(
		"in a $around leaves that open once it is chosen from, with inside=$inside",
		async ({ around, inside }) => {
			const { log, click, names, isAroundOpen, focused } = await draw({ around, inside });
			await click("trigger");
			expect(names()).toEqual(["Gala", "Fuji"]);
			await click("item Fuji");
			expect(names()).toBeNull();
			expect(isAroundOpen()).toBe(true);
			expect(focused()).toBe(inside ? "trigger" : "input");
			expect(log).toEqual(["combobox:true:trigger-press", "Fuji", "combobox:false:item-press"]);
		},
	);

	it.each(AROUND)(
		"in a %s closes before that on Escape, and empties before that",
		async (around) => {
			const { log, focus, press, isAroundOpen } = await draw({
				around,
				combobox: { defaultValue: "Fuji" },
			});
			await focus("input");
			await press("Down");
			await press("Escape");
			expect(log).toEqual(["combobox:true:list-navigation", "combobox:false:escape-key"]);
			await press("Escape");
			expect(log.at(-1)).toBe("null");
			expect(isAroundOpen()).toBe(true);
			await press("Escape");
			expect(log.at(-1)).toBe(`${around}:false:escape-key`);
			expect(isAroundOpen()).toBe(false);
		},
	);

	it.each(AROUND)(
		"in a %s closes with that on Escape while it finds nothing and has no Combobox.Empty",
		async (around) => {
			const { log, focus, type, press, focused } = await draw({ around });
			await focus("input");
			await type("zz");
			log.length = 0;
			await press("Escape");
			expect(log).toEqual(["combobox:false:escape-key", `${around}:false:escape-key`]);
			expect(focused()).toBe(around === "dialog" ? null : "filters");
		},
	);

	it.each([
		{ name: "its Combobox.Empty is shown", props: { empty: true } },
		{ name: "its input is in its popup", props: { inside: true } },
	])(
		"in a popover closes before that on Escape in an empty list while $name",
		async ({ props }) => {
			const { log, click, type, press } = await draw(props);
			await click("trigger");
			await type("zz");
			log.length = 0;
			await press("Escape");
			expect(log).toEqual(["combobox:false:escape-key"]);
		},
	);

	it.each([
		{ name: "focus is on another control", at: "filters", readOnly: false },
		{ name: "it is read-only", at: "input", readOnly: true },
	])("in a popover leaves Escape to that while $name", async ({ at, readOnly }) => {
		const { log, focus, press } = await draw({ combobox: { defaultValue: "Fuji", readOnly } });
		await focus(at);
		await press("Escape");
		expect(log).toEqual(["popover:false:escape-key"]);
	});

	it("in a popover gives its input focus for a press beside that, not the popover", async () => {
		const { click, focused } = await draw({});
		await click("group", 15);
		expect(focused()).toBe("input");
	});

	it("in a popover closes with that on a press outside both", async () => {
		const { log, click, clickOutside, names, isAroundOpen } = await draw({});
		await click("input");
		log.length = 0;
		await clickOutside();
		expect(names()).toBeNull();
		expect(isAroundOpen()).toBe(false);
		expect(log.toSorted()).toEqual(["combobox:false:outside-press", "popover:false:outside-press"]);
	});

	it.each([
		{ name: "while it is modal", props: { combobox: { modal: true } } },
		{ name: "on its Backdrop", props: { backdrop: true } },
	])("in a popover closes before that on a press outside both $name", async ({ props }) => {
		const { log, click, clickOutside, names, isAroundOpen } = await draw(props);
		await click("input");
		log.length = 0;
		await clickOutside();
		expect(names()).toBeNull();
		expect(isAroundOpen()).toBe(true);
		await clickOutside();
		expect(isAroundOpen()).toBe(false);
		expect(log).toEqual(["combobox:false:outside-press", "popover:false:outside-press"]);
	});

	describe("in a menu", () => {
		it("keeps what is typed, and the arrows of its open list", async () => {
			const { focus, type, press, text, highlighted, linesOf, focused } = await draw({
				around: "menu",
			});
			await focus("input");
			await type("f");
			expect(text()).toBe("f");
			await press("Down");
			expect(highlighted()).toEqual(["Fuji"]);
			expect(focused()).toBe("input");
			expect(linesOf("panel")!.join()).not.toContain("›");
		});

		it("keeps the keys it used from the menu, which hears the others", async () => {
			const heard: string[] = [];
			const { log, focus, press, focused } = await draw({
				around: "menu",
				onMenuKey: (key) => void heard.push(key),
				combobox: { multiple: true, defaultValue: ["Fuji"] },
			});
			await focus("input");
			await press("Home");
			await press("Left");
			expect(focused()).toBe("chip Fuji");
			await press("Right");
			await press("Down");
			await press("Up");
			await press("Enter");
			await press("Escape");
			await press("Escape");
			expect(log.at(-1)).toBe("");
			expect(heard).toEqual([]);
			await press("Right");
			expect(heard).toEqual(["right"]);
		});

		it("opens with an arrow on its trigger, which highlights nothing in the menu", async () => {
			const { log, focus, press, linesOf } = await draw({ around: "menu", inside: true });
			await focus("trigger");
			await press("Down");
			expect(log).toEqual(["combobox:true:list-navigation"]);
			expect(linesOf("panel")!.join()).not.toContain("›");
		});

		it("chooses by a name typed on its trigger, which the menu doesn't look for", async () => {
			const { log, focus, type, focused } = await draw({ around: "menu", inside: true });
			await focus("trigger");
			await type("f");
			expect(log).toEqual(["Fuji"]);
			await type("i");
			expect(focused()).toBe("trigger");
		});
	});
});
