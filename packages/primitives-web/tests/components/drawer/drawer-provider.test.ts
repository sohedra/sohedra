// Drawer.Provider: active while any of its drawers is open, and the visual state it passes to the
// Indent parts.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent, page } from "vitest/browser";

import DrawerIndentCase from "./fixtures/drawer-indent-case.svelte";
import DrawerProviderDrawers from "./fixtures/drawer-provider-drawers.svelte";
import DrawerProviderVisualState from "./fixtures/drawer-provider-visual-state.svelte";

describe("Drawer.Provider", () => {
	it("stays active until every open drawer is closed or removed", async () => {
		const screen = await render(DrawerProviderDrawers);
		const background = page.getByTestId("background").element();
		expect(background).toHaveAttribute("data-inactive", "");

		await screen.rerender({ firstOpen: true });
		expect(background).toHaveAttribute("data-active", "");

		await screen.rerender({ firstOpen: false, secondOpen: true });
		expect(background).toHaveAttribute("data-active", "");

		await screen.rerender({ showSecond: false });
		expect(background).toHaveAttribute("data-inactive", "");
	});

	it("ignores redundant registry updates without disturbing active state", async () => {
		await render(DrawerProviderVisualState, { showIndent: false, background: true });
		const background = page.getByTestId("background").element();
		const click = (name: string) =>
			userEvent.click(page.getByRole("button", { name, exact: true }).element());

		await click("Register open");
		expect(background).toHaveAttribute("data-active", "");
		await click("Register open");
		await click("Remove missing");
		expect(background).toHaveAttribute("data-active", "");
		await click("Register closed");
		expect(background).toHaveAttribute("data-inactive", "");
		await click("Remove registered");
		await click("Remove registered");
		expect(background).toHaveAttribute("data-inactive", "");
	});

	it("synchronizes and restores visual state on Drawer.Indent", async () => {
		const screen = await render(DrawerProviderVisualState);
		const indent = page.getByTestId("indent").element();
		const click = (name: string) =>
			userEvent.click(page.getByRole("button", { name, exact: true }).element());

		await click("Set visual state");
		expect(indent.style.getPropertyValue("--drawer-swipe-progress")).toBe("0.5");
		expect(indent.style.getPropertyValue("--drawer-height")).toBe("120px");

		await click("Clear progress");
		expect(indent.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
		expect(indent.style.getPropertyValue("--drawer-height")).toBe("120px");

		await click("Clear height");
		expect(indent.style.getPropertyValue("--drawer-height")).toBe("");

		await click("Set invalid visual state");
		expect(indent.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
		expect(indent.style.getPropertyValue("--drawer-height")).toBe("");

		await click("Set visual state");
		await screen.rerender({ showIndent: false });
		expect(indent.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
		expect(indent.style.getPropertyValue("--drawer-height")).toBe("");
	});

	it("allows indent parts to render without a provider", async () => {
		await render(DrawerIndentCase, { provider: false });
		expect(page.getByTestId("indent").element()).toHaveAttribute("data-inactive", "");
		expect(page.getByTestId("bg").element()).toHaveAttribute("data-inactive", "");
	});
});
