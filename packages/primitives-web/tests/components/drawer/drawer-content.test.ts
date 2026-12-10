// Drawer.Content: the part that lets text be selected and scrolled inside a drawer, with no public
// swipe-ignore attribute of its own.

import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { DrawerContentState } from "#lib/components/drawer/drawer-types.js";
import { Drawer } from "#lib/components/drawer/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import DrawerContentCase from "./fixtures/drawer-content-case.svelte";
import DrawerWrapperPopup from "./fixtures/drawer-wrapper-popup.svelte";

/** The drawer entry, where the server finds each part. */
const DRAWER = new URL("../../../src/components/drawer/index.ts", import.meta.url).href;

/**
 * Drawer.Content as the conformance suite sees it: in the Popup of an open non-modal Root. The Portal renders after mount only, so the server
 * leaves it out.
 */
const contentSetup: ConformanceSetup<DrawerContentState> = {
	part: Drawer.Content as Component<Record<string, unknown>>,
	wrapper: DrawerWrapperPopup as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: DRAWER, name: "Drawer.Content" },
		wrapper: {
			url: new URL("./fixtures/drawer-wrapper-popup.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
	axe: {
		disable: {
			"aria-dialog-name":
				"the wrapper renders the popup without a Title (and gives it no name); drawer.a11y names it",
		},
	},
};

describeConformance("Drawer.Content", () => contentSetup);

describe("Drawer.Content", () => {
	it("does not add public swipe-ignore attributes", async () => {
		await render(DrawerContentCase);
		expect(page.getByTestId("content").element()).not.toHaveAttribute("data-swipe-ignore");
		expect(page.getByTestId("content").element()).not.toHaveAttribute("data-sohedra-swipe-ignore");
	});
});
