// Combobox.Root (transitions): shows every item when a controlled reopen interrupts a canceled
// mirrored-selection clear; keeps the typed filter when items change afterwards (input outside
// popup); keeps filtering when typing reopens the popup (input outside popup); does not re-emit a…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { ComboboxRootChangeEventDetails } from "#lib/components/combobox/combobox-types.js";

import { settle } from "../../kit/kit-frames.js";
import { createOwner } from "../../kit/kit-owner.svelte.js";
import { animateClosing } from "../../kit/kit-style.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const items = ["apple", "apricot", "banana"];

const animated = { popupProps: { class: "animation-test-popup" } };

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("reopening during the close animation", () => {
		it("shows every item when a controlled reopen interrupts a canceled mirrored-selection clear", async () => {
			animateClosing(".animation-test-popup", "400ms");

			const owner = createOwner({
				items,
				open: false,
				onOpenChange: (open: boolean) => {
					owner.open = open;
				},
				onValueChange: (value: string | null) => {
					owner.inputValue = value ?? "";
				},
				inputValue: "",
				onInputValueChange: (value: string, eventDetails: ComboboxRootChangeEventDetails) => {
					if (eventDetails.reason === REASONS.inputClear) {
						eventDetails.cancel();
					} else {
						owner.inputValue = value;
					}
				},
			});

			await render(ComboboxTree, {
				...animated,
				inputInside: true,
				buttons: [{ testId: "open", label: "Open", onclick: () => (owner.open = true) }],
				rootProps: owner,
			});

			await userEvent.click(page.getByTestId("open").element());
			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await userEvent.type(input, "ap");
			await userEvent.click(
				await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element()),
			);

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			await userEvent.click(page.getByTestId("open").element());
			await vi.waitFor(() => expect(popup).not.toHaveAttribute("data-ending-style"));

			expect(input).toHaveValue("apple");
			await vi.waitFor(() => expect(page.getByRole("option").elements()).toHaveLength(3));
		});

		it("keeps the typed filter when items change afterwards (input outside popup)", async () => {
			animateClosing(".animation-test-popup", "400ms");

			const owner = createOwner({ items });

			await render(ComboboxTree, {
				...animated,
				withTrigger: true,
				buttons: [
					{ testId: "refetch", label: "refetch", onclick: () => (owner.items = [...owner.items]) },
				],
				rootProps: owner,
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "app");
			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			await userEvent.click(page.getByTestId("trigger").element());
			await settle();

			expect(input).toHaveValue("app");

			// A new `items` identity must not resync the input to the selected label while the
			// user's filter is still in it.
			await userEvent.click(page.getByTestId("refetch").element());
			await settle();

			expect(input).toHaveValue("app");
		});

		it("keeps filtering when typing reopens the popup (input outside popup)", async () => {
			animateClosing(".animation-test-popup", "400ms");

			await render(ComboboxTree, {
				...animated,
				items,
				rootProps: { defaultValue: "apple" },
			});

			const input = page.getByTestId("input").element();
			expect(input).toHaveValue("apple");

			await userEvent.click(input);
			await userEvent.keyboard("{Backspace}");
			await vi.waitFor(() => expect(page.getByRole("option").elements()).toHaveLength(1));

			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			// Typing reopens the popup, so the keystroke's own "query changed" flag must survive
			// the reopen even when it restores the selected label exactly.
			await userEvent.keyboard("e");
			await settle();

			expect(input).toHaveValue("apple");
			await vi.waitFor(() => expect(page.getByRole("option").elements()).toHaveLength(1));
		});

		it("does not re-emit a clear when closing again without typing (multiple, input outside popup)", async () => {
			animateClosing(".animation-test-popup", "400ms");

			const onInputValueChange = vi.fn();

			await render(ComboboxTree, {
				...animated,
				items,
				withTrigger: true,
				rootProps: { multiple: true, onInputValueChange },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "app");
			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			// The close path already cleared the input, so nothing survives the reopen.
			await userEvent.click(page.getByTestId("trigger").element());
			await settle();

			expect(input).toHaveValue("");

			onInputValueChange.mockClear();

			await userEvent.keyboard("{Escape}");
			await settle();

			expect(onInputValueChange).not.toHaveBeenCalled();
		});

		it("keeps a keystroke typed into an empty input when items refresh synchronously", async () => {
			animateClosing(".animation-test-popup", "400ms");

			const owner = createOwner({
				items,
				defaultValue: "apple",
				onInputValueChange: () => {
					owner.items = [...owner.items];
				},
			});

			await render(ComboboxTree, { ...animated, rootProps: owner });

			const input = page.getByTestId("input").element();
			expect(input).toHaveValue("apple");

			await userEvent.click(input);
			await userEvent.keyboard("{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}");
			expect(input).toHaveValue("");

			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			// `ComboboxInput` sets the input value before requesting the open, so the reopen must not
			// judge survival from the stale empty value and let the `items` sync undo the keystroke.
			await userEvent.keyboard("a");
			await settle();

			expect(input).toHaveValue("a");
		});

		it("releases the frozen query when controlled open reopens the popup", async () => {
			animateClosing(".animation-test-popup", "400ms");
			const onInputValueChange = vi.fn();

			const owner = createOwner({
				multiple: true,
				items,
				open: false,
				onOpenChange: (open: boolean) => {
					owner.open = open;
				},
				onInputValueChange,
			});

			await render(ComboboxTree, {
				...animated,
				buttons: [{ testId: "reopen", label: "Reopen", onclick: () => (owner.open = true) }],
				rootProps: owner,
			});
			const input = page.getByTestId("input").element();

			await userEvent.type(input, "app");
			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			await userEvent.click(page.getByTestId("reopen").element());

			await vi.waitFor(() => expect(input).toHaveValue(""));
			expect(
				await vi.waitFor(() => page.getByRole("option", { name: "banana" }).element()),
			).not.toBe(null);

			onInputValueChange.mockClear();
			await userEvent.keyboard("{Escape}");

			expect(onInputValueChange).not.toHaveBeenCalled();
		});

		it("unfreezes filtering when a controlled open ignores the close request (multiple, input outside popup)", async () => {
			await render(ComboboxTree, {
				items,
				rootProps: { multiple: true, open: true, onOpenChange: () => {} },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "ap");
			await vi.waitFor(() => expect(page.getByRole("option").elements()).toHaveLength(2));

			// The close request clears the input and freezes the query for the exit animation,
			// but the consumer keeps the popup open, so the frozen query must stop filtering.
			await userEvent.keyboard("{Escape}");
			await settle();

			expect(input).toHaveValue("");
			await vi.waitFor(() => expect(page.getByRole("option").elements()).toHaveLength(3));
		});

		it("opens blank when the input only mirrors the selection (single, input inside popup)", async () => {
			animateClosing(".animation-test-popup", "400ms");

			const owner = createOwner({
				items,
				value: null as string | null,
				onValueChange: (next: string | null) => {
					owner.value = next;
					owner.inputValue = next ?? "";
				},
				inputValue: "",
				onInputValueChange: (next: string) => {
					owner.inputValue = next;
				},
			});

			await render(ComboboxTree, {
				...animated,
				inputInside: true,
				withTrigger: true,
				rootProps: owner,
			});

			await userEvent.click(page.getByTestId("trigger").element());
			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await vi.waitFor(() => expect(input).toHaveFocus());

			await userEvent.type(input, "ap");
			await vi.waitFor(() => expect(page.getByRole("option").elements()).toHaveLength(2));

			await userEvent.click(page.getByRole("option", { name: "apple" }).element());

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			// A consumer mirroring the selection into the popup input must not leave the reopened
			// list filtered by it: an interrupted close opens blank, same as a completed one.
			await userEvent.click(page.getByTestId("trigger").element());

			const inputAfter = await vi.waitFor(() => page.getByTestId("input").element());
			await vi.waitFor(() => expect(inputAfter).toHaveValue(""));
			await vi.waitFor(() => expect(page.getByRole("option").elements()).toHaveLength(3));
		});

		it("keeps an input value set in the same batch as a controlled reopen (input inside popup)", async () => {
			animateClosing(".animation-test-popup", "400ms");

			const onInputValueChange = vi.fn();

			const owner = createOwner({
				items,
				open: false,
				onOpenChange: (open: boolean) => {
					owner.open = open;
				},
				inputValue: "",
				onInputValueChange: (value: string, eventDetails: ComboboxRootChangeEventDetails) => {
					onInputValueChange(value, eventDetails.reason);
					owner.inputValue = value;
				},
			});

			await render(ComboboxTree, {
				...animated,
				inputInside: true,
				withTrigger: true,
				buttons: [
					{
						testId: "preset",
						label: "preset",
						onclick: () => {
							owner.inputValue = "banana";
							owner.open = true;
						},
					},
				],
				rootProps: owner,
			});

			await userEvent.click(page.getByTestId("trigger").element());
			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await vi.waitFor(() => expect(input).toHaveFocus());

			await userEvent.type(input, "ap");
			await vi.waitFor(() => expect(page.getByRole("option").elements()).toHaveLength(2));

			await userEvent.keyboard("{Escape}");
			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			onInputValueChange.mockClear();

			// The consumer's value never fed the frozen query, so the reopen cleanup must not
			// mistake it for leftover filter text and clear it.
			await userEvent.click(page.getByTestId("preset").element());
			await settle();

			const inputAfter = await vi.waitFor(() => page.getByTestId("input").element());
			expect(inputAfter).toHaveValue("banana");
			expect(onInputValueChange).not.toHaveBeenCalledWith("", "input-clear");
		});

		it("shows every item when selection reopens the popup", async () => {
			animateClosing(".animation-test-popup", "400ms");

			await render(ComboboxTree, { ...animated, items, withTrigger: true });

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "ap");
			await userEvent.click(page.getByRole("option", { name: "apple" }).element());

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			await userEvent.click(page.getByTestId("trigger").element());

			expect(input).toHaveValue("apple");
			await vi.waitFor(() => expect(page.getByRole("option").elements()).toHaveLength(3));
		});

		const popup = () => page.getByTestId("popup");

		const input = () => page.getByTestId("input");

		it("highlights the first item when ArrowDown reopens the popup", async () => {
			animateClosing(".animation-test-popup", "400ms");
			await render(ComboboxTree, {
				items: ["apple", "banana"],
				rootProps: { defaultOpen: true },
				popupProps: { class: "animation-test-popup" },
			});
			await userEvent.click(input());
			await userEvent.keyboard("{Escape}");
			await expect.element(popup()).toHaveAttribute("data-ending-style");
			await expect.element(input()).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("{ArrowDown}");

			await expect.element(popup()).not.toHaveAttribute("data-ending-style");
			const apple = page.getByRole("option", { name: "apple" });
			await expect.element(apple).toHaveAttribute("data-highlighted");
			await expect.element(input()).toHaveAttribute("aria-activedescendant", apple.element().id);
		});

		it("selects the first enabled item after Enter closes and ArrowDown reopens the popup", async () => {
			animateClosing(".animation-test-popup", "400ms");
			await render(ComboboxTree, {
				rendered: [
					{ value: "apple", text: "apple", props: { disabled: true } },
					{ value: "banana", text: "banana" },
					{ value: "cherry", text: "cherry" },
				],
				rootProps: { items: ["apple", "banana", "cherry"], defaultOpen: true },
				popupProps: { class: "animation-test-popup" },
			});
			await userEvent.click(input());
			await userEvent.keyboard("{Enter}");
			await expect.element(popup()).toHaveAttribute("data-ending-style");
			await expect.element(input()).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("{ArrowDown}");

			await expect.element(popup()).not.toHaveAttribute("data-ending-style");
			const banana = page.getByRole("option", { name: "banana" });
			await expect.element(banana).toHaveAttribute("data-highlighted");
			await expect.element(input()).toHaveAttribute("aria-activedescendant", banana.element().id);
			await userEvent.keyboard("{Enter}");
			await expect.element(input()).toHaveValue("banana");
		});
	});
});
