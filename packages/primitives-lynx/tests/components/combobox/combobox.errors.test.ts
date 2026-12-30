import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { render } from "@sohedra/svelte-lynx/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { drawPhone } from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import ComboboxOrphan from "./fixtures/combobox-orphan.svelte";

holdTimers();
afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("A part of a combobox out of its place", () => {
	it.each([
		["Label", "Combobox.Root"],
		["Input", "Combobox.Root"],
		["InputGroup", "Combobox.Root"],
		["Trigger", "Combobox.Root"],
		["Value", "Combobox.Root"],
		["Clear", "Combobox.Root"],
		["Chips", "Combobox.Root"],
		["Chip", "Combobox.Root"],
		["ChipRemove", "Combobox.Root"],
		["Portal", "Combobox.Root"],
		["Backdrop", "Combobox.Root"],
		["Positioner", "Combobox.Root"],
		["Popup", "Combobox.Root"],
		["Arrow", "Combobox.Root"],
		["List", "Combobox.Root"],
		["Collection", "Combobox.Root"],
		["Empty", "Combobox.Root"],
		["Item", "Combobox.Root"],
		["ItemIndicator", "Combobox.Item"],
		["GroupLabel", "Combobox.Group"],
	] as const)("Combobox.%s names %s in its error", async (part, around) => {
		await expect(render(ComboboxOrphan, { props: { part } })).rejects.toThrow(
			`<Combobox.${part}> must be placed within <${around}>`,
		);
	});

	it.each([
		["Chip", "Combobox.Chips"],
		["ChipRemove", "Combobox.Chip"],
		["Positioner", "Combobox.Portal"],
		["Popup", "Combobox.Positioner"],
		["Arrow", "Combobox.Positioner"],
		["GroupLabel", "Combobox.Group"],
	] as const)("Combobox.%s right in the root names %s", async (part, around) => {
		await expect(render(ComboboxOrphan, { props: { part, isInRoot: true } })).rejects.toThrow(
			`<Combobox.${part}> must be placed within <${around}>`,
		);
	});
});

describe("A combobox's messages in development", () => {
	it.each([
		{ prop: "defaultValue", first: "Berlin", next: "Athens", state: "value" },
		{ prop: "defaultOpen", first: false, next: true, state: "open" },
	])("tell that a new $prop does nothing once it has started", async (props) => {
		const { prop, first, next, state } = props;
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		const errored = vi.spyOn(console, "error").mockImplementation(() => {});
		const { rerender } = await drawPhone({ [prop]: first });
		await rerender({ [prop]: next });
		await later();
		const told = [...warned.mock.calls, ...errored.mock.calls].join();
		expect(told).toContain(`changing the default ${state} state of an uncontrolled Combobox`);
	});

	it("name `items` that are no list and no collection", async () => {
		await expect(drawPhone({ items: { a: 1 } as never })).rejects.toThrow(
			"The `items` prop received an object that is not a collection",
		);
	});
});
