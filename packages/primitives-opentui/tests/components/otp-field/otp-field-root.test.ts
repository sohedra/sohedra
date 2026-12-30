import { describe, expect, it, onTestFinished, vi } from "vitest";

import { drawOtpField } from "../../kit/kit-otp-field.js";

describe("OTPField.Root", () => {
	it("starts from `defaultValue`, cut to its length, which the app's `value` takes", async () => {
		const { slots, app, told } = await drawOtpField({ defaultValue: "12 3456" });
		expect(slots()).toBe("12-34");
		expect(app.heldValue()).toBe("12 3456");
		expect(told()).toEqual([]);
	});

	describe("follows a value the app sets", () => {
		it("without telling it, also of a complete one", async () => {
			const { props, act, slots, told } = await drawOtpField({ value: "12" });
			props.value = "9876";
			await act();
			expect(slots()).toBe("98-76");
			expect(told()).toEqual([]);
		});

		it("with its focus, when the value gets shorter than where that is", async () => {
			const { props, act, enter, type, press, slots } = await drawOtpField({ value: "1234" });
			await enter(3);
			props.value = "1";
			await act();
			expect(slots()).toBe("1[_]-__");
			props.value = "";
			await act();
			await type("7");
			expect(slots()).toBe("7[_]-__");
			await press("Back");
			expect(slots()).toBe("[_]_-__");
		});

		it("and takes no focus when it had none", async () => {
			const { props, act, focus, focused } = await drawOtpField({ value: "1234" });
			await focus("note");
			props.value = "";
			await act();
			expect(focused()).toBe("note");
		});
	});

	describe("of an app that refuses a change", () => {
		it.each([
			{
				name: "cancels",
				props: { onValueChange: (_: string, details: { cancel(): void }) => details.cancel() },
			},
			{ name: "doesn't keep", props: { value: "12", accepts: () => false } },
		])("stays as it is, focus and all, when it $name it", async ({ props }) => {
			const { enter, type, paste, press, slots, told } = await drawOtpField({
				defaultValue: "12",
				...props,
			});
			await enter(1);
			await type("9");
			await paste("98");
			await press("Back");
			expect(slots()).toBe("1[2]-__");
			expect(told()).toEqual(['"19":input-change', '"198":input-paste', '"1":keyboard']);
		});

		it("says nothing of a complete code then", async () => {
			const { enter, paste, told } = await drawOtpField({
				onValueChange: (_, details) => details.cancel(),
			});
			await enter();
			await paste("1234");
			expect(told()).toEqual(['"1234":input-paste']);
		});
	});

	it.each([
		{ type: "alpha" as const, slots: "ab-C[_]" },
		{ type: "alphanumeric" as const, slots: "a1-b[C]" },
		{ type: "none" as const, slots: "a1-b[!]" },
	])(
		"takes what validationType $type lets through",
		async ({ type: validationType, slots: shown }) => {
			const { enter, type, slots } = await drawOtpField({ validationType });
			await enter();
			await type(validationType === "none" ? "a1b!" : "a1b!C");
			expect(slots()).toBe(shown);
		},
	);

	it("changes typed and pasted characters as normalizeValue does, before it looks at them", async () => {
		const { enter, type, paste, slots, told } = await drawOtpField({
			validationType: "alphanumeric",
			normalizeValue: (value) => value.toUpperCase().replaceAll("O", "0"),
		});
		await enter();
		await type("o");
		await paste("ab");
		expect(slots()).toBe("0A-B[_]");
		expect(told()).toEqual(['"0":input-change', '"0AB":input-paste']);
	});

	it("takes full-width digits that normalizeValue turns into plain ones", async () => {
		const { enter, type, slots } = await drawOtpField({
			normalizeValue: (value) => value.normalize("NFKC"),
		});
		await enter();
		await type("１２");
		expect(slots()).toBe("12-[_]_");
	});

	it("goes with a new length, which is no wrong one", async () => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		onTestFinished(() => warned.mockRestore());
		const { props, act, enter, type, slots, told } = await drawOtpField({ value: "1234" });
		props.length = 6;
		await act();
		expect(slots()).toBe("123-4__");
		await enter(4);
		await type("56");
		expect(told().at(-1)).toBe('complete "123456":input-change');
		props.length = 2;
		await act();
		expect(slots()).toBe("1-2");
		expect(warned).not.toHaveBeenCalled();
	});
});
