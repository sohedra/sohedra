// Collapsible.Panel's CSS transitions and keyframe animations: the size it animates from and to,
// interrupted opens and closes, and the mount animation of a panel open from the start.

import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import { injectStyle } from "../../kit/kit-style.js";
import PanelBasic from "./fixtures/collapsible-panel-basic.svelte";
import PanelCloseCommit from "./fixtures/collapsible-panel-close-commit.svelte";
import PanelRemovable from "./fixtures/collapsible-panel-removable.svelte";

const PANEL_CONTENT = "This is panel content";

const TRANSITION_PANEL_CSS = `
	.transition-test-panel {
		overflow: hidden;
		height: var(--collapsible-panel-height);
		transition: height 100ms linear;
	}

	.transition-test-panel[data-starting-style],
	.transition-test-panel[data-ending-style] {
		height: 0;
	}
`;

const SLIDE_DOWN_KEYFRAMES = `
	@keyframes panel-slide-down {
		from {
			height: 0;
		}

		to {
			height: var(--collapsible-panel-height);
		}
	}
`;

const SLIDE_UP_KEYFRAMES = `
	@keyframes panel-slide-up {
		from {
			height: var(--collapsible-panel-height);
		}

		to {
			height: 0;
		}
	}
`;

/** A stylesheet for this test, removed when it ends. */
function style(css: string) {
	injectStyle(css);
}

