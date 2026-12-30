import { describe, expect, it, vi } from "vitest";

import { drawOtpField } from "../../kit/kit-otp-field.js";

describe("OTPField in a Field", () => {
	it("is focused in any slot, then touched, dirty and filled", async () => {
		const { enter, type, press, focus, settle, says } = await drawOtpField();
		expect(says()).toEqual(["-"]);
		await enter();
		await type("1");
		await settle();
		expect(says()).toEqual(["focused", "dirty", "filled"]);
		await press("Back");
		await focus("note");
		await settle();
		expect(says()).toEqual(["touched"]);
	});

	it("isn't left while focus is on a button in it, but once it goes on from there", async () => {
		const validate = vi.fn(() => null);
		const { enter, focus, settle, says } = await drawOtpField({
			value: "1234",
			clearable: true,
			field: { name: "code", validationMode: "onBlur", validate },
		});
		await enter(1);
		await focus("clear");
		await settle();
		expect(says()).toEqual(["focused", "filled"]);
		await enter(0);
		await focus("clear");
		await settle();
		expect(validate).not.toHaveBeenCalled();
		await focus("note");
		await settle();
		expect(says()).toEqual(["touched", "filled", "valid"]);
		expect(validate).toHaveBeenCalledExactlyOnceWith("1234", expect.anything());
	});

	it("isn't left as a button in it that has focus is disabled, but once the user goes on", async () => {
		const { props, act, enter, focus, settle, says, focused } = await drawOtpField({
			value: "12",
			clearable: true,
		});
		await enter(1);
		await focus("clear");
		await settle();
		props.clear = { disabled: true };
		await act();
		await settle();
		expect(focused()).toBeNull();
		expect(says()).not.toContain("touched");
		await focus("note");
		await settle();
		expect(says()).toEqual(["touched", "filled"]);
	});

	it("isn't touched once focus leaves a button in it while it is disabled", async () => {
		const { props, act, enter, focus, settle, says } = await drawOtpField({
			value: "12",
			clearable: true,
		});
		await enter(1);
		await focus("clear");
		await settle();
		props.disabled = true;
		await act();
		await focus("note");
		await settle();
		expect(says()).toEqual(["filled"]);
	});

	it.each([
		{ name: "it is disabled", change: { disabled: true }, words: ["filled"] },
		{ name: "it goes", change: { mounted: false }, words: ["-"] },
	])("lets go of the field's focus, untouched, when $name", async ({ change, words }) => {
		const { props, act, enter, settle, says } = await drawOtpField({ value: "12" });
		await enter(1);
		expect(says()).toEqual(["focused", "filled"]);
		Object.assign(props, change);
		await act();
		await settle();
		expect(says()).toEqual(words);
	});

	it("gets focus at the end of the code from a press on its label", async () => {
		const { click, slots } = await drawOtpField({ value: "12" });
		await click("label", 0);
		expect(slots()).toBe("12-[_]_");
	});

	it("is validated with onBlur once focus leaves all of its slots", async () => {
		const validate = vi.fn(() => "Wrong code");
		const { enter, type, press, settle, linesOf } = await drawOtpField({
			field: { name: "code", validationMode: "onBlur", validate },
		});
		await enter();
		await type("1234");
		await settle();
		expect(validate).not.toHaveBeenCalled();
		await press("Tab");
		await settle();
		expect(validate).toHaveBeenCalledExactlyOnceWith("1234", expect.anything());
		expect(linesOf("error")).toEqual(["Wrong code"]);
	});

	it.each([
		{ name: "its Field", props: { field: { disabled: true } } },
		{ name: "its Fieldset", props: { fieldset: { disabled: true } } },
		{
			name: "a Fieldset, without a Field",
			props: { fieldset: { disabled: true }, inField: false },
		},
	])("is disabled by $name", async ({ props }) => {
		const { click, enter, type, focused, told } = await drawOtpField(props);
		await click("slot 0");
		await enter();
		await type("1");
		expect(focused()).toBeNull();
		expect(told()).toEqual([]);
	});
});

describe("OTPField in a Form", () => {
	it("is submitted with Enter in any slot, once it is complete", async () => {
		const { enter, type, press, told, linesOf, slots } = await drawOtpField();
		await enter();
		await type("123");
		told();
		await press("Enter");
		expect(told()).toEqual([]);
		expect(linesOf("error")).toEqual(["Some are missing"]);
		expect(slots()).toBe("[1]2-3_");
		await enter(3);
		await type("4");
		expect(linesOf("error")).toBeNull();
		told();
		await press("Enter");
		expect(told()).toEqual(['submit:{"code":"1234","note":""}']);
	});

	it("may be empty, unless it is required", async () => {
		const { props, act, click, told, linesOf, focused } = await drawOtpField();
		await click("submit");
		expect(told()).toEqual(['submit:{"code":"","note":""}']);
		props.required = true;
		await act();
		await click("submit");
		expect(told()).toEqual([]);
		expect(linesOf("error")).toEqual(["Enter the code"]);
		expect(focused()).toBe("slot 0");
	});

	it.each(["", "12"])("keeps no form while it is read-only with %j", async (value) => {
		const { click, told } = await drawOtpField({ value, readOnly: true, required: true });
		await click("submit");
		expect(told()).toEqual([`submit:{"code":"${value}","note":""}`]);
	});

	describe("with autoSubmit", () => {
		it("submits it as the code becomes complete, after the app heard of that", async () => {
			const { enter, type, told } = await drawOtpField({ autoSubmit: true });
			await enter();
			await type("123");
			expect(told()).not.toContain('submit:{"code":"123","note":""}');
			await type("4");
			expect(told()).toEqual([
				'"1234":input-change',
				'complete "1234":input-change',
				'submit:{"code":"1234","note":""}',
			]);
		});

		it("submits nothing while the field is invalid, and focuses the first slot", async () => {
			const { enter, paste, told, linesOf, slots } = await drawOtpField({
				autoSubmit: true,
				field: { name: "code", validate: () => "Wrong code" },
			});
			await enter();
			await paste("1234");
			expect(told().filter((entry) => entry.startsWith("submit"))).toEqual([]);
			expect(linesOf("error")).toEqual(["Wrong code"]);
			expect(slots()).toBe("[1]2-34");
		});
	});

	it("goes back to its default on a reset, without telling the app", async () => {
		const { enter, type, click, slots, says, told } = await drawOtpField({ defaultValue: "12" });
		await enter(2);
		await type("34");
		told();
		await click("reset");
		expect(slots()).toBe("12-__");
		expect(says()).not.toContain("dirty");
		expect(told()).toEqual([]);
	});

	it("shows the Form's errors for it until its value changes", async () => {
		const { enter, press, linesOf } = await drawOtpField({
			value: "1234",
			form: { errors: { code: "Expired" } },
		});
		expect(linesOf("error")).toEqual(["Expired"]);
		await enter(3);
		await press("Back");
		expect(linesOf("error")).toBeNull();
	});
});
