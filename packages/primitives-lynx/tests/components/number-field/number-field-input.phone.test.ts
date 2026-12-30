import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	drawPhone,
	edit,
	leave,
	paste,
	shown,
	type,
	value,
	type NumberPageProps,
} from "../../kit/kit-number-field.js";
import { holdTimers } from "../../kit/kit-time.js";

holdTimers();

describe("Typing in a number field", () => {
	it("is the value at once, a letter at a time, and leaves the text as typed", async () => {
		const { log } = await drawPhone();
		await type("1234.5");
		expect(value()).toBe("1234.5");
		expect(shown()).toBe("1234.5");
		expect(log).toEqual([
			"1 input-change",
			"12 input-change",
			"123 input-change",
			"1234 input-change",
			"1234 input-change",
			"1234.5 input-change",
		]);
	});

	it("goes on in the formatted text", async () => {
		await drawPhone({ value: 1234 });
		expect(shown()).toBe("1,234");
		await type("5");
		expect(value()).toBe("12345");
		await leave();
		expect(shown()).toBe("12,345");
	});

	it("takes back a character that is in no number", async () => {
		const { log } = await drawPhone({ value: 12 });
		await type("x");
		expect(shown()).toBe("12");
		expect(log).toEqual([]);
		await type("3");
		expect(shown()).toBe("123");
	});

	it("is told of only once there is a number: a sign or a point alone is none", async () => {
		const { log } = await drawPhone();
		await type("-.");
		expect(shown()).toBe("-.");
		expect(log).toEqual([]);
		await type("5");
		expect(log).toEqual(["-0.5 input-change"]);
	});

	it("takes no minus while the number can't be below zero, unless it may be out of range", async () => {
		const { rerender } = await drawPhone({ min: 0 });
		await type("-5");
		await leave();
		expect(value()).toBe("0");
		await rerender({ allowOutOfRange: true });
		await edit("-5");
		await leave();
		expect(value()).toBe("-5");
	});

	it("tells of a cleared field, which is no number", async () => {
		const { log } = await drawPhone({ value: 5 });
		await edit("");
		expect(value()).toBe("none");
		expect(log).toEqual(["null input-clear"]);
	});

	it("takes a percent as a part of one", async () => {
		await drawPhone({ value: 0.5, format: { style: "percent" } });
		expect(shown()).toBe("50%");
		await edit("75%");
		expect(value()).toBe("0.75");
		await edit("8");
		expect(value()).toBe("0.08");
	});

	it("shows the old text again where the app takes no change", async () => {
		const { log } = await drawPhone({ value: 5, onValueChange: (_, details) => details.cancel() });
		await type("6");
		expect(value()).toBe("5");
		await leave();
		expect(log.filter((entry) => entry.startsWith("done"))).toEqual([]);
	});
});

describe("Pasting in a number field", () => {
	it("tells of a paste, and takes a number with spaces around it", async () => {
		const { log } = await drawPhone();
		await paste(" 1,234.50 ");
		expect(value()).toBe("1234.5");
		expect(log).toEqual(["1234.5 input-paste"]);
		await leave();
		expect(shown()).toBe("1,234.5");
	});

	it("puts the number into the text that is there", async () => {
		await drawPhone({ value: 12 });
		await paste("1234");
		expect(value()).toBe("1234");
	});

	it("shows the old text again in place of what is no number", async () => {
		const { log } = await drawPhone({ value: 12 });
		await paste("twelve");
		expect(shown()).toBe("12");
		expect(log).toEqual([]);
	});
});

