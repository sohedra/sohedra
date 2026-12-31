// Combobox.Collection (selection): supports rich API-loaded items with primitive ID values end to
// end; keeps separately fetched selected metadata outside paginated search results; falls back to
// the raw selected ID when API results are cleared; treats a non-array items field as item data…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Combobox } from "#lib/components/combobox/index.js";

import { settle } from "../../kit/kit-frames.js";
import { createOwner } from "../../kit/kit-owner.svelte.js";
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

/** `toBeEmptyDOMElement()`: no elements and no text, ignoring the anchors Svelte keeps. */
function expectEmpty(element: Element) {
	expect(element.children).toHaveLength(0);
	expect(element.textContent).toBe("");
}

const getUserId = (user: User) => user.id;

const getUserName = (user: User) => user.name;

const userItems = Combobox.createItems(users, {
	getValue: (user) => user.id,
	getLabel: (user) => user.name,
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
		// Closes a use case reported to upstream.
		it("supports rich API-loaded items with primitive ID values end to end", async () => {
			interface AssignmentResponse {
				users: ApiUser[];
				assigneeId: string | null;
			}
			let resolveAssignment = (_response: AssignmentResponse) => {};
			const assignmentRequest = new Promise<AssignmentResponse>((resolve) => {
				resolveAssignment = resolve;
			});
			const api = {
				loadAssignment: vi.fn(() => assignmentRequest),
				saveAssignee: vi.fn(async (_assigneeId: string | null) => {}),
			};

			const owner = createOwner({
				items: apiUserItems(undefined),
				value: null as string | null,
				onValueChange: (assigneeId: string | null) => {
					owner.value = assigneeId;
					void api.saveAssignee(assigneeId);
				},
				defaultOpen: true,
			});
			void api.loadAssignment().then((response) => {
				owner.items = apiUserItems(response.users);
				owner.value = response.assigneeId;
			});

			await render(ComboboxCreatedItems, {
				rootProps: owner,
				withPortal: true,
				details: (item) => [(item as ApiUser).role, (item as ApiUser).email],
			});
			const input = page.getByTestId("input").element() as HTMLInputElement;

			expect(page.getByRole("option").query()).toBe(null);

			resolveAssignment({ users: apiUsers, assigneeId: "user-2" });
			await settle();

			const bob = await vi.waitFor(() => page.getByRole("option", { name: /Bob/ }).element());

			expect(input).toHaveValue("Bob");
			expect(bob).toHaveAttribute("aria-selected", "true");
			expect(bob.textContent).toContain("Product manager");
			expect(bob.textContent).toContain("bob@example.com");

			await userEvent.clear(input);
			await userEvent.type(input, "car");

			const carol = page.getByRole("option", { name: /Carol/ }).element();
			expect(page.getByRole("option", { name: /Bob/ }).query()).toBe(null);
			expect(carol.textContent).toContain("Designer");
			expect(carol.textContent).toContain("carol@example.com");

			await userEvent.click(carol);

			expect(api.saveAssignee).toHaveBeenCalledWith("user-3");
			expect(input).toHaveValue("Carol");
			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));

			await userEvent.click(input);

			expect(
				await vi.waitFor(() => page.getByRole("option", { name: /Carol/ }).element()),
			).toHaveAttribute("aria-selected", "true");
		});

		// Covers the paginated async-search use case reported to upstream.
		it("keeps separately fetched selected metadata outside paginated search results", async () => {
			interface Employee {
				id: string;
				name: string;
				department: string;
			}

			const selectedEmployee: Employee = {
				id: "employee-100000",
				name: "Grace Hopper",
				department: "Platform",
			};
			const firstPage: Employee[] = [
				{ id: "employee-1", name: "Ada Lovelace", department: "Research" },
				{ id: "employee-2", name: "Alan Turing", department: "Security" },
			];
			const pageContainingSelection: Employee[] = [
				// A search endpoint can return a different object for the same selected ID.
				{ id: "employee-100000", name: "Grace Hopper", department: "Platform" },
				{ id: "employee-3", name: "Margaret Hamilton", department: "Flight software" },
			];
			const onValueChange = vi.fn();

			// The `App`'s memoized known employees and collection for its search results.
			function appProps(searchResults: Employee[]) {
				const knownEmployees = [
					selectedEmployee,
					...searchResults.filter((employee) => employee.id !== selectedEmployee.id),
				];
				return {
					items: Combobox.createItems(knownEmployees, {
						getValue: (employee) => employee.id,
						getLabel: (employee) => employee.name,
					}),
					filteredItems: searchResults,
					value: selectedEmployee.id,
					onValueChange,
					defaultOpen: true,
				};
			}

			const view = await render(ComboboxCreatedItems, {
				rootProps: appProps(firstPage),
				withValueSpan: true,
				details: (item) => [(item as Employee).department],
			});
			const input = page.getByRole("combobox").element();

			expect(input).toHaveValue("Grace Hopper");

			await userEvent.click(input);
			await userEvent.keyboard("{Control>}a{/Control}a");

			expect(page.getByRole("option", { name: /Grace Hopper/ }).query()).toBe(null);
			expect(page.getByRole("option").elements()).toHaveLength(2);
			onValueChange.mockClear();

			await view.rerender({ rootProps: appProps(pageContainingSelection) });

			const visibleSelection = page.getByRole("option", { name: /Grace Hopper/ }).elements();
			expect(visibleSelection).toHaveLength(1);
			expect(visibleSelection[0]).toHaveAttribute("aria-selected", "true");

			await view.rerender({ rootProps: appProps(firstPage) });

			expect(page.getByRole("option", { name: /Grace Hopper/ }).query()).toBe(null);
			expect(onValueChange).not.toHaveBeenCalled();
			expect(page.getByTestId("value").element().textContent).toContain("Grace Hopper");
		});

		it("falls back to the raw selected ID when API results are cleared", async () => {
			const owner = createOwner({
				items: apiUserItems(apiUsers),
				value: null as string | null,
				onValueChange: (nextAssigneeId: string | null) => {
					owner.value = nextAssigneeId;
					owner.items = apiUserItems(undefined);
				},
				defaultOpen: true,
			});

			await render(ComboboxCreatedItems, { rootProps: owner, withPortal: true });
			const input = page.getByRole("combobox").element();

			await userEvent.click(page.getByRole("option", { name: "Carol" }).element());

			expect(input).toHaveValue("user-3");
			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
		});

		it("treats a non-array items field as item data rather than as a group", async () => {
			const onValueChange = vi.fn();
			// Only an actual `items` array marks a group; unrelated or optional fields stay item data.
			const records = [
				{ id: 1, name: "Alice", items: undefined },
				{ id: 2, name: "Bob", items: 3 },
			];
			const recordItems = Combobox.createItems(records, {
				getValue: (record) => record.id,
				getLabel: (record) => record.name,
			});

			await render(ComboboxCreatedItems, {
				rootProps: { items: recordItems, defaultOpen: true, onValueChange },
			});

			expect(page.getByRole("option").elements()).toHaveLength(2);

			await userEvent.click(page.getByRole("option", { name: "Bob" }).element());

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
			expect(page.getByTestId("input").element()).toHaveValue("Bob");
		});

		it("treats an array-valued items field as a group when its declared type is unknown", async () => {
			interface BroadRecord {
				id: string;
				items: unknown;
			}

			const records: BroadRecord[] = [{ id: "people", items: [users[0]] }];
			// @ts-expect-error A broad `items` field is rejected because its runtime value may be an array.
			const items = Combobox.createItems(records, {
				getValue: (user: User) => user.id,
				getLabel: (user: User) => user.name,
			});

			await render(ComboboxCreatedItems, { rootProps: { items, defaultValue: 1 }, list: "none" });

			expect(page.getByTestId("input").element()).toHaveValue("Alice");
		});

		it("renders a sentinel item for the empty selection like any other item", async () => {
			const withSentinel = [{ id: "none", name: "None" }, ...apiUsers];
			const items = Combobox.createItems(withSentinel, {
				getValue: (item) => item.id,
				getLabel: (item) => item.name,
			});

			await render(ComboboxCreatedItems, {
				rootProps: { items, defaultValue: "none" },
				list: "none",
			});

			expect(page.getByTestId("input").element()).toHaveValue("None");
		});

		it("renders an empty list while the data is undefined and fills in once it loads", async () => {
			const appProps = (data: User[] | undefined) => ({
				items: Combobox.createItems(data, { getValue: getUserId, getLabel: getUserName }),
				defaultOpen: true,
			});

			const view = await render(ComboboxCreatedItems, { rootProps: appProps(undefined) });

			expect(page.getByRole("option").elements()).toHaveLength(0);

			await view.rerender({ rootProps: appProps(users) });

			expect(page.getByRole("option").elements()).toHaveLength(3);
		});

		it("highlights an initially selected derived value when opened", async () => {
			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, defaultValue: 3 },
				withPortal: true,
			});

			await userEvent.click(page.getByTestId("input").element());

			expect(
				await vi.waitFor(() => page.getByRole("option", { name: "Carol" }).element()),
			).toHaveAttribute("data-highlighted");
		});

		it("highlights an initially selected derived value on mount when inline", async () => {
			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, inline: true, open: true, defaultValue: 3 },
			});

			const input = page.getByTestId("input").element();
			const carol = page.getByRole("option", { name: "Carol" }).element();

			await vi.waitFor(() => expect(carol).toHaveAttribute("data-highlighted"));
			expect(input).toHaveAttribute("aria-activedescendant", carol.id);
		});

		it("falls back to itemToStringLabel only for values the collection cannot resolve", async () => {
			// The prop covers what the data is missing; items the collection owns keep their `getLabel`
			// result, so a cache only has to know about the values that left the data.
			const labelCache = new Map([[99, "Archived user"]]);
			const appProps = (value: number) => ({
				items: userItems,
				value,
				itemToStringLabel: (id: number) => labelCache.get(id) ?? `User ${id}`,
			});

			const view = await render(ComboboxCreatedItems, {
				rootProps: appProps(2),
				list: "none",
				withValueSpan: true,
			});

			expect(page.getByTestId("input").element()).toHaveValue("Bob");
			expect(page.getByTestId("value").element().textContent).toContain("Bob");

			await view.rerender({ rootProps: appProps(99) });

			expect(page.getByTestId("input").element()).toHaveValue("Archived user");
			expect(page.getByTestId("value").element().textContent).toContain("Archived user");
		});

		it("resolves a value that only a custom comparer matches from the collection", async () => {
			const items = Combobox.createItems(users, {
				getValue: (user) => user.name.toLowerCase(),
				getLabel: getUserName,
			});

			await render(ComboboxCreatedItems, {
				rootProps: {
					items,
					filteredItems: [users[0]],
					defaultValue: "BOB",
					isItemEqualToValue: (item: string, value: string) =>
						item.toLowerCase() === value.toLowerCase(),
					defaultOpen: true,
				},
				itemValue: (user) => (user as User).name.toLowerCase(),
			});

			expect(page.getByRole("option").elements()).toHaveLength(users.length);
			expect(page.getByRole("option", { name: "Bob" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
			expect(page.getByTestId("input").element()).toHaveValue("Bob");
		});

		it("does not stringify null when no value is selected", async () => {
			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, itemToStringLabel: (id: number) => `User ${id}` },
				withInput: false,
				list: "none",
				withValueSpan: true,
			});

			expectEmpty(page.getByTestId("value").element());
		});

		it("does not treat source value fields as derived selections", async () => {
			const sourceItems = [{ id: 1, value: null, label: "No discount" }];
			const items = Combobox.createItems(sourceItems, {
				getValue: (item) => item.id,
				getLabel: (item) => item.label,
			});

			await render(ComboboxCreatedItems, {
				rootProps: { items },
				withInput: false,
				list: "none",
				placeholder: "Choose an option",
				withValueSpan: true,
			});

			expect(page.getByTestId("placeholder").element().textContent).toContain("Choose an option");
			expectEmpty(page.getByTestId("value").element());
		});

		it("toggles derived values in multiple mode", async () => {
			const onValueChange = vi.fn();

			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, multiple: true, onValueChange, defaultOpen: true },
			});

			await userEvent.click(page.getByRole("option", { name: "Bob" }).element());

			expect(onValueChange.mock.lastCall?.[0]).toEqual([2]);
			expect(page.getByRole("option", { name: "Bob" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);

			await userEvent.click(page.getByRole("option", { name: "Carol" }).element());

			expect(onValueChange.mock.lastCall?.[0]).toEqual([2, 3]);

			await userEvent.click(page.getByRole("option", { name: "Bob" }).element());

			expect(onValueChange.mock.lastCall?.[0]).toEqual([3]);
			expect(page.getByRole("option", { name: "Bob" }).element()).toHaveAttribute(
				"aria-selected",
				"false",
			);
		});

		it("resolves virtualized collection items to their derived value", async () => {
			const onValueChange = vi.fn();

			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, virtualized: true, defaultOpen: true, onValueChange },
			});

			await userEvent.click(page.getByRole("option", { name: "Bob" }).element());

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
		});

		it("selects the derived value with the keyboard", async () => {
			const onValueChange = vi.fn();

			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, onValueChange },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			expect(onValueChange.mock.lastCall?.[0]).toBe(1);
		});

		it("uses explicit item values in the derived value domain", async () => {
			const onValueChange = vi.fn();

			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, defaultOpen: true, onValueChange },
				list: "explicit",
				explicit: users,
			});

			await userEvent.click(page.getByRole("option", { name: "Bob" }).element());

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
		});
	});
});
