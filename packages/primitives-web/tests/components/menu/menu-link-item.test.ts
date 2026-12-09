// Menu.LinkItem: rendering links

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import MenuItemsLinkRouter from "./fixtures/menu-items-link-router.svelte";

describe("Menu.LinkItem", () => {
	describe("rendering links", () => {
		it("react-router <Link> activates with Enter and Space", async () => {
			await render(MenuItemsLinkRouter);

			const [link1, link2] = page.getByRole("menuitem").elements() as [HTMLElement, HTMLElement];

			const locationDisplay = page.getByTestId("location").element();

			expect(page.getByText(/page one/i).element()).not.toBe(null);

			expect(locationDisplay).toHaveTextContent("/");

			link2.focus();
			await settle();

			await vi.waitFor(() => {
				expect(link2).toHaveFocus();
			});

			await userEvent.keyboard("[Enter]");

			expect(locationDisplay).toHaveTextContent("/two");

			expect(page.getByText(/page two/i).element()).not.toBe(null);

			link1.focus();
			await settle();

			await vi.waitFor(() => {
				expect(link1).toHaveFocus();
			});

			await userEvent.keyboard("[Enter]");

			expect(page.getByText(/page one/i).element()).not.toBe(null);

			expect(locationDisplay).toHaveTextContent("/");

			link2.focus();
			await settle();

			await vi.waitFor(() => {
				expect(link2).toHaveFocus();
			});

			await userEvent.keyboard("[Space]");

			expect(locationDisplay).toHaveTextContent("/two");

			expect(page.getByText(/page two/i).element()).not.toBe(null);

			link1.focus();
			await settle();

			await vi.waitFor(() => {
				expect(link1).toHaveFocus();
			});

			await userEvent.keyboard("[Space]");

			expect(page.getByText(/page one/i).element()).not.toBe(null);

			expect(locationDisplay).toHaveTextContent("/");
		});

		it("does not navigate when Space is pressed during an active typeahead session", async () => {
			await render(MenuItemsLinkRouter, { labels: ["Item One", "Item Two"] });

			const [link1, link2] = page.getByRole("menuitem").elements() as [HTMLElement, HTMLElement];
			const locationDisplay = page.getByTestId("location").element();

			link1.focus();
			await settle();

			await vi.waitFor(() => {
				expect(link1).toHaveFocus();
			});

			await userEvent.keyboard("Item T");

			await vi.waitFor(() => {
				expect(link2).toHaveFocus();
			});

			expect(locationDisplay).toHaveTextContent("/");

			await userEvent.keyboard("[Space]");
			expect(locationDisplay).toHaveTextContent("/");
		});
	});
});
