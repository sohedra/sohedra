// Dialog.Close: the part contract, closing the dialog with its own handler, its disabled states, a
// prevented handler, a press after the dialog closed, and a close in a dialog with every part.

import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import type { Component } from "svelte";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { DialogCloseState } from "#lib/components/dialog/dialog-types.js";
import { Dialog } from "#lib/components/dialog/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import { dispatch } from "../../kit/kit-events.js";
import { liftPopups } from "../../kit/kit-style.js";
import DialogBasic from "./fixtures/dialog-basic.svelte";
import DialogCloseTree from "./fixtures/dialog-close-tree.svelte";
import DialogRootTriggerWrapper from "./fixtures/dialog-root-trigger-wrapper.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

/** The dialog entry, where the server finds each part. */
const DIALOG = new URL("../../../src/components/dialog/index.ts", import.meta.url).href;

/**
 * Dialog.Close as the conformance suite sees it: beside a trigger in an open Dialog.Root. Its own
 * click closes the dialog, read back from the trigger's `aria-expanded`. Its `disabled` state can't
 * be turned on by its own click, so the suite runs its stateless checks; `data-disabled` is in the
 * `disabled` cases.
 */
const closeSetup: ConformanceSetup<DialogCloseState> = {
	part: Dialog.Close as Component<Record<string, unknown>>,
	wrapper: DialogRootTriggerWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "button",
	server: {
		part: { url: DIALOG, name: "Dialog.Close" },
		wrapper: {
			url: new URL("./fixtures/dialog-root-trigger-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	readOwnClick: (element) =>
		element.ownerDocument
			.querySelector('[data-testid="wrapper-trigger"]')
			?.getAttribute("aria-expanded"),
};

describeConformance("Dialog.Close", () => closeSetup);

describe("Dialog.Close", () => {
	describe("prop: disabled", () => {
		it("disables the button", async () => {
			const handleOpenChange = vi.fn();

			await render(DialogCloseTree, {
				rootProps: { onOpenChange: handleOpenChange },
				closeProps: { disabled: true },
			});

			expect(handleOpenChange.mock.calls.length).toBe(0);

			const openButton = page.getByText("Open", { exact: true }).element();
			await userEvent.click(openButton);

			expect(handleOpenChange.mock.calls.length).toBe(1);
			expect(handleOpenChange.mock.calls[0][0]).toBe(true);

			const closeButton = page.getByText("Close", { exact: true }).element();
			expect(closeButton).toHaveAttribute("disabled");
			expect(closeButton).toHaveAttribute("data-disabled");
			// Forced: Playwright waits for a disabled control to be enabled before it presses it.
			await userEvent.click(closeButton, { force: true });

			expect(handleOpenChange.mock.calls.length).toBe(1);
		});

		it("custom element", async () => {
			const handleOpenChange = vi.fn();

			await render(DialogCloseTree, {
				rootProps: { onOpenChange: handleOpenChange },
				closeProps: { disabled: true, nativeButton: false },
				renderSpan: true,
			});

			expect(handleOpenChange.mock.calls.length).toBe(0);

			const openButton = page.getByText("Open", { exact: true }).element();
			await userEvent.click(openButton);

			expect(handleOpenChange.mock.calls.length).toBe(1);
			expect(handleOpenChange.mock.calls[0][0]).toBe(true);

			const closeButton = page.getByText("Close", { exact: true }).element();
			expect(closeButton).not.toHaveAttribute("disabled");
			expect(closeButton).toHaveAttribute("data-disabled");
			expect(closeButton).toHaveAttribute("aria-disabled", "true");
			// Forced: Playwright waits for a disabled control to be enabled before it presses it.
			await userEvent.click(closeButton, { force: true });

			expect(handleOpenChange.mock.calls.length).toBe(1);
		});
	});

	it("closes the dialog when undefined is passed to the `onclick` prop", async () => {
		const handleOpenChange = vi.fn();

		await render(DialogCloseTree, {
			rootProps: { onOpenChange: handleOpenChange },
			closeProps: { onclick: undefined },
		});

		expect(handleOpenChange.mock.calls.length).toBe(0);

		const openButton = page.getByText("Open", { exact: true }).element();
		await userEvent.click(openButton);

		expect(handleOpenChange.mock.calls.length).toBe(1);
		expect(handleOpenChange.mock.calls[0][0]).toBe(true);

		const closeButton = page.getByText("Close", { exact: true }).element();
		await userEvent.click(closeButton);

		expect(handleOpenChange.mock.calls.length).toBe(2);
		expect(handleOpenChange.mock.calls[1][0]).toBe(false);
	});

	it("does not close the dialog when the Sohedra click handler is prevented", async () => {
		const handleOpenChange = vi.fn();

		await render(DialogCloseTree, {
			rootProps: { defaultOpen: true, modal: false, onOpenChange: handleOpenChange },
			withTrigger: false,
			closeProps: {
				onclick: (event: SohedraEvent<MouseEvent>) => event.preventSohedraHandler(),
			} as never,
		});

		await userEvent.click(page.getByRole("button", { name: "Close", exact: true }).element());

		expect(page.getByRole("dialog").element()).not.toBe(null);
		expect(handleOpenChange.mock.calls.length).toBe(0);
	});

	it("does not request another close when clicked after the dialog has closed", async () => {
		const handleOpenChange = vi.fn();
		const handleClick = vi.fn();

		await render(DialogCloseTree, {
			rootProps: { open: false, modal: false, onOpenChange: handleOpenChange },
			withTrigger: false,
			keepMounted: true,
			closeProps: { onclick: handleClick },
		});

		dispatch(
			page.getByRole("button", { name: "Close", exact: true, includeHidden: true }).element(),
			"click",
		);

		expect(handleClick.mock.calls.length).toBe(1);
		expect(handleOpenChange.mock.calls.length).toBe(0);
	});
});

describe("Dialog.Close in a dialog with every part", () => {
	it("closes with the close button", async () => {
		await render(DialogBasic);
		await userEvent.click(page.getByTestId("trigger").element());
		await page.getByRole("dialog").findElement();
		await userEvent.click(page.getByTestId("close").element());
		await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
	});
});
