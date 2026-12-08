// The shared suites PreviewCard runs: the part contract for each part, the popup suite, the
// detached-triggers suite, and the positioner and viewport suites.
import type { Component } from "svelte";

import { PreviewCard } from "#lib/components/preview-card/index.js";
import type {
	PreviewCardArrowState,
	PreviewCardBackdropState,
	PreviewCardPopupState,
	PreviewCardPortalState,
	PreviewCardPositionerState,
	PreviewCardRootChangeEventDetails,
	PreviewCardTriggerState,
	PreviewCardViewportState,
} from "#lib/components/preview-card/preview-card-types.js";

import { describeDetachedTriggersConformance } from "../../conformance/conformance-detached-triggers.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import { describePopupConformance } from "../../conformance/conformance-popup.js";
import { describePositionerConformance } from "../../conformance/conformance-positioner.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import { describeViewportConformance } from "../../conformance/conformance-viewport.js";
import PreviewCardDemo from "./fixtures/preview-card-demo.svelte";
import PreviewCardPopupWrapper from "./fixtures/preview-card-popup-wrapper.svelte";
import PreviewCardPortalWrapper from "./fixtures/preview-card-portal-wrapper.svelte";
import PreviewCardPositionerWrapper from "./fixtures/preview-card-positioner-wrapper.svelte";
import PreviewCardRootWrapper from "./fixtures/preview-card-root-wrapper.svelte";
import PreviewCardTriggerWrapper from "./fixtures/preview-card-trigger-wrapper.svelte";
import PreviewCardViewport from "./fixtures/preview-card-viewport.svelte";

/** The preview-card entry, where the server finds each part. */
const PREVIEW_CARD = new URL("../../../src/components/preview-card/index.ts", import.meta.url).href;

/** Where the server finds the wrapper fixture `file`. */
const wrapper = (file: string) => ({
	url: new URL(`./fixtures/${file}`, import.meta.url).href,
	name: "default",
});

/** The open state, set through the wrapper's Root, as a part shows it in `data-open`. */
const OPEN_STATE = {
	attribute: "data-open",
	on: { open: true },
	off: { open: false },
	isOn: (state: { open: boolean }) => state.open,
};

/**
 * PreviewCard.Trigger as the conformance suite sees it: in a Root whose `open` the state props set,
 * naming the trigger with `triggerId` so the server renders it open too. A click never opens a
 * card, so the suite has no own click handler to read back.
 */
const triggerSetup: ConformanceSetup<PreviewCardTriggerState> = {
	part: PreviewCard.Trigger as Component<Record<string, unknown>>,
	wrapper: PreviewCardTriggerWrapper as Component<ConformanceWrapperProps>,
	props: { id: "conformance-trigger" },
	defaultTag: "a",
	server: {
		part: { url: PREVIEW_CARD, name: "PreviewCard.Trigger" },
		wrapper: wrapper("preview-card-trigger-wrapper.svelte"),
	},
	state: { ...OPEN_STATE, attribute: "data-popup-open" },
};

describeConformance("PreviewCard.Trigger", () => triggerSetup);

/**
 * PreviewCard.Portal as the conformance suite sees it: kept mounted inside an open Root. It resolves
 * its container after mount, so the server leaves it out.
 */
const portalSetup: ConformanceSetup<PreviewCardPortalState> = {
	part: PreviewCard.Portal as Component<Record<string, unknown>>,
	wrapper: PreviewCardRootWrapper as Component<ConformanceWrapperProps>,
	props: { keepMounted: true },
	defaultTag: "div",
	server: {
		part: { url: PREVIEW_CARD, name: "PreviewCard.Portal" },
		wrapper: wrapper("preview-card-root-wrapper.svelte"),
	},
	clientOnly: true,
};

describeConformance("PreviewCard.Portal", () => portalSetup);

/**
 * PreviewCard.Positioner as the conformance suite sees it: in Root > Portal, kept mounted so the
 * closed positioner stays. The portal renders after mount only, so the server leaves it out.
 */
const positionerSetup: ConformanceSetup<PreviewCardPositionerState> = {
	part: PreviewCard.Positioner as Component<Record<string, unknown>>,
	wrapper: PreviewCardPortalWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: PREVIEW_CARD, name: "PreviewCard.Positioner" },
		wrapper: wrapper("preview-card-portal-wrapper.svelte"),
	},
	state: OPEN_STATE,
	clientOnly: true,
};

describeConformance("PreviewCard.Positioner", () => positionerSetup);

/**
 * PreviewCard.Backdrop as the conformance suite sees it: in a Root whose `open` the state props
 * set. It lets pointer input through by default; the suite's clicks need it to take them.
 */
