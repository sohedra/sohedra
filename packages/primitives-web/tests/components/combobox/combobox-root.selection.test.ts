// Combobox.Root (selection): should handle multiple selection; resets selectedIndex when clearing
// all selections while open; re-syncs selectedIndex after an external controlled update when
// closing; clears selectedIndex when all values are removed externally while closed (no items…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { ComboboxRootChangeEventDetails } from "#lib/components/combobox/combobox-types.js";

import { changeValue } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxAsyncItems from "./fixtures/combobox-async-items.svelte";
import ComboboxOwnedMultiple from "./fixtures/combobox-owned-multiple.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const fruits = ["apple", "banana", "cherry"];

const spec = (value: string) => ({ value, text: value });

const direct = (...values: string[]) => values.map((value) => ({ value, text: value }));

const items = ["apple", "apricot", "banana"];

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("selection behavior", () => {
		describe("multiple", () => {
			it("should handle multiple selection", async () => {
				const handleValueChange = vi.fn();

				await render(ComboboxTree, {
					bareList: true,
					rendered: ["a", "b", "c"].map(spec),
					rootProps: { multiple: true, onValueChange: handleValueChange },
				});

				const optionA = page.getByRole("option", { name: "a" }).element();
				await userEvent.click(optionA);

				expect(handleValueChange.mock.calls.length).toBe(1);
				expect(handleValueChange.mock.calls[0]![0]).toEqual(["a"]);

				const optionB = page.getByRole("option", { name: "b" }).element();
				await userEvent.click(optionB);

				expect(handleValueChange.mock.calls.length).toBe(2);
				expect(handleValueChange.mock.calls[1]![0]).toEqual(["a", "b"]);
			});

			it("resets selectedIndex when clearing all selections while open", async () => {
				await render(ComboboxOwnedMultiple, {
					items: fruits,
					initial: fruits.slice(0, 2),
					nextValue: [],
					buttonTestId: "clear",
				});

				expect(page.getByRole("listbox").query()).toBe(null);

				await userEvent.click(page.getByTestId("input").element());

				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);
				expect(page.getByTestId("selected-index").element().textContent).toBe("0");

				await userEvent.click(page.getByTestId("clear").element());

				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("null");
				});
			});

			it("re-syncs selectedIndex after an external controlled update when closing", async () => {
				await render(ComboboxOwnedMultiple, {
					items: fruits,
					initial: [fruits[0]!],
					nextValue: [fruits[2]!],
					buttonTestId: "set-external",
				});

				const input = page.getByTestId("input").element();
				await userEvent.click(input);
				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);

				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("0");
				});

				await userEvent.click(page.getByTestId("set-external").element());
				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("2");
				});
				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});

				await userEvent.click(input);
				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);

				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("2");
				});
			});

			it("clears selectedIndex when all values are removed externally while closed (no items prop)", async () => {
				await render(ComboboxOwnedMultiple, {
					items: fruits,
					direct: true,
					initial: fruits.slice(0, 2),
					nextValue: [],
					buttonTestId: "external-clear",
				});

				const input = page.getByTestId("input").element();

				await userEvent.click(input);
				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);
				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("0");
				});

				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});

				await userEvent.click(page.getByTestId("external-clear").element());
				await vi.waitFor(() => {
					expect(page.getByTestId("selected-index").element().textContent).toBe("null");
				});

				await userEvent.click(input);
				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);

				expect(page.getByRole("option", { name: "banana" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
			});
		});

		describe("single", () => {
			it("fires onOpenChange once with reason item-press on mouse click", async () => {
				const items = ["apple", "banana"];
				const onOpenChange = vi.fn();

				await render(ComboboxTree, { items, rootProps: { onOpenChange } });

				const input = page.getByRole("combobox").element();
				await userEvent.click(input);
				expect(page.getByRole("listbox").element()).not.toBe(null);

				onOpenChange.mockClear();
				await userEvent.click(page.getByRole("option", { name: "apple" }).element());

				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});

				expect(onOpenChange.mock.calls.length).toBe(1);
				expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
				expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
				expect(onOpenChange.mock.lastCall?.[1].event instanceof MouseEvent).toBe(true);
			});

			it("fires onOpenChange once with reason item-press on Enter selection", async () => {
				const items = ["apple", "banana"];
				const onOpenChange = vi.fn();

				await render(ComboboxTree, { items, rootProps: { onOpenChange } });

				const input = page.getByRole("combobox").element();
				await userEvent.click(input);
				await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

				await userEvent.keyboard("{ArrowDown}");
				onOpenChange.mockClear();
				await userEvent.keyboard("{Enter}");

				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});

				expect(onOpenChange.mock.calls.length).toBe(1);
				expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
				expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
				expect(onOpenChange.mock.lastCall?.[1].event instanceof KeyboardEvent).toBe(true);
			});

			it("should auto-close popup after selection when open state is uncontrolled", async () => {
				const items = ["apple", "banana", "cherry"];

				await render(ComboboxTree, { items, withTrigger: true });

				const input = page.getByTestId("input").element();
				const trigger = page.getByTestId("trigger").element();
				await userEvent.click(trigger);

				expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);
				expect(input).toHaveAttribute("aria-expanded", "true");

				const appleOption = await vi.waitFor(() =>
					page.getByText("apple", { exact: true }).element(),
				);
				await userEvent.click(appleOption);

				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});
				expect(input).toHaveAttribute("aria-expanded", "false");
			});

			it("syncs selected index when items change after close", async () => {
				await render(ComboboxAsyncItems);

				const input = page.getByTestId("input").element();
				await userEvent.click(input);
				await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

				await userEvent.click(page.getByRole("option", { name: "Cherry" }).element());
				await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));

				await userEvent.click(input);
				await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

				const cherryOption = page.getByRole("option", { name: "Cherry" }).element();
				expect(cherryOption).toHaveAttribute("data-selected", "");
			});

			it("should not auto-close popup when open state is controlled", async () => {
				const items = ["apple", "banana", "cherry"];

				await render(ComboboxTree, {
					items,
					withTrigger: true,
					rootProps: { open: true },
				});

				await userEvent.click(page.getByText("apple", { exact: true }).element());
				expect(page.getByRole("listbox").element()).not.toBe(null);
			});

			it("should show all items when query is empty with enhanced filter", async () => {
				const items = ["apple", "banana", "cherry"];

				await render(ComboboxTree, { items, rootProps: { defaultOpen: true } });

				expect(page.getByText("apple", { exact: true }).query()).not.toBe(null);
				expect(page.getByText("banana", { exact: true }).query()).not.toBe(null);
				expect(page.getByText("cherry", { exact: true }).query()).not.toBe(null);
			});

			it("should show all items when query matches current selection", async () => {
				const items = ["apple", "banana", "cherry"];

				await render(ComboboxTree, {
					items,
					withTrigger: true,
					rootProps: { defaultValue: "apple" },
				});

				const input = page.getByTestId("input").element();
				const trigger = page.getByTestId("trigger").element();

				await userEvent.click(trigger);

				const appleOption = await vi.waitFor(() =>
					page.getByText("apple", { exact: true }).element(),
				);
				await userEvent.click(appleOption);

				expect(input).toHaveValue("apple");

				await userEvent.click(trigger);

				expect(await vi.waitFor(() => page.getByText("apple", { exact: true }).element())).not.toBe(
					null,
				);
				expect(
					await vi.waitFor(() => page.getByText("banana", { exact: true }).element()),
				).not.toBe(null);
				expect(
					await vi.waitFor(() => page.getByText("cherry", { exact: true }).element()),
				).not.toBe(null);
			});

			it("should reset input value to selected value when popup closes without selection", async () => {
				const items = ["apple", "banana", "cherry"];
				const onInputValueChange = vi.fn();

				await render(ComboboxTree, {
					items,
					withTrigger: true,
					rootProps: { defaultValue: "apple", onInputValueChange },
				});

				const input = page.getByTestId("input").element();
				const trigger = page.getByTestId("trigger").element();

				await userEvent.click(trigger);
				const appleOption = await vi.waitFor(() =>
					page.getByText("apple", { exact: true }).element(),
				);
				await userEvent.click(appleOption);

				expect(input).toHaveValue("apple");

				await userEvent.click(trigger);
				await userEvent.type(input, "xyz");
				expect(input).toHaveValue("applexyz");

				await userEvent.click(document.body);

				await vi.waitFor(() => expect(input).toHaveValue("apple"));
				expect(onInputValueChange.mock.lastCall?.[0]).toBe("apple");
				expect(onInputValueChange.mock.lastCall?.[1].reason).toBe("none");
			});

			it("should not auto-close during browser autofill", async () => {
				const items = ["apple", "banana", "cherry"];

				await render(ComboboxTree, { items, rootProps: { name: "test", defaultOpen: true } });

				expect(page.getByRole("listbox").element()).not.toBe(null);

				const hiddenInput = page.getByRole("textbox", { includeHidden: true }).query();
				changeValue(hiddenInput!, "apple");

				await settle();

				expect(page.getByRole("listbox").element()).not.toBe(null);
			});
		});
	});

	describe("prop: multiple", () => {
		it('"single" selects and closes, then reopens with selection focused', async () => {
			await render(ComboboxTree, {
				rendered: direct("a", "b", "c"),
				rootProps: { defaultOpen: true },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(page.getByRole("option", { name: "b" }).element());
			expect(page.getByRole("listbox").query()).toBe(null);
			expect(input).toHaveValue("b");

			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			expect(page.getByRole("option", { name: "b" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});

		it('"single" keeps the popup open when selection is canceled', async () => {
			const onValueChange = vi.fn((_value, details: ComboboxRootChangeEventDetails) => {
				details.cancel();
			});
			await render(ComboboxTree, {
				rendered: direct("a", "b"),
				rootProps: { defaultOpen: true, onValueChange },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(page.getByRole("option", { name: "b" }).element());

			// The change was canceled, so the value never committed and the popup stays open.
			expect(onValueChange).toHaveBeenCalled();
			expect(page.getByRole("listbox").query()).not.toBe(null);
			expect(input).not.toHaveValue("b");
		});

		it('"multiple" clears uncontrolled input after select when filtering', async () => {
			await render(ComboboxTree, {
				rendered: direct("apple", "banana"),
				rootProps: { multiple: true },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "app");
			await settle();
			await userEvent.click(page.getByRole("option", { name: "apple" }).element());
			await settle();

			// After selecting while filtering, uncontrolled input clears
			expect(input).toHaveValue("");
		});

		it("does not close popup when filtering with input inside popup in multiple mode", async () => {
			await render(ComboboxTree, {
				items,
				inputInside: true,
				withTrigger: true,
				withValue: true,
				rootProps: { multiple: true },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);

			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await userEvent.type(input, "app");
			await userEvent.click(page.getByRole("option", { name: "apple" }).element());

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).not.toBe(null);
			});
			expect(input).toHaveValue("");
		});

		it("keeps the popup input focused through keyboard selection and restores the last selection", async () => {
			await render(ComboboxTree, {
				items,
				inputInside: true,
				withTrigger: true,
				withValue: true,
				rootProps: { multiple: true },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);

			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await userEvent.type(input, "ban");
			await userEvent.keyboard("{ArrowDown}{Enter}");

			expect(page.getByRole("dialog").element()).not.toBe(null);
			expect(input).toHaveFocus();
			expect(input).toHaveValue("");
			expect(trigger).toHaveTextContent("banana");
			expect(page.getByRole("option", { name: "banana" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);

			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
			expect(trigger).toHaveFocus();

			await userEvent.click(trigger);

			const selectedOption = await vi.waitFor(() =>
				page.getByRole("option", { name: "banana" }).element(),
			);
			expect(page.getByTestId("input").element()).toHaveValue("");
			expect(selectedOption).toHaveAttribute("aria-selected", "true");
			await vi.waitFor(() => expect(selectedOption).toHaveAttribute("data-highlighted"));
		});

		it('"multiple" clears typed input on close when no selection made', async () => {
			const onInput = vi.fn();
			await render(ComboboxTree, {
				rendered: direct("apple", "banana"),
				rootProps: { multiple: true, defaultOpen: true, onInputValueChange: onInput },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "app");
			await settle();

			// Close without selecting
			await userEvent.keyboard("{Escape}");

			expect(page.getByRole("listbox").query()).toBe(null);
			expect(input).toHaveValue("");
			expect(onInput.mock.lastCall?.[0]).toBe("");
			expect(onInput.mock.lastCall?.[1].reason).toBe(REASONS.inputClear);
		});

		it("does not clear popup input after canceled multiple value changes", async () => {
			const onInputValueChange = vi.fn();
			const onValueChange = vi.fn((_value, details: ComboboxRootChangeEventDetails) => {
				details.cancel();
			});

			await render(ComboboxTree, {
				rendered: fruits.map(spec),
				inputInside: true,
				withTrigger: true,
				rootProps: { multiple: true, onInputValueChange, onValueChange },
			});

			await userEvent.click(page.getByText("Open", { exact: true }).element());

			const input = await vi.waitFor(() => page.getByTestId("input").element());
			// Wait for the popup to finish opening so the input is interactive (the positioner is
			// `inert` until then).
			await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());
			await userEvent.type(input, "app");
			onInputValueChange.mockClear();

			await userEvent.click(page.getByRole("option", { name: "apple" }).element());

			expect(onValueChange).toHaveBeenCalled();
			expect(input).toHaveValue("app");
			expect(onInputValueChange).not.toHaveBeenCalled();
		});

		it('"single" clears typed input on close when no selection made (input outside popup)', async () => {
			const onInput = vi.fn();
			await render(ComboboxTree, {
				rendered: direct("apple", "banana"),
				rootProps: { defaultOpen: true, onInputValueChange: onInput },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "zz");
			await settle();

			// Close without selecting
			await userEvent.keyboard("{Escape}");

			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
			expect(input).toHaveValue("");
			expect(onInput.mock.lastCall?.[0]).toBe("");
			expect(onInput.mock.lastCall?.[1].reason).toBe(REASONS.inputClear);
		});
	});
});
