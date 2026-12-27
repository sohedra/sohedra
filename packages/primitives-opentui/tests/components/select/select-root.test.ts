// Select in the terminal: the mouse and the keys open it and choose, and its field and form get the value.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import SelectDemo from "./fixtures/select-demo.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(SelectDemo, { log, ...props });
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	const find = (id: string) => renderer.root.findDescendantById(id);
	const focused = async (press?: () => void) => {
		press?.();
		await frame();
		await frame();
		return renderer.currentFocusedRenderable?.id ?? null;
	};
	return {
		log,
		keys,
		find,
		frame,
		focused,
		enter: () => focused(() => keys.pressEnter()),
		arrow: (to: "up" | "down") => focused(() => keys.pressArrow(to)),
		type: (key: string) => focused(() => keys.pressKey(key)),
		click: async (id: string) => {
			const { x, y } = find(id)!;
			await mouse.click(x, y);
			return focused();
		},
		textOf: (id: string) => (find(id) as unknown as { plainText: string }).plainText,
		isShown: (id: string) => find(id)?.visible === true && find("positioner")?.visible === true,
	};
}

describe("Select.Root", () => {
	it("opens on a click, takes the item clicked and closes", async () => {
		const { log, click, textOf, isShown } = await draw();
		expect(textOf("value")).toBe("Pick one");
		await click("trigger");
		expect(await click("banana")).toBe("trigger");
		expect(log).toEqual(["true:trigger-press", '"banana":item-press', "false:item-press"]);
		expect(textOf("value")).toBe("Banana");
		expect(isShown("popup")).toBe(false);
	});

	it("opens on the selected item, moves with the arrows, and takes one on Enter", async () => {
		const { log, find, enter, arrow } = await draw({ defaultValue: "banana" });
		find("trigger")!.focus();
		expect(await enter()).toBe("banana");
		expect(await arrow("down")).toBe("cherry");
		// A disabled item isn't taken.
		await enter();
		expect(await arrow("down")).toBe("date");
		await enter();
		expect(log).toEqual(["true:trigger-press", '"date":item-press', "false:item-press"]);
	});

	it("opens on an arrow on its trigger", async () => {
		const { log, find, arrow } = await draw();
		find("trigger")!.focus();
		expect(await arrow("down")).toBe("apple");
		expect(log).toEqual(["true:list-navigation"]);
	});

	it("takes an item by its name typed on the closed trigger", async () => {
		const { log, find, focused, type } = await draw();
		find("trigger")!.focus();
		await focused();
		// The items are there a task after the trigger has focus.
		await wait(5);
		await focused();
		expect(await type("b")).toBe("trigger");
		expect(log).toEqual(['"banana":none']);
	});

	it("moves to an item by its name typed in the open popup", async () => {
		const { find, enter, type } = await draw();
		find("trigger")!.focus();
		await enter();
		expect(await type("d")).toBe("date");
	});

	it("scrolls a long list to the selected item as it opens", async () => {
		const names = Array.from({ length: 40 }, (_, index) => `Line ${index}`);
		const { find, enter, frame } = await draw({ names, defaultValue: "line 30" });
		find("trigger")!.focus();
		expect(await enter()).toBe("line 30");
		expect(await frame()).toContain("Line 30");
	});

	it("takes several with `multiple`, and stays open", async () => {
		const { log, click, isShown } = await draw({ multiple: true, defaultOpen: true });
		await click("apple");
		await click("date");
		expect(log).toEqual(['["apple"]:item-press', '["apple","date"]:item-press']);
		expect(isShown("popup")).toBe(true);
	});

	it("takes nothing while it is read-only", async () => {
		const { log, find, enter } = await draw({ readOnly: true });
		find("trigger")!.focus();
		await enter();
		await enter();
		expect(log).not.toContain('"apple":item-press');
	});

	it("closes on Escape and on a press beside it", async () => {
		const { log, click, keys, focused } = await draw();
		await click("trigger");
		keys.pressEscape();
		await wait(60);
		expect(await focused()).toBe("trigger");
		await click("trigger");
		await click("backdrop");
		expect(log.filter((entry) => entry.startsWith("false"))).toEqual([
			"false:escape-key",
			"false:outside-press",
		]);
	});

	it("tells its field that focus left it, and its form the value", async () => {
		const { log, find, focused, enter, keys, textOf, click, isShown } = await draw({
			required: true,
		});
		await click("submit");
		expect(textOf("error")).toBe("Pick a fruit");
		// The form puts focus on the select that keeps it from submitting.
		expect(await focused()).toBe("trigger");
		await enter();
		expect(textOf("state")).toBe("focused");
		await enter();
		expect(isShown("popup")).toBe(false);
		await focused(() => keys.pressTab());
		expect(textOf("state")).toBe("touched dirty");
		await click("submit");
		expect(log.at(-1)).toBe('submit:{"fruit":"apple"}');
		await click("reset");
		expect(textOf("value")).toBe("Pick one");
		expect(find("error")).toBeUndefined();
	});

	it("says that its field has focus after a press outside, which leaves it on the trigger", async () => {
		const { click, textOf, focused } = await draw();
		await click("trigger");
		await click("backdrop");
		expect(await focused()).toBe("trigger");
		expect(textOf("state")).toBe("focused touched");
	});

	it("takes a Space typed in a name on the closed trigger for a part of it", async () => {
		const { log, find, focused, keys } = await draw({ names: ["New York", "New Zealand"] });
		await focused(() => find("trigger")!.focus());
		await expect.poll(() => find("new zealand")).toBeDefined();
		// All at once: a typed name lasts less than a second, and a busy computer draws slowly.
		await focused(() => {
			for (const key of "new z") keys.pressKey(key);
		});
		expect(log.at(-1)).toBe('"new zealand":none');
		expect(log).not.toContain("true:trigger-press");
		expect(log.filter((entry) => entry.startsWith("true"))).toEqual([]);
	});

	it("leaves no key to an item of the closed popup, with `finalFocus={false}`", async () => {
		const { log, click, arrow, enter, focused, keys } = await draw({ finalFocus: false });
		await click("trigger");
		await arrow("down");
		await focused(() => keys.pressEscape());
		await wait(60);
		log.length = 0;
		await enter();
		expect(log).toEqual([]);
	});

	it("puts focus on the trigger from its label", async () => {
		const { click } = await draw();
		expect(await click("label")).toBe("trigger");
	});
});
