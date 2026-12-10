// NavigationMenu.Icon: its refusal outside an Item, and `data-popup-open` on the open item's icon.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import NavigationMenuInlineVariants from "./fixtures/navigation-menu-inline-variants.svelte";
import NavigationMenuPartErrors from "./fixtures/navigation-menu-part-errors.svelte";

describe("NavigationMenu.Icon", () => {
	it("throws a descriptive error when rendered outside <NavigationMenu.Item>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(NavigationMenuPartErrors, { variant: "icon" })).rejects.toThrow(
				"Sohedra: <NavigationMenu.Icon> must be placed within <NavigationMenu.Item>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("adds popup-open data attributes to the active icon", async () => {
		await render(NavigationMenuInlineVariants, { variant: "icons" });

		expect(page.getByTestId("icon-1").element()).toHaveAttribute("data-popup-open");
		expect(page.getByTestId("icon-2").element()).not.toHaveAttribute("data-popup-open");
	});
});
