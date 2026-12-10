// The part contract of every Toast part, each in the tree it needs: a Provider, a Viewport, a
// Root or a Positioner around it, or none for the Portal.
import type { Component } from "svelte";

import { Toast } from "#lib/components/toast/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import ToastExpandedWrapper from "./fixtures/toast-expanded-wrapper.svelte";
import ToastPositionerWrapper from "./fixtures/toast-positioner-wrapper.svelte";
import ToastProviderWrapper from "./fixtures/toast-provider-wrapper.svelte";
import ToastRootWrapper from "./fixtures/toast-root-wrapper.svelte";
import ToastViewportWrapper from "./fixtures/toast-viewport-wrapper.svelte";

/** The toast entry, where the server finds each part. */
const TOAST = new URL("../../../src/components/toast/index.ts", import.meta.url).href;

/** Where the server finds a wrapper fixture. */
const wrapperOn = (file: string) => ({
	url: new URL(`./fixtures/${file}`, import.meta.url).href,
	name: "default",
});

const toast: Toast.Root.ToastObject = { id: "test", title: "Toast title" };

/** A part inside a fixed toast's Root, in a Provider and Viewport. */
function inRoot<State>(
	name: string,
	part: unknown,
	defaultTag: string,
	axe?: ConformanceSetup<State>["axe"],
): ConformanceSetup<State> {
	return {
		part: part as Component<Record<string, unknown>>,
		wrapper: ToastRootWrapper as Component<ConformanceWrapperProps>,
		defaultTag,
		server: { part: { url: TOAST, name }, wrapper: wrapperOn("toast-root-wrapper.svelte") },
		axe,
	};
}

/** Only Toast.Title names the wrapper's Root (`aria-labelledby`); without it the dialog is unnamed. */
const untitled = {
	disable: { "aria-dialog-name": "the wrapper's Toast.Root renders no Toast.Title" },
};

const actionSetup = inRoot<Toast.Action.State>("Toast.Action", Toast.Action, "button", untitled);
describeConformance("Toast.Action", () => actionSetup);

/** Toast.Arrow in a fixed toast's Positioner, in a Provider. */
const arrowSetup: ConformanceSetup<Toast.Arrow.State> = {
	part: Toast.Arrow as Component<Record<string, unknown>>,
	wrapper: ToastPositionerWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: TOAST, name: "Toast.Arrow" },
		wrapper: wrapperOn("toast-positioner-wrapper.svelte"),
	},
};
describeConformance("Toast.Arrow", () => arrowSetup);

const closeSetup = inRoot<Toast.Close.State>("Toast.Close", Toast.Close, "button", untitled);
describeConformance("Toast.Close", () => closeSetup);

const contentSetup = inRoot<Toast.Content.State>("Toast.Content", Toast.Content, "div", untitled);
describeConformance("Toast.Content", () => contentSetup);

// The wrapper's toast carries a description, which the part shows in place of children.
const descriptionSetup = inRoot<Toast.Description.State>(
	"Toast.Description",
	Toast.Description,
	"p",
	untitled,
);
describeConformance("Toast.Description", () => descriptionSetup);

/** Toast.Portal on its own. It resolves its container after mount, so the server leaves it out. */
const portalSetup: ConformanceSetup<Toast.Portal.State> = {
	part: Toast.Portal as Component<Record<string, unknown>>,
	defaultTag: "div",
	server: { part: { url: TOAST, name: "Toast.Portal" } },
	clientOnly: true,
};
describeConformance("Toast.Portal", () => portalSetup);

/** Toast.Positioner for a fixed toast, in a Provider. */
const positionerSetup: ConformanceSetup<Toast.Positioner.State> = {
	part: Toast.Positioner as unknown as Component<Record<string, unknown>>,
	wrapper: ToastProviderWrapper as Component<ConformanceWrapperProps>,
	props: { toast },
	defaultTag: "div",
	server: {
		part: { url: TOAST, name: "Toast.Positioner" },
		wrapper: wrapperOn("toast-provider-wrapper.svelte"),
	},
};
describeConformance("Toast.Positioner", () => positionerSetup);

/**
 * Toast.Root as the suite sees it: in a Provider and Viewport. No prop of its own toggles a state
 * attribute (they follow the toast's transition, the viewport's hover and focus, and swipes).
 */
const rootSetup: ConformanceSetup<Toast.Root.State> = {
	part: Toast.Root as unknown as Component<Record<string, unknown>>,
	wrapper: ToastViewportWrapper as Component<ConformanceWrapperProps>,
	props: { toast },
	defaultTag: "div",
	server: {
		part: { url: TOAST, name: "Toast.Root" },
		wrapper: wrapperOn("toast-viewport-wrapper.svelte"),
	},
	axe: { props: { "aria-label": "Notification" } },
};
describeConformance("Toast.Root", () => rootSetup);

const titleSetup = inRoot<Toast.Title.State>("Toast.Title", Toast.Title, "h2");
describeConformance("Toast.Title", () => titleSetup);

/**
 * Toast.Viewport in a Provider. The state props set the provider's hover state, which expands the
 * viewport.
 */
const viewportSetup: ConformanceSetup<Toast.Viewport.State> = {
	part: Toast.Viewport as Component<Record<string, unknown>>,
	wrapper: ToastExpandedWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: TOAST, name: "Toast.Viewport" },
		wrapper: wrapperOn("toast-expanded-wrapper.svelte"),
	},
	state: {
		attribute: "data-expanded",
		on: { expanded: true },
		off: { expanded: false },
		isOn: (state) => state.expanded,
	},
};
describeConformance("Toast.Viewport", () => viewportSetup);
