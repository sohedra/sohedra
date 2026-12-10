// A disabled Button, native and as a span: whether it stays in the tab order, the attributes
// that say it is disabled, and what it blocks. A press on a disabled element is forced: a real
// pointer presses it instead of waiting for it to be enabled.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { ButtonDataAttributes } from "#lib/components/button/index.js";

import ButtonDemo from "./fixtures/button-demo.svelte";
import ButtonDisablesItself from "./fixtures/button-disables-itself.svelte";

/** Spies for the handlers a disabled button blocks. */
function blockedHandlers() {
	return {
		onclick: vi.fn(),
		onmousedown: vi.fn(),
		onpointerdown: vi.fn(),
		onkeydown: vi.fn(),
	};
}

describe("Button", () => {
	describe("prop: disabled", () => {
		it("native button: uses the disabled attribute and is not focusable", async () => {
			const handlers = blockedHandlers();
			const screen = await render(ButtonDemo, { disabled: true, ...handlers });
			const button = screen.getByRole("button");

			await expect.element(button).toHaveAttribute("disabled");
			await expect.element(button).toHaveAttribute(ButtonDataAttributes.disabled);
			await expect.element(button).not.toHaveAttribute("aria-disabled");

			await userEvent.keyboard("[Tab]");
			await expect.element(button).not.toHaveFocus();

			await userEvent.click(button, { force: true });
			await userEvent.keyboard("[Space]");
			await userEvent.keyboard("[Enter]");

			expect(handlers.onclick.mock.calls.length).toBe(0);
			expect(handlers.onmousedown.mock.calls.length).toBe(0);
			expect(handlers.onpointerdown.mock.calls.length).toBe(0);
			expect(handlers.onkeydown.mock.calls.length).toBe(0);
		});

		it("custom element: applies aria-disabled and is not focusable", async () => {
			const handlers = blockedHandlers();
			const screen = await render(ButtonDemo, {
				disabled: true,
				nativeButton: false,
				as: "span",
				label: "Save",
				...handlers,
			});
			const button = screen.getByRole("button");

			await expect.element(button).not.toHaveAttribute("disabled");
			await expect.element(button).toHaveAttribute(ButtonDataAttributes.disabled);
			await expect.element(button).toHaveAttribute("aria-disabled", "true");
			await expect.element(button).toHaveAttribute("tabindex", "-1");

			await userEvent.keyboard("[Tab]");
			await expect.element(button).not.toHaveFocus();

			await userEvent.click(button, { force: true });
			await userEvent.keyboard("[Space]");
			await userEvent.keyboard("[Enter]");

			expect(handlers.onclick.mock.calls.length).toBe(0);
			expect(handlers.onmousedown.mock.calls.length).toBe(0);
			expect(handlers.onpointerdown.mock.calls.length).toBe(0);
			expect(handlers.onkeydown.mock.calls.length).toBe(0);
		});
	});

	describe("prop: focusableWhenDisabled", () => {
		it("native button: prevents interactions but remains focusable", async () => {
			const handlers = blockedHandlers();
			const screen = await render(ButtonDemo, {
				disabled: true,
				focusableWhenDisabled: true,
				...handlers,
			});
			const button = screen.getByRole("button");

			await expect.element(button).not.toHaveAttribute("disabled");
			await expect.element(button).toHaveAttribute(ButtonDataAttributes.disabled);
			await expect.element(button).toHaveAttribute("aria-disabled", "true");
			await expect.element(button).toHaveAttribute("tabindex", "0");

			await userEvent.keyboard("[Tab]");
			await expect.element(button).toHaveFocus();

			await userEvent.click(button, { force: true });
			await userEvent.keyboard("[Space]");
			await userEvent.keyboard("[Enter]");

			expect(handlers.onclick.mock.calls.length).toBe(0);
			expect(handlers.onmousedown.mock.calls.length).toBe(0);
			expect(handlers.onpointerdown.mock.calls.length).toBe(0);
			expect(handlers.onkeydown.mock.calls.length).toBe(0);
		});

		it("native button: allows hover handlers while blocking activation", async () => {
			const handleClick = vi.fn();
			const handleMouseMove = vi.fn();
			const screen = await render(ButtonDemo, {
				disabled: true,
				focusableWhenDisabled: true,
				onclick: handleClick,
				onmousemove: handleMouseMove,
			});
			const button = screen.getByRole("button");

			await expect.element(button).not.toHaveAttribute("disabled");
			await expect.element(button).toHaveAttribute(ButtonDataAttributes.disabled);
			await expect.element(button).toHaveAttribute("aria-disabled", "true");

			await userEvent.hover(button);

			expect(handleMouseMove).toHaveBeenCalled();

			await userEvent.click(button, { force: true });

			expect(handleClick).toHaveBeenCalledTimes(0);
		});

		it("keeps focus and suppresses interactions after becoming disabled", async () => {
			const handleClick = vi.fn();
			const screen = await render(ButtonDisablesItself, { onClick: handleClick });
			const button = screen.getByRole("button", { name: "Save" });

			await userEvent.keyboard("[Tab]");
			await expect.element(button).toHaveFocus();

			await userEvent.click(button);

			expect(handleClick).toHaveBeenCalledTimes(1);
			await expect.element(button).toHaveFocus();
			await expect.element(button).toHaveAttribute("aria-disabled", "true");

			await userEvent.click(button, { force: true });
			await userEvent.keyboard("[Enter]");
			await userEvent.keyboard("[Space]");

			expect(handleClick).toHaveBeenCalledTimes(1);
			await expect.element(button).toHaveFocus();
		});

		it("custom element: prevents interactions but remains focusable", async () => {
			const handlers = blockedHandlers();
			const screen = await render(ButtonDemo, {
				disabled: true,
				focusableWhenDisabled: true,
				nativeButton: false,
				as: "span",
				label: "Save",
				...handlers,
			});
			const button = screen.getByRole("button");

			await expect.element(button).not.toHaveAttribute("disabled");
			await expect.element(button).toHaveAttribute(ButtonDataAttributes.disabled);
			await expect.element(button).toHaveAttribute("aria-disabled", "true");
			await expect.element(button).toHaveAttribute("tabindex", "0");

			await userEvent.keyboard("[Tab]");
			await expect.element(button).toHaveFocus();

			await userEvent.click(button, { force: true });
			await userEvent.keyboard("[Space]");
			await userEvent.keyboard("[Enter]");

			expect(handlers.onclick.mock.calls.length).toBe(0);
			expect(handlers.onmousedown.mock.calls.length).toBe(0);
			expect(handlers.onpointerdown.mock.calls.length).toBe(0);
			expect(handlers.onkeydown.mock.calls.length).toBe(0);
		});
	});
});
