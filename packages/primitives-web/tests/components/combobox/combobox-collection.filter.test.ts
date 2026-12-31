// Combobox.Collection (filter): keeps nullish entries out of the accessors and out of filtered
// results; filters items by their derived labels; keeps filtering on the collection label when
// itemToStringLabel is provided; uses the root locale for filtering; passes source items to a…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Combobox } from "#lib/components/combobox/index.js";

import ComboboxCreatedItems from "./fixtures/combobox-created-items.svelte";

class User {
	readonly id: number;
	readonly name: string;

	constructor(id: number, name: string) {
		this.id = id;
		this.name = name;
	}
}

const users: User[] = [new User(1, "Alice"), new User(2, "Bob"), new User(3, "Carol")];

interface ApiUser {
	id: string;
	name: string;
	role: string;
	email: string;
}

const apiUsers: ApiUser[] = [
	{ id: "user-1", name: "Alice", role: "Engineer", email: "alice@example.com" },
	{ id: "user-2", name: "Bob", role: "Product manager", email: "bob@example.com" },
	{ id: "user-3", name: "Carol", role: "Designer", email: "carol@example.com" },
];

const getUserId = (user: User) => user.id;

const getUserName = (user: User) => user.name;

const userItems = Combobox.createItems(users, {
	getValue: (user) => user.id,
	getLabel: (user) => user.name,
});

interface Person {
	id: string;
	name: string;
}

// Created once and reused by more than one root, the way a module-scope collection is.
const sharedPersonItems = Combobox.createItems([] as Person[], {
	getValue: (person: Person) => person.id,
	getLabel: (person: Person) => person.name,
});

const apiUserItems = (data: ApiUser[] | undefined) =>
	Combobox.createItems(data, {
		getValue: (apiUser: ApiUser) => apiUser.id,
		getLabel: (apiUser: ApiUser) => apiUser.name,
	});

