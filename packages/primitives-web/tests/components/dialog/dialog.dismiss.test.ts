// A dialog's dismissal by an outside press: where the press lands decides whether it closes, which
// press type each backdrop dismisses on, and presses inside and outside a shadow root.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { flushSync, mount, unmount } from "svelte";
import { describe, expect, it, vi, beforeEach, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent, server } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { liftPopups } from "../../kit/kit-style.js";
import DialogBasic from "./fixtures/dialog-basic.svelte";
import DialogDemo from "./fixtures/dialog-demo.svelte";
import DialogNumberFieldScrub from "./fixtures/dialog-number-field-scrub.svelte";
import DialogPointerdownRemoval from "./fixtures/dialog-pointerdown-removal.svelte";
import DialogRightButton from "./fixtures/dialog-right-button.svelte";
import DialogTouch from "./fixtures/dialog-touch.svelte";
import DialogVariantsTree from "./fixtures/dialog-variants-tree.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

// A page's styles put each popup above its modal backdrop.

/** `render(…, { container })`: mounts the fixture into `container`. */
function renderInto(container: Element | ShadowRoot, props: Record<string, unknown>) {
	const component = mount(DialogVariantsTree, { target: container as Element, props });
	flushSync();
	return () => void unmount(component);
}

describe("Dialog", () => {
	describe("an outside press", () => {
		// Synthetic: no real input targets the document itself (Firefox on Windows sends such a
		// pointer event).
		it("closes on a press whose target is the document, without throwing", async () => {
			const onOpenChange = vi.fn();
			const errors: unknown[] = [];
			const onError = (event: ErrorEvent) => errors.push(event.error);
			window.addEventListener("error", onError);
			await render(DialogDemo, { rootProps: { defaultOpen: true, onOpenChange } });
			await expect.element(page.getByRole("dialog")).toBeVisible();

			document.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
			document.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
			document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0 }));
			document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button: 0 }));
			document.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0, detail: 1 }));

			window.removeEventListener("error", onError);
			await expect.poll(() => page.getByRole("dialog").query()).toBe(null);
			expect(errors).toEqual([]);
			expect(onOpenChange).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: "outside-press" }),
			);
		});

		// Synthetic, as above: the press ends on the document itself.
		it("ignores only the click of a press that starts inside and ends on the document", async () => {
			const onOpenChange = vi.fn();
			await render(DialogDemo, { rootProps: { defaultOpen: true, onOpenChange } });
			const popup = page.getByTestId("popup");
			await expect.element(popup).toBeVisible();

			dispatch(popup, "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(popup, "mousedown", { button: 0 });
			dispatch(document, "pointerup", { pointerType: "mouse", button: 0 });
			dispatch(document, "mouseup", { button: 0 });
			dispatch(document, "click", { button: 0, detail: 1 });
			await settle();

			await expect.element(popup).toBeInTheDocument();
			expect(onOpenChange).not.toHaveBeenCalled();

			dispatch(document, "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(document, "mousedown", { button: 0 });
			dispatch(document, "pointerup", { pointerType: "mouse", button: 0 });
			dispatch(document, "mouseup", { button: 0 });
			dispatch(document, "click", { button: 0, detail: 1 });

			await expect.poll(() => popup.query()).toBe(null);
			expect(onOpenChange).toHaveBeenCalledTimes(1);
			expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.outsidePress);
		});
	});
});

