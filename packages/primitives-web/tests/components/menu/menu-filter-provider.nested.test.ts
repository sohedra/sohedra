// Menu.FilterProvider nested popups: makes the menu filterable; filters items by text and shows the
// empty state; navigates the list from the input with aria-activedescendant; supports a controlled
// query; leaves a plain menu untouched; does not extend to a plain submenu inside the filterable…

import type {} from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { settle } from "../../kit/kit-frames.js";
import MenuFilterRootAFilterableSubmenu from "./fixtures/menu-filter-root-a-filterable-submenu.svelte";
import MenuFilterRootAParentNavigation from "./fixtures/menu-filter-root-a-parent-navigation.svelte";
import MenuFilterScopingDetached from "./fixtures/menu-filter-scoping-detached.svelte";
import MenuFilterScopingHighlight from "./fixtures/menu-filter-scoping-highlight.svelte";
import MenuFilterScopingMenu from "./fixtures/menu-filter-scoping-menu.svelte";
import MenuFilterScopingNavigate from "./fixtures/menu-filter-scoping-navigate.svelte";
import MenuFilterScopingPlainMenu from "./fixtures/menu-filter-scoping-plain-menu.svelte";
import MenuFilterScopingPlainParent from "./fixtures/menu-filter-scoping-plain-parent.svelte";
import MenuFilterScopingPlainSubmenu from "./fixtures/menu-filter-scoping-plain-submenu.svelte";
import MenuFilterScopingReopen from "./fixtures/menu-filter-scoping-reopen.svelte";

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

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	it("makes the menu filterable", async () => {
		await render(MenuFilterScopingMenu);

		expect(page.getByRole("button", { name: "Actions" }).element()).toHaveAttribute(
			"aria-haspopup",
			"dialog",
		);
		const popup = page.getByRole("dialog", { name: "Actions" }).element();
		expect(popup).toContainElement(
			page.getByRole("searchbox", { name: "Filter actions" }).element(),
		);
		expect(popup).toContainElement(page.getByRole("menu").element());
		expect(page.getByRole("menuitem").elements()).toHaveLength(3);
	});

	it("filters items by text and shows the empty state", async () => {
		await render(MenuFilterScopingMenu);
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();

		input.focus();
		await settle();
		await userEvent.type(input, "del");

		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Rename" }).query()).toBe(null);
		});
		expect(page.getByRole("menuitem", { name: "Delete" }).element()).toBeVisible();
		expect(page.getByRole("status").query()).toBe(null);

		await userEvent.clear(input);
		await userEvent.type(input, "zzz");

		await vi.waitFor(() => {
			expect(page.getByRole("menuitem").elements()).toHaveLength(0);
		});
		// Vitest's `toHaveTextContent` matches the whole text, which carries the live region's
		// invisible announcement marker for a moment; the matcher checks for a substring.
		expect(page.getByRole("status").element().textContent).toContain("No results");
	});

	it("navigates the list from the input with aria-activedescendant", async () => {
		const onClick = vi.fn();
		await render(MenuFilterScopingNavigate, { onRenameClick: onClick });
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();

		input.focus();
		await settle();
		await userEvent.keyboard("[ArrowDown]");

		const rename = page.getByRole("menuitem", { name: "Rename" }).element();
		expect(input).toHaveAttribute("aria-activedescendant", rename.id);
		expect(input).toHaveFocus();

		await userEvent.keyboard("[Enter]");
		expect(onClick).toHaveBeenCalledTimes(1);
	});

	it("supports a controlled query", async () => {
		const onValueChange = vi.fn();
		await render(MenuFilterScopingMenu, {
			controlledValue: "dup",
			providerProps: { onValueChange },
		});
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();

		expect(input).toHaveValue("dup");
		expect(page.getByRole("menuitem").elements()).toHaveLength(1);
		expect(page.getByRole("menuitem", { name: "Duplicate" }).element()).toBeVisible();

		input.focus();
		await settle();
		await userEvent.type(input, "x");
		expect(onValueChange).toHaveBeenCalledWith("dupx", expect.anything());
		// The consumer owns the value, so nothing changes until it updates the prop.
		expect(input).toHaveValue("dup");
	});

	it("leaves a plain menu untouched", async () => {
		await render(MenuFilterScopingPlainMenu);

		expect(page.getByRole("button", { name: "Actions" }).element()).toHaveAttribute(
			"aria-haspopup",
			"menu",
		);
		expect(page.getByRole("menu").element()).toBeVisible();
		expect(page.getByRole("dialog").query()).toBe(null);
	});

	it("does not extend to a plain submenu inside the filterable menu", async () => {
		await render(MenuFilterScopingMenu, { submenu: "plain" });

		const submenuTrigger = page.getByRole("menuitem", { name: "Move to" }).element();
		expect(submenuTrigger).toHaveAttribute("aria-haspopup", "menu");

		await userEvent.click(submenuTrigger);

		const submenu = await vi.waitFor(() => page.getByRole("menu", { name: "Move to" }).element());
		expect(submenu).toBeVisible();
		expect(page.getByRole("searchbox").elements()).toHaveLength(1);

		// The trigger is still an item of the filterable parent list, so the parent query hides it.
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		input.focus();
		await settle();
		await userEvent.type(input, "ren");
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Move to" }).query()).toBe(null);
		});
	});

	it("filters a submenu that uses FilterSubmenuRoot", async () => {
		await render(MenuFilterScopingMenu, { submenu: "filter" });

		const submenuTrigger = page.getByRole("menuitem", { name: "Move to" }).element();
		expect(submenuTrigger).toHaveAttribute("aria-haspopup", "dialog");

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		input.focus();
		await settle();
		await userEvent.keyboard("[ArrowDown][ArrowDown][ArrowDown][ArrowDown]");
		expect(input).toHaveAttribute("aria-activedescendant", submenuTrigger.id);

		await userEvent.keyboard("[ArrowRight]");

		const submenuInput = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter folders" }).element(),
		);
		await vi.waitFor(() => {
			expect(submenuInput).toHaveFocus();
		});
		await userEvent.type(submenuInput, "arch");
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Projects" }).query()).toBe(null);
		});
		expect(page.getByRole("menuitem", { name: "Archive" }).element()).toBeVisible();
		// The parent list is untouched by the submenu query.
		expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
	});

	it("filters a submenu of a plain menu", async () => {
		await render(MenuFilterScopingPlainParent);

		expect(page.getByRole("button", { name: "Actions" }).element()).toHaveAttribute(
			"aria-haspopup",
			"menu",
		);
		expect(page.getByRole("menuitem", { name: "Move to" }).element()).toHaveAttribute(
			"aria-haspopup",
			"dialog",
		);
		expect(page.getByRole("dialog", { name: "Move to" }).element()).toContainElement(
			page.getByRole("searchbox", { name: "Filter folders" }).element(),
		);
	});

	it("announces a dialog from a detached trigger attached to a filterable root", async () => {
		await render(MenuFilterScopingDetached);
		const trigger = page.getByRole("button", { name: "Actions" }).element();
		expect(trigger).toHaveAttribute("aria-haspopup", "dialog");

		await userEvent.click(trigger);

		await vi.waitFor(() => {
			expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveFocus();
		});
	});

	it("enters and leaves a plain submenu with the cross-axis keys from the input", async () => {
		await render(MenuFilterScopingPlainSubmenu);

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});
		await userEvent.keyboard("[ArrowDown][ArrowDown]");
		const trigger = page.getByRole("menuitem", { name: "Share" }).element();
		expect(input).toHaveAttribute("aria-activedescendant", trigger.id);

		// A plain submenu roves real focus, so entering it hands focus to its first item.
		await userEvent.keyboard("[ArrowRight]");
		const email = await vi.waitFor(() => page.getByRole("menuitem", { name: "Email" }).element());
		await vi.waitFor(() => {
			expect(email).toHaveFocus();
		});
		// Only the focused submenu item is highlighted, as when a roving trigger blurs.
		expect(trigger).not.toHaveAttribute("data-highlighted");
		await userEvent.keyboard("[ArrowDown]");
		expect(page.getByRole("menuitem", { name: "Copy link" }).element()).toHaveFocus();

		// Leaving returns focus to the input and highlights the trigger again.
		await userEvent.keyboard("[ArrowLeft]");
		await vi.waitFor(() => {
			expect(page.getByTestId("submenu").query()).toBe(null);
		});
		expect(input).toHaveFocus();
		expect(input).toHaveAttribute("aria-activedescendant", trigger.id);
	});

	describe("prop: onItemHighlighted", () => {
		it("reports keyboard highlights while the input keeps focus", async () => {
			const onItemHighlighted = vi.fn();
			await render(MenuFilterScopingHighlight, { onItemHighlighted });
			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();

			input.focus();
			await settle();
			await userEvent.keyboard("[ArrowDown][ArrowDown]");

			const remove = page.getByRole("menuitem", { name: "Delete" }).element();
			expect(input).toHaveFocus();
			expect(onItemHighlighted).toHaveBeenCalledTimes(2);
			expect(onItemHighlighted).toHaveBeenLastCalledWith(remove, {
				reason: "keyboard",
				label: "Remove",
				event: expect.any(Event),
			});
		});

		it("reports the auto-highlighted item as a programmatic change", async () => {
			const onItemHighlighted = vi.fn();
			await render(MenuFilterScopingHighlight, {
				autoHighlight: true,
				onItemHighlighted,
			});
			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();

			input.focus();
			await settle();
			await userEvent.type(input, "dup");

			await vi.waitFor(() => {
				expect(onItemHighlighted).toHaveBeenCalledTimes(1);
			});
			expect(onItemHighlighted).toHaveBeenCalledWith(
				page.getByRole("menuitem", { name: "Duplicate" }).element(),
				{ reason: "none", label: "Duplicate", event: expect.any(Event) },
			);

			await userEvent.type(input, "zzz");

			await vi.waitFor(() => {
				expect(onItemHighlighted).toHaveBeenCalledTimes(2);
			});
			expect(onItemHighlighted).toHaveBeenLastCalledWith(undefined, {
				reason: "none",
				label: undefined,
				event: expect.any(Event),
			});
		});

		it("does not report the item that takes the highlighted index when an item is inserted", async () => {
			const onItemHighlighted = vi.fn();
			const view = await render(MenuFilterScopingHighlight, {
				variant: "insert",
				onItemHighlighted,
			});
			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();

			input.focus();
			await settle();
			await userEvent.keyboard("[ArrowDown][ArrowDown]");
			expect(onItemHighlighted).toHaveBeenLastCalledWith(
				page.getByRole("menuitem", { name: "Delete" }).element(),
				expect.anything(),
			);
			onItemHighlighted.mockClear();

			await view.rerender({ extra: true });

			expect(onItemHighlighted.mock.calls.map(([item]) => item?.textContent)).toEqual([undefined]);
			expect(input).not.toHaveAttribute("aria-activedescendant");
		});

		it("keeps the highlight when an item the query filters out is appended", async () => {
			const onItemHighlighted = vi.fn();
			const view = await render(MenuFilterScopingHighlight, {
				variant: "append",
				onItemHighlighted,
			});
			const input = page.getByRole("searchbox", { name: "Filter reports" }).element();

			await userEvent.type(input, "rep");
			await userEvent.keyboard("[ArrowDown][ArrowDown]");
			const reportB = page.getByRole("menuitem", { name: "Report B" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", reportB.id);
			});
			onItemHighlighted.mockClear();

			await view.rerender({ extra: true });

			expect(page.getByRole("menuitem", { name: "Zebra" }).query()).toBe(null);
			expect(input).toHaveAttribute("aria-activedescendant", reportB.id);
			expect(onItemHighlighted).not.toHaveBeenCalled();
		});

		// JSDOM-only in upstream, where the reset of the closed popup's query is synchronous; here the
		// reopened input is awaited before the steps go on.
		it("keeps the highlight when an item is appended after reopening from a filtered session", async () => {
			const view = await render(MenuFilterScopingReopen, { appended: false });
			const trigger = page.getByRole("button", { name: "Actions" }).element();

			trigger.focus();
			await settle();
			await userEvent.keyboard("[Enter]");
			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveFocus();
			});
			await userEvent.keyboard("sav[Escape]");
			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter actions" }).query()).toBe(null);
			});
			await vi.waitFor(() => {
				expect(trigger).toHaveFocus();
			});

			await userEvent.keyboard("[Enter]");
			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
			);
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown]");
			const saveAs = page.getByRole("menuitem", { name: "Save as" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", saveAs.id);
			});

			await view.rerender({ appended: true });

			expect(page.getByRole("menuitem", { name: "Recent" }).element()).toBeVisible();
			expect(input).toHaveAttribute("aria-activedescendant", saveAs.id);
		});
	});

	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("filtering", () => {
		it("lets the ordinary parent menu own its main-axis navigation keys", async () => {
			await render(MenuFilterRootAFilterableSubmenu);
			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();

			submenuTrigger.focus();
			await settle();
			await userEvent.keyboard("[ArrowUp]");

			expect(page.getByRole("menuitem", { name: "Rename" }).element()).toHaveFocus();
			expect(page.getByRole("dialog").query()).toBe(null);
		});

		it("keeps disabled parent items reachable during main-axis navigation", async () => {
			await render(MenuFilterRootAParentNavigation, { loopFocus: true });
			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();

			submenuTrigger.focus();
			await settle();
			await userEvent.keyboard("[ArrowDown]");

			// The parent menu's own navigation lands on `aria-disabled` neighbours; arrowing off this
			// trigger must match.
			expect(page.getByRole("menuitem", { name: "Disabled" }).element()).toHaveFocus();
		});

		it("wraps parent navigation when loopFocus is enabled", async () => {
			await render(MenuFilterRootAParentNavigation, {
				loopFocus: true,
				triggerLast: true,
			});
			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();

			submenuTrigger.focus();
			await settle();
			await userEvent.keyboard("[ArrowDown]");

			// The trigger is last, so this wraps to the first item, which is the disabled one.
			expect(page.getByRole("menuitem", { name: "Disabled" }).element()).toHaveFocus();
		});

		it("stops parent navigation at the boundary when loopFocus is disabled", async () => {
			await render(MenuFilterRootAParentNavigation, {
				loopFocus: false,
				triggerLast: true,
			});
			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();

			submenuTrigger.focus();
			await settle();
			await userEvent.keyboard("[ArrowDown]");

			expect(submenuTrigger).toHaveFocus();
		});
	});
});
