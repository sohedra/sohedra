// AlertDialog's server HTML hydrated in the browser: a closed and a defaultOpen alert dialog's
// trigger, without a mismatch warning, then opened.

import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { renderOnServer, ssrHydration } from "../../kit/kit-server.js";
import AlertDialogServer from "./fixtures/alert-dialog-server.svelte";

/** The alert dialog the server renders. */
const SERVER = new URL("./fixtures/alert-dialog-server.svelte", import.meta.url);

describe("AlertDialog.Root server rendering", () => {
	it("hydrates a closed alert dialog's trigger without warnings and opens it", async () => {
		const { before, after } = ssrHydration(
			AlertDialogServer,
			{ defaultOpen: false },
			await renderOnServer(SERVER, { defaultOpen: false }),
			(container) => {
				const trigger = container.querySelector<HTMLElement>("[data-testid=trigger]")!;
				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(trigger).not.toHaveAttribute("aria-controls");
				expect(document.querySelector("[data-sohedra-portal]")).toBe(null);
				trigger.click();
				flushSync();
				const popup = page.getByRole("alertdialog").element();
				expect(trigger).toHaveAttribute("aria-expanded", "true");
				expect(trigger).toHaveAttribute("aria-controls", popup.id);
			},
		);
		expect(before.map(({ tag }) => tag)).toEqual(["button"]);
		expect(after).toEqual(before);
	});

	it("hydrates a defaultOpen alert dialog without warnings, then shows the popup", async () => {
		let popup: HTMLElement | null = null;
		const { before } = ssrHydration(
			AlertDialogServer,
			{ defaultOpen: true },
			await renderOnServer(SERVER, { defaultOpen: true }),
			(container) => {
				const trigger = container.querySelector("[data-testid=trigger]");
				popup = page.getByRole("alertdialog").element() as HTMLElement;
				expect(popup.closest("[data-sohedra-portal]")?.parentElement).toBe(document.body);
				expect(popup).toHaveAttribute("data-open");
				expect(popup).toHaveAttribute(
					"aria-labelledby",
					page.getByText("Title", { exact: true }).element().id,
				);
				expect(popup).toHaveAttribute(
					"aria-describedby",
					page.getByText("Description", { exact: true }).element().id,
				);
				expect(page.getByTestId("backdrop").element()).toHaveAttribute("data-open");
				expect(trigger).toHaveAttribute("aria-expanded", "true");
				expect(trigger).toHaveAttribute("aria-controls", popup.id);
			},
		);
		expect(before.map(({ tag }) => tag)).toEqual(["button"]);
		expect(before[0]!.data).not.toHaveProperty("data-popup-open");
		expect(popup).not.toBe(null);
	});
});
