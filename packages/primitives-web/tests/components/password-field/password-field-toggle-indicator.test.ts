// PasswordField.ToggleIndicator: hidden from assistive technology, when it renders for each
// `match`, which disabled state it shows, its enter and exit animations, and its error outside a
// Root.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { PasswordField } from "#lib/components/password-field/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { injectStyle } from "../../kit/kit-style.js";
import PasswordFieldDemo from "./fixtures/password-field-demo.svelte";

describe("PasswordField.ToggleIndicator", () => {
	it("throws an error that names its Root when it renders outside one", async () => {
		const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
		try {
			await expect(render(PasswordField.ToggleIndicator)).rejects.toThrow(
				"Sohedra: <PasswordField.ToggleIndicator> must be placed within <PasswordField.Root>.",
			);
		} finally {
			consoleError.mockRestore();
		}
	});

	it("is hidden from assistive technology", async () => {
		const screen = await render(PasswordFieldDemo, { defaultRevealed: true, indicator: {} });
		await expect.element(screen.getByTestId("indicator")).toHaveAttribute("aria-hidden", "true");
	});

	it("stays mounted without match and shows the visibility through data-revealed", async () => {
		const screen = await render(PasswordFieldDemo, { indicator: {} });
		const toggle = screen.getByRole("button", { name: "Show password" });
		const indicator = screen.getByTestId("indicator").element();
		await expect.element(screen.getByTestId("indicator")).not.toHaveAttribute("data-revealed");

		await userEvent.click(toggle);
		await expect.element(screen.getByTestId("indicator")).toHaveAttribute("data-revealed", "");
		expect(screen.getByTestId("indicator").element()).toBe(indicator);

		await userEvent.click(toggle);
		await expect.element(screen.getByTestId("indicator")).not.toHaveAttribute("data-revealed");
		expect(screen.getByTestId("indicator").element()).toBe(indicator);
	});

	describe("disabled", () => {
		it.each([
			{ name: "its toggle is disabled", rootDisabled: false, toggleDisabled: true, disabled: true },
			{ name: "the Root is disabled", rootDisabled: true, toggleDisabled: false, disabled: true },
			{ name: "neither is disabled", rootDisabled: false, toggleDisabled: false, disabled: false },
		])("inside a toggle, shows disabled: $disabled when $name", async (row) => {
			const screen = await render(PasswordFieldDemo, {
				disabled: row.rootDisabled,
				toggle: { disabled: row.toggleDisabled },
				indicator: {
					class: (state: { disabled: boolean }) => (state.disabled ? "disabled" : "enabled"),
				},
			});
			const indicator = screen.getByTestId("indicator");
			await expect.element(indicator).toHaveClass(row.disabled ? "disabled" : "enabled");
			expect(indicator.element().hasAttribute("data-disabled")).toBe(row.disabled);
		});

		it.each([{ rootDisabled: true }, { rootDisabled: false }])(
			"outside a toggle, follows the Root's disabled: $rootDisabled",
			async ({ rootDisabled }) => {
				const screen = await render(PasswordFieldDemo, {
					disabled: rootDisabled,
					showToggle: false,
					looseIndicator: {},
				});
				const indicator = screen.getByTestId("indicator");
				await expect.element(indicator).toBeInTheDocument();
				expect(indicator.element().hasAttribute("data-disabled")).toBe(rootDisabled);
			},
		);
	});

	describe("prop: match", () => {
		it.each([
			{ name: "revealed", match: "on" as const, shownAtFirst: false },
			{ name: "hidden", match: "off" as const, shownAtFirst: true },
		])("renders only while the password is $name", async ({ match, shownAtFirst }) => {
			const screen = await render(PasswordFieldDemo, { indicator: { match } });
			const toggle = screen.getByRole("button", { name: "Show password" });
			const shown = () => screen.getByTestId("indicator").query() !== null;

			await expect.poll(shown).toBe(shownAtFirst);
			await userEvent.click(toggle);
			await expect.poll(shown).toBe(!shownAtFirst);
			await userEvent.click(toggle);
			await expect.poll(shown).toBe(shownAtFirst);
		});
	});

	describe("animations", () => {
		it("has data-starting-style as it mounts", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const screen = await render(PasswordFieldDemo, { indicator: { match: "on" } });
			await expect.element(screen.getByTestId("indicator")).not.toBeInTheDocument();

			// Dispatched, so the starting-style render is still there to read.
			dispatch(screen.getByRole("button", { name: "Show password" }), "click");

			expect(screen.getByTestId("indicator").element()).toHaveAttribute("data-starting-style", "");
			await expect
				.element(screen.getByTestId("indicator"))
				.not.toHaveAttribute("data-starting-style");
		});

		it("has data-ending-style before it unmounts", async () => {
			injectStyle(
				"@keyframes password-indicator-out { to { opacity: 0; } } .animated-indicator[data-ending-style] { animation: password-indicator-out 1ms; }",
			);
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const screen = await render(PasswordFieldDemo, {
				defaultRevealed: true,
				indicator: { match: "on", class: "animated-indicator" },
			});
			await expect
				.element(screen.getByTestId("indicator"))
				.not.toHaveAttribute("data-ending-style");

			// Dispatched: a real click can take a frame, long enough for the 1 ms animation to end.
			dispatch(screen.getByRole("button", { name: "Show password" }), "click");

			expect(screen.getByTestId("indicator").element()).toHaveAttribute("data-ending-style", "");
			await expect.element(screen.getByTestId("indicator")).not.toBeInTheDocument();
		});
	});
});
