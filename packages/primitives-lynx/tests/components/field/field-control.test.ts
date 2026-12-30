import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { render, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { InputChangeEventDetails } from "../../../src/index.js";
import {
	byId,
	confirm,
	drawDesktop,
	drawPhone,
	enter,
	errorText,
	fieldState,
	leave,
	tap,
	write,
} from "../../kit/kit-field.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import FieldTextarea from "./fixtures/field-textarea.svelte";

holdTimers();

const input = () => byId("input");
const value = () => byId("value").text;

describe("A text field's value", () => {
	it("goes to the app with each letter, with its reason and event, and then to its binding", async () => {
		const seen: [string, string][] = [];
		const onValueChange = vi.fn((next: string, _details: InputChangeEventDetails) => {
			seen.push([next, value()]);
		});
		const { log } = await drawPhone({ value: "", input: { onValueChange } });
		await userEvent.type(input(), "ada");
		expect(log).toEqual(['"a" none', '"ad" none', '"ada" none']);
		expect(seen).toEqual([
			["a", '""'],
			["ad", '"a"'],
			["ada", '"ad"'],
		]);
		expect(onValueChange.mock.lastCall![1].event).toMatchObject({ type: "input" });
		expect([value(), input().text]).toEqual(['"ada"', "ada"]);
	});

	it("shows the old text again, and changes nothing, when the app refuses the new one", async () => {
		const onValueChange = (next: string, details: InputChangeEventDetails) => {
			if (/\d/.test(next)) {
				details.cancel();
			}
		};
		const validate = vi.fn(() => null);
		await drawPhone({
			value: "",
			input: { onValueChange },
			field: { validationMode: "onChange", validate },
		});
		await userEvent.type(input(), "1");
		expect([value(), input().text, fieldState()]).toEqual(['""', "", "touched"]);
		await userEvent.type(input(), "a1b");
		expect([value(), input().text]).toEqual(['"ab"', "ab"]);
		expect(validate).toHaveBeenCalledTimes(2);
	});

	it("shows the text that the app makes of it", async () => {
		const { rerender } = await drawPhone({ value: "" });
		await rerender({
			input: { onValueChange: (next) => void rerender({ value: next.toUpperCase() }) },
		});
		await userEvent.type(input(), "ada");
		expect([value(), input().text]).toEqual(['"ADA"', "ADA"]);
	});

	it("shows what the app sets, and tells it of no change", async () => {
		const { log, rerender } = await drawPhone({ value: "ada" });
		await rerender({ value: "grace" });
		expect([input().text, fieldState(), log]).toEqual(["grace", "dirty filled", []]);
		await tap("clear");
		expect([input().text, fieldState(), log]).toEqual(["", "dirty", []]);
	});

	it("is a number as the app gives it, and a text once the user changed it", async () => {
		const { log } = await drawPhone({ value: 5 });
		expect(input().text).toBe("5");
		await userEvent.type(input(), "0");
		expect([value(), log]).toEqual(['"50"', ['"50" none']]);
	});

	it.each([undefined, null])("is empty once the app sets it to %s", async (empty) => {
		const { rerender } = await drawPhone({ value: "ada" });
		await rerender({ value: empty });
		expect([input().text, fieldState()]).toEqual(["", "dirty"]);
	});

	it("tells of nothing when Lynx reports the text it has", async () => {
		const { log } = await drawPhone({ value: "ada" });
		await write("ada");
		expect([log, fieldState()]).toEqual([[], "filled"]);
	});

	it("takes a text longer than Lynx's own limit of 140 letters", async () => {
		const { log } = await drawPhone({ value: "a".repeat(200) });
		expect(input().attribute("maxlength")).toBeGreaterThan(10_000);
		expect(input().text).toHaveLength(200);
		await userEvent.type(input(), "b");
		expect(log).toHaveLength(1);
		expect(input().text).toHaveLength(201);
	});
});

describe("A text field's default value", () => {
	it("is what the app's empty binding gets", async () => {
		await drawPhone({ input: { defaultValue: "ada" } });
		expect([value(), input().text]).toEqual(['"ada"', "ada"]);
	});

	it("gives way to a new one until the user changed the text", async () => {
		const { rerender } = await drawPhone({ input: { defaultValue: "ada" } });
		await rerender({ input: { defaultValue: "grace" } });
		expect([input().text, fieldState()]).toEqual(["grace", "filled"]);
		await userEvent.type(input(), "!");
		await rerender({ input: { defaultValue: "linus" } });
		expect(input().text).toBe("grace!");
	});
});

describe("A text field on a phone", () => {
	it("has a keyboard that goes on in a form, and is done outside one, unless the app says else", async () => {
		const { rerender, unmount } = await drawPhone({ form: {} });
		expect(input().attribute("confirm-type")).toBe("go");
		await rerender({ input: { "confirm-type": "search" } });
		expect(input().attribute("confirm-type")).toBe("search");
		unmount();
		await drawPhone();
		expect(input().attribute("confirm-type")).toBe("done");
	});

	it.each(["Android", "iOS"] as const)("opens its keyboard with a tap on %s", async (platform) => {
		const { phone } = await drawPhone({}, platform);
		await phone.tap(input());
		expect([phone.keyboard, fieldState()]).toEqual(["input", "focused"]);
		await phone.tap(byId("hint"));
		expect([phone.keyboard, fieldState()]).toEqual([null, "touched"]);
	});

	it("keeps the keyboard open as the button beside it empties it", async () => {
		const { phone } = await drawPhone({ value: "ada" });
		await phone.tap(input());
		await phone.tap(byId("clear"));
		expect([phone.keyboard, input().text]).toEqual(["input", ""]);
	});
});

describe("The app's own handlers on a text field", () => {
	it("run before its own, and can keep each from doing anything", async () => {
		const stop = (event: object) => (event as SohedraEvent<object>).preventSohedraHandler();
		const { log } = await drawPhone({
			form: {},
			value: "",
			input: { oninput: stop, onfocus: stop, onblur: stop, onconfirm: stop },
		});
		await enter();
		await write("a");
		await confirm("a");
		await leave("a");
		await later();
		expect([log, fieldState()]).toEqual([[], ""]);
	});

	it("hear what Lynx tells beside the field", async () => {
		const heard: string[] = [];
		const { log } = await drawDesktop({
			value: "",
			input: {
				oninput: () => void heard.push("input"),
				onfocus: () => void heard.push("focus"),
				onblur: () => void heard.push("blur"),
				onkeydown: () => void heard.push("keydown"),
			},
		});
		await userEvent.type(input(), "a");
		expect([heard, log]).toEqual([["focus", "input", "blur"], ['"a" none']]);
	});
});

it("A text area of the app's takes a text of several lines, without a key that submits", async () => {
	const log: string[] = [];
	await render(FieldTextarea, { props: { log } });
	expect([byId("note").tag, byId("note").attribute("confirm-type")]).toEqual([
		"textarea",
		undefined,
	]);
	await userEvent.type(byId("note"), "a\nb");
	await tap("submit");
	expect(log).toEqual(['submit {"note":"a\\nb"}']);
	await userEvent.clear(byId("note"));
	expect(errorText("missing")).toBe("Write a note");
});

it("A text field that has gone keeps out of its form's reset", async () => {
	const { rerender } = await drawPhone({ form: {}, input: { defaultValue: "ada" } });
	await userEvent.type(input(), "m");
	await rerender({ hasInput: false });
	await tap("reset");
	expect(value()).toBe('"adam"');
});

it("A text field gives the app its element, and null once it is gone", async () => {
	const { api, rerender } = await drawPhone({ input: { placeholder: "you@mail.com" } });
	expect(api.input()?.tag).toBe("input");
	expect(input().attribute("placeholder")).toBe("you@mail.com");
	await rerender({ hasInput: false });
	expect([api.input(), errorText()]).toEqual([null, null]);
});
