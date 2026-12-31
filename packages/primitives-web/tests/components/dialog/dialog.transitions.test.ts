// A dialog's opening over time: when onOpenChangeComplete reports the opening done, with an enter
// animation that restarts or a dismissal during it.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import { injectStyle, liftPopups } from "../../kit/kit-style.js";
import DialogOpenChangeComplete from "./fixtures/dialog-open-change-complete.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

describe.each([
	{ name: "contained triggers", variant: "contained" as const },
	{ name: "detached triggers", variant: "detached" as const },
	{ name: "multiple detached triggers", variant: "multiple" as const },
])("Dialog.Root when using $name", ({ variant }) => {
	describe("prop: onOpenChangeComplete", () => {
		it("waits for a restarted enter animation to finish", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			const onOpenChangeComplete = vi.fn();

			injectStyle(`
				@keyframes test-enter-a {
					from {
						opacity: 0;
					}
				}

				@keyframes test-enter-b {
					from {
						opacity: 0;
					}
				}

				/* Long: the swap replaces it, so it can't end before the swap in a loaded run. */
				.animation-test-indicator.animation-a[data-open] {
					animation: test-enter-a 60s linear;
				}

				.animation-test-indicator.animation-b[data-open] {
					animation: test-enter-b 50ms linear;
				}
			`);

			await render(DialogOpenChangeComplete, {
				variant,
				onOpenChangeComplete,
				classNameFor: (animation: "a" | "b") => `animation-test-indicator animation-${animation}`,
			});

			const openButton = page.getByText("Open externally", { exact: true }).element();
			await userEvent.click(openButton);

			const popup = page.getByTestId("dialog-popup").element();
			await vi.waitFor(() => {
				expect(popup.getAnimations().length).not.toBe(0);
			});

			// The app swaps the animation: its button is behind the modal backdrop, so a script
			// clicks it.
			(page.getByText("Swap animation", { exact: true }).element() as HTMLElement).click();

			await settle();
			expect(onOpenChangeComplete.mock.calls.length).toBe(0);

			await vi.waitFor(() => {
				expect(onOpenChangeComplete.mock.calls.length).toBe(1);
			});
			expect(onOpenChangeComplete.mock.calls[0]![0]).toBe(true);
		});

		it("does not get called on open when dismissed during the enter animation", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			const onOpenChangeComplete = vi.fn();

			injectStyle(`
				.animation-test-indicator {
					opacity: 0;
					transition: opacity 200ms linear;
				}

				/* A long enter, so the real outside click lands during it under load too. */
				.animation-test-indicator[data-open] {
					opacity: 1;
					transition-duration: 2s;
				}

				.animation-test-indicator[data-open][data-starting-style] {
					opacity: 0;
				}

				.animation-test-indicator[data-ending-style] {
					opacity: 0;
				}
			`);

			await render(DialogOpenChangeComplete, {
				variant,
				onOpenChangeComplete,
			});

			const openButton = page.getByText("Open externally", { exact: true }).element();
			await userEvent.click(openButton);

			await vi.waitFor(() => {
				expect(page.getByTestId("dialog-popup").query()).not.toBe(null);
			});

			const popup = page.getByTestId("dialog-popup").element();
			await vi.waitFor(() => {
				// A running animation implies at least one animation exists.
				expect(popup.getAnimations().some((anim) => anim.playState !== "finished")).toBe(true);
			});

			await userEvent.click(document.body);

			await vi.waitFor(() => {
				expect(page.getByTestId("dialog-popup").query()).toBe(null);
			});

			expect(onOpenChangeComplete.mock.calls.length).toBe(1);
			expect(onOpenChangeComplete.mock.calls[0]![0]).toBe(false);
		});
	});
});
