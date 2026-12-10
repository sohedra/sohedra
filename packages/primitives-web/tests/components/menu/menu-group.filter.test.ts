// Menu.Group filtering: hides a radio group, label included, when the query filters out all of its
// items; hides a group whose kept-mounted filterable submenu has its own groups; hides a group,
// label included, when the query filters out all of its items

import type {} from "@sohedra/primitives-core/foundation/kernel";
// filtered menu groups: hides a radio group, label included, when the query filters out all of
// its items; hides a group whose kept-mounted filterable submenu has its own groups
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import MenuFilterGroupMenu from "./fixtures/menu-filter-group-menu.svelte";
import MenuFilterRootAGroups from "./fixtures/menu-filter-root-a-groups.svelte";

vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgent>();

	return {
		userAgent: {
			...actual.userAgent,
			engine: { ...actual.userAgent.engine, webkit: false },
			screenReader: { ...actual.userAgent.screenReader, voiceOver: false },
		},
	};
});

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

describe("filtered menu groups", () => {
	it("hides a radio group, label included, when the query filters out all of its items", async () => {
		await render(MenuFilterGroupMenu, { variant: "radio" });

		const group = page.getByTestId("sort-group").element();
		expect(group).not.toHaveAttribute("hidden");

		await userEvent.type(page.getByRole("searchbox", { name: "Filter actions" }).element(), "rena");

		await vi.waitFor(() => {
			expect(group).toHaveAttribute("hidden");
		});
		expect(page.getByText("Sort by", { exact: true }).query()).not.toBeVisible();
	});

	it("hides a group whose kept-mounted filterable submenu has its own groups", async () => {
		await render(MenuFilterGroupMenu, { variant: "nested-submenu" });

		const group = page.getByTestId("organize-group").element();
		expect(group).not.toHaveAttribute("hidden");

		// The submenu's group must register with the submenu's query, not with the enclosing group.
		await userEvent.type(page.getByRole("searchbox", { name: "Filter actions" }).element(), "rena");

		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Move to" }).query()).toBe(null);
		});
		await vi.waitFor(() => {
			expect(group).toHaveAttribute("hidden");
		});
	});
});

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("filtering", () => {
		it("hides a group, label included, when the query filters out all of its items", async () => {
			await render(MenuFilterRootAGroups);

			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
			);
			await userEvent.type(input, "ren");
			await userEvent.keyboard("[ArrowDown]");

			await vi.waitFor(() => {
				expect(page.getByTestId("file-group").element()).not.toBeVisible();
			});
			expect(page.getByTestId("manage-group").element()).toBeVisible();
			expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();

			await userEvent.clear(input);

			await vi.waitFor(() => {
				expect(page.getByTestId("file-group").element()).toBeVisible();
			});
		});
	});
});
