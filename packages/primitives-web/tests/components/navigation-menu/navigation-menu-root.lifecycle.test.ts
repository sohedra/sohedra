// NavigationMenu.Root over time: what its `close()` and `unmount()` actions do, a controlled value closing
// the menu from outside, and the first frame of a menu that opens with the page.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import { mockAnimations, mockBoundingClientRect } from "../../kit/kit-measure.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import NavigationMenuDemo from "./fixtures/navigation-menu-demo.svelte";

describe("NavigationMenu.Root", () => {
	describe("when a controlled value closes the menu", () => {
		async function expectPopupSizePreservedWhenControlledValueClosesExternally(
			keepMountedPortal = false,
		) {
			const originalOffsetWidth = Object.getOwnPropertyDescriptor(
				HTMLElement.prototype,
				"offsetWidth",
			);
			const originalOffsetHeight = Object.getOwnPropertyDescriptor(
				HTMLElement.prototype,
				"offsetHeight",
			);
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			try {
				const isPopupOpen = () =>
					page.getByTestId("popup-1").query()?.hasAttribute("data-open") ?? false;

				Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
					configurable: true,
					get() {
						if (this.getAttribute("data-testid") === "popup-root") {
							return isPopupOpen() ? 675 : 0;
						}
						return originalOffsetWidth?.get?.call(this) ?? 0;
					},
				});
				Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
					configurable: true,
					get() {
						if (this.getAttribute("data-testid") === "popup-root") {
							return isPopupOpen() ? 220 : 0;
						}
						return originalOffsetHeight?.get?.call(this) ?? 0;
					},
				});

				const view = await render(NavigationMenuDemo, {
					value: "item-1",
					keepMountedPortal,
				});

				const positioner = page.getByTestId("top-level-positioner").element();
				const popupRoot = page.getByTestId("popup-root").element();
				const animations = mockAnimations(popupRoot);

				animations.start();
				await view.rerender({ value: null });
				await settle();

				expect(popupRoot).toHaveAttribute("data-ending-style");
				expect(popupRoot.style.getPropertyValue("--popup-width")).toBe("675px");
				expect(popupRoot.style.getPropertyValue("--popup-height")).toBe("220px");
				expect(positioner.style.getPropertyValue("--positioner-width")).toBe("675px");
				expect(positioner.style.getPropertyValue("--positioner-height")).toBe("220px");

				await animations.finish();
				await settle();

				await settle();
			} finally {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
				if (originalOffsetWidth) {
					Object.defineProperty(HTMLElement.prototype, "offsetWidth", originalOffsetWidth);
				}
				if (originalOffsetHeight) {
					Object.defineProperty(HTMLElement.prototype, "offsetHeight", originalOffsetHeight);
				}
			}
		}

		it("preserves popup size when controlled value closes externally", async () => {
			await expectPopupSizePreservedWhenControlledValueClosesExternally();
		});

		it("preserves popup size when controlled value closes externally with keepMounted portal", async () => {
			await expectPopupSizePreservedWhenControlledValueClosesExternally(true);
		});

		it("clears activation direction when controlled value closes externally after switching triggers", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			try {
				const view = await render(NavigationMenuDemo, { value: "item-1" });

				const trigger1 = page.getByTestId("trigger-1").element();
				const trigger2 = page.getByTestId("trigger-2").element();

				mockBoundingClientRect(trigger1, { x: 0, y: 0, width: 80, height: 32 });
				mockBoundingClientRect(trigger2, { x: 120, y: 0, width: 80, height: 32 });

				dispatch(trigger2, "click");
				await view.rerender({ value: "item-2" });

				expect(page.getByTestId("popup-2").element()).toHaveAttribute(
					"data-activation-direction",
					"right",
				);

				const exitingContent = page.getByTestId("popup-2").element();
				const animations = mockAnimations(exitingContent);

				animations.start();
				await view.rerender({ value: null });

				expect(exitingContent).toHaveAttribute("data-ending-style");
				expect(exitingContent).not.toHaveAttribute("data-activation-direction");

				await animations.finish();
				await settle();

				await settle();
			} finally {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
			}
		});
	});

	describe("prop: actionsRef", () => {
		it("automatically unmounts with an actions ref and completes closing once", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(NavigationMenuDemo, {
				value: "item-1",
				onOpenChangeComplete,
			});

			expect(screen.component.unmount).toBeTypeOf("function");
			expect(page.getByTestId("popup-root").query()).not.toBe(null);

			await screen.rerender({ value: null });
			await vi.waitFor(() => {
				expect(page.getByTestId("popup-root").query()).toBe(null);
			});
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

			// Calling the action after the automatic unmount must not repeat the completion.
			screen.component.unmount();

			await settle();
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
		});

		it("keeps the popup mounted until the unmount action completes closing", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(NavigationMenuDemo, {
				value: "item-1",
				onOpenChangeComplete,
				onValueChange: (value: unknown, details: { preventUnmountOnClose: () => void }) => {
					if (value == null) {
						details.preventUnmountOnClose();
					}
				},
			});
			expect(page.getByTestId("popup-root").query()).not.toBe(null);

			screen.component.close();

			await settle();
			await settle();
			expect(page.getByTestId("popup-root").query()).not.toBe(null);

			await screen.rerender({ value: null });
			await settle();
			expect(page.getByTestId("popup-root").query()).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

			screen.component.unmount();

			await settle();
			await settle();

			expect(page.getByTestId("popup-root").query()).toBe(null);
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
		});

		it("closes through the `close` action so `onValueChange` can opt out", async () => {
			const onValueChange = vi.fn();
			const screen = await render(NavigationMenuDemo, {
				defaultValue: "item-1",
				onValueChange,
			});
			expect(page.getByTestId("trigger-1").element()).toHaveAttribute("aria-expanded", "true");

			screen.component.close();

			await settle();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0]![0]).toBe(null);
			expect(onValueChange.mock.calls[0]![1].reason).toBe("imperative-action");
			expect(page.getByTestId("trigger-1").element()).toHaveAttribute("aria-expanded", "false");
		});

		it("keeps the opt-out when the `close` action is called again while closed", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(NavigationMenuDemo, {
				defaultValue: "item-1",
				onOpenChangeComplete,
				onValueChange: (value: unknown, details: { preventUnmountOnClose: () => void }) => {
					if (value == null) {
						details.preventUnmountOnClose();
					}
				},
			});

			screen.component.close();

			await settle();
			screen.component.close();

			await settle();
			await settle();

			expect(page.getByTestId("popup-root").query()).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

			screen.component.unmount();

			await settle();
			expect(page.getByTestId("popup-root").query()).toBe(null);
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
		});

		it("keeps the opt-out when focus leaves the trigger during a manual exit", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(NavigationMenuDemo, {
				defaultValue: "item-1",
				outsideButtons: true,
				onOpenChangeComplete,
				onValueChange: (value: unknown, details: { preventUnmountOnClose: () => void }) => {
					if (value == null) {
						details.preventUnmountOnClose();
					}
				},
			});

			const trigger = page.getByTestId("trigger-1").element();
			focusVisibly(trigger);
			await settle();
			screen.component.close();

			await settle();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("popup-root").query()).not.toBe(null);

			// The trigger's blur requests another close while the popup is still exiting.
			await userEvent.click(page.getByTestId("last").element());
			await settle();

			expect(page.getByTestId("popup-root").query()).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

			screen.component.unmount();

			await settle();
			expect(page.getByTestId("popup-root").query()).toBe(null);
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
		});

		it("ignores `unmount` while the popup is open", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(NavigationMenuDemo, {
				defaultValue: "item-1",
				onOpenChangeComplete,
			});
			const popup = page.getByTestId("popup-root").element();

			screen.component.unmount();

			await settle();

			expect(page.getByTestId("popup-root").element()).toBe(popup);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			expect(page.getByTestId("trigger-1").element()).toHaveAttribute("aria-expanded", "true");
		});

		it("still unmounts on a later close after `unmount` was called while open", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(NavigationMenuDemo, {
				value: "item-1",
				onOpenChangeComplete,
			});

			// A stale exit-animation callback can call `unmount()` after a quick reopen.
			screen.component.unmount();

			await settle();
			expect(page.getByTestId("popup-root").query()).not.toBe(null);

			await screen.rerender({ value: null });
			await vi.waitFor(() => {
				expect(page.getByTestId("popup-root").query()).toBe(null);
			});
			expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
		});

		it("unmounts immediately when called while the popup is closing", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			try {
				const screen = await render(NavigationMenuDemo, {
					value: "item-1",
					onValueChange: (value: unknown, details: { preventUnmountOnClose: () => void }) => {
						if (value == null) {
							details.preventUnmountOnClose();
						}
					},
				});

				const popupRoot = page.getByTestId("popup-root").element();
				const animations = mockAnimations(popupRoot);
				const closingAnimation = animations.start();

				await screen.rerender({ value: null });
				await settle();

				expect(popupRoot).toHaveAttribute("data-ending-style");

				screen.component.unmount();

				await settle();
				await settle();

				expect(page.getByTestId("popup-root").query()).toBe(null);

				await animations.finish(closingAnimation);
				await settle();

				await settle();
			} finally {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
			}
		});
	});
});

describe("initial open", () => {
	// Without `shouldAdvanceTime`, so the one-task instant reset can be observed.
	useFakeTime();

	it("suppresses the positioner transition for the first frame while initially open", async () => {
		await render(NavigationMenuDemo, { defaultValue: "item-1" });

		const positioner = page.getByTestId("top-level-positioner").element();
		expect(positioner).toHaveAttribute("data-instant");

		await rest(0);
		expect(positioner).not.toHaveAttribute("data-instant");
	});
});
