// Combobox in the terminal: typing filters, the keys and the mouse choose, and its field and form get the
// value.
import type { InputRenderable } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import ComboboxDemo from "./fixtures/combobox-demo.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const NAMES = ["Ankara", "Athens", "Berlin", "Bologna", "São Paulo"];

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(ComboboxDemo, { log, ...props });
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	const find = (id: string) => renderer.root.findDescendantById(id);
	const focused = async (press?: () => void) => {
		press?.();
		await frame();
		await frame();
		return renderer.currentFocusedRenderable?.id ?? null;
	};
	const isShown = (id: string) =>
		find(id)?.visible === true && find("positioner")?.visible === true;
	return {
		log,
		keys,
		find,
		frame,
		focused,
		isShown,
		listed: () => NAMES.filter(isShown),
		shown: () => (find("input") as InputRenderable).value,
		textOf: (id: string) => (find(id) as unknown as { plainText: string }).plainText,
		enter: () => focused(() => keys.pressEnter()),
		arrow: (to: "up" | "down") => focused(() => keys.pressArrow(to)),
		type: (text: string) =>
			focused(() => {
				for (const key of text) keys.pressKey(key);
			}),
		escape: async () => {
			keys.pressEscape();
			await wait(60);
			return focused();
		},
		drag: async (from: string, to: string) => {
			await mouse.pressDown(find(from)!.x, find(from)!.y);
			await mouse.moveTo(find(to)!.x, find(to)!.y);
			return focused();
		},
		release: async (id: string) => {
			await mouse.release(find(id)!.x, find(id)!.y);
			return focused();
		},
		click: async (id: string) => {
			const { x, y } = find(id)!;
			await mouse.click(x, y);
			return focused();
		},
	};
}

