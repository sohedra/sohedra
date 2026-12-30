import { describe, expect, it, vi } from "vitest";

import { drawNumberField } from "../../kit/kit-number-field.js";

const tooMuch = (value: unknown) => (Number(value) > 10 ? "Too much for one order" : null);

describe("NumberField in a Field", () => {
	it("is focused, then touched, dirty while its value isn't the first, and filled", async () => {
		const { focus, press, type, leave, says } = await drawNumberField();
		expect(says()).toEqual(["-"]);
		await focus("input");
		expect(says()).toEqual(["focused"]);
		await type("5");
		expect(says()).toEqual(["focused", "dirty", "filled"]);
		await leave();
		expect(says()).toEqual(["touched", "dirty", "filled"]);
		await focus("input");
		await press("Back");
		expect(says()).toEqual(["focused", "touched"]);
	});

	it("gets focus from a press on its label", async () => {
		const { click, focused, type, text } = await drawNumberField({ defaultValue: 5 });
		await click("label");
		expect(focused()).toBe("input");
		await type("1");
		expect(text()).toBe("51");
	});

	it.each([
		{ name: "is disabled", change: { disabled: true } },
		{ name: "goes", change: { mounted: false } },
	])("lets go of the field's focus when it $name", async ({ change }) => {
		const { props, act, focus, says } = await drawNumberField({ defaultValue: 5 });
		await focus("input");
		Object.assign(props, change);
		await act();
		expect(says()).not.toContain("focused");
	});

	it("commits nothing, and isn't touched or validated, when it goes with a number half typed", async () => {
		const validate = vi.fn(tooMuch);
		const { props, act, enter, told, says } = await drawNumberField({
			max: 5,
			field: { name: "amount", validationMode: "onBlur", validate },
		});
		await enter("30");
		told();
		props.mounted = false;
		await act();
		expect(told()).toEqual([]);
		expect(says()).toEqual(["dirty"]);
		expect(validate).not.toHaveBeenCalled();
	});

	describe("is validated", () => {
		it("on each change with onChange, typed or stepped or set by the app", async () => {
			const validate = vi.fn(tooMuch);
			const { props, act, focus, type, click, says, linesOf } = await drawNumberField({
				value: 1,
				field: { name: "amount", validationMode: "onChange", validate },
			});
			await focus("input");
			await type("0");
			expect(says()).toContain("valid");
			await click("more");
			expect(says()).toContain("invalid");
			expect(linesOf("error")).toEqual(["Too much for one order"]);
			validate.mockClear();
			props.value = 3;
			await act();
			expect(validate).toHaveBeenCalledExactlyOnceWith(3, expect.anything());
			expect(linesOf("error")).toBeNull();
		});

		it("once left with onBlur, with the value brought into its bounds", async () => {
			const validate = vi.fn(tooMuch);
			const { enter, leave, linesOf } = await drawNumberField({
				max: 20,
				field: { name: "amount", validationMode: "onBlur", validate },
			});
			await enter("300");
			expect(validate).not.toHaveBeenCalled();
			await leave();
			expect(validate).toHaveBeenCalledExactlyOnceWith(20, expect.anything());
			expect(linesOf("error")).toEqual(["Too much for one order"]);
		});

		it("on submit, and then on each change", async () => {
			const { focus, press, click, linesOf, told } = await drawNumberField({
				defaultValue: 11,
				field: { name: "amount", validate: tooMuch },
			});
			await click("submit");
			expect(linesOf("error")).toEqual(["Too much for one order"]);
			expect(told()).toEqual([]);
			await focus("input");
			await press("Down");
			expect(linesOf("error")).toBeNull();
		});
	});

	it.each([
		{ name: "its Field", props: { field: { disabled: true } } },
		{ name: "its Fieldset", props: { fieldset: { disabled: true } } },
		{
			name: "a Fieldset, without a Field",
			props: { fieldset: { disabled: true }, inField: false },
		},
	])("is disabled by $name", async ({ props }) => {
		const { click, focus, press, wheel, hold, moveTo, told, locked } = await drawNumberField({
			defaultValue: 5,
			allowWheelScrub: true,
			...props,
		});
		expect(locked()).toEqual([true, true]);
		await click("more");
		await focus("input");
		await press("Up");
		await wheel("input", "up");
		await hold("area");
		await moveTo("area", { dx: 5 });
		expect(told()).toEqual([]);
	});
});
