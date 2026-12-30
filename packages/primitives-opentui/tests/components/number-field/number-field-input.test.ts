import { describe, expect, it } from "vitest";

import { drawNumberField } from "../../kit/kit-number-field.js";

const euros = { locale: "de-DE", format: { style: "currency", currency: "EUR" } } as const;
const percent = { format: { style: "percent" } } as const;

describe("NumberField.Input", () => {
	describe("while a number is typed", () => {
		it("keeps the text as typed, gives the app each number, and formats it once left", async () => {
			const { type, focus, leave, text, told } = await drawNumberField();
			await focus("input");
			await type("1234.50");
			expect(text()).toBe("1234.50");
			expect(told().slice(-2)).toEqual(["1234.5:input-change", "1234.5:input-change"]);
			await leave();
			expect(text()).toBe("1,234.5");
			expect(told()).toEqual(["commit 1234.5:input-blur"]);
		});

		it("types at the caret, and leaves it there", async () => {
			const { focus, press, type, text, caret } = await drawNumberField({ defaultValue: 95 });
			await focus("input");
			await press("Home");
			await press("Right");
			await type("12");
			expect(text()).toBe("9125");
			expect(caret()).toBe(3);
		});

		it("takes no letter, and no second sign or separator", async () => {
			const { enter, text } = await drawNumberField();
			await enter("-1a.2.3-e5");
			expect(text()).toBe("-1.235");
		});

		it.each(["-", "."])("takes a %s over a selected one", async (character) => {
			const { enter, text } = await drawNumberField({ defaultValue: -1.5 });
			await enter(`${character}7`);
			expect(text()).toBe(`${character}7`);
		});

		it("takes no minus where the least value is 0, unless what is out of range may be typed", async () => {
			const { enter, text, props, act } = await drawNumberField({ min: 0 });
			await enter("-5");
			expect(text()).toBe("5");
			props.allowOutOfRange = true;
			await act();
			await enter("-5");
			expect(text()).toBe("-5");
		});

		it("is empty, with `null` for the app, once the text is deleted", async () => {
			const { focus, press, value, told } = await drawNumberField({ defaultValue: 4 });
			await focus("input");
			await press("Back");
			expect(value()).toBe("null");
			expect(told()).toEqual(["null:input-clear"]);
		});

		it("goes with OpenTUI's own editing keys", async () => {
			const { focus, press, text, value } = await drawNumberField({ defaultValue: 345 });
			await focus("input");
			await press("Home");
			await press("Delete");
			expect(text()).toBe("45");
			await press("End");
			await press("Back", { ctrl: true });
			expect([text(), value()]).toEqual(["", "null"]);
		});
	});

	describe("once it is left", () => {
		it.each([
			{ name: "the least value", root: { min: 5 }, typed: "3", shown: "5" },
			{ name: "the greatest value", root: { max: 5 }, typed: "30", shown: "5" },
		])("goes to $name when what was typed is beyond it", async ({ root, typed, shown }) => {
			const { enter, leave, text, told } = await drawNumberField(root);
			await enter(typed);
			expect(text()).toBe(typed);
			expect(told().at(-1)).toBe(`${shown}:input-change`);
			await leave();
			expect(text()).toBe(shown);
			expect(told().at(-1)).toBe(`commit ${shown}:input-blur`);
		});

		it("keeps a number between two steps", async () => {
			const { enter, leave, text } = await drawNumberField({ step: 5, min: 0, snapOnStep: true });
			await enter("7");
			await leave();
			expect(text()).toBe("7");
		});

		it("rounds the number as an explicit precision asks", async () => {
			const { enter, leave, text, told } = await drawNumberField({
				format: { maximumFractionDigits: 1 },
			});
			await enter("1.26");
			await leave();
			expect(text()).toBe("1.3");
			expect(told().at(-1)).toBe("commit 1.3:input-blur");
		});

		it("keeps the digits that its format doesn't show, and steps from them", async () => {
			const { enter, leave, focus, press, text, value } = await drawNumberField();
			await enter("1.23456");
			await leave();
			expect([text(), value()]).toEqual(["1.235", "1.23456"]);
			await focus("input");
			await leave();
			expect(value()).toBe("1.23456");
			await focus("input");
			await press("Up");
			expect(value()).toBe("2.23456");
		});

		it("tells the app of an emptied field, and of nothing where nobody typed", async () => {
			const { focus, press, leave, told } = await drawNumberField({ defaultValue: 4 });
			await focus("input");
			await leave();
			expect(told()).toEqual([]);
			await focus("input");
			await press("Back");
			await leave();
			expect(told()).toEqual(["null:input-clear", "commit null:input-clear"]);
		});

		it.each([
			{ name: "shows the value again in a Field", inField: true, shown: "4" },
			{ name: "keeps the text without a Field", inField: false, shown: "-" },
		])("$name when the text is no number", async ({ inField, shown }) => {
			const { enter, leave, text, value, told } = await drawNumberField({
				defaultValue: 4,
				inField,
			});
			await enter("-");
			await leave();
			expect([text(), value()]).toEqual([shown, "4"]);
			expect(told()).toEqual([]);
		});
	});

	describe("in the format of its locale", () => {
		it("takes and shows a German price", async () => {
			const { enter, leave, text, value } = await drawNumberField({
				...euros,
				defaultValue: 1234.5,
			});
			expect(text()).toBe("1.234,50\u00a0€");
			await enter("2.000,75 €");
			await leave();
			expect([text(), value()]).toEqual(["2.000,75\u00a0€", "2000.75"]);
		});

		it("takes and shows a percentage, whose value is a fraction", async () => {
			const { enter, leave, text, value } = await drawNumberField({ ...percent });
			await enter("45%");
			expect(value()).toBe("0.45");
			await leave();
			expect(text()).toBe("45%");
		});

		it("takes no percent sign or currency that its format doesn't have", async () => {
			const { enter, text } = await drawNumberField();
			await enter("4$5%");
			expect(text()).toBe("45");
		});

		it.each([
			{ name: "Persian digits", locale: "fa-IR", typed: "۱۲٫۵", value: "12.5" },
			{ name: "full-width digits", locale: "ja-JP", typed: "１２", value: "12" },
			{ name: "groups set apart by a space", locale: "pl-PL", typed: "12 345,5", value: "12345.5" },
		])("takes $name", async ({ locale, typed, value: expected }) => {
			const { enter, value } = await drawNumberField({ locale });
			await enter(typed);
			expect(value()).toBe(expected);
		});

		it("shows negative numbers in parentheses, and steps from them", async () => {
			const { focus, press, text } = await drawNumberField({
				defaultValue: -5,
				locale: "en-US",
				format: { style: "currency", currency: "USD", currencySign: "accounting" },
			});
			expect(text()).toBe("($5.00)");
			await focus("input");
			await press("Up");
			expect(text()).toBe("($4.00)");
		});

		it("follows a new format and a new locale", async () => {
			const { props, act, text } = await drawNumberField({ defaultValue: 1234.5 });
			props.format = { minimumFractionDigits: 2 };
			await act();
			expect(text()).toBe("1,234.50");
			props.locale = "de-DE";
			await act();
			expect(text()).toBe("1.234,50");
		});
	});

	describe("from a paste", () => {
		it("takes the number at the caret, and leaves the caret after it", async () => {
			const { focus, press, paste, text, caret, told } = await drawNumberField({
				defaultValue: 19,
			});
			await focus("input");
			await press("Left");
			await paste("234");
			expect(text()).toBe("12349");
			expect(caret()).toBe(4);
			expect(told()).toEqual(["12349:input-paste"]);
		});

		it("takes a copied line over what is selected", async () => {
			const { pasteOver, leave, text, value } = await drawNumberField({ defaultValue: 19 });
			await pasteOver("1,234.5\n");
			expect([text(), value()]).toEqual(["1,234.5", "1234.5"]);
			await leave();
			expect(text()).toBe("1,234.5");
		});

		it("takes no text that isn't a number", async () => {
			const { pasteOver, text, told } = await drawNumberField({ defaultValue: 19 });
			await pasteOver("twelve");
			expect(text()).toBe("19");
			expect(told()).toEqual([]);
		});

		it("leaves it to an app that prevents its default", async () => {
			const { pasteOver, text, told } = await drawNumberField({
				defaultValue: 19,
				input: { onPaste: (event) => event.preventDefault() },
			});
			await pasteOver("7");
			expect(text()).toBe("19");
			expect(told()).toEqual([]);
		});
	});

	it("takes focus but no text while it is read-only", async () => {
		const { click, type, paste, press, focused, text, told } = await drawNumberField({
			defaultValue: 5,
			readOnly: true,
		});
		await click("input");
		expect(focused()).toBe("input");
		await type("7");
		await paste("25");
		await press("Back");
		await press("Up");
		expect(text()).toBe("5");
		expect(told()).toEqual([]);
	});

	it("takes no focus while it is disabled, and lets go of the keys when it is", async () => {
		const { props, act, focus, click, type, press, focused, text, told } = await drawNumberField({
			defaultValue: 5,
		});
		await focus("input");
		props.disabled = true;
		await act();
		expect(focused()).toBeNull();
		await click("input");
		await type("7");
		await press("Enter");
		expect(text()).toBe("5");
		expect(told()).toEqual([]);
	});
});
