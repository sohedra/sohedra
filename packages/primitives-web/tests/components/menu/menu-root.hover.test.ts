// Menu.Root hover: the gap from the trigger to the popup, hover closes of menus opened otherwise,
// closeDelay, a submenu's hover open, a pending open the close action cancels, and a reopen during
// the close transition. Under fake time the DOM is read with plain `expect`.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch, scriptedClick } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import { fakeHover, fakeLeave } from "../../kit/kit-hover.js";
import { injectStyle } from "../../kit/kit-style.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import MenuDemo from "./fixtures/menu-demo.svelte";
import MenuRootAHoverGap from "./fixtures/menu-root-a-hover-gap.svelte";
import MenuRootBControlled from "./fixtures/menu-root-b-controlled.svelte";
import MenuRootBProgrammatic from "./fixtures/menu-root-b-programmatic.svelte";
import MenuRootBTestMenu from "./fixtures/menu-root-b-test-menu.svelte";
import MenuRootCTestMenu from "./fixtures/menu-root-c-test-menu.svelte";

function enterWithMouse(element: Element, init?: MouseEventInit) {
	dispatch(element, "pointerenter", { pointerType: "mouse", ...init });
	dispatch(element, "mouseenter", init);
	dispatch(element, "mousemove", init);
}

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("hover opening", () => {
		it("stays open while the pointer crosses the gap from the trigger to the popup", async () => {
			await render(MenuRootAHoverGap);

			const trigger = page.getByTestId("trigger").element();
			enterWithMouse(trigger);
			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("aria-expanded", "true");
			});
			await nextFrame();
			await nextFrame();
			await settle();

			const triggerRect = trigger.getBoundingClientRect();
			const item = page.getByTestId("item").element();
			const itemRect = item.getBoundingClientRect();
			expect(itemRect.top - triggerRect.bottom).toBeGreaterThanOrEqual(20);
			const x = Math.min(triggerRect.right, itemRect.right) - 5;

			dispatch(trigger, "mouseleave", {
				clientX: x,
				clientY: triggerRect.bottom + 1,
				relatedTarget: document.body,
			});
			for (let y = triggerRect.bottom + 4; y < itemRect.top; y += 4) {
				dispatch(document.body, "mousemove", { clientX: x, clientY: y });
			}
			enterWithMouse(item, { clientX: x, clientY: itemRect.top + 2 });
			await nextFrame();
			await nextFrame();
			await settle();

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(page.getByTestId("popup").element()).toBeVisible();
		});
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
	])("when using $name", ({ variant }) => {
		describe("hover close", () => {
			it("does not close after hovering out of a popup opened without trigger hover", async () => {
				await render(MenuRootBTestMenu, {
					variant,
					rootProps: { defaultOpen: true },
				});

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				const positioner = page.getByTestId("menu-positioner").element();

				dispatch(positioner, "mouseenter");
				dispatch(positioner, "mouseleave");

				expect(page.getByRole("menu").query()).not.toBe(null);
			});
		});

		describe("controlled open interactions", () => {
			it("returns focus to the opener when a menu is opened programmatically", async () => {
				await render(MenuRootBProgrammatic);

				const opener = page.getByRole("button", { name: "Open menu programmatically" }).element();
				// Scripted, as the original's: WebKit's real click leaves the clicked button unfocused.
				scriptedClick(opener);

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				await userEvent.click(page.getByRole("menuitem", { name: "Close menu" }).element());

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).toBe(null);
				});
				expect(opener).toHaveFocus();
			});

			it("does not close after hovering out of a popup opened externally", async () => {
				await render(MenuRootBControlled, { variant, showButton: true });

				await userEvent.click(page.getByRole("button", { name: "Show" }).element());

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				const positioner = page.getByTestId("menu-positioner").element();

				dispatch(positioner, "mouseenter");
				dispatch(positioner, "mouseleave");

				expect(page.getByRole("menu").query()).not.toBe(null);
			});

			it("closes after hovering out of a popup opened by its trigger", async () => {
				await render(MenuRootBControlled, {
					variant,
					rootProps: { modal: false },
					triggerProps: { openOnHover: true, delay: 0 },
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();

				dispatch(trigger, "mouseenter");
				dispatch(trigger, "mousemove");

				expect(page.getByRole("menu").query()).not.toBe(null);

				const positioner = page.getByTestId("menu-positioner").element();

				dispatch(positioner, "mouseenter");
				dispatch(positioner, "mouseleave");

				expect(page.getByRole("menu").query()).toBe(null);
			});
		});

		describe("prop: closeDelay", () => {
			useFakeTime();

			it("should close after delay", async () => {
				await render(MenuRootCTestMenu, {
					variant,
					triggerProps: { openOnHover: true, delay: 0, closeDelay: 100 },
				});

				const anchor = page.getByRole("button").element();

				dispatch(anchor, "mouseenter");
				dispatch(anchor, "mousemove");

				await settle();

				expect(page.getByText("Item 1", { exact: true }).element()).not.toBe(null);

				dispatch(anchor, "mouseleave");

				await rest(50);

				expect(page.getByText("Item 1", { exact: true }).element()).not.toBe(null);

				await rest(50);

				expect(page.getByText("Item 1", { exact: true }).query()).toBe(null);
			});

			it("should close submenu after delay when hovering a sibling item", async () => {
				await render(MenuRootCTestMenu, {
					variant,
					triggerProps: { openOnHover: true, delay: 0 },
					submenuTriggerProps: { delay: 0, closeDelay: 100 },
				});

				const trigger = page.getByRole("button").element();

				dispatch(trigger, "mouseenter");
				dispatch(trigger, "mousemove");

				await settle();

				// Open the submenu by hovering its trigger
				const submenuTrigger = page.getByRole("menuitem", { name: "Item 4" }).element();
				dispatch(submenuTrigger, "mouseenter");
				dispatch(submenuTrigger, "mousemove");

				await settle();

				expect(page.getByTestId("submenu").query()).not.toBe(null);

				// Hover a sibling item in the parent menu
				const siblingItem = page.getByRole("menuitem", { name: "Item 1" }).element();
				dispatch(siblingItem, "mousemove");

				// Submenu should still be open after partial delay. The clock moves without flushing
				// microtasks, as the original's `clock.tick`: the focus that moved to the sibling item
				// closes the submenu on a microtask, which only the full delay's step lets run.
				vi.advanceTimersByTime(50);
				expect(page.getByTestId("submenu").query()).not.toBe(null);

				// Submenu should close after the full delay
				await rest(50);
				expect(page.getByTestId("submenu").query()).toBe(null);
			});

			it("should not restart closeDelay on repeated mousemove over sibling items", async () => {
				await render(MenuRootCTestMenu, {
					variant,
					triggerProps: { openOnHover: true, delay: 0 },
					submenuTriggerProps: { delay: 0, closeDelay: 100 },
				});

				const trigger = page.getByRole("button").element();

				dispatch(trigger, "mouseenter");
				dispatch(trigger, "mousemove");

				await settle();

				// Open the submenu by hovering its trigger
				const submenuTrigger = page.getByRole("menuitem", { name: "Item 4" }).element();
				dispatch(submenuTrigger, "mouseenter");
				dispatch(submenuTrigger, "mousemove");

				await settle();

				expect(page.getByTestId("submenu").query()).not.toBe(null);

				// Hover a sibling item in the parent menu
				const siblingItem = page.getByRole("menuitem", { name: "Item 1" }).element();
				dispatch(siblingItem, "mousemove");

				// Wait 80ms (most of the delay), then move again over the sibling. The clock moves
				// without flushing microtasks, as the original's `clock.tick`.
				vi.advanceTimersByTime(80);
				expect(page.getByTestId("submenu").query()).not.toBe(null);

				// Move again - this should NOT restart the timer
				dispatch(siblingItem, "mousemove");

				// After 20 more ms (100ms total from first move), the submenu should close
				await rest(20);
				expect(page.getByTestId("submenu").query()).toBe(null);
			});
		});

		describe("submenu hover open", () => {
			useFakeTime();

			it("opens a submenu after a plain delay without waiting for the pointer to rest", async () => {
				// The menu is opened programmatically, so `allowMouseEnter` starts `false`. Hovering the
				// submenu trigger as the first item must still open it after a plain delay rather than
				// collapsing to a rest-only path that requires the cursor to stop moving.
				await render(MenuRootCTestMenu, {
					variant,
					open: true,
					submenuTriggerProps: { delay: 100 },
				});

				const submenuTrigger = page.getByTestId("submenu-trigger").element();

				dispatch(submenuTrigger, "mouseenter");
				dispatch(submenuTrigger, "mousemove", { movementX: 10 });

				// Keep the pointer moving past the open delay so it never comes to rest.
				await rest(40);
				dispatch(submenuTrigger, "mousemove", { movementX: 10 });
				await rest(40);
				dispatch(submenuTrigger, "mousemove", { movementX: 10 });
				await rest(40);

				await settle();

				expect(page.getByTestId("submenu").query()).not.toBe(null);
			});

			it("cancels a pending submenu hover-open when the pointer leaves via mouseout", async () => {
				// Chrome can drop a submenu trigger's non-bubbling `mouseleave` during a fast pointer
				// sweep across adjacent triggers, but the bubbling `mouseout` still fires.
				await render(MenuRootCTestMenu, {
					variant,
					open: true,
					submenuTriggerProps: { delay: 100 },
				});

				const submenuTrigger = page.getByTestId("submenu-trigger").element();
				const otherItem = page.getByTestId("item-1").element();

				// Arm the submenu's delayed open, then leave the trigger via `mouseout`
				// (with `relatedTarget` outside it) but without delivering `mouseleave`.
				dispatch(submenuTrigger, "mousemove", { movementX: 10 });
				dispatch(submenuTrigger, "mouseenter");
				dispatch(submenuTrigger, "mouseout", { relatedTarget: otherItem });

				// Let the open delay elapse.
				await rest(200);
				await settle();

				expect(page.getByTestId("submenu").query()).toBe(null);
			});

			it("keeps a pending submenu hover-open when mouseout stays within the trigger", async () => {
				// `mouseout` bubbles and fires as the pointer moves between elements inside the trigger's
				// own subtree. Those crossings (where `relatedTarget` is still inside the trigger) must
				// not cancel the pending open, otherwise a plain hover would never open the submenu.
				await render(MenuRootCTestMenu, {
					variant,
					open: true,
					submenuTriggerProps: { delay: 100 },
				});

				const submenuTrigger = page.getByTestId("submenu-trigger").element();

				// Arm the submenu's delayed open, then fire a `mouseout` whose
				// `relatedTarget` is still inside the trigger (the trigger itself).
				dispatch(submenuTrigger, "mousemove", { movementX: 10 });
				dispatch(submenuTrigger, "mouseenter");
				dispatch(submenuTrigger, "mouseout", { relatedTarget: submenuTrigger });

				// Let the open delay elapse.
				await rest(200);
				await settle();

				expect(page.getByTestId("submenu").query()).not.toBe(null);
			});
		});
	});

	describe("prop: openOnHover", () => {
		useFakeTime();

		it("keeps a hover-opened menu open while the pointer moves into its open submenu", async () => {
			await render(MenuDemo, {
				triggerProps: { openOnHover: true, delay: 0, closeDelay: 0 },
				items: [{ label: "Item" }],
				submenuProps: {},
				submenuTriggerProps: { delay: 0 },
				submenuItems: [{ label: "Deep" }],
			});

			await userEvent.hover(page.getByTestId("trigger"));
			await rest(0);
			expect(page.getByTestId("popup").query()).not.toBe(null);
			await userEvent.hover(page.getByRole("menuitem", { name: "Item" }));
			await userEvent.hover(page.getByRole("menuitem", { name: "More" }));
			await rest(0);
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);

			await userEvent.hover(page.getByRole("menuitem", { name: "Deep" }));
			await rest(100);

			expect(page.getByTestId("popup").query()).not.toBe(null);
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});

		it("cancels a pending hover open when the close action is called", async () => {
			const onOpenChange = vi.fn();
			const screen = await render(MenuRootCTestMenu, {
				rootProps: { onOpenChange },
				triggerProps: { openOnHover: true, delay: 100 },
			});

			// Fake time: the pointer's events are sent at the moment the case means.
			enterWithMouse(page.getByRole("button", { name: "Toggle" }).element() as HTMLElement);
			screen.component.close();
			await rest(200);

			expect(onOpenChange).not.toHaveBeenCalled();
			expect(page.getByRole("menu").query()).toBe(null);
		});

		it("reopens at once when the pointer comes back to the trigger during its close transition", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			// Long enough that a slow run can't finish the close before the pointer comes back.
			injectStyle(`
				@keyframes menu-reopen-during-close {
					from { opacity: 1; }
					to { opacity: 0.01; }
				}
				[data-testid="popup"][data-ending-style] {
					animation: menu-reopen-during-close 10000ms linear forwards;
				}
			`);
			await render(MenuDemo, {
				triggerProps: { openOnHover: true, delay: 500 },
				portalProps: { keepMounted: true },
				items: [{ label: "Item" }],
			});
			const trigger = page.getByTestId("trigger").element();
			const popup = page.getByTestId("popup");

			// Scripted, as the original's user-event: the open menu blocks pointer input outside it,
			// which a real pointer's leave would wait on.
			fakeHover(trigger);
			await rest(500);
			expect(popup.element()).toHaveAttribute("data-open");
			fakeLeave(trigger);
			await rest(0);
			await nextFrame();
			await nextFrame();
			expect(popup.element()).toHaveAttribute("data-ending-style");

			fakeHover(trigger);
			await rest(0);

			// Well under the open delay, so only the close transition's fast path can reopen it.
			expect(popup.element()).toHaveAttribute("data-open");
			expect(popup.element()).not.toHaveAttribute("data-closed");
		});
	});
});
