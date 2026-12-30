import { describe, expect, it } from "vitest";

import { Tooltip } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import TooltipMisplaced from "./fixtures/tooltip-misplaced.svelte";

describe("Tooltip", () => {
	it.each([
		{ name: "Portal", needs: "Root" },
		{ name: "Positioner", needs: "Portal" },
		{ name: "Popup", needs: "Positioner" },
		{ name: "Arrow", needs: "Positioner" },
		{ name: "Viewport", needs: "Root" },
	] as const)("throws for a $name outside a $needs", async ({ name, needs }) => {
		const props = { part: Tooltip[name], inRoot: needs !== "Root" };
		await expect(drawScreen(TooltipMisplaced, props)).rejects.toThrow(
			`Sohedra: <Tooltip.${name}> must be placed within <Tooltip.${needs}>.`,
		);
	});

	it("throws for a Trigger with neither a Root nor a handle", async () => {
		await expect(drawScreen(TooltipMisplaced, { part: Tooltip.Trigger })).rejects.toThrow(
			"<Tooltip.Trigger>",
		);
	});
});
