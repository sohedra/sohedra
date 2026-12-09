// Menu's parts in a filterable menu (inside Menu.FilterProvider): each part's contract again, as the
// filter changes how items register, the popup's focus and the trigger's opening.

import type { Component } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";
import type {
	MenuArrowState,
	MenuBackdropState,
	MenuCheckboxItemState,
	MenuGroupState,
	MenuItemState,
	MenuLinkItemState,
	MenuListState,
	MenuPopupState,
	MenuRadioGroupState,
	MenuRadioItemState,
	MenuSubmenuTriggerState,
	MenuTriggerState,
} from "#lib/components/menu/menu-types.js";
import type { SeparatorState } from "#lib/components/separator/separator-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import { dispatch, scriptedClick } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuFilterDropdownMenu from "./fixtures/menu-filter-dropdown-menu.svelte";
import MenuFilterDropdownNested from "./fixtures/menu-filter-dropdown-nested.svelte";
import MenuFilterDropdownResults from "./fixtures/menu-filter-dropdown-results.svelte";
import MenuFilterListWrapper from "./fixtures/menu-filter-list-wrapper.svelte";
import MenuFilterPopupWrapper from "./fixtures/menu-filter-popup-wrapper.svelte";
import MenuFilterPositionerWrapper from "./fixtures/menu-filter-positioner-wrapper.svelte";
import MenuFilterRadioWrapper from "./fixtures/menu-filter-radio-wrapper.svelte";
import MenuFilterRootWrapper from "./fixtures/menu-filter-root-wrapper.svelte";
import MenuFilterSubmenuWrapper from "./fixtures/menu-filter-submenu-wrapper.svelte";
import MenuFilterTriggerWrapper from "./fixtures/menu-filter-trigger-wrapper.svelte";

/** The menu entry, where the server finds each part. */
const MENU = new URL("../../../src/components/menu/index.ts", import.meta.url).href;

type Wrapper = Component<ConformanceWrapperProps>;

const part = (component: unknown) => component as Component<Record<string, unknown>>;

/** Where the server finds the part `name` and the wrapper fixture `fixture`. */
function serverPart(name: string, fixture: string) {
	return {
		part: { url: MENU, name },
		wrapper: {
			url: new URL(`./fixtures/${fixture}.svelte`, import.meta.url).href,
			name: "default",
		},
	};
}

const openState = {
	attribute: "data-open",
	on: { open: true },
	off: { open: false },
	isOn: (state: { open: boolean }) => state.open,
};

const popupOpenState = {
	attribute: "data-popup-open",
	on: { open: true },
	off: { open: false },
	isOn: (state: { open: boolean }) => state.open,
};

/** `disabled` through the Root, which disables every item and filter control in it. */
const disabledState = {
	attribute: "data-disabled",
	on: { disabled: true },
	off: { disabled: false },
	isOn: (state: { disabled: boolean }) => state.disabled,
};

const checkedState = {
	attribute: "data-checked",
	on: { checked: true },
	off: { checked: false },
	isOn: (state: { checked: boolean }) => state.checked,
};

/** A popup or list that holds the harness's text, not items. */
const TEXT_CHILD = {
	"aria-required-children":
		"the harness renders the part with a text child, not menu items; menu.a11y.test.ts renders them",
};

/** A filterable popup whose wrapper renders no Menu.List for the input's `aria-controls` to name. */
const NO_LIST = {
	"aria-valid-attr-value":
		"the wrapper renders no Menu.List, so the input's `aria-controls` names an absent id",
};

/** Menu.Trigger in a filterable Root open for it from the first render, unless the state props say `open: false`. */
const triggerSetup: ConformanceSetup<MenuTriggerState> = {
	part: part(Menu.Trigger),
	wrapper: MenuFilterTriggerWrapper as Wrapper,
	props: { id: "conformance-trigger" },
	defaultTag: "button",
	state: popupOpenState,
	server: serverPart("Menu.Trigger", "menu-filter-trigger-wrapper"),
};

describeConformance("FilterableMenu.Trigger", () => triggerSetup);

/** Menu.Popup in a filterable Positioner, a Menu.Input beside it. */
const popupSetup: ConformanceSetup<MenuPopupState> = {
	part: part(Menu.Popup),
	wrapper: MenuFilterPositionerWrapper as Wrapper,
	defaultTag: "div",
	state: openState,
	clientOnly: true,
	axe: { disable: NO_LIST },
	server: serverPart("Menu.Popup", "menu-filter-positioner-wrapper"),
};

