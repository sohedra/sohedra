// The part contract of Menubar, its one part; its menus are Menu's (menu.conformance.test.ts).

import type { Component } from "svelte";

import type { MenubarState } from "#lib/components/menubar/menubar-types.js";
import Menubar from "#lib/components/menubar/menubar.svelte";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";

/** Menubar on its own, modal by the state props. */
const menubarSetup: ConformanceSetup<MenubarState> = {
	part: Menubar as Component<Record<string, unknown>>,
	defaultTag: "div",
	server: {
		part: {
			url: new URL("../../../src/components/menubar/menubar.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-modal",
		on: { modal: true },
		off: { modal: false },
		isOn: (state) => state.modal,
	},
	axe: {
		disable: {
			"aria-required-children":
				"the harness renders the menubar with a text child, not menu triggers; menubar.a11y.test.ts renders them",
		},
	},
};

describeConformance("Menubar", () => menubarSetup);
