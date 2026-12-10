// Dialog's server HTML hydrated in the browser: a closed and a defaultOpen dialog's trigger, and a
// detached trigger reading its handle's fallback store, each without a mismatch warning.

import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { Dialog } from "#lib/components/dialog/index.js";

import { renderOnServer, ssrHydration } from "../../kit/kit-server.js";
import DialogDetachedSsrHydrate from "./fixtures/dialog-detached-ssr-hydrate.svelte";
import DialogServer from "./fixtures/dialog-server.svelte";

/** The dialog the server renders. */
const SERVER = new URL("./fixtures/dialog-server.svelte", import.meta.url);
/** A defaultOpen Root on a handle and its detached trigger. */
const DETACHED = new URL("./fixtures/dialog-detached-ssr-hydrate.svelte", import.meta.url);

describe("Dialog server rendering", () => {
	it("hydrates a closed dialog's trigger without warnings and opens it", async () => {
		const { before, after } = ssrHydration(
			DialogServer,
			{ defaultOpen: false },
			await renderOnServer(SERVER, { defaultOpen: false }),
			(container) => {
				const trigger = container.querySelector<HTMLElement>("[data-testid=trigger]")!;
				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
				expect(trigger).not.toHaveAttribute("aria-controls");
				expect(document.querySelector("[data-sohedra-portal]")).toBe(null);
				trigger.click();
				flushSync();
				expect(trigger).toHaveAttribute("aria-expanded", "true");
				const dialog = page.getByRole("dialog").element();
				expect(trigger).toHaveAttribute("aria-controls", dialog.id);
				expect(page.getByTestId("backdrop").element()).toHaveAttribute("data-open");
			},
		);
		expect(before.map(({ tag }) => tag)).toEqual(["button"]);
		expect(after).toEqual(before);
	});

	it("hydrates a defaultOpen dialog without warnings, then shows the popup", async () => {
		let dialog: HTMLElement | null = null;
		const { before } = ssrHydration(
			DialogServer,
			{ defaultOpen: true },
			await renderOnServer(SERVER, { defaultOpen: true }),
			(container) => {
				const trigger = container.querySelector("[data-testid=trigger]");
				dialog = page.getByRole("dialog").element() as HTMLElement;
				expect(dialog.closest("[data-sohedra-portal]")?.parentElement).toBe(document.body);
				expect(dialog).toHaveAttribute("data-open");
				expect(dialog).toHaveAttribute(
					"aria-labelledby",
					page.getByText("Title", { exact: true }).element().id,
				);
				expect(dialog).toHaveAttribute(
					"aria-describedby",
					page.getByText("Description", { exact: true }).element().id,
				);
				expect(trigger).toHaveAttribute("aria-expanded", "true");
				expect(trigger).toHaveAttribute("aria-controls", dialog.id);
			},
		);
		expect(before.map(({ tag }) => tag)).toEqual(["button"]);
		expect(before[0]!.data).not.toHaveProperty("data-popup-open");
		expect(dialog).not.toBe(null);
	});

	it("hydrates a detached trigger from the stable fallback store", async () => {
		const handle = Dialog.createHandle();
		const html = await renderOnServer(DETACHED);

		// The server markup: the trigger read the handle's fallback store.
		const server = document.createElement("div");
		server.innerHTML = html;
		expect(server.querySelector("#trigger")).toHaveAttribute("aria-expanded", "false");
		expect(server.querySelector("#trigger")).not.toHaveAttribute("data-popup-open");

		let checked = false;
		ssrHydration(DialogDetachedSsrHydrate, { handle }, html, (container) => {
			const trigger = container.querySelector("#trigger");
			flushSync();
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("data-popup-open");
			checked = true;
		});
		expect(checked).toBe(true);
	});
});