// Clicks are dispatched: each case reads an animation within its 100 ms, which a real click's
// round trip can outlast under load.
describe("Collapsible.Panel", () => {
	describe("CSS transitions", () => {
		it("applies data-starting-style while opening", async () => {
			style(TRANSITION_PANEL_CSS);
			await render(PanelBasic, {
				panelProps: { class: "transition-test-panel", "data-testid": "panel" },
			});

			const trigger = page.getByRole("button", { name: "Trigger" }).element();

			// Keep this synchronous so the transient starting-style render is observable.
			dispatch(trigger, "click");

			const panel = page.getByTestId("panel").element();

			expect(panel).toHaveAttribute("data-starting-style");
			expect(panel).toHaveAttribute("data-open");
		});

		it("restores a measured height before applying closing transition styles", async () => {
			style(`
				.transition-test-panel {
					overflow: hidden;
					height: var(--collapsible-panel-height);
					transition: height 100ms linear;
				}

				.transition-test-panel[data-ending-style] {
					height: 0;
				}
			`);
			await render(PanelBasic, {
				rootProps: { defaultOpen: true },
				panelProps: { class: "transition-test-panel", "data-testid": "panel" },
			});

			const trigger = page.getByRole("button", { name: "Trigger" }).element();
			const panel = page.getByTestId("panel").element();

			await vi.waitFor(() => {
				expect(panel.style.getPropertyValue("--collapsible-panel-height")).toBe("auto");
			});

			dispatch(trigger, "click");

			// Both hold only mid-transition, so check them in one snapshot.
			await vi.waitFor(() => {
				expect({
					endingStyle: panel.hasAttribute("data-ending-style"),
					height: panel.style.getPropertyValue("--collapsible-panel-height"),
				}).toEqual({ endingStyle: true, height: expect.stringMatching(/px$/) });
			});
		});

		it("unmounts a zero-size panel without waiting for unrelated transitions", async () => {
			style(`
				.zero-size-panel {
					overflow: hidden;
					width: 0;
					height: 0;
					opacity: 1;
					transition: opacity 10s linear;
				}

				.zero-size-panel[data-ending-style] {
					opacity: 0;
				}
			`);
			await render(PanelBasic, {
				rootProps: { defaultOpen: true },
				panelProps: { class: "zero-size-panel", "data-testid": "panel" },
				content: null,
			});

			const trigger = page.getByRole("button", { name: "Trigger" }).element();

			expect(page.getByTestId("panel").element()).toHaveAttribute("data-open");

			dispatch(trigger, "click");
			await nextFrame();

			expect(page.getByTestId("panel").query()).toBe(null);
		});

		it("finishes closing when the render function removes the panel element", async () => {
			const onOpenChange = vi.fn();

			await render(PanelRemovable, {
				rootProps: { onOpenChange },
				panelProps: { style: "transition: height 100ms linear" },
			});

			const trigger = page.getByRole("button", { name: "Trigger" }).element();

			expect(page.getByText(PANEL_CONTENT, { exact: true }).element()).toHaveAttribute("data-open");

			dispatch(trigger, "click");
			await nextFrame();

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);
			expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
			// Closing settles even though no element is left to animate.
			expect(trigger).not.toHaveAttribute("data-ending-style");
		});

		it("preserves inline alignment styles while measuring an opening panel", async () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				style(`
					@keyframes panel-fade-in {
						from {
							opacity: 0;
						}

						to {
							opacity: 1;
						}
					}

					.mixed-motion-panel {
						height: var(--collapsible-panel-height);
						transition: height 100ms linear;
						animation: panel-fade-in 100ms linear;
					}

					.mixed-motion-panel[data-starting-style] {
						height: 0;
					}
				`);
				await render(PanelBasic, {
					panelProps: {
						class: "mixed-motion-panel",
						"data-testid": "panel",
						keepMounted: true,
						style: "justify-content: center",
					},
				});

				const trigger = page.getByRole("button", { name: "Trigger" }).element();
				const panel = page.getByTestId("panel").element();

				dispatch(trigger, "click");

				expect(panel).toHaveAttribute("data-starting-style");
				expect(panel.style.getPropertyValue("justify-content")).toBe("initial");
				expect(panel.style.getPropertyPriority("justify-content")).toBe("important");
				expect(warnSpy).toHaveBeenCalledWith(
					"Sohedra: CSS transitions and CSS animations both detected on Collapsible or Accordion panel. Only one of either animation type should be used.",
				);

				await nextFrame();

				expect(panel.style.justifyContent).toBe("center");
			} finally {
				warnSpy.mockRestore();
			}
		});

		it("keeps exit transitions working after a close is interrupted by reopening", async () => {
			// Keep the close running long enough for a slow run to interrupt it. Without animations,
			// `data-ending-style` only lasts a frame and `waitFor` can miss it.
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			style(`
				.interruptible-panel {
					overflow: hidden;
					height: var(--collapsible-panel-height);
					transition: height 10s linear;
				}

				.interruptible-panel[data-starting-style],
				.interruptible-panel[data-ending-style] {
					height: 0;
				}
			`);
			await render(PanelBasic, {
				rootProps: { defaultOpen: true },
				panelProps: { class: "interruptible-panel", "data-testid": "panel" },
			});

			const trigger = page.getByRole("button", { name: "Trigger" }).element();
			const panel = page.getByTestId("panel").element();

			dispatch(trigger, "click");

			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("data-ending-style");
			});

			dispatch(trigger, "click");

			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("data-open");
			});
			await vi.waitFor(() => {
				expect(panel).not.toHaveAttribute("data-starting-style");
			});

			dispatch(trigger, "click");

			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("data-ending-style");
			});
			expect(page.getByTestId("panel").element()).toBe(panel);
		});

		it("keeps the measured size when an open animation finishes during a close commit", async () => {
			const animationsDisabled = globalThis.SOHEDRA_ANIMATIONS_DISABLED;
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const abortSpy = vi.spyOn(AbortController.prototype, "abort").mockImplementation(() => {});
			let animationStarted = false;
			const animation = new Animation(new KeyframeEffect(null, [], 10_000), document.timeline);
			animation.play();

			const setPanelRef = (node: HTMLElement) => {
				node.getAnimations = () => {
					if (node.hasAttribute("data-open")) {
						animationStarted = true;
						return [animation];
					}

					return [];
				};
			};

			try {
				await render(PanelCloseCommit, {
					panelProps: {
						[createAttachmentKey()]: setPanelRef,
						style: "transition: height 10s linear",
					},
					onClose: () => {
						if (animationStarted) {
							animation.finish();
						}
					},
				});

				const panel = page.getByText(PANEL_CONTENT, { exact: true }).element();

				await nextFrame();
				expect(animationStarted).toBe(true);

				dispatch(page.getByRole("button", { name: "Trigger" }).element(), "click");
				await settle();

				expect(panel.style.getPropertyValue("--collapsible-panel-height")).toMatch(/px$/);
			} finally {
				animation.cancel();
				abortSpy.mockRestore();
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = animationsDisabled;
			}
		});

		it("does not restart the entrance transition when a close animation finishes after reopening", async () => {
			const animationsDisabled = globalThis.SOHEDRA_ANIMATIONS_DISABLED;
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const abortSpy = vi.spyOn(AbortController.prototype, "abort").mockImplementation(() => {});
			let closeAnimationStarted = false;
			const closeAnimation = new Animation(new KeyframeEffect(null, [], 10_000), document.timeline);
			closeAnimation.play();

			const setPanelRef = (node: HTMLElement) => {
				node.getAnimations = () => {
					if (node.hasAttribute("data-ending-style")) {
						closeAnimationStarted = true;
						return [closeAnimation];
					}

					return [];
				};
			};

			try {
				await render(PanelBasic, {
					rootProps: { defaultOpen: true },
					panelProps: {
						[createAttachmentKey()]: setPanelRef,
						style: "transition: height 10s linear",
					},
				});

				const trigger = page.getByRole("button", { name: "Trigger" }).element();
				const panel = page.getByText(PANEL_CONTENT, { exact: true }).element();

				dispatch(trigger, "click");
				await vi.waitFor(() => {
					expect(closeAnimationStarted).toBe(true);
				});

				dispatch(trigger, "click");
				await vi.waitFor(() => {
					expect(panel).toHaveAttribute("data-open");
				});
				await vi.waitFor(() => {
					expect(panel).not.toHaveAttribute("data-starting-style");
				});

				closeAnimation.finish();
				await settle();

				expect(panel).toHaveAttribute("data-open");
				expect(panel).not.toHaveAttribute("data-starting-style");
				expect(page.getByText(PANEL_CONTENT, { exact: true }).element()).toBe(panel);
			} finally {
				closeAnimation.cancel();
				abortSpy.mockRestore();
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = animationsDisabled;
			}
		});
	});

	describe("CSS animations", () => {
		it("does not run the mount animation when initially open", async () => {
			style(`
				${SLIDE_DOWN_KEYFRAMES}

				.animation-test-panel[data-open] {
					overflow: hidden;
					animation: panel-slide-down 100ms linear;
				}
			`);
			await render(PanelBasic, {
				rootProps: { defaultOpen: true },
				panelProps: { class: "animation-test-panel", "data-testid": "panel" },
			});

			const panel = page.getByTestId("panel").element();

			expect(panel).toHaveAttribute("data-open");
			expect(panel.getAnimations().length).toBe(0);
			expect(getComputedStyle(panel).animationName).toBe("none");
		});

		it("animates on reopen after an initially open panel is removed by the render function", async () => {
			style(`
				@keyframes removable-panel-open {
					from {
						opacity: 0;
					}

					to {
						opacity: 1;
					}
				}

				.removable-animation-panel[data-open] {
					animation: removable-panel-open 10s linear;
				}
			`);
			await render(PanelRemovable, {
				panelProps: { class: "removable-animation-panel", "data-testid": "panel" },
			});

			const trigger = page.getByRole("button", { name: "Trigger" }).element();
			expect(page.getByTestId("panel").element().getAnimations()).toHaveLength(0);

			dispatch(trigger, "click");

			expect(page.getByTestId("panel").query()).toBe(null);

			dispatch(trigger, "click");

			const panel = page.getByTestId("panel").element();
			expect(panel).toHaveAttribute("data-open");
			expect(getComputedStyle(panel).animationName).toBe("removable-panel-open");
			expect(panel.getAnimations()).toHaveLength(1);
		});

		it("still animates on close and reopen after being initially open", async () => {
			style(`
				${SLIDE_DOWN_KEYFRAMES}
				${SLIDE_UP_KEYFRAMES}

				.animation-test-panel[data-open] {
					overflow: hidden;
					animation: panel-slide-down 100ms linear;
				}

				.animation-test-panel[data-closed] {
					overflow: hidden;
					animation: panel-slide-up 100ms linear;
				}
			`);
			await render(PanelBasic, {
				rootProps: { defaultOpen: true },
				panelProps: { class: "animation-test-panel", "data-testid": "panel", keepMounted: true },
			});

			const trigger = page.getByRole("button", { name: "Trigger" }).element();
			const panel = page.getByTestId("panel").element();

			expect(panel.getAnimations().length).toBe(0);

			dispatch(trigger, "click");

			// The animation runs only while the panel is closing, so check both in one snapshot.
			await vi.waitFor(() => {
				expect({
					closed: panel.hasAttribute("data-closed"),
					animations: panel.getAnimations().length,
				}).toEqual({ closed: true, animations: 1 });
			});

			dispatch(trigger, "click");

			// The animation runs only while the panel is opening, so check both in one snapshot.
			await vi.waitFor(() => {
				expect({
					open: panel.hasAttribute("data-open"),
					animations: panel.getAnimations().length,
				}).toEqual({ open: true, animations: 1 });
			});
		});

		// WebKit's real click takes longer than the 100 ms close this case reads.
		it.skipIf(server.browser === "webkit")(
			"restores measured dimensions before applying a closing keyframe animation",
			async () => {
				style(`
				${SLIDE_UP_KEYFRAMES}

				.closing-animation-panel[data-closed] {
					overflow: hidden;
					animation: panel-slide-up 100ms linear;
				}
			`);
				await render(PanelBasic, {
					rootProps: { defaultOpen: true },
					panelProps: { class: "closing-animation-panel", "data-testid": "panel" },
				});

				const trigger = page.getByRole("button", { name: "Trigger" }).element();
				const panel = page.getByTestId("panel").element();

				await vi.waitFor(() => {
					expect(panel.style.getPropertyValue("--collapsible-panel-height")).toBe("auto");
				});

				// All three hold only while the close starts, so each change of the panel's attributes
				// takes one snapshot: a loaded run's polling can miss the moment.
				const snapshots: object[] = [];
				const observer = new MutationObserver(() =>
					snapshots.push({
						endingStyle: panel.hasAttribute("data-ending-style"),
						height: (panel as HTMLElement).style.getPropertyValue("--collapsible-panel-height"),
						animations: panel.getAnimations().length,
					}),
				);
				observer.observe(panel, { attributes: true });
				onTestFinished(() => observer.disconnect());

				await userEvent.click(trigger);

				await vi.waitFor(() => {
					expect(snapshots).toContainEqual({
						endingStyle: true,
						height: expect.stringMatching(/px$/),
						animations: 1,
					});
				});
			},
		);

		it("still animates on reopen after being initially open when only open keyframes are defined", async () => {
			style(`
				${SLIDE_DOWN_KEYFRAMES}

				.animation-test-panel[data-open] {
					overflow: hidden;
					animation: panel-slide-down 100ms linear;
				}
			`);
			await render(PanelBasic, {
				rootProps: { defaultOpen: true },
				panelProps: { class: "animation-test-panel", "data-testid": "panel", keepMounted: true },
			});

			const trigger = page.getByRole("button", { name: "Trigger" }).element();
			const panel = page.getByTestId("panel").element();

			expect(panel.getAnimations().length).toBe(0);

			dispatch(trigger, "click");

			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("data-closed");
			});

			dispatch(trigger, "click");

			// The animation runs only while the panel is opening, so check both in one snapshot.
			await vi.waitFor(() => {
				expect({
					open: panel.hasAttribute("data-open"),
					animations: panel.getAnimations().length,
				}).toEqual({ open: true, animations: 1 });
			});
		});
	});
});
