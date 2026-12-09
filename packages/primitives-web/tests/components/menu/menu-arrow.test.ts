// Menu.Arrow: its part contract (its only behavior), in an open menu's Popup whose `open` the
// state props set; the Portal renders after mount only.

import type { Component } from "svelte";

import { Menu } from "#lib/components/menu/index.js";
import type { MenuArrowState } from "#lib/components/menu/menu-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import MenuPopupWrapper from "./fixtures/menu-popup-wrapper.svelte";

const arrowSetup: ConformanceSetup<MenuArrowState> = {
	part: Menu.Arrow as Component<Record<string, unknown>>,
	wrapper: MenuPopupWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: {
			url: new URL("../../../src/components/menu/index.ts", import.meta.url).href,
			name: "Menu.Arrow",
		},
		wrapper: {
			url: new URL("./fixtures/menu-popup-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-open",
		on: { open: true },
		off: { open: false },
		isOn: (state) => state.open,
	},
	clientOnly: true,
};

describeConformance("Menu.Arrow", () => arrowSetup);
