// The popup suite's close requests: the `close` action while closed or open, a pending hover open
// the action cancels, a canceled close that asked to stay mounted, and `preventUnmountOnClose()`
// called after an await. Run by `describePopupConformance`.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { isInaccessible } from "@testing-library/dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { nextFrame, settle } from "../kit/kit-frames.js";
import { fakeHover, fakeLeave } from "../kit/kit-hover.js";
import { injectStyle } from "../kit/kit-style.js";
import { rest, useFakeTime } from "../kit/kit-time.js";
import type {
	OpenChangeEventDetails,
	PopupConformanceParts,
	PopupConformanceSetup,
} from "./conformance-popup.js";

/** The details of an open change, with the request to stay mounted after a close. */
interface CloseDetails extends OpenChangeEventDetails {
	preventUnmountOnClose: () => void;
}

/** The Root's actions, which each popup's demo exports as `rootActions`. */
interface RootActions {
	close(): void;
	unmount(): void;
}

const DELAY = 100;

/** Every popup's close details carry `preventUnmountOnClose()`, which the suite's type leaves out. */
const preventUnmount = (eventDetails: OpenChangeEventDetails) =>
	(eventDetails as CloseDetails).preventUnmountOnClose();

const trigger = () => page.getByTestId("trigger");
const popup = () => page.getByTestId("popup");

let animations = 0;

/**
 * Runs the close-request cases for the popup `name`. `propsFor` maps the parts' props onto the
 * demo's, as the popup suite does.
 */
