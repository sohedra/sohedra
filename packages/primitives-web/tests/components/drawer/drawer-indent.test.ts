// Drawer.Indent: the part that indents the page behind an open drawer, active while one is.

import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { DrawerIndentState } from "#lib/components/drawer/drawer-types.js";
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
 * Drawer.Indent as the conformance suite sees it: in a Drawer.Provider whose drawer is open while the state props say `active`.
 */
const indentSetup: ConformanceSetup<DrawerIndentState> = {
	part: Drawer.Indent as Component<Record<string, unknown>>,
	wrapper: DrawerWrapperProvider as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: DRAWER, name: "Drawer.Indent" },
		wrapper: {
			url: new URL("./fixtures/drawer-wrapper-provider.svelte", import.meta.url).href,
			name: "default",
		},
	},
	// The drawer stays closed: `data-active` follows the drawers' effects after the first render, and
	// the part's own case checks it.
	props: { active: false },
};

describeConformance("Drawer.Indent", () => indentSetup);

describe("Drawer.Indent", () => {
	it("sets data-active when any drawer is open", async () => {
		const screen = await render(DrawerIndentCase, { open: false });
		expect(page.getByTestId("indent").element()).toHaveAttribute("data-inactive", "");
		expect(page.getByTestId("indent").element()).not.toHaveAttribute("data-active");

		await screen.rerender({ open: true });
		expect(page.getByTestId("indent").element()).toHaveAttribute("data-active", "");
		expect(page.getByTestId("indent").element()).not.toHaveAttribute("data-inactive");
		expect(page.getByTestId("bg").element()).toHaveAttribute("data-active", "");
	});
});
