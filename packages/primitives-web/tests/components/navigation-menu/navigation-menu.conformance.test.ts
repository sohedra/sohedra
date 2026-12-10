// The part contract of every NavigationMenu part, each in the tree it needs; the wrappers open the
// menu on one item and keep the Portal mounted. Content is not run: it renders only in a Viewport.
import type { Component } from "svelte";

import { NavigationMenu } from "#lib/components/navigation-menu/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import NavigationMenuItemWrapper from "./fixtures/navigation-menu-item-wrapper.svelte";
import NavigationMenuListWrapper from "./fixtures/navigation-menu-list-wrapper.svelte";
import NavigationMenuPortalWrapper from "./fixtures/navigation-menu-portal-wrapper.svelte";
import NavigationMenuPositionerWrapper from "./fixtures/navigation-menu-positioner-wrapper.svelte";
import NavigationMenuRootWrapper from "./fixtures/navigation-menu-root-wrapper.svelte";

type Setup = ConformanceSetup<{ open?: boolean }>;

/** The navigation-menu entry, where the server finds each part. */
const NAVIGATION_MENU = new URL("../../../src/components/navigation-menu/index.ts", import.meta.url)
	.href;

/** Where the server finds a wrapper fixture. */
const wrapperOn = (file: string) => ({
	url: new URL(`./fixtures/${file}`, import.meta.url).href,
	name: "default",
});

const part = (component: unknown) => component as Component<Record<string, unknown>>;
const wrapper = (component: unknown) => component as Component<ConformanceWrapperProps>;

/** A part whose element carries `attribute` while the menu is open. */
const openState = (attribute: string): NonNullable<Setup["state"]> => ({
	attribute,
	on: { open: true },
	off: { open: false },
	isOn: (state) => state.open === true,
});

/** `name` placed by `wrapperFile`, on the server too. */
function placed(name: string, wrapped: unknown, wrapperFile: string) {
	return {
		wrapper: wrapper(wrapped),
		server: {
			part: { url: NAVIGATION_MENU, name: `NavigationMenu.${name}` },
			wrapper: wrapperOn(wrapperFile),
		},
	};
}

const rootSetup: Setup = {
	part: part(NavigationMenu.Root),
	defaultTag: "nav",
	state: {
		attribute: "data-open",
		on: { value: "open" },
		off: { value: null },
		isOn: (state) => state.open === true,
	},
	server: { part: { url: NAVIGATION_MENU, name: "NavigationMenu.Root" } },
};
describeConformance("NavigationMenu.Root", () => rootSetup);

const listSetup: Setup = {
	part: part(NavigationMenu.List),
	...placed("List", NavigationMenuRootWrapper, "navigation-menu-root-wrapper.svelte"),
	defaultTag: "ul",
	state: openState("data-open"),
	axe: {
		disable: {
			list: "the harness renders the list with a text child, not items; navigation-menu.a11y.test renders them",
		},
	},
};
describeConformance("NavigationMenu.List", () => listSetup);

const itemSetup: Setup = {
	part: part(NavigationMenu.Item),
	...placed("Item", NavigationMenuListWrapper, "navigation-menu-list-wrapper.svelte"),
	defaultTag: "li",
};
describeConformance("NavigationMenu.Item", () => itemSetup);

const triggerSetup: Setup = {
	part: part(NavigationMenu.Trigger),
	...placed("Trigger", NavigationMenuItemWrapper, "navigation-menu-item-wrapper.svelte"),
	defaultTag: "button",
	state: openState("data-popup-open"),
};
describeConformance("NavigationMenu.Trigger", () => triggerSetup);

// `active` is the Link's own prop, which a wrapper can't hold: its state is left to the Link tests.
const linkSetup: Setup = {
	part: part(NavigationMenu.Link),
	...placed("Link", NavigationMenuItemWrapper, "navigation-menu-item-wrapper.svelte"),
	props: { href: "#conformance" },
	defaultTag: "a",
};
describeConformance("NavigationMenu.Link", () => linkSetup);

const iconSetup: Setup = {
	part: part(NavigationMenu.Icon),
	...placed("Icon", NavigationMenuItemWrapper, "navigation-menu-item-wrapper.svelte"),
	defaultTag: "span",
	state: openState("data-popup-open"),
};
describeConformance("NavigationMenu.Icon", () => iconSetup);

const viewportSetup: Setup = {
	part: part(NavigationMenu.Viewport),
	...placed("Viewport", NavigationMenuRootWrapper, "navigation-menu-root-wrapper.svelte"),
	defaultTag: "div",
};
describeConformance("NavigationMenu.Viewport", () => viewportSetup);

const backdropSetup: Setup = {
	part: part(NavigationMenu.Backdrop),
	...placed("Backdrop", NavigationMenuRootWrapper, "navigation-menu-root-wrapper.svelte"),
	defaultTag: "div",
	state: openState("data-open"),
};
describeConformance("NavigationMenu.Backdrop", () => backdropSetup);

/** NavigationMenu.Portal on its own. It resolves its container after mount, so the server leaves it out. */
const portalSetup: Setup = {
	part: part(NavigationMenu.Portal),
	...placed("Portal", NavigationMenuRootWrapper, "navigation-menu-root-wrapper.svelte"),
	props: { keepMounted: true },
	defaultTag: "div",
	clientOnly: true,
};
describeConformance("NavigationMenu.Portal", () => portalSetup);

const positionerSetup: Setup = {
	part: part(NavigationMenu.Positioner),
	...placed("Positioner", NavigationMenuPortalWrapper, "navigation-menu-portal-wrapper.svelte"),
	defaultTag: "div",
	state: openState("data-open"),
	clientOnly: true,
};
describeConformance("NavigationMenu.Positioner", () => positionerSetup);

const popupSetup: Setup = {
	part: part(NavigationMenu.Popup),
	...placed("Popup", NavigationMenuPositionerWrapper, "navigation-menu-positioner-wrapper.svelte"),
	defaultTag: "nav",
	state: openState("data-open"),
	clientOnly: true,
	axe: {
		disable: {
			"landmark-unique":
				"the harness renders the Root's and the Popup's `nav` unnamed; a page names them (navigation-menu.a11y.test)",
		},
	},
};
describeConformance("NavigationMenu.Popup", () => popupSetup);

const arrowSetup: Setup = {
	part: part(NavigationMenu.Arrow),
	...placed("Arrow", NavigationMenuPositionerWrapper, "navigation-menu-positioner-wrapper.svelte"),
	defaultTag: "div",
	state: openState("data-open"),
	clientOnly: true,
};
describeConformance("NavigationMenu.Arrow", () => arrowSetup);
