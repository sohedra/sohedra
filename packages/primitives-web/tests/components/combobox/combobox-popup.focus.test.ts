// Combobox.Popup (focus): clears the highlight when a keepMounted dialog closes (multiple=, query=;
// clears the highlight when an inline list in an unbound dialog unmounts; does not let pending
// dialog initial focus steal focus from an async-enabled combobox; clears input after filtering…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch, scriptedClick } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { tabOnto } from "../../kit/kit-keyboard.js";
import ComboboxAsyncDialog from "./fixtures/combobox-async-dialog.svelte";
import ComboboxDialogChooser from "./fixtures/combobox-dialog-chooser.svelte";
import ComboboxDialogKeepMounted from "./fixtures/combobox-dialog-keep-mounted.svelte";
import ComboboxDialogUnbound from "./fixtures/combobox-dialog-unbound.svelte";
import ComboboxLabelledInput from "./fixtures/combobox-labelled-input.svelte";
import ComboboxPopupExtras from "./fixtures/combobox-popup-extras.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";
import ComboboxWrappedInput from "./fixtures/combobox-wrapped-input.svelte";

function isElementOrAncestorInert(element: Element) {
	let current: Element | null = element;
	while (current) {
		if (
			current.getAttribute("aria-hidden") === "true" ||
			current.hasAttribute("inert") ||
			current.hasAttribute("data-sohedra-inert")
		) {
			return true;
		}
		current = current.parentElement;
	}
	return false;
}

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("dialog pattern", () => {
		it.each([
			[false, ""],
			[false, "Ba"],
			[true, ""],
			[true, "Ba"],
		] as const)(
			'clears the highlight when a keepMounted dialog closes (multiple=%s, query="%s")',
			async (multiple, query) => {
				const onItemHighlighted = vi.fn();
				const onValueChange = vi.fn();

				await render(ComboboxDialogKeepMounted, {
					multiple,
					onItemHighlighted,
					onValueChange,
				});
				const trigger = page.getByRole("button", { name: "Choose fruit" }).element();
				await userEvent.click(trigger);
				const input = page.getByRole("combobox").element();
				await vi.waitFor(() => expect(input).toHaveFocus());
				if (query) {
					await userEvent.type(input, query);
				}
				await userEvent.keyboard(query ? "{ArrowDown}" : "{ArrowDown}{ArrowDown}");
				expect(page.getByRole("option", { name: "Banana" }).element()).toHaveAttribute(
					"data-highlighted",
				);
				onItemHighlighted.mockClear();

				await userEvent.keyboard("{Enter}");
				await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
				expect(onValueChange).toHaveBeenLastCalledWith(multiple ? ["Banana"] : "Banana");
				expect(onItemHighlighted.mock.calls.map(([value]) => value)).toEqual([undefined]);

				async function reopenAndNavigate(closeWithEscape = false) {
					// WebKit blurs the input inside the closing dialog, and with animations disabled the
					// popup is hidden by then, so the focus manager refocuses it next frame (`restoreFocus:
					// "popup"`): reopen after that frame, as a user would, or it takes the input's focus.
					await new Promise((resolve) => requestAnimationFrame(resolve));
					await userEvent.click(trigger);
					await vi.waitFor(() => expect(input).toHaveFocus());
					expect(input).not.toHaveAttribute("aria-activedescendant");
					onValueChange.mockClear();
					await userEvent.keyboard("{Enter}");
					expect(onValueChange).not.toHaveBeenCalled();
					await userEvent.keyboard("{ArrowDown}");
					if (closeWithEscape) {
						await userEvent.keyboard("{Escape}");
					} else {
						await userEvent.click(page.getByRole("button", { name: "Done" }).element());
					}
					await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
				}

				await reopenAndNavigate(true);
				await reopenAndNavigate();
				await reopenAndNavigate();
			},
		);

		it("clears the highlight when an inline list in an unbound dialog unmounts", async () => {
			await render(ComboboxDialogUnbound);

			const trigger = page.getByRole("button", { name: "Choose fruit" }).element();
			dispatch(trigger, "click");
			let input = await vi.waitFor(() => page.getByRole("combobox").element());
			await vi.waitFor(() => expect(input).toHaveFocus());
			dispatch(input, "keydown", { key: "ArrowDown" });
			dispatch(input, "keydown", { key: "ArrowDown" });
			expect(page.getByRole("option", { name: "Banana" }).element()).toHaveAttribute(
				"data-highlighted",
			);

			dispatch(input, "keydown", { key: "Escape" });
			await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));

			dispatch(trigger, "click");
			input = await vi.waitFor(() => page.getByRole("combobox").element());
			await vi.waitFor(() => expect(input).toHaveFocus());
			expect(input).not.toHaveAttribute("aria-activedescendant");
			dispatch(input, "keydown", { key: "ArrowDown" });
			expect(page.getByRole("option", { name: "Apple" }).element()).toHaveAttribute(
				"data-highlighted",
			);
		});

		it("does not let pending dialog initial focus steal focus from an async-enabled combobox", async () => {
			// Keep the dialog's initial-focus rAF pending until after the combobox click.
			// The GitHub repro depends on this timing; otherwise the rAF can fire before the click.
			const frameCallbacks = new Map<number, FrameRequestCallback>();
			let frameId = 0;
			const requestAnimationFrameSpy = vi
				.spyOn(window, "requestAnimationFrame")
				.mockImplementation((callback) => {
					frameId += 1;
					frameCallbacks.set(frameId, callback);
					return frameId;
				});
			const cancelAnimationFrameSpy = vi
				.spyOn(window, "cancelAnimationFrame")
				.mockImplementation((id) => {
					frameCallbacks.delete(id);
				});

			try {
				await render(ComboboxAsyncDialog);

				await vi.waitFor(() =>
					expect(page.getByLabelText("Fruit", { exact: true }).element()).toBeEnabled(),
				);
				await userEvent.click(page.getByLabelText("Fruit", { exact: true }).element());

				expect(await vi.waitFor(() => page.getByRole("listbox").element())).toBeVisible();

				const callbacks = Array.from(frameCallbacks.values());
				frameCallbacks.clear();
				callbacks.forEach((callback) => callback(performance.now()));
				await settle();

				expect(page.getByLabelText("Fruit", { exact: true }).element()).toHaveFocus();
				expect(page.getByRole("listbox").element()).toBeVisible();
			} finally {
				requestAnimationFrameSpy.mockRestore();
				cancelAnimationFrameSpy.mockRestore();
			}
		});

		describe("multiple", () => {
			it("clears input after filtering, removes filter and highlight", async () => {
				await render(ComboboxDialogChooser, { multiple: true });

				const input = await vi.waitFor(() => page.getByTestId("dialog-input").element());

				await userEvent.type(input, "ap");

				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "Banana" }).query()).toBe(null);
				});
				expect(page.getByRole("option", { name: "Apple" }).element()).not.toBe(null);
				expect(page.getByRole("option", { name: "Apricot" }).element()).not.toBe(null);

				await userEvent.click(page.getByRole("option", { name: "Apple" }).element());

				expect(input).toHaveValue("");
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "Banana" }).query()).not.toBe(null);
				});
				expect(input).toHaveAttribute("aria-activedescendant");
			});

			it("still filters after selecting an item", async () => {
				await render(ComboboxDialogChooser, { multiple: true });

				const input = await vi.waitFor(() => page.getByTestId("dialog-input").element());

				await userEvent.type(input, "ap");

				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "Banana" }).query()).toBe(null);
				});
				expect(page.getByRole("option", { name: "Apple" }).element()).not.toBe(null);
				expect(page.getByRole("option", { name: "Apricot" }).element()).not.toBe(null);

				await userEvent.click(page.getByRole("option", { name: "Apple" }).element());

				expect(input).toHaveValue("");
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "Banana" }).query()).not.toBe(null);
				});
				expect(input).toHaveAttribute("aria-activedescendant");

				await userEvent.type(input, "ap");

				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "Banana" }).query()).toBe(null);
				});
			});

			it("retains highlight on selected item when not filtering", async () => {
				await render(ComboboxDialogChooser, { multiple: true });

				const input = await vi.waitFor(() => page.getByTestId("dialog-input").element());

				input.focus();
				await settle();

				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					const apple = page.getByRole("option", { name: "Apple" }).element();
					expect(input).toHaveAttribute("aria-activedescendant", apple.id);
				});

				await userEvent.keyboard("{Enter}");

				await vi.waitFor(() => {
					const apple = page.getByRole("option", { name: "Apple" }).element();
					expect(input).toHaveAttribute("aria-activedescendant", apple.id);
				});
			});
		});

		describe("single", () => {
			it("closes the dialog after selecting an item and updates the trigger value", async () => {
				await render(ComboboxDialogChooser, { defaultOpen: false });

				const trigger = page.getByTestId("dialog-trigger").element();
				await userEvent.click(trigger);

				await vi.waitFor(() => page.getByRole("dialog", { name: "Fruit chooser" }).element());
				const input = await vi.waitFor(() => page.getByTestId("dialog-input").element());

				await userEvent.type(input, "ap");
				await userEvent.click(page.getByRole("option", { name: "Apple" }).element());

				await vi.waitFor(() => {
					expect(page.getByRole("dialog", { name: "Fruit chooser" }).query()).toBe(null);
				});

				await vi.waitFor(() => {
					expect(trigger).toHaveTextContent("Apple");
				});
			});

			it("clears the filter input when re-opening after a selection", async () => {
				await render(ComboboxDialogChooser, { defaultOpen: false });

				const trigger = page.getByTestId("dialog-trigger").element();
				await userEvent.click(trigger);

				await vi.waitFor(() => page.getByRole("dialog", { name: "Fruit chooser" }).element());
				const input = await vi.waitFor(() => page.getByTestId("dialog-input").element());

				await userEvent.type(input, "ap");
				await userEvent.click(page.getByRole("option", { name: "Apple" }).element());

				await vi.waitFor(() => {
					expect(page.getByRole("dialog", { name: "Fruit chooser" }).query()).toBe(null);
				});

				await userEvent.click(trigger);

				await vi.waitFor(() => page.getByRole("dialog", { name: "Fruit chooser" }).element());
				const reopenedInput = await vi.waitFor(() => page.getByTestId("dialog-input").element());

				expect(reopenedInput).toHaveValue("");
				await vi.waitFor(() => page.getByRole("option", { name: "Banana" }).element());
			});

			it("restores highlight when the input regains focus", async () => {
				await render(ComboboxDialogChooser);

				const input = await vi.waitFor(() => page.getByTestId("dialog-input").element());

				input.focus();
				await settle();

				await userEvent.keyboard("{ArrowDown}");

				const apple = page.getByRole("option", { name: "Apple" }).element();

				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", apple.id);
				});
				expect(apple).toHaveAttribute("data-highlighted");

				const done = page.getByRole("button", { name: "Done" }).element();
				dispatch(input, "blur", { relatedTarget: done });
				dispatch(done, "focus");
				await settle();

				expect(input).not.toHaveAttribute("aria-activedescendant");
				expect(apple).not.toHaveAttribute("data-highlighted");

				dispatch(done, "blur", { relatedTarget: input });
				dispatch(input, "focus");

				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", apple.id);
				});
				expect(apple).toHaveAttribute("data-highlighted");
			});
		});
	});

	it("does not aria-hide the input group when the input is outside the popup", async () => {
		await render(ComboboxWrappedInput, { wrapper: "group" });

		const input = page.getByTestId("input").element();
		const group = page.getByTestId("group").element();

		await userEvent.click(input);
		expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);
		await settle();

		expect(input).toHaveFocus();
		expect(group).not.toHaveAttribute("aria-hidden", "true");
	});

	it("does not navigate the list with arrow keys from portalled controls inside the popup", async () => {
		await render(ComboboxPopupExtras, { extra: "portalled-button", withProbe: true });

		const portalledControl = page.getByRole("button", { name: "Portalled control" }).element();
		portalledControl.focus();
		dispatch(portalledControl, "keydown", { key: "ArrowDown" });

		expect(page.getByTestId("active-index").element()).toHaveTextContent("null");
	});

	it("wraps modal focus from popup controls back to the input", async () => {
		await render(ComboboxPopupExtras, { extra: "button", modal: true });

		const input = page.getByRole("combobox").element();
		const extraControl = page.getByRole("button", { name: "Extra control" }).element();

		input.focus();
		await tabOnto(extraControl);
		expect(extraControl).toHaveFocus();

		await userEvent.tab();
		await vi.waitFor(() => expect(input).toHaveFocus());
	});

	it("does not cause infinite re-renders when items becomes undefined", async () => {
		const view = await render(ComboboxTree, {
			items: [],
			rootProps: { defaultOpen: true },
		});

		await view.rerender({ items: undefined });

		expect(page.getByRole("combobox").element()).toHaveAttribute("aria-expanded", "true");
	});

	it("hides the trigger when popup is open with input outside the popup", async () => {
		await render(ComboboxTree, {
			withOutside: true,
			withTrigger: true,
			items: ["Apple", "Banana"],
		});

		await userEvent.click(page.getByTestId("input").element());

		await vi.waitFor(() => {
			expect(page.getByRole("listbox").query()).not.toBe(null);
		});

		const outside = page.getByTestId("outside").element();
		const trigger = page.getByTestId("trigger").element();

		await vi.waitFor(() => {
			expect(isElementOrAncestorInert(outside)).toBe(true);
		});

		expect(isElementOrAncestorInert(trigger)).toBe(true);
	});

	it("does not render the start dismiss button while closed", async () => {
		await render(ComboboxTree, { items: ["Apple", "Banana"] });

		expect(page.getByRole("button", { name: "Dismiss" }).query()).toBe(null);
	});

	it("renders internal dismiss buttons before the input and after the popup", async () => {
		await render(ComboboxTree, {
			withOutside: true,
			inputInside: true,
			withTrigger: true,
			items: ["Apple", "Banana"],
			rootProps: { defaultOpen: true, modal: true },
			popupProps: { "aria-label": "Demo" },
			inputProps: { "aria-label": "Combobox input" },
		});

		const popup = page.getByTestId("popup").element();
		const input = page.getByRole("combobox", { name: "Combobox input" }).element();
		const [startDismissButton, endDismissButton] = page
			.getByRole("button", {
				name: "Dismiss",
			})
			.elements();
		const outside = page.getByTestId("outside").element();

		expect(input.previousElementSibling).toBe(startDismissButton);
		expect(popup.nextElementSibling).toBe(endDismissButton);
		expect(startDismissButton).not.toHaveAttribute("tabindex");
		expect(endDismissButton).not.toHaveAttribute("tabindex");

		await vi.waitFor(() => {
			expect(isElementOrAncestorInert(outside)).toBe(true);
		});

		scriptedClick(endDismissButton!);

		await vi.waitFor(() => {
			expect(page.getByRole("listbox").query()).toBe(null);
		});
	});

	it("renders an internal dismiss button for the input-outside-popup pattern", async () => {
		await render(ComboboxTree, { items: ["Apple", "Banana"] });

		await userEvent.click(page.getByTestId("input").element());

		const popup = await vi.waitFor(() => page.getByTestId("popup").element());
		const input = page.getByTestId("input").element();
		const [startDismissButton, endDismissButton] = page
			.getByRole("button", {
				name: "Dismiss",
			})
			.elements();

		expect(input.previousElementSibling).toBe(startDismissButton);
		expect(popup.nextElementSibling).toBe(endDismissButton);
		expect(startDismissButton).not.toHaveAttribute("tabindex");
		expect(endDismissButton).not.toHaveAttribute("tabindex");

		scriptedClick(startDismissButton!);

		await vi.waitFor(() => {
			expect(page.getByRole("listbox").query()).toBe(null);
		});
	});

	it("does not aria-hide a label pointing to the input when the input is outside the popup", async () => {
		await render(ComboboxLabelledInput);
		const input = page.getByRole("combobox");
		const label = page.getByTestId("label");
		const outside = page.getByTestId("outside");
		await expect.element(input).toHaveAccessibleName("Fruit");

		await userEvent.click(input);
		await expect.element(page.getByRole("listbox")).toBeInTheDocument();

		await expect.element(outside).toHaveAttribute("aria-hidden", "true");
		await expect.element(label).not.toHaveAttribute("aria-hidden");
		await expect.element(input).toHaveAccessibleName("Fruit");
	});
});