describe.each([
	{ name: "contained triggers", variant: "contained" as const },
	{ name: "detached triggers", variant: "detached" as const },
	{ name: "multiple detached triggers", variant: "multiple" as const },
])("Dialog.Root when using $name", ({ variant }) => {
	describe("outside press event with backdrops", () => {
		it("uses intentional outside press with user backdrop (mouse): closes on click, not on mousedown", async () => {
			const handleOpenChange = vi.fn();

			await render(DialogVariantsTree, {
				variant,
				rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: false },
				includeBackdrop: true,
			});

			const backdrop = page.getByTestId("backdrop").element();

			dispatch(backdrop, "mousedown");
			expect(page.getByRole("dialog").query()).not.toBe(null);
			expect(handleOpenChange.mock.calls.length).toBe(0);

			await userEvent.click(backdrop);
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});
			expect(handleOpenChange.mock.calls.length).toBe(1);
		});

		it("uses intentional outside press with internal backdrop (modal=true): closes on click, not on mousedown", async () => {
			const handleOpenChange = vi.fn();

			await render(DialogVariantsTree, {
				variant,
				rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: true },
			});

			const internalBackdrop = document.querySelector('[role="presentation"]')!;

			dispatch(internalBackdrop, "mousedown");
			expect(page.getByRole("dialog").query()).not.toBe(null);
			expect(handleOpenChange.mock.calls.length).toBe(0);

			await userEvent.click(internalBackdrop);
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});
			expect(handleOpenChange.mock.calls.length).toBe(1);
		});

		it("closing via intentional outside press with user backdrop (modal=true): works when portaled into a shadow DOM", async () => {
			const handleOpenChange = vi.fn();

			const container = document.body.appendChild(document.createElement("div"));
			onTestFinished(() => container.remove());
			const shadowRoot = container.attachShadow({ mode: "open" });

			await render(DialogVariantsTree, {
				variant,
				rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: true },
				portalProps: { container: shadowRoot },
				includeBackdrop: true,
			});

			const backdrop = shadowRoot.querySelector('[data-testid="backdrop"]') as HTMLElement;

			await userEvent.click(backdrop);
			await vi.waitFor(() => {
				expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
			});
			expect(handleOpenChange.mock.calls.length).toBe(1);
		});

		it("closing via outside press: works when clicking another element inside the same shadow root", async () => {
			const handleOpenChange = vi.fn();

			const host = document.body.appendChild(document.createElement("div"));
			const shadowRoot = host.attachShadow({ mode: "open" });
			const container = document.createElement("div");
			shadowRoot.appendChild(container);

			const cleanup = renderInto(container, {
				variant,
				leadingOutsideButton: true,
				rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: false },
				portalProps: { container: shadowRoot },
			});
			try {
				await settle();
				const outsideButton = shadowRoot.querySelector('[data-testid="outside"]') as HTMLElement;

				// A bare click: a press (real or simulated) focuses the button on its mousedown, which
				// closes a non-modal dialog by focus-out once its initial focus has landed; the case is
				// the outside press.
				dispatch(outsideButton, "click");

				await vi.waitFor(() => {
					expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
				});

				expect(handleOpenChange.mock.calls.length).toBe(1);
				expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
			} finally {
				cleanup();
				host.remove();
			}
		});

		it("closing via outside press: works when clicking outside the shadow root", async () => {
			const handleOpenChange = vi.fn();

			const host = document.body.appendChild(document.createElement("div"));
			const shadowRoot = host.attachShadow({ mode: "open" });
			const container = document.createElement("div");
			shadowRoot.appendChild(container);

			const cleanup = renderInto(container, {
				variant,
				rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: false },
				portalProps: { container: shadowRoot },
			});
			try {
				await settle();
				await userEvent.click(document.body);

				await vi.waitFor(() => {
					expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
				});

				expect(handleOpenChange.mock.calls.length).toBe(1);
				expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
			} finally {
				cleanup();
				host.remove();
			}
		});

		it("closing via outside press: works for a modal dialog when clicking outside the shadow root", async () => {
			const handleOpenChange = vi.fn();

			const host = document.body.appendChild(document.createElement("div"));
			const shadowRoot = host.attachShadow({ mode: "open" });
			const container = document.createElement("div");
			shadowRoot.appendChild(container);

			const cleanup = renderInto(container, {
				variant,
				rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: true },
				portalProps: { container: shadowRoot },
			});
			try {
				await settle();
				await userEvent.click(document.body);

				await vi.waitFor(() => {
					expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
				});

				expect(handleOpenChange.mock.calls.length).toBe(1);
				expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
			} finally {
				cleanup();
				host.remove();
			}
		});
	});
});

