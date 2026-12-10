// Tooltip's server HTML and its hydration: the trigger the server renders, hydration without a
// mismatch, closed or starting open, and detached triggers that hydrate after their Root.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Tooltip } from "#lib/components/tooltip/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import {
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import TooltipDemo from "./fixtures/tooltip-demo.svelte";
import TooltipDetachedHydration from "./fixtures/tooltip-detached-hydration.svelte";
import TooltipPage from "./fixtures/tooltip-page.svelte";

const PAGE = new URL("./fixtures/tooltip-page.svelte", import.meta.url);
const DEMO = new URL("./fixtures/tooltip-demo.svelte", import.meta.url);
const DETACHED = new URL("./fixtures/tooltip-detached-hydration.svelte", import.meta.url);

describe("Tooltip hydration", () => {
	it("hydrates the page without a mismatch, and opens from the hydrated trigger", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Editor" [level=1]
			  - button "Bold"
		`);

		hydrateOnPage(container, TooltipPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Editor" [level=1]
			  - button "Bold"
		`);
		await userEvent.hover(page.getByRole("button", { name: "Bold" }));
		await expect.element(page.getByText("Make the selection bold")).toBeVisible();
	});

	// The server renders a tooltip's trigger only (its Portal renders after mount), and hydration
	// picks the tooltip up from there. The checks run inside `ssrHydration`, before it unmounts, so
	// the pointer's events are sent by script there.
	it("hydrates a closed tooltip's trigger without warnings, keeps its id and opens it", async () => {
		const html = await renderOnServer(DEMO, { triggerProps: { delay: 0 } });
		const { before, after } = ssrHydration(
			TooltipDemo,
			{ triggerProps: { delay: 0 } },
			html,
			(container) => {
				const trigger = container.querySelector<HTMLElement>("[data-testid=trigger]")!;
				expect(trigger).not.toHaveAttribute("data-popup-open");
				expect(document.querySelector("[data-sohedra-portal]")).toBe(null);
				dispatch(trigger, "pointerenter", { pointerType: "mouse" });
				dispatch(trigger, "mouseenter");
				dispatch(trigger, "mousemove", { movementX: 1, movementY: 1 });
				flushSync();
				expect(trigger).toHaveAttribute("data-popup-open");
				expect(page.getByTestId("popup").element()).toHaveTextContent("Content");
			},
		);
		expect(before.map(({ tag }) => tag)).toEqual(["button"]);
		expect(before[0]!.id).not.toBe("");
		expect(after).toEqual(before);
	});

	it("hydrates a defaultOpen tooltip without warnings, then shows the popup", async () => {
		const props = {
			rootProps: { defaultOpen: true, defaultTriggerId: "trigger-1" },
			triggerProps: { id: "trigger-1" },
		};
		const html = await renderOnServer(DEMO, props);
		let popup: HTMLElement | null = null;
		const { before, after } = ssrHydration(TooltipDemo, props, html, (container) => {
			const trigger = container.querySelector("[data-testid=trigger]");
			popup = page.getByTestId("popup").element() as HTMLElement;
			expect(popup.closest("[data-sohedra-portal]")?.parentElement).toBe(document.body);
			expect(popup).toHaveAttribute("data-open");
			expect(trigger).toHaveAttribute("data-popup-open");
		});
		expect(before.map(({ tag }) => tag)).toEqual(["button"]);
		expect(before[0]!.id).toBe("trigger-1");
		expect(before[0]!.data).toHaveProperty("data-popup-open");
		expect(after).toEqual(before);
		expect(popup).not.toBe(null);
	});

	describe("with detached triggers that hydrate after the Root", () => {
		it("keeps a default-open root open until its detached trigger hydrates", async () => {
			const handle = Tooltip.createHandle();
			const rootContainer = serverHtmlOnPage(await renderOnServer(DETACHED, { part: "root" }));
			const triggerContainer = serverHtmlOnPage(
				await renderOnServer(DETACHED, { part: "trigger", id: "trigger", label: "Trigger" }),
			);
			const trigger = page.getByRole("button", { name: "Trigger" });
			await expect.element(trigger).not.toHaveAttribute("data-popup-open");

			// The trigger's hydration is held back.
			hydrateOnPage(rootContainer, TooltipDetachedHydration, { part: "root", handle });

			await expect.poll(() => handle.isOpen).toBe(true);
			await settle();
			expect(handle.isOpen).toBe(true);

			hydrateOnPage(triggerContainer, TooltipDetachedHydration, {
				part: "trigger",
				handle,
				id: "trigger",
				label: "Trigger",
			});

			await expect.element(trigger).toHaveAttribute("data-popup-open");
		});

		it("keeps an open root open when ownership moves to a trigger that has not hydrated", async () => {
			const handle = Tooltip.createHandle();
			const onOpenChange = vi.fn();
			const appContainer = serverHtmlOnPage(await renderOnServer(DETACHED, { part: "switch" }));
			const triggerBContainer = serverHtmlOnPage(
				await renderOnServer(DETACHED, { part: "trigger", id: "trigger-b", label: "Trigger B" }),
			);

			hydrateOnPage(appContainer, TooltipDetachedHydration, {
				part: "switch",
				handle,
				onOpenChange,
			});

			await expect.poll(() => handle.isOpen).toBe(true);

			// A script's click: a real press would be outside the open tooltip, which closes it.
			dispatch(page.getByRole("button", { name: "Switch to B" }), "click");
			await settle();

			expect(onOpenChange).not.toHaveBeenCalled();
			expect(handle.isOpen).toBe(true);

			hydrateOnPage(triggerBContainer, TooltipDetachedHydration, {
				part: "trigger",
				handle,
				id: "trigger-b",
				label: "Trigger B",
			});

			await expect
				.element(page.getByRole("button", { name: "Trigger B" }))
				.toHaveAttribute("data-popup-open");
		});
	});
});
