// Select.Root's typeahead: typed text selects a match on a closed trigger and highlights one in an
// open popup, by label, skipping disabled items, and anew after focus leaves or the value resets.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import SelectDemo from "./fixtures/select-demo.svelte";
import SelectWithField from "./fixtures/select-with-field.svelte";

const trigger = () => page.getByRole("combobox");
const option = (name: string) => page.getByRole("option", { name, exact: true });
const shown = () => page.getByTestId("value").element().textContent;
const letters = (...values: string[]) => values.map((value) => ({ value, label: value }));

/** The demo with its value shown in `data-testid="value"`, empty when nothing is selected. */
function renderSelect(props: Parameters<typeof render<typeof SelectDemo>>[1] = {}) {
	return render(SelectDemo, { valueProps: { "data-testid": "value" }, placeholder: "", ...props });
}

/**
 * Moves focus to `target` from a script: a click on the trigger would open it, and a Tab starts
 * from wherever an earlier test left the browser's focus starting point.
 */
async function focus(target = trigger()) {
	(target.element() as HTMLElement).focus();
	await expect.element(target).toHaveFocus();
}

describe("Select.Root", () => {
	it("leaves what is typed to a text field in the popup", async () => {
		await render(SelectWithField);
		await userEvent.click(trigger());
		await userEvent.click(page.getByTestId("note"));

		await userEvent.keyboard("last lap");

		await expect.element(page.getByTestId("note")).toHaveValue("last lap");
		await expect.element(page.getByTestId("note")).toHaveFocus();
	});

	describe("on a closed trigger", () => {
		it("selects the item a typed letter starts, once the popup has closed", async () => {
			await renderSelect({ items: letters("apple", "banana") });
			await userEvent.click(trigger());
			await expect.element(page.getByRole("listbox")).toBeVisible();
			await userEvent.keyboard("{Escape}");
			await expect.poll(() => page.getByRole("listbox").query()).toBe(null);
			await focus();

			await userEvent.keyboard("b");

			await expect.poll(shown).toBe("banana");
		});

		it("opens with Space and selects nothing, also where an item's text starts with one", async () => {
			const onValueChange = vi.fn();
			await renderSelect({ items: letters(" apple", "banana"), rootProps: { onValueChange } });
			await focus();
			// The hidden items that a typed letter finds are there.
			await expect
				.poll(() => page.getByRole("option", { includeHidden: true }).all())
				.toHaveLength(2);

			await userEvent.keyboard(" ");

			await expect.element(page.getByRole("listbox")).toBeVisible();
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("starts a new search once focus has left the select", async () => {
			await renderSelect({ items: letters("apple", "banana", "avocado") });
			await focus();
			await userEvent.keyboard("b");
			await expect.poll(shown).toBe("banana");

			// Leaving and returning within the timeout doesn't continue the "b" search. Focus moves
			// by script: WebKit's Tab skips buttons.
			await focus(page.getByRole("button", { name: "Outside" }));
			await focus();
			await userEvent.keyboard("a");

			await expect.poll(shown).toBe("avocado");
		});

		it("skips a disabled item and selects the next match", async () => {
			await renderSelect({
				value: null,
				items: [
					{ value: "apricot", label: "apricot", props: { disabled: true } },
					{ value: "avocado", label: "avocado" },
				],
			});
			// One "a" skips the disabled "apricot" and lands on "avocado", as a native `<select>` does.
			await focus();

			await userEvent.keyboard("a");

			await expect.poll(shown).toBe("avocado");
		});

		it("selects a match when the root is given items", async () => {
			await renderSelect({
				rootProps: { items: { apple: "Apple", cherry: "Cherry" } },
				value: null,
				items: [
					{ value: "apple", label: "Apple" },
					{ value: "cherry", label: "Cherry" },
				],
			});
			// The popup never opens: the trigger's focus mounts the items for closed typeahead.
			await focus();

			await userEvent.keyboard("c");

			await expect.poll(shown).toBe("Cherry");
		});

		it("selects nothing when the only match is disabled", async () => {
			await renderSelect({
				value: null,
				items: [
					{ value: "cherry", label: "cherry" },
					{ value: "banana", label: "banana", props: { disabled: true } },
				],
			});
			await focus();

			await userEvent.keyboard("b");

			expect(shown()).toBe("");
		});

		it("cycles through the enabled matches past a disabled double-letter item", async () => {
			await renderSelect({
				value: null,
				items: [
					{ value: "aaron", label: "aaron", props: { disabled: true } },
					{ value: "apple", label: "apple" },
					{ value: "avocado", label: "avocado" },
				],
			});
			// The disabled "aaron" doesn't count toward the doubled-letter guard.
			await focus();

			await userEvent.keyboard("a");
			await expect.poll(shown).toBe("apple");
			await userEvent.keyboard("a");

			await expect.poll(shown).toBe("avocado");
		});

		it("starts from the first match after the app resets the value", async () => {
			const screen = await renderSelect({ value: null, items: letters("a1", "a2") });
			await focus();
			await userEvent.keyboard("a");
			await expect.poll(shown).toBe("a1");

			// The app resets the value from a button the user pressed.
			await userEvent.click(page.getByRole("button", { name: "Outside" }));
			screen.component.setValue(null);
			await focus();
			await userEvent.keyboard("a");

			await expect.poll(shown).toBe("a1");
		});

		it("searches from the value the app sets while closed", async () => {
			const screen = await renderSelect({ value: "dog", items: letters("car", "cat", "dog") });
			expect(shown()).toBe("dog");

			// The app sets the value from a button the user pressed.
			await userEvent.click(page.getByRole("button", { name: "Outside" }));
			await screen.rerender({ value: "car" });
			await expect.poll(shown).toBe("car");
			await focus();
			await userEvent.keyboard("c");
			await expect.poll(shown).toBe("cat");
			await userEvent.keyboard("a");

			await expect.poll(shown).toBe("cat");
		});

		it("selects nothing while the root is readOnly", async () => {
			const handleValueChange = vi.fn();
			await renderSelect({
				rootProps: { onValueChange: handleValueChange, readOnly: true },
				items: letters("apple", "banana"),
			});
			await focus();

			await userEvent.keyboard("b");

			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(shown()).toBe("");
		});
	});

	describe("in an open popup", () => {
		it("matches an item by its label when the rendered text differs", async () => {
			await renderSelect({
				positionerProps: { alignItemWithTrigger: false },
				items: [
					{ value: "us", label: "Option 1", props: { label: "United States" } },
					{ value: "fr", label: "Option 2", props: { label: "France" } },
					{ value: "ca", label: "Option 3", props: { label: "Canada" } },
				],
			});
			await focus();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("Option 1")).toHaveFocus();

			// Only the label matches; the rendered text is "Option 2".
			await userEvent.keyboard("fr");

			await expect.element(option("Option 2")).toHaveFocus();
		});

		it("treats Space as part of the text, not as a press on the item", async () => {
			const handleItemClick = vi.fn();
			const handleValueChange = vi.fn();
			await renderSelect({
				rootProps: { defaultOpen: true, onValueChange: handleValueChange },
				items: [
					{ value: "one", label: "Item One", props: { onclick: () => handleItemClick() } },
					{ value: "two", label: "Item Two", props: { onclick: () => handleItemClick() } },
				],
			});
			await focus(option("Item One"));

			await userEvent.keyboard("Item T");

			expect(handleItemClick).not.toHaveBeenCalled();
			expect(handleValueChange).not.toHaveBeenCalled();
			await expect.element(option("Item Two")).toHaveFocus();
		});

		it("skips a disabled item when highlighting", async () => {
			await renderSelect({
				rootProps: { defaultOpen: true },
				items: [
					{ value: "apricot", label: "apricot", props: { disabled: true } },
					{ value: "avocado", label: "avocado" },
				],
			});
			await focus(option("avocado"));

			// Open-state typeahead highlights; "a" skips the disabled "apricot".
			await userEvent.keyboard("a");

			await expect.element(option("avocado")).toHaveAttribute("data-highlighted");
			await expect.element(option("apricot")).not.toHaveAttribute("data-highlighted");
		});

		it("moves the highlight, and selects nothing, while the root is readOnly", async () => {
			const handleValueChange = vi.fn();
			await renderSelect({
				rootProps: { defaultOpen: true, onValueChange: handleValueChange, readOnly: true },
				items: letters("apple", "banana"),
			});
			await focus(option("apple"));

			await userEvent.keyboard("b");

			await expect.element(option("banana")).toHaveAttribute("data-highlighted");
			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(shown()).toBe("");
		});
	});
});