describeConformance("FilterableMenu.Popup", () => popupSetup);

/** Menu.Arrow in a filterable Popup after its Menu.Input. */
const arrowSetup: ConformanceSetup<MenuArrowState> = {
	part: part(Menu.Arrow),
	wrapper: MenuFilterPopupWrapper as Wrapper,
	defaultTag: "div",
	state: openState,
	clientOnly: true,
	axe: { disable: NO_LIST },
	server: serverPart("Menu.Arrow", "menu-filter-popup-wrapper"),
};

describeConformance("FilterableMenu.Arrow", () => arrowSetup);

/** Menu.Backdrop right in the filterable Root: in the Portal, the open popup and the modal menu's internal backdrop would cover it. */
const backdropSetup: ConformanceSetup<MenuBackdropState> = {
	part: part(Menu.Backdrop),
	wrapper: MenuFilterRootWrapper as Wrapper,
	defaultTag: "div",
	state: openState,
	server: serverPart("Menu.Backdrop", "menu-filter-root-wrapper"),
};

describeConformance("FilterableMenu.Backdrop", () => backdropSetup);

/** Menu.List in a filterable Popup. */
const listSetup: ConformanceSetup<MenuListState> = {
	part: part(Menu.List),
	wrapper: MenuFilterPopupWrapper as Wrapper,
	defaultTag: "div",
	clientOnly: true,
	axe: { disable: TEXT_CHILD },
	server: serverPart("Menu.List", "menu-filter-popup-wrapper"),
};

describeConformance("FilterableMenu.List", () => listSetup);

/** Menu.Item in a filterable menu's List, disabled through the Root by the state props. */
const itemSetup: ConformanceSetup<MenuItemState> = {
	part: part(Menu.Item),
	wrapper: MenuFilterListWrapper as Wrapper,
	renderProps: { nativeButton: true },
	defaultTag: "div",
	state: disabledState,
	clientOnly: true,
	server: serverPart("Menu.Item", "menu-filter-list-wrapper"),
};

describeConformance("FilterableMenu.Item", () => itemSetup);

/** Menu.LinkItem in a filterable menu's List. */
const linkItemSetup: ConformanceSetup<MenuLinkItemState> = {
	part: part(Menu.LinkItem),
	wrapper: MenuFilterListWrapper as Wrapper,
	props: { href: "#" },
	defaultTag: "a",
	clientOnly: true,
	server: serverPart("Menu.LinkItem", "menu-filter-list-wrapper"),
};

describeConformance("FilterableMenu.LinkItem", () => linkItemSetup);

/** Menu.CheckboxItem in a filterable menu's List, disabled through the Root by the state props. */
const checkboxItemSetup: ConformanceSetup<MenuCheckboxItemState> = {
	part: part(Menu.CheckboxItem),
	wrapper: MenuFilterListWrapper as Wrapper,
	renderProps: { nativeButton: true },
	defaultTag: "div",
	state: disabledState,
	clientOnly: true,
	server: serverPart("Menu.CheckboxItem", "menu-filter-list-wrapper"),
};

describeConformance("FilterableMenu.CheckboxItem", () => checkboxItemSetup);

/** Menu.RadioGroup in a filterable menu's List. Its own `disabled` can't be a state prop (the wrapper receives those), so the suite runs its stateless checks. */
const radioGroupSetup: ConformanceSetup<MenuRadioGroupState> = {
	part: part(Menu.RadioGroup),
	wrapper: MenuFilterListWrapper as Wrapper,
	defaultTag: "div",
	clientOnly: true,
	axe: { disable: TEXT_CHILD },
	server: serverPart("Menu.RadioGroup", "menu-filter-list-wrapper"),
};

describeConformance("FilterableMenu.RadioGroup", () => radioGroupSetup);

/** Menu.RadioItem (`value="0"`) in a RadioGroup holding "0" unless the state props say `checked: false`. */
const radioItemSetup: ConformanceSetup<MenuRadioItemState> = {
	part: part(Menu.RadioItem),
	wrapper: MenuFilterRadioWrapper as Wrapper,
	props: { value: "0" },
	renderProps: { nativeButton: true },
	defaultTag: "div",
	state: checkedState,
	clientOnly: true,
	server: serverPart("Menu.RadioItem", "menu-filter-radio-wrapper"),
};

describeConformance("FilterableMenu.RadioItem", () => radioItemSetup);