const backdropSetup: ConformanceSetup<PreviewCardBackdropState> = {
	part: PreviewCard.Backdrop as Component<Record<string, unknown>>,
	wrapper: PreviewCardRootWrapper as Component<ConformanceWrapperProps>,
	props: { style: "pointer-events: auto" },
	defaultTag: "div",
	server: {
		part: { url: PREVIEW_CARD, name: "PreviewCard.Backdrop" },
		wrapper: wrapper("preview-card-root-wrapper.svelte"),
	},
	state: OPEN_STATE,
};

describeConformance("PreviewCard.Backdrop", () => backdropSetup);

/** PreviewCard.Popup as the conformance suite sees it: in Root > Portal > Positioner. */
const popupSetup: ConformanceSetup<PreviewCardPopupState> = {
	part: PreviewCard.Popup as Component<Record<string, unknown>>,
	wrapper: PreviewCardPositionerWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: PREVIEW_CARD, name: "PreviewCard.Popup" },
		wrapper: wrapper("preview-card-positioner-wrapper.svelte"),
	},
	state: OPEN_STATE,
	clientOnly: true,
};

describeConformance("PreviewCard.Popup", () => popupSetup);

/** PreviewCard.Arrow as the conformance suite sees it: in Root > Portal > Positioner > Popup. */
const arrowSetup: ConformanceSetup<PreviewCardArrowState> = {
	part: PreviewCard.Arrow as Component<Record<string, unknown>>,
	wrapper: PreviewCardPopupWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: PREVIEW_CARD, name: "PreviewCard.Arrow" },
		wrapper: wrapper("preview-card-popup-wrapper.svelte"),
	},
	state: OPEN_STATE,
	clientOnly: true,
};

describeConformance("PreviewCard.Arrow", () => arrowSetup);

/**
 * PreviewCard.Viewport as the conformance suite sees it: in Root > Portal > Positioner > Popup. Its
 * state (a trigger switch in progress) can't be set through props, so the suite runs its
 * stateless checks.
 */
const viewportSetup: ConformanceSetup<PreviewCardViewportState> = {
	part: PreviewCard.Viewport as Component<Record<string, unknown>>,
	wrapper: PreviewCardPopupWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: PREVIEW_CARD, name: "PreviewCard.Viewport" },
		wrapper: wrapper("preview-card-popup-wrapper.svelte"),
	},
	clientOnly: true,
};

describeConformance("PreviewCard.Viewport", () => viewportSetup);

describePopupConformance("PreviewCard", () => ({
	demo: PreviewCardDemo,
	// `open` goes to the demo's own `open` (bound to the Root), which a spread can't override.
	props: ({ root: { open, ...rootProps } = {}, trigger, portal, popup }) => ({
		trigger: "Link",
		open,
		rootProps,
		triggerProps: { href: "#", ...trigger },
		portalProps: portal,
		popupProps: popup,
	}),
	triggerAction: "hover",
}));

describeDetachedTriggersConformance("PreviewCard", () => ({
	createHandle: PreviewCard.createHandle,
	Root: PreviewCard.Root,
	Trigger: PreviewCard.Trigger,
	Portal: PreviewCard.Portal,
	Positioner: PreviewCard.Positioner,
	Popup: PreviewCard.Popup,
	Viewport: PreviewCard.Viewport,
	triggerProps: { href: "#", delay: 0, closeDelay: 0 },
	openInteractions: ["hover", "focus"],
	ariaExpanded: false,
	throwOnMissingTrigger: true,
}));

describePositionerConformance("PreviewCard", () => ({
	demo: PreviewCardDemo,
	// The Root refuses every change the suite doesn't make, so the press on the harness's "Toggle
	// Viewport" button leaves the preview-card open.
	props: ({ root, trigger, positioner, popup, viewport }) => ({
		open: root.open,
		rootProps: {
			onOpenChange: (next: boolean, details: PreviewCardRootChangeEventDetails) => {
				if (next !== root.open) {
					details.cancel();
				}
			},
		},
		// A link is inline: the suite's anchor size needs a box.
		triggerProps: {
			href: "#",
			style: `${trigger.style}; display: inline-block; vertical-align: top`,
		},
		positionerProps: positioner,
		popupProps: popup,
		viewportProps: viewport ? {} : undefined,
		content: "Popup",
	}),
	viewport: true,
	defaultCollisionAvoidance: "popup",
}));

describeViewportConformance("PreviewCard", () => ({
	demo: PreviewCardViewport,
	activate: "focus",
}));
