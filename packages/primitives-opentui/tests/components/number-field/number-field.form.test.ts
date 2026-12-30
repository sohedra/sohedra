import { describe, expect, it } from "vitest";

import { type AppProps, drawNumberField } from "../../kit/kit-number-field.js";

async function draw(props: AppProps = {}) {
	const field = await drawNumberField(props);
	return {
		...field,
		/** Presses the form's button: the values it submitted, or `null` when it was kept from it. */
		submit: async (): Promise<Record<string, unknown> | null> => {
			field.told();
			await field.click("submit");
			const last = field.told().find((entry) => entry.startsWith("submit:"));
			return last ? (JSON.parse(last.slice("submit:".length)) as Record<string, unknown>) : null;
		},
	};
}

describe("NumberField in a Form", () => {
	it("is submitted as a number, under its Field's name over its own", async () => {
		const { submit } = await draw({
			defaultValue: 1234.5,
			format: { style: "currency", currency: "EUR" },
			name: "own",
		});
		expect(await submit()).toEqual({ amount: 1234.5, note: "" });
	});

	it("is submitted under its own name in a Field without one, and as null while empty", async () => {
		const { submit } = await draw({ field: {}, name: "own" });
		expect(await submit()).toMatchObject({ own: null });
	});

	it("isn't submitted while it is disabled", async () => {
		const { submit } = await draw({ defaultValue: 5, disabled: true });
		expect(await submit()).toEqual({ note: "" });
	});

	it.each([
		{ name: "empty while it is required", props: { required: true }, error: "Enter an amount" },
		{
			name: "above its range",
			props: { defaultValue: 9, max: 8, allowOutOfRange: true },
			error: "Too much",
		},
		{
			name: "below its range",
			props: { defaultValue: 1, min: 2, allowOutOfRange: true },
			error: "Too little",
		},
		{
			name: "between two steps from an explicit `min`",
			props: { defaultValue: 0.5, min: 0 },
			error: "Not a whole step",
		},
	])("keeps the form from being submitted $name, and takes focus", async ({ props, error }) => {
		const { submit, focused, linesOf, enter } = await draw(props);
		expect(await submit()).toBeNull();
		expect(linesOf("error")).toEqual([error]);
		expect(focused()).toBe("input");
		await enter("4");
		expect(linesOf("error")).toBeNull();
		expect(await submit()).toMatchObject({ amount: 4 });
	});

	it.each([
		{ name: "off the grid without a `min`", props: { defaultValue: 0.5 } },
		{
			name: 'off the grid with step="any"',
			props: { defaultValue: 0.5, min: 0, step: "any" as const },
		},
		{ name: "on a grid of decimals", props: { defaultValue: 0.3, min: 0, step: 0.1 } },
		{ name: "empty while it is read-only", props: { required: true, readOnly: true } },
		{
			name: "beyond its range while it is read-only",
			props: { defaultValue: 9, max: 8, allowOutOfRange: true, readOnly: true },
		},
	])("lets the form go $name", async ({ props }) => {
		const { submit } = await draw(props);
		expect(await submit()).not.toBeNull();
	});

	it("lets a number beyond the range stay as typed with allowOutOfRange, but not a step", async () => {
		const { enter, leave, press, focus, value } = await draw({ max: 8, allowOutOfRange: true });
		await enter("12");
		await leave();
		expect(value()).toBe("12");
		await focus("input");
		await press("Up");
		expect(value()).toBe("8");
	});

	it("shows the Form's errors for it until its value changes", async () => {
		const { click, linesOf } = await draw({
			defaultValue: 5,
			form: { errors: { amount: "Sold out" } },
		});
		expect(linesOf("error")).toEqual(["Sold out"]);
		await click("less");
		expect(linesOf("error")).toBeNull();
	});

	describe("on a reset", () => {
		it("goes back to its default without telling the app, neither dirty nor invalid", async () => {
			const { enter, click, submit, text, value, says, told, linesOf } = await draw({
				defaultValue: 5,
				field: { name: "amount", validate: () => "Sold out" },
			});
			await enter("62");
			await submit();
			expect(linesOf("error")).toEqual(["Sold out"]);
			await click("reset");
			expect([text(), value()]).toEqual(["5", "5"]);
			expect(says()).not.toContain("dirty");
			expect(says()).not.toContain("invalid");
			expect(told()).toEqual([]);
		});

		it("drops text that is no number yet, and commits nothing for it when left", async () => {
			const { enter, act, app, leave, text, told } = await draw();
			await enter("-");
			await act(app.reset);
			expect(text()).toBe("");
			await leave();
			expect(told()).toEqual([]);
		});
	});
});
