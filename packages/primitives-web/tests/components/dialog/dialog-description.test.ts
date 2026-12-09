// Dialog.Description: the part contract, and the id the popup's aria-describedby names: reserved
// from the popup's id from the server render on, or the user's.

import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { DialogDescriptionState } from "#lib/components/dialog/dialog-types.js";
import { Dialog } from "#lib/components/dialog/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import DialogDemo from "./fixtures/dialog-demo.svelte";
import DialogLabelRender from "./fixtures/dialog-label-render.svelte";
import DialogRootTriggerWrapper from "./fixtures/dialog-root-trigger-wrapper.svelte";

/** The dialog entry, where the server finds each part. */
const DIALOG = new URL("../../../src/components/dialog/index.ts", import.meta.url).href;

/** Dialog.Description as the conformance suite sees it: beside a trigger in an open Dialog.Root. */
const descriptionSetup: ConformanceSetup<DialogDescriptionState> = {
	part: Dialog.Description as Component<Record<string, unknown>>,
	wrapper: DialogRootTriggerWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "p",
	server: {
		part: { url: DIALOG, name: "Dialog.Description" },
		wrapper: {
			url: new URL("./fixtures/dialog-root-trigger-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Dialog.Description", () => descriptionSetup);

describe("Dialog.Description", () => {
	it("describes the popup with an id reserved from the popup's own", async () => {
		await render(DialogDemo, { open: true });

		const popup = page.getByRole("dialog").element();
		const part = page.getByText("Description", { exact: true }).element();
		expect(part.id).toBe(`${popup.id}-description`);
		expect(popup.getAttribute("aria-describedby")).toBe(part.id);
	});

	it("describes the popup with the user's id", async () => {
		await render(DialogDemo, { open: true, descriptionProps: { id: "custom-description" } });

		await expect
			.element(page.getByText("Description", { exact: true }))
			.toHaveAttribute("id", "custom-description");
		await expect
			.element(page.getByRole("dialog"))
			.toHaveAttribute("aria-describedby", "custom-description");
	});

	describe("prop: render", () => {
		it("describes the popup with the id of its render element", async () => {
			await render(DialogLabelRender, { part: "description", id: "custom" });

			await expect.element(page.getByText("Description")).toHaveAttribute("id", "custom");
			await expect.element(page.getByRole("dialog")).toHaveAttribute("aria-describedby", "custom");
		});

		it("doesn't reference a missing id when the render element removes it", async () => {
			await render(DialogLabelRender, { part: "description", removeId: true });

			await expect.element(page.getByText("Description")).not.toHaveAttribute("id");
			await expect.element(page.getByRole("dialog")).not.toHaveAttribute("aria-describedby");
		});
	});

	describe("with two descriptions", () => {
		it("doesn't let an older description without an id clear the newer description", async () => {
			const screen = await render(DialogLabelRender, { part: "description", two: true });

			const popup = page.getByRole("dialog");
			await expect.element(popup).toHaveAttribute("aria-describedby", "new-description");

			await screen.rerender({ oldRender: true, removeId: true });
			await expect.element(page.getByText("Old")).not.toHaveAttribute("id");
			await expect.element(popup).toHaveAttribute("aria-describedby", "new-description");
		});

		it("doesn't let an older description that unmounts clear the newer description", async () => {
			const screen = await render(DialogLabelRender, { part: "description", two: true });

			const popup = page.getByRole("dialog");
			await expect.element(popup).toHaveAttribute("aria-describedby", "new-description");

			await screen.rerender({ withOld: false });
			await expect.element(page.getByText("Old")).not.toBeInTheDocument();
			await expect.element(popup).toHaveAttribute("aria-describedby", "new-description");
		});
	});
});
