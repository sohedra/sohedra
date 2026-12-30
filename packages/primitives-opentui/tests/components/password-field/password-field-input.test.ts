import { describe, expect, it } from "vitest";

import { type AppProps, drawPasswordField } from "../../kit/kit-password-field.js";

/** Drags the mouse over the whole text field. */
async function selectByMouse({
	hold,
	moveTo,
	letGo,
}: Awaited<ReturnType<typeof drawPasswordField>>) {
	await hold("input");
	await moveTo("input", { dx: 10 });
	await letGo("input", { dx: 10 });
}

describe("PasswordField.Input", () => {
	describe("while the password is hidden", () => {
		it("shows a bullet for each character as it is typed, and the app has the text", async () => {
			const { focus, type, shown, app, told } = await drawPasswordField({ value: "ab" });
			expect(shown()).toBe("••");
			await focus("input");
			await type("c");
			expect(shown()).toBe("•••");
			expect(app.held().value).toBe("abc");
			expect(told()).toEqual(['"abc":none']);
		});

		it("shows two for a wide character, and only those in view of a long text", async () => {
			const { focus, type, paste, press, shown, linesOf } = await drawPasswordField();
			await focus("input");
			await type("日a");
			expect(shown()).toBe("•••");
			await paste("a-very-long-secret");
			await press("Home");
			expect(linesOf("group")![0]).toBe(">••••••••••••show");
		});

		it("takes a text longer than OpenTUI's own limit", async () => {
			const { focus, paste, app } = await drawPasswordField();
			await focus("input");
			await paste("x".repeat(1500));
			expect(app.held().value).toHaveLength(1500);
		});

		it("is edited at the caret, by OpenTUI's own keys and a paste", async () => {
			const { focus, press, type, paste, app, caretIn } = await drawPasswordField({
				value: "secret",
			});
			await focus("input");
			await press("Home");
			await press("Delete");
			await type("S");
			expect(caretIn("input")).toBe(1);
			await press("End");
			await paste("-1\n");
			expect(app.held().value).toBe("Secret-1");
		});

		it("can't be selected with the mouse", async () => {
			const field = await drawPasswordField({ value: "hunter2" });
			await selectByMouse(field);
			expect(field.selected()).toBe("");
			await field.click("toggle");
			await selectByMouse(field);
			expect(field.selected()).toContain("hunter2");
		});

		it("drops what was selected as it hides, whatever its own `selectable` says then", async () => {
			const field = await drawPasswordField({ value: "hunter2", defaultRevealed: true });
			await selectByMouse(field);
			expect(field.selected()).toContain("hunter2");
			await field.press("Enter");
			expect(field.selected()).toBe("");
			field.props.input = { selectable: true };
			await field.act();
			await selectByMouse(field);
			expect(field.selected()).toBe("");
		});

		it.each([1, 0.5])("draws its bullets in the text's colors at opacity %d", async (opacity) => {
			const input: AppProps["input"] = {
				opacity,
				textColor: "#ffff00",
				backgroundColor: "#00ff00",
				focusedTextColor: "#0000ff",
				focusedBackgroundColor: "#ff0000",
			};
			const colorsOf = async (defaultRevealed: boolean) => {
				const { focus, colors } = await drawPasswordField({ value: "ab", defaultRevealed, input });
				const blurred = colors();
				await focus("input");
				return [blurred, colors()];
			};
			expect(await colorsOf(false)).toEqual(await colorsOf(true));
		});
	});

	it("shows its placeholder while it is empty, hidden or not", async () => {
		const { shown, click } = await drawPasswordField();
		expect(shown()).toBe("Password");
		await click("toggle");
		expect(shown()).toBe("Password");
	});

	it("shows the text the app sets over a typed one", async () => {
		const { props, act, focus, type, shown } = await drawPasswordField({
			defaultRevealed: true,
			value: "",
		});
		await focus("input");
		await type("abc");
		props.value = "vaulted";
		await act();
		expect(shown()).toBe("vaulted");
	});

	it("keeps its value for an app that cancels the change", async () => {
		const { focus, type, shown, app } = await drawPasswordField({
			defaultRevealed: true,
			value: "ab",
			input: { onValueChange: (_, details) => details.cancel() },
		});
		await focus("input");
		await type("c");
		expect(shown()).toBe("ab");
		expect(app.held().value).toBe("ab");
	});

	it("starts from `defaultValue`", async () => {
		const { shown, says } = await drawPasswordField({ input: { defaultValue: "abc" } });
		expect(shown()).toBe("•••");
		expect(says()).toEqual(["filled"]);
	});

	it("is shown as text from the first, when it comes to a password that is revealed", async () => {
		const { props, act, shown } = await drawPasswordField({
			value: "abc",
			defaultRevealed: true,
			hasInput: false,
		});
		props.hasInput = true;
		await act();
		expect(shown()).toBe("abc");
	});
});
