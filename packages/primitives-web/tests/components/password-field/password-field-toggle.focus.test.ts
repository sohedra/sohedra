// PasswordField.Toggle and focus: a pointer press keeps focus and the selection in a focused input
// (in a closed shadow root too), and otherwise focus goes to the toggle, as with the keyboard.
import { flushSync, mount, unmount } from "svelte";
import { describe, expect, it, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import { commands, page, server, userEvent } from "vitest/browser";

import { focusVisibly } from "../../kit/kit-keyboard.js";
import PasswordFieldDemo from "./fixtures/password-field-demo.svelte";

describe("PasswordField.Toggle", () => {
	describe("focus", () => {
		it("keeps focus and the selection in the input when pressed with a pointer", async () => {
			onTestFinished(() => commands.parkPointer());
			const screen = await render(PasswordFieldDemo, { input: { defaultValue: "hunter2" } });
			const input = screen.getByRole("textbox", { name: "Password" });
			const element = document.querySelector("input")!;
			element.focus();
			element.setSelectionRange(2, 4);

			await userEvent.click(screen.getByRole("button", { name: "Show password" }));

			await expect.element(input).toHaveAttribute("type", "text");
			await expect.element(input).toHaveFocus();
			// Focus never leaves the input, and the browser keeps the selection across the type swap.
			expect(element.selectionStart).toBe(2);
			expect(element.selectionEnd).toBe(4);
		});

		it("keeps focus in the input when pressed with a pointer inside a closed shadow root", async () => {
			onTestFinished(() => commands.parkPointer());
			const host = document.body.appendChild(document.createElement("div"));
			onTestFinished(() => host.remove());
			const shadowRoot = host.attachShadow({ mode: "closed" });
			const container = shadowRoot.appendChild(document.createElement("div"));
			// Mounted by Svelte: the test renderer can't render into a closed shadow root.
			const app = mount(PasswordFieldDemo, { target: container });
			onTestFinished(() => void unmount(app));
			flushSync();
			const input = shadowRoot.querySelector("input")!;
			input.focus();
			expect(shadowRoot.activeElement).toBe(input);

			// A locator can't reach into a closed shadow root, so the host is pressed where the toggle is.
			const toggleBox = shadowRoot.querySelector("button")!.getBoundingClientRect();
			const hostBox = host.getBoundingClientRect();
			await userEvent.click(page.elementLocator(host), {
				position: {
					x: toggleBox.left - hostBox.left + toggleBox.width / 2,
					y: toggleBox.top - hostBox.top + toggleBox.height / 2,
				},
			});

			await expect.poll(() => input.type).toBe("text");
			expect(shadowRoot.activeElement).toBe(input);
		});

		// WebKit never focuses a button a pointer presses.
		it.skipIf(server.browser === "webkit")(
			"moves focus to the toggle when pressed while the input isn't focused",
			async () => {
				onTestFinished(() => commands.parkPointer());
				const screen = await render(PasswordFieldDemo);
				const toggle = screen.getByRole("button", { name: "Show password" });

				await userEvent.click(toggle);

				await expect.element(toggle).toHaveFocus();
				await expect
					.element(screen.getByRole("textbox", { name: "Password" }))
					.toHaveAttribute("type", "text");
			},
		);

		it("keeps focus on the toggle when pressed with the keyboard", async () => {
			const screen = await render(PasswordFieldDemo);
			const toggle = screen.getByRole("button", { name: "Show password" });
			focusVisibly(toggle.element());
			await expect.element(toggle).toHaveFocus();

			await userEvent.keyboard("[Space]");

			await expect.element(toggle).toHaveFocus();
			await expect
				.element(screen.getByRole("textbox", { name: "Password" }))
				.toHaveAttribute("type", "text");
		});
	});
});
