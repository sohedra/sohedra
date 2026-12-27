import { describe, expect, it, vi } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import {
	byId,
	drawField,
	fieldState,
	isShown,
	tap,
	tapOutside,
	type SelectFieldProps,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

/** What the form gives the app for the select. */
async function submitted(props: SelectFieldProps) {
	const { log } = await drawField(props);
	await tap("submit");
	const [entry = ""] = log.filter((each) => each.startsWith("submit"));
	return entry.slice("submit ".length);
}

describe("Select in a form", () => {
	it.each([
		{ what: "a list of its values", value: ["green", "red"], gives: '{"color":["green","red"]}' },
		{ what: "a value twice", value: ["red", "red"], gives: '{"color":["red","red"]}' },
		{ what: "an empty list", value: [], gives: '{"color":[]}' },
	])("gives $what", async ({ value, gives }) => {
		expect(await submitted({ multiple: true, value })).toBe(gives);
	});

	it("gives the text of itemToStringValue, for each value of a list alone", async () => {
		const itemToStringValue = vi.fn((color: unknown) => `#${String(color)}`);
		expect(await submitted({ multiple: true, value: ["red", "blue"], itemToStringValue })).toBe(
			'{"color":["#red","#blue"]}',
		);
		expect(itemToStringValue).not.toHaveBeenCalledWith(expect.any(Array));
	});

	it("gives the value of an object that has a label and a value", async () => {
		const value = { value: "LIM", label: "Lima" };
		expect(await submitted({ options: [{ value, label: "Lima" }], value })).toBe('{"color":"LIM"}');
	});

	it("gives nothing while it is off", async () => {
		expect(await submitted({ disabled: true, defaultValue: "red" })).toBe("{}");
	});

	it("holds the form back while it needs one of several values, and lets it go with one", async () => {
		const { log } = await drawField({ multiple: true, required: true });
		await tap("submit");
		expect(log).toEqual([]);
		expect(fieldState()).toContain("invalid");
		await tap("trigger");
		await tap("Red");
		await tapOutside();
		await tap("submit");
		expect(log).toContain('submit {"color":["red"]}');
	});

	it("doesn't hold the form back while it is read-only, though it is required", async () => {
		const { log } = await drawField({ required: true, readOnly: true });
		await tap("submit");
		expect(log).toHaveLength(1);
		expect(log[0]).toMatch(/^submit/);
	});

	it("shows the server's error until the user chooses another item", async () => {
		const { rerender } = await drawField({ defaultValue: "red" });
		await rerender({ form: { errors: { color: "Sold out" } } });
		expect(byId("error").text).toContain("Sold out");
		await tap("trigger");
		await tap("Red");
		expect(isShown("error")).toBe(true);
		await tap("trigger");
		await tap("Green");
		expect(isShown("error")).toBe(false);
	});

	it.each([
		{ what: "no value", props: {}, text: "Choose" },
		{ what: "its default value", props: { defaultValue: "green" }, text: "Green" },
		{
			what: "its default list",
			props: { multiple: true, defaultValue: ["red", "green"] },
			text: "Red, Green",
		},
	])("goes back to $what with the form, without telling of a change", async ({ props, text }) => {
		const { log } = await drawField(props);
		await tap("trigger");
		await tap("Blue");
		if (isShown("popup")) {
			await tapOutside();
		}
		expect(byId("value").text).not.toBe(text);
		log.length = 0;
		await tap("reset");
		await later();
		expect(byId("value").text).toBe(text);
		expect(log).toEqual([]);
		expect(fieldState()).not.toContain("dirty");
	});

	it("takes its error back with the form", async () => {
		await drawField({
			defaultValue: "red",
			field: {
				validationMode: "onChange",
				validate: (value) => (value === "blue" ? "No blue left" : null),
			},
		});
		await tap("trigger");
		await tap("Blue");
		await later();
		expect(byId("error").text).toContain("No blue left");
		await tap("reset");
		await later();
		expect(isShown("error")).toBe(false);
		expect(fieldState()).not.toMatch(/valid|dirty/);
	});

	it("isn't submitted by the select's own taps and keys", async () => {
		const { log } = await drawField({}, "macOS");
		const desktop = startDesktop();
		await tap("trigger");
		await tap("Green");
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		await desktop.press("Enter");
		expect(log.filter((entry) => entry.startsWith("close "))).toHaveLength(2);
		expect(log.join()).not.toContain("submit");
	});
});
