// PreviewCard's server HTML and its hydration: the link the server renders, hydration without a
// mismatch, closed or starting open.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import {
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import PreviewCardDemo from "./fixtures/preview-card-demo.svelte";
import PreviewCardPage from "./fixtures/preview-card-page.svelte";

const PAGE = new URL("./fixtures/preview-card-page.svelte", import.meta.url);
const DEMO = new URL("./fixtures/preview-card-demo.svelte", import.meta.url);

describe("PreviewCard hydration", () => {
	it("hydrates the page without a mismatch, and opens from the hydrated link", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "About" [level=1]
			  - paragraph:
			    - text: Built with
			    - link "Svelte":
			      - /url: "#svelte"
			    - text: .
		`);

		hydrateOnPage(container, PreviewCardPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "About" [level=1]
			  - paragraph:
			    - text: Built with
			    - link "Svelte":
			      - /url: "#svelte"
			    - text: .
		`);
		await userEvent.hover(page.getByRole("link", { name: "Svelte" }));
		await expect.element(page.getByTestId("preview")).toBeVisible();
	});

	// The server renders a card's trigger only (its Portal renders after mount), and hydration picks
	// the card up from there. The checks run inside `ssrHydration`, before it unmounts, so the
	// pointer's events are sent by script there.
	it("hydrates a closed preview card's trigger without warnings, keeps its id and opens it", async () => {
		const props = { triggerProps: { href: "#", delay: 0 } };
		const html = await renderOnServer(DEMO, props);
		const { before, after } = ssrHydration(PreviewCardDemo, props, html, (container) => {
			const trigger = container.querySelector<HTMLElement>("[data-testid=trigger]")!;
			expect(trigger).not.toHaveAttribute("data-popup-open");
			expect(document.querySelector("[data-sohedra-portal]")).toBe(null);
			dispatch(trigger, "pointerenter", { pointerType: "mouse" });
			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove", { movementX: 1, movementY: 1 });
			flushSync();
			expect(trigger).toHaveAttribute("data-popup-open");
			expect(page.getByTestId("popup").element()).toHaveTextContent("Content");
		});
		expect(before.map(({ tag }) => tag)).toEqual(["a"]);
		expect(before[0]!.id).not.toBe("");
		expect(after).toEqual(before);
	});

	it("hydrates a defaultOpen preview card without warnings, then shows the popup", async () => {
		const props = {
			rootProps: { defaultOpen: true, defaultTriggerId: "trigger-1" },
			triggerProps: { href: "#", id: "trigger-1" },
		};
		const html = await renderOnServer(DEMO, props);
		let popup: HTMLElement | null = null;
		const { before, after } = ssrHydration(PreviewCardDemo, props, html, (container) => {
			const trigger = container.querySelector("[data-testid=trigger]");
			popup = page.getByTestId("popup").element() as HTMLElement;
			expect(popup.closest("[data-sohedra-portal]")?.parentElement).toBe(document.body);
			expect(popup).toHaveAttribute("data-open");
			expect(trigger).toHaveAttribute("data-popup-open");
		});
		expect(before.map(({ tag }) => tag)).toEqual(["a"]);
		expect(before[0]!.id).toBe("trigger-1");
		expect(before[0]!.data).toHaveProperty("data-popup-open");
		expect(after).toEqual(before);
		expect(popup).not.toBe(null);
	});
});
