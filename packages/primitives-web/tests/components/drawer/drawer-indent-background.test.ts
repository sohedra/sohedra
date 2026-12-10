// Drawer.IndentBackground: the part behind the indented page, active while a drawer is open.

import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { DrawerIndentBackgroundState } from "#lib/components/drawer/drawer-types.js";
import { Drawer } from "#lib/components/drawer/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import DrawerIndentCase from "./fixtures/drawer-indent-case.svelte";
import DrawerWrapperProvider from "./fixtures/drawer-wrapper-provider.svelte";

/** The drawer entry, where the server finds each part. */
const DRAWER = new URL("../../../src/components/drawer/index.ts", import.meta.url).href;

/**
 * Drawer.IndentBackground as the conformance suite sees it: in a Drawer.Provider whose drawer is open while the state props say `active`.
 */
const indentBackgroundSetup: ConformanceSetup<DrawerIndentBackgroundState> = {
	part: Drawer.IndentBackground as Component<Record<string, unknown>>,
	wrapper: DrawerWrapperProvider as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: DRAWER, name: "Drawer.IndentBackground" },
		wrapper: {
			url: new URL("./fixtures/drawer-wrapper-provider.svelte", import.meta.url).href,
			name: "default",
		},
	},
	// The drawer stays closed: `data-active` follows the drawers' effects after the first render, and
	// the part's own case checks it.
	props: { active: false },
};

describeConformance("Drawer.IndentBackground", () => indentBackgroundSetup);

describe("Drawer.IndentBackground", () => {
	it("sets data-active when any drawer is open", async () => {
		const screen = await render(DrawerIndentCase, { open: false });
		expect(page.getByTestId("bg").element()).toHaveAttribute("data-inactive", "");
		await screen.rerender({ open: true });
		expect(page.getByTestId("bg").element()).toHaveAttribute("data-active", "");
		expect(page.getByTestId("bg").element()).not.toHaveAttribute("data-inactive");
	});
});
