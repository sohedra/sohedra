// Combobox.Chip in the terminal: a chip for each value, which the keys reach from the input and remove; and
// items in rows, which the arrows cross.
import type { InputRenderable } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import ComboboxChipsDemo from "./fixtures/combobox-chips-demo.svelte";
import ComboboxGrid from "./fixtures/combobox-grid.svelte";

async function draw(props: Record<string, unknown> = {}, demo: unknown = ComboboxChipsDemo) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(demo as never, { log, ...props } as never);
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	const find = (id: string) => renderer.root.findDescendantById(id);
	const press = async (run: () => void) => {
		run();
		await frame();
		await frame();
		return renderer.currentFocusedRenderable?.id ?? null;
	};
	return {
		log,
		keys,
		press,
		focus: () => press(() => find("input")!.focus()),
		shown: () => (find("input") as InputRenderable).value,
		arrow: (to: "left" | "right" | "up" | "down") => press(() => keys.pressArrow(to)),
		backspace: () => press(() => keys.pressBackspace()),
		click: async (id: string) => {
			const { x, y } = find(id)!;
			await mouse.click(x, y);
			return press(() => {});
		},
		chips: () => ["apple", "banana", "cherry"].filter((id) => find(`${id}-chip`)),
	};
}
const defaultValue = ["apple", "banana", "cherry"];

describe("Combobox.Chip", () => {
	it("goes with a click on its button, and the input has focus", async () => {
		const { log, click, chips } = await draw({ defaultValue });
		expect(await click("banana-remove")).toBe("input");
		expect(chips()).toEqual(["apple", "cherry"]);
		expect(log).toEqual(["apple+cherry:chip-remove-press"]);
	});

	it("takes focus with an arrow from the start of the text, and gives it back past the last", async () => {
		const { focus, arrow } = await draw({ defaultValue });
		await focus();
		expect(await arrow("left")).toBe("cherry-chip");
		expect(await arrow("left")).toBe("banana-chip");
		expect(await arrow("right")).toBe("cherry-chip");
		expect(await arrow("right")).toBe("input");
	});

	it("goes with Backspace, and the next one has focus", async () => {
		const { focus, arrow, backspace, chips } = await draw({ defaultValue });
		await focus();
		await arrow("left");
		await arrow("left");
		expect(await backspace()).toBe("cherry-chip");
		expect(chips()).toEqual(["apple", "cherry"]);
	});

	it("goes with Backspace in the empty input, the last one first", async () => {
		const { log, focus, backspace } = await draw({ defaultValue });
		await focus();
		await backspace();
		expect(log).toEqual(["apple+banana:none"]);
	});

	it("opens the popup with an arrow down, and hands the input what is typed", async () => {
		const { log, focus, arrow, press, keys, shown } = await draw({ defaultValue });
		await focus();
		await arrow("left");
		expect(await arrow("down")).toBe("input");
		expect(log).toEqual(["true:list-navigation"]);
		await arrow("left");
		expect(await press(() => keys.pressKey("b"))).toBe("input");
		expect(shown()).toBe("b");
	});

	it("is no stop for Tab", async () => {
		const { focus, press, keys } = await draw({ defaultValue });
		await focus();
		expect(await press(() => keys.pressTab({ shift: true }))).toBe("input");
	});

	it("stays while the combobox is read-only", async () => {
		const { log, focus, click, backspace } = await draw({ defaultValue, readOnly: true });
		await click("apple-remove");
		await focus();
		await backspace();
		expect(log).toEqual([]);
	});
});

describe("Combobox.Row", () => {
	it("lets the arrows move across its items, and to the row below", async () => {
		const { log, focus, arrow, press, keys } = await draw({}, ComboboxGrid);
		await focus();
		await arrow("down");
		await arrow("right");
		await arrow("down");
		await press(() => keys.pressEnter());
		expect(log).toEqual(["5"]);
	});
});
