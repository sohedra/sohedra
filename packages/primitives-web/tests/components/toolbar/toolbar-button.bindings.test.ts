// Toolbar.Button rendering other parts through its `render` snippet: a Switch, a Menu.Trigger, a
// Select.Trigger, a Popover.Trigger, a Dialog.Trigger and an AlertDialog.Trigger, with their
// interactions and disabled states.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ToolbarRenderParts from "./fixtures/toolbar-render-parts.svelte";

const NATIVE_BUTTON_ERROR =
	"Sohedra: A component that acts as a button expected a native <button> because " +
	"the `nativeButton` prop is true. Rendering a non-<button> removes native button semantics, " +
	"which can impact forms and accessibility. Use a real <button> in the `render` snippet, or " +
	"set `nativeButton` to `false`.";

const NON_NATIVE_BUTTON_ERROR =
	"Sohedra: A component that acts as a button expected a non-<button> because " +
	"the `nativeButton` prop is false. Rendering a <button> keeps native behavior while Sohedra " +
	"applies non-native attributes and handlers, which can add unintended extra attributes " +
	"(such as `role` or `aria-disabled`). Use a non-<button> in the `render` snippet, or set " +
	"`nativeButton` to `true`.";

describe("Toolbar.Button", () => {
	describe("rendering other Sohedra components", () => {
		describe("Switch", () => {
			it("renders a switch", async () => {
				vi.spyOn(console, "error")
					.mockName("console.error")
					.mockImplementation(() => {});

				await render(ToolbarRenderParts, {
					scenario: "switch",
					button: { "data-testid": "button" },
				});

				expect(console.error).toHaveBeenCalledTimes(1);
				expect(console.error).toHaveBeenCalledWith(expect.stringContaining(NATIVE_BUTTON_ERROR));

				expect(page.getByTestId("button").element()).toBe(page.getByRole("switch").element());
			});

			it("handles interactions", async () => {
				vi.spyOn(console, "error")
					.mockName("console.error")
					.mockImplementation(() => {});

				const handleCheckedChange = vi.fn();
				const handleClick = vi.fn();
				await render(ToolbarRenderParts, {
					scenario: "switch",
					button: { onclick: handleClick },
					inner: {
						defaultChecked: false,
						onCheckedChange: handleCheckedChange,
					},
				});

				expect(console.error).toHaveBeenCalledTimes(1);
				expect(console.error).toHaveBeenCalledWith(expect.stringContaining(NATIVE_BUTTON_ERROR));

				const switchElement = page.getByRole("switch").element();
				expect(switchElement).toHaveAttribute("data-unchecked");

				await userEvent.keyboard("[Tab]");
				expect(switchElement).toHaveAttribute("tabindex", "0");

				await userEvent.click(switchElement);
				expect(handleCheckedChange).toHaveBeenCalledTimes(1);
				expect(handleClick).toHaveBeenCalledTimes(1);
				expect(switchElement).toHaveAttribute("data-checked");

				await userEvent.keyboard("[Enter]");
				expect(handleCheckedChange).toHaveBeenCalledTimes(2);
				expect(handleClick).toHaveBeenCalledTimes(2);
				expect(switchElement).toHaveAttribute("data-unchecked");

				await userEvent.keyboard("[Space]");
				expect(handleCheckedChange).toHaveBeenCalledTimes(3);
				expect(handleClick).toHaveBeenCalledTimes(3);
				expect(switchElement).toHaveAttribute("data-checked");
			});

			it("disabled state", async () => {
				vi.spyOn(console, "error")
					.mockName("console.error")
					.mockImplementation(() => {});

				const handleCheckedChange = vi.fn();
				const handleClick = vi.fn();
				await render(ToolbarRenderParts, {
					scenario: "switch",
					button: { disabled: true, onclick: handleClick },
					inner: { onCheckedChange: handleCheckedChange },
				});

				expect(console.error).toHaveBeenCalledTimes(1);
				expect(console.error).toHaveBeenCalledWith(expect.stringContaining(NATIVE_BUTTON_ERROR));

				const switchElement = page.getByRole("switch").element();

				expect(switchElement).not.toHaveAttribute("disabled");
				expect(switchElement).toHaveAttribute("data-disabled");
				expect(switchElement).toHaveAttribute("aria-disabled", "true");

				await userEvent.keyboard("[Tab]");
				expect(switchElement).toHaveAttribute("tabindex", "0");

				await userEvent.keyboard("[Enter]");
				expect(handleCheckedChange).toHaveBeenCalledTimes(0);
				expect(handleClick).toHaveBeenCalledTimes(0);

				await userEvent.keyboard("[Space]");
				expect(handleCheckedChange).toHaveBeenCalledTimes(0);
				expect(handleClick).toHaveBeenCalledTimes(0);

				await userEvent.click(switchElement, { force: true });
				expect(handleCheckedChange).toHaveBeenCalledTimes(0);
				expect(handleClick).toHaveBeenCalledTimes(0);
			});
		});

		describe("Menu", () => {
			it("renders a menu trigger", async () => {
				await render(ToolbarRenderParts, {
					scenario: "menu",
					button: { "data-testid": "button" },
				});

				expect(page.getByTestId("button").element()).toHaveAttribute("aria-haspopup", "menu");
			});

			it("handles interactions", async () => {
				const handleOpenChange = vi.fn();
				const handleClick = vi.fn();
				await render(ToolbarRenderParts, {
					scenario: "menu",
					rootProps: { onOpenChange: handleOpenChange },
					button: { "data-testid": "button", onclick: handleClick },
				});

				expect(page.getByRole("menu").query()).toBe(null);

				const trigger = page.getByRole("button", { name: "Toggle" }).element();

				await userEvent.keyboard("[Tab]");
				await expect.element(trigger).toHaveFocus();

				await userEvent.keyboard("[Enter]");
				expect(handleClick).toHaveBeenCalledTimes(1);
				expect(handleOpenChange).toHaveBeenCalledTimes(1);
				expect(page.getByRole("menu").query()).not.toBe(null);

				await vi.waitFor(() => {
					expect(page.getByTestId("item-1").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(page.getByTestId("item-2").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(page.getByTestId("item-3").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowUp]");
				await vi.waitFor(() => {
					expect(page.getByTestId("item-2").element()).toHaveFocus();
				});

				await userEvent.keyboard("[Escape]");
				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).toBe(null);
				});

				expect(handleOpenChange).toHaveBeenCalledTimes(2);

				await vi.waitFor(() => {
					expect(trigger).toHaveFocus();
				});
			});

			it("disabled state", async () => {
				const handleOpenChange = vi.fn();
				const handleClick = vi.fn();
				await render(ToolbarRenderParts, {
					scenario: "menu",
					rootProps: { onOpenChange: handleOpenChange },
					button: {
						"data-testid": "button",
						disabled: true,
						onclick: handleClick,
					},
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				expect(trigger).not.toHaveAttribute("disabled");
				expect(trigger).toHaveAttribute("data-disabled");
				expect(trigger).toHaveAttribute("aria-disabled", "true");

				expect(page.getByRole("menu").query()).toBe(null);

				await userEvent.keyboard("[Tab]");
				await expect.element(trigger).toHaveFocus();

				await userEvent.keyboard("[Enter]");
				await userEvent.keyboard("[Space]");
				await userEvent.keyboard("[ArrowUp]");
				await userEvent.keyboard("[ArrowDown]");

				expect(handleClick).toHaveBeenCalledTimes(0);
				expect(handleOpenChange).toHaveBeenCalledTimes(0);
				expect(page.getByRole("menu").query()).toBe(null);
			});
		});

		describe("Select", () => {
			it("renders a select trigger", async () => {
				await render(ToolbarRenderParts, {
					scenario: "select",
					button: { "data-testid": "button" },
				});

				const trigger = page.getByTestId("button").element();
				expect(trigger).toBe(page.getByRole("combobox").element());
				expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
			});

			it("handles interactions", async () => {
				const handleValueChange = vi.fn();
				await render(ToolbarRenderParts, {
					scenario: "select",
					rootProps: { onValueChange: handleValueChange },
					button: { "data-testid": "button" },
				});

				expect(page.getByRole("listbox").query()).toBe(null);

				const trigger = page.getByTestId("button").element();
				await userEvent.keyboard("[Tab]");
				await expect.element(trigger).toHaveFocus();

				await userEvent.keyboard("[ArrowDown]");
				expect(page.getByRole("listbox").query()).toBe(page.getByTestId("popup").element());
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "a" }).element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "b" }).element()).toHaveFocus();
				});

				await userEvent.keyboard("[Enter]");
				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});

				await vi.waitFor(() => {
					expect(trigger).toHaveFocus();
				});

				expect(handleValueChange).toHaveBeenCalledTimes(1);
				expect(handleValueChange).toHaveBeenCalledWith("b", expect.anything());
			});

			it("disabled state", async () => {
				vi.spyOn(console, "error")
					.mockName("console.error")
					.mockImplementation(() => {});

				const onValueChange = vi.fn();
				const onOpenChange = vi.fn();
				await render(ToolbarRenderParts, {
					scenario: "select",
					rootProps: { onValueChange, onOpenChange },
					button: { disabled: true },
					inner: { nativeButton: false },
				});

				expect(page.getByRole("listbox").query()).toBe(null);

				const trigger = page.getByRole("combobox").element();
				expect(trigger).not.toHaveAttribute("disabled");
				expect(trigger).toHaveAttribute("data-disabled");
				expect(trigger).toHaveAttribute("aria-disabled", "true");

				await userEvent.keyboard("[Tab]");
				await expect.element(trigger).toHaveFocus();

				expect(onOpenChange).toHaveBeenCalledTimes(0);
				expect(onValueChange).toHaveBeenCalledTimes(0);

				await userEvent.keyboard("[ArrowUp]");
				await userEvent.keyboard("[ArrowDown]");
				await userEvent.keyboard("[Enter]");
				await userEvent.keyboard("[Space]");

				expect(onOpenChange).toHaveBeenCalledTimes(0);
				expect(onValueChange).toHaveBeenCalledTimes(0);

				expect(console.error).toHaveBeenCalledWith(
					expect.stringContaining(NON_NATIVE_BUTTON_ERROR),
				);
			});
		});

		describe("Popover", () => {
			it("renders a popover trigger", async () => {
				await render(ToolbarRenderParts, {
					scenario: "popover",
					inner: { "data-testid": "trigger" },
				});

				expect(page.getByTestId("trigger").element()).toBe(page.getByRole("button").element());
				expect(page.getByRole("button").element()).toHaveAttribute("aria-haspopup", "dialog");
			});

			it("handles interactions", async () => {
				const onOpenChange = vi.fn();
				await render(ToolbarRenderParts, {
					scenario: "popover",
					rootProps: { onOpenChange },
				});

				expect(page.getByText("Content", { exact: true }).query()).toBe(null);

				const trigger = page.getByRole("button").element();
				await userEvent.keyboard("[Tab]");
				await expect.element(trigger).toHaveFocus();
				expect(onOpenChange).toHaveBeenCalledTimes(0);

				await userEvent.keyboard("[Enter]");
				expect(page.getByText("Content", { exact: true }).query()).not.toBe(null);
				expect(onOpenChange).toHaveBeenCalledTimes(1);
				expect(onOpenChange).toHaveBeenNthCalledWith(1, true, expect.anything());

				await userEvent.keyboard("[Escape]");
				expect(onOpenChange).toHaveBeenCalledTimes(2);
				expect(onOpenChange).toHaveBeenNthCalledWith(2, false, expect.anything());
				await vi.waitFor(() => {
					expect(trigger).toHaveFocus();
				});
			});

			it("disabled state", async () => {
				const onOpenChange = vi.fn();
				await render(ToolbarRenderParts, {
					scenario: "popover",
					rootProps: { onOpenChange },
					button: { disabled: true },
				});

				expect(page.getByText("Content", { exact: true }).query()).toBe(null);

				const trigger = page.getByRole("button").element();
				expect(trigger).not.toHaveAttribute("disabled");
				expect(trigger).toHaveAttribute("data-disabled");
				expect(trigger).toHaveAttribute("aria-disabled", "true");

				await userEvent.keyboard("[Tab]");
				await expect.element(trigger).toHaveFocus();
				expect(onOpenChange).toHaveBeenCalledTimes(0);

				await userEvent.keyboard("[Enter]");
				await userEvent.keyboard("[Space]");
				await userEvent.keyboard("[ArrowUp]");
				await userEvent.keyboard("[ArrowDown]");
				expect(onOpenChange).toHaveBeenCalledTimes(0);
			});
		});

		describe("Dialog", () => {
			it("renders a dialog trigger", async () => {
				await render(ToolbarRenderParts, {
					scenario: "dialog",
					inner: { "data-testid": "trigger" },
				});

				expect(page.getByTestId("trigger").element()).toBe(page.getByRole("button").element());
			});

			it("handles interactions", async () => {
				const onOpenChange = vi.fn();
				await render(ToolbarRenderParts, {
					scenario: "dialog",
					rootProps: { onOpenChange },
				});

				expect(page.getByText("title text", { exact: true }).query()).toBe(null);

				const trigger = page.getByRole("button").element();
				await userEvent.keyboard("[Tab]");
				await expect.element(trigger).toHaveFocus();
				expect(onOpenChange).toHaveBeenCalledTimes(0);

				await userEvent.keyboard("[Enter]");
				expect(page.getByText("title text", { exact: true }).query()).not.toBe(null);
				expect(onOpenChange).toHaveBeenCalledTimes(1);
				expect(onOpenChange).toHaveBeenNthCalledWith(1, true, expect.anything());

				await userEvent.keyboard("[Escape]");
				expect(page.getByText("title text", { exact: true }).query()).toBe(null);
				expect(onOpenChange).toHaveBeenCalledTimes(2);
				expect(onOpenChange).toHaveBeenNthCalledWith(2, false, expect.anything());

				await vi.waitFor(() => {
					expect(trigger).toHaveFocus();
				});
			});

			it("disabled state", async () => {
				const onOpenChange = vi.fn();
				await render(ToolbarRenderParts, {
					scenario: "dialog",
					rootProps: { onOpenChange },
					button: { disabled: true },
				});

				expect(page.getByText("title text", { exact: true }).query()).toBe(null);

				const trigger = page.getByRole("button").element();
				expect(trigger).not.toHaveAttribute("disabled");
				expect(trigger).toHaveAttribute("data-disabled");
				expect(trigger).toHaveAttribute("aria-disabled", "true");

				await userEvent.keyboard("[Tab]");
				await expect.element(trigger).toHaveFocus();
				expect(onOpenChange).toHaveBeenCalledTimes(0);

				await userEvent.keyboard("[Enter]");
				await userEvent.keyboard("[Space]");
				await userEvent.keyboard("[ArrowUp]");
				await userEvent.keyboard("[ArrowDown]");
				expect(onOpenChange).toHaveBeenCalledTimes(0);
			});

			it("prevents composite keydowns from escaping", async () => {
				await render(ToolbarRenderParts, {
					scenario: "dialog",
					text: "dialog",
					titled: false,
					empty: true,
				});

				expect(page.getByRole("dialog").query()).toBe(null);

				const trigger = page.getByRole("button", { name: "dialog" }).element();
				await userEvent.click(trigger);

				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowRight}");

				expect(page.getByRole("dialog").element()).toHaveFocus();
				expect(page.getByRole("button", { name: "empty" }).element()).not.toHaveFocus();
			});
			it("keeps the keys from the toolbar when the popup is portaled inside it", async () => {
				await render(ToolbarRenderParts, {
					scenario: "dialog",
					text: "dialog",
					titled: false,
					empty: true,
					portalInside: true,
				});

				await userEvent.click(page.getByRole("button", { name: "dialog" }).element());
				const dialog = page.getByRole("dialog");
				await expect.element(dialog).toHaveFocus();
				expect(page.getByRole("toolbar").element().contains(dialog.element())).toBe(true);

				await userEvent.keyboard("{ArrowRight}");

				expect(dialog.element()).toHaveFocus();
				expect(page.getByRole("button", { name: "empty" }).element()).not.toHaveFocus();
			});
		});
		describe("AlertDialog", () => {
			// AlertDialog.Trigger is Dialog.Trigger, so rendering and the disabled state are covered by
			// the Dialog block. That block uses `modal={false}`, so the modal cases live here: opening
			// moves focus into a modal popup, and closing must return it to the Toolbar.Button trigger.
			it("handles interactions", async () => {
				const onOpenChange = vi.fn();
				await render(ToolbarRenderParts, {
					scenario: "alert-dialog",
					rootProps: { onOpenChange },
				});

				expect(page.getByText("title text", { exact: true }).query()).toBe(null);

				const trigger = page.getByRole("button").element();
				await userEvent.keyboard("[Tab]");
				await expect.element(trigger).toHaveFocus();
				expect(onOpenChange).toHaveBeenCalledTimes(0);

				await userEvent.keyboard("[Enter]");
				expect(page.getByText("title text", { exact: true }).query()).not.toBe(null);
				expect(onOpenChange).toHaveBeenCalledTimes(1);
				expect(onOpenChange).toHaveBeenNthCalledWith(1, true, expect.anything());

				await vi.waitFor(() => {
					expect(page.getByRole("alertdialog").element()).toHaveFocus();
				});

				await userEvent.keyboard("[Escape]");
				expect(page.getByText("title text", { exact: true }).query()).toBe(null);
				expect(onOpenChange).toHaveBeenCalledTimes(2);
				expect(onOpenChange).toHaveBeenNthCalledWith(2, false, expect.anything());

				await vi.waitFor(() => {
					expect(trigger).toHaveFocus();
				});
			});

			it("prevents composite keydowns from escaping", async () => {
				await render(ToolbarRenderParts, {
					scenario: "alert-dialog",
					text: "dialog",
					titled: false,
					empty: true,
				});

				expect(page.getByRole("alertdialog").query()).toBe(null);

				const trigger = page.getByRole("button", { name: "dialog" }).element();
				await userEvent.click(trigger);

				await vi.waitFor(() => {
					expect(page.getByRole("alertdialog").query()).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowRight}");

				expect(page.getByRole("alertdialog").element()).toHaveFocus();
				expect(
					page.getByRole("button", { name: "empty", includeHidden: true }).element(),
				).not.toHaveFocus();
			});
		});
	});
});
