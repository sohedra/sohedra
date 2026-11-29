// Dialog.Backdrop: the part contract, its role, and which nested dialog renders a backdrop (the
// root one, or every one with forceRender).

import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { DialogBackdropState } from "#lib/components/dialog/dialog-types.js";
import { Dialog } from "#lib/components/dialog/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import DialogBackdropNested from "./fixtures/dialog-backdrop-nested.svelte";
import DialogBackdropOnly from "./fixtures/dialog-backdrop-only.svelte";
import DialogBackdropWrapper from "./fixtures/dialog-backdrop-wrapper.svelte";

/** The dialog entry, where the server finds each part. */
const DIALOG = new URL("../../../src/components/dialog/index.ts", import.meta.url).href;

/**
 * Dialog.Backdrop as the conformance suite sees it: in a non-modal Dialog.Root (not portalled)
 * whose `open` the state props set. A press on the backdrop is an outside press, which the wrapper
 * cancels.
 */
const backdropSetup: ConformanceSetup<DialogBackdropState> = {
	part: Dialog.Backdrop as Component<Record<string, unknown>>,
	wrapper: DialogBackdropWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: DIALOG, name: "Dialog.Backdrop" },
		wrapper: {
			url: new URL("./fixtures/dialog-backdrop-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-open",
		on: { open: true },
		off: { open: false },
		isOn: (state) => state.open,
	},
};

describeConformance("Dialog.Backdrop", () => backdropSetup);

describe("Dialog.Backdrop", () => {
	it('has role="presentation"', async () => {
		await render(DialogBackdropOnly);

		expect(page.getByTestId("backdrop").element()).toHaveAttribute("role", "presentation");
	});

	describe("prop: forceRender", () => {
		it("renders only the root backdrop by default", async () => {
			await render(DialogBackdropNested, { testIds: ["root-backdrop", "nested-backdrop"] });

			expect(page.getByTestId("root-backdrop").element()).not.toBe(null);
			expect(page.getByTestId("nested-backdrop").query()).toBe(null);
		});

		it("always renders by default when not nested", async () => {
			await render(DialogBackdropNested, { testIds: ["backdrop"] });

			expect(page.getByTestId("backdrop").element()).not.toBe(null);
		});

		it("renders only the root backdrop with multiple nesting levels", async () => {
			await render(DialogBackdropNested, {
				testIds: ["level-1-backdrop", "level-2-backdrop", "level-3-backdrop"],
			});

			expect(page.getByTestId("level-1-backdrop").element()).not.toBe(null);
			expect(page.getByTestId("level-2-backdrop").query()).toBe(null);
			expect(page.getByTestId("level-3-backdrop").query()).toBe(null);
		});

		it("always renders when true", async () => {
			await render(DialogBackdropNested, {
				testIds: ["level-1-backdrop", "level-2-backdrop", "level-3-backdrop"],
				forceRender: true,
			});

			expect(page.getByTestId("level-1-backdrop").element()).not.toBe(null);
			expect(page.getByTestId("level-2-backdrop").element()).not.toBe(null);
			expect(page.getByTestId("level-3-backdrop").element()).not.toBe(null);
		});
	});
});
