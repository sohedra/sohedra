import { describe, expect, it } from "vitest";

import { drawPasswordField } from "../../kit/kit-password-field.js";

describe("PasswordField.Toggle", () => {
	it("reveals and hides the password, and its indicators say which", async () => {
		const { click, shown, toggleSays, told } = await drawPasswordField({ value: "abc" });
		expect(toggleSays()).toBe("show(-)");
		await click("toggle");
		expect([shown(), toggleSays()]).toEqual(["abc", "hide(o)"]);
		await click("toggle");
		expect([shown(), toggleSays()]).toEqual(["•••", "show(-)"]);
		expect(told()).toEqual(["shown:none", "hidden:none"]);
	});

	it.each(["Enter", "Space"] as const)("is pressed by %s, and keeps focus", async (key) => {
		const { focus, press, shown, focused } = await drawPasswordField({ value: "abc" });
		await focus("input");
		await press("Tab");
		await press(key);
		expect(shown()).toBe("abc");
		expect(focused()).toBe("toggle");
	});

	describe("pressed with the mouse", () => {
		it("leaves focus and the caret in the text field", async () => {
			const { focus, press, click, type, focused, caretIn, shown } = await drawPasswordField({
				value: "hunter2",
			});
			await focus("input");
			await press("Left");
			await press("Left");
			await click("toggle");
			expect(focused()).toBe("input");
			expect(caretIn("input")).toBe(5);
			await type("X");
			expect(shown()).toBe("hunteXr2");
		});

		it("leaves them there after the text field got another id", async () => {
			const { props, act, focus, click, focused } = await drawPasswordField({
				input: { id: "first" },
			});
			await focus("first");
			props.input = { id: "second" };
			await act();
			await click("toggle");
			expect(focused()).toBe("second");
		});

		it.each([
			{ name: "nothing has focus", first: null, toggle: "toggle" },
			{ name: "something else has it", first: "note", toggle: "toggle" },
			{ name: "another password has it", first: "input", toggle: "new toggle" },
		])("takes focus itself when $name", async ({ first, toggle }) => {
			const { focus, click, focused } = await drawPasswordField({ second: true });
			if (first) {
				await focus(first);
			}
			await click(toggle);
			expect(focused()).toBe(toggle);
		});
	});

	it("does nothing while it is disabled, and the text field goes on", async () => {
		const { click, focus, press, type, shown, focused, told } = await drawPasswordField({
			value: "ab",
			toggle: { disabled: true },
		});
		await click("toggle");
		await focus("input");
		await type("c");
		await press("Tab");
		expect(focused()).toBe("note");
		expect(shown()).toBe("•••");
		expect(told()).toEqual(['"abc":none']);
	});

	it("submits nothing", async () => {
		const { click, told } = await drawPasswordField();
		await click("toggle");
		expect(told()).toEqual(["shown:none"]);
	});
});
