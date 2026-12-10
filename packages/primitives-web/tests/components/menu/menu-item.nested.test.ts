// Menu.Item nested popups: keeps the dialog open after a press-drag-release activation

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
// Menu.Root: returns focus on Escape after a controlled root ignores a Shift+Tab close; keeps
// focus in the menu when a Shift+Tab close is canceled; hover opening; opening; warns that nested
// menus ignore the modal prop…
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";

import { settle } from "../../kit/kit-frames.js";
import MenuRootCDialogFromItem from "./fixtures/menu-root-c-dialog-from-item.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * React Testing Library's `asyncWrapper` ends every `findBy*` with a `setTimeout(0)`, which lets
 * the scroll lock (applied a timeout after the menu opens) land before the next assertion.
 */

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe.skipIf(server.browser !== "chromium")("opening a dialog from an item", () => {
		it("keeps the dialog open after a press-drag-release activation", async () => {
			const { cdp } = await import("vitest/browser");
			const dialogOpenChangeSpy = vi.fn();
			const documentClicks: MouseEvent[] = [];

			await render(MenuRootCDialogFromItem, {
				onDialogOpenChange: (nextOpen: boolean, eventDetails: { reason: string }) => {
					dialogOpenChangeSpy(nextOpen, eventDetails.reason);
				},
			});

			const trigger = page.getByRole("button", { name: "Open menu" }).element();
			const frame = window.frameElement as HTMLIFrameElement | null;
			const frameRect = frame?.getBoundingClientRect();
			const frameOffset = {
				x: (frameRect?.left ?? 0) + (frame?.clientLeft ?? 0),
				y: (frameRect?.top ?? 0) + (frame?.clientTop ?? 0),
			};

			function centerOf(element: Element) {
				const rect = element.getBoundingClientRect();
				return {
					x: frameOffset.x + rect.left + rect.width / 2,
					y: frameOffset.y + rect.top + rect.height / 2,
				};
			}

			const session = cdp();

			function recordClick(event: MouseEvent) {
				documentClicks.push(event);
			}

			document.addEventListener("click", recordClick, true);

			try {
				const triggerCenter = centerOf(trigger);
				await session.send("Input.dispatchMouseEvent", {
					type: "mouseMoved",
					...triggerCenter,
				});
				await session.send("Input.dispatchMouseEvent", {
					type: "mousePressed",
					...triggerCenter,
					button: "left",
					buttons: 1,
					clickCount: 1,
				});
				await settle();

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				// Exceed the impatient-click threshold so releasing over the item
				// activates it instead of being treated as part of a quick click.
				await wait(200);

				const item = page.getByRole("menuitem", { name: "Open dialog" }).element();
				const itemCenter = centerOf(item);
				await session.send("Input.dispatchMouseEvent", {
					type: "mouseMoved",
					...itemCenter,
					buttons: 1,
				});
				await session.send("Input.dispatchMouseEvent", {
					type: "mouseReleased",
					...itemCenter,
					button: "left",
					buttons: 0,
					clickCount: 1,
				});
				await settle();

				// The item activates on release: the menu closes and the dialog opens.
				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).toBe(null);
				});
				await vi.waitFor(() => {
					expect(page.getByTestId("dialog-popup").query()).not.toBe(null);
				});

				// The browser fires the gesture's native click on the common ancestor
				// of the press and release targets after the dialog is open. It must
				// not be treated as an intentional outside press on the dialog.
				await vi.waitFor(() => {
					expect(documentClicks.some((event) => event.isTrusted)).toBe(true);
				});

				expect(page.getByTestId("dialog-popup").query()).not.toBe(null);
				expect(dialogOpenChangeSpy).not.toHaveBeenCalledWith(false, REASONS.outsidePress);
			} finally {
				document.removeEventListener("click", recordClick, true);
			}
		});
	});
});
