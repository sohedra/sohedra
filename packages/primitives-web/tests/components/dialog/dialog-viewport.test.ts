// Dialog.Viewport: the part contract, and when it renders: while the dialog is mounted, or kept
// mounted by its Portal.

import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { DialogViewportState } from "#lib/components/dialog/dialog-types.js";
import { Dialog } from "#lib/components/dialog/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import DialogViewportTree from "./fixtures/dialog-viewport-tree.svelte";
import DialogViewportWrapper from "./fixtures/dialog-viewport-wrapper.svelte";

/** The dialog entry, where the server finds each part. */
const DIALOG = new URL("../../../src/components/dialog/index.ts", import.meta.url).href;

/**
 * Dialog.Viewport as the conformance suite sees it: in a kept-mounted Portal before a Popup, in a
 * non-modal Root whose `open` the state props set. A press on the viewport is an outside press,
 * which the wrapper cancels. The Portal renders after mount only, so the server leaves it out.
 */
const viewportSetup: ConformanceSetup<DialogViewportState> = {
	part: Dialog.Viewport as Component<Record<string, unknown>>,
	wrapper: DialogViewportWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: DIALOG, name: "Dialog.Viewport" },
		wrapper: {
			url: new URL("./fixtures/dialog-viewport-wrapper.svelte", import.meta.url).href,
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
	axe: {
		disable: {
			"aria-dialog-name":
				"the wrapper renders the popup without a Title (and gives it no name); dialog.a11y names it",
		},
	},
};

describeConformance("Dialog.Viewport", () => viewportSetup);

describe("Dialog.Viewport", () => {
	it("renders only when the dialog is mounted by default", async () => {
		await render(DialogViewportTree, { open: false });

		expect(page.getByTestId("viewport").query()).toBe(null);

		await userEvent.click(page.getByText("Open", { exact: true }).element());

		expect(page.getByTestId("viewport").element()).not.toBe(null);
		expect(page.getByTestId("viewport").element()).toContainElement(
			page.getByTestId("popup").element(),
		);
	});

	it("stays mounted when used within a keepMounted portal", async () => {
		const screen = await render(DialogViewportTree, { open: true, keepMounted: true });

		expect(page.getByTestId("viewport").element()).not.toBe(null);

		await screen.rerender({ open: false });

		expect(page.getByTestId("viewport").element()).not.toBe(null);
	});
});
