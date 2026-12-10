// Combobox.Input (filter): keeps the active item when the post-selection input clear is canceled;
// keeps the filter text when the; marks the close-path clear as an item press only when an item
// press closed the popup (input outside popup); keeps the filter text when the selection clear is…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { ComboboxRootChangeEventDetails } from "#lib/components/combobox/combobox-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { createOwner } from "../../kit/kit-owner.svelte.js";
import { animateClosing } from "../../kit/kit-style.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const direct = (...values: string[]) => values.map((value) => ({ value, text: value }));

const fruits = direct("apple", "apricot", "banana");

const items = ["apple", "apricot", "banana"];

const animated = { popupProps: { class: "animation-test-popup" } };

const cancelItemPressClear = (_value: string, eventDetails: ComboboxRootChangeEventDetails) => {
	if (eventDetails.isItemPress) {
		eventDetails.cancel();
	}
};

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: multiple", () => {
		it("keeps the active item when the post-selection input clear is canceled", async ({
			onTestFinished,
		}) => {
			const onInputValueChange = vi.fn((_value, details: ComboboxRootChangeEventDetails) => {
				if (details.reason === REASONS.inputClear) {
					details.cancel();
				}
			});

			await render(ComboboxTree, {
				items,
				inputInside: true,
				rootProps: { multiple: true, defaultOpen: true, onInputValueChange },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "app");
			const apple = await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());
			dispatch(apple, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => expect(apple).toHaveAttribute("data-highlighted"));

			const ariaMutations: MutationRecord[] = [];
			const observer = new MutationObserver((records) => ariaMutations.push(...records));
			observer.observe(input, {
				attributes: true,
				attributeFilter: ["aria-activedescendant"],
			});
			onTestFinished(() => observer.disconnect());

			dispatch(apple, "click");
			await settle();

			expect(onInputValueChange.mock.lastCall?.[1].reason).toBe(REASONS.inputClear);
			expect(input).toHaveValue("app");
			expect(apple).toHaveAttribute("data-highlighted");
			expect(input).toHaveAttribute("aria-activedescendant", apple.id);
			expect(ariaMutations).toHaveLength(0);
		});

		it('keeps the filter text when the "item-press" close is canceled (input outside popup)', async () => {
			await render(ComboboxTree, {
				rendered: fruits,
				rootProps: {
					multiple: true,
					onOpenChange: (open: boolean, eventDetails: ComboboxRootChangeEventDetails) => {
						if (!open && eventDetails.reason === REASONS.itemPress) {
							eventDetails.cancel();
						}
					},
				},
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "app");
			await userEvent.click(
				await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element()),
			);
			await settle();

			expect(input).toHaveValue("app");
			expect(page.getByRole("listbox").query()).not.toBe(null);
			expect(page.getByRole("option", { name: "apple" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);

			await userEvent.keyboard("{Escape}");

			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
			expect(input).toHaveValue("");
		});

		it("marks the close-path clear as an item press only when an item press closed the popup (input outside popup)", async () => {
			const onInputValueChange = vi.fn();

			await render(ComboboxTree, {
				rendered: fruits,
				rootProps: { multiple: true, onInputValueChange },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "app");
			onInputValueChange.mockClear();

			await userEvent.click(
				await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element()),
			);
			await settle();

			expect(input).toHaveValue("");
			expect(onInputValueChange.mock.calls.find((call) => call[0] === "")?.[1].isItemPress).toBe(
				true,
			);

			await userEvent.type(input, "app");
			onInputValueChange.mockClear();

			// Closing with the keyboard clears the same way, but no item was pressed.
			await userEvent.keyboard("{Escape}");
			await settle();

			expect(input).toHaveValue("");
			expect(onInputValueChange.mock.calls.find((call) => call[0] === "")?.[1].isItemPress).toBe(
				false,
			);
		});

		it("keeps the filter text when the selection clear is canceled (input inside popup)", async () => {
			await render(ComboboxTree, {
				rendered: fruits,
				inputInside: true,
				rootProps: {
					multiple: true,
					defaultOpen: true,
					onInputValueChange: cancelItemPressClear,
				},
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "app");
			await userEvent.click(
				await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element()),
			);
			await settle();

			expect(input).toHaveValue("app");
			expect(page.getByRole("listbox").query()).not.toBe(null);
		});

		it("keeps the filter text in an inline list when the selection clear is canceled", async () => {
			await render(ComboboxTree, {
				rendered: fruits,
				bareList: true,
				rootProps: {
					multiple: true,
					inline: true,
					open: true,
					onInputValueChange: cancelItemPressClear,
				},
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "app");
			await userEvent.click(
				await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element()),
			);
			await settle();

			expect(input).toHaveValue("app");
			expect(page.getByRole("option", { name: "apple" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});

		it("still clears the kept filter text once the popup closes", async () => {
			await render(ComboboxTree, {
				rendered: fruits,
				inputInside: true,
				withTrigger: true,
				rootProps: { multiple: true, onInputValueChange: cancelItemPressClear },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);

			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await vi.waitFor(() => expect(input).toHaveFocus());

			await userEvent.type(input, "app");
			await userEvent.click(
				await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element()),
			);
			await settle();

			expect(input).toHaveValue("app");

			// The cleanup clear that runs after the popup closes doesn't carry `isItemPress`, so the
			// recipe doesn't cancel it and the next open starts with a fresh filter.
			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));

			await userEvent.click(trigger);

			expect(await vi.waitFor(() => page.getByTestId("input").element())).toHaveValue("");
		});

		it('clears the input with the "input-clear" reason and the item click event on pointer selection', async () => {
			const onInputValueChange = vi.fn();

			await render(ComboboxTree, {
				rendered: fruits,
				inputInside: true,
				rootProps: { multiple: true, defaultOpen: true, onInputValueChange },
			});

			await userEvent.type(page.getByTestId("input").element(), "app");
			onInputValueChange.mockClear();

			await userEvent.click(
				await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element()),
			);
			await settle();

			expect(onInputValueChange).toHaveBeenCalledWith(
				"",
				expect.objectContaining({ reason: REASONS.inputClear }),
			);
			expect(onInputValueChange.mock.lastCall?.[1].event?.type).toBe("click");
			expect(onInputValueChange.mock.lastCall?.[1].isItemPress).toBe(true);
		});

		it('clears the input with the "input-clear" reason and the originating keydown event on keyboard selection', async () => {
			const onInputValueChange = vi.fn();

			await render(ComboboxTree, {
				rendered: fruits,
				inputInside: true,
				rootProps: { multiple: true, defaultOpen: true, onInputValueChange },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "app");
			await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() =>
				expect(page.getByRole("option", { name: "apple" }).element()).toHaveAttribute(
					"data-highlighted",
				),
			);

			onInputValueChange.mockClear();
			await userEvent.keyboard("{Enter}");
			await settle();

			expect(onInputValueChange).toHaveBeenCalledWith(
				"",
				expect.objectContaining({ reason: REASONS.inputClear }),
			);
			// Keyboard activation synthesizes a click on the highlighted item, but the details carry the
			// originating keydown so consumers see the real user gesture.
			expect(onInputValueChange.mock.lastCall?.[1].event?.type).toBe("keydown");
			expect(onInputValueChange.mock.lastCall?.[1].isItemPress).toBe(true);
		});

		it("keeps the filter text when a drag-select release commits the selection", async () => {
			const onInputValueChange = vi.fn(cancelItemPressClear);

			await render(ComboboxTree, {
				rendered: fruits,
				inputInside: true,
				rootProps: { multiple: true, defaultOpen: true, onInputValueChange },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "app");
			const apple = await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());
			dispatch(apple, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => expect(apple).toHaveAttribute("data-highlighted"));

			// Press starts outside the item (drag-select), so the commit happens on mouseup.
			dispatch(apple, "mouseup", { button: 0 });
			await settle();

			expect(input).toHaveValue("app");
			expect(apple).toHaveAttribute("aria-selected", "true");
			expect(onInputValueChange.mock.lastCall?.[1].isItemPress).toBe(true);
		});

		it("does not emit another clear when controlled input is already empty on interrupted close", async () => {
			animateClosing(".animation-test-popup", "10s");

			const onInputValueChange = vi.fn();

			const owner = createOwner({
				multiple: true,
				items: ["apple", "banana"],
				inputValue: "",
				onInputValueChange: (value: string) => {
					onInputValueChange(value);
					owner.inputValue = value;
				},
				onOpenChange: (open: boolean) => {
					if (!open) {
						owner.inputValue = "";
					}
				},
			});

			await render(ComboboxTree, {
				...animated,
				inputInside: true,
				withTrigger: true,
				rootProps: owner,
			});
			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);
			await userEvent.type(await vi.waitFor(() => page.getByTestId("input").element()), "zz");
			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => {
				expect(popup).toHaveAttribute("data-ending-style");
			});
			expect(page.getByTestId("input").element()).toHaveValue("");

			const callsBeforeReopen = onInputValueChange.mock.calls.length;

			await userEvent.click(trigger);

			await vi.waitFor(() => {
				expect(popup).not.toHaveAttribute("data-ending-style");
			});
			expect(page.getByTestId("input").element()).toHaveValue("");
			expect(onInputValueChange).toHaveBeenCalledTimes(callsBeforeReopen);
		});
	});
});
