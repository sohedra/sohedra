import type { InputRenderable } from "@opentui/core";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawScreen, type KeyName } from "../../kit/kit-screen.svelte.js";
import ComboboxGrid from "./fixtures/combobox-grid.svelte";

/** The numbers in rows, opened with focus on the input: `at` is the highlighted one. */
async function drawOpen(props: ComponentProps<typeof ComboboxGrid> = {}) {
	const grid = await drawScreen(ComboboxGrid, props);
	await grid.focus("input");
	await grid.press("Down");
	return {
		...grid,
		at: () => /\[(\d)\]/.exec(grid.linesOf("list")?.join(" ") ?? "")?.[1] ?? null,
		through: async (...keys: KeyName[]) => {
			for (const key of keys) {
				await grid.press(key);
			}
		},
	};
}

describe("Combobox.Row", () => {
	it("puts its items beside each other, which the arrows go through, and from row to row", async () => {
		const { log, linesOf, at, through } = await drawOpen();
		expect(linesOf("row 1")).toEqual(["4 5 6"]);
		expect(at()).toBe("1");
		await through("Right", "Down");
		expect(at()).toBe("5");
		await through("Right", "Up");
		expect(at()).toBe("3");
		await through("Right");
		expect(at()).toBe("4");
		await through("Left", "Enter");
		expect(log).toEqual(["3"]);
	});

	it("goes on in a shorter row from a longer one, and back", async () => {
		const { at, through } = await drawOpen({ rows: [["1", "2", "3"], ["4"], ["5", "6", "7"]] });
		await through("Right", "Right", "Down");
		expect(at()).toBe("4");
		await through("Down");
		expect(at()).toBe("5");
	});

	it("mirrors the left and right arrows right to left", async () => {
		const { at, through } = await drawOpen({ direction: "rtl" });
		await through("Left");
		expect(at()).toBe("2");
		await through("Right");
		expect(at()).toBe("1");
	});

	it("leaves the left and right arrows to the text while nothing is highlighted", async () => {
		const { find, type, press, at } = await drawOpen();
		await type("12");
		expect(at()).toBeNull();
		await press("Left");
		expect((find("input") as InputRenderable).cursorOffset).toBe(1);
		expect(at()).toBeNull();
	});

	it("keeps the caret where it is while the left and right arrows move the highlight", async () => {
		const { find, type, press, at } = await drawOpen();
		await type("1");
		await press("Down");
		expect(at()).toBe("1");
		await press("Left");
		expect((find("input") as InputRenderable).cursorOffset).toBe(1);
	});

	it("has its items chosen by a click", async () => {
		const { log, click, linesOf } = await drawOpen();
		await click("item 6", 0);
		expect(log).toEqual(["6"]);
		expect(linesOf("popup")).toBeNull();
	});
});
