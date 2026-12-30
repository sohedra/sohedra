import { describe, expect, it, vi } from "vitest";

import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import {
	byId,
	classesOf,
	drawForm,
	edit,
	fieldState,
	hold,
	isShown,
	leave,
	letGo,
	shown,
	tap,
	type NumberFormProps,
} from "../../kit/kit-number-field.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const even = (value: unknown) => (Number(value) % 2 === 0 ? null : "Not even");

describe("A number field in a Field", () => {
	it("tells its field of the user, of a number and of a change", async () => {
		await drawForm({ defaultValue: 5 });
		const phone = startPhone();
		expect(fieldState()).toBe("filled");
		await phone.tap(byId("input"));
		expect(fieldState()).toBe("filled focused");
		await edit("6");
		expect(fieldState()).toBe("dirty filled focused");
		await edit("");
		expect(fieldState()).toBe("dirty focused");
		await edit("5");
		await phone.tap(byId("page"));
		expect(fieldState()).toBe("touched filled");
		expect(classesOf("more")).toEqual(expect.arrayContaining(["ui-touched", "ui-filled"]));
	});

	it("opens the keyboard from a tap on its label, unless it is off", async () => {
		const { rerender } = await drawForm();
		const phone = startPhone();
		await phone.tap(byId("label"));
		expect(phone.keyboard).toBe("input");
		await phone.tap(byId("page"));
		await rerender({ disabled: true });
		await phone.tap(byId("label"));
		expect(phone.keyboard).toBeNull();
	});

	it.each([
		{ what: "the field", props: { field: { disabled: true } } },
		{ what: "the fieldset", props: { isGroupOff: true } },
		{ what: "a fieldset without a field", props: { isGroupOff: true, hasField: false } },
	])("is off with $what", async ({ props }) => {
		const { log } = await drawForm({ defaultValue: 5, ...props });
		await tap("more");
		expect(shown()).toBe("5");
		expect(byId("input").attribute("disabled")).toBe(true);
		await tap("submit");
		expect(log).toEqual(["submit {}"]);
	});

	it.each([{ disabled: true }, { isShown: false }])(
		"isn't in use any more with %o, though Lynx tells of no blur",
		async (props) => {
			const { rerender } = await drawForm();
			const phone = startPhone();
			await phone.tap(byId("input"));
			await rerender(props);
			expect(fieldState()).not.toContain("focused");
		},
	);

	it("is checked with each change in onChange mode, also of a held stepper", async () => {
		const validate = vi.fn(even);
		await drawForm({ defaultValue: 4, field: { validationMode: "onChange", validate } });
		await edit("5");
		expect(validate.mock.lastCall?.[0]).toBe(5);
		await later();
		expect(byId("error").text).toBe("Not even");
		await hold("more", 50);
		await letGo("more");
		await later();
		expect(validate).toHaveBeenCalledTimes(2);
		expect(isShown("error")).toBe(false);
	});

	it("is checked once it is left in onBlur mode, with the number it shows then", async () => {
		const validate = vi.fn(even);
		await drawForm({ max: 7, field: { validationMode: "onBlur", validate } });
		await edit("10");
		expect(validate).not.toHaveBeenCalled();
		await leave();
		await later();
		expect(validate.mock.calls.map(([value]) => value)).toEqual([7]);
		expect(byId("error").text).toBe("Not even");
	});

	it("shows its number again in place of a text that is none", async () => {
		await drawForm({ defaultValue: 5 });
		await edit("-");
		await leave();
		expect(shown()).toBe("5");
	});
});

describe("A number field in a form", () => {
	const blocked: { rule: string; props: NumberFormProps; text: string }[] = [
		{ rule: "missing", props: { required: true }, text: "" },
		{ rule: "over", props: { max: 10, allowOutOfRange: true }, text: "11" },
		{ rule: "under", props: { min: 5, allowOutOfRange: true }, text: "4" },
		{ rule: "off", props: { min: 0, step: 5 }, text: "7" },
	];
	it.each(blocked)(
		"holds it back and takes the user there: $rule",
		async ({ rule, props, text }) => {
			const { log } = await drawForm(props);
			const phone = startPhone();
			await edit(text);
			await leave();
			log.length = 0;
			await phone.tap(byId("submit"));
			await later();
			expect(isShown(rule)).toBe(true);
			expect(phone.keyboard).toBe("input");
			expect(log).toEqual([]);
			await edit("10");
			expect(isShown(rule)).toBe(false);
			await phone.tap(byId("submit"));
			expect(log).toContain('submit {"amount":10}');
		},
	);

	it.each([
		{ what: "any step", props: { min: 0, step: "any" as const, defaultValue: 0.7 } },
		{ what: "a step without a start", props: { step: 5, defaultValue: 7 } },
		{
			what: "steps that binary numbers can't count",
			props: { min: 0, step: 0.1, defaultValue: 0.3 },
		},
		{ what: "a read-only number out of range", props: { max: 5, defaultValue: 9, readOnly: true } },
		{ what: "a read-only empty field", props: { required: true, readOnly: true } },
	])("doesn't hold it back: $what", async ({ props }) => {
		const { log } = await drawForm(props);
		await tap("submit");
		expect(log).toEqual([`submit {"amount":${props.defaultValue ?? null}}`]);
	});

	it("gives the number and not its text, under its own name in a field without one", async () => {
		const { log } = await drawForm({
			field: { name: undefined },
			name: "price",
			defaultValue: 1234.5,
			format: { maximumFractionDigits: 0 },
		});
		await tap("submit");
		expect(log).toEqual(['submit {"price":1234.5}']);
	});

	it("is sent by the keyboard's confirm key, which says so", async () => {
		const { log } = await drawForm();
		await edit("5");
		expect(byId("input").attribute("confirm-type")).toBe("go");
		const desktop = startDesktop();
		await desktop.focus(byId("input"));
		await desktop.press("Enter");
		expect(log).toContain('submit {"amount":5}');
	});

	it("goes back to its default with the form, without telling of a change", async () => {
		const { log } = await drawForm({ defaultValue: 5, field: { validationMode: "onChange" } });
		await edit("99");
		log.length = 0;
		await tap("reset");
		expect(shown()).toBe("5");
		expect(fieldState()).toBe("filled");
		expect(log).toEqual([]);
	});

	it("drops a text that was never a number with the form", async () => {
		await drawForm({ hasField: false });
		await edit("-");
		await tap("reset");
		expect(shown()).toBe("");
	});

	it("shows the server's error until the number changes", async () => {
		await drawForm({ defaultValue: 5, form: { errors: { amount: "Sold out" } } });
		expect(byId("error").text).toBe("Sold out");
		await tap("more");
		expect(isShown("error")).toBe(false);
	});
});
