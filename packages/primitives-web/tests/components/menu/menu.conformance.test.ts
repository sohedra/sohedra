// The shared suites Menu runs: the part contract of each part with behavior of its own, and the
// popup, list, positioner, viewport, detached-triggers and filterable-popup suites.

import type { Component } from "svelte";

import { Menu } from "#lib/components/menu/index.js";
import type {
	MenuBackdropState,
	MenuCheckboxItemIndicatorState,
	MenuCheckboxItemState,
	MenuClearState,
	MenuEmptyState,
	MenuGroupLabelState,
	MenuGroupState,
	MenuInputState,
	MenuItemState,
	MenuLinkItemState,
	MenuListState,
	MenuPopupState,
	MenuPositionerState,
	MenuRadioGroupState,
	MenuRadioItemIndicatorState,
	MenuRadioItemState,
	MenuRootChangeEventDetails,
	MenuSubmenuTriggerState,
	MenuTriggerState,
	MenuViewportState,
} from "#lib/components/menu/menu-types.js";

import { describeDetachedTriggersConformance } from "../../conformance/conformance-detached-triggers.js";
import { describeFilterablePopupConformance } from "../../conformance/conformance-filterable-popup.js";
import { describeListConformance } from "../../conformance/conformance-list.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import { describePopupConformance } from "../../conformance/conformance-popup.js";
import { describePositionerConformance } from "../../conformance/conformance-positioner.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import { describeViewportConformance } from "../../conformance/conformance-viewport.js";
import MenuCheckboxItemWrapper from "./fixtures/menu-checkbox-item-wrapper.svelte";
import MenuDemo from "./fixtures/menu-demo.svelte";
import MenuFilterClearWrapper from "./fixtures/menu-filter-clear-wrapper.svelte";
import MenuFilterInputWrapper from "./fixtures/menu-filter-input-wrapper.svelte";
import MenuFilterPopupWrapper from "./fixtures/menu-filter-popup-wrapper.svelte";
import MenuGroupWrapper from "./fixtures/menu-group-wrapper.svelte";
import MenuPopupWrapper from "./fixtures/menu-popup-wrapper.svelte";
import MenuPortalWrapper from "./fixtures/menu-portal-wrapper.svelte";
import MenuPositionerWrapper from "./fixtures/menu-positioner-wrapper.svelte";
import MenuRadioGroupWrapper from "./fixtures/menu-radio-group-wrapper.svelte";
import MenuRadioItemWrapper from "./fixtures/menu-radio-item-wrapper.svelte";
import MenuRootWrapper from "./fixtures/menu-root-wrapper.svelte";
import MenuSubmenuWrapper from "./fixtures/menu-submenu-wrapper.svelte";
import MenuTriggerWrapper from "./fixtures/menu-trigger-wrapper.svelte";
import MenuViewportWrapper from "./fixtures/menu-viewport-wrapper.svelte";
import MenuViewport from "./fixtures/menu-viewport.svelte";

/** The menu entry, where the server finds each part. */
const MENU = new URL("../../../src/components/menu/index.ts", import.meta.url).href;

type Wrapper = Component<ConformanceWrapperProps>;
const part = (component: unknown) => component as Component<Record<string, unknown>>;

