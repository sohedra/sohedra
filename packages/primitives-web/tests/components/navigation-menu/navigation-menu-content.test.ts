// NavigationMenu.Content: kept mounted or not, moving into the Viewport when a trigger is used, and
// keeping arrow keys pressed inside it from the List.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import NavigationMenuContentCases from "./fixtures/navigation-menu-content-cases.svelte";

describe("NavigationMenu.Content", () => {
	it("keeps the content mounted (hidden) post-hydration when keepMounted is true", async () => {
		await render(NavigationMenuContentCases, { keepMounted: true });

		const contents = page.getByTestId("content-1").elements();
		expect(contents.length).toBe(1);
		expect(contents[0]).toHaveAttribute("hidden");
	});

	it("does not keep the content mounted post-hydration when keepMounted is false", async () => {
		await render(NavigationMenuContentCases);

		const contents = page.getByTestId("content-1").elements();
		expect(contents.length).toBe(0);
	});

	it("moves content into the popup and keeps it there when switching triggers", async () => {
		await render(NavigationMenuContentCases, { keepMounted: true, twoItems: true });

		const list = page.getByTestId("list").element();

		dispatch(page.getByRole("button", { name: "Item 1" }), "click");
		await settle();

		const viewport = page.getByTestId("viewport").element();
		const content1 = page.getByTestId("content-1").element();
		expect(viewport.contains(content1)).toBe(true);
		expect(list.contains(content1)).toBe(false);

		dispatch(page.getByRole("button", { name: "Item 2" }), "click");
		await settle();

		await vi.waitFor(() => {
			expect(page.getByTestId("content-2").query()).not.toBe(null);
		});

		const content1After = page.getByTestId("content-1").query();
		const content2 = page.getByTestId("content-2").query();
		if (!content1After || !content2) {
			throw new Error("Expected both contents to remain mounted inside the viewport.");
		}
		expect(viewport.contains(content1After)).toBe(true);
		expect(viewport.contains(content2)).toBe(true);
	});

	it("keeps content mounted inside the popup when closed if the portal is kept mounted", async () => {
		await render(NavigationMenuContentCases, { keepMounted: true, keepMountedPortal: true });

		await userEvent.click(page.getByRole("button", { name: "Item 1" }).element());
		await settle();

		const viewport = page.getByTestId("viewport").element();
		expect(viewport.contains(page.getByTestId("content-1").element())).toBe(true);

		await userEvent.keyboard("{Escape}");
		await settle();

		await vi.waitFor(() => {
			expect(page.getByTestId("content-1").element()).toHaveAttribute("hidden");
		});

		expect(viewport.contains(page.getByTestId("content-1").element())).toBe(true);
	});

	// The Viewport holds the Content, outside the List: with one link, the Content's own composite
	// can't move focus, so only the List could take the key.
	it("doesn't move focus to the next trigger with arrow keys pressed inside the content", async () => {
		await render(NavigationMenuContentCases, { twoItems: true });

		await userEvent.click(page.getByRole("button", { name: "Item 1" }));
		const link = page.getByRole("link", { name: "Link 1" });
		await expect.element(link).toBeInTheDocument();
		link.element().focus();
		await expect.element(link).toHaveFocus();

		await userEvent.keyboard("{ArrowRight}");
		await settle();

		await expect.element(link).toHaveFocus();
		await expect.element(page.getByRole("button", { name: "Item 2" })).not.toHaveFocus();
	});
});
