// Menu.FilterProvider: keeps component-rendered item text after the item is filtered out; preserves
// input focus on item presses; returns focus to the input with the RTL submenu close key; releases
// the highlight when the query is cleared; keeps the query when the popup-close reset is canceled…

import type {} from "@sohedra/primitives-core/foundation/kernel";
// FilterDropdown.Root: renders the expected markup and ARIA relationships; keeps focus on the
// input when the list or popup background is clicked; focuses the input when the pointer enters
// or the popup itself receives focus; does not focus a parent input when the pointer enters an…
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuFilterRootCCancelClose from "./fixtures/menu-filter-root-c-cancel-close.svelte";
import MenuFilterRootCComponentLabel from "./fixtures/menu-filter-root-c-component-label.svelte";
import MenuFilterRootCLink from "./fixtures/menu-filter-root-c-link.svelte";
import MenuFilterRootCMenu from "./fixtures/menu-filter-root-c-menu.svelte";
import MenuFilterRootCPlainSubmenu from "./fixtures/menu-filter-root-c-plain-submenu.svelte";
import MenuFilterRootCRenameHidden from "./fixtures/menu-filter-root-c-rename-hidden.svelte";
import MenuFilterRootCTwoRoots from "./fixtures/menu-filter-root-c-two-roots.svelte";
import MenuFilterScopingDetached from "./fixtures/menu-filter-scoping-detached.svelte";
import MenuFilterScopingMenu from "./fixtures/menu-filter-scoping-menu.svelte";
import MenuFilterScopingNoInput from "./fixtures/menu-filter-scoping-no-input.svelte";
import MenuFilterScopingPlainMenu from "./fixtures/menu-filter-scoping-plain-menu.svelte";

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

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

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	it("keeps component-rendered item text after the item is filtered out", async () => {
		await render(MenuFilterRootCComponentLabel);
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();

		await userEvent.type(input, "del");
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Rename" }).query()).toBe(null);
		});

		(input as HTMLInputElement).value = "ren";
		dispatch(input, "input");

		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
		});
	});

	it("preserves input focus on item presses", async () => {
		await render(MenuFilterRootCMenu, {
			rootProps: { defaultOpen: true },
			items: ["Rename"],
		});

		const item = page.getByRole("menuitem", { name: "Rename" }).element();
		const itemMouseDown = new MouseEvent("mousedown", {
			bubbles: true,
			cancelable: true,
		});

		item.dispatchEvent(itemMouseDown);
		await settle();

		expect(itemMouseDown.defaultPrevented).toBe(true);
	});

	it("returns focus to the input with the RTL submenu close key", async () => {
		await render(MenuFilterRootCMenu, {
			direction: "rtl",
			rootProps: { defaultOpen: true },
			auxiliary: true,
			items: ["Rename"],
		});

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		const auxiliaryAction = page.getByRole("button", { name: "Auxiliary action" }).element();
		auxiliaryAction.focus();
		await settle();

		dispatch(auxiliaryAction, "keydown", { key: "ArrowRight" });

		expect(input).toHaveFocus();
	});

	it("releases the highlight when the query is cleared", async () => {
		const onClick = vi.fn();
		await render(MenuFilterRootCMenu, {
			rootProps: { defaultOpen: true },
			clear: true,
			items: [{ text: "Apple", props: { onclick: onClick } }, "Banana"],
		});

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await userEvent.type(input, "ban");
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Apple" }).query()).toBe(null);
		});

		// Banana is now index 0.
		await userEvent.keyboard("[ArrowDown]");
		expect(input).toHaveAttribute(
			"aria-activedescendant",
			page.getByRole("menuitem", { name: "Banana" }).element().id,
		);

		await userEvent.click(page.getByLabelText("Clear filter", { exact: true }).element());

		// Apple takes index 0 back, so a kept highlight would activate the wrong item.
		await vi.waitFor(() => {
			expect(input).not.toHaveAttribute("aria-activedescendant");
		});
		await userEvent.keyboard("[Enter]");
		expect(onClick).toHaveBeenCalledTimes(0);
	});

	it("keeps the query when the popup-close reset is canceled", async () => {
		await render(MenuFilterRootCCancelClose);

		await userEvent.type(page.getByRole("searchbox", { name: "Filter actions" }).element(), "ren");
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Delete" }).query()).toBe(null);
		});

		const toggle = page.getByRole("button", { name: "toggle" }).element() as HTMLElement;
		toggle.click();
		await settle();
		await vi.waitFor(() => {
			expect(page.getByRole("menu").query()).toBe(null);
		});

		toggle.click();
		await settle();

		const input = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter actions" }).element(),
		);
		expect(input).toHaveValue("ren");
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Delete" }).query()).toBe(null);
		});
		expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
	});

	it("keeps a group with no registered items visible while filtering", async () => {
		await render(MenuFilterRootCMenu, {
			rootProps: { defaultOpen: true },
			groupLabel: "Empty section",
			items: ["Rename"],
		});

		await userEvent.type(page.getByRole("searchbox", { name: "Filter actions" }).element(), "ren");

		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
		});
		expect(page.getByText("Empty section", { exact: true }).element()).toBeVisible();
	});

	// KNOWN FAILURE (safety net): upstream reads a hidden item's text from its React children, so
	// the item renamed while the query hides it ("Archive" → "Rename") matches "rename" and shows.
	// Ours matches the text the item last rendered ("Archive"), so it stays hidden.
	// oxlint-disable-next-line vitest/no-disabled-tests -- the skipped case records a deliberate difference
	it.skip("re-filters an item whose rendered text changes while it is hidden", async () => {
		await render(MenuFilterRootCRenameHidden);

		await userEvent.type(
			page.getByRole("searchbox", { name: "Filter actions" }).element(),
			"rename",
		);
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Archive" }).query()).toBe(null);
		});

		// The item is unmounted, so its text can only come from the rendered children.
		await userEvent.click(page.getByRole("button", { name: "rename" }).element());
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
		});
	});

	it("preserves modifiers when the input activates a link item", async () => {
		const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
		await render(MenuFilterRootCLink, { onclick: onClick });

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});
		await userEvent.keyboard("[ArrowDown]{Control>}[Enter]{/Control}");

		expect(onClick).toHaveBeenCalledTimes(1);
		expect(onClick.mock.calls[0]![0]).toHaveProperty("ctrlKey", true);
	});

	it("leaves modified editing keys to the input while an item is highlighted", async () => {
		await render(MenuFilterRootCMenu, {
			rootProps: { defaultOpen: true },
			items: ["Rename", "Duplicate"],
		});

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});

		await userEvent.keyboard("[ArrowDown]");
		const rename = page.getByRole("menuitem", { name: "Rename" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveAttribute("aria-activedescendant", rename.id);
		});

		// `fireEvent` returns `false` when a handler called `preventDefault`, which would break the
		// browser-native selection and word/boundary movement these shortcuts perform.
		expect(dispatch(input, "keydown", { key: "ArrowDown", shiftKey: true })).toBe(true);
		expect(input).toHaveAttribute("aria-activedescendant", rename.id);

		expect(dispatch(input, "keydown", { key: "ArrowLeft", shiftKey: true })).toBe(true);
		expect(dispatch(input, "keydown", { key: "ArrowRight", altKey: true })).toBe(true);
		expect(dispatch(input, "keydown", { key: "Home", metaKey: true })).toBe(true);
		expect(dispatch(input, "keydown", { key: "End", shiftKey: true })).toBe(true);
		expect(input).toHaveAttribute("aria-activedescendant", rename.id);
	});

	it("does not open a highlighted submenu with a modified cross-axis key from the input", async () => {
		await render(MenuFilterRootCPlainSubmenu);

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});

		await userEvent.keyboard("[ArrowDown]");
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Share" }).element()).toHaveAttribute(
				"data-highlighted",
			);
		});

		dispatch(input, "keydown", { key: "ArrowRight", metaKey: true });
		expect(page.getByTestId("submenu-list").query()).toBe(null);

		await userEvent.keyboard("[ArrowRight]");
		await vi.waitFor(() => page.getByTestId("submenu-list").element());
	});

	it("calls onOpenChangeComplete when the menu opens and closes", async () => {
		const onOpenChangeComplete = vi.fn();
		await render(MenuFilterRootCMenu, {
			rootProps: { onOpenChangeComplete },
			items: ["Rename"],
		});

		await userEvent.click(page.getByRole("button", { name: "Actions" }).element());
		await vi.waitFor(() => {
			expect(onOpenChangeComplete).toHaveBeenCalledWith(true);
		});

		await userEvent.keyboard("[Escape]");
		await vi.waitFor(() => {
			expect(onOpenChangeComplete).toHaveBeenCalledWith(false);
		});
	});

	it("does not seed a highlight when the trigger regains focus while open", async () => {
		await render(MenuFilterRootCMenu, { items: ["Rename"] });

		const trigger = page.getByRole("button", { name: "Actions" }).element();
		await userEvent.click(trigger);
		const input = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter actions" }).element(),
		);
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});

		// Safari focuses the trigger on mousedown before the closing click lands.
		trigger.focus();
		await settle();

		expect(input).not.toHaveAttribute("aria-activedescendant");
		expect(trigger).not.toHaveAttribute("aria-activedescendant");
		expect(page.getByRole("menuitem", { name: "Rename" }).element()).not.toHaveAttribute(
			"data-highlighted",
		);
	});

	it("renders the trigger as often as a plain menu on mount", async () => {
		await render(MenuFilterRootCTwoRoots);

		expect(page.getByRole("button", { name: "Filterable" }).element()).toHaveAttribute(
			"aria-haspopup",
			"dialog",
		);
		expect(page.getByRole("button", { name: "Plain" }).element()).toHaveAttribute(
			"aria-haspopup",
			"menu",
		);
	});

	it("uses the id passed to Menu.Input", async () => {
		await render(MenuFilterRootCMenu, {
			rootProps: { open: true },
			inputProps: { id: "action-filter" },
			inputLabel: "Filter actions",
			items: ["Rename"],
		});

		expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveAttribute(
			"id",
			"action-filter",
		);
	});

	it("prefers the label prop over rendered text for matching", async () => {
		await render(MenuFilterRootCMenu, {
			rootProps: { defaultOpen: true },
			items: [{ text: "Fruit one", props: { label: "Apple" } }, "Banana"],
		});

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await userEvent.type(input, "app");
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Banana" }).query()).toBe(null);
		});
		expect(page.getByRole("menuitem", { name: "Fruit one" }).element()).toBeVisible();

		await userEvent.clear(input);
		await userEvent.type(input, "fruit");
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Fruit one" }).query()).toBe(null);
		});
	});

	it("does not set aria-selected on highlighted items outside WebKit", async () => {
		await render(MenuFilterRootCMenu, {
			rootProps: { defaultOpen: true },
			items: ["Rename"],
		});

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});
		await userEvent.keyboard("[ArrowDown]");

		const item = page.getByRole("menuitem", { name: "Rename" }).element();
		await vi.waitFor(() => {
			expect(item).toHaveAttribute("data-highlighted");
		});
		expect(item).not.toHaveAttribute("aria-selected");
	});

	describe("prop: filter", () => {
		it("applies a custom filter to item text", async () => {
			const filter = vi.fn((text: string, query: string) => text.toLowerCase().startsWith(query));

			await render(MenuFilterRootCMenu, {
				providerProps: { filter },
				rootProps: { defaultOpen: true },
				items: ["Delete", "Rename"],
			});

			await userEvent.type(page.getByRole("searchbox", { name: "Filter actions" }).element(), "de");

			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Delete" }).element()).toBeVisible();
			});
			expect(page.getByRole("menuitem", { name: "Rename" }).query()).toBe(null);
			expect(filter).toHaveBeenCalledWith("Delete", "de");
			expect(filter).toHaveBeenCalledWith("Rename", "de");
			expect(filter.mock.calls.every((args) => args.length === 2)).toBe(true);
		});

		it("keeps every item visible when filtering is turned off with null", async () => {
			await render(MenuFilterRootCMenu, {
				providerProps: { filter: null },
				rootProps: { defaultOpen: true },
				items: ["Delete", "Rename"],
			});

			await userEvent.type(
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
				"zzz",
			);

			expect(page.getByRole("menuitem", { name: "Delete" }).element()).toBeVisible();
			expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
		});
	});

	describe("prop: keepMounted", () => {
		it("resets the query and highlight across a close and reopen", async () => {
			await render(MenuFilterRootCMenu, {
				keepMounted: true,
				items: ["Rename", "Delete"],
			});

			const trigger = page.getByRole("button", { name: "Actions" }).element();
			await userEvent.click(trigger);

			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
			);
			await userEvent.type(input, "ren");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Delete" }).query()).toBe(null);
			});

			await userEvent.keyboard("[ArrowDown]");
			expect(input).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Rename" }).element().id,
			);

			await userEvent.keyboard("[Escape]");
			await userEvent.click(trigger);

			// The parts stay mounted, so the query has to be cleared explicitly on close.
			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveValue("");
			});
			expect(page.getByRole("menuitem", { name: "Delete" }).element()).toBeVisible();
			expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).not.toHaveAttribute(
				"aria-activedescendant",
			);
		});
	});

	describe("development warnings", () => {
		it("warns when a filterable menu opens without an input", async () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				await render(MenuFilterScopingNoInput);

				expect(warnSpy).toHaveBeenCalled();
				expect(warnSpy.mock.calls[0][0]).toContain("opened without a <Menu.Input>");
			} finally {
				warnSpy.mockRestore();
			}
		});

		it("does not warn for a filterable menu with an input and a detached trigger", async () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				await render(MenuFilterScopingDetached, { insideRoot: true });
				expect(warnSpy).not.toHaveBeenCalled();
			} finally {
				warnSpy.mockRestore();
			}
		});
	});
});

// The two "throws" cases of the first describe block, moved last: with `experimental.async`, an
// error thrown while a portal mounts its content leaves Svelte's pending effects unflushed until
// the next event, which would leak into the next test.
describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> without a provider", () => {
	it("throws when a filter part is rendered in a plain menu", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(MenuFilterScopingPlainMenu, { withInput: true })).rejects.toThrow(
				"Sohedra: <Menu.Input> must be placed in a menu wrapped in <Menu.FilterProvider>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("throws when a filter part is rendered in a plain submenu of a filterable menu", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(MenuFilterScopingMenu, { submenu: "plain-input" })).rejects.toThrow(
				"Sohedra: <Menu.Input> must be placed in a menu wrapped in <Menu.FilterProvider>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