/** Where the server finds the part `name` and the wrapper fixture `fixture`. */
function server(name: string, fixture: string) {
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

/** `disabled` through the Root, which disables every item in it. */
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

/** An item rendered without the menu it belongs in, as a wrapper right in the Root leaves it. */
const ITEM_ALONE = {
	"aria-required-parent":
		"the wrapper renders the item right in Menu.Root, without a menu around it; menu.a11y.test.ts renders items in an open menu",
};

/** A menu whose popup or list holds the harness's text, not items. */
const TEXT_CHILD = {
	"aria-required-children":
		"the harness renders the part with a text child, not menu items; menu.a11y.test.ts renders them",
};

/** A filterable popup whose wrapper renders no Menu.List for the input's `aria-controls` to name. */
const NO_LIST = {
	"aria-valid-attr-value":
		"the wrapper renders no Menu.List, so the input's `aria-controls` names an absent id",
};

/**
 * Menu.Trigger in a Root open for it from the first render (also on the server), unless the state
 * props say `open: false`. No `readOwnClick`: a mouse press opens the menu on `mousedown`.
 */
const triggerSetup: ConformanceSetup<MenuTriggerState> = {
	part: part(Menu.Trigger),
	wrapper: MenuTriggerWrapper as Wrapper,
	props: { id: "conformance-trigger" },
	defaultTag: "button",
	server: server("Menu.Trigger", "menu-trigger-wrapper"),
	state: popupOpenState,
};

describeConformance("Menu.Trigger", () => triggerSetup);

/** Menu.Backdrop right in a Root whose `open` the state props set. */
const backdropSetup: ConformanceSetup<MenuBackdropState> = {
	part: part(Menu.Backdrop),
	wrapper: MenuRootWrapper as Wrapper,
	defaultTag: "div",
	server: server("Menu.Backdrop", "menu-root-wrapper"),
	state: openState,
};

describeConformance("Menu.Backdrop", () => backdropSetup);

/** Menu.Positioner in Root > kept-mounted Portal; the Portal renders after mount only. */
const positionerSetup: ConformanceSetup<MenuPositionerState> = {
	part: part(Menu.Positioner),
	wrapper: MenuPortalWrapper as Wrapper,
	defaultTag: "div",
	server: server("Menu.Positioner", "menu-portal-wrapper"),
	state: openState,
	clientOnly: true,
};

describeConformance("Menu.Positioner", () => positionerSetup);

/** Menu.Popup in Root > Portal > Positioner. */
const popupSetup: ConformanceSetup<MenuPopupState> = {
	part: part(Menu.Popup),
	wrapper: MenuPositionerWrapper as Wrapper,
	defaultTag: "div",
	server: server("Menu.Popup", "menu-positioner-wrapper"),
	state: openState,
	clientOnly: true,
	axe: { disable: TEXT_CHILD },
};

describeConformance("Menu.Popup", () => popupSetup);

/**
 * Menu.Viewport in a Popup beside a Trigger the Root is open for. Its state (a trigger switch in
 * progress) can't be set through props, so the suite runs its stateless checks.
 */
const viewportSetup: ConformanceSetup<MenuViewportState> = {
	part: part(Menu.Viewport),
	wrapper: MenuViewportWrapper as Wrapper,
	defaultTag: "div",
	server: server("Menu.Viewport", "menu-viewport-wrapper"),
	clientOnly: true,
	axe: { disable: TEXT_CHILD },
};

describeConformance("Menu.Viewport", () => viewportSetup);

/** Menu.List in Root > Portal > Positioner > Popup. */
const listSetup: ConformanceSetup<MenuListState> = {
	part: part(Menu.List),
	wrapper: MenuPopupWrapper as Wrapper,
	defaultTag: "div",
	server: server("Menu.List", "menu-popup-wrapper"),
	clientOnly: true,
	axe: { disable: TEXT_CHILD },
};

describeConformance("Menu.List", () => listSetup);

/** Menu.Item right in an open Root, disabled through it by the state props. */
const itemSetup: ConformanceSetup<MenuItemState> = {
	part: part(Menu.Item),
	wrapper: MenuRootWrapper as Wrapper,
	renderProps: { nativeButton: true },
	defaultTag: "div",
	server: server("Menu.Item", "menu-root-wrapper"),
	state: disabledState,
	axe: { disable: ITEM_ALONE },
};

describeConformance("Menu.Item", () => itemSetup);

/** Menu.LinkItem right in an open Root. Its only state is `highlighted`, which follows focus. */
const linkItemSetup: ConformanceSetup<MenuLinkItemState> = {
	part: part(Menu.LinkItem),
	wrapper: MenuRootWrapper as Wrapper,
	defaultTag: "a",
	server: server("Menu.LinkItem", "menu-root-wrapper"),
	axe: { disable: ITEM_ALONE },
};

describeConformance("Menu.LinkItem", () => linkItemSetup);

/**
 * Menu.CheckboxItem right in an open Root. Its own `checked` can't be a state prop (the wrapper
 * receives those), so the suite toggles `disabled` through the Root.
 */
const checkboxItemSetup: ConformanceSetup<MenuCheckboxItemState> = {
	part: part(Menu.CheckboxItem),
	wrapper: MenuRootWrapper as Wrapper,
	renderProps: { nativeButton: true },
	defaultTag: "div",
	server: server("Menu.CheckboxItem", "menu-root-wrapper"),
	state: disabledState,
	axe: { disable: ITEM_ALONE },
};

describeConformance("Menu.CheckboxItem", () => checkboxItemSetup);

/** Menu.CheckboxItemIndicator, kept mounted, in a CheckboxItem the state props check. */
const checkboxItemIndicatorSetup: ConformanceSetup<MenuCheckboxItemIndicatorState> = {
	part: part(Menu.CheckboxItemIndicator),
	wrapper: MenuCheckboxItemWrapper as Wrapper,
	props: { keepMounted: true },
	defaultTag: "span",
	server: server("Menu.CheckboxItemIndicator", "menu-checkbox-item-wrapper"),
	state: checkedState,
	clientOnly: true,
	axe: {
		disable: {
			"aria-toggle-field-name": "the wrapper's item holds only the indicator, no label text",
		},
	},
};

describeConformance("Menu.CheckboxItemIndicator", () => checkboxItemIndicatorSetup);

/** Menu.RadioGroup on its own, disabled by the state props. */
const radioGroupSetup: ConformanceSetup<MenuRadioGroupState> = {
	part: part(Menu.RadioGroup),
	defaultTag: "div",
	server: { part: { url: MENU, name: "Menu.RadioGroup" } },
	state: disabledState,
};

describeConformance("Menu.RadioGroup", () => radioGroupSetup);

/** Menu.RadioItem (`value="0"`) in a RadioGroup holding "0" unless the state props say otherwise. */
const radioItemSetup: ConformanceSetup<MenuRadioItemState> = {
	part: part(Menu.RadioItem),
	wrapper: MenuRadioGroupWrapper as Wrapper,
	props: { value: "0" },
	renderProps: { nativeButton: true },
	defaultTag: "div",
	server: server("Menu.RadioItem", "menu-radio-group-wrapper"),
	state: checkedState,
	axe: { disable: ITEM_ALONE },
};

describeConformance("Menu.RadioItem", () => radioItemSetup);

/** Menu.RadioItemIndicator, kept mounted, in a RadioItem the state props check. */
const radioItemIndicatorSetup: ConformanceSetup<MenuRadioItemIndicatorState> = {
	part: part(Menu.RadioItemIndicator),
	wrapper: MenuRadioItemWrapper as Wrapper,
	props: { keepMounted: true },
	defaultTag: "span",
	server: server("Menu.RadioItemIndicator", "menu-radio-item-wrapper"),
	state: checkedState,
	clientOnly: true,
	axe: {
		disable: {
			"aria-toggle-field-name": "the wrapper's item holds only the indicator, no label text",
		},
	},
};

describeConformance("Menu.RadioItemIndicator", () => radioItemIndicatorSetup);

/** Menu.Group on its own. */
const groupSetup: ConformanceSetup<MenuGroupState> = {
	part: part(Menu.Group),
	defaultTag: "div",
	server: { part: { url: MENU, name: "Menu.Group" } },
};

describeConformance("Menu.Group", () => groupSetup);

/** Menu.GroupLabel in a Menu.Group. */
const groupLabelSetup: ConformanceSetup<MenuGroupLabelState> = {
	part: part(Menu.GroupLabel),
	wrapper: MenuGroupWrapper as Wrapper,
	defaultTag: "div",
	server: server("Menu.GroupLabel", "menu-group-wrapper"),
};

describeConformance("Menu.GroupLabel", () => groupLabelSetup);

/**
 * Menu.SubmenuTrigger in an open menu's SubmenuRoot, open unless the state props say otherwise.
 * No `readOwnClick`: with `openOnHover`, a mouse press doesn't toggle the submenu.
 */
const submenuTriggerSetup: ConformanceSetup<MenuSubmenuTriggerState> = {
	part: part(Menu.SubmenuTrigger),
	wrapper: MenuSubmenuWrapper as Wrapper,
	renderProps: { nativeButton: true },
	defaultTag: "div",
	server: server("Menu.SubmenuTrigger", "menu-submenu-wrapper"),
	state: popupOpenState,
	clientOnly: true,
};

describeConformance("Menu.SubmenuTrigger", () => submenuTriggerSetup);

/** Menu.Input alone in a filterable Popup. Its `highlighted` state follows focus, not props. */
const inputSetup: ConformanceSetup<MenuInputState> = {
	part: part(Menu.Input),
	wrapper: MenuFilterInputWrapper as Wrapper,
	defaultTag: "input",
	server: server("Menu.Input", "menu-filter-input-wrapper"),
	childless: true,
	clientOnly: true,
	axe: { props: { "aria-label": "Filter" }, disable: NO_LIST },
};

describeConformance("Menu.Input", () => inputSetup);

/** Menu.Clear in a filterable Popup whose query isn't empty, so it renders. */
const clearSetup: ConformanceSetup<MenuClearState> = {
	part: part(Menu.Clear),
	wrapper: MenuFilterClearWrapper as Wrapper,
	defaultTag: "button",
	server: server("Menu.Clear", "menu-filter-clear-wrapper"),
	state: disabledState,
	clientOnly: true,
	axe: { disable: NO_LIST },
};

describeConformance("Menu.Clear", () => clearSetup);

/** Menu.Empty in a filterable Popup with no items, so it shows. */
const emptySetup: ConformanceSetup<MenuEmptyState> = {
	part: part(Menu.Empty),
	wrapper: MenuFilterPopupWrapper as Wrapper,
	defaultTag: "div",
	server: server("Menu.Empty", "menu-filter-popup-wrapper"),
	clientOnly: true,
	axe: { disable: NO_LIST },
};

describeConformance("Menu.Empty", () => emptySetup);

describePopupConformance("Menu", () => ({
	demo: MenuDemo,
	// `open` goes to the demo's own `open` (bound to the Root), which a spread can't override.
	props: ({ root: { open, ...rootProps } = {}, trigger, portal, popup }) => ({
		open,
		rootProps,
		triggerProps: trigger,
		portalProps: portal,
		popupProps: popup,
	}),
	triggerAction: "click",
	popupRole: "menu",
}));

describeListConformance("Menu", () => ({
	demo: MenuDemo,
	// The List scrolls the items, so the suite sets its geometry.
	props: ({ root, items, disabledItems, onItemClick, listStyle, itemStyle }) => ({
		rootProps: root ?? {},
		listProps: { style: listStyle },
		itemProps: { style: itemStyle, onclick: onItemClick },
		items: items.map((label) => ({
			label,
			props: disabledItems.includes(label) ? { disabled: true } : undefined,
			// The original's items hold their label in a `<span>`.
			wrapped: true,
		})),
	}),
	itemRole: "menuitem",
	outside: "Outside",
	selectable: false,
	restingFocus: "popup",
	modal: true,
	listEnd: "wrap",
}));

describePositionerConformance("Menu", () => ({
	demo: MenuDemo,
	// The Root refuses every change the suite doesn't make, so the press on the harness's "Toggle
	// Viewport" button leaves the menu open.
	props: ({ root, trigger, positioner, popup, viewport }) => ({
		open: root.open,
		rootProps: {
			onOpenChange: (next: boolean, details: MenuRootChangeEventDetails) => {
				if (next !== root.open) {
					details.cancel();
				}
			},
		},
		triggerProps: trigger,
		positionerProps: positioner,
		popupProps: popup,
		viewportProps: viewport ? {} : undefined,
		items: [{ label: "Popup" }],
	}),
	axe: {
		disable: {
			"aria-required-children": "the fixture's menu holds one item, sized by the suite",
		},
	},
	viewport: true,
}));

describeViewportConformance("Menu", () => ({
	demo: MenuViewport,
	activate: "click",
	// The original's scripted clicks reach the other triggers under the modal menu's backdrop.
	coveredTriggers: true,
}));

describeDetachedTriggersConformance("Menu", () => ({
	createHandle: Menu.createHandle,
	Root: Menu.Root,
	Trigger: Menu.Trigger,
	Portal: Menu.Portal,
	Positioner: Menu.Positioner,
	Popup: Menu.Popup,
	Viewport: Menu.Viewport,
	openInteractions: ["click"],
	ariaExpanded: true,
	throwOnMissingTrigger: true,
	// The original's scripted clicks reach the other triggers under the modal menu's backdrop.
	coveredTriggers: true,
}));

describeFilterablePopupConformance("Menu", () => ({
	demo: MenuDemo,
	// The suite's letters, an input named "Filter", and no Clear or Empty beside it.
	props: ({
		root,
		open,
		openFixed,
		provider,
		popup,
		list,
		renderedLabel,
		onInputFocus,
		onAlphaClick,
		form,
		onSubmit,
	}) => ({
		open,
		openFixed,
		rootProps: root ?? {},
		providerProps: provider ?? {},
		popupProps: popup ?? {},
		listProps: list ?? {},
		renderedLabel,
		inputProps: { "aria-label": "Filter", onfocus: onInputFocus },
		items: [
			{ label: "Alpha", props: { onclick: onAlphaClick } },
			{ label: "Beta" },
			{ label: "Gamma" },
		],
		form,
		onsubmit: onSubmit,
	}),
	itemRole: "menuitem",
}));
