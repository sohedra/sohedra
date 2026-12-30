import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Collapsible } from "../../../src/index.js";
import { drawCollapsible } from "../../kit/kit-collapsible.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import CollapsibleMisplaced from "./fixtures/collapsible-misplaced.svelte";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("Collapsible", () => {
	it.each(["Trigger", "Panel"] as const)("throws for a %s outside a Root", async (name) => {
		const props = { part: Collapsible[name] };
		await expect(drawScreen(CollapsibleMisplaced, props)).rejects.toThrow(
			`Sohedra: <Collapsible.${name}> must be placed within <Collapsible.Root>.`,
		);
	});

	it("tells of a `defaultOpen` that changes, which does nothing", async () => {
		const told = vi.spyOn(console, "error").mockImplementation(() => {});
		const { props, act, isOpen } = await drawCollapsible({ root: { defaultOpen: false } });
		props.root = { defaultOpen: true };
		await act();
		expect(told).toHaveBeenCalledWith(expect.stringContaining("default open state"));
		expect(isOpen()).toBe(false);
	});
});
