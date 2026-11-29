// Dialog.Portal: the part contract, and the error a portalled part gives without a Portal.

import type { Component } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import type { DialogPortalState } from "#lib/components/dialog/dialog-types.js";
import { Dialog } from "#lib/components/dialog/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import DialogPortalMissing from "./fixtures/dialog-portal-missing.svelte";
import DialogPortalWrapper from "./fixtures/dialog-portal-wrapper.svelte";

/** The dialog entry, where the server finds each part. */
const DIALOG = new URL("../../../src/components/dialog/index.ts", import.meta.url).href;

/**
 * Dialog.Portal as the conformance suite sees it: kept mounted in an open non-modal Root, so the
 * portal stays while closed. A press on the portal element is an outside press, which the wrapper
 * cancels. It resolves its container after mount, so the server leaves it out.
 */
const portalSetup: ConformanceSetup<DialogPortalState> = {
	part: Dialog.Portal as Component<Record<string, unknown>>,
	wrapper: DialogPortalWrapper as Component<ConformanceWrapperProps>,
	props: { keepMounted: true },
	defaultTag: "div",
	server: {
		part: { url: DIALOG, name: "Dialog.Portal" },
		wrapper: {
			url: new URL("./fixtures/dialog-portal-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
};

describeConformance("Dialog.Portal", () => portalSetup);

describe("Dialog.Portal", () => {
	it("throws a descriptive error when a portaled part is rendered without <Dialog.Portal>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(DialogPortalMissing)).rejects.toThrow(
				"Sohedra: <Dialog.Viewport> must be placed within <Dialog.Portal>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
