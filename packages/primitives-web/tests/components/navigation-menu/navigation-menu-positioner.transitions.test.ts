// NavigationMenu.Positioner's size and instant state through a resize, a switch between triggers and an
// exit: the size variables and `data-instant`. Sizes and animations are mocked.
import { NAVIGATION_MENU_OPEN_DELAY as OPEN_DELAY } from "@sohedra/primitives-core/navigation-menu";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import {
	defineSize,
	getPopupSizeVars,
	mockAnimations,
	mockResizeObserver,
	primeOpenPopupSize,
} from "../../kit/kit-measure.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import NavigationMenuSizing from "./fixtures/navigation-menu-sizing.svelte";

type Calls = Array<[property: string, value: string, priority?: string]>;

/** A spy on an element style's `setProperty`. */
type SetPropertySpy = { mockRestore(): void; mock: { calls: unknown[][] } };

describe("NavigationMenu.Positioner", () => {
	useFakeTime();

	describe("sizing", () => {
		// Its mocks hand out one value per read, in the original's order: the opening frame ends
		// before the content changes, as the original's flushed render had it.
		it("preserves the current size when an interrupted mutation temporarily measures zero", async () => {
			const originalResizeObserver = globalThis.ResizeObserver;
			globalThis.ResizeObserver = undefined as unknown as typeof ResizeObserver;

			try {
				await render(NavigationMenuSizing, { variant: "dynamic", initialContentStage: 1 });
				dispatch(page.getByTestId("trigger-1"), "click");
				await settle();
				await nextFrame();
				await settle();

				const popupRoot = page.getByTestId("popup-root").element();
				const positioner = page.getByTestId("positioner").element();
				const popupWidths = [250, 0];
				const popupHeights = [220, 0];
				defineSize(
					popupRoot,
					() => popupWidths.shift() ?? 0,
					() => popupHeights.shift() ?? 0,
				);

				popupRoot.style.setProperty("--popup-width", "250px");
				popupRoot.style.setProperty("--popup-height", "220px");
				positioner.style.setProperty("--positioner-width", "250px");
				positioner.style.setProperty("--positioner-height", "220px");

				dispatch(page.getByTestId("insert-content"), "click");
				await settle();

				await vi.waitFor(() => {
					expect(popupRoot.style.getPropertyValue("--popup-width")).toBe("auto");
				});
				await vi.waitFor(() => {
					expect(popupRoot.style.getPropertyValue("--popup-height")).toBe("auto");
				});

				expect(positioner.style.getPropertyValue("--positioner-width")).toBe("250px");
				expect(positioner.style.getPropertyValue("--positioner-height")).toBe("220px");
			} finally {
				globalThis.ResizeObserver = originalResizeObserver;
			}
		});

		it("updates popup sizing when the window is resized while the popup is open", async () => {
			const restoreResizeObserver = mockResizeObserver();

			try {
				await render(NavigationMenuSizing, { variant: "keep-open" });

				const popupRoot = page.getByTestId("popup-root").element();
				const positioner = page.getByTestId("positioner").element();

				let popupWidth = 675;
				let popupHeight = 220;
				defineSize(
					popupRoot,
					() => popupWidth,
					() => popupHeight,
				);

				popupRoot.style.setProperty("--popup-width", "auto");
				popupRoot.style.setProperty("--popup-height", "auto");
				positioner.style.setProperty("--positioner-width", "675px");
				positioner.style.setProperty("--positioner-height", "220px");

				popupWidth = 500;
				popupHeight = 180;

				window.dispatchEvent(new Event("resize"));
				expect(positioner).toHaveAttribute("data-instant");

				await rest(0);
				expect(positioner).toHaveAttribute("data-instant");

				await rest(100);
				expect(positioner).not.toHaveAttribute("data-instant");

				await vi.waitFor(() => {
					expect(getPopupSizeVars(popupRoot, positioner)).toEqual({
						popupWidth: "auto",
						popupHeight: "auto",
						positionerWidth: "500px",
						positionerHeight: "180px",
					});
				});
			} finally {
				restoreResizeObserver();
			}
		});

		it("updates popup sizing immediately when switching to a keepMounted trigger", async () => {
			const restoreResizeObserver = mockResizeObserver();
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			try {
				await render(NavigationMenuSizing, { variant: "keep-open" });

				const popupRoot = page.getByTestId("popup-root").element();
				const positioner = page.getByTestId("positioner").element();
				const animations = mockAnimations(popupRoot);

				let popupWidth = 675;
				let popupHeight = 220;
				defineSize(
					popupRoot,
					() => popupWidth,
					() => popupHeight,
				);

				popupRoot.style.setProperty("--popup-width", "auto");
				popupRoot.style.setProperty("--popup-height", "auto");
				positioner.style.setProperty("--positioner-width", "675px");
				positioner.style.setProperty("--positioner-height", "220px");

				popupWidth = 500;
				popupHeight = 180;
				animations.start();
				dispatch(page.getByTestId("trigger-learn"), "click");
				await settle();

				expect(positioner.style.getPropertyValue("--positioner-width")).toBe("500px");
				expect(positioner.style.getPropertyValue("--positioner-height")).toBe("180px");

				await animations.finish();
				await settle();

				await settle();

				await vi.waitFor(() => {
					expect(getPopupSizeVars(popupRoot, positioner)).toEqual({
						popupWidth: "auto",
						popupHeight: "auto",
						positionerWidth: "500px",
						positionerHeight: "180px",
					});
				});
			} finally {
				restoreResizeObserver();
			}
		});

		it("ignores the initial open size reset once a trigger switch has started", async () => {
			const restoreResizeObserver = mockResizeObserver();
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			try {
				await render(NavigationMenuSizing, { variant: "keep-closed" });

				const popupRoot = page.getByTestId("popup-root").element();
				const positioner = page.getByTestId("positioner").element();
				const animations = mockAnimations(popupRoot);

				async function waitForSettledAnimations() {
					await settle();
					await nextFrame();
					await nextFrame();

					await settle();
				}

				async function finishAnimation(animation: Parameters<typeof animations.finish>[0]) {
					await animations.finish(animation);
					await settle();
					await nextFrame();
					await nextFrame();

					await settle();
				}

				let popupWidth = 675;
				let popupHeight = 220;
				defineSize(
					popupRoot,
					() => popupWidth,
					() => popupHeight,
				);

				const openAnimation = animations.start();
				dispatch(page.getByTestId("trigger-product"), "click");
				await waitForSettledAnimations();

				popupWidth = 500;
				popupHeight = 180;

				const switchAnimation = animations.start();
				dispatch(page.getByTestId("trigger-learn"), "click");
				await waitForSettledAnimations();

				await vi.waitFor(() => {
					expect(getPopupSizeVars(popupRoot, positioner)).toMatchObject({
						positionerWidth: "500px",
						positionerHeight: "180px",
					});
				});

				await finishAnimation(openAnimation);

				expect(popupRoot.style.getPropertyValue("--popup-width")).toBe("500px");
				expect(popupRoot.style.getPropertyValue("--popup-height")).toBe("180px");

				await finishAnimation(switchAnimation);

				await vi.waitFor(() => {
					expect(getPopupSizeVars(popupRoot, positioner)).toMatchObject({
						popupWidth: "auto",
						popupHeight: "auto",
					});
				});
			} finally {
				restoreResizeObserver();
			}
		});

		it("seeds the popup width from the exiting panel when reopening after hovering a top-level link", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			let popupWidthSpy: SetPropertySpy | undefined;

			try {
				await render(NavigationMenuSizing, { variant: "top-link" });

				const triggerProduct = page.getByTestId("trigger-product").element();
				const triggerLearn = page.getByTestId("trigger-learn").element();
				const topLevelLink = page.getByTestId("top-level-link").element();
				const popupRoot = page.getByTestId("popup-root").element();
				const positioner = page.getByTestId("positioner").element();
				const animations = mockAnimations(popupRoot);

				let nextPanelWidth = 675;
				let nextPanelHeight = 220;
				defineSize(
					popupRoot,
					() => {
						const fixedWidth = popupRoot.style.getPropertyValue("--popup-width");
						return fixedWidth && fixedWidth !== "auto" ? parseInt(fixedWidth, 10) : nextPanelWidth;
					},
					() => {
						const fixedHeight = popupRoot.style.getPropertyValue("--popup-height");
						return fixedHeight && fixedHeight !== "auto"
							? parseInt(fixedHeight, 10)
							: nextPanelHeight;
					},
				);

				const openAnimation = animations.start();
				dispatch(triggerProduct, "mouseenter");
				dispatch(triggerProduct, "mousemove");
				await rest(OPEN_DELAY);

				await animations.finish(openAnimation);
				await settle();

				await settle();

				await vi.waitFor(() => {
					expect(popupRoot.style.getPropertyValue("--popup-width")).toBe("auto");
				});
				expect(triggerProduct).toHaveAttribute("aria-expanded", "true");

				const productContent = page
					.getByText("Product panel")
					.element()
					.closest(".test-navigation-menu-content") as HTMLElement;
				const productContentAnimations = mockAnimations(productContent);
				const productContentCloseAnimation = productContentAnimations.start();

				const closeAnimation = animations.start();
				dispatch(triggerProduct, "mouseleave", { relatedTarget: topLevelLink });
				dispatch(topLevelLink, "mouseenter");
				dispatch(topLevelLink, "mousemove");
				await rest(OPEN_DELAY);

				await vi.waitFor(() => {
					expect(triggerProduct).toHaveAttribute("aria-expanded", "false");
				});

				nextPanelWidth = 500;
				nextPanelHeight = 180;
				popupWidthSpy = vi.spyOn(popupRoot.style, "setProperty");

				const reopenAnimation = animations.start();
				dispatch(triggerLearn, "mouseenter");
				dispatch(triggerLearn, "mousemove");
				await rest(OPEN_DELAY);

				await nextFrame();
				await settle();

				await settle();

				const popupWidthCalls = (popupWidthSpy.mock.calls as Calls)
					.filter((call) => call[0] === "--popup-width")
					.map((call) => call[1]);
				const exitingWidthIndex = popupWidthCalls.indexOf("675px");
				const reopeningWidthIndex = popupWidthCalls.lastIndexOf("500px");

				expect(triggerLearn).toHaveAttribute("aria-expanded", "true");
				expect(positioner.style.getPropertyValue("--positioner-width")).toBe("500px");
				expect(exitingWidthIndex).toBeGreaterThan(-1);
				expect(reopeningWidthIndex).toBeGreaterThan(exitingWidthIndex);

				await productContentAnimations.finish(productContentCloseAnimation);
				await animations.finish(closeAnimation);
				await animations.finish(reopenAnimation);
				await settle();

				await settle();
			} finally {
				popupWidthSpy?.mockRestore();
			}
		});

		it("closes on the short exit path after switching content", async () => {
			vi.useRealTimers();
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			const onOpenChangeComplete = vi.fn();
			await render(NavigationMenuSizing, { variant: "exit", onOpenChangeComplete });

			const triggerProduct = page.getByTestId("trigger-product").element();
			const triggerLearn = page.getByTestId("trigger-learn").element();

			dispatch(triggerProduct, "click");
			await settle();

			const productContent = page
				.getByText("Product panel")
				.element()
				.closest(".test-navigation-menu-content") as HTMLElement;
			const productContentAnimations = mockAnimations(productContent);
			const productContentCloseAnimation = productContentAnimations.start();

			dispatch(triggerLearn, "click");
			await settle();

			await vi.waitFor(() => {
				expect(triggerLearn).toHaveAttribute("aria-expanded", "true");
			});
			expect(triggerProduct).toHaveAttribute("aria-expanded", "false");
			const popupRoot = page.getByTestId("popup-root").element();

			await nextFrame();
			await settle();
			await productContentAnimations.finish(productContentCloseAnimation);
			await settle();

			await settle();

			await vi.waitFor(() => {
				const hasRunningAnimations = popupRoot
					.getAnimations()
					.some((animation) => animation.playState !== "finished");
				expect(hasRunningAnimations).toBe(false);
			});

			focusVisibly(triggerLearn);
			await settle();

			// The close completes once the popup's animations finish: record each one it waits for. The
			// short path is the exit style's 150ms fade and scale; the long one waits for 350ms
			// transitions. The original bounds the close at 325ms instead, which a slow runner misses.
			const awaited = new Set<string>();
			const getAnimations = popupRoot.getAnimations.bind(popupRoot);
			vi.spyOn(popupRoot, "getAnimations").mockImplementation((options) => {
				const animations = getAnimations(options);
				for (const animation of animations) {
					const property = animation instanceof CSSTransition ? animation.transitionProperty : "";
					awaited.add(`${property} ${String(animation.effect?.getTiming().duration)}`);
				}
				return animations;
			});

			dispatch(triggerLearn, "keydown", { key: "Escape" });
			await settle();

			await vi.waitFor(() => {
				expect(onOpenChangeComplete.mock.calls).toEqual([[false]]);
			});

			expect([...awaited].sort()).toEqual(["opacity 150", "transform 150"]);
		});

		it("does not collapse auto-sized popup to zero on close if measurement temporarily returns 0", async () => {
			await render(NavigationMenuSizing, { variant: "dynamic" });
			const trigger1 = page.getByTestId("trigger-1").element();

			dispatch(trigger1, "click");
			await settle();

			const popupRoot = page.getByTestId("popup-root").element();
			const positioner = page.getByTestId("positioner").element();

			primeOpenPopupSize(popupRoot, positioner, 250, 120);

			const isOpen = () => page.getByTestId("popup-1").query()?.hasAttribute("data-open");
			defineSize(
				popupRoot,
				() => (isOpen() ? 250 : 0),
				() => (isOpen() ? 120 : 0),
			);
			defineSize(
				positioner,
				() => 0,
				() => 0,
			);

			// The original's `fireEvent` (React Testing Library's) also fires `focusout` for a blur, which
			// React's `onBlur` listens to; the trigger listens to `focusout` here.
			dispatch(trigger1, "focusout", { relatedTarget: document.body });
			await settle();

			expect(popupRoot.style.getPropertyValue("--popup-width")).toBe("250px");
			expect(popupRoot.style.getPropertyValue("--popup-height")).toBe("120px");
			expect(positioner.style.getPropertyValue("--positioner-width")).toBe("250px");
			expect(positioner.style.getPropertyValue("--positioner-height")).toBe("120px");
		});
	});
});
