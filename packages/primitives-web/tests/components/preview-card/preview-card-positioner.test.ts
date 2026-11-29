// PreviewCard.Positioner: the error outside a Portal, a closing card leaving the focus order, and a
// wrapped link the card anchors to by the line under the pointer. Its offsets and collisions run in
// the positioner suite (preview-card.conformance.test.ts).
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { useFakeTime } from "../../kit/kit-time.js";
import PreviewCardClosing from "./fixtures/preview-card-closing.svelte";
import PreviewCardCustomAnchor from "./fixtures/preview-card-custom-anchor.svelte";
import PreviewCardMisplaced from "./fixtures/preview-card-misplaced.svelte";
import PreviewCardMultilineTrigger from "./fixtures/preview-card-multiline-trigger.svelte";
import PreviewCardSwitch from "./fixtures/preview-card-switch.svelte";

type RectLike = {
	left: number;
	top: number;
	right: number;
	bottom: number;
	width: number;
	height: number;
};

function expectWithin(actual: number, expected: number, tolerance = 2) {
	expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
}

/** The real pointer over `element` at the page point (`clientX`, `clientY`). */
async function hoverAt(element: Element, clientX: number, clientY: number) {
	const box = element.getBoundingClientRect();
	await userEvent.hover(element, { position: { x: clientX - box.left, y: clientY - box.top } });
}

/** The pointer's events at a point of an element whose line boxes the case mocks. */
function sendHoverAt(element: Element, clientX: number, clientY: number) {
	dispatch(element, "mouseenter", { clientX, clientY });
	dispatch(element, "mousemove", { clientX, clientY });
}

// These overrides are safe because each test renders fresh trigger elements before mocking them.
function mockClientRects(element: Element, rects: RectLike[]) {
	const left = Math.min(...rects.map((rect) => rect.left));
	const top = Math.min(...rects.map((rect) => rect.top));
	const right = Math.max(...rects.map((rect) => rect.right));
	const bottom = Math.max(...rects.map((rect) => rect.bottom));
	const boundingRect = DOMRect.fromRect({
		x: left,
		y: top,
		width: right - left,
		height: bottom - top,
	});

	Object.defineProperty(element, "getClientRects", {
		configurable: true,
		value: () =>
			rects.map((rect) =>
				DOMRect.fromRect({
					x: rect.left,
					y: rect.top,
					width: rect.width,
					height: rect.height,
				}),
			),
	});

	Object.defineProperty(element, "getBoundingClientRect", {
		configurable: true,
		value: () => boundingRect,
	});
}

