// Menu popup transition state: each opening starts once, whether controlled, kept mounted, open
// from the start or portaled into an ancestor whose ref arrives after mount.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { MenuPopupState } from "#lib/components/menu/menu-types.js";

import MenuPartsTransitionStateMenu from "./fixtures/menu-parts-transition-state-menu.svelte";

type PopupState = Pick<MenuPopupState, "open" | "transitionStatus">;

describe("Menu popup transition state", () => {
	it.each(
		[
			{ controlled: false, keepMounted: false, defaultOpen: false },
			{ controlled: false, keepMounted: false, defaultOpen: true },
			{ controlled: false, keepMounted: true, defaultOpen: false },
			{ controlled: false, keepMounted: true, defaultOpen: true },
			{ controlled: true, keepMounted: false, defaultOpen: false },
			{ controlled: true, keepMounted: false, defaultOpen: true },
			{ controlled: true, keepMounted: true, defaultOpen: false },
			{ controlled: true, keepMounted: true, defaultOpen: true },
		].flatMap((testCase) => [
			{ ...testCase, ancestorContainer: false },
			{ ...testCase, ancestorContainer: true },
		]),
	)(
		"starts each opening once (controlled=$controlled, keepMounted=$keepMounted, defaultOpen=$defaultOpen, ancestorContainer=$ancestorContainer)",
		async ({ controlled, keepMounted, defaultOpen, ancestorContainer }) => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const states: PopupState[] = [];
			function onState(state: PopupState) {
				const previous = states[states.length - 1];
				if (
					previous?.open !== state.open ||
					previous?.transitionStatus !== state.transitionStatus
				) {
					states.push(state);
				}
			}
			const completed = vi.fn();

			await render(MenuPartsTransitionStateMenu, {
				controlled,
				keepMounted,
				defaultOpen,
				onState,
				onOpenChangeComplete: completed,
				ancestorContainer,
			});

			// The transition outlasts every phase of this test, so a busy runner cannot miss the
			// window where it still runs. Finishing it then ends the phase instead of racing it.
			async function expectCompletedAfterAnimations(popup: Element, open: boolean) {
				await vi.waitFor(() => {
					popup.getAnimations().forEach((animation) => animation.finish());
					expect(completed).toHaveBeenCalledExactlyOnceWith(open);
				});
			}

			async function openMenu() {
				states.length = 0;
				completed.mockClear();
				await userEvent.click(page.getByRole("button", { name: "Toggle" }).element());
				const popup = await vi.waitFor(() => page.getByRole("menu").element());
				await vi.waitFor(() => expect(popup.getAnimations().length).toBeGreaterThan(0));
				expect(completed).not.toHaveBeenCalled();
				await expectCompletedAfterAnimations(popup, true);
				expect(popup.getAnimations()).toHaveLength(0);
				expect(states.filter((state) => state.open)).toEqual([
					{ open: true, transitionStatus: "starting" },
					{ open: true, transitionStatus: undefined },
				]);
			}

			async function expectInitialOpen() {
				await vi.waitFor(() => expect(completed).toHaveBeenCalledExactlyOnceWith(true));
				expect(states).toEqual([{ open: true, transitionStatus: undefined }]);
			}

			if (defaultOpen) {
				await expectInitialOpen();
			} else {
				await openMenu();
			}

			expect(page.getByTestId("portal").element().parentElement).toBe(
				ancestorContainer ? page.getByTestId("container").element() : document.body,
			);

			async function closeAndReopen() {
				completed.mockClear();
				const popup = page.getByRole("menu").element();
				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => expect(popup.getAnimations().length).toBeGreaterThan(0));
				expect(completed).not.toHaveBeenCalled();
				await expectCompletedAfterAnimations(popup, false);
				expect(popup.isConnected).toBe(keepMounted);
				await openMenu();
			}
			await closeAndReopen();
			if (defaultOpen && keepMounted) {
				// Initial-open state must not affect later opening cycles.
				await closeAndReopen();
			}

			// A reversed exit keeps the lifecycle mounted. It must not start a new entry phase
			// or report completion for the canceled close.
			completed.mockClear();
			const popup = page.getByRole("menu").element();
			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => expect(popup.getAnimations().length).toBeGreaterThan(0));
			expect(completed).not.toHaveBeenCalled();
			states.length = 0;
			await userEvent.click(page.getByRole("button", { name: "Toggle" }).element());
			// The reopen handler can run after the click resolves. Do not finish the exit first.
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-open"));
			await expectCompletedAfterAnimations(popup, true);
			expect(page.getByRole("menu").element()).toBe(popup);
			expect(states.some((state) => state.transitionStatus === "starting")).toBe(false);
			expect(popup.getAnimations()).toHaveLength(0);
		},
	);
});
