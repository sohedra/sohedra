// NavigationMenu.Arrow: its refusal outside a Positioner.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import NavigationMenuPartErrors from "./fixtures/navigation-menu-part-errors.svelte";

describe("NavigationMenu.Arrow", () => {
	it("throws a descriptive error when rendered outside <NavigationMenu.Positioner>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(NavigationMenuPartErrors, { variant: "arrow" })).rejects.toThrow(
				"Sohedra: <NavigationMenu.Arrow> must be placed within <NavigationMenu.Positioner>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
