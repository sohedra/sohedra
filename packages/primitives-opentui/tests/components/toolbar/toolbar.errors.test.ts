import { describe, expect, it } from "vitest";

import { Toolbar } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import FieldMisplaced from "../field/fixtures/field-misplaced.svelte";

describe("Toolbar", () => {
	it.each(["Group", "Button", "Link", "Input", "Separator"] as const)(
		"throws for a %s outside a Root",
		async (name) => {
			await expect(drawScreen(FieldMisplaced, { part: Toolbar[name] })).rejects.toThrow(
				`Sohedra: <Toolbar.${name}> must be placed within <Toolbar.Root>.`,
			);
		},
	);
});
