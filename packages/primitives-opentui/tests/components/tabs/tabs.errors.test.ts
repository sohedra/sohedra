import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Tabs } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import { drawTabs } from "../../kit/kit-tabs.js";
import FieldMisplaced from "../field/fixtures/field-misplaced.svelte";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("Tabs", () => {
	it.each([
		{ name: "List", needs: "Root" },
		{ name: "Panel", needs: "Root" },
		{ name: "Tab", needs: "List" },
		{ name: "Indicator", needs: "List" },
	] as const)("throws for a $name outside a $needs", async ({ name, needs }) => {
		await expect(drawScreen(FieldMisplaced, { part: Tabs[name] })).rejects.toThrow(
			`Sohedra: <Tabs.${name}> must be placed within <Tabs.${needs}>.`,
		);
	});

	it("tells of a `defaultValue` that changes, which does nothing", async () => {
		const told = vi.spyOn(console, "error").mockImplementation(() => {});
		const { props, act, active } = await drawTabs({ root: { defaultValue: "Home" } });
		props.root = { defaultValue: "Log" };
		await act();
		expect(told).toHaveBeenCalledWith(expect.stringContaining("default value state"));
		expect(active()).toEqual(["Home"]);
	});
});
