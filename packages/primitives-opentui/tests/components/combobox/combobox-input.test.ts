// Combobox.Input in the terminal: what it leaves alone, and whose Escape and Enter are.
import type { InputRenderable, ScrollBoxRenderable } from "@opentui/core";
import type { Component } from "svelte";
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import ComboboxDemo from "./fixtures/combobox-demo.svelte";
import ComboboxInDialog from "./fixtures/combobox-in-dialog.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function draw(props: Record<string, unknown> = {}, demo: Component<object> = ComboboxDemo) {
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
		find,
		press,
		keys,
		shown: () => (find("input") as InputRenderable).value,
		type: (text: string) =>
			press(() => {
				for (const key of text) keys.pressKey(key);
			}),
		escape: async () => {
			keys.pressEscape();
			await wait(60);
			return press(() => {});
		},
		click: async (id: string) => {
			const { x, y } = find(id)!;
			await mouse.click(x, y);
			return press(() => {});
		},
	};
}

describe("Combobox.Input", () => {
	it("is covered by nothing in a popup whose list has no items", async () => {
		const { find, click, type } = await draw({ isInside: true });
		await click("trigger");
		await type("zz");
		const rows = ["input", "status", "empty"].map((id) => [find(id)!.y, find(id)!.height]);
		const [[top]] = rows as [[number]];
		expect(rows).toEqual([
			[top, 1],
			[top + 1, 1],
			[top + 2, 1],
		]);
	});

	it("keeps its text while it is read-only", async () => {
		const { log, find, press, type, keys, shown } = await draw({
			readOnly: true,
			defaultValue: "Berlin",
		});
		await press(() => find("input")!.focus());
		await type("x");
		expect(shown()).toBe("Berlin");
		for (let left = "Berlin".length; left > 0; left -= 1) {
			await press(() => keys.pressBackspace());
		}
		expect(shown()).toBe("Berlin");
		expect(log).toEqual([]);
	});

	it("empties its value on Escape before the dialog around it closes", async () => {
		const { log, find, press, escape } = await draw({}, ComboboxInDialog);
		await press(() => find("input")!.focus());
		await escape();
		expect(log).toEqual(["null"]);
		await escape();
		expect(log).toEqual(["null", "dialog:false:escape-key"]);
	});

	it("closes what typing opened as Tab leaves it", async () => {
		const { log, find, press, type, keys } = await draw();
		await press(() => find("input")!.focus());
		await type("b");
		await press(() => keys.pressTab());
		expect(log).toEqual(["true:input-change", "false:focus-out"]);
	});

	it("submits no form from inside the popup", async () => {
		const { log, click, type, press, keys } = await draw({
			isInside: true,
			defaultValue: "Berlin",
		});
		await click("trigger");
		await type("zz");
		await press(() => keys.pressEnter());
		expect(log.filter((entry) => entry.startsWith("submit"))).toEqual([]);
	});
});

describe("Combobox.List", () => {
	it("opens at its selected item, without a height of its own", async () => {
		const names = Array.from({ length: 40 }, (_, index) => `City ${index}`);
		const { find, click, press } = await draw({ names, defaultValue: "City 39" });
		await click("input");
		await press(() => {});
		const list = find("list") as ScrollBoxRenderable;
		const item = find("City 39")!;
		expect(item.y).toBeLessThan(list.y + list.height);
	});
});

describe("Combobox.Clear", () => {
	it("leaves focus on the trigger while the input is in the closed popup", async () => {
		const { log, click } = await draw({
			isInside: true,
			keepMounted: true,
			defaultValue: "Berlin",
		});
		expect(await click("clear")).toBe("trigger");
		expect(log).toEqual(["null:clear-press"]);
	});
});
