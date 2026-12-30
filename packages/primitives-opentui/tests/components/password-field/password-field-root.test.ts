import { describe, expect, it, vi } from "vitest";

import { drawPasswordField } from "../../kit/kit-password-field.js";

const revealed = { value: "abc", defaultRevealed: true };

describe("PasswordField.Root", () => {
	it("starts as `defaultRevealed` says, which the app's `revealed` takes", async () => {
		const { shown, app } = await drawPasswordField(revealed);
		expect(shown()).toBe("abc");
		expect(app.held().revealed).toBe(true);
	});

	it("follows the visibility the app sets, without telling it", async () => {
		const { props, act, shown, toggleSays, told } = await drawPasswordField({
			value: "abc",
			revealed: false,
		});
		props.revealed = true;
		await act();
		expect([shown(), toggleSays()]).toEqual(["abc", "hide(o)"]);
		expect(told()).toEqual([]);
	});

	it.each([
		{
			name: "cancels it",
			props: { onRevealedChange: (_: boolean, details: { cancel(): void }) => details.cancel() },
		},
		{ name: "doesn't keep it", props: { revealed: false, accepts: () => false } },
	])("stays hidden for an app that $name, and tells it of each press", async ({ props }) => {
		const { click, shown, told } = await drawPasswordField({ value: "abc", ...props });
		await click("toggle");
		await click("toggle");
		expect(shown()).toBe("•••");
		expect(told()).toEqual(["shown:none", "shown:none"]);
	});

	it.each([
		{ name: "itself", props: { disabled: true } },
		{ name: "its Field", props: { field: { disabled: true } } },
		{ name: "its Fieldset", props: { fieldset: { disabled: true } } },
		{
			name: "a Fieldset, without a Field",
			props: { fieldset: { disabled: true }, inField: false },
		},
	])("is disabled as a whole by $name", async ({ props }) => {
		const { click, focus, type, shown, focused, linesOf, told } = await drawPasswordField({
			value: "abc",
			...props,
		});
		expect(linesOf("group")![0]).toMatch(/^x/);
		await click("toggle");
		await focus("input");
		await type("d");
		expect(focused()).toBeNull();
		expect(shown()).toBe("•••");
		expect(told()).toEqual([]);
	});

	describe("in a Field", () => {
		it("is focused in the text field, then touched, dirty and filled", async () => {
			const { focus, type, says } = await drawPasswordField();
			await focus("input");
			await type("a");
			expect(says()).toEqual(["focused", "dirty", "filled"]);
			await focus("toggle");
			expect(says()).toEqual(["touched", "dirty", "filled"]);
		});

		it.each([
			{ name: "is disabled", change: { disabled: true }, words: ["filled"] },
			{ name: "goes", change: { mounted: false }, words: ["-"] },
		])("isn't focused, touched or validated when it $name", async ({ change, words }) => {
			const validate = vi.fn(() => "Too short");
			const { props, act, focus, says } = await drawPasswordField({
				value: "abc",
				field: { name: "password", validationMode: "onBlur", validate },
			});
			await focus("input");
			Object.assign(props, change);
			await act();
			expect(says()).toEqual(words);
			expect(validate).not.toHaveBeenCalled();
		});

		it("gets focus from a press on its label", async () => {
			const { click, focused } = await drawPasswordField();
			await click("label", 0);
			expect(focused()).toBe("input");
		});

		it("is validated once focus leaves the text field, with onBlur", async () => {
			const { focus, type, linesOf } = await drawPasswordField({
				field: {
					name: "password",
					validationMode: "onBlur",
					validate: (value) => (String(value).length < 8 ? "Too short" : null),
				},
			});
			await focus("input");
			await type("abc");
			expect(linesOf("error")).toBeNull();
			await focus("note");
			expect(linesOf("error")).toEqual(["Too short"]);
		});
	});

	describe("in a Form", () => {
		it.each([
			{ name: "Enter in the text field", submit: "input" },
			{ name: "its button", submit: "submit" },
		])("hides the password as $name submits it, and sends the text", async ({ submit }) => {
			const { focus, press, shown, told } = await drawPasswordField(revealed);
			await focus(submit);
			await press("Enter");
			expect(shown()).toBe("•••");
			expect(told()).toEqual(["hidden:form-submit", 'submit:{"password":"abc","note":""}']);
		});

		it("sends what is in the text field, whose own name counts without the Field's", async () => {
			const { click, told } = await drawPasswordField({
				value: "abc",
				field: {},
				input: { name: "own" },
			});
			await click("submit");
			expect(told()).toEqual(['submit:{"own":"abc","note":""}']);
		});

		it("keeps the form from being submitted while a required one is empty", async () => {
			const { click, focused, linesOf, told } = await drawPasswordField({
				input: { required: true },
			});
			await click("submit");
			expect(told()).toEqual([]);
			expect(linesOf("error")).toEqual(["Enter a password"]);
			expect(focused()).toBe("input");
		});

		it.each([true, false])("goes back to where it was on a reset, from %j", async (first) => {
			const { click, focus, type, shown, toggleSays, told } = await drawPasswordField({
				defaultRevealed: first,
				input: { defaultValue: "abc" },
			});
			await focus("input");
			await type("d");
			await click("toggle");
			told();
			await click("reset");
			expect(shown()).toBe(first ? "abc" : "•••");
			expect(toggleSays()).toBe(first ? "hide(o)" : "show(-)");
			expect(told()).toEqual([`${first ? "shown" : "hidden"}:form-reset`]);
		});

		it("asks an app that holds the visibility at each submit and reset, which may refuse", async () => {
			const { click, shown, told } = await drawPasswordField({
				value: "abc",
				revealed: true,
				accepts: () => false,
			});
			await click("submit");
			expect(shown()).toBe("abc");
			await click("reset");
			expect(told().filter((entry) => !entry.startsWith("submit"))).toEqual([
				"hidden:form-submit",
				"shown:form-reset",
			]);
		});

		it("hides a password whose text field came after the form", async () => {
			const { props, act, click, shown } = await drawPasswordField({
				...revealed,
				hasInput: false,
			});
			props.hasInput = true;
			await act();
			await click("submit");
			expect(shown()).toBe("•••");
		});
	});
});
