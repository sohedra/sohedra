import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/autocomplete/index.js";
import type { Autocomplete, AutocompleteInputState } from "../../../src/index.js";
import { byId, classesOf } from "../../kit/kit-autocomplete.js";
import AutocompleteValueOnly from "./fixtures/autocomplete-value-only.svelte";

describe("Autocomplete's exports", () => {
	it("have the parts in one namespace, without those that select", () => {
		expect(Object.keys(entry.Autocomplete).sort()).toEqual([
			"Arrow",
			"Backdrop",
			"Clear",
			"Collection",
			"Empty",
			"Group",
			"GroupLabel",
			"Icon",
			"Input",
			"InputGroup",
			"Item",
			"List",
			"Popup",
			"Portal",
			"Positioner",
			"Root",
			"Row",
			"Separator",
			"Status",
			"Trigger",
			"Value",
			"useFilter",
			"useFilteredItems",
		]);
	});

	it("name no class for a value that is chosen or missing", () => {
		expect(entry.AutocompleteItemClasses).not.toHaveProperty("selected");
		expect(entry.AutocompleteTriggerClasses).not.toHaveProperty("placeholder");
		expect(entry.AutocompleteInputGroupClasses).not.toHaveProperty("placeholder");
	});

	it("type the value as a text, and the states without a choice", () => {
		type Next = Parameters<NonNullable<Autocomplete.Root.Props<string>["onValueChange"]>>[0];
		expectTypeOf<Next>().toEqualTypeOf<string>();
		expectTypeOf<Autocomplete.Item.State>().not.toHaveProperty("selected");
		expectTypeOf<Autocomplete.InputGroup.State>().not.toHaveProperty("placeholder");
		expectTypeOf<AutocompleteInputState["required"]>().toEqualTypeOf<boolean>();
	});
});

describe("Autocomplete.Value", () => {
	it("is a text with the app's attributes, or what the app's snippet makes of it", async () => {
		await render(AutocompleteValueOnly);
		expect([byId("value").tag, byId("value").text]).toEqual(["text", "docs"]);
		expect(classesOf("value")).toContain("tag");
		expect(byId("own").text).toBe("#docs");
	});

	it("names Autocomplete.Root in its error outside one", async () => {
		await expect(render(AutocompleteValueOnly, { props: { isOrphan: true } })).rejects.toThrow(
			"<Autocomplete.Value> must be placed within",
		);
	});
});
