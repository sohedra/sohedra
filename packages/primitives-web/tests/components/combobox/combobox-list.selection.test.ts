// Combobox.List (selection): matches object values using the provided comparator; properly
// deselects object values using the provided comparator; passes item as the first comparator
// argument in multiple mode; does not call comparator with null when clearing the value; does not…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/combobox/combobox-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { createOwner } from "../../kit/kit-owner.svelte.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

type User = { id: number; name: string; source?: string };

const userName = (item: unknown) => (item as User).name;

const userId = (item: unknown) => String((item as User).id);

interface Country {
	code: string;
	label: string;
}

const countryLabel = (item: unknown) => (item as Country).label;

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: isItemEqualToValue", () => {
		it("matches object values using the provided comparator", async () => {
			const users: User[] = [
				{ id: 1, name: "Alice" },
				{ id: 2, name: "Bob" },
			];

			await render(ComboboxTree, {
				items: users,
				label: userName,
				withValueSpan: true,
				rootProps: {
					value: { id: 2, name: "Bob" },
					itemToStringLabel: userName,
					itemToStringValue: userId,
					isItemEqualToValue: (item: User, value: User) => item.id === value.id,
					defaultOpen: true,
				},
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Bob");
			expect(page.getByRole("option", { name: "Bob" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});

		it("properly deselects object values using the provided comparator", async () => {
			const users: User[] = [
				{ id: 1, name: "Alice" },
				{ id: 2, name: "Bob" },
			];

			await render(ComboboxTree, {
				items: users,
				label: userName,
				withValueSpan: true,
				rootProps: {
					defaultValue: [{ id: 2, name: "Bob" }],
					itemToStringLabel: userName,
					itemToStringValue: userId,
					isItemEqualToValue: (item: User, value: User) => item.id === value.id,
					defaultOpen: true,
					multiple: true,
				},
			});

			const option = page.getByRole("option", { name: "Bob" }).element();

			dispatch(option, "click");

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "Bob" }).element()).toHaveAttribute(
					"aria-selected",
					"false",
				);
			});
		});

		it("passes item as the first comparator argument in multiple mode", async () => {
			const users: User[] = [
				{ id: 1, name: "Alice", source: "item" },
				{ id: 2, name: "Bob", source: "item" },
			];

			await render(ComboboxTree, {
				items: users,
				label: userName,
				rootProps: {
					defaultValue: [{ id: 2, name: "Bob", source: "selected" }],
					itemToStringLabel: userName,
					itemToStringValue: userId,
					isItemEqualToValue: (item: User, value: User) =>
						item.id === value.id && item.source === "item" && value.source === "selected",
					defaultOpen: true,
					multiple: true,
				},
			});

			const option = page.getByRole("option", { name: "Bob" }).element();
			expect(option).toHaveAttribute("aria-selected", "true");

			dispatch(option, "click");

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "Bob" }).element()).toHaveAttribute(
					"aria-selected",
					"false",
				);
			});
		});

		it("does not call comparator with null when clearing the value", async () => {
			const users: User[] = [
				{ id: 1, name: "Alice" },
				{ id: 2, name: "Bob" },
			];

			const compare = vi.fn((item: User, value: User | null) => {
				if (value == null) {
					throw new Error("Compared against null");
				}
				return item.id === value.id;
			});

			const view = await render(ComboboxTree, {
				items: users,
				label: userName,
				withInput: false,
				withTrigger: true,
				withValue: true,
				valueProps: { "data-testid": "value" },
				withClear: true,
				clearProps: { keepMounted: true },
				rootProps: {
					defaultValue: users[0],
					itemToStringLabel: userName,
					itemToStringValue: userId,
					isItemEqualToValue: compare,
				},
			});

			const hiddenInput = view.container.querySelector<HTMLInputElement>(
				'input[aria-hidden="true"]',
			);

			const clear = await vi.waitFor(() => page.getByTestId("clear").element());
			await userEvent.click(clear);

			await vi.waitFor(() => {
				expect(hiddenInput?.value ?? "").toBe("");
			});

			expect(compare.mock.calls.length).toBeGreaterThan(0);
			compare.mock.calls.forEach((call) => {
				expect(call[1]).not.toBe(null);
			});
		});

		it("does not call comparator with undefined when items load asynchronously after opening", async () => {
			const loadedItems: Country[] = [
				{ code: "ca", label: "Canada" },
				{ code: "us", label: "United States" },
			];

			const compare = vi.fn((item: Country, value: Country) => {
				if (item == null || value == null) {
					throw new Error("Compared against undefined");
				}
				return item.code === value.code;
			});

			const handleInputValueChange = vi.fn();
			const handleValueChange = vi.fn();

			const view = await render(ComboboxTree, {
				items: undefined,
				label: countryLabel,
				rootProps: {
					value: loadedItems[0],
					inputValue: "",
					onInputValueChange: handleInputValueChange,
					onValueChange: handleValueChange,
					itemToStringLabel: countryLabel,
					isItemEqualToValue: compare,
					filter: null,
				},
			});

			const input = page.getByRole("combobox").element();
			await userEvent.click(input);

			await view.rerender({ items: loadedItems });

			const canada = await vi.waitFor(() => page.getByRole("option", { name: "Canada" }).element());
			dispatch(canada, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => expect(canada).toHaveAttribute("data-highlighted"));
			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "United States" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});

			expect(compare.mock.calls.length).toBeGreaterThan(0);
			compare.mock.calls.forEach((call) => {
				expect(call[0]).not.toBe(null);
				expect(call[0]).not.toBe(undefined);
				expect(call[1]).not.toBe(null);
				expect(call[1]).not.toBe(undefined);
			});
		});

		it("keeps showing items after selecting in controlled input-inside-popup async load flow", async () => {
			const loadedItems: Country[] = [
				{ code: "ca", label: "Canada" },
				{ code: "us", label: "United States" },
			];

			const owner = createOwner({
				items: undefined as Country[] | undefined,
				filter: null,
				value: null as Country | null,
				inputValue: "",
				onInputValueChange: (value: string) => {
					owner.inputValue = value;
				},
				isItemEqualToValue: (item: Country | null, selected: Country | null) =>
					item?.code === selected?.code,
				onValueChange: (value: Country | null) => {
					if (owner.value?.code === value?.code) {
						owner.value = null;
					} else {
						owner.value = value;
					}
				},
			});

			await render(ComboboxTree, {
				label: countryLabel,
				inputInside: true,
				withTrigger: true,
				withEmpty: true,
				emptyText: "No countries found.",
				rootProps: owner,
			});

			const trigger = page.getByTestId("trigger").element();

			await userEvent.click(trigger);
			// The App's `countries` prop.
			owner.items = loadedItems;
			await settle();

			const canada = await vi.waitFor(() => page.getByRole("option", { name: "Canada" }).element());
			dispatch(canada, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => expect(canada).toHaveAttribute("data-highlighted"));

			await userEvent.click(canada);
			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));

			await userEvent.click(trigger);

			await vi.waitFor(() => page.getByRole("option", { name: "Canada" }).element());
			expect(page.getByRole("option", { name: "United States" }).element()).toBeInTheDocument();
		});

		const fruit = (label: string, rank: number) => ({ label, rank });

		type Fruit = ReturnType<typeof fruit>;

		it.each([
			{ name: "another item takes its index", labels: ["Lime", "Pear", "Plum"] },
			{ name: "its index is out of range", labels: ["Lime"] },
		])("selects the highlighted item after a refresh when $name", async ({ labels }) => {
			const onValueChange = vi.fn();
			const byLabel = (item: unknown) => (item as Fruit).label;
			const view = await render(ComboboxTree, {
				items: ["Pear", "Plum", "Lime"].map(fruit),
				label: byLabel,
				rootProps: {
					isItemEqualToValue: (item: Fruit, value: Fruit) => item.rank === value.rank,
					onValueChange,
				},
			});
			await userEvent.click(page.getByRole("combobox"));
			await expect.element(page.getByRole("listbox")).toBeInTheDocument();
			await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
			await expect
				.element(page.getByRole("option", { name: "Lime" }))
				.toHaveAttribute("data-highlighted");

			// The refreshed ranks can now belong to a different fruit.
			const items = labels.map(fruit);
			await view.rerender({
				items,
				rootProps: {
					isItemEqualToValue: (item: Fruit, value: Fruit) => item.label === value.label,
					onValueChange,
				},
			});

			await expect
				.element(page.getByRole("option", { name: "Lime" }))
				.toHaveAttribute("data-highlighted");
			await userEvent.keyboard("{Enter}");
			expect(onValueChange.mock.lastCall?.[0]).toBe(items[0]);
		});
	});
});
