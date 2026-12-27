import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import {
	byId,
	classesOf,
	drawField,
	fieldState,
	goBack,
	isShown,
	tap,
	tapOutside,
	type SelectFieldProps,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import SelectInFieldset from "./fixtures/select-in-fieldset.svelte";

holdTimers();

const needed = (value: unknown) =>
	(Array.isArray(value) ? value.length > 0 : value) ? null : "Choose a color";
const PEOPLE = [
	{ id: 1, name: "Ada" },
	{ id: 2, name: "Grace" },
];
type Person = (typeof PEOPLE)[number];
const byPerson: SelectFieldProps = {
	options: PEOPLE.map((person) => ({ value: person, label: person.name })),
	itemToStringLabel: (person) => (person as Person).name,
	isItemEqualToValue: (item: unknown, chosen: unknown) =>
		(item as Person).id === (chosen as Person).id,
};
/** The field's classes, which each of its parts has too. */
const STATES = ["ui-touched", "ui-dirty", "ui-filled", "ui-valid", "ui-invalid"];
const statesOf = (id: string) => STATES.filter((name) => classesOf(id).includes(name));

/** The field on a desktop with the focus on the select's trigger. */
async function drawDesktopField(props: SelectFieldProps = {}) {
	const drawn = await drawField(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId("trigger"));
	await later();
	return { ...drawn, desktop };
}

describe("Select's field", () => {
	it("is touched once a phone's user has closed the popup, and all its parts say so", async () => {
		await drawField();
		await tap("trigger");
		expect(fieldState()).not.toContain("touched");
		await goBack();
		expect(fieldState()).toBe("touched");
		const parts = ["trigger", "label", "field-label", "hint"];
		expect(parts.filter((id) => classesOf(id).includes("ui-touched"))).toEqual(parts);
	});

	it("is dirty until the first value is back", async () => {
		await drawField({ defaultValue: "red" });
		await tap("trigger");
		await tap("Green");
		expect(fieldState()).toContain("dirty");
		await tap("trigger");
		await tap("Red");
		expect(fieldState()).not.toContain("dirty");
	});

	it.each([
		{ what: "a default value", props: { defaultValue: "red" }, isFilled: true },
		{ what: "no value", props: {}, isFilled: false },
		{ what: "an empty text", props: { value: "" }, isFilled: false },
		{ what: "an empty list", props: { multiple: true, value: [] }, isFilled: false },
		{ what: "a list", props: { multiple: true, value: ["red"] }, isFilled: true },
		{
			what: "an object that submits an empty text",
			props: { ...byPerson, value: PEOPLE[0], itemToStringValue: () => "" },
			isFilled: false,
		},
	])("says that it is filled for $what: $isFilled", async ({ props, isFilled }) => {
		await drawField(props);
		expect(classesOf("trigger").includes("ui-placeholder")).toBe(!isFilled);
		expect(fieldState().includes("filled")).toBe(isFilled);
		expect(classesOf("trigger").includes("ui-filled")).toBe(isFilled);
	});

	it("is filled only while something is chosen, of several values", async () => {
		await drawField({ multiple: true });
		await tap("trigger");
		await tap("Red");
		expect(fieldState()).toContain("filled");
		await tap("Red");
		expect(fieldState()).not.toContain("filled");
	});

	it("is clean once the first list is back, but dirty in another order", async () => {
		await drawField({ multiple: true, defaultValue: ["red", "green"] });
		await tap("trigger");
		await tap("Green");
		expect(fieldState()).toContain("dirty");
		await tap("Green");
		expect(fieldState()).not.toContain("dirty");
		await tap("Red");
		await tap("Red");
		expect(fieldState()).toContain("dirty");
	});

	it("goes by isItemEqualToValue for that", async () => {
		await drawField({ ...byPerson, multiple: true, defaultValue: [{ ...PEOPLE[0]! }] });
		await tap("trigger");
		await tap("Ada");
		expect(fieldState()).toContain("dirty");
		await tap("Ada");
		expect(fieldState()).not.toContain("dirty");
	});

	it("is in use while the popup is open on a phone", async () => {
		await drawField();
		expect(fieldState()).not.toContain("focused");
		await tap("trigger");
		expect(fieldState()).toContain("focused");
		await tapOutside();
		expect(fieldState()).not.toContain("focused");
	});

	it("is in use on a desktop from the trigger's focus on, without a break as the popup opens", async () => {
		const { desktop } = await drawDesktopField();
		expect(fieldState()).toBe("focused");
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("Red");
		expect(fieldState()).toBe("focused");
	});

	it("is touched once the focus has left the trigger", async () => {
		const { desktop } = await drawDesktopField();
		await desktop.focus(byId("submit"));
		await later();
		expect(fieldState()).toBe("touched");
	});

	it("isn't touched as a key takes an item and the focus goes back to the trigger", async () => {
		const { desktop } = await drawDesktopField();
		await desktop.press("Enter");
		await later();
		startTransitions();
		await desktop.press("Enter");
		await fireEvent(byId("popup"), "transitionend");
		await later();
		expect(desktop.focused).toBe("trigger");
		expect(fieldState()).toBe("dirty filled focused");
	});

	it("isn't in use any more once an open select is turned off", async () => {
		const { rerender } = await drawField();
		await tap("trigger");
		await rerender({ disabled: true });
		expect(fieldState()).not.toContain("focused");
	});
});

describe("Select's field, checked", () => {
	it("is checked with each choice in onChange mode, by a tap and by a key", async () => {
		const validate = vi.fn(needed);
		const { desktop } = await drawDesktopField({
			multiple: true,
			field: { validationMode: "onChange", validate },
		});
		await desktop.press("Enter");
		await desktop.press("Enter");
		expect(validate.mock.lastCall?.[0]).toEqual(["red"]);
		expect(statesOf("trigger")).toContain("ui-valid");
		await tap("Red");
		expect(validate.mock.lastCall?.[0]).toEqual([]);
		await later();
		expect(statesOf("trigger")).toContain("ui-invalid");
		expect(byId("error").text).toContain("Choose a color");
		expect(validate).toHaveBeenCalledTimes(2);
	});

	it("is checked once more when the app changes the value", async () => {
		const validate = vi.fn(needed);
		const { rerender } = await drawField({
			value: "red",
			field: { validationMode: "onChange", validate },
		});
		expect(validate).not.toHaveBeenCalled();
		await rerender({ value: "green" });
		expect(validate).toHaveBeenCalledTimes(1);
		expect(validate.mock.lastCall?.[0]).toBe("green");
	});

	it("isn't checked by opening in onBlur mode, only by leaving", async () => {
		const validate = vi.fn(needed);
		await drawField({ field: { validationMode: "onBlur", validate } });
		await tap("trigger");
		await later();
		expect(validate).not.toHaveBeenCalled();
		await tapOutside();
		expect(validate).toHaveBeenCalledTimes(1);
		await later();
		expect(byId("error").text).toContain("Choose a color");
	});

	it("isn't checked in onBlur mode as a desktop's focus goes into the popup", async () => {
		const validate = vi.fn(needed);
		const { desktop } = await drawDesktopField({ field: { validationMode: "onBlur", validate } });
		await desktop.press("Enter");
		await later();
		expect(validate).not.toHaveBeenCalled();
		await desktop.focus(byId("submit"));
		await later();
		expect(validate).toHaveBeenCalledTimes(1);
	});

	it("is checked on submit, then with each choice", async () => {
		const validate = vi.fn(needed);
		await drawField({ multiple: true, field: { validate } });
		await tap("trigger");
		await tap("Red");
		await tap("Red");
		await tapOutside();
		expect(validate).not.toHaveBeenCalled();
		await tap("submit");
		await later();
		expect(byId("error").text).toContain("Choose a color");
		await tap("trigger");
		await tap("Red");
		expect(isShown("error")).toBe(false);
		await tap("Red");
		await later();
		expect(byId("error").text).toContain("Choose a color");
	});

	it("gives `validate` the object itself", async () => {
		const validate = vi.fn(() => null);
		await drawField({ ...byPerson, field: { validationMode: "onChange", validate } });
		await tap("trigger");
		await tap("Grace");
		expect(validate.mock.lastCall).toEqual([PEOPLE[1], expect.anything()]);
	});
});

describe("Select's place in its field", () => {
	it.each([
		{ what: "the field", props: { field: { disabled: true } }, isOff: true },
		{ what: "the fieldset", props: { isGroupOff: true }, isOff: true },
		{ what: "neither", props: {}, isOff: false },
	])("is off with $what: $isOff", async ({ props, isOff }) => {
		await drawField(props);
		await tap("trigger");
		expect(isShown("popup")).toBe(!isOff);
		expect(classesOf("trigger").includes("ui-disabled")).toBe(isOff);
	});

	it.each([true, false])("is off with a fieldset without a field: %s", async (isOff) => {
		await render(SelectInFieldset, { props: { isOff } });
		await tap("trigger");
		expect(isShown("popup")).toBe(!isOff);
	});

	it("goes to the trigger from a click on Field.Label, whatever its ids", async () => {
		const { desktop } = await drawDesktopField({ id: "color", trigger: { id: "own" } });
		await desktop.focus(byId("submit"));
		await desktop.click(byId("field-label"));
		await later();
		expect(desktop.focused).toBe("trigger");
		expect(isShown("popup")).toBe(false);
	});

	it("does nothing for a tap on Field.Label on a phone, which focuses no view", async () => {
		const { log } = await drawField();
		const phone = startPhone();
		await phone.tap(byId("field-label"));
		await later();
		expect(phone.moves).toEqual([]);
		expect(log).toEqual([]);
	});

	it.each([
		{ what: "the field's name", field: { name: "color" }, key: "color" },
		{ what: "its own in a field without one", field: { name: undefined }, key: "paint" },
	])("submits under $what", async ({ field, key }) => {
		const { log } = await drawField({ name: "paint", defaultValue: "red", field });
		await tap("submit");
		expect(log).toEqual([`submit {"${key}":"red"}`]);
	});
});
