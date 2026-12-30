import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { fireEvent, render, screen } from "@sohedra/svelte-lynx/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	enter,
	field,
	fieldState,
	isShown,
	paste,
	shown,
	slots,
	tap,
	type,
	value,
} from "../../kit/kit-otp-field.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import OtpFieldOrphan from "./fixtures/otp-field-orphan.svelte";

holdTimers();
afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("A code's value", () => {
	it("starts with the default, cut to its slots", async () => {
		await drawPhone({ defaultValue: "12 34 56" });
		expect(shown()).toBe("1234");
		expect(field().text).toBe("1234");
	});

	it("follows the app, without telling of a change", async () => {
		const { log, rerender } = await drawPhone({ value: "12" });
		await rerender({ value: "3456" });
		expect([shown(), field().text]).toEqual(["3456", "3456"]);
		await rerender({ value: "" });
		expect([shown(), field().text]).toEqual(["____", ""]);
		expect(log).toEqual([]);
	});

	it("follows a new length", async () => {
		const { rerender } = await drawPhone({ value: "1234" });
		await rerender({ length: 6 });
		expect(shown()).toBe("1234__");
		await type("5");
		expect(shown()).toBe("12345_");
	});
});

describe("A code in a Field", () => {
	it("tells its field of the user, of a code and of a change", async () => {
		const { phone } = await drawPhone({ defaultValue: "1" });
		expect(fieldState()).toBe("filled");
		await phone.tap(field());
		expect(fieldState()).toBe("filled focused");
		await type("2");
		expect(fieldState()).toBe("dirty filled focused");
		await enter("");
		expect(fieldState()).toBe("dirty focused");
		await phone.tap(byId("page"));
		await later();
		expect(fieldState()).toBe("touched dirty");
		expect(classesOf("root")).toContain("ui-touched");
	});

	it("is left on a desktop once focus goes on from a button in it", async () => {
		const validate = vi.fn(() => null);
		const { desktop } = await drawDesktop({
			value: "1234",
			hasClear: true,
			field: { validationMode: "onBlur", validate },
		});
		await desktop.focus(byId("clear"));
		await later();
		expect(fieldState()).toBe("filled focused");
		await desktop.focus(byId("submit"));
		await later();
		expect(fieldState()).toBe("touched filled valid");
		expect(validate).toHaveBeenCalledTimes(1);
	});

	it("isn't touched as it is turned off, which takes the phone's keyboard from the user", async () => {
		const { phone, rerender } = await drawPhone();
		await phone.tap(field());
		await type("1");
		await rerender({ disabled: true });
		await fireEvent(field(), "blur", { value: "1" });
		await later();
		expect(fieldState()).toBe("dirty filled");
	});

	it("opens the keyboard from a tap on its label", async () => {
		const { phone } = await drawPhone();
		await phone.tap(byId("label"));
		expect(phone.keyboard).toBe("input");
	});

	it.each([
		{ what: "its own prop", props: { disabled: true } },
		{ what: "the field", props: { field: { disabled: true } } },
		{ what: "the fieldset", props: { isGroupOff: true } },
	])("is off with $what", async ({ props }) => {
		const { log, phone } = await drawPhone({ value: "1", ...props });
		await phone.tap(byId("label"));
		expect(phone.keyboard).toBeNull();
		expect(field().attribute("disabled")).toBe(true);
		expect(slots().every((slot) => String(slot.attribute("class")).includes("ui-disabled"))).toBe(
			true,
		);
		await tap("submit");
		expect(log).toEqual(["submit {}"]);
	});

	it.each([{ disabled: true }, { isShown: false }])(
		"isn't in use any more with %o, before Lynx tells of a blur",
		async (props) => {
			const { phone, rerender } = await drawPhone();
			await phone.tap(field());
			await rerender(props);
			expect(fieldState()).not.toContain("focused");
		},
	);

	it("is checked with its code as the field is left in onBlur mode", async () => {
		const validate = vi.fn((code: unknown) => (code === "1234" ? null : "Wrong code"));
		const { phone } = await drawPhone({ field: { validationMode: "onBlur", validate } });
		await phone.tap(field());
		await type("1235");
		expect(validate).not.toHaveBeenCalled();
		await phone.tap(byId("page"));
		await later();
		expect(validate.mock.calls.map(([code]) => code)).toEqual(["1235"]);
		expect(byId("error").text).toBe("Wrong code");
	});
});

