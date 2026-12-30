import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	active,
	byId,
	deleteLast,
	drawDesktop,
	drawPhone,
	enter,
	field,
	paste,
	shown,
	slots,
	type,
	value,
	type CodePageProps,
} from "../../kit/kit-otp-field.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

describe("Typing a code", () => {
	it("fills a slot with each character, and goes back", async () => {
		const { log } = await drawPhone();
		await type("12");
		expect(shown()).toBe("12__");
		await deleteLast();
		expect(shown()).toBe("1___");
		await deleteLast();
		expect(value()).toBe("none");
		expect(log).toEqual(["1 input-change", "12 input-change", "1 input-clear", "none input-clear"]);
	});

	it("tells once that it is complete, and again only after it was not", async () => {
		const { log } = await drawPhone({ value: "123" });
		await type("4");
		expect(log).toEqual(["1234 input-change", "complete 1234 input-change"]);
		await deleteLast();
		log.length = 0;
		await type("5");
		expect(log).toEqual(["1235 input-change", "complete 1235 input-change"]);
	});

	it("takes no other characters and none past its end, and tells of them", async () => {
		const { log } = await drawPhone();
		await type("1a");
		expect([shown(), field().text]).toEqual(["1___", "1"]);
		await type("2345");
		expect([shown(), field().text]).toEqual(["1234", "1234"]);
		expect(log.filter((entry) => entry.startsWith("invalid"))).toEqual([
			"invalid 1a input-change",
			"invalid 12345 input-change",
		]);
	});

	it.each([
		{ props: { validationType: "alpha" as const }, typed: "a1B-", shows: "aB__" },
		{ props: { validationType: "alphanumeric" as const }, typed: "a1-B", shows: "a1B_" },
		{ props: { validationType: "none" as const }, typed: "a-1", shows: "a-1_" },
		{
			props: {
				validationType: "alphanumeric" as const,
				normalizeValue: (text: string) => text.toUpperCase(),
			},
			typed: "ab1",
			shows: "AB1_",
		},
		{
			props: { normalizeValue: (text: string) => text.replaceAll("١", "1") },
			typed: "١2",
			shows: "12__",
		},
	] satisfies { props: CodePageProps; typed: string; shows: string }[])(
		"shows $typed as $shows",
		async ({ props, typed, shows }) => {
			await drawPhone(props);
			await type(typed);
			expect(shown()).toBe(shows);
			expect(field().text).toBe(shows.replaceAll("_", ""));
		},
	);

	it("shows the old code again where the app takes no change", async () => {
		await drawPhone({ value: "1", onValueChange: (_, details) => details.cancel() });
		await type("2");
		expect([shown(), field().text]).toEqual(["1___", "1"]);
	});

	it("is only told of where the app doesn't store it", async () => {
		const { log, rerender } = await drawPhone({ value: "123", isRefused: true });
		await type("4");
		expect(shown()).toBe("123_");
		expect(log).toEqual(["1234 input-change"]);
		await rerender({ value: "1234" });
		expect(log.at(-1)).toBe("complete 1234 input-change");
	});

	it("does nothing while it is read-only", async () => {
		const { log } = await drawPhone({ value: "1", readOnly: true });
		await enter("12");
		expect([shown(), field().text]).toEqual(["1___", "1"]);
		expect(log).toEqual([]);
	});
});

describe("Pasting a code", () => {
	it("fills the slots at once, without its spaces, and tells of a paste", async () => {
		const { log } = await drawPhone();
		await paste(" 12 34 ");
		expect(shown()).toBe("1234");
		expect(field().text).toBe("1234");
		expect(log).toEqual(["1234 input-paste", "complete 1234 input-paste"]);
	});

	it("goes on after what is typed, and stops at the end", async () => {
		const { log } = await drawPhone({ value: "12" });
		await paste("345");
		expect(shown()).toBe("1234");
		expect(log[0]).toBe("invalid 12345 input-paste");
	});

	it("puts a whole code in place of the old one, also the same", async () => {
		const { log } = await drawPhone({ value: "1111" });
		await paste("2345");
		expect(shown()).toBe("2345");
		expect(log).toEqual(["2345 input-paste", "complete 2345 input-paste"]);
		log.length = 0;
		await paste("2345");
		expect(field().text).toBe("2345");
		expect(log).toEqual(["complete 2345 input-paste"]);
	});

	it("leaves the code as it was for a text without a digit", async () => {
		const { log } = await drawPhone({ value: "12" });
		await paste("code");
		expect(field().text).toBe("12");
		expect(log).toEqual(["invalid 12code input-paste"]);
	});

	it("takes a code that the keyboard offers, which Lynx tells of as typed", async () => {
		const { log } = await drawPhone({ value: "9" });
		await enter("91234");
		expect(shown()).toBe("1234");
		expect(log).toEqual(["1234 input-change", "complete 1234 input-change"]);
	});
});

