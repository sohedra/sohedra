import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	drawDesktop,
	drawPhone,
	fieldState,
	isShown,
	tap,
	type,
	typed,
} from "../../kit/kit-autocomplete.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const submits = (log: readonly string[]) => log.filter((entry) => entry.startsWith("submit"));

describe("Autocomplete in a form", () => {
	it("gives its text, whether an item has it or not", async () => {
		const { log } = await drawPhone();
		await type("own");
		await tap("submit");
		await type("fix");
		await tap("submit");
		expect(submits(log)).toEqual(['submit {"tag":"own"}', 'submit {"tag":"fix"}']);
	});

	it("gives the text it shows, an item that completes it too", async () => {
		const { log, desktop } = await drawDesktop({ mode: "both" });
		await desktop.type("f");
		await desktop.press("ArrowDown");
		expect(typed()).toBe("feature");
		await tap("submit");
		expect(submits(log)).toEqual(['submit {"tag":"feature"}']);
	});

	it("holds the form back while a text is required, and leads to the input", async () => {
		const { log, phone } = await drawPhone({ required: true });
		await phone.tap(byId("submit"));
		expect([submits(log), phone.keyboard, fieldState().includes("invalid")]).toEqual([
			[],
			"input",
			true,
		]);
		await type("own");
		await phone.tap(byId("submit"));
		expect(submits(log)).toEqual(['submit {"tag":"own"}']);
	});

	it("says that its field is dirty and filled by its text", async () => {
		await drawPhone({ defaultValue: "a" });
		expect(fieldState()).toBe("filled");
		await fireEvent(byId("input"), "input", { value: "" });
		expect(fieldState()).toBe("dirty");
		await fireEvent(byId("input"), "input", { value: "a" });
		expect(fieldState()).toBe("filled");
	});

	it("is in use while its input has the keyboard, and checked once with `onBlur`", async () => {
		const validate = vi.fn((tag: unknown) => (tag === "f" ? "Too short" : null));
		const { phone } = await drawPhone({ field: { validationMode: "onBlur", validate } });
		await phone.tap(byId("input"));
		await fireEvent(byId("input"), "input", { value: "f" });
		expect([fieldState(), validate.mock.calls.length]).toEqual(["dirty filled focused", 0]);
		await phone.tap(byId("page"));
		await later();
		expect([fieldState(), byId("error").text]).toEqual([
			"touched dirty filled invalid",
			"Too short",
		]);
		expect(validate).toHaveBeenCalledTimes(1);
	});

	it("checks its text as that changes with `onChange`", async () => {
		await drawPhone({
			field: {
				validationMode: "onChange",
				validate: (tag) => (String(tag).includes(" ") ? "One word" : null),
			},
		});
		await fireEvent(byId("input"), "input", { value: "two words" });
		await later();
		expect(byId("error").text).toBe("One word");
		await fireEvent(byId("input"), "input", { value: "two" });
		await later();
		expect(isShown("error")).toBe(false);
	});

	it("goes back to its default text with the form, without telling of it", async () => {
		const { log } = await drawPhone({ defaultValue: "docs" });
		await type("docs and more");
		log.length = 0;
		await tap("reset");
		await later();
		expect([typed(), submits(log), log.filter((entry) => entry.startsWith('"'))]).toEqual([
			"docs",
			[],
			[],
		]);
	});
});

describe("Autocomplete with `submitOnItemClick`", () => {
	it("submits its form with the item tapped, or taken with Enter, once", async () => {
		const { log, unmount } = await drawPhone({ submitOnItemClick: true, defaultOpen: true });
		await tap("docs");
		await later();
		expect(submits(log)).toEqual(['submit {"tag":"docs"}']);
		unmount();
		const { log: other, desktop } = await drawDesktop({ submitOnItemClick: true });
		await desktop.type("fi");
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await later();
		expect(submits(other)).toEqual(['submit {"tag":"fix"}']);
	});

	it("submits it from a popup with the input in it too", async () => {
		const { log } = await drawPhone({ submitOnItemClick: true, isInside: true });
		await tap("trigger");
		await tap("docs");
		await later();
		expect(submits(log)).toEqual(['submit {"tag":"docs"}']);
	});

	it("submits nothing without it as an item is taken, and with Enter on a text", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.type("fi");
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await later();
		expect(submits(log)).toEqual([]);
		await desktop.press("Enter");
		expect(submits(log)).toEqual(['submit {"tag":"fix"}']);
	});
});
