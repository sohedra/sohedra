// The shared suites Tooltip runs: the part contract for each part, the popup suite, the
// detached-triggers suite, and the positioner and viewport suites.
import type { Component } from "svelte";

import { Tooltip } from "#lib/components/tooltip/index.js";
import type {
	TooltipArrowState,
	TooltipPopupState,
	TooltipPortalState,
	TooltipPositionerState,
	TooltipRootChangeEventDetails,
	TooltipTriggerState,
	TooltipViewportState,
} from "#lib/components/tooltip/tooltip-types.js";

import { describeDetachedTriggersConformance } from "../../conformance/conformance-detached-triggers.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import { describePopupConformance } from "../../conformance/conformance-popup.js";
import { describePositionerConformance } from "../../conformance/conformance-positioner.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import { describeViewportConformance } from "../../conformance/conformance-viewport.js";
import TooltipDemo from "./fixtures/tooltip-demo.svelte";
import TooltipPopupWrapper from "./fixtures/tooltip-popup-wrapper.svelte";
import TooltipPortalWrapper from "./fixtures/tooltip-portal-wrapper.svelte";
import TooltipPositionerWrapper from "./fixtures/tooltip-positioner-wrapper.svelte";
import TooltipRootWrapper from "./fixtures/tooltip-root-wrapper.svelte";
import TooltipTriggerWrapper from "./fixtures/tooltip-trigger-wrapper.svelte";
import TooltipViewport from "./fixtures/tooltip-viewport.svelte";

/** The tooltip entry, where the server finds each part. */
const TOOLTIP = new URL("../../../src/components/tooltip/index.ts", import.meta.url).href;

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
 * Tooltip.Trigger as the conformance suite sees it: in a Root whose `open` the state props set,
 * naming the trigger with `triggerId` so the server renders it open too. A click never opens a
 * tooltip, so the suite has no own click handler to read back.
 */
const triggerSetup: ConformanceSetup<TooltipTriggerState> = {
	part: Tooltip.Trigger as Component<Record<string, unknown>>,
	wrapper: TooltipTriggerWrapper as Component<ConformanceWrapperProps>,
	props: { id: "conformance-trigger" },
	defaultTag: "button",
	server: {
		part: { url: TOOLTIP, name: "Tooltip.Trigger" },
		wrapper: wrapper("tooltip-trigger-wrapper.svelte"),
	},
	state: { ...OPEN_STATE, attribute: "data-popup-open" },
};

describeConformance("Tooltip.Trigger", () => triggerSetup);

/**
 * Tooltip.Portal as the conformance suite sees it: kept mounted inside an open Root. It resolves
 * its container after mount, so the server leaves it out.
 */
const portalSetup: ConformanceSetup<TooltipPortalState> = {
	part: Tooltip.Portal as Component<Record<string, unknown>>,
	wrapper: TooltipRootWrapper as Component<ConformanceWrapperProps>,
	props: { keepMounted: true },
	defaultTag: "div",
	server: {
		part: { url: TOOLTIP, name: "Tooltip.Portal" },
		wrapper: wrapper("tooltip-root-wrapper.svelte"),
	},
	clientOnly: true,
};

describeConformance("Tooltip.Portal", () => portalSetup);

/**
 * Tooltip.Positioner as the conformance suite sees it: in Root > Portal, kept mounted so the
 * closed positioner stays. The portal renders after mount only, so the server leaves it out.
 */
const positionerSetup: ConformanceSetup<TooltipPositionerState> = {
	part: Tooltip.Positioner as Component<Record<string, unknown>>,
	wrapper: TooltipPortalWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: TOOLTIP, name: "Tooltip.Positioner" },
		wrapper: wrapper("tooltip-portal-wrapper.svelte"),
	},
	state: OPEN_STATE,
	clientOnly: true,
};

describeConformance("Tooltip.Positioner", () => positionerSetup);

/** Tooltip.Popup as the conformance suite sees it: in Root > Portal > Positioner. */
const popupSetup: ConformanceSetup<TooltipPopupState> = {
	part: Tooltip.Popup as Component<Record<string, unknown>>,
	wrapper: TooltipPositionerWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: TOOLTIP, name: "Tooltip.Popup" },
		wrapper: wrapper("tooltip-positioner-wrapper.svelte"),
	},
	state: OPEN_STATE,
	clientOnly: true,
};

describeConformance("Tooltip.Popup", () => popupSetup);

/** Tooltip.Arrow as the conformance suite sees it: in Root > Portal > Positioner > Popup. */
const arrowSetup: ConformanceSetup<TooltipArrowState> = {
	part: Tooltip.Arrow as Component<Record<string, unknown>>,
	wrapper: TooltipPopupWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: TOOLTIP, name: "Tooltip.Arrow" },
		wrapper: wrapper("tooltip-popup-wrapper.svelte"),
	},
	state: OPEN_STATE,
	clientOnly: true,
};

describeConformance("Tooltip.Arrow", () => arrowSetup);

/**
 * Tooltip.Viewport as the conformance suite sees it: in Root > Portal > Positioner > Popup. Its
 * state (a trigger switch in progress) can't be set through props, so the suite runs its
 * stateless checks.
 */
const viewportSetup: ConformanceSetup<TooltipViewportState> = {
	part: Tooltip.Viewport as Component<Record<string, unknown>>,
	wrapper: TooltipPopupWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: TOOLTIP, name: "Tooltip.Viewport" },
		wrapper: wrapper("tooltip-popup-wrapper.svelte"),
	},
	clientOnly: true,
};

describeConformance("Tooltip.Viewport", () => viewportSetup);

describePopupConformance("Tooltip", () => ({
	demo: TooltipDemo,
	// `open` goes to the demo's own `open` (bound to the Root), which a spread can't override.
	props: ({ root: { open, ...rootProps } = {}, trigger, portal, popup }) => ({
		trigger: "Open menu",
		open,
		rootProps,
		triggerProps: trigger,
		portalProps: portal,
		popupProps: popup,
	}),
	triggerAction: "hover",
}));

describeDetachedTriggersConformance("Tooltip", () => ({
	createHandle: Tooltip.createHandle,
	Root: Tooltip.Root,
	Trigger: Tooltip.Trigger,
	Portal: Tooltip.Portal,
	Positioner: Tooltip.Positioner,
	Popup: Tooltip.Popup,
	Viewport: Tooltip.Viewport,
	triggerProps: { delay: 0 },
	openInteractions: ["hover", "focus"],
	ariaExpanded: false,
	throwOnMissingTrigger: true,
}));

describePositionerConformance("Tooltip", () => ({
	demo: TooltipDemo,
	// The Root refuses every change the suite doesn't make, so the press on the harness's "Toggle
	// Viewport" button leaves the tooltip open.
	props: ({ root, trigger, positioner, popup, viewport }) => ({
		open: root.open,
		rootProps: {
			onOpenChange: (next: boolean, details: TooltipRootChangeEventDetails) => {
				if (next !== root.open) {
					details.cancel();
				}
			},
		},
		triggerProps: trigger,
		positionerProps: positioner,
		popupProps: popup,
		viewportProps: viewport ? {} : undefined,
		content: "Popup",
	}),
	viewport: true,
	defaultSide: "top",
	defaultCollisionAvoidance: "popup",
}));

describeViewportConformance("Tooltip", () => ({ demo: TooltipViewport, activate: "focus" }));
