// Select.Input in the terminal: it has focus while the popup is open, filters by what is typed, and its keys
// work on the list.
import type { InputRenderable } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import SelectFilterDemo from "./fixtures/select-filter-demo.svelte";

const NAMES = ["Apple", "Banana", "Açaí", "Beet", "Carrot"];

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(SelectFilterDemo, { log, ...props });
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	const find = (id: string) => renderer.root.findDescendantById(id);
	const press = async (run: () => void) => {
		run();
		await frame();
		await frame();
		return renderer.currentFocusedRenderable?.id ?? null;
	};
	const isShown = (id: string) =>
		find(id)?.visible === true && find("positioner")?.visible === true;
	return {
		log,
		keys,
		press,
		find,
		isShown,
		listed: () => NAMES.filter(isShown),
		shown: () => (find("input") as InputRenderable).value,
		textOf: (id: string) => (find(id) as unknown as { plainText: string }).plainText,
		openByKey: async () => {
			await press(() => find("trigger")!.focus());
			return press(() => keys.pressEnter());
		},
		enter: () => press(() => keys.pressEnter()),
		arrow: (to: "up" | "down") => press(() => keys.pressArrow(to)),
		type: (text: string) =>
			press(() => {
				for (const key of text) keys.pressKey(key);
			}),
		click: async (id: string) => {
			const { x, y } = find(id)!;
			await mouse.click(x, y);
			return press(() => {});
		},
	};
}

describe("Select.Input", () => {
	it("has focus as the popup opens, lists what is typed, and takes one on Enter", async () => {
		const { log, openByKey, type, listed, arrow, enter, textOf } = await draw();
		expect(await openByKey()).toBe("input");
		await type("ac");
		expect(listed()).toEqual(["Açaí"]);
		expect(await arrow("down")).toBe("input");
		expect(await enter()).toBe("trigger");
		expect(log.filter((entry) => !entry.includes("input-change"))).toEqual([
			"true:trigger-press",
			'"Açaí":item-press',
			"false:item-press",
			'"":popup-close',
		]);
		expect(textOf("value")).toBe("Açaí");
	});

	it("keeps focus while the mouse picks and presses beside an item", async () => {
		const { log, click } = await draw();
		expect(await click("trigger")).toBe("input");
		expect(await click("list")).toBe("input");
		await click("Banana");
		expect(log).toContain('"Banana":item-press');
	});

	it("hides a group it left no items in, and says that nothing is found", async () => {
		const { openByKey, type, isShown } = await draw();
		await openByKey();
		await type("beet");
		expect([isShown("Fruit"), isShown("Vegetables")]).toEqual([false, true]);
		await type("x");
		expect(isShown("empty")).toBe(true);
	});

	it("finds an item by its text that mounts while there is a query", async () => {
		const { openByKey, listed, type } = await draw({ provider: { defaultValue: "ba" } });
		await openByKey();
		expect(listed()).toEqual(["Banana"]);
		const later = await draw({ found: ["Crab"] });
		await later.openByKey();
		await later.type("cra");
		await later.press(() => {});
		expect(later.isShown("Crab")).toBe(true);
		await type("x");
		expect(listed()).toEqual([]);
	});

	it.each([true, false])("covers nothing with an empty list, isInRow=%s", async (isInRow) => {
		const { openByKey, type, find, click, shown } = await draw({ isInRow });
		await openByKey();
		await type("zz");
		const rows = ["input", "clear", "empty"].map((id) => [find(id)!.y, find(id)!.height]);
		const [[top]] = rows as [[number]];
		const beside = isInRow ? 0 : 1;
		expect(rows).toEqual([
			[top, 1],
			[top + beside, 1],
			[top + beside + 1, 1],
		]);
		await click("clear");
		expect(shown()).toBe("");
	});

	it("keeps focus when its close is canceled", async () => {
		const { openByKey, press, keys } = await draw({
			onOpenChange: (_: boolean, details: { reason: string; cancel(): void }) => {
				if (details.reason === "focus-out") details.cancel();
			},
		});
		await openByKey();
		expect(await press(() => keys.pressTab({ shift: true }))).toBe("input");
	});

	it("types a space in a text, and presses the highlighted item with one otherwise", async () => {
		const { log, openByKey, type, shown } = await draw();
		await openByKey();
		await type("a b");
		expect(shown()).toBe("a b");
		expect(log.filter((entry) => entry.includes("item-press"))).toEqual([]);
		const other = await draw();
		await other.openByKey();
		await other.arrow("down");
		await other.type(" ");
		expect(other.log).toContain('"Banana":item-press');
	});

	it("submits no form with nothing highlighted", async () => {
		const { log, openByKey, type, enter } = await draw();
		await openByKey();
		await type("zz");
		await enter();
		expect(log).not.toContain("submit");
	});

	it("closes with Shift+Tab, back to the trigger", async () => {
		const { log, openByKey, press, keys } = await draw();
		await openByKey();
		expect(await press(() => keys.pressTab({ shift: true }))).toBe("trigger");
		expect(log.at(-1)).toBe("false:focus-out");
	});

	it("opens on the selected item, and highlights the first match with `autoHighlight`", async () => {
		const { log, openByKey, enter, type } = await draw({
			defaultValue: "Beet",
			provider: { autoHighlight: true },
		});
		await openByKey();
		await enter();
		expect(log).toContain('"Beet":item-press');
		await openByKey();
		await type("carr");
		await enter();
		expect(log).toContain('"Carrot":item-press');
	});
});

describe("Select.Clear", () => {
	it("empties the text, not the value, and the input has focus", async () => {
		const { openByKey, type, click, listed, shown, isShown, textOf } = await draw({
			defaultValue: "Beet",
		});
		await openByKey();
		expect(isShown("clear")).toBe(false);
		await type("ba");
		expect(await click("clear")).toBe("input");
		expect(shown()).toBe("");
		expect(listed()).toEqual(NAMES);
		expect(textOf("value")).toBe("Beet");
	});
});
