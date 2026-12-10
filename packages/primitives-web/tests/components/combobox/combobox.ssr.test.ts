// Combobox (ssr): resolves a server-rendered defaultValue label from the external window; sets
// combobox aria attributes on the input; sets combobox aria attributes on the trigger when input is
// inside popup; does not link Combobox.Label to trigger before hydration

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import { Combobox } from "#lib/components/combobox/index.js";

import ComboboxCreatedItems from "./fixtures/combobox-created-items.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

interface Person {
	id: string;
	name: string;
}

// Created once and reused by more than one root, the way a module-scope collection is.
const sharedPersonItems = Combobox.createItems([] as Person[], {
	getValue: (person: Person) => person.id,
	getLabel: (person: Person) => person.name,
});

describe("Combobox.createItems", () => {
	describe("integration", () => {
		it("resolves a server-rendered defaultValue label from the external window", () => {
			const { body } = render(ComboboxCreatedItems, {
				props: {
					rootProps: {
						items: sharedPersonItems,
						filteredItems: [{ id: "user-1", name: "Alice" }],
						defaultValue: "user-1",
					},
					list: "none",
				},
			});
			const input = body.match(/<input[^>]*data-testid="input"[^>]*>/)?.[0] ?? "";

			expect(input).toMatch(/\svalue="Alice"/);
		});
	});
});

describe("<Combobox.Root /> server-side rendering", () => {
	const openingTag = (html: string, testId: string) =>
		html.match(new RegExp(`<[a-z]+[^>]*data-testid="${testId}"[^>]*>`))?.[0] ?? "";
	const attribute = (tag: string, name: string) =>
		tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? null;

	it("sets combobox aria attributes on the input", () => {
		const { body } = render(ComboboxTree);
		const input = openingTag(body, "input");

		expect(attribute(input, "role")).toBe("combobox");
		expect(attribute(input, "aria-expanded")).toBe("false");
		expect(attribute(input, "aria-autocomplete")).toBe("list");
		expect(attribute(input, "aria-haspopup")).toBe("listbox");
	});

	it("sets combobox aria attributes on the trigger when input is inside popup", () => {
		const { body } = render(ComboboxTree, { props: { inputInside: true, withTrigger: true } });
		const trigger = openingTag(body, "trigger");

		expect(attribute(trigger, "role")).toBe("combobox");
		expect(attribute(trigger, "aria-expanded")).toBe("false");
		expect(attribute(trigger, "aria-haspopup")).toBe("dialog");
	});

	it("does not link Combobox.Label to trigger before hydration", () => {
		const { body } = render(ComboboxTree, {
			props: { rootProps: { inline: true }, withLabel: true, withTrigger: true, withPortal: false },
		});
		const label = openingTag(body, "label");
		const trigger = openingTag(body, "trigger");

		expect(label).toMatch(/\sid="[^"]+"/);
		expect(trigger).toMatch(/\sid="[^"]+"/);
		expect(trigger).not.toContain("aria-labelledby");
	});
});
