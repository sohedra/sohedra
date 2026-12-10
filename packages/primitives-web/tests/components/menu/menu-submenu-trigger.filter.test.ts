// Menu.SubmenuTrigger filtering: keeps real focus on the parent input until the submenu opens;
// reports a menu popup on a trigger whose submenu has no filter; lets a consumer override aria-
// haspopup; lets a consumer override aria-haspopup on the root trigger; filters a non-filterable…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { MenuSubmenuRootChangeEventDetails } from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { settle } from "../../kit/kit-frames.js";
import MenuFilterRootBNested from "./fixtures/menu-filter-root-b-nested.svelte";
import MenuFilterSubmenuTriggerMenu from "./fixtures/menu-filter-submenu-trigger-menu.svelte";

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

/** A filterable "Move to folder" submenu with its input and a "Documents" item. */
const folders = {
	label: "Move to folder",
	inputLabel: "Filter folders",
	items: ["Documents"],
};

describe("Menu.SubmenuTrigger", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	it("keeps real focus on the parent input until the submenu opens", async () => {
		await render(MenuFilterSubmenuTriggerMenu, { variant: "filterable" });

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		input.focus();
		await settle();

		// Move virtual focus onto the submenu trigger; real focus stays on the input.
		await userEvent.keyboard("[ArrowDown][ArrowDown]");

		const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();
		expect(input).toHaveAttribute("aria-activedescendant", submenuTrigger.id);
		expect(submenuTrigger).toHaveAttribute("tabindex", "-1");
		expect(input).toHaveFocus();

		// Opening the submenu hands it ownership of focus.
		await userEvent.click(submenuTrigger);

		const submenuInput = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter folders" }).element(),
		);
		await vi.waitFor(() => {
			expect(submenuInput).toHaveFocus();
		});
	});

	describe("accessible semantics of a plain submenu", () => {
		it("reports a menu popup on a trigger whose submenu has no filter", async () => {
			await render(MenuFilterSubmenuTriggerMenu, { variant: "plain" });

			// The documented plain-submenu recipe opens a `role="menu"` popup, so the trigger must not
			// claim `haspopup="dialog"`.
			expect(page.getByRole("menuitem", { name: "Sort by" }).element()).toHaveAttribute(
				"aria-haspopup",
				"menu",
			);
		});

		it("lets a consumer override aria-haspopup", async () => {
			await render(MenuFilterSubmenuTriggerMenu, { variant: "override" });

			expect(page.getByRole("menuitem", { name: "Move to" }).element()).toHaveAttribute(
				"aria-haspopup",
				"menu",
			);
		});

		it("lets a consumer override aria-haspopup on the root trigger", async () => {
			await render(MenuFilterSubmenuTriggerMenu, { variant: "root-trigger" });

			expect(page.getByRole("button", { name: "Actions" }).element()).toHaveAttribute(
				"aria-haspopup",
				"menu",
			);
		});
	});
});

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("filtering", () => {
		it("filters a non-filterable submenu trigger from a filterable parent", async () => {
			await render(MenuFilterRootBNested, {
				before: ["Rename"],
				submenus: [{ label: "Move to folder", input: false, items: ["Documents"] }],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await userEvent.type(input, "rename");
			await userEvent.keyboard("[ArrowDown]");

			expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
			expect(page.getByRole("menuitem", { name: "Move to folder" }).query()).toBe(null);
		});

		it("keeps a submenu trigger visible when the query matches its label", async () => {
			await render(MenuFilterRootBNested, {
				before: ["Rename"],
				submenus: [{ label: "Move to folder", input: false, items: ["Documents"] }],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await userEvent.type(input, "move");

			expect(page.getByRole("menuitem", { name: "Rename" }).query()).toBe(null);
			expect(page.getByRole("menuitem", { name: "Move to folder" }).element()).toBeVisible();
		});

		it("matches a submenu trigger on its label", async () => {
			await render(MenuFilterRootBNested, {
				before: ["Rename"],
				submenus: [
					{
						label: "Move to folder",
						input: false,
						items: ["Documents"],
						triggerProps: { label: "Move to directory" },
					},
				],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await userEvent.type(input, "directory");

			expect(page.getByRole("menuitem", { name: "Rename" }).query()).toBe(null);
			expect(page.getByRole("menuitem", { name: "Move to folder" }).element()).toBeVisible();
		});

		it("filters a Menu.SubmenuTrigger used inside a plain submenu root", async () => {
			await render(MenuFilterRootBNested, {
				before: ["Rename"],
				submenus: [{ label: "Move to folder", filterable: false, items: ["Documents"] }],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await userEvent.type(input, "rename");

			expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
			expect(page.getByRole("menuitem", { name: "Move to folder" }).query()).toBe(null);

			await userEvent.clear(input);
			await userEvent.type(input, "move");

			expect(page.getByRole("menuitem", { name: "Rename" }).query()).toBe(null);
			expect(page.getByRole("menuitem", { name: "Move to folder" }).element()).toBeVisible();
		});

		it("keeps plain menu items and submenu triggers out of the tab order in a filterable list", async () => {
			await render(MenuFilterRootBNested, {
				before: ["Plain item"],
				submenus: [
					{
						label: "More folders",
						filterable: false,
						items: ["Archive"],
						triggerProps: { delay: 0 },
					},
				],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			input.focus();
			await settle();
			await userEvent.keyboard("[ArrowDown][ArrowDown]");

			// Virtual navigation keeps DOM focus on the input even for highlighted plain items.
			const plainItem = page.getByRole("menuitem", { name: "Plain item" }).element();
			expect(plainItem).toHaveAttribute("tabindex", "-1");
			// `aria-expanded` is only valid on an item that owns a popup.
			expect(plainItem).not.toHaveAttribute("aria-expanded");
			const submenuTrigger = page.getByRole("menuitem", { name: "More folders" }).element();
			expect(submenuTrigger).toHaveAttribute("tabindex", "-1");
			expect(submenuTrigger).toHaveAttribute("aria-expanded", "false");
			expect(input).toHaveFocus();
		});

		it("retains the parent highlight when a submenu opens from a pointer", async () => {
			await render(MenuFilterRootBNested, {
				submenus: [{ ...folders, triggerProps: { delay: 0 } }],
			});

			const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});

			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();
			await userEvent.hover(submenuTrigger);

			await vi.waitFor(() => page.getByRole("searchbox", { name: "Filter folders" }).element());
			expect(parentInput).toHaveAttribute("aria-activedescendant", submenuTrigger.id);
		});

		it("closes the submenu when the query filters out its trigger", async () => {
			await render(MenuFilterRootBNested, {
				before: ["Rename"],
				submenus: [{ ...folders, triggerProps: { delay: 0 } }],
			});

			const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});

			await userEvent.hover(page.getByRole("menuitem", { name: "Move to folder" }).element());
			await vi.waitFor(() => page.getByRole("searchbox", { name: "Filter folders" }).element());

			// The parent input still holds DOM focus, so the query can change while the submenu is open.
			await userEvent.type(parentInput, "rename");

			expect(page.getByRole("menuitem", { name: "Move to folder" }).query()).toBe(null);
			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter folders" }).query()).toBe(null);
			});
			expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
		});

		it("keeps an open submenu trigger mounted when its filter close is canceled", async () => {
			await render(MenuFilterRootBNested, {
				before: ["Rename"],
				group: true,
				submenus: [
					{
						...folders,
						triggerProps: { delay: 0 },
						rootProps: {
							open: true,
							onOpenChange: (open: boolean, details: MenuSubmenuRootChangeEventDetails) => {
								if (!open) {
									details.cancel();
								}
							},
						},
					},
				],
			});

			const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => page.getByRole("searchbox", { name: "Filter folders" }).element());

			await userEvent.type(parentInput, "zzz");

			// The query really ran: it matches nothing, so only the canceled submenu trigger survives.
			expect(parentInput).toHaveValue("zzz");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Rename" }).query()).toBe(null);
			});

			expect(page.getByRole("menuitem", { name: "Move to folder" }).element()).toBeVisible();
			expect(page.getByRole("searchbox", { name: "Filter folders" }).element()).toBeVisible();
		});
	});
});