describe.each([
	{ name: "contained triggers", variant: "contained" as const },
	{ name: "detached triggers", variant: "detached" as const },
	{ name: "multiple detached triggers", variant: "multiple" as const },
])("Dialog.Root when using $name", ({ variant }) => {
	describe("pointerdown removal", () => {
		// WebKit fires no `focusout` when the focused element is removed (as for Popover).
		it.skipIf(server.browser === "webkit")(
			"moves focus to the popup when a focused child is removed on pointerdown and outside press still dismisses",
			async () => {
				await render(DialogPointerdownRemoval, { variant });

				const removeButton = page.getByTestId("remove").element();
				await vi.waitFor(() => {
					expect(removeButton).toHaveFocus();
				});
				dispatch(removeButton, "pointerdown");

				const popup = page.getByTestId("dialog-popup").element();
				await vi.waitFor(() => {
					expect(popup).toHaveFocus();
				});

				await userEvent.click(document.body);

				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).toBe(null);
				});
			},
		);

		// Every variant renders the contained dialog, as the original's case does.
		it("dismisses on first outside click after NumberField scrub interaction (pointer lock path)", async () => {
			const pointerLock = vi
				.spyOn(Element.prototype, "requestPointerLock")
				.mockImplementation(() => Promise.resolve());
			onTestFinished(() => pointerLock.mockRestore());
			await render(DialogNumberFieldScrub);

			const scrubArea = page.getByTestId("scrub-area").element();
			dispatch(scrubArea, "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(scrubArea, "mousedown", { button: 0 });
			dispatch(document.body, "pointerup", { pointerType: "mouse", button: 0 });
			dispatch(document.body, "mouseup", { button: 0 });
			// The outside click is a later task than the press, as a user's is.
			await settle();

			await userEvent.click(document.body);

			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});
			// WebKit takes no pointer lock.
			expect(pointerLock.mock.calls.length).toBe(server.browser === "webkit" ? 0 : 1);
		});
	});
});