describe("Combobox.Root", () => {
	it("opens on a click on its input, takes the item clicked and keeps focus", async () => {
		const { log, click, listed, shown, isShown } = await draw();
		expect(await click("input")).toBe("input");
		expect(listed()).toEqual(NAMES);
		expect(await click("Berlin")).toBe("input");
		expect(log).toEqual(["true:input-press", '"Berlin":item-press', "false:item-press"]);
		expect(shown()).toBe("Berlin");
		expect(isShown("popup")).toBe(false);
	});

	it("highlights the item a held button is dragged onto, which Enter then takes", async () => {
		const { click, drag, enter, shown } = await draw();
		await click("input");
		expect(await drag("Athens", "Bologna")).toBe("input");
		await enter();
		expect(shown()).toBe("Bologna");
	});

	it("takes the item a held button is dragged onto once it goes up there", async () => {
		const { log, click, drag, release, shown } = await draw();
		await click("input");
		await drag("Ankara", "Bologna");
		await release("Bologna");
		expect(log).toEqual(["true:input-press", '"Bologna":item-press', "false:item-press"]);
		expect(shown()).toBe("Bologna");
	});

	it("takes nothing once a held button that was dragged over an item goes up beside them", async () => {
		const { log, click, drag, release } = await draw();
		await click("input");
		await drag("Ankara", "Bologna");
		await release("popup");
		expect(log).toEqual(["true:input-press"]);
	});

	it("lets a button in an item hear its click before the item does", async () => {
		const { log, click } = await draw({ isRemovable: true });
		await click("input");
		await click("remove Berlin");
		expect(log).toEqual([
			"true:input-press",
			"remove Berlin",
			'"Berlin":item-press',
			"false:item-press",
		]);
	});

	it("gives the input the focus back as Enter on a button in an item chooses the item", async () => {
		const { log, find, focused, click, enter, type, shown } = await draw({ isRemovable: true });
		await click("input");
		expect(await focused(() => find("remove Berlin")!.focus())).toBe("remove Berlin");
		expect(await enter()).toBe("input");
		expect(log).toEqual([
			"true:input-press",
			"remove Berlin",
			'"Berlin":item-press',
			"false:item-press",
		]);
		await type("n");
		expect(shown()).toBe("Berlinn");
	});

	it("gives the input the focus back as Escape on a button in an item closes the list", async () => {
		const { log, find, focused, click, escape } = await draw({ isRemovable: true });
		await click("input");
		await focused(() => find("remove Berlin")!.focus());
		expect(await escape()).toBe("input");
		expect(log).toEqual(["true:input-press", "false:escape-key"]);
	});

	it("leaves the focus where a click outside took it", async () => {
		const { find, focused, click, isShown } = await draw({ isRemovable: true });
		await click("input");
		await focused(() => find("remove Berlin")!.focus());
		expect(await focused(() => find("submit")!.focus())).toBe("submit");
		expect(isShown("popup")).toBe(false);
	});

	it("lists what is typed, whatever its case and accents, and takes one on Enter", async () => {
		const { log, find, type, listed, arrow, enter, shown } = await draw();
		find("input")!.focus();
		await type("sao");
		expect(listed()).toEqual(["São Paulo"]);
		expect(await arrow("down")).toBe("input");
		await enter();
		expect(log).toEqual(["true:input-change", '"São Paulo":item-press', "false:item-press"]);
		expect(shown()).toBe("São Paulo");
	});

	it("says that nothing is found", async () => {
		const { find, type, listed, frame } = await draw();
		find("input")!.focus();
		await type("zz");
		expect(listed()).toEqual([]);
		expect(await frame()).toMatch(/No.city/);
	});

	it("moves its highlight with the arrows, past a disabled item without taking it", async () => {
		const { log, find, arrow, enter } = await draw();
		find("input")!.focus();
		await arrow("down");
		await arrow("down");
		await enter();
		expect(log).toEqual(["true:list-navigation"]);
		await arrow("down");
		await enter();
		expect(log.slice(1)).toEqual(['"Berlin":item-press', "false:item-press"]);
	});

	it("moves the caret with Home and End, not the highlight", async () => {
		const { find, type, focused, keys } = await draw();
		const input = find("input") as InputRenderable;
		input.focus();
		await type("bo");
		await focused(() => keys.pressKey("HOME"));
		expect(input.cursorOffset).toBe(0);
		await focused(() => keys.pressKey("END"));
		expect(input.cursorOffset).toBe(2);
	});

	it("puts the value's name back when it closes on another text", async () => {
		const { find, keys, focused, type, click, shown, isShown } = await draw({
			defaultValue: "Berlin",
		});
		await click("input");
		await focused(() => keys.pressKey("END"));
		await type("x");
		expect(shown()).toBe("Berlinx");
		await focused(() => keys.pressTab());
		expect(isShown("popup")).toBe(false);
		expect(shown()).toBe("Berlin");
		expect(find("input")!.focused).toBe(false);
	});

	it("closes on Escape, and empties its value on the next", async () => {
		const { log, click, escape, shown } = await draw({ defaultValue: "Berlin" });
		await click("input");
		expect(await escape()).toBe("input");
		expect(log).toEqual(["true:input-press", "false:escape-key"]);
		await escape();
		expect(log.at(-1)).toBe("null:escape-key");
		expect(shown()).toBe("");
	});

	it("empties its value with its clear button, and the input takes focus", async () => {
		const { log, click, find, frame } = await draw({ defaultValue: "Berlin" });
		expect(await click("clear")).toBe("input");
		expect(log).toEqual(["null:clear-press"]);
		await frame();
		expect(find("clear")).toBeUndefined();
	});

	it("shows the text its owner keeps when it refuses an edit", async () => {
		const { find, type, shown } = await draw({
			defaultInputValue: "Ber",
			onInputValueChange: (_: string, details: { cancel(): void }) => details.cancel(),
		});
		find("input")!.focus();
		await type("l");
		expect(shown()).toBe("Ber");
	});

	it("takes several with `multiple`, and stays open", async () => {
		const { log, click } = await draw({ multiple: true });
		await click("input");
		await click("Ankara");
		await click("Berlin");
		expect(log.slice(1)).toEqual(['["Ankara"]:item-press', '["Ankara","Berlin"]:item-press']);
	});

	it.each([
		{ name: "read-only", props: { readOnly: true } },
		{ name: "disabled", props: { disabled: true } },
	])("takes nothing while it is $name", async ({ props }) => {
		const { log, click, enter } = await draw(props);
		await click("input");
		await click("trigger");
		await enter();
		expect(log.filter((entry) => entry.startsWith('"'))).toEqual([]);
	});

	it("tells its field that focus left it, and its form the value", async () => {
		const { log, focused, type, keys, textOf, click, shown, find } = await draw({ required: true });
		await click("submit");
		expect(textOf("error")).toBe("Pick a city");
		// The form puts focus on the input that keeps it from submitting.
		expect(await focused()).toBe("input");
		expect(textOf("state")).toBe("focused");
		await type("berlin");
		await click("Berlin");
		await focused(() => keys.pressTab());
		expect(textOf("state")).toBe("touched dirty");
		expect(find("error")).toBeUndefined();
		await click("submit");
		expect(log.at(-1)).toBe('submit:{"city":"Berlin"}');
		await click("reset");
		expect(shown()).toBe("");
	});

	it("submits its form on Enter with its list closed", async () => {
		const { log, find, enter } = await draw({ defaultValue: "Berlin" });
		find("input")!.focus();
		await enter();
		expect(log).toEqual(['submit:{"city":"Berlin"}']);
	});
});

describe("Combobox.Trigger", () => {
	it("opens and closes the popup of an input beside it, which takes focus", async () => {
		const { log, click } = await draw();
		expect(await click("trigger")).toBe("input");
		expect(await click("trigger")).toBe("input");
		expect(log).toEqual(["true:trigger-press", "false:trigger-press"]);
	});

	it("opens a popup with the input in it, and has focus again after", async () => {
		const { log, find, enter, type, arrow, textOf, focused, shown } = await draw({
			isInside: true,
		});
		await focused(() => find("trigger")!.focus());
		expect(await enter()).toBe("input");
		await type("bo");
		await arrow("down");
		expect(await enter()).toBe("trigger");
		expect(log).toEqual(["true:trigger-press", '"Bologna":item-press', "false:item-press"]);
		expect(textOf("value")).toBe("Bologna");
		// The next time the input is empty.
		await enter();
		expect(shown()).toBe("");
	});

	it("takes an item by its name typed on it while it is closed", async () => {
		const { log, find, focused, type } = await draw({ isInside: true });
		await focused(() => find("trigger")!.focus());
		await type("ber");
		expect(log.at(-1)).toBe('"Berlin":none');
	});
});
