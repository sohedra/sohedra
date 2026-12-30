import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Popover } from "../../../src/index.js";
import { drawPopover } from "../../kit/kit-popover.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import PopoverMisplaced from "./fixtures/popover-misplaced.svelte";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("Popover", () => {
	it.each([
		{ name: "Portal", needs: "Root" },
		{ name: "Backdrop", needs: "Root" },
		{ name: "Positioner", needs: "Portal" },
		{ name: "Popup", needs: "Positioner" },
		{ name: "Arrow", needs: "Positioner" },
		{ name: "Viewport", needs: "Root" },
		{ name: "Title", needs: "Root" },
		{ name: "Description", needs: "Root" },
		{ name: "Close", needs: "Root" },
	] as const)("throws for a $name outside a $needs", async ({ name, needs }) => {
		const props = { part: Popover[name], inRoot: needs !== "Root" };
		await expect(drawScreen(PopoverMisplaced, props)).rejects.toThrow(
			`Sohedra: <Popover.${name}> must be placed within <Popover.${needs}>.`,
		);
	});

	it("throws for a Trigger with neither a Root nor a handle", async () => {
		await expect(drawScreen(PopoverMisplaced, { part: Popover.Trigger })).rejects.toThrow(
			"<Popover.Trigger>",
		);
	});

	it("tells of a `defaultOpen` that changes, which does nothing", async () => {
		const told = vi.spyOn(console, "error").mockImplementation(() => {});
		const { props, act, shown } = await drawPopover({ root: { defaultOpen: false } });
		props.root = { defaultOpen: true };
		await act();
		expect(told).toHaveBeenCalledWith(expect.stringContaining("default open state"));
		expect(shown()).toBeNull();
	});
});
