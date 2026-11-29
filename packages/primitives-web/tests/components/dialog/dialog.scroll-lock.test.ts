// A modal dialog's page scroll lock: it waits for a third-party overlay still unlocking the page,
// and locks at once when the other lock can't affect the page.

import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle, nextTask } from "../../kit/kit-frames.js";
import { liftPopups } from "../../kit/kit-style.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import DialogBasic from "./fixtures/dialog-basic.svelte";
import DialogDefaultOpenClose from "./fixtures/dialog-default-open-close.svelte";
import DialogScrollHandoff from "./fixtures/dialog-scroll-handoff.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

describe("Dialog.Root", () => {
	describe("external scroll lock handoff", () => {
		afterEach(() => {
			document.documentElement.removeAttribute("style");
			document.body.removeAttribute("style");
			document.body.removeAttribute("data-scroll-locked");
		});

		// Each entry reproduces a real third-party locker's exact DOM mechanism. Their cleanup is
		// deferred past our own deferred lock, which is what an exit animation does in practice.
		// Fake time: the overlay unlocks 200ms after the dialog opens, and the case samples the lock
		// across that moment; the presses are dispatched, as a real one advances fake time.
		describe("when a third-party overlay is still unlocking", () => {
			useFakeTime();

			describe.each([
				{
					name: "react-remove-scroll, via an attribute and a stylesheet",
					lock: () => {
						const style = document.createElement("style");
						style.textContent = "body[data-scroll-locked]{overflow:hidden!important;}";
						document.head.appendChild(style);
						document.body.setAttribute("data-scroll-locked", "1");
						return () => {
							style.remove();
							document.body.removeAttribute("data-scroll-locked");
						};
					},
				},
				{
					name: "silk-hq, via the <body> overflow shorthand",
					lock: () => {
						document.body.style.setProperty("overflow", "hidden");
						return () => document.body.style.removeProperty("overflow");
					},
				},
				{
					name: "Ariakit, via <html> overflow longhands",
					lock: () => {
						const { style } = document.documentElement;
						style.setProperty("scrollbar-gutter", "stable");
						style.setProperty("overflow-x", "hidden");
						style.setProperty("overflow-y", "hidden");
						return () => {
							style.removeProperty("scrollbar-gutter");
							style.removeProperty("overflow-x");
							style.removeProperty("overflow-y");
						};
					},
				},
			])("$name", ({ lock }) => {
				it("keeps the page locked until it takes over, and unlocks on close", async () => {
					await render(DialogScrollHandoff, { lock });
					expect(`initial: ${isPageLocked()}`).toBe("initial: false");

					dispatch(
						page.getByRole("button", { name: "Open dialog", exact: true }).element(),
						"click",
					);
					await vi.waitFor(() => {
						expect(page.getByRole("dialog").query()).not.toBe(null);
					});

					// Spans the external unlock at 200ms: there must be no gap where the page scrolls.
					for (const at of [0, 120, 260, 400]) {
						await rest(at === 0 ? 0 : 140);
						await settle();
						expect(`t${at}: ${isPageLocked()}`).toBe(`t${at}: true`);
					}

					dispatch(
						page.getByRole("button", { name: "Close dialog", exact: true }).element(),
						"click",
					);
					await vi.waitFor(() => {
						expect(page.getByRole("dialog").query()).toBe(null);
					});
					await vi.waitFor(() => {
						expect(`after close: ${isPageLocked()}`).toBe("after close: false");
					});
				});
			});
		});

		it("locks immediately when an external <body> lock cannot affect the page", async () => {
			// <html> owns the viewport scroll, so `overflow: hidden` on <body> leaves the page
			// scrollable and must not be mistaken for an effective lock.
			document.documentElement.style.overflowY = "scroll";
			document.body.style.overflowY = "hidden";

			await render(DialogDefaultOpenClose);

			// Flush the scroll locker's deferred lock, scheduled on a 0ms timeout.
			await nextTask();
			await settle();

			expect(hasOwnScrollLock(document)).toBe(true);

			dispatch(page.getByRole("button", { name: "Close dialog", exact: true }).element(), "click");
			await vi.waitFor(() => {
				expect(hasOwnScrollLock(document)).toBe(false);
			});
		});
	});
});

// The viewport takes its overflow from <html>, falling back to <body> when <html> doesn't
// establish its own scroll container. Whichever one propagates decides if the user can scroll.
function isPageLocked() {
	const html = document.documentElement;
	const { overflow, overflowX, overflowY } = getComputedStyle(html);
	const htmlScrolls = /auto|scroll|overlay|hidden|clip/.test(overflow + overflowY + overflowX);
	return /hidden|clip/.test(getComputedStyle(htmlScrolls ? html : document.body).overflowY);
}

// When <html> is the viewport scroller, the library hides its overflow to lock the page. An
// external <body> lock never touches <html>, so this distinguishes a lock the library applied
// itself from one it is still waiting to take over.
function hasOwnScrollLock(doc: Document) {
	return doc.documentElement.style.overflowX === "hidden";
}

describe("Dialog.Root with every part", () => {
	it("locks scroll while modal and closes on a backdrop press", async () => {
		await render(DialogBasic, { withBackdrop: true });
		await userEvent.click(page.getByTestId("trigger").element());
		await page.getByRole("dialog").findElement();
		await vi.waitFor(() =>
			expect(
				getComputedStyle(document.documentElement).overflowY === "hidden" ||
					getComputedStyle(document.body).overflowY === "hidden",
			).toBe(true),
		);
		await userEvent.click(page.getByTestId("backdrop").element());
		await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
	});
});
