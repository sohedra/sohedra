// Combobox.Trigger (typeahead): selects item when typing on focused trigger (input inside popup);
// selects item when typing after the popup has been opened and closed (items prop, strict:);
// selects item when typing after the popup has been opened and closed (items prop, strict: true)…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const FRUITS = ["apple", "apricot", "banana"];

function rendered(disabled: readonly string[]) {
	return FRUITS.map((fruit) => ({
		value: fruit,
		text: fruit,
		props: { disabled: disabled.includes(fruit) },
	}));
}

describe("Combobox.Trigger", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("typeahead", () => {
		it("selects item when typing on focused trigger (input inside popup)", async () => {
			await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				withValue: true,
				items: ["apple", "banana", "cherry"],
			});

			const trigger = page.getByTestId("trigger").element();

			expect(trigger).not.toHaveTextContent("apple");

			trigger.focus();
			await settle();
			await userEvent.keyboard("a");

			expect(trigger).toHaveTextContent("apple");
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it.each([false])(
			"selects item when typing after the popup has been opened and closed (items prop, strict: %s)",
			async () => {
				await render(ComboboxTree, {
					withInput: false,
					withTrigger: true,
					withValue: true,
					items: ["apple", "banana", "cherry"],
				});

				const trigger = page.getByTestId("trigger").element();

				// Opening mounts the list (rendered labels overwrite the derived ones) and closing
				// unmounts it, clearing the registered labels. Typeahead must still work afterwards.
				await userEvent.click(trigger);
				await vi.waitFor(() => page.getByRole("listbox").element());
				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});
				// Focus returns to the trigger asynchronously after close.
				await vi.waitFor(() => {
					expect(trigger).toHaveFocus();
				});

				await userEvent.keyboard("b");

				await vi.waitFor(() => {
					expect(trigger).toHaveTextContent("banana");
				});
			},
		);

		// React's StrictMode (the `strict: true` run) has no Svelte counterpart.
		// oxlint-disable-next-line vitest/no-disabled-tests -- the skipped case records a deliberate difference
		it.skip("selects item when typing after the popup has been opened and closed (items prop, strict: true)", () => {});

		it.each([false, true])(
			"cycles to the next matching item when typing after open/close (no items prop, keepMounted %s)",
			async (keepMounted) => {
				await render(ComboboxTree, {
					withInput: false,
					withTrigger: true,
					withValue: true,
					portalProps: { keepMounted },
					rendered: [
						{ value: "apple", text: "apple" },
						{ value: "apricot", text: "apricot" },
						{ value: "banana", text: "banana" },
					],
					rootProps: { defaultValue: "apple" },
				});

				const trigger = page.getByTestId("trigger").element();

				await userEvent.click(trigger);
				await vi.waitFor(() => page.getByRole("listbox").element());
				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});
				await vi.waitFor(() => {
					expect(trigger).toHaveFocus();
				});

				// Typeahead starts matching after the selected item, like a native select.
				await userEvent.keyboard("a");
				await vi.waitFor(() => {
					expect(trigger).toHaveTextContent("apricot");
				});
			},
		);

		it("cycles from the selected item after reordering items while closed (no items prop)", async () => {
			const entry = (item: string) => ({ value: item, text: item, key: item });
			let reorder = () => {};
			const view = await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				withValue: true,
				rendered: ["apple", "apricot", "banana"].map(entry),
				rootProps: { defaultValue: "apple" },
				buttons: [{ testId: "reorder", label: "reorder", onclick: () => reorder() }],
			});
			reorder = () => void view.rerender({ rendered: ["apricot", "apple", "banana"].map(entry) });

			const trigger = page.getByTestId("trigger").element();

			// Open and close so the trigger path force-mounts the list.
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("listbox").element());
			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});
			await vi.waitFor(() => {
				expect(trigger).toHaveFocus();
			});

			// Reorder while closed: apple moves from index 0 to index 1.
			dispatch(page.getByTestId("reorder").element(), "click");
			await settle();

			// Typeahead starts after the selected item; from apple it wraps to apricot.
			await userEvent.keyboard("a");
			await vi.waitFor(() => {
				expect(trigger).toHaveTextContent("apricot");
			});
		});

		it("only matches mounted indexed item labels when typing on the focused trigger", async () => {
			const entry = (item: string, index: number) => ({
				value: item.toLowerCase(),
				text: item,
				key: item,
				props: { index },
			});
			let removeBanana = () => {};
			const view = await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				withValue: true,
				rendered: [entry("Apple", 0), entry("Banana", 1), entry("Blueberry", 2)],
				buttons: [{ testId: "remove", label: "Remove banana", onclick: () => removeBanana() }],
			});
			removeBanana = () =>
				void view.rerender({ rendered: [entry("Apple", 0), entry("Blueberry", 2)] });

			const trigger = page.getByTestId("trigger").element();

			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("listbox").element());

			await userEvent.click(page.getByRole("button", { name: "Remove banana" }).element());
			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "Banana" }).query()).toBe(null);
			});
			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});

			trigger.focus();
			await settle();
			await userEvent.keyboard("b");

			await vi.waitFor(() => {
				expect(trigger).toHaveTextContent("blueberry");
			});
		});
	});
});

describe("<Combobox.Trigger /> closed typeahead and disabled items", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("with rendered items", () => {
		it("skips a disabled item and selects the next enabled match", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				withValue: true,
				rendered: rendered(["apple"]),
				rootProps: { defaultValue: "banana", onValueChange },
			});
			const trigger = page.getByTestId("trigger").element();
			expect(trigger).toHaveTextContent("banana");

			trigger.focus();
			await settle();
			await userEvent.keyboard("a");

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0]![0]).toBe("apricot");
			expect(trigger).toHaveTextContent("apricot");
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("leaves the value unchanged when no enabled item matches", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				withValue: true,
				rendered: rendered(["apple", "apricot"]),
				rootProps: { defaultValue: "banana", onValueChange },
			});
			const trigger = page.getByTestId("trigger").element();

			trigger.focus();
			await settle();
			await userEvent.keyboard("a");

			expect(onValueChange).not.toHaveBeenCalled();
			expect(trigger).toHaveTextContent("banana");
		});
	});
});
