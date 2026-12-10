// PasswordField.Input: its type and autofill hint as the visibility changes, the defaults a password
// needs, the browser's own reveal button hidden, its id, and a value the app holds.
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import PasswordFieldDemo from "./fixtures/password-field-demo.svelte";
import PasswordFieldRender from "./fixtures/password-field-render.svelte";
import PasswordFieldUppercase from "./fixtures/password-field-uppercase.svelte";

/** The style element that hides the browser's own reveal button, if one is in the document. */
function hideNativeRevealStyle(): HTMLStyleElement | null {
	return (
		Array.from(document.querySelectorAll("style")).find((element) =>
			element.textContent?.includes(".sohedra-hide-native-reveal::-ms-reveal{display:none}"),
		) ?? null
	);
}

/** Records the `type` each change of `target`'s and its descendants' type attribute replaced. */
function recordReplacedTypes(target: Node, options: { skip?: Node } = {}): (string | null)[] {
	const replaced: (string | null)[] = [];
	const observer = new MutationObserver((records) => {
		for (const record of records) {
			if (record.target !== options.skip) {
				replaced.push(record.oldValue);
			}
		}
	});
	observer.observe(target, { subtree: true, attributeFilter: ["type"], attributeOldValue: true });
	onTestFinished(() => observer.disconnect());
	return replaced;
}

