// Select.Root with a value that follows the items: an item that goes or changes, and items that are
// emptied.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { nextTask } from "../../kit/kit-frames.js";
import SelectDemo from "./fixtures/select-demo.svelte";

const ABC = [
	{ value: "a", label: "a" },
	{ value: "b", label: "b" },
	{ value: "c", label: "c" },
];
const letters = (...values: string[]) => values.map((value) => ({ value, label: value }));

const trigger = () => page.getByRole("combobox");
const listbox = () => page.getByRole("listbox");
const option = (name: string) => page.getByRole("option", { name, exact: true });

/** Moves focus to the trigger from a script: a click would open it. */
async function focus() {
	(trigger().element() as HTMLElement).focus();
	await expect.element(trigger()).toHaveFocus();
}

describe("Select.Root", () => {
	describe("when the items change", () => {
		/** The demo with no placeholder: an empty value shows as no text. */
		const renderSelect = (props: Parameters<typeof render<typeof SelectDemo>>[1]) =>
			render(SelectDemo, { placeholder: "", ...props });

		it("drops a value whose item is removed, and keeps it dropped when the item returns", async () => {
			const screen = await renderSelect({ value: "a", items: ABC });
			await focus();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("a")).toHaveAttribute("data-selected");
			await expect.element(trigger()).toHaveTextContent("a");

			await screen.rerender({ items: letters("b", "c") });
			await expect.element(option("b")).not.toHaveAttribute("data-selected");
			await screen.rerender({ items: ABC });

			await expect.element(option("a")).not.toHaveAttribute("data-selected");
		});

		it.each([
			{ name: "the selected item is replaced", next: letters("a", "b", "d") },
			{ name: "every item is replaced", next: letters("x", "y", "z") },
		])("resets the value when $name and the item count is unchanged", async ({ next }) => {
			const onValueChange = vi.fn();
			const screen = await renderSelect({ value: "c", rootProps: { onValueChange }, items: ABC });
			await expect.element(trigger()).toHaveTextContent("c");
			// The items register once the popup has mounted.
			await userEvent.click(trigger());
			await expect.element(listbox()).toBeVisible();

			await screen.rerender({ items: next });

			await expect.poll(() => onValueChange.mock.lastCall?.[0]).toBe(null);
			await expect.element(trigger()).not.toHaveTextContent("c");
		});

		it("keeps the value when the items are only reordered", async () => {
			const onValueChange = vi.fn();
			const screen = await renderSelect({ value: "c", rootProps: { onValueChange }, items: ABC });
			await userEvent.click(trigger());
			await expect.element(listbox()).toBeVisible();

			await screen.rerender({ items: letters("c", "a", "b") });

			await expect.element(option("c")).toHaveAttribute("data-selected", "");
			expect(onValueChange).not.toHaveBeenCalled();
			await expect.element(trigger()).toHaveTextContent("c");
		});

		it("goes back to defaultValue when the chosen item is removed", async () => {
			const screen = await renderSelect({ rootProps: { defaultValue: "b" }, items: ABC });
			await userEvent.click(trigger());
			await userEvent.click(option("c"));

			await screen.rerender({ items: letters("a", "b") });
			await expect.element(trigger()).toHaveTextContent("b");
			await userEvent.click(trigger());

			await expect.element(option("b")).toHaveAttribute("data-selected", "");
		});

		it("opens with nothing selected once the app's value has lost its item", async () => {
			const screen = await renderSelect({ value: "c", items: ABC });
			await expect.element(trigger()).toHaveTextContent("c");

			await screen.rerender({ items: letters("a", "b") });
			await userEvent.click(trigger());
			await expect.element(listbox()).toBeVisible();

			// Opening doesn't break, and no option is selected: the value left the list.
			await expect.element(option("a")).not.toHaveAttribute("data-selected");
			await expect.element(option("b")).not.toHaveAttribute("data-selected");
		});

		it("falls back to null when the chosen and the default items are both removed", async () => {
			const screen = await renderSelect({ rootProps: { defaultValue: "b" }, items: ABC });
			await userEvent.click(trigger());
			await userEvent.click(option("c"));

			await screen.rerender({ items: letters("a", "c") });
			await screen.rerender({ items: letters("a") });

			// No fallback remains: the value resets to null.
			await expect.element(trigger()).toHaveTextContent("");
			await userEvent.click(trigger());
			await expect.element(option("a")).not.toHaveAttribute("data-selected");
		});

		it("falls back to null when the app's item and the others after it are removed", async () => {
			const screen = await renderSelect({ value: "c", items: ABC });

			await screen.rerender({ items: letters("a", "c") });
			await screen.rerender({ items: letters("a") });
			await userEvent.click(trigger());

			await expect.element(option("a")).not.toHaveAttribute("data-selected");
		});

		describe("when they are emptied", () => {
			const mounted = () => page.getByRole("option", { includeHidden: true }).all();

			it("resets the value, and changes nothing when they come back", async () => {
				const onValueChange = vi.fn();
				const screen = await renderSelect({
					placeholder: "Pick one",
					rootProps: { defaultValue: "b", onValueChange },
					items: ABC,
				});
				// The trigger's focus mounts the items.
				await focus();
				await expect.poll(mounted).toHaveLength(3);

				await screen.rerender({ items: [] });
				await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
				expect(onValueChange.mock.calls[0][0]).toBe(null);
				await expect.element(trigger()).toHaveTextContent("Pick one");

				// Items coming back are a first render: nothing is reconciled.
				await screen.rerender({ items: ABC });
				await expect.poll(mounted).toHaveLength(3);
				await nextTask();
				expect(onValueChange).toHaveBeenCalledTimes(1);
			});

			it("empties a multiple value", async () => {
				const onValueChange = vi.fn();
				const screen = await renderSelect({
					rootProps: { multiple: true, defaultValue: ["a", "c"], onValueChange },
					items: ABC,
				});
				await focus();
				await expect.poll(mounted).toHaveLength(3);

				await screen.rerender({ items: [] });

				await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
				expect(onValueChange.mock.calls[0][0]).toEqual([]);
			});

			it("reports no change when the select unmounts", async () => {
				const onValueChange = vi.fn();
				const screen = await renderSelect({
					rootProps: { defaultValue: "b", onValueChange },
					items: ABC,
				});
				await focus();
				await expect.poll(mounted).toHaveLength(3);

				await screen.unmount();
				await nextTask();

				expect(onValueChange).not.toHaveBeenCalled();
			});
		});
	});
});
