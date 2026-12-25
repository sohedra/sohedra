// The suite every popup with a Viewport runs (Tooltip and PreviewCard; Popover keeps these cases in
// its own popover-viewport.test.ts): the `current` container, the popup's anchoring per side and
// direction, and the morphing containers while the popup moves between triggers.
import type { Side } from "@sohedra/primitives-core/foundation/position";
import { flushSync, type Component } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { nextFrame } from "../kit/kit-frames.js";
import { focusVisibly } from "../kit/kit-keyboard.js";

/** One trigger of the suite's fixture: its key in the `{#each}`, its id, payload and test id. */
export interface ViewportTestTrigger {
	key?: string;
	id?: string;
	payload?: unknown;
	testId?: string;
	style?: string;
	text: string;
}

/**
 * What the Viewport shows for the payload: `content` a "Content" div, `images` one image per
 * payload, `numbered` "Content <payload>" in a div, `text` "Content <payload>".
 */
export type ViewportTestContent = "content" | "images" | "numbered" | "text";

/** The change details a Root's `onOpenChange` receives, as the suite uses them. */
interface OpenChangeEventDetails {
	preventUnmountOnClose(): void;
}

/** Describes a popup with a Viewport to the suite: its fixture and how a trigger opens it. */
export type ViewportConformanceSetup = {
	/**
	 * The popup with one keyed trigger per `triggers` entry and Portal > Positioner > Popup >
	 * Viewport holding the `content` for the payload; props `open` (bindable), `root`, `triggers`,
	 * `portal`, `positioner`, `popup`, `viewport`, `content`, `direction` and `css` (a stylesheet).
	 */
	// oxlint-disable-next-line typescript/no-explicit-any -- each popup's fixture has its own props
	demo: Component<any>;
	/** How a trigger opens the popup and moves it between triggers. */
	activate: "click" | "focus";
	/**
	 * Whether the open popup's modal backdrop covers the other triggers (a menu): a script then
	 * presses them, which no real pointer reaches.
	 */
	coveredTriggers?: boolean;
};

const morphTransitionStyles = `
  [data-transitioning] [data-current] {
    transition: transform 10s linear, opacity 10s linear;
  }
  [data-transitioning] [data-current][data-starting-style] {
    transform: translateX(30%);
    opacity: 0;
  }
  [data-transitioning] [data-previous] {
    transition: transform 10s linear, opacity 10s linear;
  }
  [data-transitioning] [data-previous][data-ending-style] {
    transform: translateX(-30%);
    opacity: 0;
  }
`;

function getMorphAnimationStyles(duration: string) {
	return `
    [data-transitioning] [data-previous] {
      animation: slide-out ${duration} ease-out forwards;
    }
    [data-transitioning] [data-current] {
      animation: slide-in ${duration} ease-out forwards;
    }
    @keyframes slide-out {
      from { transform: translateX(0); opacity: 1; }
      to { transform: translateX(-30%); opacity: 0; }
    }
    @keyframes slide-in {
      from { transform: translateX(30%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `;
}

interface TriggerPosition {
	top: number;
	left: number;
}

function getTriggerStyle({ top, left }: TriggerPosition) {
	return `position: absolute; top: ${top}px; left: ${left}px; width: 100px; height: 50px`;
}

/**
 * `data-activation-direction` is a space-separated token list matched with `~=` selectors, so
 * compare its tokens rather than the exact string.
 */
function getActivationDirectionTokens(viewport: Element) {
	return (viewport.getAttribute("data-activation-direction") ?? "").split(" ").filter(Boolean);
}

const previous = () => document.querySelector<HTMLElement>("[data-previous]");
const current = () => document.querySelector<HTMLElement>("[data-current]");