describe("Dialog.Root", () => {
	it("does not close on a right-button outside press", async () => {
		const handleOpenChange = vi.fn();

		await render(DialogRightButton, { onOpenChange: handleOpenChange });

		dispatch(page.getByTestId("outside").element(), "pointerdown", {
			bubbles: true,
			button: 2,
			pointerType: "mouse",
		});

		await settle();

		expect(page.getByRole("dialog").element()).not.toBe(null);
		expect(handleOpenChange.mock.calls.length).toBe(0);
	});

	describe.skipIf(server.browser === "webkit")("touch outside press", () => {
		function createTouch(
			target: EventTarget,
			point: { clientX: number; clientY: number },
			identifier = 1,
		) {
			return new Touch({ identifier, target, ...point });
		}

		// Simulates a finger tapping outside the dialog.
		function tapOutside(element: HTMLElement) {
			const start = { clientX: 50, clientY: 50 };
			const end = { clientX: 50, clientY: 56 };

			dispatch(element, "touchstart", {
				bubbles: true,
				touches: [createTouch(element, start)],
			});

			dispatch(element, "touchmove", {
				bubbles: true,
				touches: [createTouch(element, end)],
			});

			dispatch(element, "touchend", {
				bubbles: true,
				changedTouches: [createTouch(element, end)],
			});
		}

		async function expectClosesOnTouchTapOutside(modal: false | "trap-focus") {
			const handleOpenChange = vi.fn();

			await render(DialogTouch, { modal, onOpenChange: handleOpenChange });

			expect(page.getByRole("dialog").query()).not.toBe(null);

			tapOutside(page.getByTestId("outside").element() as HTMLElement);

			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});
			expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
		}

		it("closes a non-modal dialog without a backdrop", async () => {
			await expectClosesOnTouchTapOutside(false);
		});

		it("closes a trap-focus dialog without a backdrop", async () => {
			await expectClosesOnTouchTapOutside("trap-focus");
		});

		it("does not close when another touch is still active on touchend", async () => {
			const handleOpenChange = vi.fn();

			await render(DialogTouch, { modal: false, onOpenChange: handleOpenChange });

			const outside = page.getByTestId("outside").element();
			const touch1Start = createTouch(outside, { clientX: 50, clientY: 50 });
			const touch2Start = createTouch(outside, { clientX: 70, clientY: 70 });
			const touch1End = createTouch(outside, { clientX: 50, clientY: 56 });

			dispatch(outside, "touchstart", {
				bubbles: true,
				touches: [touch1Start, touch2Start],
			});

			dispatch(outside, "touchmove", {
				bubbles: true,
				touches: [touch1End, touch2Start],
			});

			dispatch(outside, "touchend", {
				bubbles: true,
				changedTouches: [touch1End],
				touches: [touch2Start],
			});

			await settle();

			expect(page.getByRole("dialog").query()).not.toBe(null);
			expect(handleOpenChange.mock.calls.length).toBe(0);
		});

		it("does not close when two touches are lifted simultaneously on touchend", async () => {
			const handleOpenChange = vi.fn();

			await render(DialogTouch, { modal: false, onOpenChange: handleOpenChange });

			const outside = page.getByTestId("outside").element();
			const touch1Start = createTouch(outside, { clientX: 50, clientY: 50 });
			const touch2Start = createTouch(outside, { clientX: 70, clientY: 70 });
			const touch1End = createTouch(outside, { clientX: 50, clientY: 56 });
			const touch2End = createTouch(outside, { clientX: 70, clientY: 76 });

			dispatch(outside, "touchstart", {
				bubbles: true,
				touches: [touch1Start, touch2Start],
			});

			dispatch(outside, "touchmove", {
				bubbles: true,
				touches: [touch1End, touch2End],
			});

			dispatch(outside, "touchend", {
				bubbles: true,
				changedTouches: [touch1End, touch2End],
				touches: [],
			});

			await settle();

			expect(page.getByRole("dialog").query()).not.toBe(null);
			expect(handleOpenChange.mock.calls.length).toBe(0);
		});

		it("does not close when multiple touches move past the drag dismissal threshold", async () => {
			const handleOpenChange = vi.fn();

			await render(DialogTouch, { modal: false, onOpenChange: handleOpenChange });

			const outside = page.getByTestId("outside").element();
			const touch1Start = createTouch(outside, { clientX: 50, clientY: 50 });
			const touch2Start = createTouch(outside, { clientX: 70, clientY: 70 }, 2);
			const touch1Move = createTouch(outside, { clientX: 50, clientY: 70 });
			const touch2Move = createTouch(outside, { clientX: 70, clientY: 90 }, 2);

			dispatch(outside, "touchstart", {
				bubbles: true,
				touches: [touch1Start, touch2Start],
			});

			dispatch(outside, "touchmove", {
				bubbles: true,
				touches: [touch1Move, touch2Move],
			});

			await settle();

			expect(page.getByRole("dialog").query()).not.toBe(null);
			expect(handleOpenChange.mock.calls.length).toBe(0);
		});

		it("closes as soon as a single touch moves past the drag dismissal threshold", async () => {
			const handleOpenChange = vi.fn();

			await render(DialogTouch, { modal: false, onOpenChange: handleOpenChange });

			const outside = page.getByTestId("outside").element();
			const touchStart = createTouch(outside, { clientX: 50, clientY: 50 });
			const touchMove = createTouch(outside, { clientX: 50, clientY: 70 });

			dispatch(outside, "touchstart", {
				bubbles: true,
				touches: [touchStart],
			});

			dispatch(outside, "touchmove", {
				bubbles: true,
				touches: [touchMove],
			});

			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});
			expect(handleOpenChange.mock.calls.length).toBe(1);
			expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
		});
	});
});

describe("Dialog.Root with every part", () => {
	it("a non-modal dialog closes on an outside press", async () => {
		await render(DialogBasic, { rootProps: { modal: false } });
		await userEvent.click(page.getByTestId("trigger").element());
		await page.getByRole("dialog").findElement();
		await userEvent.click(page.getByTestId("outside").element());
		await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
	});
});
