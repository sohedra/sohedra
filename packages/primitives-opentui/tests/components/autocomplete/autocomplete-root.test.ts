// Autocomplete in the terminal: its text is its value, which an item fills in. The parts are Combobox's.
import type { InputRenderable } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import AutocompleteDemo from "./fixtures/autocomplete-demo.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(AutocompleteDemo, { log, ...props });
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	const find = (id: string) => renderer.root.findDescendantById(id);
	const press = async (run: () => void) => {
		run();
		await frame();
		await frame();
	};
	const input = find("input") as InputRenderable;
	return {
		log,
		find,
		shown: () => input.value,
		focus: () => press(() => input.focus()),
		textOf: (id: string) => (find(id) as unknown as { plainText: string }).plainText,
		listed: () =>
			["feature", "fix", "docs", "test"].filter(
				(id) => find(id)?.visible === true && find("positioner")?.visible === true,
			),
		enter: () => press(() => keys.pressEnter()),
		down: () => press(() => keys.pressArrow("down")),
		type: (text: string) =>
			press(() => {
				for (const key of text) keys.pressKey(key);
			}),
		click: async (id: string) => {
			const { x, y } = find(id)!;
			await mouse.click(x, y);
			await press(() => {});
		},
	};
}

describe("Autocomplete.Root", () => {
	it("opens as something is typed, not on a click, and an item fills its text in", async () => {
		const { log, click, type, listed, down, enter, shown, textOf } = await draw();
		await click("input");
		expect(log).toEqual([]);
		await type("f");
		expect(listed()).toEqual(["feature", "fix"]);
		await down();
		await down();
		// The text stays what was typed until the item is taken.
		expect(shown()).toBe("f");
		await enter();
		expect(log).toEqual([
			'"f":input-change',
			"true:input-change",
			'"fix":item-press',
			"false:item-press",
		]);
		expect(shown()).toBe("fix");
		expect(textOf("value")).toBe("fix");
	});

	it("shows the highlighted item in its input with `mode` both, and keeps typing after it", async () => {
		const { focus, type, down, shown, listed } = await draw({ mode: "both" });
		await focus();
		await type("f");
		await down();
		expect(shown()).toBe("feature");
		expect(listed()).toEqual(["feature", "fix"]);
		await type("s");
		expect(shown()).toBe("features");
	});

	it("gives its form its text, listed or not, and is missing without one", async () => {
		const { log, click, type, textOf, shown } = await draw({ required: true });
		await click("submit");
		expect(textOf("error")).toBe("Give a tag");
		await type("own");
		expect(textOf("state")).toBe("dirty");
		await click("submit");
		expect(log.at(-1)).toBe('submit:{"tag":"own"}');
		await click("reset");
		expect(shown()).toBe("");
	});

	it("submits its form as an item is taken, with `submitOnItemClick`", async () => {
		const { log, focus, type, down, enter } = await draw({ submitOnItemClick: true });
		await focus();
		await type("d");
		await down();
		await enter();
		expect(log.at(-1)).toBe('submit:{"tag":"docs"}');
	});
});