describe("PasswordField.Input", () => {
	it("passes the visibility to its state functions and data-revealed", async () => {
		const screen = await render(PasswordFieldDemo, {
			input: { class: (state: { revealed: boolean }) => (state.revealed ? "revealed" : "masked") },
		});
		const input = screen.getByRole("textbox", { name: "Password" });
		await expect.element(input).toHaveClass("masked");
		await expect.element(input).not.toHaveAttribute("data-revealed");

		await userEvent.click(screen.getByRole("button", { name: "Show password" }));

		await expect.element(input).toHaveClass("revealed");
		await expect.element(input).toHaveAttribute("data-revealed", "");
	});

	it("hides the browser's own reveal button", async () => {
		const screen = await render(PasswordFieldDemo, { showToggle: false });
		await expect
			.element(screen.getByRole("textbox", { name: "Password" }))
			.toHaveClass("sohedra-hide-native-reveal");
		expect(hideNativeRevealStyle()).not.toBe(null);
	});

	it("has the defaults a password needs", async () => {
		const screen = await render(PasswordFieldDemo);
		const input = screen.getByRole("textbox", { name: "Password" });
		await expect.element(input).toHaveAttribute("type", "password");
		await expect.element(input).toHaveAttribute("autocomplete", "current-password");
		await expect.element(input).toHaveAttribute("autocapitalize", "off");
		await expect.element(input).toHaveAttribute("autocorrect", "off");
		await expect.element(input).toHaveAttribute("spellcheck", "false");
	});

	it("takes the user's value for every default", async () => {
		const screen = await render(PasswordFieldDemo, {
			input: {
				autocomplete: "new-password",
				autocapitalize: "on",
				autocorrect: "on",
				spellcheck: true,
			},
		});
		const input = screen.getByRole("textbox", { name: "Password" });
		await expect.element(input).toHaveAttribute("autocomplete", "new-password");
		await expect.element(input).toHaveAttribute("autocapitalize", "on");
		await expect.element(input).toHaveAttribute("autocorrect", "on");
		await expect.element(input).toHaveAttribute("spellcheck", "true");
	});

	it("keeps the type the visibility gives over a `type` the user passes", async () => {
		const screen = await render(PasswordFieldDemo, {
			defaultRevealed: true,
			input: { type: "email" },
		});
		await expect
			.element(screen.getByRole("textbox", { name: "Password" }))
			.toHaveAttribute("type", "text");
	});

	it("turns autocomplete off while revealed and restores the hint when hidden again", async () => {
		const screen = await render(PasswordFieldDemo, { input: { autocomplete: "new-password" } });
		const input = screen.getByRole("textbox", { name: "Password" });
		const toggle = screen.getByRole("button", { name: "Show password" });
		await expect.element(input).toHaveAttribute("autocomplete", "new-password");

		await userEvent.click(toggle);
		await expect.element(input).toHaveAttribute("autocomplete", "off");

		await userEvent.click(toggle);
		await expect.element(input).toHaveAttribute("autocomplete", "new-password");
	});

	it("is disabled with data-disabled when the Root is disabled", async () => {
		const screen = await render(PasswordFieldDemo, { disabled: true });
		const input = screen.getByRole("textbox", { name: "Password" });
		await expect.element(input).toHaveAttribute("data-disabled", "");
		await expect.element(input).toBeDisabled();
	});

	describe("switching the type", () => {
		it("never switches back to password while the user types into a revealed input", async () => {
			const screen = await render(PasswordFieldDemo, { defaultRevealed: true });
			const input = screen.getByRole("textbox", { name: "Password" });
			await expect.element(input).toHaveAttribute("type", "text");
			// Writing the same type keeps the undo history; switching to password and back clears it.
			const replaced = recordReplacedTypes(input.element());

			await userEvent.type(input, "ab");

			await expect.element(input).toHaveValue("ab");
			expect(replaced).not.toContain("password");
		});

		it("makes an input that replaces another one while revealed a password first", async () => {
			const screen = await render(PasswordFieldRender, { mode: "keyed", step: 0 });
			await userEvent.click(screen.getByRole("button", { name: "Show password" }));
			const first = screen.getByRole("textbox").element();
			await expect.element(screen.getByRole("textbox")).toHaveAttribute("type", "text");
			const replaced = recordReplacedTypes(document.body, { skip: first });

			await screen.rerender({ step: 1 });

			const replacement = screen.getByRole("textbox");
			await expect.poll(() => replacement.element()).not.toBe(first);
			await expect.element(replacement).toHaveAttribute("type", "text");
			expect(replaced).toContain("password");
		});

		it("mounts as a password input and then follows the visibility", async () => {
			const onAttach = vi.fn();
			const screen = await render(PasswordFieldRender, {
				mode: "probe",
				root: { defaultRevealed: true },
				onAttach,
			});

			await expect.element(screen.getByRole("textbox")).toHaveAttribute("type", "text");
			expect(onAttach.mock.calls[0]?.[0]).toBe("password");
		});
	});

	describe("id", () => {
		it("takes its own id, which a label and the toggle name", async () => {
			const screen = await render(PasswordFieldDemo, {
				nativeLabel: "Password",
				input: { id: "password", name: "password" },
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			await expect.element(input).toHaveAttribute("id", "password");
			await expect
				.element(screen.getByRole("button", { name: "Show password" }))
				.toHaveAttribute("aria-controls", "password");
		});

		it("prefers its own id over the Root's", async () => {
			const screen = await render(PasswordFieldDemo, { id: "root-id", input: { id: "input-id" } });
			await expect
				.element(screen.getByRole("textbox", { name: "Password" }))
				.toHaveAttribute("id", "input-id");
			await expect
				.element(screen.getByRole("button", { name: "Show password" }))
				.toHaveAttribute("aria-controls", "input-id");
		});

		it("keeps an id its render snippet sets and points the toggle at it", async () => {
			const screen = await render(PasswordFieldRender, { mode: "own-id", root: { id: "root-id" } });
			await expect.element(screen.getByRole("textbox")).toHaveAttribute("id", "actual");
			await expect
				.element(screen.getByRole("button", { name: "Show password" }))
				.toHaveAttribute("aria-controls", "actual");
		});
	});

	describe("a value the app holds", () => {
		it("shows the value the app stores, which may differ from the typed one", async () => {
			const onValueChange = vi.fn();
			const screen = await render(PasswordFieldUppercase, { onValueChange });
			const input = screen.getByRole("textbox", { name: "Password" });

			await userEvent.fill(input, "secret");

			await expect.poll(() => onValueChange.mock.lastCall?.[0]).toBe("secret");
			await expect.element(input).toHaveValue("SECRET");
		});
	});
});
