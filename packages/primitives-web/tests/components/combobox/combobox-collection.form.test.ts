// Combobox.Collection (form): serializes derived values in multiple mode; serializes a derived
// value in single mode; serializes the derived value with itemToStringValue; matches browser
// autofill against

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { Combobox } from "#lib/components/combobox/index.js";

import { changeValue, inputByValue, namedInput } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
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

const userItems = Combobox.createItems(users, {
	getValue: (user) => user.id,
	getLabel: (user) => user.name,
});

describe("Combobox.createItems", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("integration", () => {
		it("serializes derived values in multiple mode", async () => {
			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, multiple: true, name: "users", defaultValue: [1, 2] },
				withInput: false,
				list: "none",
			});

			expect(inputByValue("1")).toHaveAttribute("name", "users");
			expect(inputByValue("2")).toHaveAttribute("name", "users");
		});

		it("serializes a derived value in single mode", async () => {
			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, name: "user", defaultValue: 2 },
				withInput: false,
				list: "none",
			});

			expect(inputByValue("2")).toHaveAttribute("name", "user");
		});

		it("serializes the derived value with itemToStringValue", async () => {
			await render(ComboboxCreatedItems, {
				rootProps: {
					items: userItems,
					name: "user",
					defaultValue: 2,
					itemToStringValue: (id: number) => `user-${id}`,
				},
				withInput: false,
				list: "none",
			});

			expect(inputByValue("user-2")).toHaveAttribute("name", "user");
		});

		it.each([
			["the serialized derived value", "2"],
			["a derived label", "Bob"],
		])("matches browser autofill against %s", async (_, autofilledValue) => {
			const onValueChange = vi.fn();

			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, name: "user", onValueChange },
				list: "none",
			});

			changeValue(namedInput("user"), autofilledValue);
			await settle();

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
			expect(page.getByTestId("input").element()).toHaveValue("Bob");
		});
	});
});
