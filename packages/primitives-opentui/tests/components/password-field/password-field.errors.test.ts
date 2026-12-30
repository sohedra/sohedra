import type { Component } from "svelte";
import { describe, expect, it } from "vitest";

import { PasswordField } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";

describe("PasswordField", () => {
	it.each(["Group", "Input", "Toggle", "ToggleIndicator"] as const)(
		"throws for a %s outside a Root",
		async (name) => {
			// Boundary: a part takes no `log`, which `drawScreen` gives an app.
			const part = PasswordField[name] as unknown as Component<{ log?: string[] }>;
			await expect(drawScreen(part, {})).rejects.toThrow(
				`Sohedra: <PasswordField.${name}> must be placed within <PasswordField.Root>.`,
			);
		},
	);
});
