import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	items,
	tap,
	typed,
} from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { CITIES } from "./fixtures/app-combobox.svelte";

holdTimers();

describe("Combobox that is off", () => {
	it("opens for no tap on any of its parts, and says that it is off", async () => {
		const { log, phone } = await drawPhone({ disabled: true, defaultValue: "Berlin" });
		for (const part of ["input", "group", "trigger", "clear", "label"]) {
			await tap(part);
		}
		await later();
		expect([log, phone.moves, isShown("popup")]).toEqual([[], [], false]);
		for (const part of ["input", "group", "trigger", "clear"]) {
			expect(classesOf(part)).toContain("ui-disabled");
		}
		expect(byId("input").attribute("disabled")).toBe(true);
	});

	it("takes nothing from its open list, whose items are all off", async () => {
		const { log } = await drawPhone({ disabled: true, defaultOpen: true });
		await tap("Berlin");
		await later();
		expect(log).toEqual(["opened"]);
		expect(classesOf("Berlin")).toContain("ui-disabled");
	});

	it("works again once the app turns it on", async () => {
		const { rerender } = await drawPhone({ disabled: true });
		await rerender({ disabled: false });
		await tap("input");
		await tap("Berlin");
		await later();
		expect(typed()).toBe("Berlin");
	});
});

describe("Combobox that is read-only", () => {
	it("opens and shows its items, of which none is taken", async () => {
		const { log } = await drawPhone({ readOnly: true, defaultValue: "Berlin" });
		await tap("input");
		await tap("Athens");
		await later();
		expect([items(), typed(), log]).toEqual([CITIES, "Berlin", ["open input-press", "opened"]]);
	});

	it("takes no text: its field says so", async () => {
		await drawPhone({ readOnly: true });
		expect(byId("input").attribute("readonly")).toBe(true);
	});

	it("moves with the keys, but takes nothing with Enter and Space", async () => {
		const { log, desktop } = await drawDesktop({ readOnly: true });
		await desktop.press("ArrowDown");
		await later();
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Athens"]);
		log.length = 0;
		await desktop.press("Enter");
		await desktop.press(" ");
		await desktop.press("Backspace");
		await later();
		expect([log, isShown("popup")]).toEqual([[], true]);
	});

	it("opens and closes with its trigger", async () => {
		const { log } = await drawPhone({ readOnly: true, isInside: true });
		await tap("trigger");
		await tap("trigger");
		await later();
		expect(log).toEqual(["open trigger-press", "opened", "close trigger-press", "closed"]);
	});
});
