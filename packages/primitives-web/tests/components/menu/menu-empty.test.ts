// Menu.Empty: the polite live region it renders only while the query filters out every item, or
// when there are none, its message kept in step with the query, and its children never mounted
// while items match.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import MenuFilterDropdownMenu from "./fixtures/menu-filter-dropdown-menu.svelte";
import MenuFilterRootCEmptyChildren from "./fixtures/menu-filter-root-c-empty-children.svelte";
import MenuFilterRootCMenu from "./fixtures/menu-filter-root-c-menu.svelte";

describe("Menu.Empty", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	it("renders Empty when no items are registered at all", async () => {
		await render(MenuFilterRootCMenu, {
			rootProps: { defaultOpen: true },
			empty: "No actions found",
			items: [],
		});

		await vi.waitFor(() => {
			expect(page.getByText("No actions found", { exact: true }).element()).toBeInTheDocument();
		});
	});

	it("removes Empty once the query matches again", async () => {
		await render(MenuFilterRootCMenu, {
			rootProps: { defaultOpen: true },
			empty: "No actions found",
			items: ["Rename"],
		});

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		expect(page.getByText("No actions found", { exact: true }).query()).toBe(null);

		await userEvent.type(input, "zzz");
		await vi.waitFor(() => {
			expect(page.getByText("No actions found", { exact: true }).element()).toBeInTheDocument();
		});

		await userEvent.clear(input);
		await userEvent.type(input, "ren");
		await vi.waitFor(() => {
			expect(page.getByText("No actions found", { exact: true }).query()).toBe(null);
		});
		expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
	});

	it("never mounts the Empty children while items match", async () => {
		const onEmptyMount = vi.fn();
		await render(MenuFilterRootCEmptyChildren, { onEmptyMount });

		await userEvent.click(page.getByRole("button", { name: "Actions" }).element());
		await vi.waitFor(() => page.getByRole("menuitem", { name: "Rename" }).element());

		expect(onEmptyMount).not.toHaveBeenCalled();
		expect(page.getByText("No results", { exact: true }).query()).toBe(null);
	});

	it("keeps the live region in sync with a changing Empty message", async () => {
		await render(MenuFilterDropdownMenu, { value: "zz", withEmpty: true });
		const status = await vi.waitFor(() => page.getByRole("status").element());

		await vi.waitFor(() => {
			expect(status).toHaveTextContent("No matches for zz");
		});

		await userEvent.type(page.getByRole("searchbox", { name: "Filter countries" }).element(), "q");

		await vi.waitFor(() => {
			expect(status).toHaveTextContent("No matches for zzq");
		});
	});
});