describe("Combobox.createItems", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("integration", () => {
		it("keeps nullish entries out of the accessors and out of filtered results", async () => {
			// A hole in otherwise well-typed data, which is how it reaches a collection in practice.
			const sourceItems = [null, users[0]] as unknown as User[];
			const getValue = vi.fn((user: User) => user.id);
			const items = Combobox.createItems(sourceItems, { getValue, getLabel: getUserName });

			await render(ComboboxCreatedItems, {
				rootProps: { items, filteredItems: [users[0]], defaultValue: 1, defaultOpen: true },
			});

			expect(page.getByTestId("input").element()).toHaveValue("Alice");

			// A hole reaches the render callback while there is no query, exactly as it does for a
			// plain `items` array, but it is dropped as soon as filtering runs.
			await userEvent.type(page.getByTestId("input").element(), "a");

			expect(page.getByRole("option").elements()).toHaveLength(1);
			expect(page.getByRole("option", { name: "Alice" }).element()).not.toBe(null);
			expect(getValue.mock.calls.every(([item]) => item != null)).toBe(true);
		});

		it("filters items by their derived labels", async () => {
			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, defaultOpen: true },
			});

			await userEvent.type(page.getByTestId("input").element(), "bo");

			expect(page.getByRole("option", { name: "Alice" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "Bob" }).element()).not.toBe(null);
		});

		it("keeps filtering on the collection label when itemToStringLabel is provided", async () => {
			await render(ComboboxCreatedItems, {
				rootProps: {
					items: userItems,
					itemToStringLabel: (id: number) => `User ${id}`,
					defaultOpen: true,
				},
			});

			await userEvent.type(page.getByTestId("input").element(), "bo");

			expect(page.getByRole("option", { name: "Alice" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "Bob" }).element()).not.toBe(null);
		});

		it("uses the root locale for filtering", async () => {
			const cities = ["Isparta", "İzmir"];
			const items = Combobox.createItems(cities, {
				getValue: (city) => city,
				getLabel: (city) => city,
			});

			await render(ComboboxCreatedItems, {
				rootProps: { items, locale: "tr", defaultOpen: true },
				itemValue: (city) => city,
				itemText: (city) => String(city),
			});

			await userEvent.type(page.getByTestId("input").element(), "i");

			expect(page.getByRole("option", { name: "Isparta" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "İzmir" }).element()).not.toBe(null);
		});

		it("passes source items to a custom root filter", async () => {
			const filter = vi.fn((user: User) => user.id === 2);

			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, filter, defaultOpen: true },
			});

			await userEvent.type(page.getByTestId("input").element(), "x");

			expect(page.getByRole("option", { name: "Alice" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "Bob" }).element()).not.toBe(null);
			expect(filter.mock.calls.every(([item]) => users.includes(item))).toBe(true);
			expect(new Set(filter.mock.calls.map(([item]) => item.id))).toEqual(new Set([1, 2, 3]));
		});

		it("lets a custom root filter match source fields that are neither the value nor the label", async () => {
			interface Contact {
				id: number;
				name: string;
				email: string;
			}

			const contacts: Contact[] = [
				{ id: 1, name: "Alice", email: "alice@example.com" },
				{ id: 2, name: "Bob", email: "bob@other.com" },
			];
			const items = Combobox.createItems(contacts, {
				getValue: (contact) => contact.id,
				getLabel: (contact) => contact.name,
			});

			await render(ComboboxCreatedItems, {
				rootProps: {
					items,
					filter: (contact: Contact, query: string) => contact.email.includes(query),
					defaultOpen: true,
				},
			});

			await userEvent.type(page.getByTestId("input").element(), "other.com");

			expect(page.getByRole("option", { name: "Alice" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "Bob" }).element()).not.toBe(null);
		});

		it("labels a selection that arrives together with its externally filtered item", async () => {
			// The `App`'s memoized collection, created once.
			const items = apiUserItems([]);

			// One response carries both the result window and the persisted selection, so the label is
			// resolved in the same commit that first projects the item it comes from.
			const view = await render(ComboboxCreatedItems, {
				rootProps: { items, filteredItems: [], value: null },
				list: "none",
				withValueSpan: true,
			});

			await view.rerender({ rootProps: { items, filteredItems: [apiUsers[0]], value: "user-1" } });

			expect(page.getByTestId("input").element()).toHaveValue("Alice");
			expect(page.getByTestId("value").element().textContent).toContain("Alice");
		});

		it("re-labels an unchanged selection when its item arrives in a later external window", async () => {
			const items = apiUserItems([]);

			const view = await render(ComboboxCreatedItems, {
				rootProps: { items, filteredItems: [], value: "user-1" },
				list: "none",
			});

			// Nothing can resolve the label yet, so it degrades to the raw value.
			expect(page.getByTestId("input").element()).toHaveValue("user-1");

			await view.rerender({ rootProps: { items, filteredItems: [apiUsers[0]], value: "user-1" } });

			expect(page.getByTestId("input").element()).toHaveValue("Alice");
		});

		it("labels a defaultValue whose item only exists in the externally filtered window", async () => {
			// The initial input value is derived on the first render, before anything else reads a
			// label from the collection.
			await render(ComboboxCreatedItems, {
				rootProps: { items: apiUserItems([]), filteredItems: apiUsers, defaultValue: "user-1" },
				list: "none",
			});

			expect(page.getByTestId("input").element()).toHaveValue("Alice");
		});

		it("uses the custom comparer to label a value from the externally filtered window", async () => {
			const items = Combobox.createItems([users[0]!], {
				getValue: (user) => user.name.toLowerCase(),
				getLabel: getUserName,
			});

			await render(ComboboxCreatedItems, {
				rootProps: {
					items,
					filteredItems: [users[1]],
					defaultValue: "BOB",
					isItemEqualToValue: (item: string, value: string) =>
						item.toLowerCase() === value.toLowerCase(),
					defaultOpen: true,
				},
				itemValue: (user) => (user as User).name.toLowerCase(),
			});

			expect(page.getByRole("option", { name: "Bob" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
			expect(page.getByTestId("input").element()).toHaveValue("Bob");
		});

		it("keeps an external result visible when the selected item is absent from known data", async () => {
			await render(ComboboxCreatedItems, {
				rootProps: {
					items: apiUserItems([apiUsers[1]!]),
					filteredItems: [apiUsers[0]],
					defaultValue: "user-1",
					defaultOpen: true,
				},
			});

			expect(page.getByTestId("input").element()).toHaveValue("Alice");
			expect(page.getByRole("option", { name: "Alice" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "Bob" }).query()).toBe(null);
		});

		it("projects externally filtered source items into the derived value domain", async () => {
			const onValueChange = vi.fn();

			await render(ComboboxCreatedItems, {
				rootProps: {
					items: userItems,
					filteredItems: [users[2]],
					defaultOpen: true,
					onValueChange,
				},
			});

			expect(page.getByRole("option").elements()).toHaveLength(1);

			await userEvent.click(page.getByRole("option", { name: "Carol" }).element());

			expect(onValueChange.mock.lastCall?.[0]).toBe(3);
		});

		it("degrades the label of an externally filtered item after its window is gone", async () => {
			const externalUser = new User(99, "External user");
			const items = Combobox.createItems(users.slice(0, 1), {
				getValue: getUserId,
				getLabel: getUserName,
			});

			const view = await render(ComboboxCreatedItems, {
				rootProps: { items, filteredItems: [externalUser], defaultOpen: true },
			});

			await userEvent.click(page.getByRole("option", { name: "External user" }).element());

			expect(page.getByTestId("input").element()).toHaveValue("External user");

			// Nothing from a past window is remembered: keep the item in the data or supply
			// `itemToStringLabel` to keep the label.
			await view.rerender({ rootProps: { items, filteredItems: [], defaultOpen: true } });

			expect(page.getByTestId("input").element()).toHaveValue("99");
		});

		it("relabels a borrowed value when a later window carries a fresher item", async () => {
			const items = Combobox.createItems(users.slice(0, 1), {
				getValue: getUserId,
				getLabel: getUserName,
			});

			const view = await render(ComboboxCreatedItems, {
				rootProps: { items, filteredItems: [new User(99, "Ann")], value: 99 },
				list: "none",
			});

			expect(page.getByTestId("input").element()).toHaveValue("Ann");

			// The same record comes back renamed: the label must follow the newer item, not the first
			// one the collection happened to borrow.
			await view.rerender({
				rootProps: { items, filteredItems: [new User(99, "Anna")], value: 99 },
			});

			expect(page.getByTestId("input").element()).toHaveValue("Anna");
		});

		it("resolves each root against its own external window when the collection is shared", async () => {
			const first = await render(ComboboxCreatedItems, {
				rootProps: {
					items: sharedPersonItems,
					filteredItems: [{ id: "user-1", name: "Alice" }],
					value: "user-1",
				},
				inputProps: { "data-testid": "input-a" },
				list: "none",
			});
			await render(ComboboxCreatedItems, {
				rootProps: {
					items: sharedPersonItems,
					filteredItems: [{ id: "user-1", name: "Alicia" }],
					value: "user-1",
				},
				inputProps: { "data-testid": "input-b" },
				list: "none",
			});

			expect(page.getByTestId("input-a").element()).toHaveValue("Alice");
			expect(page.getByTestId("input-b").element()).toHaveValue("Alicia");

			// Window items never touch the shared collection: with its own window gone, the first root
			// degrades to the raw value rather than picking up the label from the sibling's window.
			await first.rerender({
				rootProps: { items: sharedPersonItems, filteredItems: [], value: "user-1" },
			});

			expect(page.getByTestId("input-a").element()).toHaveValue("user-1");
			expect(page.getByTestId("input-b").element()).toHaveValue("Alicia");
		});

		it("labels multiple selected values from the current external window", async () => {
			const appProps = (results: Person[]) => ({
				multiple: true,
				items: sharedPersonItems,
				filteredItems: results,
				value: ["user-1", "user-2"],
			});

			const view = await render(ComboboxCreatedItems, {
				rootProps: appProps([
					{ id: "user-1", name: "Alice" },
					{ id: "user-2", name: "Bob" },
				]),
				list: "none",
				withValueSpan: true,
			});

			expect(page.getByTestId("value").element().textContent).toContain("Alice, Bob");

			// Each selected value degrades independently when its item leaves the window.
			await view.rerender({ rootProps: appProps([{ id: "user-2", name: "Bob" }]) });

			expect(page.getByTestId("value").element().textContent).toContain("user-1, Bob");
		});

		it("opens a reordered external list at the selected value in rendered-list coordinates", async () => {
			const onItemHighlighted = vi.fn();

			await render(ComboboxCreatedItems, {
				rootProps: {
					items: userItems,
					filteredItems: [users[2], users[0]],
					multiple: true,
					defaultValue: [1],
					onItemHighlighted,
				},
				withPortal: true,
			});

			await userEvent.click(page.getByRole("combobox").element());

			const alice = await vi.waitFor(() => page.getByRole("option", { name: "Alice" }).element());
			const carol = page.getByRole("option", { name: "Carol" }).element();
			await vi.waitFor(() => expect(alice).toHaveAttribute("data-highlighted"));
			expect(carol).not.toHaveAttribute("data-highlighted");
			expect(onItemHighlighted.mock.lastCall?.[0]).toBe(1);
		});

		it("resolves externally virtualized item indexes and callbacks in the derived value domain", async () => {
			const onValueChange = vi.fn();
			const onItemHighlighted = vi.fn();

			await render(ComboboxCreatedItems, {
				rootProps: {
					items: userItems,
					virtualized: true,
					defaultOpen: true,
					onValueChange,
					onItemHighlighted,
				},
				list: "keyed",
				to: 1,
			});

			await userEvent.type(page.getByTestId("input").element(), "bo");
			await userEvent.keyboard("{ArrowDown}");

			expect(onItemHighlighted.mock.lastCall?.[0]).toBe(2);

			await userEvent.keyboard("{Enter}");

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
		});

		it("stops filtering when the limit is reached", async () => {
			const manyUsers = Array.from({ length: 100 }, (_, id) => new User(id, `Alice ${id}`));
			const filter = vi.fn((user: User) => user.id >= 0);
			const items = Combobox.createItems(manyUsers, {
				getValue: getUserId,
				getLabel: getUserName,
			});

			await render(ComboboxCreatedItems, {
				rootProps: { items, filter, limit: 2, defaultOpen: true },
			});
			filter.mockClear();

			await userEvent.type(page.getByTestId("input").element(), "a");

			expect(page.getByRole("option").elements()).toHaveLength(2);
			expect(new Set(filter.mock.calls.map(([item]) => item.id))).toEqual(new Set([0, 1]));
		});
	});
});
