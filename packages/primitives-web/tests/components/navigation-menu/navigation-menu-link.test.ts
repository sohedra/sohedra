// NavigationMenu.Link: `closeOnClick`, `active`, and a blur without a related target.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import NavigationMenuLinkCases from "./fixtures/navigation-menu-link-cases.svelte";

describe("NavigationMenu.Link", () => {
	describe("prop: closeOnClick", () => {
		it("closes the menu when clicking a link when true", async () => {
			await render(NavigationMenuLinkCases, { variant: "open", closeOnClick: true });

			const trigger = page.getByTestId("trigger-1").element();

			await userEvent.click(trigger);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-1").query()).not.toBe(null);
			});
			expect(trigger).toHaveAttribute("aria-expanded", "true");

			const link = page.getByRole("link", { name: "Link 1" }).element();
			await userEvent.click(link);

			await vi.waitFor(() => expect(page.getByTestId("popup-1").query()).toBe(null));
			expect(trigger).toHaveAttribute("aria-expanded", "false");
		});

		it("does not close the menu when clicking a link when false", async () => {
			await render(NavigationMenuLinkCases, { variant: "open", closeOnClick: false });

			const trigger = page.getByTestId("trigger-1").element();

			await userEvent.click(trigger);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-1").query()).not.toBe(null);
			});
			expect(trigger).toHaveAttribute("aria-expanded", "true");

			const link = page.getByRole("link", { name: "Link 1" }).element();
			await userEvent.click(link);

			await vi.waitFor(() => expect(page.getByTestId("popup-1").query()).not.toBe(null));
			expect(trigger).toHaveAttribute("aria-expanded", "true");
		});
	});

	describe("prop: active", () => {
		it('when `true`, renders with aria-current="page"', async () => {
			await render(NavigationMenuLinkCases, { variant: "list", active: true, label: "active" });
			expect(page.getByRole("link", { name: "active" }).element()).toHaveAttribute(
				"aria-current",
				"page",
			);
		});

		it('when `false`, does not render with aria-current="page"', async () => {
			await render(NavigationMenuLinkCases, { variant: "list", active: false, label: "inactive" });
			expect(page.getByRole("link", { name: "inactive" }).element()).not.toHaveAttribute(
				"aria-current",
			);
		});
	});

	it("keeps the menu open when a link loses focus without a related target", async () => {
		await render(NavigationMenuLinkCases, { variant: "open" });

		const trigger = page.getByRole("button", { name: "Item 1" }).element();
		await userEvent.click(trigger);

		const link = await vi.waitFor(() => page.getByRole("link", { name: "Link 1" }).element());
		dispatch(link, "focus");
		dispatch(link, "blur", { relatedTarget: null });

		expect(page.getByRole("link", { name: "Link 1" }).element()).not.toBe(null);
		expect(trigger).toHaveAttribute("aria-expanded", "true");
	});
});
