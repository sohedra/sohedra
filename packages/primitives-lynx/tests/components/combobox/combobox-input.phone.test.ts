import { fireEvent, hostApp, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	chips,
	confirm,
	drawPhone,
	highlighted,
	isShown,
	items,
	tap,
	type,
	typed,
} from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { CITIES } from "./fixtures/app-combobox.svelte";

holdTimers();

const compose = (value: string, isComposing: boolean) =>
	fireEvent(byId("input"), "input", { value, isComposing });

describe("A text that an iPhone's keyboard composes", () => {
	it("filters only once it is there, though it is taken over as it was", async () => {
		await drawPhone({}, "iOS");
		await compose("be", true);
		expect(items()).toEqual(CITIES);
		await compose("be", false);
		expect(items()).toEqual(["Berlin"]);
	});

	it("takes the highlight away", async () => {
		await drawPhone({ defaultValue: "Berlin" }, "iOS");
		await tap("input");
		expect(highlighted()).toEqual(["Berlin"]);
		await compose("b", true);
		expect(highlighted()).toEqual([]);
	});

	it("opens the list, and is left alone as that opens", async () => {
		const { log } = await drawPhone({}, "iOS");
		const written = vi.fn();
		hostApp.answer("setValue", written);
		await compose("b", true);
		await later();
		expect([log[0], items()]).toEqual(["open input-change", CITIES]);
		expect(written).not.toHaveBeenCalled();
	});

	it("goes once an item is taken in the middle of it", async () => {
		await drawPhone({}, "iOS");
		const written: unknown[] = [];
		hostApp.answer("setValue", (params) => void written.push(params));
		await compose("be", true);
		await tap("Berlin");
		await later();
		expect(written).toContainEqual({ value: "Berlin" });
	});

	it("goes as the list closes on it, with the text before it back", async () => {
		await drawPhone({ defaultValue: "Berlin" }, "iOS");
		const written: unknown[] = [];
		hostApp.answer("setValue", (params) => void written.push(params));
		await compose("Berlinx", true);
		await tap("save");
		await later();
		expect(written.at(-1)).toEqual({ value: "Berlin" });
	});

	it("closes the list once it is empty with `openOnInputClick` off", async () => {
		const { log } = await drawPhone({ openOnInputClick: false }, "iOS");
		await compose("b", true);
		await compose("", true);
		await later();
		expect([isShown("popup"), log.at(-2)]).toEqual([false, "close input-clear"]);
	});
});

describe("Typing in the input on a phone", () => {
	it("filters at once on Android, whose keyboard composes all typing", async () => {
		await drawPhone();
		await compose("be", true);
		expect(items()).toEqual(["Berlin"]);
	});

	it("shows the text the app keeps when it refuses an edit", async () => {
		await drawPhone({
			defaultInputValue: "Ber",
			onInputValueChange: (_text, details) => details.cancel(),
		});
		await type("Berl");
		await later();
		expect([typed(), isShown("popup")]).toEqual(["Ber", false]);
	});

	it("tells the app of each text, why it changed, and what cleared it", async () => {
		const told: string[] = [];
		await drawPhone({
			onInputValueChange: (text, { reason }) => void told.push(`${text} ${reason}`),
		});
		await type("be");
		await tap("Berlin");
		await later();
		await tap("clear");
		expect(told.slice(0, 3)).toEqual(["b input-change", "be input-change", "Berlin item-press"]);
		expect(told.at(-1)).toBe(" clear-press");
	});

	it("isn't asked for a text the keyboard repeats", async () => {
		const onInputValueChange = vi.fn();
		await drawPhone({ defaultValue: "Berlin", onInputValueChange });
		await compose("Berlin", false);
		expect(onInputValueChange).not.toHaveBeenCalled();
	});

	it("takes a text longer than the platform's own limit", async () => {
		await drawPhone();
		const long = "b".repeat(200);
		await userEvent.type(byId("input"), long);
		expect(typed()).toBe(long);
		// Lynx's own limit is 140 characters, which this overrides.
		expect(Number(byId("input").attribute("maxlength"))).toBeGreaterThan(long.length);
	});
});

describe("The keyboard's confirm key", () => {
	it("takes the highlighted item, once", async () => {
		const { log } = await drawPhone({ autoHighlight: true });
		await type("bo");
		await later();
		await confirm();
		await later();
		expect(log).toEqual([
			"open input-change",
			"opened",
			'"Bologna" item-press',
			"close item-press",
			"closed",
		]);
	});

	it("closes the list without a highlight", async () => {
		const { log } = await drawPhone();
		await type("bo");
		await later();
		await confirm();
		await later();
		expect([log.slice(-2), typed()]).toEqual([["close none", "closed"], ""]);
	});

	it("says `done` outside a form", async () => {
		await drawPhone();
		expect(byId("input").attribute("confirm-type")).toBe("done");
	});

	it("does nothing while the list is closed", async () => {
		const { log } = await drawPhone({ multiple: true, defaultValue: ["Berlin"] });
		await confirm();
		expect([log, chips()]).toEqual([[], ["Berlin"]]);
	});
});

describe("The keyboard on a phone", () => {
	it("stays while the user takes items, clears and scrolls", async () => {
		const { phone } = await drawPhone({ multiple: true });
		await phone.tap(byId("input"));
		for (const part of ["Berlin", "Athens", "status", "drop Berlin", "clear", "trigger"]) {
			await phone.tap(byId(part));
			expect([part, phone.keyboard]).toEqual([part, "input"]);
		}
	});

	it("stays closed as a popup with the input in it opens, whose text the reader goes to", async () => {
		const { phone } = await drawPhone({ isInside: true });
		await phone.tap(byId("trigger"));
		await later();
		expect([phone.keyboard, phone.moves]).toEqual([null, ["reader:text"]]);
		await phone.tap(byId("input"));
		expect(phone.keyboard).toBe("input");
		await phone.tap(byId("Berlin"));
		await later();
		expect(phone.moves.at(-1)).toBe("reader:trigger");
	});

	it("opens for no button beside the input", async () => {
		const { phone } = await drawPhone({ multiple: true, defaultValue: ["Berlin", "Athens"] });
		await phone.tap(byId("drop Berlin"));
		await phone.tap(byId("clear"));
		expect([chips(), phone.keyboard]).toEqual([[], null]);
	});
});
