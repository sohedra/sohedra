import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import type { Component } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NumberField } from "../../../src/index.js";
import { drawNumberField } from "../../kit/kit-number-field.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("NumberField", () => {
	it.each(["Group", "Input", "Increment", "Decrement", "ScrubArea"] as const)(
		"throws for a %s outside a Root",
		async (name) => {
			// Boundary: a part takes no `log`, which `drawScreen` gives an app.
			const part = NumberField[name] as unknown as Component<{ log?: string[] }>;
			await expect(drawScreen(part, {})).rejects.toThrow(
				`Sohedra: <NumberField.${name}> must be placed within <NumberField.Root>.`,
			);
		},
	);

	it("tells of a `defaultValue` that changes, which does nothing", async () => {
		const warned = vi.spyOn(console, "error").mockImplementation(() => {});
		const { props, act, text } = await drawNumberField({ defaultValue: 5 });
		props.defaultValue = 6;
		await act();
		expect(warned).toHaveBeenCalledWith(expect.stringContaining("default value state"));
		expect(text()).toBe("5");
	});
});