describe("PreviewCard.Positioner", () => {
	it("throws a descriptive error when rendered outside PreviewCard.Portal", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(
				render(PreviewCardMisplaced, { variant: "positioner-without-portal" }),
			).rejects.toThrow(
				"Sohedra: <PreviewCard.Positioner> must be placed within <PreviewCard.Portal>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("while the card animates out", () => {
		it("is inert, so its content leaves the focus order and the accessibility tree", async () => {
			await render(PreviewCardClosing);
			const positioner = page.getByTestId("positioner");
			await expect.element(positioner).not.toHaveAttribute("inert");
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			await userEvent.keyboard("{Escape}");

			await expect.element(page.getByTestId("popup")).toHaveAttribute("data-ending-style");
			await expect.element(positioner).toHaveAttribute("inert");
		});
	});

	describe("a multiline inline trigger", () => {
		afterEach(() => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
			window.scrollTo(0, 0);
			document.documentElement.style.height = "";
			document.body.style.height = "";
			document.body.style.margin = "";
		});

		it("positions the popup relative to the hovered line of a multiline trigger", async () => {
			await render(PreviewCardMultilineTrigger);

			const trigger = page.getByTestId("trigger").element();
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(2);

			// Enter over the second line so opening on hover uses the correct inline rect.
			const secondLineRect = triggerRects[1]!;
			const secondLineCenterX = secondLineRect.left + secondLineRect.width / 2;
			const secondLineCenterY = secondLineRect.top + secondLineRect.height / 2;

			await hoverAt(trigger, secondLineCenterX, secondLineCenterY);

			const positioner = page.getByTestId("positioner").element();
			await vi.waitFor(() => {
				expect(positioner).toBeVisible();
			});

			// The positioner should be positioned relative to the second line,
			// not the first line or the bounding client rect.
			// y-coordinate should be close to the second line's bottom + sideOffset
			const expectedY = secondLineRect.bottom + 5;

			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, expectedY);
			});

			// x-coordinate should also be relative to where we hovered on the second line
			const { x: positionerX } = positioner.getBoundingClientRect();
			expect(positionerX).toBeGreaterThanOrEqual(secondLineRect.left - 10);
			expect(positionerX).toBeLessThanOrEqual(secondLineRect.right + 10);
		});

		describe("with delayed opening", () => {
			useFakeTime();

			it("uses the latest hovered line", async () => {
				await render(PreviewCardMultilineTrigger, { trigger: { delay: 100 } });

				const trigger = page.getByTestId("trigger").element();
				const triggerRects = trigger.getClientRects();

				expect(triggerRects.length).toBeGreaterThan(2);

				const firstLineRect = triggerRects[0]!;
				const secondLineRect = triggerRects[1]!;

				dispatch(trigger, "mouseenter", {
					clientX: firstLineRect.left + firstLineRect.width / 2,
					clientY: firstLineRect.top + firstLineRect.height / 2,
				});
				dispatch(trigger, "mousemove", {
					clientX: firstLineRect.left + firstLineRect.width / 2,
					clientY: firstLineRect.top + firstLineRect.height / 2,
				});
				dispatch(trigger, "mousemove", {
					clientX: secondLineRect.left + secondLineRect.width / 2,
					clientY: secondLineRect.top + secondLineRect.height / 2,
				});

				expect(page.getByTestId("positioner").query()).toBe(null);

				await vi.advanceTimersByTimeAsync(100);
				await settle();
				await vi.advanceTimersByTimeAsync(16);
				await settle();

				const positioner = page.getByTestId("positioner").element();
				expectWithin(positioner.getBoundingClientRect().y, secondLineRect.bottom + 5);
			});
		});

		it("keeps the popup aligned after page scroll", async () => {
			document.documentElement.style.height = "4000px";
			document.body.style.height = "4000px";
			document.body.style.margin = "0";

			await render(PreviewCardMultilineTrigger, { spacers: true });

			window.scrollTo(0, 1000);

			await vi.waitFor(() => {
				expect(window.scrollY).toBe(1000);
			});

			const trigger = page.getByTestId("trigger").element();
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(1);

			const secondLineRect = triggerRects[1]!;
			const secondLineCenterX = secondLineRect.left + secondLineRect.width / 2;
			const secondLineCenterY = secondLineRect.top + secondLineRect.height / 2;

			await hoverAt(trigger, secondLineCenterX, secondLineCenterY);

			const positioner = page.getByTestId("positioner").element();
			await vi.waitFor(() => {
				expect(positioner).toBeVisible();
			});

			const expectedY = secondLineRect.bottom + 5;

			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, expectedY);
			});

			const { x: positionerX } = positioner.getBoundingClientRect();
			expect(positionerX).toBeGreaterThanOrEqual(secondLineRect.left - 10);
			expect(positionerX).toBeLessThanOrEqual(secondLineRect.right + 10);
		});

		it("stays anchored to the opened line while already open", async () => {
			let positionUpdateCount = 0;
			await render(PreviewCardMultilineTrigger, {
				positioner: {
					sideOffset: () => {
						positionUpdateCount += 1;
						return 5;
					},
				},
			});

			const trigger = page.getByTestId("trigger").element();
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(2);

			const firstLineRect = triggerRects[0]!;
			const secondLineRect = triggerRects[1]!;

			await hoverAt(
				trigger,
				firstLineRect.left + firstLineRect.width / 2,
				firstLineRect.top + firstLineRect.height / 2,
			);

			const positioner = page.getByTestId("positioner").element();
			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, firstLineRect.bottom + 5);
			});
			const positionUpdateCountBeforeReentry = positionUpdateCount;

			// The pointer leaves and comes back at the second line as events: the case is where it
			// comes back, which a real move reaches through the page and the card first.
			dispatch(trigger, "mouseleave");
			sendHoverAt(
				trigger,
				secondLineRect.left + secondLineRect.width / 2,
				secondLineRect.top + secondLineRect.height / 2,
			);

			window.dispatchEvent(new Event("resize"));
			await vi.waitFor(() => {
				expect(positionUpdateCount).toBeGreaterThan(positionUpdateCountBeforeReentry);
			});

			expectWithin(positioner.getBoundingClientRect().y, firstLineRect.bottom + 5);
		});

		it("re-anchors to a newly entered line while reopening during close transition", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const style = `
			@keyframes preview-card-inline-reentry-close-transition {
				from { opacity: 1; }
				to { opacity: 0.01; }
			}
			[data-testid="popup"][data-ending-style] {
				animation: preview-card-inline-reentry-close-transition 1000ms linear forwards;
			}
		`;

			await render(PreviewCardMultilineTrigger, {
				css: style,
				trigger: { closeDelay: 0 },
				popup: { "data-testid": "popup" } as never,
			});

			const trigger = page.getByTestId("trigger").element();
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(2);

			const firstLineRect = triggerRects[0]!;
			const secondLineRect = triggerRects[1]!;

			await hoverAt(
				trigger,
				firstLineRect.left + firstLineRect.width / 2,
				firstLineRect.top + firstLineRect.height / 2,
			);

			const positioner = page.getByTestId("positioner").element();
			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, firstLineRect.bottom + 5);
			});

			// The leave and the re-entry at the second line are events, as above.
			dispatch(trigger, "mouseleave");
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").element()).toHaveAttribute("data-ending-style");
			});

			dispatch(trigger, "mousemove", {
				clientX: secondLineRect.left + secondLineRect.width / 2,
				clientY: secondLineRect.top + secondLineRect.height / 2,
			});
			dispatch(trigger, "mouseenter", {
				clientX: secondLineRect.left + secondLineRect.width / 2,
				clientY: secondLineRect.top + secondLineRect.height / 2,
			});

			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, secondLineRect.bottom + 5);
			});
		});

		it("re-anchors to a newly entered line when the pointer comes back while the card fades out", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			await render(PreviewCardMultilineTrigger, {
				css: `[data-testid="popup"][data-ending-style] { transition: opacity 1000ms linear; opacity: 0; }`,
				trigger: { closeDelay: 0 },
				popup: { "data-testid": "popup" } as never,
			});
			const trigger = page.getByTestId("trigger").element();
			const [firstLineRect, secondLineRect] = trigger.getClientRects();
			await hoverAt(
				trigger,
				firstLineRect!.left + firstLineRect!.width / 2,
				firstLineRect!.top + firstLineRect!.height / 2,
			);
			const positioner = page.getByTestId("positioner").element();
			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, firstLineRect!.bottom + 5);
			});

			// The leave and the re-entry at the second line are events, as above. The pointer comes
			// back once the fade shows, long after the first opening was positioned.
			dispatch(trigger, "mouseleave");
			await vi.waitFor(() => {
				expect(Number(getComputedStyle(popup).opacity)).toBeLessThan(0.8);
			});
			sendHoverAt(
				trigger,
				secondLineRect!.left + secondLineRect!.width / 2,
				secondLineRect!.top + secondLineRect!.height / 2,
			);

			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, secondLineRect!.bottom + 5);
			});
		});

		it("positions the popup relative to the side-aligned rect when open is controlled", async () => {
			const sideOffset = 5;
			const inlinePopupHeight = 40;

			await render(PreviewCardMultilineTrigger, {
				root: { open: true },
				positioner: { sideOffset },
				popup: { style: `width: 80px; height: ${inlinePopupHeight}px` },
			});

			const trigger = page.getByTestId("trigger").element();
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(1);

			const targetRect = triggerRects[triggerRects.length - 1]!;
			const expectedY = targetRect.bottom + sideOffset;
			const positioner = page.getByTestId("positioner").element();

			await vi.waitFor(() => {
				expect(positioner).toBeVisible();
			});

			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, expectedY);
			});

			const { x: positionerX } = positioner.getBoundingClientRect();
			expect(positionerX).toBeGreaterThanOrEqual(targetRect.left - 10);
			expect(positionerX).toBeLessThanOrEqual(targetRect.right + 10);
		});

		it("clears hovered-line coords after close before controlled reopen of the same trigger", async () => {
			const sideOffset = 5;

			await render(PreviewCardMultilineTrigger, {
				controlled: "buttons",
				trigger: { id: "trigger" },
				keepMounted: true,
				positioner: { sideOffset },
			});
			const trigger = page.getByTestId("trigger").element();
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(2);

			const secondLineRect = triggerRects[1]!;
			await hoverAt(
				trigger,
				secondLineRect.left + secondLineRect.width / 2,
				secondLineRect.top + secondLineRect.height / 2,
			);

			const positioner = page.getByTestId("positioner").element();
			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, secondLineRect.bottom + sideOffset);
			});

			await userEvent.click(page.getByRole("button", { name: "Close" }));
			await vi.waitFor(() => {
				expect(positioner).toHaveAttribute("hidden");
			});

			await userEvent.click(page.getByRole("button", { name: "Open" }));

			const targetRect = triggerRects[triggerRects.length - 1]!;
			await vi.waitFor(() => {
				expect(positioner).toBeVisible();
			});

			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, targetRect.bottom + sideOffset);
			});
		});

		it("ignores stale hovered coords when a controlled trigger switch reuses the popup", async () => {
			await render(PreviewCardSwitch);
			const trigger1 = page.getByTestId("trigger-1").element();
			const trigger2 = page.getByTestId("trigger-2").element();

			mockClientRects(trigger1, [
				{ left: 180, top: 0, right: 220, bottom: 10, width: 40, height: 10 },
				{ left: 100, top: 20, right: 160, bottom: 30, width: 60, height: 10 },
			]);
			mockClientRects(trigger2, [
				{ left: 180, top: 100, right: 220, bottom: 110, width: 40, height: 10 },
				{ left: 100, top: 120, right: 160, bottom: 130, width: 60, height: 10 },
			]);

			sendHoverAt(trigger1, 200, 5);

			await vi.waitFor(() => {
				expect(page.getByTestId("positioner").element()).toBeVisible();
			});

			await userEvent.click(page.getByRole("button", { name: "Switch" }));

			const positioner = page.getByTestId("positioner").element();

			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, 135);
			});

			const { x: positionerX } = positioner.getBoundingClientRect();
			expect(positionerX).toBeGreaterThanOrEqual(90);
			expect(positionerX).toBeLessThanOrEqual(170);
		});

		it("uses the hovered line with a custom anchor in a clipped keepMounted portal", async () => {
			document.body.style.margin = "0";

			await render(PreviewCardCustomAnchor);
			const portalContainer = page.getByTestId("portal-container").element();
			const trigger = page.getByTestId("trigger").element();
			const positioner = page.getByTestId("positioner").element();

			mockClientRects(trigger, [
				{ left: 180, top: 80, right: 220, bottom: 90, width: 40, height: 10 },
				{ left: 0, top: 100, right: 60, bottom: 110, width: 60, height: 10 },
			]);

			sendHoverAt(trigger, 30, 105);

			await vi.waitFor(() => {
				expect(positioner).toBeVisible();
			});

			expect(portalContainer).toContainElement(positioner);

			await vi.waitFor(() => {
				expect(positioner).toHaveAttribute("data-side", "top");
			});

			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, 55);
			});
		});

		it("positions the popup relative to the side-aligned rect when opened via focus", async () => {
			const sideOffset = 5;
			const inlinePopupHeight = 40;
			await render(PreviewCardMultilineTrigger, {
				wrapperStyle: "width: 140px; margin-top: 100px",
				trigger: { tabindex: 0 },
				positioner: { side: "top", sideOffset },
				popup: { style: `width: 80px; height: ${inlinePopupHeight}px` },
			});

			const trigger = page.getByTestId("trigger").element();
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(1);

			const targetRect = triggerRects[0]!;
			const expectedY = targetRect.top - inlinePopupHeight - sideOffset;

			await userEvent.tab();

			const positioner = page.getByTestId("positioner").element();

			await vi.waitFor(() => {
				expect(positioner).toBeVisible();
			});

			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, expectedY);
			});

			const { x: positionerX } = positioner.getBoundingClientRect();
			expect(positionerX).toBeGreaterThanOrEqual(targetRect.left - 10);
			expect(positionerX).toBeLessThanOrEqual(targetRect.right + 10);
		});

		it("clears hovered-line coords when opened via focus", async () => {
			const sideOffset = 5;
			const inlinePopupHeight = 40;

			await render(PreviewCardMultilineTrigger, {
				controlled: "focus",
				wrapperStyle: "width: 140px; margin-top: 100px",
				trigger: { id: "trigger", tabindex: 0 },
				keepMounted: true,
				positioner: { side: "top", sideOffset },
				popup: { style: `width: 80px; height: ${inlinePopupHeight}px` },
			});
			const trigger = page.getByTestId("trigger").element();
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(2);

			const secondLineRect = triggerRects[1]!;
			await hoverAt(
				trigger,
				secondLineRect.left + secondLineRect.width / 2,
				secondLineRect.top + secondLineRect.height / 2,
			);

			const targetRect = triggerRects[0]!;
			const expectedY = targetRect.top - inlinePopupHeight - sideOffset;

			await userEvent.tab();

			const positioner = page.getByTestId("positioner").element();

			await vi.waitFor(() => {
				expect(positioner).toBeVisible();
			});

			await vi.waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, expectedY);
			});
		});
	});
});
