// Toolbar.Button: a non-native button's keys, and a disabled button, focusable or not.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ToolbarCustomButton from "./fixtures/toolbar-custom-button.svelte";
import ToolbarFixture from "./fixtures/toolbar-demo.svelte";

describe("Toolbar.Button", () => {
	describe("prop: nativeButton", () => {
		it.each(["Space", "Enter"])(
			"custom element: dispatches real clicks from %s keyboard activation",
			async (key) => {
				const handleClick = vi.fn();
				const handleRenderClick = vi.fn();
				const handleCaptureClick = vi.fn();
				const handleAncestorClick = vi.fn();

				await render(ToolbarCustomButton, {
					onAncestorClick: handleAncestorClick,
					onRenderClick: handleRenderClick,
					onCaptureClick: handleCaptureClick,
					onButtonClick: handleClick,
				});

				const button = page.getByRole("button", { name: "Save" }).element();

				await userEvent.keyboard("[Tab]");
				await expect.element(button).toHaveFocus();

				await userEvent.keyboard(`[${key}]`);

				expect(handleCaptureClick).toHaveBeenCalledTimes(1);
				expect(handleRenderClick).toHaveBeenCalledTimes(1);
				expect(handleClick).toHaveBeenCalledTimes(1);
				expect(handleAncestorClick).toHaveBeenCalledTimes(1);
			},
		);
	});

	describe("prop: disabled", () => {
		it("disables the button", async () => {
			const handleClick = vi.fn();
			const handleMouseDown = vi.fn().mockName("handleMouseDown");
			const handlePointerDown = vi.fn();
			const handleKeyDown = vi.fn();

			await render(ToolbarFixture, {
				items: [
					{
						kind: "button",
						props: {
							disabled: true,
							onclick: handleClick,
							onmousedown: handleMouseDown,
							onpointerdown: handlePointerDown,
							onkeydown: handleKeyDown,
						},
					},
				],
			});

			const button = page.getByRole("button").element();

			expect(button).not.toHaveAttribute("disabled");
			expect(button).toHaveAttribute("data-disabled");
			expect(button).toHaveAttribute("aria-disabled", "true");

			await userEvent.click(button, { force: true });
			await userEvent.keyboard(`[Space]`);
			await userEvent.keyboard(`[Enter]`);
			expect(handleClick).toHaveBeenCalledTimes(0);
			expect(handleMouseDown).toHaveBeenCalledTimes(0);
			expect(handlePointerDown).toHaveBeenCalledTimes(0);
			expect(handleKeyDown).toHaveBeenCalledTimes(0);
		});

		it("uses the disabled attribute when focusableWhenDisabled is false", async () => {
			await render(ToolbarFixture, {
				items: [{ kind: "button", props: { disabled: true, focusableWhenDisabled: false } }],
			});

			const button = page.getByRole("button").element();

			expect(button).toHaveAttribute("disabled");
			expect(button).toHaveAttribute("data-disabled");
			expect(button).not.toHaveAttribute("aria-disabled");
		});

		it("allows hover handlers while blocking activation", async () => {
			const handleClick = vi.fn();
			const handleMouseMove = vi.fn();

			await render(ToolbarFixture, {
				items: [
					{
						kind: "button",
						props: { disabled: true, onclick: handleClick, onmousemove: handleMouseMove },
					},
				],
			});

			const button = page.getByRole("button").element();

			expect(button).not.toHaveAttribute("disabled");
			expect(button).toHaveAttribute("data-disabled");
			expect(button).toHaveAttribute("aria-disabled", "true");

			await userEvent.hover(button);

			expect(handleMouseMove).toHaveBeenCalled();

			await userEvent.click(button, { force: true });

			expect(handleClick).toHaveBeenCalledTimes(0);
		});
	});
});