/** Runs the viewport suite for the popup `name` (`"Tooltip"`). */
export function describeViewportConformance(
	name: string,
	setup: () => ViewportConformanceSetup,
): void {
	async function activate(testId: string) {
		if (setup().activate === "click" && setup().coveredTriggers) {
			(page.getByTestId(testId).element() as HTMLElement).click();
			flushSync();
			return;
		}
		if (setup().activate === "click") {
			await userEvent.click(page.getByTestId(testId));
			return;
		}
		// Focus without a press, which would also toggle the popup; a frame first lets the previous
		// switch settle.
		await nextFrame();
		focusVisibly(page.getByTestId(testId).element());
	}

	describe(`${name} viewport conformance`, () => {
		// Programmatic focus opens a popup only while it is `:focus-visible`, which it is after a key.
		beforeEach(async () => {
			if (setup().activate === "focus") {
				await userEvent.keyboard("{Escape}");
			}
		});

		it("renders children in the `current` container by default", async () => {
			await render(setup().demo, {
				open: true,
				triggers: [{ text: "Trigger" }],
				viewport: { "data-testid": "viewport" } as never,
				content: "content",
			});

			await expect.element(page.getByTestId("content")).toBeInTheDocument();
			const currentContainer = page.getByTestId("content").element().closest("[data-current]");
			expect(currentContainer).not.toBe(null);
			expect(currentContainer!.textContent).toBe("Content");
			expect(document.querySelector("[data-previous]")).toBe(null);

			const viewport = page.getByTestId("viewport");
			await expect.element(viewport).not.toHaveAttribute("data-transitioning");
			await expect.element(viewport).not.toHaveAttribute("data-activation-direction");
		});

		it("remounts the `current` container when the active trigger changes", async () => {
			await render(setup().demo, {
				triggers: [
					{ payload: "first", testId: "trigger1", text: "Trigger 1" },
					{ payload: "second", testId: "trigger2", text: "Trigger 2" },
				],
				content: "images",
			});

			await activate("trigger1");

			await expect.element(page.getByTestId("payload-image-1")).toBeInTheDocument();
			const firstContainer = page
				.getByTestId("payload-image-1")
				.element()
				.closest("[data-current]");
			expect(firstContainer).not.toBe(null);

			await activate("trigger2");

			await expect
				.poll(() => page.getByTestId("payload-image-2").query()?.closest("[data-current]") ?? null)
				.not.toBe(null);
			expect(page.getByTestId("payload-image-2").element().closest("[data-current]")).not.toBe(
				firstContainer,
			);
		});

		it.each([{ strict: false }])(
			"does not restart a transition when the active trigger remounts while closed and retained (strict: $strict)",
			async () => {
				const triggers = (key: string): ViewportTestTrigger[] => [
					{ key, id: "trigger", text: "Trigger" },
				];
				const screen = await render(setup().demo, {
					root: {
						defaultOpen: true,
						defaultTriggerId: "trigger",
						onOpenChange: (open: boolean, eventDetails: OpenChangeEventDetails) => {
							if (!open) {
								eventDetails.preventUnmountOnClose();
							}
						},
					},
					triggers: triggers("a"),
					popup: { "data-testid": "popup" } as never,
					viewport: { "data-testid": "viewport" } as never,
					content: "text",
				});

				await expect.element(page.getByTestId("popup")).toBeInTheDocument();
				await userEvent.keyboard("{Escape}");
				await expect.element(page.getByTestId("popup")).toHaveAttribute("data-closed");

				await screen.rerender({ triggers: triggers("b") });

				await expect.element(page.getByTestId("popup")).toHaveAttribute("data-closed");
				await expect
					.element(page.getByTestId("viewport"))
					.not.toHaveAttribute("data-transitioning");
				expect(document.querySelector("[data-previous]")).toBe(null);
			},
		);

		it.each([
			{
				side: "top",
				direction: "ltr",
				expected: { position: "absolute", bottom: "0px", left: "0px" },
			},
			{
				side: "top",
				direction: "rtl",
				expected: { position: "absolute", bottom: "0px", left: "0px" },
			},
			{ side: "bottom", direction: "ltr", expected: {} },
			{ side: "bottom", direction: "rtl", expected: {} },
			{
				side: "left",
				direction: "ltr",
				expected: { position: "absolute", top: "0px", right: "0px" },
			},
			{
				side: "left",
				direction: "rtl",
				expected: { position: "absolute", top: "0px", right: "0px" },
			},
			{ side: "right", direction: "ltr", expected: {} },
			{ side: "right", direction: "rtl", expected: {} },
			{
				side: "inline-start",
				direction: "ltr",
				expected: { position: "absolute", top: "0px", right: "0px" },
			},
			{ side: "inline-start", direction: "rtl", expected: {} },
			{ side: "inline-end", direction: "ltr", expected: {} },
			{
				side: "inline-end",
				direction: "rtl",
				expected: { position: "absolute", top: "0px", right: "0px" },
			},
		] satisfies {
			side: Side;
			direction: "ltr" | "rtl";
			expected: Partial<Record<"position" | "top" | "right" | "bottom" | "left", string>>;
		}[])(
			"anchors the popup for side=$side in $direction mode",
			async ({ side, direction, expected }) => {
				await render(setup().demo, {
					direction,
					open: true,
					triggers: [{ text: "Trigger" }],
					positioner: { side, collisionAvoidance: { side: "none" } },
					popup: { "data-testid": "popup" } as never,
					content: "text",
				});

				await expect.element(page.getByTestId("popup")).toBeInTheDocument();
				const { style } = page.getByTestId("popup").element() as HTMLElement;
				expect(style.position).toBe(expected.position ?? "");
				expect(style.top).toBe(expected.top ?? "");
				expect(style.right).toBe(expected.right ?? "");
				expect(style.bottom).toBe(expected.bottom ?? "");
				expect(style.left).toBe(expected.left ?? "");
			},
		);

		it.each([
			{ name: "a smaller visual viewport", side: "top", edge: "bottom", portal: {} },
			{
				name: "a transformed portal",
				side: "left",
				edge: "right",
				portal: { style: "transform: translateZ(0); width: 389px; height: 300px" },
			},
		] as const)(
			"keeps a transitioning fixed popup at its anchor with $name",
			async ({ side, edge, portal }) => {
				if (side === "top") {
					vi.spyOn(window.visualViewport!, "height", "get").mockReturnValue(300);
				}
				await render(setup().demo, {
					root: { defaultOpen: true, defaultTriggerId: "trigger" },
					triggers: [
						{
							id: "trigger",
							testId: "anchor",
							style: getTriggerStyle({ top: 200, left: 250 }),
							text: "Trigger",
						},
					],
					portal,
					positioner: {
						"data-testid": "positioner",
						positionMethod: "fixed",
						side,
						collisionAvoidance: { side: "none" },
						style: "width: 100px; height: 50px; transition: opacity 100ms",
					} as never,
					content: "text",
				});

				const anchor = page.getByTestId("anchor").element();
				const positioner = page.getByTestId("positioner").element() as HTMLElement;
				await expect.poll(() => positioner.style[edge]).toMatch(/px/);
				expect(positioner.getBoundingClientRect()[edge]).toBeCloseTo(
					anchor.getBoundingClientRect()[side],
					1,
				);
			},
		);

		describe("morphing containers", () => {
			beforeEach(() => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			});

			afterEach(() => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
			});

			function renderPositionedTriggers(
				first: TriggerPosition,
				second: TriggerPosition,
				animationDuration: string,
			) {
				return render(setup().demo, {
					css: getMorphAnimationStyles(animationDuration),
					triggers: [
						{ payload: 0, testId: "trigger1", style: getTriggerStyle(first), text: "Trigger 1" },
						{ payload: 1, testId: "trigger2", style: getTriggerStyle(second), text: "Trigger 2" },
					],
					viewport: { "data-testid": "viewport" } as never,
					content: "numbered",
				});
			}

			it("creates morphing containers during transitions", async () => {
				await renderPositionedTriggers({ top: 10, left: 10 }, { top: 100, left: 200 }, "0.3s");

				await activate("trigger1");
				await expect.element(page.getByText("Content 0")).toBeVisible();
				const viewport = page.getByTestId("viewport");
				await expect.element(viewport).not.toHaveAttribute("data-transitioning");
				await expect.element(viewport).not.toHaveAttribute("data-activation-direction");

				await activate("trigger2");

				await expect.poll(previous).not.toBe(null);
				const previousContainer = previous();

				await expect.element(viewport).toHaveAttribute("data-transitioning", "");
				expect(getActivationDirectionTokens(viewport.element())).toEqual(["right", "down"]);
				expect(previousContainer).toHaveAttribute("inert");
				expect(previousContainer!.textContent).toBe("Content 0");
				expect(previousContainer!.style.getPropertyValue("--popup-width")).toMatch(
					/^\d+(?:\.\d+)?px$/,
				);
				expect(previousContainer!.style.getPropertyValue("--popup-height")).toMatch(
					/^\d+(?:\.\d+)?px$/,
				);

				const currentContainer = current();
				expect(currentContainer).not.toBe(null);
				expect(currentContainer!.textContent).toBe("Content 1");

				// The previous container is removed once the animations finish.
				await expect.poll(previous).toBe(null);

				await expect.element(viewport).not.toHaveAttribute("data-transitioning");
				expect(document.querySelector("[data-current]")).toBeVisible();
				await expect.element(page.getByText("Content 1")).toBeVisible();
			});

			it("sets `data-activation-direction` from the previous to the new trigger", async () => {
				// `getActivationDirection`'s own tests cover every direction and the tolerance. This case
				// checks the measured trigger centers reach the attribute.
				await renderPositionedTriggers({ top: 100, left: 200 }, { top: 10, left: 10 }, "0.2s");

				await activate("trigger1");
				await expect.element(page.getByText("Content 0")).toBeVisible();

				await activate("trigger2");

				await expect
					.poll(() => getActivationDirectionTokens(page.getByTestId("viewport").element()))
					.toEqual(["left", "up"]);
			});

			it("creates morphing containers after a kept-mounted popup closes and reopens", async () => {
				const screen = await render(setup().demo, {
					open: false,
					css: getMorphAnimationStyles("0.2s"),
					triggers: [
						{ payload: 0, testId: "trigger1", text: "Trigger 1" },
						{ payload: 1, testId: "trigger2", text: "Trigger 2" },
					],
					portal: { keepMounted: true },
					popup: { "data-testid": "popup" } as never,
					content: "text",
				});

				await activate("trigger1");
				await expect.element(page.getByText("Content 0")).toBeVisible();

				await activate("trigger2");
				await expect.poll(previous).not.toBe(null);
				await expect.poll(previous).toBe(null);

				await screen.rerender({ open: false });
				// `toBeVisible` turns false once the exit animation reaches opacity 0, before the exit
				// completes, so also wait for the ending state to clear before reopening.
				await expect.element(page.getByTestId("popup")).not.toBeVisible();
				await expect.element(page.getByTestId("popup")).not.toHaveAttribute("data-ending-style");

				await activate("trigger1");
				await expect.element(page.getByText("Content 0")).toBeVisible();

				await activate("trigger2");

				await expect.poll(previous).not.toBe(null);
				const previousContainer = previous();

				expect(previousContainer!.textContent).toBe("Content 0");
				await expect.element(page.getByText("Content 1")).toBeVisible();
			});

			it("shows the latest content after rapid trigger changes", async () => {
				await render(setup().demo, {
					css: getMorphAnimationStyles("0.2s"),
					triggers: [
						{ payload: 1, testId: "trigger1", text: "Trigger 1" },
						{ payload: 2, testId: "trigger2", text: "Trigger 2" },
						{ payload: 3, testId: "trigger3", text: "Trigger 3" },
					],
					content: "text",
				});

				await activate("trigger1");
				await activate("trigger2");
				await activate("trigger3");
				await activate("trigger1");

				await expect.element(page.getByText("Content 1")).toBeVisible();
			});

			it("keeps the latest transition active during rapid trigger changes", async () => {
				await render(setup().demo, {
					css: getMorphAnimationStyles("10s"),
					triggers: [
						{ payload: 1, testId: "trigger1", text: "Trigger 1" },
						{ payload: 2, testId: "trigger2", text: "Trigger 2" },
						{ payload: 3, testId: "trigger3", text: "Trigger 3" },
					],
					viewport: { "data-testid": "viewport" } as never,
					content: "text",
				});

				await activate("trigger1");
				await expect.element(page.getByText("Content 1")).toBeVisible();
				await activate("trigger2");

				await expect
					.poll(() =>
						page.getByText("Content 2").query()?.closest("[data-current]")?.getAnimations(),
					)
					.toHaveLength(1);
				// Let the viewport begin waiting for the animations before the current container is
				// replaced.
				await nextFrame();

				await activate("trigger3");
				await nextFrame();

				const currentContainer = page.getByText("Content 3").element().closest("[data-current]");
				expect(currentContainer?.getAnimations()).toHaveLength(1);
				await expect
					.element(page.getByTestId("viewport"))
					.toHaveAttribute("data-transitioning", "");
				expect(document.querySelector("[data-previous]")).toHaveTextContent("Content 2");

				// A frame after the switch, the containers move from starting to ending styles.
				await vi.waitFor(() => {
					expect(document.querySelector("[data-previous]")).toHaveAttribute(
						"data-ending-style",
						"",
					);
				});
				expect(page.getByText("Content 3").element().closest("[data-current]")).not.toHaveAttribute(
					"data-starting-style",
				);
			});

			it("cleans up the transition when a lagging payload remounts the current container", async () => {
				const triggers = (payload2: string | undefined): ViewportTestTrigger[] => [
					{ testId: "trigger1", style: getTriggerStyle({ top: 10, left: 10 }), text: "Trigger 1" },
					{
						payload: payload2,
						testId: "trigger2",
						style: getTriggerStyle({ top: 100, left: 200 }),
						text: "Trigger 2",
					},
				];
				const screen = await render(setup().demo, {
					css: morphTransitionStyles,
					triggers: triggers(undefined),
					viewport: { "data-testid": "viewport" } as never,
					content: "text",
				});

				await activate("trigger1");
				await expect.poll(current).not.toBe(null);

				await activate("trigger2");

				// The morph is in progress: the previous snapshot exists and both containers are running
				// their (long) transitions.
				await expect.poll(previous).not.toBe(null);
				await expect
					.poll(() => document.querySelector("[data-previous]")?.getAnimations().length)
					.toBeGreaterThanOrEqual(1);
				await expect
					.poll(() => document.querySelector("[data-current]")?.getAnimations().length)
					.toBeGreaterThanOrEqual(1);

				// Let the viewport begin waiting for the animations before the container is replaced.
				await nextFrame();
				await nextFrame();

				const containerBeforePayload = document.querySelector("[data-current]");

				// The payload for the already-active trigger arrives a render later, which bumps the
				// content key and remounts the current container mid-morph.
				await screen.rerender({ triggers: triggers("ready") });

				await expect.poll(current).not.toBe(containerBeforePayload);
				expect(document.querySelector("[data-current]")!.textContent).toBe("Content ready");

				// The remounted container must restart its entry transition, otherwise the cleanup
				// watcher finds nothing to await and truncates the exit transition.
				await expect
					.poll(() => document.querySelector("[data-current]")?.getAnimations().length)
					.toBeGreaterThanOrEqual(1);

				// The previous container's exit transition is still running, so it must not have been torn
				// down in the frames right after the remount.
				await nextFrame();
				await nextFrame();
				await nextFrame();
				await nextFrame();
				expect(document.querySelector("[data-previous]")).not.toBe(null);

				// Finish the live animations so the cleanup watcher can settle.
				await vi.waitFor(() => {
					document.querySelectorAll("[data-previous], [data-current]").forEach((element) => {
						element.getAnimations().forEach((animation) => animation.finish());
					});
					expect(document.querySelector("[data-previous]")).toBe(null);
				});

				await expect
					.element(page.getByTestId("viewport"))
					.not.toHaveAttribute("data-transitioning");
			});
		});
	});
}
