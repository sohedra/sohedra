// PreviewCard with several triggers beyond the shared suite: bystanders that don't re-render,
// switching and unmounting triggers, and trigger B entered during A's close transition. A focus
// opens a card only while `:focus-visible`, so each case presses a key before it renders.
import { PREVIEW_CARD_OPEN_DELAY as OPEN_DELAY } from "@sohedra/primitives-core/preview-card";
import { mount, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { PreviewCard } from "#lib/components/preview-card/index.js";
import type { PreviewCardRootChangeEventDetails } from "#lib/components/preview-card/preview-card-types.js";

import { settle } from "../../kit/kit-frames.js";
import { away, fakeHover, fakeLeave } from "../../kit/kit-hover.js";
import { injectStyle } from "../../kit/kit-style.js";
import PreviewCardDetachedCloseTransition from "./fixtures/preview-card-detached-close-transition.svelte";
import PreviewCardDetachedContainedTriggers from "./fixtures/preview-card-detached-contained-triggers.svelte";
import PreviewCardDetachedDefaultOpenMigrate from "./fixtures/preview-card-detached-default-open-migrate.svelte";
import PreviewCardDetachedKeepMounted from "./fixtures/preview-card-detached-keep-mounted.svelte";
import PreviewCardDetachedThreeTriggers from "./fixtures/preview-card-detached-three-triggers.svelte";
import PreviewCardDetachedUnmountActive from "./fixtures/preview-card-detached-unmount-active.svelte";

const CLOSE_TRANSITION_MS = 50;
const CLOSE_TRANSITION_TIMEOUT = 300;
/** An opening within half the open delay is an instant one, even on a loaded machine. */
const WITHIN_DELAY = OPEN_DELAY / 2;
/** A delayed opening comes within a few open delays, even on a loaded machine. */
const AFTER_DELAY = { timeout: OPEN_DELAY * 4 };

describe("PreviewCard with several triggers", () => {
	beforeEach(async () => {
		await userEvent.keyboard("{Escape}");
	});

	// A MutationObserver on the bystander's element (Trigger 3) asserts that nothing of it changes while the popup opens, closes or moves between the other triggers.
	describe("does not re-render inactive triggers", () => {
		const observers: MutationObserver[] = [];

		afterEach(() => {
			observers.splice(0).forEach((observer) => observer.disconnect());
		});

		/** Watches the bystander's element; `changes()` lists what changed on it so far. */
		function watchBystander(element: Element) {
			const records: MutationRecord[] = [];
			const observer = new MutationObserver((list) => records.push(...list));
			observer.observe(element, {
				attributes: true,
				characterData: true,
				childList: true,
				subtree: true,
			});
			observers.push(observer);
			return {
				changes() {
					records.push(...observer.takeRecords());
					return records.map((record) => record.attributeName ?? record.type);
				},
			};
		}

		async function renderPreviewCard() {
			const handle = PreviewCard.createHandle();

			await render(PreviewCardDetachedThreeTriggers, { handle });

			return {
				handle,
				bystander: watchBystander(page.getByText("Trigger 3", { exact: true }).element()),
				trigger1: page.getByText("Trigger 1", { exact: true }).element(),
				trigger2: page.getByText("Trigger 2", { exact: true }).element(),
			};
		}

		async function expectOpenedBy(trigger: Element) {
			expect(await page.getByTestId("popup").findElement()).not.toBe(null);
			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("data-popup-open");
			});
		}

		async function expectClosed(trigger: Element) {
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").query()).toBe(null);
			});
			expect(trigger).not.toHaveAttribute("data-popup-open");
		}

		it("when opened and closed imperatively", async () => {
			const { handle, bystander, trigger1 } = await renderPreviewCard();

			async function openAndClose() {
				handle.open("trigger-1");
				await settle();
				await expectOpenedBy(trigger1);
				handle.close();
				await settle();
				await expectClosed(trigger1);
			}

			await openAndClose();
			await openAndClose();
			expect(bystander.changes()).toEqual([]);
		});

		it("when the popup moves to another trigger", async () => {
			const { handle, bystander, trigger1, trigger2 } = await renderPreviewCard();

			handle.open("trigger-1");
			await settle();
			await expectOpenedBy(trigger1);
			handle.open("trigger-2");
			await settle();
			await expectOpenedBy(trigger2);
			expect(trigger1).not.toHaveAttribute("data-popup-open");
			handle.close();
			await settle();
			await expectClosed(trigger2);
			expect(bystander.changes()).toEqual([]);
		});

		it("when focus opens and closes the popup", async () => {
			const { bystander, trigger1 } = await renderPreviewCard();

			async function openAndClose() {
				trigger1.focus();
				await settle();
				await expectOpenedBy(trigger1);
				trigger1.blur();
				await settle();
				await expectClosed(trigger1);
			}

			await openAndClose();
			await openAndClose();
			expect(bystander.changes()).toEqual([]);
		});

		it("when hover opens and closes the popup", async () => {
			const { bystander, trigger1, trigger2 } = await renderPreviewCard();

			await userEvent.hover(trigger1);
			await expectOpenedBy(trigger1);
			await away();
			await userEvent.hover(trigger2);
			await expectOpenedBy(trigger2);
			await away();
			await expectClosed(trigger2);
			expect(bystander.changes()).toEqual([]);
		});

		it("sees the bystander change once it becomes the active trigger (control)", async () => {
			const { handle, bystander } = await renderPreviewCard();

			handle.open("trigger-3");
			await settle();
			await page.getByTestId("popup").findElement();
			await vi.waitFor(() => {
				expect(bystander.changes()).toContain("data-popup-open");
			});
			handle.close();
			await settle();
		});
	});

	describe("handle-backed root ownership", () => {
		it("keeps a default-open root open while a detached trigger migrates after the initial commit", async () => {
			const handle = PreviewCard.createHandle();
			const onOpenChange = vi.fn();
			const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
			const container = document.createElement("div");
			document.body.appendChild(container);

			let isOpen = false;
			let popupIsOpen = false;
			let unexpectedErrors: unknown[][] = [];

			// Mounting outside act keeps the browser's native ordering of the queued microtasks.
			const app = mount(PreviewCardDetachedDefaultOpenMigrate, {
				target: container,
				props: { handle, onOpenChange },
			});
			try {
				await vi.waitFor(() => {
					expect(page.getByRole("link", { name: "Trigger" }).element()).toHaveAttribute(
						"data-popup-open",
					);
				});

				isOpen = handle.isOpen;
				popupIsOpen =
					document
						.querySelector('[data-testid="default-open-content"]')
						?.hasAttribute("data-open") ?? false;
			} finally {
				void unmount(app);
				container.remove();
				unexpectedErrors = consoleError.mock.calls;
				consoleError.mockRestore();
			}

			expect(unexpectedErrors).toEqual([]);
			expect(isOpen).toBe(true);
			expect(popupIsOpen).toBe(true);
			expect(onOpenChange).not.toHaveBeenCalled();
		});
	});

	describe("multiple triggers within Root", () => {
		it("opens the preview card immediately when hovering another trigger", async () => {
			const popupId = "popup-id";
			await render(PreviewCardDetachedContainedTriggers, {
				content: "label",
				popupTestId: popupId,
				trigger2Delay: 2000,
			});

			const trigger1 = page.getByRole("link", { name: "Trigger 1" }).element();
			const trigger2 = page.getByRole("link", { name: "Trigger 2" }).element();

			await userEvent.hover(trigger1);
			expect(page.getByTestId(popupId).query()).toBeVisible();
			expect(page.getByTestId(popupId).element().textContent).toBe("Content: 1");

			await userEvent.hover(trigger2);
			expect(page.getByTestId(popupId).query()).toBeVisible();
			expect(page.getByTestId(popupId).element().textContent).toBe("Content: 2");
		});

		it("opens again after escape when focusing another trigger", async () => {
			const popupId = "popup-id";
			await render(PreviewCardDetachedContainedTriggers, {
				content: "plain",
				popupTestId: popupId,
			});

			const trigger1 = page.getByRole("link", { name: "Trigger 1" }).element();
			const trigger2 = page.getByRole("link", { name: "Trigger 2" }).element();

			trigger1.focus();
			await settle();
			await vi.waitFor(() => {
				expect(page.getByTestId(popupId).query()).toBeVisible();
			});

			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => {
				expect(page.getByTestId(popupId).query()).toBe(null);
			});

			trigger2.focus();
			await settle();
			await vi.waitFor(() => {
				expect(page.getByTestId(popupId).query()).toBeVisible();
			});
		});

		it("switches immediately when focusing another trigger while open", async () => {
			await render(PreviewCardDetachedContainedTriggers, { content: "span", trigger2Delay: 2000 });

			const trigger1 = page.getByRole("link", { name: "Trigger 1" }).element();
			const trigger2 = page.getByRole("link", { name: "Trigger 2" }).element();

			trigger1.focus();
			await settle();
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("1");
			});

			trigger2.focus();
			await settle();
			expect(page.getByTestId("content").element().textContent).toBe("2");
		});

		it("closes when the active trigger unmounts", async () => {
			const screen = await render(PreviewCardDetachedUnmountActive);

			expect(await page.getByTestId("content").findElement()).toHaveTextContent("1");

			screen.component.removeFirstTrigger();
			await settle();

			const trigger2 = page.getByRole("link", { name: "Trigger 2" }).element();

			await vi.waitFor(() => {
				expect(page.getByTestId("content").query()).toBe(null);
			});
			expect(page.getByRole("link", { name: "Trigger 1" }).query()).toBe(null);
			expect(trigger2).not.toHaveAttribute("data-popup-open");
		});

		it("stays open when the active trigger unmount close is canceled", async () => {
			const onOpenChange = vi.fn(
				(nextOpen: boolean, details: PreviewCardRootChangeEventDetails) => {
					if (!nextOpen) {
						details.cancel();
					}
				},
			);

			const screen = await render(PreviewCardDetachedUnmountActive, { onOpenChange });

			expect(await page.getByTestId("content").findElement()).toHaveTextContent("1");

			screen.component.removeFirstTrigger();
			await settle();

			const trigger2 = page.getByRole("link", { name: "Trigger 2" }).element();

			await vi.waitFor(() => {
				expect(onOpenChange).toHaveBeenCalledWith(
					false,
					expect.objectContaining({ reason: "none" }),
				);
			});
			expect(page.getByRole("link", { name: "Trigger 1" }).query()).toBe(null);
			expect(trigger2).not.toHaveAttribute("data-popup-open");
			expect(page.getByTestId("content").element()).toHaveTextContent("1");
		});
	});

	describe("multiple detached triggers", () => {
		it("moves to a different trigger when reopened with keepMounted=true", async () => {
			const previewCardHandle = PreviewCard.createHandle();
			await render(PreviewCardDetachedKeepMounted, { handle: previewCardHandle });

			const trigger1 = page.getByRole("link", { name: "Trigger 1" }).element();
			const trigger2 = page.getByRole("link", { name: "Trigger 2" }).element();
			const positioner = page.getByTestId("positioner").element();

			await userEvent.hover(trigger1);

			await vi.waitFor(() => {
				expect(page.getByText("Content", { exact: true }).element()).toBeVisible();
			});

			await vi.waitFor(() => {
				expect(
					Math.abs(positioner.getBoundingClientRect().left - trigger1.getBoundingClientRect().left),
				).toBeLessThanOrEqual(1);
			});

			await userEvent.unhover(trigger1);

			await vi.waitFor(() => {
				expect(positioner).toHaveAttribute("hidden");
			});

			await userEvent.hover(trigger2);

			await vi.waitFor(() => {
				expect(page.getByText("Content", { exact: true }).element()).toBeVisible();
			});

			await vi.waitFor(() => {
				expect(
					Math.abs(positioner.getBoundingClientRect().left - trigger2.getBoundingClientRect().left),
				).toBeLessThanOrEqual(1);
			});
		});

		it("closes when the active detached trigger unmounts", async () => {
			const testPreviewCard = PreviewCard.createHandle<number>();

			const screen = await render(PreviewCardDetachedUnmountActive, { handle: testPreviewCard });

			expect(await page.getByTestId("content").findElement()).toHaveTextContent("1");

			screen.component.removeFirstTrigger();
			await settle();

			const trigger2 = page.getByRole("link", { name: "Trigger 2" }).element();

			await vi.waitFor(() => {
				expect(page.getByTestId("content").query()).toBe(null);
			});
			expect(page.getByRole("link", { name: "Trigger 1" }).query()).toBe(null);
			expect(trigger2).not.toHaveAttribute("data-popup-open");
		});

		// The hovers in the close-transition cases are sent as events: each case times them against a
		// 50 ms close animation, which a real move's own duration blurs.
		it("opens immediately when entering trigger B during trigger A close transition", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const testPreviewCard = PreviewCard.createHandle<number>();
			injectStyle(`
				@keyframes preview-card-a-to-b-close-transition {
					from { opacity: 1; }
					to { opacity: 0.01; }
				}
				[data-testid="popup"][data-ending-style] {
					animation: preview-card-a-to-b-close-transition ${CLOSE_TRANSITION_MS}ms linear forwards;
				}
			`);
			await render(PreviewCardDetachedCloseTransition, {
				handle: testPreviewCard,
				trigger1Delay: 0,
				trigger2Delay: OPEN_DELAY,
			});

			const trigger1 = page.getByRole("link", { name: "Trigger 1" }).element();
			const trigger2 = page.getByRole("link", { name: "Trigger 2" }).element();

			fakeHover(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("1");
			});

			fakeLeave(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").element()).toHaveAttribute("data-ending-style");
			});

			fakeHover(trigger2);

			await vi.waitFor(
				() => {
					expect(page.getByTestId("content").element().textContent).toBe("2");
				},
				{ timeout: WITHIN_DELAY },
			);
		});

		it("still respects trigger B open delay after trigger A close transition finishes", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const testPreviewCard = PreviewCard.createHandle<number>();
			injectStyle(`
				@keyframes preview-card-a-to-b-post-close-delay {
					from { opacity: 1; }
					to { opacity: 0.01; }
				}
				[data-testid="popup"][data-ending-style] {
					animation: preview-card-a-to-b-post-close-delay ${CLOSE_TRANSITION_MS}ms linear forwards;
				}
			`);
			await render(PreviewCardDetachedCloseTransition, {
				handle: testPreviewCard,
				trigger1Delay: 0,
				trigger2Delay: OPEN_DELAY,
			});

			const trigger1 = page.getByRole("link", { name: "Trigger 1" }).element();
			const trigger2 = page.getByRole("link", { name: "Trigger 2" }).element();

			fakeHover(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("1");
			});

			fakeLeave(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").element()).toHaveAttribute("data-ending-style");
			});

			// Once close transition is done, this should behave like a normal delayed open.
			await vi.waitFor(
				() => {
					expect(page.getByTestId("popup").element()).not.toHaveAttribute("data-ending-style");
				},
				{ timeout: CLOSE_TRANSITION_TIMEOUT },
			);
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").element()).toHaveAttribute("data-closed");
			});

			fakeHover(trigger2);

			// Must not open immediately once close transition has finished.
			await vi.waitFor(
				() => {
					expect(page.getByTestId("popup").element()).toHaveAttribute("data-closed");
				},
				{ timeout: WITHIN_DELAY },
			);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup").element()).toHaveAttribute("data-open");
			}, AFTER_DELAY);
		});

		it("reopens immediately when re-hovering trigger A during its close transition", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			const testPreviewCard = PreviewCard.createHandle<number>();
			injectStyle(`
				@keyframes preview-card-reopen-during-close {
					from { opacity: 1; }
					to { opacity: 0.01; }
				}
				[data-testid="popup"][data-ending-style] {
					animation: preview-card-reopen-during-close ${CLOSE_TRANSITION_MS}ms linear forwards;
				}
			`);

			await render(PreviewCardDetachedCloseTransition, {
				handle: testPreviewCard,
				trigger1Delay: OPEN_DELAY,
			});

			const trigger1 = page.getByRole("link", { name: "Trigger 1" }).element();

			fakeHover(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("1");
			});

			fakeLeave(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").element()).toHaveAttribute("data-ending-style");
			});

			fakeHover(trigger1);

			await vi.waitFor(
				() => {
					expect(page.getByTestId("popup").element()).toHaveAttribute("data-open");
				},
				{ timeout: WITHIN_DELAY },
			);
			expect(page.getByTestId("popup").element()).not.toHaveAttribute("data-closed");
			expect(page.getByTestId("content").element().textContent).toBe("1");
		});

		it("respects open delay on later same-trigger hovers after close lifecycle finishes", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			const testPreviewCard = PreviewCard.createHandle<number>();
			injectStyle(`
				@keyframes preview-card-reopen-during-close-delay {
					from { opacity: 1; }
					to { opacity: 0.01; }
				}
				[data-testid="popup"][data-ending-style] {
					animation: preview-card-reopen-during-close-delay ${CLOSE_TRANSITION_MS}ms linear forwards;
				}
			`);

			await render(PreviewCardDetachedCloseTransition, {
				handle: testPreviewCard,
				trigger1Delay: OPEN_DELAY,
			});

			const trigger1 = page.getByRole("link", { name: "Trigger 1" }).element();

			// First cycle: close and immediate re-hover during close lifecycle should reopen.
			fakeHover(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("1");
			});
			fakeLeave(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").element()).toHaveAttribute("data-ending-style");
			});
			fakeHover(trigger1);
			await vi.waitFor(
				() => {
					expect(page.getByTestId("popup").element()).toHaveAttribute("data-open");
				},
				{ timeout: WITHIN_DELAY },
			);
			expect(page.getByTestId("popup").element()).not.toHaveAttribute("data-closed");

			// Second cycle: once close lifecycle has fully finished, a fresh hover must honor OPEN_DELAY.
			fakeLeave(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").element()).toHaveAttribute("data-closed");
			});
			await vi.waitFor(
				() => {
					expect(page.getByTestId("popup").element()).not.toHaveAttribute("data-ending-style");
				},
				{ timeout: CLOSE_TRANSITION_TIMEOUT },
			);

			fakeHover(trigger1);

			// Should not reopen immediately this time.
			await vi.waitFor(
				() => {
					expect(page.getByTestId("popup").element()).toHaveAttribute("data-closed");
				},
				{ timeout: WITHIN_DELAY },
			);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup").element()).toHaveAttribute("data-open");
			}, AFTER_DELAY);
		});
	});
});
