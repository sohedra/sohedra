// Select.Root with a value that follows the items: an item that goes or changes, items that are
// emptied, items and the value the app changes together, and the selected item an opening finds.

import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { nextTask } from "../../kit/kit-frames.js";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectInlineValues from "./fixtures/select-inline-values.svelte";
import SelectSetsValueOnOpen from "./fixtures/select-sets-value-on-open.svelte";

const ABC = [
	{ value: "a", label: "a" },
	{ value: "b", label: "b" },
	{ value: "c", label: "c" },
];
const letters = (...values: string[]) => values.map((value) => ({ value, label: value }));
const PEOPLE = letters("alice", "bob", "carol", "dave");

const trigger = () => page.getByRole("combobox");
const listbox = () => page.getByRole("listbox");
const option = (name: string) => page.getByRole("option", { name, exact: true });

/** Moves focus to the trigger from a script: a click would open it. */
async function focus() {
	(trigger().element() as HTMLElement).focus();
	await expect.element(trigger()).toHaveFocus();
}

describe("Select.Root", () => {
	describe("when onOpenChange sets the value as the popup opens", () => {
		it.each([
			{ name: "string", of: (id: string): unknown => id },
			{ name: "object", of: (id: string): unknown => ({ id }) },
		])("opens on the new $name value", async ({ of }) => {
			await render(SelectSetsValueOnOpen, {
				options: ["alice", "bob", "carol"].map(of),
				initial: of("alice"),
				next: () => of("carol"),
			});
			await focus();
			await userEvent.keyboard("{ArrowDown}");

			await expect.element(option("carol")).toHaveFocus();
			await expect.element(option("carol")).toHaveAttribute("data-highlighted");
			await expect.element(trigger()).toHaveTextContent("carol");
		});

		it("opens on the new value when it reopens during its exit animation", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			onTestFinished(() => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
			});
			await render(SelectSetsValueOnOpen, {
				options: ["alice", "bob", "carol"],
				initial: "alice",
				next: (value) => (value === "carol" ? "bob" : "carol"),
			});
			await focus();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("carol")).toHaveFocus();

			await userEvent.keyboard("{Escape}");
			await expect.element(listbox()).toHaveAttribute("data-ending-style");
			await focus();
			await userEvent.keyboard("{ArrowDown}");

			await expect.element(option("bob")).toHaveFocus();
			await expect.element(option("bob")).toHaveAttribute("data-highlighted");
		});
	});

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
				expect(onValueChange.mock.calls[0]![0]).toBe(null);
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
				expect(onValueChange.mock.calls[0]![0]).toEqual([]);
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

	describe("when the app changes the items and the value together", () => {
		it.each([
			{ name: "single", multiple: false, value: "dave", next: "bob" },
			{ name: "multiple", multiple: true, value: ["dave"], next: ["bob"] },
		])(
			"keeps the new value and the focus in $name mode when the old item goes in that update",
			async ({ multiple, value, next }) => {
				const onValueChange = vi.fn();
				const screen = await render(SelectDemo, {
					open: true,
					value,
					rootProps: { multiple, modal: false, onValueChange },
					items: PEOPLE,
				});
				await expect.element(option("dave")).toHaveAttribute("data-selected");
				const alice = option("alice");
				(alice.element() as HTMLElement).focus();
				await expect.element(alice).toHaveFocus();
				await expect.element(alice).toHaveAttribute("data-highlighted");

				await screen.rerender({ items: letters("alice", "bob"), value: next });

				await expect.element(option("bob")).toHaveAttribute("data-selected");
				expect(onValueChange).not.toHaveBeenCalled();
				await expect.element(alice).toHaveFocus();
				await expect.element(alice).toHaveAttribute("data-highlighted");
				await userEvent.keyboard("{ArrowDown}");
				await expect.element(option("bob")).toHaveFocus();
			},
		);

		it("uses the new multiple setting when the items and the value change with it", async () => {
			const onValueChange = vi.fn();
			const screen = await render(SelectDemo, {
				open: true,
				value: "alice",
				rootProps: { multiple: false, modal: false, onValueChange },
				items: letters("alice", "bob", "carol"),
			});
			await expect.element(listbox()).not.toHaveAttribute("aria-multiselectable");

			await screen.rerender({
				rootProps: { multiple: true, modal: false, onValueChange },
				value: ["alice"],
				items: letters("alice", "bob"),
			});

			await expect.element(listbox()).toHaveAttribute("aria-multiselectable", "true");
			await expect.element(option("carol")).not.toBeInTheDocument();
			await expect.element(option("alice")).toHaveAttribute("data-selected");
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("uses the new isItemEqualToValue when the items and the value change with it", async () => {
			const onValueChange = vi.fn();
			const [alice, bob, carol] = [{ id: "alice" }, { id: "bob" }, { id: "carol" }];
			const objects = (...items: { id: string }[]) =>
				items.map((item) => ({ value: item, label: item.id }));
			const screen = await render(SelectDemo, {
				open: true,
				value: alice,
				rootProps: { modal: false, onValueChange, isItemEqualToValue: Object.is },
				items: objects(alice, bob, carol),
			});
			await expect.element(option("alice")).toHaveAttribute("data-selected");

			await screen.rerender({
				rootProps: {
					modal: false,
					onValueChange,
					isItemEqualToValue: (item, selected) =>
						(item as { id: string }).id === (selected as { id: string }).id,
				},
				value: { id: "bob" },
				items: objects(alice, bob),
			});

			await expect.element(option("bob")).toHaveAttribute("data-selected");
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});

	describe("the selected item an opening finds", () => {
		it("highlights the selected item once it mounts after the value changed while open", async () => {
			const screen = await render(SelectDemo, {
				open: true,
				value: "a",
				rootProps: { modal: false },
				items: letters("a", "b"),
			});
			await expect.element(option("a")).toHaveAttribute("data-highlighted");

			await screen.rerender({ value: "c" });
			await expect.element(option("a")).toHaveAttribute("data-highlighted");
			await screen.rerender({ items: ABC });

			await expect.element(option("c")).toHaveAttribute("data-highlighted");
		});

		it("highlights an open item whose value changes to the selected value", async () => {
			const screen = await render(SelectDemo, {
				open: true,
				value: "z",
				rootProps: { modal: false },
				inPlace: true,
				items: ABC,
			});
			await expect.element(option("c")).not.toHaveAttribute("data-highlighted");

			// Keyed by position, the item labelled c takes the new value in place.
			await screen.rerender({ items: [...letters("a", "b"), { value: "z", label: "c" }] });

			await expect.element(option("c")).toHaveAttribute("data-highlighted");
		});

		it("opens on the selected item after the app's value changed while closed", async () => {
			const screen = await render(SelectDemo, { value: "a", items: ABC });
			await userEvent.click(trigger());
			await expect.element(option("a")).toHaveAttribute("data-highlighted");
			await userEvent.keyboard("{Escape}");
			await expect.poll(() => listbox().query()).toBe(null);

			await screen.rerender({ value: "c" });
			await userEvent.click(trigger());

			await expect.element(option("c")).toHaveAttribute("data-highlighted");
		});

		it("opens on the selected item when each item's inline value is a new object", async () => {
			await render(SelectInlineValues, { value: { id: "b" } });

			await userEvent.click(trigger());

			await expect.element(option("b")).toHaveAttribute("data-highlighted");
		});

		it("keeps the value when the items come back as new objects without isItemEqualToValue", async () => {
			const onValueChange = vi.fn();
			const users = () => [
				{ value: { name: "alice" }, label: "alice" },
				{ value: { name: "bob" }, label: "bob" },
			];
			const first = users();
			const screen = await render(SelectDemo, {
				value: first[1]!.value,
				rootProps: { onValueChange, itemToStringLabel: (user) => (user as { name: string }).name },
				// Keyed by position, as an app keys refetched rows by a stable id.
				inPlace: true,
				items: first,
			});
			await userEvent.click(trigger());
			await expect.element(listbox()).toBeVisible();
			await expect.element(trigger()).toHaveTextContent("bob");

			// The same rows come back as new objects; none of them was removed.
			await screen.rerender({ items: users() });
			await nextTask();

			expect(onValueChange).not.toHaveBeenCalled();
			await expect.element(trigger()).toHaveTextContent("bob");
		});

		it("keeps the highlight on an item unchosen with the keyboard when its value is a new object", async () => {
			await render(SelectInlineValues, { multiple: true, value: [{ id: "b" }, { id: "c" }] });
			await userEvent.click(trigger());
			await expect.element(option("b")).toHaveFocus();
			await expect.element(option("b")).toHaveAttribute("data-highlighted");

			await userEvent.keyboard("{Enter}");

			await expect.element(option("b")).toHaveAttribute("aria-selected", "false");
			await expect.element(option("b")).toHaveAttribute("data-highlighted");
			await expect.element(option("b")).toHaveFocus();
		});
	});
});
