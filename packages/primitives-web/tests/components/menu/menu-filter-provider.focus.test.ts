// Menu.FilterProvider focus: marks only the highlighted item while its input is focused in WebKit;
// keeps selection state for an auto-focused input in Strict Mode; keeps selection state when a
// focused input is replaced; keeps selection in sync when a focused input is replaced without…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import MenuFilterInitialControlled from "./fixtures/menu-filter-initial-controlled.svelte";
import MenuFilterInitialMenu from "./fixtures/menu-filter-initial-menu.svelte";
import MenuFilterInitialSubmenu from "./fixtures/menu-filter-initial-submenu.svelte";
import MenuFilterWebkitControlled from "./fixtures/menu-filter-webkit-controlled.svelte";
import MenuFilterWebkitMenu from "./fixtures/menu-filter-webkit-menu.svelte";
import MenuFilterWebkitVariants from "./fixtures/menu-filter-webkit-variants.svelte";

vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgent>();
	return {
		userAgent: {
			...actual.userAgent,
			engine: { ...actual.userAgent.engine, webkit: true },
		},
	};
});

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

type PointerInit = PointerEventInit & { timeStamp: number };

const firePointer = {
	down: (element: Element, { timeStamp: _timeStamp, ...init }: PointerInit) =>
		dispatch(element, "pointerdown", init),
	up: (element: Element, { timeStamp: _timeStamp, ...init }: PointerInit) =>
		dispatch(element, "pointerup", init),
};

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> (WebKit)", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	it("marks only the highlighted item while its input is focused in WebKit", async () => {
		await render(MenuFilterWebkitMenu);

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});

		const apple = page.getByRole("menuitem", { name: "Apple" }).element();
		const banana = page.getByRole("menuitem", { name: "Banana" }).element();
		expect(apple).not.toHaveAttribute("aria-selected");

		await userEvent.keyboard("[ArrowDown]");

		expect(apple).toHaveAttribute("aria-selected", "true");
		expect(banana).not.toHaveAttribute("aria-selected");
		expect(input).toHaveAttribute("aria-activedescendant", apple.id);

		await userEvent.keyboard("[ArrowDown]");

		expect(apple).not.toHaveAttribute("aria-selected");
		expect(banana).toHaveAttribute("aria-selected", "true");

		input.blur();
		await settle();
		expect(banana).not.toHaveAttribute("aria-selected");

		input.focus();
		await settle();
		expect(banana).toHaveAttribute("aria-selected", "true");
	});

	it("keeps selection state for an auto-focused input in Strict Mode", async () => {
		await render(MenuFilterWebkitMenu, { autoFocus: true });

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => expect(input).toHaveFocus());

		await userEvent.keyboard("[ArrowDown]");
		expect(page.getByRole("menuitem", { name: "Apple" }).element()).toHaveAttribute(
			"aria-selected",
			"true",
		);
	});

	it("keeps selection state when a focused input is replaced", async () => {
		const view = await render(MenuFilterWebkitMenu, {
			autoFocus: true,
			inputKey: "first",
		});
		await vi.waitFor(() =>
			expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveFocus(),
		);

		await view.rerender({ inputKey: "second" });
		const replacement = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => expect(replacement).toHaveFocus());

		await userEvent.keyboard("[ArrowDown]");
		expect(page.getByRole("menuitem", { name: "Apple" }).element()).toHaveAttribute(
			"aria-selected",
			"true",
		);
	});

	it("keeps selection in sync when a focused input is replaced without autofocus", async () => {
		const view = await render(MenuFilterWebkitMenu, {
			autoFocus: true,
			inputKey: "first",
		});
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => expect(input).toHaveFocus());
		await userEvent.keyboard("[ArrowDown]");
		const apple = page.getByRole("menuitem", { name: "Apple" }).element();
		expect(apple).toHaveAttribute("aria-selected", "true");

		await view.rerender({ inputKey: "second", autoFocus: false });
		const replacement = page.getByRole("searchbox", { name: "Filter actions" }).element();
		expect(replacement).not.toBe(input);
		// Engines differ in whether they restore focus after removing the old input.
		expect(apple.getAttribute("aria-selected")).toBe(replacement.matches(":focus") ? "true" : null);
	});

	it("clears selection when the focused input unmounts while the menu stays open", async () => {
		const view = await render(MenuFilterWebkitMenu, { autoFocus: true });
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => expect(input).toHaveFocus());
		await userEvent.keyboard("[ArrowDown]");
		const apple = page.getByRole("menuitem", { name: "Apple" }).element();
		expect(apple).toHaveAttribute("aria-selected", "true");

		await view.rerender({ showInput: false });
		expect(page.getByRole("searchbox", { name: "Filter actions" }).query()).toBe(null);
		expect(apple).toBeInTheDocument();
		expect(apple).not.toHaveAttribute("aria-selected");
	});

	it("does not restore selection after a focused input unmounts and the menu reopens on hover", async () => {
		const view = await render(MenuFilterWebkitControlled, { close: false });
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => expect(input).toHaveFocus());
		expect(page.getByRole("menuitem", { name: "Apple" }).element()).toHaveAttribute(
			"aria-selected",
			"true",
		);

		await view.rerender({ close: true });
		await vi.waitFor(() =>
			expect(page.getByRole("searchbox", { name: "Filter actions" }).query()).toBe(null),
		);

		await userEvent.hover(page.getByRole("button", { name: "Actions" }).element());
		const reopenedInput = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter actions" }).element(),
		);
		expect(reopenedInput).not.toHaveFocus();
		expect(page.getByRole("menuitem", { name: "Apple" }).element()).not.toHaveAttribute(
			"aria-selected",
		);
	});

	it("preserves checked state on checkbox and radio items in WebKit", async () => {
		await render(MenuFilterWebkitVariants, { variant: "checked" });

		const checkbox = page.getByRole("menuitemcheckbox", { name: "Details" }).element();
		const radio = page.getByRole("menuitemradio", { name: "Date" }).element();
		await vi.waitFor(() => {
			expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveFocus();
		});

		await userEvent.keyboard("[ArrowDown]");
		expect(checkbox).toHaveAttribute("aria-selected", "true");
		expect(checkbox).toHaveAttribute("aria-checked", "true");

		await userEvent.keyboard("[ArrowDown]");
		expect(radio).toHaveAttribute("aria-selected", "true");
		expect(radio).toHaveAttribute("aria-checked", "true");
	});

	it("marks highlighted links and submenu triggers while their input is focused in WebKit", async () => {
		await render(MenuFilterWebkitVariants, { variant: "triggers" });

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		const link = page.getByRole("menuitem", { name: "Documentation" }).element();
		const submenuTrigger = page.getByRole("menuitem", { name: "More actions" }).element();
		const plainSubmenuTrigger = page.getByRole("menuitem", { name: "Plain submenu" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});

		await userEvent.keyboard("[ArrowDown]");
		expect(link).toHaveAttribute("aria-selected", "true");
		expect(submenuTrigger).not.toHaveAttribute("aria-selected");
		expect(input).toHaveAttribute("aria-activedescendant", link.id);

		await userEvent.keyboard("[ArrowDown]");
		expect(link).not.toHaveAttribute("aria-selected");
		expect(submenuTrigger).toHaveAttribute("aria-selected", "true");
		expect(input).toHaveAttribute("aria-activedescendant", submenuTrigger.id);

		expect(plainSubmenuTrigger).not.toHaveAttribute("aria-selected");
		await userEvent.keyboard("[ArrowDown]");

		expect(submenuTrigger).not.toHaveAttribute("aria-selected");
		expect(plainSubmenuTrigger).toHaveAttribute("aria-selected", "true");
		expect(input).toHaveAttribute("aria-activedescendant", plainSubmenuTrigger.id);
	});

	it("marks items inside an opened submenu while its input is focused", async () => {
		await render(MenuFilterWebkitVariants, { variant: "submenu" });

		await vi.waitFor(() => {
			expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveFocus();
		});
		await userEvent.keyboard("[ArrowDown][ArrowRight]");

		const submenuInput = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter more actions" }).element(),
		);
		await vi.waitFor(() => {
			expect(submenuInput).toHaveFocus();
		});

		const shareItem = page.getByRole("menuitem", { name: "Share" }).element();
		const submenuTrigger = page.getByRole("menuitem", { name: "More actions" }).element();
		expect(submenuTrigger).not.toHaveAttribute("aria-selected");
		expect(shareItem).toHaveAttribute("aria-selected", "true");

		await userEvent.keyboard("[ArrowUp]");
		expect(shareItem).not.toHaveAttribute("aria-selected");

		await userEvent.keyboard("[ArrowDown]");

		expect(shareItem).toHaveAttribute("aria-selected", "true");
		expect(submenuInput).toHaveAttribute("aria-activedescendant", shareItem.id);
	});

	it("leaves plain menu items alone, which navigate with real focus", async () => {
		await render(MenuFilterWebkitVariants, { variant: "plain" });

		expect(page.getByRole("menuitem", { name: "Apple" }).element()).not.toHaveAttribute(
			"aria-selected",
		);
	});
});

