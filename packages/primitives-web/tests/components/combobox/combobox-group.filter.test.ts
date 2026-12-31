// Combobox.Group (filter): uses the derived value for selection and resolves the label while
// closed; resolves the label of an initially selected value; filters items by their derived labels
// and drops empty groups; passes leaf source items to a custom root filter; applies the limit…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Combobox } from "#lib/components/combobox/index.js";

import ComboboxCreatedItems from "./fixtures/combobox-created-items.svelte";
import ComboboxGroupedCollection from "./fixtures/combobox-grouped-collection.svelte";

class User {
	readonly id: number;
	readonly name: string;

	constructor(id: number, name: string) {
		this.id = id;
		this.name = name;
	}
}

const users: User[] = [new User(1, "Alice"), new User(2, "Bob"), new User(3, "Carol")];

const getUserId = (user: User) => user.id;

const getUserName = (user: User) => user.name;

describe("Combobox.createItems", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("grouped items", () => {
		interface Team {
			value: string;
			items: User[];
		}

		const teams: Team[] = [
			{ value: "Engineering", items: [users[0]!, users[1]!] },
			{ value: "Design", items: [users[2]!] },
		];

		/** The `GroupedApp`: grouped data in a collection, rendered group by group. */
		function groupedProps(props: Record<string, unknown> = {}) {
			return {
				rootProps: {
					items: Combobox.createItems(teams, { getValue: getUserId, getLabel: getUserName }),
					...props,
				},
				list: "groups" as const,
			};
		}

		it("uses the derived value for selection and resolves the label while closed", async () => {
			const onValueChange = vi.fn();

			await render(ComboboxCreatedItems, groupedProps({ defaultOpen: true, onValueChange }));

			await userEvent.click(page.getByRole("option", { name: "Bob" }).element());

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
			expect((page.getByTestId("input").element() as HTMLInputElement).value).toBe("Bob");
		});

		it("resolves the label of an initially selected value", async () => {
			await render(ComboboxCreatedItems, groupedProps({ defaultValue: 3 }));

			expect((page.getByTestId("input").element() as HTMLInputElement).value).toBe("Carol");
		});

		it("filters items by their derived labels and drops empty groups", async () => {
			await render(ComboboxCreatedItems, groupedProps({ defaultOpen: true }));

			await userEvent.type(page.getByTestId("input").element(), "car");

			expect(page.getByRole("option", { name: "Alice" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "Carol" }).element()).not.toBe(null);
			expect(page.getByText("Engineering", { exact: true }).query()).toBe(null);
			expect(page.getByText("Design", { exact: true }).element()).not.toBe(null);
		});

		it("passes leaf source items to a custom root filter", async () => {
			const filter = vi.fn((user: User) => user.id === 3);

			await render(ComboboxCreatedItems, groupedProps({ defaultOpen: true, filter }));

			await userEvent.type(page.getByTestId("input").element(), "x");

			expect(page.getByRole("option", { name: "Alice" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "Carol" }).element()).not.toBe(null);
			expect(filter.mock.calls.every(([item]) => "name" in item)).toBe(true);
			expect(new Set(filter.mock.calls.map(([item]) => item.id))).toEqual(new Set([1, 2, 3]));
		});

		it("applies the limit across groups and drops the emptied ones", async () => {
			await render(ComboboxCreatedItems, groupedProps({ defaultOpen: true, limit: 1 }));

			expect(page.getByRole("option").elements()).toHaveLength(1);
			expect(page.getByText("Engineering", { exact: true }).element()).not.toBe(null);
			expect(page.getByText("Design", { exact: true }).query()).toBe(null);
		});

		it("projects externally filtered grouped source items into the derived value domain", async () => {
			const onValueChange = vi.fn();

			await render(
				ComboboxCreatedItems,
				groupedProps({
					defaultOpen: true,
					filteredItems: [{ value: "Design", items: [users[2]] }],
					onValueChange,
				}),
			);

			expect(page.getByRole("option").elements()).toHaveLength(1);

			await userEvent.click(page.getByRole("option", { name: "Carol" }).element());

			expect(onValueChange.mock.lastCall?.[0]).toBe(3);
		});

		it("resets an emptied external result when reopening a grouped selection", async () => {
			const initial = groupedProps({
				defaultValue: 3,
				filteredItems: [{ value: "Design", items: [users[2]] }],
			});
			const view = await render(ComboboxCreatedItems, initial);

			expect(page.getByTestId("input").element()).toHaveValue("Carol");

			await view.rerender({ rootProps: { ...initial.rootProps, filteredItems: [] } });
			await userEvent.click(page.getByTestId("input").element());

			await expect.poll(() => page.getByRole("option").elements()).toHaveLength(3);
			expect(page.getByRole("option", { name: "Carol" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});

		it("resets an initially empty external result when opening a grouped selection", async () => {
			await render(ComboboxCreatedItems, groupedProps({ defaultValue: 3, filteredItems: [] }));

			expect(page.getByTestId("input").element()).toHaveValue("Carol");

			await userEvent.click(page.getByTestId("input").element());

			await expect.poll(() => page.getByRole("option").elements()).toHaveLength(3);
			expect(page.getByRole("option", { name: "Carol" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});

		it("only applies accessors to group items", async () => {
			const getValue = vi.fn((user: User) => user.id);
			const getLabel = vi.fn((user: User) => user.name);
			const items = Combobox.createItems(teams, { getValue, getLabel });

			await render(ComboboxCreatedItems, {
				rootProps: { items, defaultOpen: true },
				list: "groups",
				groupLabel: false,
			});

			// Filtering and resolving a selection force both accessors over the collection's leaves.
			await userEvent.type(page.getByRole("combobox").element(), "a");
			await userEvent.click(page.getByRole("option", { name: "Carol" }).element());

			expect(new Set(getValue.mock.calls.map(([item]) => item.id))).toEqual(new Set([1, 2, 3]));
			expect(new Set(getLabel.mock.calls.map(([item]) => item.name))).toEqual(
				new Set(["Alice", "Bob", "Carol"]),
			);
		});
	});
});

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("coverage edge cases", () => {
		it("omits groups with no matching items", async () => {
			const groups = [
				{ value: "fruit", items: ["apple"] },
				{ value: "vegetables", items: ["broccoli"] },
			];
			await render(ComboboxGroupedCollection, {
				groups,
				rootProps: { defaultOpen: true },
			});

			await userEvent.type(page.getByRole("combobox").element(), "app");

			expect(page.getByText("fruit", { exact: true }).element()).not.toBe(null);
			expect(page.getByText("vegetables", { exact: true }).query()).toBe(null);
		});
	});
});
