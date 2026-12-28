import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Select } from "../../../src/index.js";
import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectMisplaced from "./fixtures/select-misplaced.svelte";
import SelectSearch from "./fixtures/select-search.svelte";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("Select", () => {
	it.each([
		{ name: "Trigger", at: "nothing", needs: "Root" },
		{ name: "Value", at: "nothing", needs: "Root" },
		{ name: "Popup", at: "root", needs: "Positioner" },
		{ name: "Arrow", at: "root", needs: "Positioner" },
		{ name: "ItemText", at: "popup", needs: "Item" },
		{ name: "ItemIndicator", at: "popup", needs: "Item" },
		{ name: "GroupLabel", at: "popup", needs: "Group" },
	] as const)("throws for a $name outside a $needs", async ({ name, at, needs }) => {
		await expect(drawSelect(SelectMisplaced, { part: Select[name], at })).rejects.toThrow(
			`Sohedra: <Select.${name}> must be placed within <Select.${needs}>.`,
		);
	});

	it.each(
		(["Input", "Clear", "Empty"] as const).flatMap((name) => [
			{ name, at: "nothing" as const, where: "on its own" },
			{ name, at: "popup" as const, where: "in a select without a FilterProvider" },
		]),
	)("throws for a $name $where", async ({ name, at }) => {
		await expect(drawSelect(SelectMisplaced, { part: Select[name], at })).rejects.toThrow(
			`Sohedra: <Select.${name}> must be placed in a select wrapped in <Select.FilterProvider>.`,
		);
	});

	it.each([
		{ prop: "defaultValue", first: "apple", next: "banana", says: "default value state" },
		{ prop: "defaultOpen", first: false, next: true, says: "default open state" },
	])("tells of a `$prop` that changes, which does nothing", async ({ prop, first, next, says }) => {
		const told = vi.spyOn(console, "error").mockImplementation(() => {});
		const { props, act, listed, label } = await drawSelect(SelectApp, { root: { [prop]: first } });
		const shown = label();
		props.root = { [prop]: next };
		await act();
		expect(told).toHaveBeenCalledWith(expect.stringContaining(says));
		expect(label()).toBe(shown);
		expect(listed()).toBeNull();
	});

	it("tells of an open filterable select without its Input, and not of one with it", async () => {
		const told = vi.spyOn(console, "warn").mockImplementation(() => {});
		const complete = await drawSelect(SelectSearch, { root: { defaultOpen: true } });
		await complete.press("Escape");
		await complete.click("trigger");
		expect(told).not.toHaveBeenCalled();
		await drawSelect(SelectSearch, { root: { defaultOpen: true }, hasInput: false });
		expect(told).toHaveBeenCalledWith(
			expect.stringContaining("A filterable select opened without a <Select.Input>."),
		);
	});
});