describe("The caret of a code", () => {
	it("is in the slot that takes the next character, while the field is in use", async () => {
		const { phone } = await drawPhone({ value: "1" });
		expect(active()).toBe(-1);
		await phone.tap(field());
		expect(active()).toBe(1);
		await type("23");
		expect(active()).toBe(3);
		await type("4");
		expect(active()).toBe(3);
		await deleteLast();
		expect(active()).toBe(3);
		await phone.tap(byId("page"));
		await later();
		expect(active()).toBe(-1);
	});

	it("goes to the first slot once the app clears a wrong code, and typing goes on", async () => {
		const { phone, rerender } = await drawPhone({ value: "123" });
		await phone.tap(field());
		await type("4");
		await rerender({ value: "" });
		expect(active()).toBe(0);
		expect(phone.keyboard).toBe("input");
		await type("5");
		expect(shown()).toBe("5___");
	});

	it("stays after the last character, wherever the user taps", async () => {
		await drawPhone({ value: "123" });
		const selected = vi.fn();
		hostApp.answer("setSelectionRange", (params) => void selected(params));
		await fireEvent(field(), "selection", { selectionStart: 1, selectionEnd: 1 });
		await fireEvent(field(), "selection", { selectionStart: 3, selectionEnd: 3 });
		// A phone may tell of the caret before the character it is after.
		await fireEvent(field(), "selection", { selectionStart: 4, selectionEnd: 4 });
		// The caret Lynx tells of next is where it was put, and needs nothing.
		expect(selected).toHaveBeenCalledExactlyOnceWith({ selectionStart: 3, selectionEnd: 3 });
	});

	it("follows the keys of a desktop", async () => {
		const { desktop } = await drawDesktop();
		await desktop.type("12");
		await later();
		expect(shown()).toBe("12__");
		expect(active()).toBe(2);
	});
});

describe("The keyboard a code asks for, and its slots", () => {
	it.each([
		{ validationType: undefined, keyboard: "number" },
		{ validationType: "alpha" as const, keyboard: "text" },
		{ validationType: "alphanumeric" as const, keyboard: "text" },
		{ validationType: "none" as const, keyboard: "text" },
	])("has the keys for $validationType: $keyboard", async ({ validationType, keyboard }) => {
		await drawPhone({ validationType }, "iOS");
		expect(field().attribute("type")).toBe(keyboard);
		expect(field().attribute("ios-auto-correct")).toBe(false);
	});

	it("shows bullets in place of the characters with mask", async () => {
		await drawPhone({ value: "12", mask: true });
		expect(shown()).toBe("••__");
	});

	it("draws the slots as the app does, with what each holds", async () => {
		const { phone } = await drawPhone({ value: "12", hasOwnSlots: true });
		await phone.tap(field());
		expect(slots().map((slot) => slot.text)).toEqual(["0:1", "1:2", "2:?|", "3:?"]);
	});

	it("says in each slot whether it is filled and whether the code is complete", async () => {
		await drawPhone({ value: "123" });
		const having = (name: string) =>
			slots().filter((slot) => String(slot.attribute("class")).split(" ").includes(name)).length;
		expect([having("ui-filled"), having("ui-complete")]).toEqual([3, 0]);
		await type("4");
		expect([having("ui-filled"), having("ui-complete")]).toEqual([4, 4]);
	});
});
