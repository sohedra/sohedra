import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { render } from "@sohedra/svelte-lynx/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { drawPhone } from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import SelectOrphan from "./fixtures/select-orphan.svelte";
import SelectWithoutInput from "./fixtures/select-without-input.svelte";

holdTimers();
afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("A part of a select out of its place", () => {
	it.each([
		["Label", "Select.Root"],
		["Trigger", "Select.Root"],
		["Value", "Select.Root"],
		["Icon", "Select.Root"],
		["Portal", "Select.Root"],
		["Backdrop", "Select.Root"],
		["Positioner", "Select.Root"],
		["Popup", "Select.Root"],
		["Arrow", "Select.Root"],
		["List", "Select.Root"],
		["Item", "Select.Root"],
		["ItemText", "Select.Item"],
		["ItemIndicator", "Select.Item"],
		["GroupLabel", "Select.Group"],
	] as const)("Select.%s names %s in its error", async (part, around) => {
		await expect(render(SelectOrphan, { props: { part } })).rejects.toThrow(
			`<Select.${part}> must be placed within <${around}>`,
		);
	});

	it.each([
		["Popup", "Select.Positioner"],
		["Arrow", "Select.Positioner"],
		["List", "Select.Positioner"],
		["GroupLabel", "Select.Group"],
	] as const)("Select.%s right in the root names %s", async (part, around) => {
		await expect(render(SelectOrphan, { props: { part, isInRoot: true } })).rejects.toThrow(
			`<Select.${part}> must be placed within <${around}>`,
		);
	});

	it.each([
		["Input", false],
		["Input", true],
		["Clear", false],
		["Clear", true],
		["Empty", false],
		["Empty", true],
	] as const)(
		"Select.%s names Select.FilterProvider in its error (in a plain select: %s)",
		async (part, isInRoot) => {
			await expect(render(SelectOrphan, { props: { part, isInRoot } })).rejects.toThrow(
				`<Select.${part}> must be placed in a select wrapped in <Select.FilterProvider>`,
			);
		},
	);
});

describe("A select's warnings in development", () => {
	it.each([
		{ prop: "defaultValue", first: "red", next: "green", state: "value" },
		{ prop: "defaultOpen", first: false, next: true, state: "open" },
	])("tell that a new $prop does nothing once the select has started", async (props) => {
		const { prop, first, next, state } = props;
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		const errored = vi.spyOn(console, "error").mockImplementation(() => {});
		const { rerender } = await drawPhone({ [prop]: first });
		await rerender({ [prop]: next });
		await later();
		const told = [...warned.mock.calls, ...errored.mock.calls].join();
		expect(told).toContain(`changing the default ${state} state of an uncontrolled Select`);
	});

	it("tell of a filterable select that opens without its input", async () => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		await render(SelectWithoutInput, { props: { defaultOpen: true } });
		expect(warned).toHaveBeenCalledWith(
			expect.stringContaining("A filterable select opened without a <Select.Input>"),
		);
	});
});