/** Menu.Group in a filterable menu's List. */
const groupSetup: ConformanceSetup<MenuGroupState> = {
	part: part(Menu.Group),
	wrapper: MenuFilterListWrapper as Wrapper,
	defaultTag: "div",
	clientOnly: true,
	axe: { disable: TEXT_CHILD },
	server: serverPart("Menu.Group", "menu-filter-list-wrapper"),
};

describeConformance("FilterableMenu.Group", () => groupSetup);

/** Menu.Separator in a filterable menu's List. */
const separatorSetup: ConformanceSetup<SeparatorState> = {
	part: part(Menu.Separator),
	wrapper: MenuFilterListWrapper as Wrapper,
	defaultTag: "div",
	clientOnly: true,
	server: serverPart("Menu.Separator", "menu-filter-list-wrapper"),
};

describeConformance("FilterableMenu.Separator", () => separatorSetup);

/** Menu.SubmenuTrigger in a filterable SubmenuRoot, open unless the state props say `open: false`. */
const submenuTriggerSetup: ConformanceSetup<MenuSubmenuTriggerState> = {
	part: part(Menu.SubmenuTrigger),
	wrapper: MenuFilterSubmenuWrapper as Wrapper,
	renderProps: { nativeButton: true },
	defaultTag: "div",
	state: popupOpenState,
	clientOnly: true,
	server: serverPart("Menu.SubmenuTrigger", "menu-filter-submenu-wrapper"),
};

describeConformance("FilterableMenu.SubmenuTrigger", () => submenuTriggerSetup);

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