describe("Leaving a number field", () => {
	it("formats the text and tells once of the number", async () => {
		const { log } = await drawPhone();
		await type("1234");
		log.length = 0;
		await leave();
		expect(shown()).toBe("1,234");
		expect(log).toEqual(["done 1234 input-blur"]);
	});

	it.each([
		{ typed: "99", held: "10", props: { max: 10 } },
		{ typed: "1", held: "5", props: { min: 5 } },
	])("brings $typed into the range, as $held", async ({ typed, held, props }) => {
		const { log } = await drawPhone(props);
		await edit(typed);
		expect(value()).toBe(held);
		expect(shown()).toBe(typed);
		await leave();
		expect(shown()).toBe(held);
		expect(log.at(-1)).toBe(`done ${held} input-blur`);
	});

	it("leaves a number off the step as it is", async () => {
		await drawPhone({ step: 5, snapOnStep: true });
		await edit("7");
		await leave();
		expect(value()).toBe("7");
	});

	it("rounds only as the format says", async () => {
		const { rerender } = await drawPhone();
		await edit("1.23456");
		await leave();
		expect(value()).toBe("1.23456");
		expect(shown()).toBe("1.235");
		await rerender({ format: { maximumFractionDigits: 2 } });
		await edit("1.23456");
		await leave();
		expect(value()).toBe("1.23");
	});

	it("keeps the whole number when nothing was typed", async () => {
		const { log } = await drawPhone({ value: 1.23456 });
		await fireEvent(byId("input"), "focus", { value: "1.235" });
		await leave();
		expect(value()).toBe("1.23456");
		expect(log).toEqual([]);
	});

	it("changes nothing of a read-only number", async () => {
		const { log } = await drawPhone({
			value: 1.239,
			format: { maximumFractionDigits: 2 },
			readOnly: true,
		});
		await leave();
		expect(shown()).toBe("1.24");
		expect(log).toEqual([]);
	});

	it("commits a cleared field once, and an untouched empty one never", async () => {
		const { log } = await drawPhone({ value: 5 });
		await edit("");
		await leave();
		expect(log).toEqual(["null input-clear", "done null input-clear"]);
		log.length = 0;
		await leave();
		expect(log).toEqual([]);
	});

	it("keeps a text that is no number, and commits nothing", async () => {
		const { log } = await drawPhone();
		await type("-");
		await leave();
		expect(shown()).toBe("-");
		expect(log).toEqual([]);
	});

	it("commits the user's text, also over a number that the app gave meanwhile", async () => {
		const { rerender } = await drawPhone({ value: 1 });
		await type("2");
		await rerender({ value: 3000 });
		expect(shown()).toBe("12");
		await leave();
		expect(value()).toBe("12");
	});
});

describe("The keyboard a number field asks a phone for", () => {
	const whole = { maximumFractionDigits: 0 };
	const cases: [string, NumberPageProps, "text" | "digit" | "number"][] = [
		["any number", {}, "text"],
		["one that can't be below zero", { min: 0 }, "digit"],
		["a whole one", { min: 0, format: whole }, "number"],
		["a whole one that can be below zero", { min: -5, format: whole }, "text"],
		["a percent", { min: 0, format: { style: "percent" } }, "number"],
	];
	it.each(cases)("has the keys for %s on Android", async (_, props, keyboard) => {
		await drawPhone(props);
		expect(byId("input").attribute("type")).toBe(keyboard);
	});

	const onIPhone: [string, NumberPageProps, "text" | "number"][] = [
		["a number with a point", { min: 0 }, "text"],
		["thousands", { min: 0, format: whole }, "text"],
		["a percent", { min: 0, max: 1, format: { style: "percent" } }, "text"],
		["a few whole ones", { min: 0, max: 30, format: whole }, "number"],
	];
	it.each(onIPhone)("shows all of the text of %s on an iPhone", async (_, props, keyboard) => {
		await drawPhone(props, "iOS");
		expect(byId("input").attribute("type")).toBe(keyboard);
	});

	it("corrects nothing the user types", async () => {
		await drawPhone({}, "iOS");
		expect(byId("input").attribute("ios-auto-correct")).toBe(false);
		expect(byId("input").attribute("ios-spell-check")).toBe(false);
	});
});