export function describePopupCloseConformance(
	name: string,
	setup: () => PopupConformanceSetup,
	propsFor: (parts: PopupConformanceParts) => Record<string, unknown>,
): void {
	async function renderPopup(parts: PopupConformanceParts) {
		const screen = await render(setup().demo, propsFor(parts));
		const actions = (screen.component as { rootActions: RootActions }).rootActions;
		return { screen, actions };
	}

	// Read without retrying: under fake time a retrying `expect.element` advances the clock.
	const isOpen = () => popup().query()?.hasAttribute("data-open") ?? false;
	const isClosed = () => {
		const element = popup().query();
		return element === null || isInaccessible(element) || !element.hasAttribute("data-open");
	};

	describe(`${name} popup close requests`, () => {
		afterEach(() => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
		});

		describe("prop: onOpenChange", () => {
			it("is not called when the `close` action is called while closed", async () => {
				const onOpenChange = vi.fn();
				const { actions } = await renderPopup({ root: { onOpenChange } });

				actions.close();
				await settle();

				expect(onOpenChange).not.toHaveBeenCalled();
				await expect.element(trigger()).not.toHaveAttribute("data-popup-open");
			});

			it("is called when the `close` action is called while open", async () => {
				const onOpenChange = vi.fn();
				const { actions } = await renderPopup({ root: { defaultOpen: true, onOpenChange } });
				await expect.element(popup()).toBeVisible();

				actions.close();
				await settle();

				expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
					false,
					expect.objectContaining({ reason: REASONS.imperativeAction }),
				);
				await expect.poll(isClosed).toBe(true);
			});

			it("closes normally after a canceled close that asked to keep the popup mounted", async () => {
				let closes = 0;
				const onOpenChange = vi.fn((open: boolean, eventDetails: OpenChangeEventDetails) => {
					if (!open) {
						closes += 1;
						if (closes === 1) {
							preventUnmount(eventDetails);
							eventDetails.cancel();
						}
					}
				});
				const onOpenChangeComplete = vi.fn();
				await renderPopup({ root: { defaultOpen: true, onOpenChange, onOpenChangeComplete } });
				await expect.element(popup()).toBeVisible();

				await userEvent.keyboard("{Escape}");
				await settle();
				await expect.element(popup()).toBeVisible();

				await userEvent.keyboard("{Escape}");
				await expect.poll(() => closes).toBe(2);
				await expect.poll(isClosed).toBe(true);
				// The canceled close's request to stay mounted is gone, so the close finishes.
				await vi.waitFor(() => {
					expect(onOpenChangeComplete).toHaveBeenCalledWith(false);
				});
			});
		});

		describe.runIf(setup().triggerAction === "hover")("a pending hover open", () => {
			useFakeTime();

			it("is canceled by the `close` action", async () => {
				const onOpenChange = vi.fn();
				const { actions } = await renderPopup({
					root: { onOpenChange },
					trigger: { delay: DELAY },
				});

				fakeHover(trigger().element());
				actions.close();
				await rest(DELAY * 2);

				expect(onOpenChange).not.toHaveBeenCalled();
				expect(popup().query()).toBe(null);
			});

			it("is canceled by the `close` action while the closed popup is still mounted", async () => {
				const onOpenChange = vi.fn((open: boolean, eventDetails: OpenChangeEventDetails) => {
					if (!open) {
						preventUnmount(eventDetails);
					}
				});
				const { actions } = await renderPopup({
					root: { defaultOpen: true, onOpenChange },
					trigger: { delay: DELAY },
				});
				await settle();
				await userEvent.keyboard("{Escape}");
				await settle();
				expect(popup().query()).not.toBe(null);
				expect(isOpen()).toBe(false);
				onOpenChange.mockClear();

				fakeHover(trigger().element());
				actions.close();
				await rest(DELAY * 2);

				expect(onOpenChange).not.toHaveBeenCalled();
				expect(isOpen()).toBe(false);
			});

			it("reopens the closed popup that is still mounted once the delay ends", async () => {
				const onOpenChange = vi.fn((open: boolean, eventDetails: OpenChangeEventDetails) => {
					if (!open) {
						preventUnmount(eventDetails);
					}
				});
				await renderPopup({ root: { defaultOpen: true, onOpenChange }, trigger: { delay: DELAY } });
				await settle();
				await userEvent.keyboard("{Escape}");
				await settle();
				expect(isOpen()).toBe(false);
				onOpenChange.mockClear();

				fakeHover(trigger().element());
				await rest(DELAY * 2);

				expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
				expect(isOpen()).toBe(true);
			});

			it("reports nothing when the pointer leaves the trigger before the delay ends", async () => {
				const onOpenChange = vi.fn();
				await renderPopup({ root: { onOpenChange }, trigger: { delay: DELAY } });

				fakeHover(trigger().element());
				fakeLeave(trigger().element());
				await rest(DELAY * 2);

				expect(onOpenChange).not.toHaveBeenCalled();
				expect(popup().query()).toBe(null);
			});

			it("opens the popup once the delay ends", async () => {
				const onOpenChange = vi.fn();
				await renderPopup({ root: { onOpenChange }, trigger: { delay: DELAY } });

				fakeHover(trigger().element());
				await rest(DELAY * 2);

				expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
				expect(popup().query()).not.toBe(null);
			});
		});

		describe.runIf(setup().exitAnimation ?? true)("an exit animation", () => {
			it("doesn't finish the close when onOpenChange prevents unmounting after an await", async () => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
				animations += 1;
				const animation = `popup-close-conformance-${animations}`;
				injectStyle(`
					@keyframes ${animation} { to { opacity: 0; } }
					.${animation}[data-ending-style] { animation: ${animation} 100ms; }
				`);
				const onOpenChangeComplete = vi.fn();
				await renderPopup({
					root: {
						defaultOpen: true,
						onOpenChangeComplete,
						onOpenChange: (open, eventDetails) => {
							if (!open) {
								// As an app does after an await in its handler.
								void Promise.resolve().then(() => {
									preventUnmount(eventDetails);
								});
							}
						},
					},
					popup: { class: animation },
				});
				await expect.element(popup()).toBeVisible();

				await userEvent.keyboard("{Escape}");
				await expect.element(popup()).toHaveAttribute("data-ending-style");
				// Waits for the exit animation to end, then for what would unmount the popup.
				await Promise.all(
					popup()
						.element()
						.getAnimations()
						.map((running) => running.finished),
				);
				await nextFrame();
				await settle();

				expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
				expect(popup().query()).not.toBe(null);
			});
		});
	});
}
