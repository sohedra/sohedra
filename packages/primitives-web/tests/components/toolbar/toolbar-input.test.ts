// Toolbar.Input: pointer presses while disabled, the arrow keys leaving and entering the input, and
// a disabled input in the navigation.

import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ToolbarFixture from "./fixtures/toolbar-demo.svelte";

describe("Toolbar.Input", () => {
	describe("pointer interactions", () => {
		it("does not steal focus while disabled and becomes pointer-focusable when enabled", async () => {
			const items = (disabled: boolean) => [
				{ kind: "button" as const, props: { "data-testid": "button" } },
				{ kind: "input" as const, props: { "data-testid": "input", disabled } },
			];
			const screen = await render(ToolbarFixture, { items: items(true) });
			const button = page.getByTestId("button").element();
			const input = page.getByTestId("input").element();

			await userEvent.keyboard("[Tab]");
			await expect.element(button).toHaveFocus();

			await userEvent.click(input, { force: true });
			await expect.element(button).toHaveFocus();

			await screen.rerender({ items: items(false) });
			await userEvent.click(input, { force: true });
			await expect.element(input).toHaveFocus();
		});

		it("prevents click default actions while disabled", async () => {
			const items = (disabled: boolean) => [
				{ kind: "input" as const, props: { type: "checkbox", disabled } },
			];
			const screen = await render(ToolbarFixture, { items: items(true) });
			const input = page.getByRole("checkbox").element();

			await userEvent.click(input, { force: true });
			expect(input).not.toBeChecked();

			await screen.rerender({ items: items(false) });
			await userEvent.click(input, { force: true });
			expect(input).toBeChecked();
		});
	});

	describe("keyboard navigation", () => {
		it.each([
			["ltr", "ArrowRight", "ArrowLeft"],
			["rtl", "ArrowLeft", "ArrowRight"],
		] as const)(
			"respects caret and selection boundaries in horizontal %s toolbars",
			async (direction, nextKey, previousKey) => {
				// The page's `dir` matches the DirectionProvider, as an app sets it: the input's caret
				// follows its own text direction, which it inherits from the page.
				await render(ToolbarFixture, {
					direction,
					dir: direction,
					root: { orientation: "horizontal" },
					items: [
						{ kind: "button", props: { "data-testid": "before" } },
						{ kind: "input", props: { defaultValue: "abcd" } },
						{ kind: "button", props: { "data-testid": "after" } },
					],
				});
				const input = page.getByRole("textbox").element() as HTMLInputElement;
				const before = page.getByTestId("before").element();
				const after = page.getByTestId("after").element();

				await userEvent.keyboard("[Tab]");
				await userEvent.keyboard(`[${nextKey}]`);
				await expect.element(input).toHaveFocus();

				input.setSelectionRange(1, 3);
				await userEvent.keyboard(`[${nextKey}]`);
				await expect.element(input).toHaveFocus();

				input.setSelectionRange(2, 2);
				await userEvent.keyboard(`[ShiftLeft>][${nextKey}][/ShiftLeft]`);
				await expect.element(input).toHaveFocus();

				const nextBoundary =
					direction === "rtl" || nextKey === "ArrowRight" ? input.value.length : 0;
				input.setSelectionRange(nextBoundary, nextBoundary);
				await userEvent.keyboard(`[${nextKey}]`);
				await expect.element(after).toHaveFocus();

				await userEvent.keyboard(`[${previousKey}]`);
				await expect.element(input).toHaveFocus();
				const previousBoundary =
					direction === "rtl" || previousKey === "ArrowLeft" ? 0 : input.value.length;
				input.setSelectionRange(previousBoundary, previousBoundary);
				await userEvent.keyboard(`[${previousKey}]`);
				await expect.element(before).toHaveFocus();
			},
		);

		// when navigating through RTL text in real browsers the arrow keys for
		// moving the text insertion cursor is also reversed from LTR but this doesn't
		// work with testing library
		it.each<{ orientation: Orientation; nextKey: string; prevKey: string }>([
			{ orientation: "horizontal", nextKey: "ArrowRight", prevKey: "ArrowLeft" },
			{ orientation: "vertical", nextKey: "ArrowDown", prevKey: "ArrowUp" },
		])("orientation: $orientation", async ({ orientation, nextKey, prevKey }) => {
			await render(ToolbarFixture, {
				root: { orientation },
				items: [
					{ kind: "button" },
					{ kind: "input", props: { defaultValue: "abcd" } },
					{ kind: "button" },
				],
			});
			const input = page.getByRole("textbox").element() as HTMLInputElement;
			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];

			await userEvent.keyboard("[Tab]");
			await expect.element(button1).toHaveFocus();

			await userEvent.keyboard(`[${nextKey}]`);
			await expect.element(input).toHaveFocus();

			// Firefox doesn't support document.getSelection() in inputs
			expect(input.selectionStart).toBe(0);
			expect(input.selectionEnd).toBe(4);

			await userEvent.keyboard(`[${"ArrowRight"}]`);
			await userEvent.keyboard(`[${nextKey}]`);

			await expect.element(button2).toHaveFocus();

			await userEvent.keyboard(`[${prevKey}]`);
			await expect.element(input).toHaveFocus();

			await userEvent.keyboard(`[${"ArrowLeft"}]`);
			await userEvent.keyboard(`[${prevKey}]`);

			await expect.element(button1).toHaveFocus();
		});
	});

	describe("disabled", () => {
		it("does not trap keyboard focus when disabled", async () => {
			await render(ToolbarFixture, {
				after: true,
				items: [
					{ kind: "button", props: { "data-testid": "button" } },
					{ kind: "input", props: { defaultValue: "abcd", disabled: true } },
				],
			});

			const button = page.getByTestId("button").element();
			const input = page.getByRole("textbox").element();
			const after = page.getByTestId("after").element();

			await userEvent.keyboard("[Tab]");
			await expect.element(button).toHaveFocus();

			await userEvent.keyboard(`[${"ArrowRight"}]`);
			await expect.element(input).toHaveFocus();

			// Tab must leave the toolbar instead of being trapped on the disabled input
			await userEvent.keyboard("[Tab]");
			await expect.element(after).toHaveFocus();

			await userEvent.keyboard("[ShiftLeft>][Tab][/ShiftLeft]");
			await expect.element(input).toHaveFocus();
		});

		it("does not block vertical roving focus when disabled", async () => {
			await render(ToolbarFixture, {
				root: { orientation: "vertical" },
				items: [
					{ kind: "button", props: { "data-testid": "button1" } },
					{ kind: "input", props: { defaultValue: "abcd", disabled: true } },
					{ kind: "button", props: { "data-testid": "button2" } },
				],
			});

			const input = page.getByRole("textbox").element();
			const button1 = page.getByTestId("button1").element();
			const button2 = page.getByTestId("button2").element();

			await userEvent.keyboard("[Tab]");
			await expect.element(button1).toHaveFocus();

			await userEvent.keyboard(`[${"ArrowDown"}]`);
			await expect.element(input).toHaveFocus();

			// ArrowDown must move roving focus past the disabled input
			await userEvent.keyboard(`[${"ArrowDown"}]`);
			await expect.element(button2).toHaveFocus();

			await userEvent.keyboard(`[${"ArrowUp"}]`);
			await expect.element(input).toHaveFocus();

			await userEvent.keyboard(`[${"ArrowUp"}]`);
			await expect.element(button1).toHaveFocus();
		});
	});
});
