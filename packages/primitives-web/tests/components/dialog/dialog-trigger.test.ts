// Dialog.Trigger: the part contract, the error without a Root or a handle, and its disabled states.

import type { Component } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { DialogTriggerState } from "#lib/components/dialog/dialog-types.js";
import { Dialog } from "#lib/components/dialog/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import { liftPopups } from "../../kit/kit-style.js";
import DialogTriggerDisabled from "./fixtures/dialog-trigger-disabled.svelte";
import DialogTriggerWrapper from "./fixtures/dialog-trigger-wrapper.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

/** The dialog entry, where the server finds each part. */
const DIALOG = new URL("../../../src/components/dialog/index.ts", import.meta.url).href;

/**
 * Dialog.Trigger as the conformance suite sees it: in a Root open for this trigger (`triggerId`),
 * so the server renders it open too. Its own click toggles the dialog, read back from
 * `aria-expanded`.
 */
const triggerSetup: ConformanceSetup<DialogTriggerState> = {
	part: Dialog.Trigger as Component<Record<string, unknown>>,
	wrapper: DialogTriggerWrapper as Component<ConformanceWrapperProps>,
	props: { id: "conformance-trigger" },
	defaultTag: "button",
	server: {
		part: { url: DIALOG, name: "Dialog.Trigger" },
		wrapper: {
			url: new URL("./fixtures/dialog-trigger-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-popup-open",
		on: { open: true },
		off: { open: false },
		isOn: (state) => state.open,
	},
	readOwnClick: (element) => element.getAttribute("aria-expanded"),
};

describeConformance("Dialog.Trigger", () => triggerSetup);

describe("Dialog.Trigger", () => {
	it("throws a descriptive error without a root or handle", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Dialog.Trigger as never)).rejects.toThrow(
				"Sohedra: <Dialog.Trigger> must be placed within <Dialog.Root> or given a handle.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("prop: disabled", () => {
		it("disables the dialog", async () => {
			await render(DialogTriggerDisabled);

			const trigger = page.getByRole("button").element();
			expect(trigger).toHaveAttribute("disabled");
			expect(trigger).toHaveAttribute("data-disabled");

			// Forced: Playwright waits for a disabled control to be enabled before it presses it.
			await userEvent.click(trigger, { force: true });
			expect(page.getByText("title text", { exact: true }).query()).toBe(null);

			await userEvent.keyboard("[Tab]");
			expect(document.activeElement).not.toBe(trigger);
		});

		it("custom element", async () => {
			await render(DialogTriggerDisabled, { custom: true });

			const trigger = page.getByRole("button").element();
			expect(trigger).not.toHaveAttribute("disabled");
			expect(trigger).toHaveAttribute("data-disabled");
			expect(trigger).toHaveAttribute("aria-disabled", "true");

			// Forced: Playwright waits for a disabled control to be enabled before it presses it.
			await userEvent.click(trigger, { force: true });
			expect(page.getByText("title text", { exact: true }).query()).toBe(null);

			await userEvent.keyboard("[Tab]");
			expect(document.activeElement).not.toBe(trigger);
		});
	});
});
