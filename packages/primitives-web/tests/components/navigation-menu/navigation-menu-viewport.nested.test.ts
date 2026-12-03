// NavigationMenu.Viewport of a nested menu that has no Positioner: its content shows in the Viewport inside
// the parent popup. The pointer's events run under fake time; the geometry the safe polygon reads is mocked.
import { NAVIGATION_MENU_OPEN_DELAY as OPEN_DELAY } from "@sohedra/primitives-core/navigation-menu";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import { mockBoundingClientRect } from "../../kit/kit-measure.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import NavigationMenuInlineNested from "./fixtures/navigation-menu-inline-nested.svelte";
import NavigationMenuInlineVariants from "./fixtures/navigation-menu-inline-variants.svelte";

const falsyNavigationMenuValueCases = [
	["0", 0],
	["empty string", ""],
	["false", false],
] as const;

describe("NavigationMenu.Viewport", () => {
	useFakeTime();

	describe("in a nested menu without a Positioner", () => {
		async function hover(element: Element) {
			dispatch(element, "mouseenter");
			dispatch(element, "mousemove");
			await rest(OPEN_DELAY);
		}

		it("renders viewport content correctly for inline nested menu", async () => {
			await render(NavigationMenuInlineNested);
			await hover(page.getByTestId("trigger-1").element());

			const popup1 = page.getByTestId("popup-1").element();
			expect(page.elementLocator(popup1).getByTestId("nested-trigger-1").element()).toHaveAttribute(
				"aria-expanded",
				"true",
			);
			expect(page.getByTestId("nested-popup-1").element()).not.toBe(null);
			expect(page.getByText("Nested Link 1", { exact: true }).element()).not.toBe(null);
		});

		it("switches content in viewport when hovering different nested triggers", async () => {
			await render(NavigationMenuInlineNested);
			await hover(page.getByTestId("trigger-1").element());

			const popup1 = page.getByTestId("popup-1").element();
			const nestedTrigger1 = page.elementLocator(popup1).getByTestId("nested-trigger-1").element();
			const nestedTrigger2 = page.elementLocator(popup1).getByTestId("nested-trigger-2").element();

			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");
			expect(page.getByTestId("nested-popup-1").element()).not.toBe(null);

			await hover(nestedTrigger2);

			expect(nestedTrigger2).toHaveAttribute("aria-expanded", "true");
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("nested-popup-2").element()).not.toBe(null);
			expect(page.getByTestId("nested-popup-1").query()).toBe(null);

			await hover(nestedTrigger1);

			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");
			expect(nestedTrigger2).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("nested-popup-1").element()).not.toBe(null);
			expect(page.getByTestId("nested-popup-2").query()).toBe(null);
		});

		it("scopes inline safePolygon pointer events to the submenu list while traversing to the viewport", async () => {
			await render(NavigationMenuInlineNested);
			await hover(page.getByTestId("trigger-1").element());

			const nestedList = page.getByTestId("inline-nested-list").element();
			const nestedTrigger1 = page.getByTestId("nested-trigger-1").element();
			const nestedViewport = page.getByTestId("inline-nested-viewport").element();

			mockBoundingClientRect(nestedTrigger1, { x: 0, y: 40, width: 100, height: 40 });
			mockBoundingClientRect(nestedViewport, { x: 200, y: 0, width: 300, height: 300 });
			dispatch(nestedTrigger1, "mouseenter");

			expect(nestedList.style.pointerEvents).toBe("none");

			dispatch(nestedTrigger1, "mouseleave", { clientX: 98, clientY: 60 });

			expect(nestedList.style.pointerEvents).toBe("none");
			expect(document.body.style.pointerEvents).toBe("");

			dispatch(document, "mousemove", { clientX: 150, clientY: 80 });
			await settle();

			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");
			expect(page.getByTestId("nested-popup-1").element()).not.toBe(null);
			expect(nestedList.style.pointerEvents).toBe("none");

			dispatch(nestedViewport, "mouseenter");
			await settle();

			expect(nestedList.style.pointerEvents).toBe("");
		});

		it.each([
			[
				"right",
				{ x: 0, y: 0, width: 100, height: 100 },
				{ x: 120, y: 0, width: 100, height: 100 },
				{ clientX: 100, clientY: 50 },
				{ clientX: 110, clientY: 50 },
			],
			[
				"left",
				{ x: 0, y: 0, width: 100, height: 100 },
				{ x: -120, y: 0, width: 100, height: 100 },
				{ clientX: 0, clientY: 50 },
				{ clientX: -10, clientY: 50 },
			],
			[
				"bottom",
				{ x: 0, y: 0, width: 100, height: 100 },
				{ x: 0, y: 120, width: 100, height: 100 },
				{ clientX: 50, clientY: 100 },
				{ clientX: 50, clientY: 110 },
			],
			[
				"top",
				{ x: 0, y: 0, width: 100, height: 100 },
				{ x: 0, y: -120, width: 100, height: 100 },
				{ clientX: 50, clientY: 0 },
				{ clientX: 50, clientY: -10 },
			],
		] as const)(
			"keeps an inline submenu open while traversing toward a viewport on the %s",
			async (_placement, triggerRect, viewportRect, leavePoint, traversePoint) => {
				await render(NavigationMenuInlineNested, { nestedDefaultValue: null });
				await hover(page.getByTestId("trigger-1").element());

				const nestedTrigger = page.getByTestId("nested-trigger-1").element();
				const nestedViewport = page.getByTestId("inline-nested-viewport").element();
				const nestedList = page.getByTestId("inline-nested-list").element();
				mockBoundingClientRect(nestedTrigger, triggerRect);
				mockBoundingClientRect(nestedViewport, viewportRect);

				await hover(nestedTrigger);

				expect(nestedTrigger).toHaveAttribute("aria-expanded", "true");
				expect(nestedList.style.pointerEvents).toBe("none");
				dispatch(nestedTrigger, "mouseleave", leavePoint);
				dispatch(document, "mousemove", traversePoint);
				expect(nestedList.style.pointerEvents).toBe("none");
				await rest(50); // closeDelay
				await settle();

				expect(nestedTrigger).toHaveAttribute("aria-expanded", "true");
				expect(page.getByTestId("nested-popup-1").query()).not.toBe(null);
			},
		);

		it("clears inline safePolygon pointer events when the pointer leaves the traversal path", async () => {
			await render(NavigationMenuInlineNested);
			await hover(page.getByTestId("trigger-1").element());

			const nestedList = page.getByTestId("inline-nested-list").element();
			const nestedTrigger1 = page.getByTestId("nested-trigger-1").element();
			const nestedViewport = page.getByTestId("inline-nested-viewport").element();

			mockBoundingClientRect(nestedTrigger1, { x: 0, y: 40, width: 100, height: 40 });
			mockBoundingClientRect(nestedViewport, { x: 200, y: 0, width: 300, height: 300 });
			dispatch(nestedTrigger1, "mouseenter");

			expect(nestedList.style.pointerEvents).toBe("none");

			dispatch(nestedTrigger1, "mouseleave", { clientX: 98, clientY: 60 });
			expect(nestedList.style.pointerEvents).toBe("none");

			dispatch(document, "mousemove", { clientX: 40, clientY: 220 });
			await settle();

			expect(nestedList.style.pointerEvents).toBe("");
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");
			expect(page.getByTestId("nested-popup-1").element()).not.toBe(null);
		});

		it("keeps inline safePolygon pointer events when returning to the original trigger before traversing again", async () => {
			await render(NavigationMenuInlineNested);
			await hover(page.getByTestId("trigger-1").element());

			const nestedList = page.getByTestId("inline-nested-list").element();
			const nestedTrigger1 = page.getByTestId("nested-trigger-1").element();
			const nestedTrigger2 = page.getByTestId("nested-trigger-2").element();
			const nestedViewport = page.getByTestId("inline-nested-viewport").element();

			mockBoundingClientRect(nestedTrigger1, { x: 0, y: 40, width: 100, height: 40 });
			mockBoundingClientRect(nestedTrigger2, { x: 0, y: 100, width: 100, height: 40 });
			mockBoundingClientRect(nestedViewport, { x: 200, y: 0, width: 300, height: 300 });

			dispatch(nestedTrigger1, "mouseenter");
			dispatch(nestedTrigger1, "mouseleave", { clientX: 98, clientY: 60 });
			dispatch(document, "mousemove", { clientX: 150, clientY: 80 });
			await settle();
			dispatch(nestedViewport, "mouseenter");
			await settle();

			await hover(nestedTrigger2);
			await hover(nestedTrigger1);

			expect(nestedList.style.pointerEvents).toBe("none");

			dispatch(nestedTrigger1, "mouseleave", { clientX: 98, clientY: 60 });
			dispatch(document, "mousemove", { clientX: 150, clientY: 80 });
			await settle();

			expect(nestedList.style.pointerEvents).toBe("none");
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");
			expect(nestedTrigger2).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("nested-popup-1").element()).not.toBe(null);
			expect(page.getByTestId("nested-popup-2").query()).toBe(null);
		});

		it("closes inline nested viewport when parent menu closes", async () => {
			await render(NavigationMenuInlineNested);
			const trigger1 = page.getByTestId("trigger-1").element();
			await hover(trigger1);

			const popup1 = page.getByTestId("popup-1").element();
			expect(page.elementLocator(popup1).getByTestId("nested-trigger-1").element()).toHaveAttribute(
				"aria-expanded",
				"true",
			);
			expect(page.getByTestId("nested-popup-1").element()).not.toBe(null);

			dispatch(trigger1, "mouseleave");
			dispatch(popup1, "mouseleave");
			await rest(50); // closeDelay
			await settle();

			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(page.getByTestId("nested-popup-1").query()).toBe(null);
			expect(trigger1).toHaveAttribute("aria-expanded", "false");
		});

		it("maintains inline viewport state when hovering between triggers and content", async () => {
			await render(NavigationMenuInlineNested);
			await hover(page.getByTestId("trigger-1").element());

			const popup1 = page.getByTestId("popup-1").element();
			const nestedTrigger2 = page.elementLocator(popup1).getByTestId("nested-trigger-2").element();
			await hover(nestedTrigger2);

			expect(nestedTrigger2).toHaveAttribute("aria-expanded", "true");
			const nestedPopup2 = page.getByTestId("nested-popup-2").element();

			dispatch(nestedPopup2, "mouseenter");
			dispatch(nestedPopup2, "mousemove");
			await settle();

			expect(nestedTrigger2).toHaveAttribute("aria-expanded", "true");
			expect(page.getByTestId("nested-popup-2").element()).not.toBe(null);

			dispatch(nestedTrigger2, "mouseenter");
			dispatch(nestedTrigger2, "mousemove");
			await settle();

			expect(nestedTrigger2).toHaveAttribute("aria-expanded", "true");
			expect(page.getByTestId("nested-popup-2").element()).not.toBe(null);
		});

		it("handles click interactions on inline nested menu triggers", async () => {
			await render(NavigationMenuInlineNested);
			dispatch(page.getByTestId("trigger-1"), "click");
			await settle();

			const popup1 = page.getByTestId("popup-1").element();
			const nestedTrigger1 = page.elementLocator(popup1).getByTestId("nested-trigger-1").element();
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");

			const nestedTrigger2 = page.elementLocator(popup1).getByTestId("nested-trigger-2").element();
			dispatch(nestedTrigger2, "click");
			await settle();

			expect(nestedTrigger2).toHaveAttribute("aria-expanded", "true");
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("nested-popup-2").element()).not.toBe(null);
			expect(page.getByTestId("nested-popup-1").query()).toBe(null);

			dispatch(nestedTrigger2, "click");
			await settle();

			expect(nestedTrigger2).toHaveAttribute("aria-expanded", "true");
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("nested-popup-2").query()).not.toBe(null);
			expect(page.getByTestId("nested-popup-1").query()).toBe(null);
		});

		it.each(falsyNavigationMenuValueCases)(
			"treats a falsy value (%s) as open for inline nested trigger interactions",
			async (_label, itemValue) => {
				await render(NavigationMenuInlineNested, {
					nestedDefaultValue: itemValue,
					nestedItem1Value: itemValue,
				});
				dispatch(page.getByTestId("trigger-1"), "click");
				await settle();

				const popup1 = page.getByTestId("popup-1").element();
				const nestedTrigger1 = page
					.elementLocator(popup1)
					.getByTestId("nested-trigger-1")
					.element();
				expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");
				expect(page.getByTestId("nested-popup-1").query()).not.toBe(null);

				dispatch(nestedTrigger1, "click");
				await settle();

				expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");
				expect(page.getByTestId("nested-popup-1").query()).not.toBe(null);
			},
		);

		it("propagates a nested close with a falsy open value to the parent root", async () => {
			await render(NavigationMenuInlineNested, {
				nestedDefaultValue: false,
				nestedItem1Value: false,
				nestedLinkCloseOnClick: true,
			});
			const trigger1 = page.getByTestId("trigger-1").element();

			dispatch(trigger1, "click");
			await settle();

			const popup1 = page.getByTestId("popup-1").element();
			expect(page.elementLocator(popup1).getByTestId("nested-trigger-1").element()).toHaveAttribute(
				"aria-expanded",
				"true",
			);

			dispatch(page.getByText("Nested Link 1", { exact: true }), "click");
			await settle();

			expect(trigger1).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("popup-1").query()).toBe(null);
		});

		it("allows arrow key navigation to submenu triggers", async () => {
			await render(NavigationMenuInlineNested);
			dispatch(page.getByTestId("trigger-1"), "click");
			await settle();

			const popup1 = page.getByTestId("popup-1").element();
			const link1 = page.getByText("Link 1", { exact: true }).element();
			focusVisibly(link1);
			await settle();

			await userEvent.keyboard("{ArrowDown}");
			const nestedTrigger1 = page.elementLocator(popup1).getByTestId("nested-trigger-1").element();
			expect(nestedTrigger1).toHaveFocus();

			await userEvent.keyboard("{ArrowDown}");
			const nestedTrigger2 = page.elementLocator(popup1).getByTestId("nested-trigger-2").element();
			expect(nestedTrigger2).toHaveFocus();

			await userEvent.keyboard("{ArrowUp}");
			expect(nestedTrigger1).toHaveFocus();

			await userEvent.keyboard("{ArrowUp}");
			expect(link1).toHaveFocus();
		});

		it("allows arrow key navigation with 3+ levels of nesting", async () => {
			await render(NavigationMenuInlineVariants, { variant: "deep" });
			dispatch(page.getByTestId("trigger-1"), "click");
			await settle();

			expect(page.getByTestId("content-1").element()).not.toBe(null);

			const link1 = page.getByTestId("link-1").element();
			focusVisibly(link1);
			await settle();

			await userEvent.keyboard("{ArrowDown}");
			const level2Trigger1 = page.getByTestId("level2-trigger-1").element();
			expect(level2Trigger1).toHaveFocus();

			await userEvent.keyboard("{ArrowDown}");
			const level2Trigger2 = page.getByTestId("level2-trigger-2").element();
			expect(level2Trigger2).toHaveFocus();

			await userEvent.keyboard("{ArrowUp}");
			expect(level2Trigger1).toHaveFocus();

			await userEvent.keyboard("{ArrowUp}");
			expect(link1).toHaveFocus();

			const level2Content1 = page.getByTestId("level2-content-1").element();
			const level2Link1 = page
				.elementLocator(level2Content1)
				.getByTestId("level2-link-1")
				.element();
			focusVisibly(level2Link1);
			await settle();

			await userEvent.keyboard("{ArrowDown}");
			const level3Trigger1 = page.getByTestId("level3-trigger-1").element();
			expect(level3Trigger1).toHaveFocus();

			await userEvent.keyboard("{ArrowDown}");
			const level3Trigger2 = page.getByTestId("level3-trigger-2").element();
			expect(level3Trigger2).toHaveFocus();

			await userEvent.keyboard("{ArrowUp}");
			expect(level3Trigger1).toHaveFocus();

			await userEvent.keyboard("{ArrowUp}");
			expect(level2Link1).toHaveFocus();
		});

		it("tabs from the last link of the last nested panel to the next top-level trigger", async () => {
			await render(NavigationMenuInlineVariants, { variant: "tab-boundary" });

			await userEvent.click(page.getByTestId("trigger-1").element());
			await settle();

			const nestedLastLink = page.getByTestId("nested-last-link").element();
			focusVisibly(nestedLastLink);
			await settle();
			expect(nestedLastLink).toHaveFocus();

			await userEvent.tab();

			expect(page.getByTestId("trigger-2").element()).toHaveFocus();
			expect(page.getByTestId("nested-popup-2").element()).not.toBe(null);
			expect(page.getByTestId("nested-trigger-2").element()).toHaveAttribute(
				"aria-expanded",
				"true",
			);
		});

		it("tabs between nested triggers and links without opening inactive panels", async () => {
			await render(NavigationMenuInlineVariants, { variant: "tab-flow" });

			await userEvent.click(page.getByTestId("trigger-product").element());
			await settle();

			const nestedDevelopersTrigger = page.getByTestId("nested-trigger-developers").element();
			focusVisibly(nestedDevelopersTrigger);
			await settle();
			expect(nestedDevelopersTrigger).toHaveFocus();

			await userEvent.tab();
			expect(page.getByTestId("nested-link-get-started").element()).toHaveFocus();

			await userEvent.tab({ shift: true });
			expect(nestedDevelopersTrigger).toHaveFocus();

			await userEvent.tab();
			expect(page.getByTestId("nested-link-get-started").element()).toHaveFocus();

			await userEvent.tab();
			expect(page.getByTestId("nested-link-composition").element()).toHaveFocus();

			await userEvent.tab();
			expect(page.getByTestId("nested-trigger-design-systems").element()).toHaveFocus();
			expect(page.getByTestId("nested-popup-design-systems").query()).toBe(null);

			await userEvent.tab();
			expect(page.getByText("Engineering Leads", { exact: true }).element()).toHaveFocus();
		});

		it("returns to the last inline submenu item when shift+tabbing after leaving it", async () => {
			await render(NavigationMenuInlineVariants, { variant: "tab-flow" });

			await userEvent.click(page.getByTestId("trigger-product").element());
			await settle();

			await userEvent.tab();
			expect(page.getByTestId("nested-trigger-developers").element()).toHaveFocus();

			await userEvent.tab();
			expect(page.getByTestId("nested-link-get-started").element()).toHaveFocus();

			await userEvent.tab();
			expect(page.getByTestId("nested-link-composition").element()).toHaveFocus();

			await userEvent.tab();
			expect(page.getByTestId("nested-trigger-design-systems").element()).toHaveFocus();

			await userEvent.tab({ shift: true });
			expect(page.getByTestId("nested-link-composition").element()).toHaveFocus();
		});
	});
});
