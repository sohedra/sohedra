// The part contract of ContextMenu.Trigger, the one part ContextMenu adds to Menu's (whose suites
// menu.conformance.test.ts runs).

import type { Component } from "svelte";

import type { ContextMenuTriggerState } from "#lib/components/context-menu/context-menu-types.js";
import { ContextMenu } from "#lib/components/context-menu/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import ContextMenuRootWrapper from "./fixtures/context-menu-root-wrapper.svelte";

/** ContextMenu.Trigger in a Root whose `open` the state props set. */
const triggerSetup: ConformanceSetup<ContextMenuTriggerState> = {
	part: ContextMenu.Trigger as Component<Record<string, unknown>>,
	wrapper: ContextMenuRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: {
			url: new URL("../../../src/components/context-menu/index.ts", import.meta.url).href,
			name: "ContextMenu.Trigger",
		},
		wrapper: {
			url: new URL("./fixtures/context-menu-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-popup-open",
		on: { open: true },
		off: { open: false },
		isOn: (state) => state.open,
	},
};

describeConformance("ContextMenu.Trigger", () => triggerSetup);
