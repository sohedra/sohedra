// Combobox.Value (selection): uses the derived value for selection and resolves the label while
// closed; resolves the label of an initially selected value; resolves and degrades the selected
// label as the data loads and shrinks; renders the selected label via Combobox.Value; updates a…

import { createRawSnippet } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/combobox/combobox-types.js";
import { Combobox } from "#lib/components/combobox/index.js";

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

const getUserId = (user: User) => user.id;

const getUserName = (user: User) => user.name;

const getTypeaheadLabel = (user: User) => (user.id === 2 ? "Zebra" : "Yak");

const userItems = Combobox.createItems(users, {
	getValue: (user) => user.id,
	getLabel: (user) => user.name,
});

describe("Combobox.createItems", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("integration", () => {
		it("uses the derived value for selection and resolves the label while closed", async () => {
			const onValueChange = vi.fn();

			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, defaultOpen: true, onValueChange },
			});

			await userEvent.click(page.getByRole("option", { name: "Bob" }).element());

			expect(onValueChange.mock.lastCall?.[0]).toBe(2);
			expect((page.getByTestId("input").element() as HTMLInputElement).value).toBe("Bob");
		});

		it("resolves the label of an initially selected value", async () => {
			await render(ComboboxCreatedItems, { rootProps: { items: userItems, defaultValue: 3 } });

			expect((page.getByTestId("input").element() as HTMLInputElement).value).toBe("Carol");
		});

		it("resolves and degrades the selected label as the data loads and shrinks", async () => {
			const appProps = (data: User[] | undefined) => ({
				items: Combobox.createItems(data, { getValue: getUserId, getLabel: getUserName }),
				defaultValue: 3,
			});

			const view = await render(ComboboxCreatedItems, {
				rootProps: appProps(undefined),
				list: "none",
			});

			expect(page.getByTestId("input").element()).toHaveValue("3");

			await view.rerender({ rootProps: appProps(users) });

			expect(page.getByTestId("input").element()).toHaveValue("Carol");

			await view.rerender({ rootProps: appProps([users[0]!]) });

			expect(page.getByTestId("input").element()).toHaveValue("3");
		});

		it("renders the selected label via Combobox.Value", async () => {
			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, defaultValue: 1 },
				list: "none",
				withValueSpan: true,
			});

			expect(page.getByTestId("value").element().textContent).toContain("Alice");
		});

		it("updates a selected label when a stable accessor returns a new result", async () => {
			let language: "en" | "es" = "en";
			const items = Combobox.createItems(users, {
				getValue: getUserId,
				getLabel: (user) => (language === "es" && user.id === 1 ? "Alicia" : user.name),
			});
			const appProps = (locale: "en" | "es") => ({ items, defaultValue: 1, locale });

			const view = await render(ComboboxCreatedItems, {
				rootProps: appProps("en"),
				withValueSpan: true,
				trigger: "open",
				withPortal: true,
			});
			const input = page.getByTestId("input").element();

			expect(input).toHaveValue("Alice");
			expect(page.getByTestId("value").element().textContent).toContain("Alice");

			language = "es";
			await view.rerender({ rootProps: appProps("es") });

			expect(input).toHaveValue("Alicia");
			expect(page.getByTestId("value").element().textContent).toContain("Alicia");

			await userEvent.click(page.getByRole("button", { name: "Open" }).element());

			await expect.poll(() => page.getByRole("option").elements()).toHaveLength(users.length);
		});

		it("labels a derived selection when useFilter receives its value", async () => {
			const items = Combobox.createItems(users, {
				getValue: getUserId,
				getLabel: (user) => user.name.trim(),
			});
			const filter = Combobox.useFilter({ value: 2 }).contains;

			await render(ComboboxCreatedItems, {
				rootProps: { items, filter, defaultValue: 2, defaultOpen: true },
			});

			const input = page.getByTestId("input").element();
			await userEvent.clear(input);
			await userEvent.type(input, "ali");

			expect(page.getByRole("option", { name: "Alice" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "Bob" }).query()).toBe(null);
		});

		it("labels a selected value that is not in the collection as itself", async () => {
			const items = Combobox.createItems(users, {
				getValue: getUserId,
				getLabel: (user) => user.name.toUpperCase(),
			});

			await render(ComboboxCreatedItems, { rootProps: { items, defaultValue: 99 }, list: "none" });

			expect((page.getByTestId("input").element() as HTMLInputElement).value).toBe("99");
		});

		it("uses the default label fallback outside the collection", async () => {
			const items = Combobox.createItems<User, number | string>(users, {
				getValue: getUserId,
				getLabel: getUserName,
			});

			await render(ComboboxCreatedItems, {
				rootProps: { items, defaultValue: "New tag" },
				list: "none",
			});

			expect((page.getByTestId("input").element() as HTMLInputElement).value).toBe("New tag");
		});

		it("uses derived labels for closed trigger typeahead", async () => {
			const items = Combobox.createItems(users, {
				getValue: getUserId,
				getLabel: getTypeaheadLabel,
			});

			await render(ComboboxCreatedItems, {
				rootProps: { items },
				withInput: false,
				trigger: "value",
				withPortal: true,
			});
			const trigger = page.getByTestId("trigger").element();

			trigger.focus();
			await settle();
			await userEvent.keyboard("z");

			expect(trigger.textContent).toContain("Zebra");
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("passes the derived value to the Combobox.Value render prop", async () => {
			const renderValue = vi.fn((itemValue: number | null) => String(itemValue));

			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, defaultValue: 2 },
				withInput: false,
				list: "none",
				withValueSpan: true,
				valueChildren: createRawSnippet((value: () => unknown) => ({
					render: () => `<span>${renderValue(value() as number | null)}</span>`,
				})),
			});

			expect(renderValue).toHaveBeenCalledWith(2);
			expect(page.getByTestId("value").element().textContent).toContain("2");
		});

		it("renders every selected label via Combobox.Value in multiple mode", async () => {
			await render(ComboboxCreatedItems, {
				rootProps: { items: userItems, multiple: true, defaultValue: [1, 2] },
				withInput: false,
				list: "none",
				withValueSpan: true,
			});

			expect(page.getByTestId("value").element().textContent).toContain("Alice, Bob");
		});

		it.each([
			{ derivedValue: 0, label: "Zero" },
			{ derivedValue: "", label: "Empty string" },
			{ derivedValue: false, label: "False" },
			{ derivedValue: 10n, label: "Bigint" },
		] as const)("resolves $label as a primitive selection", async ({ derivedValue, label }) => {
			const sourceItems = [{ value: derivedValue, label }];
			const items = Combobox.createItems(sourceItems, {
				getValue: (item) => item.value,
				getLabel: (item) => item.label,
			});

			await render(ComboboxCreatedItems, {
				rootProps: { items, defaultValue: derivedValue, name: "choice", defaultOpen: true },
				withValueSpan: true,
				valueProps: { placeholder: "Pick one" },
				itemValue: (item) => (item as (typeof sourceItems)[number]).value,
				itemText: (item) => (item as (typeof sourceItems)[number]).label,
			});

			expect(page.getByTestId("input").element()).toHaveValue(label);
			expect(page.getByTestId("value").element().textContent).toContain(label);
			expect(page.getByRole("option", { name: label }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
			expect(document.querySelector('input[name="choice"]')).toHaveValue(String(derivedValue));
		});

		it("resolves a duplicated derived value to the same label regardless of lookup order", async () => {
			const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
			const duplicated = [
				new User(1, "First"),
				new User(2, "Bob"),
				new User(1, "Clone"),
				new User(2, "Copy"),
			];
			const appProps = (value: number) => ({
				items: Combobox.createItems(duplicated, { getValue: getUserId, getLabel: getUserName }),
				value,
			});

			try {
				// Resolving an absent value first exercises the fallback path, which must not change what
				// the duplicated value resolves to: the first occurrence always wins.
				const view = await render(ComboboxCreatedItems, {
					rootProps: appProps(99),
					list: "none",
				});
				await view.rerender({ rootProps: appProps(1) });

				expect((page.getByTestId("input").element() as HTMLInputElement).value).toBe("First");
				expect(consoleErrorSpy.mock.calls).toEqual(
					expect.arrayContaining([
						[expect.stringContaining("Two items passed to createItems() derived the value 1")],
						[expect.stringContaining("Two items passed to createItems() derived the value 2")],
					]),
				);
			} finally {
				consoleErrorSpy.mockRestore();
			}
		});
	});
});
