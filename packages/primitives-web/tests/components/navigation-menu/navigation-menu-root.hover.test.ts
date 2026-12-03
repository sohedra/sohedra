// NavigationMenu.Root opening and closing by hover: the safe polygon's pointer-events lock, the patient
// click, the delays, and where hover leaves focus. The pointer's events run under fake time with real
// frames; DOM state is read with a plain `expect` once Svelte has settled.
import {
	NAVIGATION_MENU_OPEN_DELAY as OPEN_DELAY,
	NAVIGATION_MENU_PATIENT_CLICK_THRESHOLD as PATIENT_CLICK_THRESHOLD,
} from "@sohedra/primitives-core/navigation-menu";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { mockBoundingClientRect } from "../../kit/kit-measure.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import NavigationMenuDemo from "./fixtures/navigation-menu-demo.svelte";
import NavigationMenuInlineNested from "./fixtures/navigation-menu-inline-nested.svelte";
import NavigationMenuSingle from "./fixtures/navigation-menu-single.svelte";

describe("NavigationMenu.Root", () => {
	useFakeTime();

	describe("interactions", () => {
		it("opens on hover with mouse input", async () => {
			await render(NavigationMenuDemo);
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(50);

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
		});

		it("blocks pointer events on the list while traversing from a top-level trigger to the popup", async () => {
			await render(NavigationMenuDemo);
			const trigger = page.getByTestId("trigger-1").element();
			const siblingTrigger = page.getByTestId("trigger-2").element();
			const topLevelList = trigger.closest("ul") as HTMLElement;

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(50);

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(topLevelList.style.pointerEvents).toBe("none");
			expect(document.body.style.pointerEvents).toBe("");
			expect(getComputedStyle(siblingTrigger).pointerEvents).toBe("none");

			dispatch(page.getByTestId("top-level-positioner"), "mouseenter");
			await settle();

			expect(topLevelList.style.pointerEvents).toBe("");
		});

		it("reapplies top-level safePolygon pointer events after returning from the popup and switching triggers", async () => {
			await render(NavigationMenuDemo, { topLevelLink: true });
			const trigger1 = page.getByTestId("trigger-1").element();
			const trigger2 = page.getByTestId("trigger-2").element();
			const topLevelLink = page.getByTestId("top-level-link").element();
			const topLevelList = trigger1.closest("ul") as HTMLElement;

			dispatch(trigger1, "mouseenter");
			dispatch(trigger1, "mousemove");
			await rest(OPEN_DELAY);

			const positioner = page.getByTestId("top-level-positioner").element();

			expect(topLevelList.style.pointerEvents).toBe("none");
			expect(document.body.style.pointerEvents).toBe("");
			expect(getComputedStyle(topLevelLink).pointerEvents).toBe("none");

			dispatch(positioner, "mouseenter");
			await settle();

			expect(topLevelList.style.pointerEvents).toBe("");

			dispatch(positioner, "mouseleave", { relatedTarget: trigger1 });
			dispatch(trigger1, "mouseenter");
			dispatch(trigger1, "mousemove");
			await settle();

			expect(topLevelList.style.pointerEvents).toBe("none");
			expect(document.body.style.pointerEvents).toBe("");
			expect(getComputedStyle(topLevelLink).pointerEvents).toBe("none");

			dispatch(positioner, "mouseenter");
			await settle();

			expect(topLevelList.style.pointerEvents).toBe("");

			dispatch(positioner, "mouseleave", { relatedTarget: trigger2 });
			dispatch(trigger2, "mouseenter");
			dispatch(trigger2, "mousemove");
			await settle();

			expect(topLevelList.style.pointerEvents).toBe("none");
			expect(document.body.style.pointerEvents).toBe("");
			expect(getComputedStyle(topLevelLink).pointerEvents).toBe("none");
			expect(trigger2).toHaveAttribute("aria-expanded", "true");
			expect(page.getByTestId("popup-2").query()).not.toBe(null);
		});

		it("keeps top-level safePolygon pointer events active when switching directly to a different trigger", async () => {
			await render(NavigationMenuDemo, { topLevelLink: true });
			const trigger1 = page.getByTestId("trigger-1").element();
			const trigger2 = page.getByTestId("trigger-2").element();
			const topLevelLink = page.getByTestId("top-level-link").element();
			const topLevelList = trigger1.closest("ul") as HTMLElement;

			dispatch(trigger1, "mouseenter");
			dispatch(trigger1, "mousemove");
			await rest(OPEN_DELAY);

			dispatch(trigger2, "mouseenter");
			dispatch(trigger2, "mousemove");
			await settle();

			expect(topLevelList.style.pointerEvents).toBe("none");
			expect(document.body.style.pointerEvents).toBe("");
			expect(getComputedStyle(trigger1).pointerEvents).toBe("none");
			expect(getComputedStyle(topLevelLink).pointerEvents).toBe("none");
			expect(trigger1).toHaveAttribute("aria-expanded", "false");
			expect(trigger2).toHaveAttribute("aria-expanded", "true");
			expect(page.getByTestId("popup-2").query()).not.toBe(null);
		});

		it("clears top-level safePolygon pointer events on trigger pointerdown", async () => {
			await render(NavigationMenuDemo);
			const trigger = page.getByTestId("trigger-1").element();
			const topLevelList = trigger.closest("ul") as HTMLElement;

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(OPEN_DELAY);

			expect(topLevelList.style.pointerEvents).toBe("none");

			dispatch(trigger, "pointerdown", { pointerType: "mouse" });

			expect(topLevelList.style.pointerEvents).toBe("");
		});

		it("scopes safePolygon pointer events to the document for a custom list element", async () => {
			await render(NavigationMenuSingle, { variant: "custom-list" });

			const trigger = page.getByText("Trigger 1", { exact: true }).element();
			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(OPEN_DELAY);

			expect(document.body.style.pointerEvents).toBe("none");
			expect(page.getByTestId("custom-list").element().style.pointerEvents).toBe("");

			dispatch(trigger, "pointerdown", { pointerType: "mouse" });
			expect(document.body.style.pointerEvents).toBe("");

			const secondTrigger = page.getByText("Trigger 2", { exact: true }).element();
			dispatch(secondTrigger, "mouseenter");
			await settle();

			expect(secondTrigger).toHaveAttribute("aria-expanded", "true");
			expect(document.body.style.pointerEvents).toBe("none");

			dispatch(secondTrigger, "pointerdown", { pointerType: "mouse" });
			expect(document.body.style.pointerEvents).toBe("");
		});

		it("blocks pointer events on sibling top-level triggers when opened through real hover", async () => {
			await render(NavigationMenuDemo);
			const trigger = page.getByTestId("trigger-1").element();
			const siblingTrigger = page.getByTestId("trigger-2").element();
			const topLevelList = trigger.closest("ul") as HTMLElement;

			await userEvent.hover(trigger);

			await vi.waitFor(() => {
				expect(topLevelList.style.pointerEvents).toBe("none");
			});

			expect(getComputedStyle(siblingTrigger).pointerEvents).toBe("none");
		});

		it("does not open on hover with touch input", async () => {
			await render(NavigationMenuDemo);
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "pointerenter", { pointerType: "touch" });
			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(OPEN_DELAY);

			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "false");
		});

		it("restores hover open after a touch click closes outside", async () => {
			await render(NavigationMenuDemo, { outsideButtons: true });
			const trigger1 = page.getByTestId("trigger-1").element();
			const trigger2 = page.getByTestId("trigger-2").element();

			dispatch(trigger1, "pointerenter", { pointerType: "touch" });
			dispatch(trigger1, "pointerdown", { pointerType: "touch" });
			dispatch(trigger1, "pointerup", { pointerType: "touch" });
			dispatch(trigger1, "click");
			await settle();

			expect(page.getByTestId("popup-1").query()).not.toBe(null);

			await userEvent.click(page.getByTestId("last").element());
			await settle();

			expect(page.getByTestId("popup-1").query()).toBe(null);

			await userEvent.hover(trigger2);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-2").query()).not.toBe(null);
			});
		});

		it("restores hover open after touching a nested submenu trigger and closing outside", async () => {
			await render(NavigationMenuInlineNested, { outsideButton: true });
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "pointerenter", { pointerType: "touch" });
			dispatch(trigger, "pointerdown", { pointerType: "touch" });
			dispatch(trigger, "pointerup", { pointerType: "touch" });
			dispatch(trigger, "click");
			await settle();

			const nestedTrigger2 = page.getByTestId("nested-trigger-2").element();
			dispatch(nestedTrigger2, "pointerenter", { pointerType: "touch" });
			dispatch(nestedTrigger2, "pointerdown", { pointerType: "touch" });
			dispatch(nestedTrigger2, "pointerup", { pointerType: "touch" });
			dispatch(nestedTrigger2, "click");
			await settle();

			expect(page.getByTestId("nested-popup-2").query()).not.toBe(null);

			await userEvent.click(page.getByTestId("outside").element());
			await settle();

			expect(page.getByTestId("popup-1").query()).toBe(null);

			await userEvent.hover(trigger);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-1").query()).not.toBe(null);
			});
		});

		it("restores hover open after a quick click then trigger switch", async () => {
			// In a row: the real pointer reaches the second trigger, which the popup covers in a column.
			await render(NavigationMenuDemo, { row: true });
			const trigger1 = page.getByTestId("trigger-1").element();
			const trigger2 = page.getByTestId("trigger-2").element();

			await userEvent.hover(trigger1);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-1").query()).not.toBe(null);
			});

			await userEvent.click(trigger1);
			await settle();

			await userEvent.hover(trigger2);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-2").query()).not.toBe(null);
			});

			await userEvent.unhover(trigger2);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-2").query()).toBe(null);
			});

			await userEvent.hover(trigger1);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-1").query()).not.toBe(null);
			});
		});

		it("closes after pointerdown on a link in a hover-open popup when pointer leaves", async () => {
			await render(NavigationMenuDemo);
			const trigger1 = page.getByTestId("trigger-1").element();

			await userEvent.hover(trigger1);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-1").query()).not.toBe(null);
			});

			const popup1 = page.getByTestId("popup-1").element();
			const link1 = page.elementLocator(popup1).getByText("Link 1", { exact: true }).element();

			await userEvent.hover(link1);
			dispatch(link1, "pointerdown", { pointerType: "mouse" });
			await userEvent.unhover(link1);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-1").query()).toBe(null);
			});
		});

		it("does not restore focus to the trigger when closed via hover", async () => {
			await render(NavigationMenuDemo);
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(OPEN_DELAY);

			const popup = await vi.waitFor(() => page.getByTestId("popup-1").element());
			expect(trigger).toHaveAttribute("aria-expanded", "true");

			dispatch(trigger, "mouseleave");
			dispatch(popup, "mouseleave");
			await rest(50);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-1").query()).toBe(null);
			});
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).not.toHaveFocus();
		});
	});

	describe("patient click threshold", () => {
		it("stays open if hovered then clicked within the patient threshold", async () => {
			await render(NavigationMenuDemo);
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(OPEN_DELAY);

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "true");

			dispatch(trigger, "click");
			await settle();

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
		});

		it("closes if hovered then clicked after the patient threshold", async () => {
			await render(NavigationMenuDemo);
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(OPEN_DELAY);

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "true");

			await rest(PATIENT_CLICK_THRESHOLD);

			dispatch(trigger, "click");
			await settle();

			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "false");
		});
	});

	describe("prop: delay", () => {
		it("respects custom delay value", async () => {
			const customDelay = 100;
			await render(NavigationMenuDemo, { delay: customDelay });
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(customDelay - 25);

			// Menu shouldn't be open yet since we're before the delay
			expect(page.getByTestId("popup-1").query()).toBe(null);

			await rest(50);

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
		});
	});

	describe("prop: closeDelay", () => {
		it("respects custom closeDelay value", async () => {
			const customCloseDelay = 100;
			await render(NavigationMenuDemo, { closeDelay: customCloseDelay });
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(OPEN_DELAY);
			expect(page.getByTestId("popup-1").query()).not.toBe(null);

			dispatch(trigger, "mouseleave");
			await rest(customCloseDelay - 25);

			expect(page.getByTestId("popup-1").query()).not.toBe(null);

			// Complete the closeDelay
			await rest(50);

			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "false");
		});
	});

	describe("pointer-events scope in Safari", () => {
		it("blocks top-level pointer events for hover-open menus", async () => {
			await render(NavigationMenuDemo);
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(OPEN_DELAY);

			const topLevelList = trigger.closest("ul") as HTMLElement;

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(topLevelList.style.pointerEvents).toBe("none");
			expect(document.body.style.pointerEvents).toBe("");
		});

		it("keeps nested safePolygon pointer events scoped on WebKit", async () => {
			await render(NavigationMenuInlineNested);
			const trigger1 = page.getByTestId("trigger-1").element();

			dispatch(trigger1, "mouseenter");
			dispatch(trigger1, "mousemove");
			await rest(OPEN_DELAY);

			const nestedList = page.getByTestId("inline-nested-list").element();
			const nestedTrigger1 = page.getByTestId("nested-trigger-1").element();
			const nestedViewport = page.getByTestId("inline-nested-viewport").element();

			mockBoundingClientRect(nestedTrigger1, { x: 0, y: 40, width: 100, height: 40 });
			mockBoundingClientRect(nestedViewport, { x: 200, y: 0, width: 300, height: 300 });
			dispatch(nestedTrigger1, "mouseenter");

			expect(nestedList.style.pointerEvents).toBe("none");
			expect(document.body.style.pointerEvents).toBe("");
		});
	});
});