describe("filterable menu initial highlight", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	it("highlights the first enabled action and keeps the input in the arrow loop", async () => {
		await render(MenuFilterInitialMenu);
		const trigger = page.getByRole("button", { name: "Actions" }).element();
		trigger.focus();
		await settle();
		await userEvent.keyboard("[Enter]");

		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		const rename = page.getByRole("menuitem", { name: "Rename" }).element();
		const deleteItem = page.getByRole("menuitem", { name: "Delete" }).element();
		await vi.waitFor(() => expect(input).toHaveFocus());
		expect(input).toHaveAttribute("aria-activedescendant", rename.id);

		await userEvent.keyboard("[ArrowDown]");
		expect(input).toHaveAttribute("aria-activedescendant", deleteItem.id);
		await userEvent.keyboard("[ArrowDown]");
		expect(input).not.toHaveAttribute("aria-activedescendant");
		expect(input).toHaveAttribute("data-highlighted");

		await userEvent.keyboard("[ArrowUp]");
		expect(input).toHaveAttribute("aria-activedescendant", deleteItem.id);
		await userEvent.keyboard("[ArrowUp][ArrowUp][ArrowUp]");
		expect(input).not.toHaveAttribute("aria-activedescendant");
		expect(input).toHaveFocus();
	});

	it.each([
		{ key: "ArrowDown", position: "first", name: "Rename" },
		{ key: "ArrowUp", position: "last", name: "Delete" },
	])("highlights the $position enabled action when $key opens the menu", async ({ key, name }) => {
		await render(MenuFilterInitialMenu);
		page.getByRole("button", { name: "Actions" }).element().focus();
		await settle();
		await userEvent.keyboard(`[${key}]`);

		const input = page.getByRole("searchbox", { name: "Filter actions" });
		await expect.element(input).toHaveFocus();
		expect(input.element()).toHaveAttribute(
			"aria-activedescendant",
			page.getByRole("menuitem", { name }).element().id,
		);
	});

	it("clears the initial highlight when typing and permits an empty result", async () => {
		await render(MenuFilterInitialMenu);
		page.getByRole("button", { name: "Actions" }).element().focus();
		await settle();
		await userEvent.keyboard("[Enter]");
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => expect(input).toHaveFocus());

		await userEvent.keyboard("Del");
		expect(input).toHaveValue("Del");
		expect(input).not.toHaveAttribute("aria-activedescendant");
		expect(page.getByRole("menuitem", { name: "Rename" }).query()).toBe(null);

		await userEvent.keyboard("[ArrowDown]");
		expect(input).toHaveAttribute(
			"aria-activedescendant",
			page.getByRole("menuitem", { name: "Delete" }).element().id,
		);

		await userEvent.keyboard("x");
		expect(input).toHaveValue("Delx");
		expect(input).not.toHaveAttribute("aria-activedescendant");
		expect(
			await vi.waitFor(() => page.getByText("No actions found.", { exact: true }).element()),
		).toBeVisible();
		expect(input).toHaveFocus();
	});

	it.each(["mouse", "touch", "pen"])("handles opening with %s", async (pointerType) => {
		const onInputFocus = vi.fn();
		await render(MenuFilterInitialMenu, { onInputFocus });
		const trigger = page.getByRole("button", { name: "Actions" }).element();
		trigger.focus();
		await settle();
		firePointer.down(trigger, { pointerType, timeStamp: 10 });
		dispatch(trigger, "mousedown", { detail: 1 });
		firePointer.up(trigger, { pointerType, timeStamp: 20 });
		dispatch(trigger, "mouseup", { detail: 1 });
		dispatch(trigger, "click", { detail: 1 });

		const input = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter actions" }).element(),
		);
		await nextFrame();
		await settle();
		const shouldFocus = pointerType === "mouse";
		await vi.waitFor(() => expect(input.matches(":focus")).toBe(shouldFocus));
		expect(onInputFocus.mock.calls.length > 0).toBe(shouldFocus);
		expect(input).not.toHaveAttribute("aria-activedescendant");
	});

	// iOS VoiceOver presses with a touch whose contact is under a pixel and carries no pressure.
	function pressLikeIOSVoiceOver(element: Element) {
		const init = {
			pointerType: "touch",
			width: 0.333,
			height: 0.333,
			pressure: 0,
		};
		firePointer.down(element, { ...init, timeStamp: 10 });
		dispatch(element, "mousedown", { detail: 1 });
		firePointer.up(element, { ...init, timeStamp: 20 });
		dispatch(element, "mouseup", { detail: 1 });
		dispatch(element, "click", { detail: 1 });
	}

	it("focuses the input when a screen reader press opens the menu", async () => {
		await render(MenuFilterInitialMenu);
		const trigger = page.getByRole("button", { name: "Actions" }).element();
		trigger.focus();
		await settle();

		pressLikeIOSVoiceOver(trigger);

		const input = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter actions" }).element(),
		);
		await vi.waitFor(() => expect(input).toHaveFocus());
	});

	it("focuses a submenu input when a screen reader press opens the submenu", async () => {
		await render(MenuFilterInitialSubmenu);

		pressLikeIOSVoiceOver(page.getByRole("menuitem", { name: "Move to" }).element());

		const input = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter destinations" }).element(),
		);
		await vi.waitFor(() => expect(input).toHaveFocus());
	});

	it("does not focus the input when an item is tapped after a touch open", async () => {
		const onInputFocus = vi.fn();
		await render(MenuFilterInitialMenu, { onInputFocus });
		const trigger = page.getByRole("button", { name: "Actions" }).element();
		const touch = { pointerType: "touch" };
		firePointer.down(trigger, { ...touch, timeStamp: 10 });
		dispatch(trigger, "mousedown", { detail: 1 });
		firePointer.up(trigger, { ...touch, timeStamp: 20 });
		dispatch(trigger, "mouseup", { detail: 1 });
		dispatch(trigger, "click", { detail: 1 });

		const item = await vi.waitFor(() => page.getByRole("menuitem", { name: "Rename" }).element());
		await nextFrame();
		await settle();

		// A tap fires compatibility mouse events, including a `mousemove`, before its `mousedown`.
		firePointer.down(item, { ...touch, timeStamp: 30 });
		firePointer.up(item, { ...touch, timeStamp: 40 });
		dispatch(item, "mouseover");
		dispatch(item, "mousemove");
		await nextFrame();
		await settle();

		expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).not.toHaveFocus();
		expect(onInputFocus).not.toHaveBeenCalled();
	});

	it("does not focus the input when opened on hover", async () => {
		const onInputFocus = vi.fn();
		await render(MenuFilterInitialMenu, { openOnHover: true, onInputFocus });

		await userEvent.hover(page.getByRole("button", { name: "Actions" }).element());

		const input = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter actions" }).element(),
		);
		await nextFrame();
		await settle();
		expect(input).not.toHaveFocus();
		expect(onInputFocus).not.toHaveBeenCalled();
	});

	it("highlights the first action again when reopening", async () => {
		await render(MenuFilterInitialMenu);
		const trigger = page.getByRole("button", { name: "Actions" }).element();
		trigger.focus();
		await settle();
		await userEvent.keyboard("[Enter]");
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => expect(input).toHaveFocus());
		await userEvent.keyboard("[ArrowDown][Escape]");
		await vi.waitFor(() => expect(trigger).toHaveFocus());
		await userEvent.keyboard("[Enter]");

		const reopenedInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => expect(reopenedInput).toHaveFocus());
		expect(reopenedInput).toHaveAttribute(
			"aria-activedescendant",
			page.getByRole("menuitem", { name: "Rename" }).element().id,
		);
	});

	it("does not highlight an item when a controlled open follows a keyboard open", async () => {
		const view = await render(MenuFilterInitialControlled, { open: undefined });
		page.getByRole("button", { name: "Actions" }).element().focus();
		await settle();
		await userEvent.keyboard("[ArrowDown]");
		const input = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter actions" }).element(),
		);
		await vi.waitFor(() => {
			expect(input).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Rename" }).element().id,
			);
		});

		await view.rerender({ open: false });
		await vi.waitFor(() => {
			expect(page.getByRole("searchbox", { name: "Filter actions" }).query()).toBe(null);
		});
		await view.rerender({ open: true });

		const reopenedInput = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter actions" }).element(),
		);
		await nextFrame();
		await settle();
		expect(reopenedInput).not.toHaveAttribute("aria-activedescendant");
	});
});
