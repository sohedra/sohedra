// Collapsible.Panel: keepMounted, the warning when hiddenUntilFound overrides it, a panel mounted
// while closing, and find-in-page (`hiddenUntilFound`, `beforematch` and its interrupted opens).

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import type { Collapsible } from "#lib/components/collapsible/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import { injectStyle } from "../../kit/kit-style.js";
import PanelBasic from "./fixtures/collapsible-panel-basic.svelte";
import PanelControlled from "./fixtures/collapsible-panel-controlled.svelte";
import PanelEnableMotion from "./fixtures/collapsible-panel-enable-motion.svelte";
import PanelIgnoreReveal from "./fixtures/collapsible-panel-ignore-reveal.svelte";
import PanelMountDuringEnding from "./fixtures/collapsible-panel-mount-during-ending.svelte";

const PANEL_CONTENT = "This is panel content";

// Find-in-page is Chromium's only.
const supportsBeforeMatch = "onbeforematch" in document.body;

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

const SLOW_TRANSITION_PANEL_CSS = `
	.transition-test-panel {
		overflow: hidden;
		height: var(--collapsible-panel-height);
		transition-property: height;
		transition-duration: 999ms;
		transition-timing-function: linear;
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

// No input fires `beforematch`: the browser sends it to a find-in-page match.
function fireBeforeMatch(element: Element) {
	dispatch(element, new Event("beforematch", { bubbles: true, cancelable: false }));
}

describe("Collapsible.Panel", () => {
	it("warns when hiddenUntilFound overrides keepMounted={false}", async () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

		try {
			await render(PanelBasic, {
				trigger: false,
				panelProps: { hiddenUntilFound: true, keepMounted: false },
			});

			expect(warnSpy).toHaveBeenCalledWith(
				"Sohedra: The `keepMounted={false}` prop on `Collapsible.Panel` is ignored when `hiddenUntilFound` is enabled, since the panel must remain mounted while closed.",
			);
			expect(page.getByText(PANEL_CONTENT, { exact: true }).element().getAttribute("hidden")).toBe(
				"until-found",
			);
		} finally {
			warnSpy.mockRestore();
		}
	});

	describe("prop: keepMounted", () => {
		it("does not unmount the panel when true", async () => {
			await render(PanelControlled, { trigger: null });

			const trigger = page.getByRole("button").element();

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).not.toBe(null);
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).not.toBeVisible();
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toHaveAttribute("data-closed");

			dispatch(trigger, "click");
			await settle();

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger.getAttribute("aria-controls")).toBe(
				page.getByText(PANEL_CONTENT, { exact: true }).query()?.getAttribute("id"),
			);
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBeVisible();
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toHaveAttribute("data-open");
			expect(trigger).toHaveAttribute("data-panel-open");

			dispatch(trigger, "click");
			await settle();

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger.getAttribute("aria-controls")).toBe(null);
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).not.toBeVisible();
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toHaveAttribute("data-closed");
		});

		it.skipIf(false)(
			"hides the panel after external controlled close when true and no animations are applied",
			async () => {
				await render(PanelControlled, { externalToggle: true });

				const trigger = page.getByRole("button", { name: "Trigger" }).element();
				const externalTrigger = page.getByRole("button", { name: "toggle externally" }).element();
				const panel = page.getByText(PANEL_CONTENT, { exact: true }).element();

				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(panel).toHaveAttribute("hidden");
				expect(panel).toHaveAttribute("data-closed");
				expect(panel).not.toHaveAttribute("data-ending-style");

				await userEvent.click(externalTrigger);

				expect(trigger).toHaveAttribute("aria-expanded", "true");
				expect(panel).not.toHaveAttribute("hidden");
				expect(panel).toHaveAttribute("data-open");

				await userEvent.click(externalTrigger);

				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(panel).toHaveAttribute("hidden");
				expect(panel).toHaveAttribute("data-closed");
				expect(panel).not.toHaveAttribute("data-ending-style");
			},
		);
	});

	it("unmounts a panel that mounts after the close has already entered the ending phase", async () => {
		const renderedStatuses: Array<Collapsible.Panel.State["transitionStatus"]> = [];

		await render(PanelMountDuringEnding, {
			onStatus: (status) => {
				renderedStatuses.push(status);
			},
		});

		dispatch(page.getByRole("button", { name: "Trigger" }).element(), "click");

		await nextFrame();

		expect(renderedStatuses).toContain("ending");
		expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);
	});

	describe.skipIf(!supportsBeforeMatch)("interrupted beforematch opens", () => {
		// Clicks are dispatched: each case reads a transition or animation within its duration.
		it("keeps the temporary zero animation duration until the panel closes", async () => {
			style(`
				${SLIDE_DOWN_KEYFRAMES}
				${SLIDE_UP_KEYFRAMES}

				.animation-test-panel {
					overflow: hidden;
					animation-duration: 123ms;
				}

				.animation-test-panel[data-open] {
					animation-name: panel-slide-down;
				}

				.animation-test-panel[data-closed] {
					animation-name: panel-slide-up;
				}
			`);
			await render(PanelBasic, {
				panelProps: {
					class: "animation-test-panel",
					"data-testid": "panel",
					hiddenUntilFound: true,
					keepMounted: true,
				},
			});

			const panel = page.getByTestId("panel").element();
			const trigger = page.getByRole("button", { name: "Trigger" }).element();

			fireBeforeMatch(panel);

			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("data-open");
			});

			await nextFrame();
			await nextFrame();

			expect(getComputedStyle(panel).animationDuration).toBe("0s");

			dispatch(trigger, "click");

			// The animation runs only while the panel is closing, so check both in one snapshot.
			await vi.waitFor(() => {
				expect({
					closed: panel.hasAttribute("data-closed"),
					animations: panel.getAnimations().length,
				}).toEqual({ closed: true, animations: 1 });
			});

			expect(getComputedStyle(panel).animationDuration).toBe("0.123s");
		});

		// WebKit's real click takes longer than the 123 ms close this case reads.
		it.skipIf(server.browser === "webkit")(
			"restores the transition duration before the first close after a beforematch open",
			async () => {
				style(SLOW_TRANSITION_PANEL_CSS);
				await render(PanelBasic, {
					panelProps: {
						class: "transition-test-panel",
						"data-testid": "panel",
						hiddenUntilFound: true,
						keepMounted: true,
						style: "transition-duration: 123ms",
					},
				});

				const panel = page.getByTestId("panel").element();
				const trigger = page.getByRole("button", { name: "Trigger" }).element();

				fireBeforeMatch(panel);

				await vi.waitFor(() => {
					expect(panel).toHaveAttribute("data-open");
				});

				await nextFrame();
				await nextFrame();

				expect(getComputedStyle(panel).transitionDuration).toBe("0s");

				// All three hold only for a moment as the close starts, so each change of the panel's
				// attributes takes one snapshot: a loaded run's polling can miss the moment.
				const snapshots: object[] = [];
				const observer = new MutationObserver(() =>
					snapshots.push({
						endingStyle: panel.hasAttribute("data-ending-style"),
						transitionDuration: (panel as HTMLElement).style.transitionDuration,
						animations: panel.getAnimations().length,
					}),
				);
				observer.observe(panel, { attributes: true });
				onTestFinished(() => observer.disconnect());

				await userEvent.click(trigger);

				await vi.waitFor(() => {
					expect(snapshots).toContainEqual({
						endingStyle: true,
						transitionDuration: "123ms",
						animations: 1,
					});
				});
			},
		);

		it("does not suppress a later animated open after a no-motion beforematch open", async () => {
			style(TRANSITION_PANEL_CSS);
			await render(PanelEnableMotion);

			const panel = page.getByTestId("panel").element();
			const trigger = page.getByRole("button", { name: "Trigger" }).element();
			const enableMotion = page.getByRole("button", { name: "enable motion" }).element();

			fireBeforeMatch(panel);

			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("data-open");
			});

			dispatch(trigger, "click");

			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("data-closed");
			});

			dispatch(enableMotion, "click");
			dispatch(trigger, "click");

			expect(panel).toHaveAttribute("data-open");
			expect(panel.style.transitionDuration).toBe("123ms");
		});

		it("does not keep a hidden transition running after a hiddenUntilFound panel closes", async () => {
			// With animations on (adapted): with them off the close skips waiting, and the exit
			// transition the ending styles start is still running when the panel hides. React commits
			// the ending status a task later, after the frame, so its ending styles are never styled.
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			style(`
				.transition-test-panel {
					overflow: hidden;
					height: var(--collapsible-panel-height);
					opacity: 1;
					transition:
						height 1000ms linear,
						opacity 1000ms linear;
				}

				.transition-test-panel[data-starting-style],
				.transition-test-panel[data-ending-style] {
					height: 0;
					opacity: 0;
				}
			`);
			await render(PanelBasic, {
				panelProps: {
					class: "transition-test-panel",
					"data-testid": "panel",
					hiddenUntilFound: true,
				},
			});

			const panel = page.getByTestId("panel").element();
			const trigger = page.getByRole("button", { name: "Trigger" }).element();

			dispatch(trigger, "click");

			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("data-open");
			});

			dispatch(trigger, "click");

			await vi.waitFor(
				() => {
					expect(panel).toHaveAttribute("hidden", "until-found");
				},
				{ timeout: 3000 },
			);

			await nextFrame();
			await nextFrame();

			expect(
				panel.getAnimations().filter((animation) => animation.playState !== "finished").length,
			).toBe(0);
			expect(getComputedStyle(panel).opacity).toBe("0");
		});
	});

	describe.skipIf(!supportsBeforeMatch)("prop: hiddenUntilFound", () => {
		it("does not open or suppress the next trigger open when beforematch is canceled", async () => {
			const handleOpenChange = vi.fn(
				(nextOpen: boolean, eventDetails: Collapsible.Root.ChangeEventDetails) => {
					if (eventDetails.reason === REASONS.none) {
						eventDetails.cancel();
					}
				},
			);

			style(SLOW_TRANSITION_PANEL_CSS);
			await render(PanelBasic, {
				rootProps: { onOpenChange: handleOpenChange },
				panelProps: {
					class: "transition-test-panel",
					"data-testid": "panel",
					hiddenUntilFound: true,
					keepMounted: true,
					// Verifies canceled beforematch does not install the temporary 0s override.
					style: "transition-duration: 123ms",
				},
			});

			const panel = page.getByTestId("panel").element();
			const trigger = page.getByRole("button", { name: "Trigger" }).element();

			fireBeforeMatch(panel);
			// The browser drops `hidden` as part of revealing the match, regardless of
			// what the event handler decided.
			panel.removeAttribute("hidden");

			expect(handleOpenChange).toHaveBeenCalledOnce();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(panel).toHaveAttribute("data-closed");
			// A canceled reveal must leave the collapsed styles in place.
			expect(panel).toHaveAttribute("data-starting-style");
			expect(getComputedStyle(panel).height).toBe("0px");

			// A canceled reveal must also stay hidden and searchable.
			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("hidden", "until-found");
			});

			await userEvent.click(trigger);

			expect(handleOpenChange).toHaveBeenCalledTimes(2);
			expect(panel).toHaveAttribute("data-open");
			expect(panel.style.transitionDuration).toBe("123ms");
		});

		it("expands the panel while beforematch is being dispatched", async () => {
			style(SLOW_TRANSITION_PANEL_CSS);
			await render(PanelBasic, {
				panelProps: {
					class: "transition-test-panel",
					"data-testid": "panel",
					hiddenUntilFound: true,
				},
			});

			const panel = page.getByTestId("panel").element();

			expect(panel).toHaveAttribute("data-starting-style");

			let startingStyleWhenRevealed: boolean | undefined;
			let heightWhenRevealed: string | undefined;

			// Registered after the panel's own listener: it sees the panel as the browser measures the
			// match, once `beforematch` is handled; collapsed starting styles would measure as zero.
			panel.addEventListener("beforematch", () => {
				startingStyleWhenRevealed = panel.hasAttribute("data-starting-style");
				panel.removeAttribute("hidden");
				heightWhenRevealed = getComputedStyle(panel).height;
			});

			fireBeforeMatch(panel);

			expect(startingStyleWhenRevealed).toBe(false);
			expect(heightWhenRevealed).not.toBe("0px");
		});

		it("re-collapses the panel when the open state never arrives", async () => {
			style(SLOW_TRANSITION_PANEL_CSS);
			await render(PanelIgnoreReveal, {
				panelClass: "transition-test-panel",
				panelStyle: "transition-duration: 123ms",
				rerender: true,
			});

			const panel = page.getByTestId("panel").element();

			expect(panel).toHaveAttribute("data-starting-style");

			fireBeforeMatch(panel);
			// The browser drops `hidden` as part of revealing the match.
			panel.removeAttribute("hidden");

			// The panel renders the same props while it stays closed, so they cannot restore the
			// collapsed styles or the `hidden` state on their own.
			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("hidden", "until-found");
			});
			expect(panel).toHaveAttribute("data-starting-style");
			expect(getComputedStyle(panel).height).toBe("0px");

			await userEvent.click(page.getByRole("button", { name: "Rerender" }).element());

			expect(panel).toHaveAttribute("data-starting-style");
			expect(getComputedStyle(panel).height).toBe("0px");

			// The reveal never opened the panel, so it must not consume the motion of the
			// next ordinary open.
			await userEvent.click(page.getByRole("button", { name: "Trigger" }).element());

			expect(panel).toHaveAttribute("data-open");
			expect(getComputedStyle(panel).transitionDuration).toBe("0.123s");
		});

		it("re-collapses a keyframe panel when the open state never arrives", async () => {
			style(`
				@keyframes test-panel-slide-down {
					from { height: 0; }
					to { height: var(--collapsible-panel-height); }
				}

				@keyframes test-panel-slide-up {
					from { height: var(--collapsible-panel-height); }
					to { height: 0; }
				}

				.animation-test-panel {
					overflow: hidden;
				}

				.animation-test-panel[data-open] {
					animation: test-panel-slide-down 100ms ease-out;
				}

				.animation-test-panel[data-closed] {
					animation: test-panel-slide-up 100ms ease-in;
				}
			`);
			await render(PanelIgnoreReveal, { panelClass: "animation-test-panel" });

			const panel = page.getByTestId("panel").element();
			const trigger = page.getByRole("button", { name: "Trigger" }).element();

			// A full open/close cycle reaches the steady state where the closed panel
			// no longer carries `data-starting-style` (keyframe panels only hold it
			// until the animation type has been detected).
			await userEvent.click(trigger);
			await userEvent.click(trigger);

			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("hidden", "until-found");
			});
			expect(panel).not.toHaveAttribute("data-starting-style");

			fireBeforeMatch(panel);
			// The browser drops `hidden` as part of revealing the match.
			panel.removeAttribute("hidden");

			// The panel returns to the fully closed state without gaining attributes
			// it does not render.
			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("hidden", "until-found");
			});
			expect(panel).not.toHaveAttribute("data-starting-style");

			// The reveal never opened the panel, so it must not consume the motion of
			// the next ordinary open.
			await userEvent.click(trigger);

			expect(panel).toHaveAttribute("data-open");
			expect(getComputedStyle(panel).animationDuration).toBe("0.1s");
			expect(panel.getAnimations().length).toBeGreaterThan(0);
		});

		it('uses `hidden="until-found" to hide panel when true', async () => {
			const handleOpenChange = vi.fn();

			await render(PanelBasic, {
				trigger: null,
				rootProps: { defaultOpen: false, onOpenChange: handleOpenChange },
				panelProps: { hiddenUntilFound: true, keepMounted: true },
			});

			const panel = page.getByText(PANEL_CONTENT, { exact: true }).element();

			fireBeforeMatch(panel);

			expect(handleOpenChange.mock.calls.length).toBe(1);
			expect(panel).toHaveAttribute("data-open");
		});
	});
});
