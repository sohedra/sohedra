// Combobox.Collection: renders filtered items; renders nothing when a nested group does not provide
// items; rejects an items object that is not a collection; treats undefined data as the absence of
// items rather than as an empty list; only projects the leaf items of the data; resolves labels…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Combobox } from "#lib/components/combobox/index.js";

import ComboboxCollectionItems from "./fixtures/combobox-collection-items.svelte";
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

const getUserId = (user: User) => user.id;

const getUserName = (user: User) => user.name;

describe("Combobox.Collection", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("renders filtered items", async () => {
		await render(ComboboxCollectionItems, { items: ["alpha", "beta", "alpine"] });

		expect(page.getByTestId("item-alpha").element()).not.toBe(null);
		expect(page.getByTestId("item-beta").element()).not.toBe(null);
		expect(page.getByTestId("item-alpine").element()).not.toBe(null);
	});

	it("renders nothing when a nested group does not provide items", async () => {
		await render(ComboboxCollectionItems, { inGroup: true });

		const group = page.getByTestId("group").element();
		expect(group.children).toHaveLength(0);
		expect(group.textContent).toBe("");
	});
});

describe("Combobox.createItems", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("collection", () => {
		it("rejects an items object that is not a collection", async () => {
			const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

			try {
				await expect(
					render(ComboboxCreatedItems, {
						rootProps: { items: { a: "A" } },
						withInput: false,
						list: "none",
					}),
				).rejects.toThrow(/not a collection/);
			} finally {
				errorSpy.mockRestore();
			}
		});

		it("treats undefined data as the absence of items rather than as an empty list", async () => {
			const pendingItems = Combobox.createItems(undefined as User[] | undefined, {
				getValue: getUserId,
				getLabel: getUserName,
			});

			// Externally supplied results are rendered rather than filtered away by an items prop that
			// holds nothing.
			await render(ComboboxCreatedItems, {
				rootProps: {
					items: pendingItems,
					filteredItems: users,
					defaultValue: 2,
					defaultOpen: true,
				},
			});

			expect(page.getByRole("option").elements()).toHaveLength(users.length);
		});
	});

	describe("lazy normalization", () => {
		it("only projects the leaf items of the data", async () => {
			const getValue = vi.fn(getUserId);
			const getLabel = vi.fn(getUserName);
			const collection = Combobox.createItems(users, { getValue, getLabel });

			await render(ComboboxCreatedItems, {
				rootProps: { items: collection, defaultValue: 3, defaultOpen: true },
			});

			expect(page.getByTestId("input").element()).toHaveValue("Carol");
			expect(new Set(getValue.mock.calls.map(([item]) => item))).toEqual(new Set(users));

			await userEvent.clear(page.getByTestId("input").element());
			await userEvent.type(page.getByTestId("input").element(), "car");

			expect(page.getByRole("option", { name: "Carol" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "Alice" }).query()).toBe(null);
			expect(new Set(getValue.mock.calls.map(([item]) => item))).toEqual(new Set(users));
		});

		it("resolves labels only for the values that need them", async () => {
			const getValue = vi.fn(getUserId);
			const getLabel = vi.fn(getUserName);
			const collection = Combobox.createItems(users, { getValue, getLabel });

			await render(ComboboxCreatedItems, {
				rootProps: { items: collection, defaultValue: 3 },
				list: "none",
			});

			expect(page.getByTestId("input").element()).toHaveValue("Carol");
			expect(new Set(getLabel.mock.calls.map(([item]) => item))).toEqual(new Set([users[2]]));
		});
	});
});