describe("FilterDropdown.Root", () => {
	it("renders the expected markup and ARIA relationships", async () => {
		await render(MenuFilterDropdownMenu, { withTrigger: true });

		const popup = page.getByRole("dialog", { name: "Choose a country" }).element();
		const input = page.getByRole("searchbox", { name: "Filter countries" }).element();
		const list = page.getByRole("menu", { name: "Choose a country" }).element();

		expect(popup.tagName).toBe("DIV");
		expect(popup).toHaveAttribute("aria-labelledby", "host-trigger");
		expect(input.tagName).toBe("INPUT");
		expect(input).toHaveAttribute("id");
		expect(input).toHaveAttribute("type", "text");
		expect(input).toHaveAttribute("inputmode", "search");
		expect(input).not.toHaveAttribute("enterkeyhint");
		expect(input).toHaveAttribute("autocomplete", "off");
		expect(input).toHaveAttribute("spellcheck", "false");
		expect(input).toHaveAttribute("autocorrect", "off");
		expect(input).toHaveAttribute("autocapitalize", "none");
		expect(input).not.toHaveAttribute("role", "combobox");
		expect(input).not.toHaveAttribute("aria-expanded");
		expect(list).toHaveAttribute("id");
		expect(list).toHaveAttribute("tabindex", "-1");
		expect(input).toHaveAttribute("aria-controls", list.id);
		expect(input).not.toHaveAttribute("aria-activedescendant");
	});

	it("keeps focus on the input when the list or popup background is clicked", async () => {
		await render(MenuFilterDropdownMenu);

		const input = page.getByRole("searchbox", { name: "Filter countries" }).element();
		const list = page.getByRole("menu").element();

		await userEvent.click(input);
		// A scripted click, as the original's: the list has no items, so no height a real pointer
		// could press.
		scriptedClick(list);
		expect(input).toHaveFocus();

		await userEvent.click(page.getByTestId("popup").element());

		expect(input).toHaveFocus();
	});

	it("focuses the input when the pointer enters or the popup itself receives focus", async () => {
		await render(MenuFilterDropdownMenu, {
			items: ["Canada"],
			withOutside: true,
		});

		const input = page.getByRole("searchbox", { name: "Filter countries" }).element();
		const outside = page.getByRole("button", { name: "Outside" }).element();
		const popup = page.getByTestId("popup").element();

		outside.focus();
		await settle();
		await userEvent.hover(popup);
		expect(input).toHaveFocus();

		outside.focus();
		popup.focus();
		await settle();
		expect(input).toHaveFocus();
	});

	// WebKit: a hover is a motionless mousemove there, which list navigation ignores (the
	// `isStationaryWebKitPointer`), so the item never highlights.
	it.skipIf(server.browser === "webkit")(
		"does not focus a parent input when the pointer enters a portalled nested popup",
		async () => {
			await render(MenuFilterDropdownNested);

			const parentInput = page.getByRole("searchbox", { name: "Filter parent items" }).element();
			const childInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter child items" }).element(),
			);

			parentInput.focus();
			await settle();
			await userEvent.hover(page.getByTestId("child-popup").element());

			expect(childInput).toHaveFocus();
		},
	);

	it("does not focus a parent input when the pointer enters an inline nested popup", async () => {
		await render(MenuFilterDropdownNested, { inline: true });

		const parentInput = page.getByRole("searchbox", { name: "Filter parent items" }).element();
		const childInput = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter child items" }).element(),
		);
		expect(page.getByTestId("parent-popup").element()).toContainElement(
			page.getByTestId("child-popup").element(),
		);

		parentInput.focus();
		await settle();
		await userEvent.hover(page.getByTestId("child-popup").element());

		expect(childInput).toHaveFocus();
	});

	it("updates relationships when id props change", async () => {
		const view = await render(MenuFilterDropdownMenu, {
			inputLabel: "Filter actions",
			popupId: "first-popup",
			listId: "first-list",
		});
		const popup = page.getByRole("dialog").element();
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		const list = page.getByRole("menu").element();

		await view.rerender({ popupId: "second-popup", listId: "second-list" });

		expect(popup).toHaveAttribute("id", "second-popup");
		expect(input).toHaveAttribute("aria-controls", "second-list");
		expect(list).toHaveAttribute("id", "second-list");
	});

	it("releases id overrides when their props are removed", async () => {
		const view = await render(MenuFilterDropdownMenu, {
			inputLabel: "Filter actions",
			popupId: "custom-popup",
			listId: "custom-list",
		});
		const popup = page.getByRole("dialog").element();
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		const list = page.getByRole("menu").element();

		await view.rerender({ popupId: undefined, listId: undefined });

		await vi.waitFor(() => {
			expect(popup).not.toHaveAttribute("id", "custom-popup");
		});
		expect(list).not.toHaveAttribute("id", "custom-list");
		// Removing an explicit id must return the element to its generated one, not leave it dangling.
		expect(popup.id).not.toBe("");
		expect(input.getAttribute("aria-controls")).toBe(list.id);
	});

	describe("prop: filter with null", () => {
		it("clears a stale highlight when the item set changes", async () => {
			const view = await render(MenuFilterDropdownResults, {
				filter: null,
				items: ["A", "B", "C"],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			// `null` runs no match pass, but the query still has to change for the highlight to be
			// reconciled against the new results.
			(input as HTMLInputElement).value = "q";
			dispatch(input, "input");
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown][ArrowDown][ArrowDown]");

			await vi.waitFor(() => {
				expect(input).toHaveAttribute(
					"aria-activedescendant",
					page.getByRole("menuitem", { name: "C" }).element().id,
				);
			});

			// Results swap under the highlight. Leaving `activeIndex` alone would point the cursor at
			// whatever moved into that slot, and Enter would run an item the user never chose.
			await view.rerender({ items: ["X", "Y", "Z"] });

			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});
		});

		it("keeps autoHighlight seeding the first item", async () => {
			const view = await render(MenuFilterDropdownResults, {
				filter: null,
				autoHighlight: true,
				items: ["A", "B"],
			});
			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();

			// The consumer owns matching, so the rendered set never changes here. Seeding must still
			// follow the query.
			(input as HTMLInputElement).value = "q";
			dispatch(input, "input");

			await vi.waitFor(() => {
				expect(input).toHaveAttribute(
					"aria-activedescendant",
					page.getByRole("menuitem", { name: "A" }).element().id,
				);
			});

			// A query that matches nothing, then results returning, must seed again rather than leave
			// the list unhighlighted.
			await view.rerender({ items: [] });
			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			await view.rerender({ items: ["X", "Y"] });

			await vi.waitFor(() => {
				expect(input).toHaveAttribute(
					"aria-activedescendant",
					page.getByRole("menuitem", { name: "X" }).element().id,
				);
			});
		});
	});

	it("clears a stale highlight when items change with an empty query", async () => {
		const view = await render(MenuFilterDropdownResults, { items: ["A", "B"] });
		const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});

		await userEvent.keyboard("[ArrowDown][ArrowDown]");
		expect(input).toHaveAttribute(
			"aria-activedescendant",
			page.getByRole("menuitem", { name: "B" }).element().id,
		);

		await view.rerender({ items: ["B", "A"] });

		await vi.waitFor(() => {
			expect(input).not.toHaveAttribute("aria-activedescendant");
		});
	});
});
