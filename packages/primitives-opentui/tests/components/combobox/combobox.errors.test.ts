import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Combobox } from "../../../src/index.js";
import { drawCombobox } from "../../kit/kit-combobox.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ComboboxMisplaced from "./fixtures/combobox-misplaced.svelte";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("Combobox", () => {
	it.each([
		{ name: "Input", at: "nothing", needs: "Root" },
		{ name: "Trigger", at: "nothing", needs: "Root" },
		{ name: "Item", at: "nothing", needs: "Root" },
		{ name: "Positioner", at: "root", needs: "Portal" },
		{ name: "Popup", at: "portal", needs: "Positioner" },
		{ name: "Arrow", at: "portal", needs: "Positioner" },
		{ name: "ItemIndicator", at: "popup", needs: "Item" },
		{ name: "GroupLabel", at: "popup", needs: "Group" },
		{ name: "Chip", at: "root", needs: "Chips" },
		{ name: "ChipRemove", at: "chips", needs: "Chip" },
	] as const)("throws for a $name outside a $needs", async ({ name, at, needs }) => {
		await expect(drawScreen(ComboboxMisplaced, { part: Combobox[name], at })).rejects.toThrow(
			`Sohedra: <Combobox.${name}> must be placed within <Combobox.${needs}>.`,
		);
	});

	it("throws for `items` that are neither an array nor a collection", async () => {
		await expect(drawCombobox({ items: { Apple: "Apple" } })).rejects.toThrow(
			"The `items` prop received an object that is not a collection",
		);
	});

	it.each([
		{ prop: "defaultValue", first: "Apple", next: "Banana", says: "default value state" },
		{ prop: "defaultOpen", first: false, next: true, says: "default open state" },
	])("tells of a `$prop` that changes, which does nothing", async ({ prop, first, next, says }) => {
		const told = vi.spyOn(console, "error").mockImplementation(() => {});
		const { props, act, names, text } = await drawCombobox({ root: { [prop]: first } });
		const shown = text();
		props.root = { [prop]: next };
		await act();
		expect(told).toHaveBeenCalledWith(expect.stringContaining(says));
		expect(text()).toBe(shown);
		expect(names()).toBeNull();
	});
});
