// Menubar portal: renders contained top-level portal ownership as an allowed menubar child; renders
// detached top-level portal ownership without an accessibility role

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import MenubarDemo from "./fixtures/menubar-demo.svelte";

async function resetBrowserPointer() {
	await userEvent.unhover(document.body);
}

describe("Menubar", () => {
	beforeEach(async () => {
		await resetBrowserPointer();
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("renders contained top-level portal ownership as an allowed menubar child", async () => {
		await render(MenubarDemo, { variant: "contained" });

		await userEvent.click(page.getByTestId("file-trigger").element());

		const menu = await vi.waitFor(() => page.getByTestId("file-menu").element());
		const menuPortalId = menu.closest("[data-sohedra-portal]")?.id ?? "";
		const owner = page.getByRole("menubar").element().querySelector("span[aria-owns]");

		expect(menuPortalId).not.toBe("");
		expect(owner).toHaveAttribute("role", "group");
		expect(owner).not.toHaveAttribute("aria-hidden");
		expect(owner).toHaveAttribute("aria-owns", menuPortalId);
	});

	it("renders detached top-level portal ownership without an accessibility role", async () => {
		await render(MenubarDemo, { variant: "detached" });

		await userEvent.click(page.getByTestId("file-trigger").element());

		const menu = await vi.waitFor(() => page.getByTestId("file-menu").element());
		const menuPortalId = menu.closest("[data-sohedra-portal]")?.id ?? "";
		const owner = menu.ownerDocument.querySelector("span[aria-owns]");

		expect(menuPortalId).not.toBe("");
		expect(owner).toHaveAttribute("aria-owns", menuPortalId);
		// The portal renders outside the menubar, so the `group` workaround would only add a stray
		// accessible group.
		expect(page.getByRole("menubar").element()).not.toContainElement(owner as HTMLElement | null);
		expect(owner).not.toHaveAttribute("role");
	});
});