describe("A code in a form", () => {
	it("holds it back while it is missing or too short, and takes the user there", async () => {
		const { log, phone } = await drawPhone({ required: true });
		await phone.tap(byId("submit"));
		expect(isShown("missing")).toBe(true);
		expect(phone.keyboard).toBe("input");
		await type("12");
		await phone.tap(byId("submit"));
		expect(isShown("incomplete")).toBe(true);
		await type("34");
		log.length = 0;
		await phone.tap(byId("submit"));
		expect(log).toEqual(['submit {"code":"1234"}']);
	});

	it("holds it back while it is too short, though it may be empty", async () => {
		const { log } = await drawPhone();
		await tap("submit");
		expect(log).toEqual(['submit {"code":""}']);
		await type("12");
		log.length = 0;
		await tap("submit");
		expect(log).toEqual([]);
	});

	it.each(["12", ""])(
		"doesn't hold it back while it is read-only, as the user can't complete it: '%s'",
		async (code) => {
			const { log } = await drawPhone({ value: code, readOnly: true, required: true });
			await tap("submit");
			expect(log).toEqual([`submit {"code":"${code}"}`]);
		},
	);

	it("sends it once it is complete with autoSubmit, after telling of that", async () => {
		const { log } = await drawPhone({ autoSubmit: true });
		await type("123");
		expect(log.join()).not.toContain("submit");
		await paste("4");
		expect(log.slice(-2)).toEqual(["complete 1234 input-paste", 'submit {"code":"1234"}']);
	});

	it("doesn't send it by itself without that", async () => {
		const { log } = await drawPhone();
		await type("1234");
		expect(log.at(-1)).toBe("complete 1234 input-change");
	});

	it("isn't sent with autoSubmit while another rule holds it back", async () => {
		const { log } = await drawPhone({ autoSubmit: true, field: { validate: () => "Wrong code" } });
		await type("1234");
		await later();
		expect(byId("error").text).toBe("Wrong code");
		expect(log.join()).not.toContain("submit");
	});

	it("is sent by the keyboard's confirm key, which says so only in a form", async () => {
		const { log, desktop } = await drawDesktop({ value: "1234" });
		expect(field().attribute("confirm-type")).toBe("go");
		await desktop.press("Enter");
		expect(log).toEqual(['submit {"code":"1234"}']);
	});

	it("has a keyboard that says it is done without a form", async () => {
		await drawPhone({ hasForm: false });
		expect(field().attribute("confirm-type")).toBe("done");
	});

	it("goes back to its default with the form, without telling of a change", async () => {
		const { log } = await drawPhone({ defaultValue: "1" });
		await type("23");
		log.length = 0;
		await tap("reset");
		expect([shown(), field().text, value()]).toEqual(["1___", "1", "1"]);
		expect(fieldState()).toBe("filled");
		expect(log).toEqual([]);
	});
});

describe("A code for a screen reader", () => {
	it("is one text field with the app's name, which speaks for the slots", async () => {
		await drawPhone({ value: "12" });
		expect(screen.getByLabelText("Code")).toBe(field());
		expect(byId("root").attribute("accessibility-label")).toBeUndefined();
		expect(slots().every((slot) => slot.attribute("accessibility-elements-hidden") === true)).toBe(
			true,
		);
	});
});

describe("OTPField's errors and warnings", () => {
	it("name the root that OTPField.Input needs", async () => {
		await expect(render(OtpFieldOrphan)).rejects.toThrow(
			"<OTPField.Input> must be placed within <OTPField.Root>",
		);
	});

	it.each([
		{ props: { length: 4, slots: 3 }, told: "Received `length={4}` but rendered 3 inputs." },
		{ props: { length: 0, slots: 1 }, told: "`length` must be a positive integer" },
	])("tell of a length that fits no slots: $props", async ({ props, told }) => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		await drawPhone(props);
		expect(warned.mock.calls.join()).toContain(told);
	});
});
