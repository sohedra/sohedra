// Dialog.Title: the part contract, and the id the popup's aria-labelledby names: reserved from the
// popup's id from the server render on, or the user's.

import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { DialogTitleState } from "#lib/components/dialog/dialog-types.js";
import { Dialog } from "#lib/components/dialog/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import DialogDemo from "./fixtures/dialog-demo.svelte";
import DialogRootTriggerWrapper from "./fixtures/dialog-root-trigger-wrapper.svelte";

/** The dialog entry, where the server finds each part. */
const DIALOG = new URL("../../../src/components/dialog/index.ts", import.meta.url).href;

/** Dialog.Title as the conformance suite sees it: beside a trigger in an open Dialog.Root. */
const titleSetup: ConformanceSetup<DialogTitleState> = {
	part: Dialog.Title as Component<Record<string, unknown>>,
	wrapper: DialogRootTriggerWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "h2",
	server: {
		part: { url: DIALOG, name: "Dialog.Title" },
		wrapper: {
			url: new URL("./fixtures/dialog-root-trigger-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Dialog.Title", () => titleSetup);

describe("Dialog.Title", () => {
	it("labels the popup with an id reserved from the popup's own", async () => {
		await render(DialogDemo, { open: true });

		const popup = page.getByRole("dialog").element();
		const part = page.getByRole("heading", { name: "Title" }).element();
		expect(part.id).toBe(`${popup.id}-title`);
		expect(popup.getAttribute("aria-labelledby")).toBe(part.id);
	});

	it("labels the popup with the user's id", async () => {
		await render(DialogDemo, { open: true, titleProps: { id: "custom-title" } });

		await expect
			.element(page.getByRole("heading", { name: "Title" }))
			.toHaveAttribute("id", "custom-title");
		await expect
			.element(page.getByRole("dialog"))
			.toHaveAttribute("aria-labelledby", "custom-title");
	});
});
