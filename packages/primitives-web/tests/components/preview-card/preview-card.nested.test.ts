// PreviewCards nested in each other's popups: a press or hover on the nested trigger keeps the
// parent open, the close timers racing the hover opening, the parent closing with the child, and
// the parent closing past a nested card that is kept mounted or lost its portal while open.
import {
	PREVIEW_CARD_CLOSE_DELAY as CLOSE_DELAY,
	PREVIEW_CARD_OPEN_DELAY as OPEN_DELAY,
} from "@sohedra/primitives-core/preview-card";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { away, fakeHover } from "../../kit/kit-hover.js";
import { holdPointer } from "../../kit/kit-pointer.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import PreviewCardNested from "./fixtures/preview-card-nested.svelte";

describe("PreviewCard nested in a card", () => {
	it("keeps the parent preview card open when clicking nested trigger", async () => {
		await render(PreviewCardNested, { parentDefaultOpen: true });

		expect(page.getByTestId("parent-popup").query()).not.toBe(null);

		const childTrigger = page.getByRole("link", { name: "Child" }).element();

		await userEvent.click(childTrigger);

		await settle();

		// Parent popup should still be open after clicking the child trigger
		expect(page.getByTestId("parent-popup").query()).not.toBe(null);
	});

	it("keeps the parent preview card open when press starts in nested popup and ends outside", async () => {
		await render(PreviewCardNested, {
			parentDefaultOpen: true,
			childDefaultOpen: true,
			outside: true,
		});

		expect(page.getByTestId("parent-popup").query()).not.toBe(null);
		expect(page.getByTestId("child-popup").query()).not.toBe(null);

		const childPopup = page.getByTestId("child-popup").element();
		const outside = page.getByTestId("outside").element();

		await userEvent.hover(childPopup);
		const press = await holdPointer();
		await userEvent.hover(outside);
		await press.release();

		await vi.waitFor(() => {
			expect(page.getByTestId("parent-popup").query()).not.toBe(null);
		});
		expect(page.getByTestId("child-popup").query()).not.toBe(null);
	});

	it("keeps the parent preview card open when hovering nested trigger", async () => {
		await render(PreviewCardNested, { parentDefaultOpen: true });

		expect(page.getByTestId("parent-popup").query()).not.toBe(null);

		const childTrigger = page.getByTestId("child-trigger").element();

		// Simulate hovering from parent content to child trigger
		await userEvent.hover(childTrigger);

		await settle();

		// Parent popup should still be open after hovering the child trigger
		expect(page.getByTestId("parent-popup").query()).not.toBe(null);
	});

	describe("race condition between close timers and hover-open logic", () => {
		useFakeTime();

		it("keeps the parent open and re-opens the child when re-entering after partial close", async () => {
			await render(PreviewCardNested, { parentDefaultOpen: true });

			// Events must be triggered on positioner elements (parent of popup)
			const parentPopup = page.getByTestId("parent-popup").element().parentElement!;
			const childTrigger = page.getByTestId("child-trigger").element();

			await userEvent.hover(childTrigger);

			await rest(OPEN_DELAY);
			await settle();

			let childPopup = page.getByTestId("child-popup").element().parentElement!;

			// Step 3: Move mouse outside all previews
			await away();
			await away();
			dispatch(document.body, "mousemove");

			// Advance partway through close delay but not all the way
			await rest(CLOSE_DELAY / 2);
			await settle();

			// Step 4: Re-enter parent popup before it closes
			dispatch(parentPopup, "mouseenter");

			// Let the child's close delay finish — child closes
			await rest(CLOSE_DELAY);
			await settle();

			// Parent should still be open
			expect(page.getByTestId("parent-popup").query()).not.toBe(null);
			expect(page.getByTestId("child-popup").query()).toBe(null);

			// Step 5: Hover child trigger again to re-open child
			await userEvent.hover(childTrigger);

			await rest(OPEN_DELAY);
			await settle();

			// Parent and child should be open
			expect(page.getByTestId("parent-popup").query()).not.toBe(null);
			childPopup = page.getByTestId("child-popup").element().parentElement!;

			dispatch(childTrigger, "mouseleave", { relatedTarget: childPopup });
			dispatch(parentPopup, "mouseleave", { relatedTarget: childPopup });
			dispatch(childPopup, "mouseenter");

			await rest(CLOSE_DELAY);

			expect(page.getByTestId("parent-popup").query()).not.toBe(null);
			expect(page.getByTestId("child-popup").query()).not.toBe(null);
		});
	});

	describe("synchronized closing", () => {
		useFakeTime();

		it("parent popup closes as soon as the child popup closes", async () => {
			await render(PreviewCardNested, {});

			const parentTrigger = page.getByTestId("parent-trigger").element();
			dispatch(parentTrigger, "mouseenter");
			await rest(OPEN_DELAY);

			// Events must be triggered on positioner elements (parent of popup)
			const parentPopup = page.getByTestId("parent-popup").element().parentElement!;
			const childTrigger = page.getByTestId("child-trigger").element();

			dispatch(parentTrigger, "mouseleave", { relatedTarget: parentPopup });
			dispatch(parentPopup, "mouseenter");
			dispatch(childTrigger, "mouseenter");
			await rest(OPEN_DELAY);

			const childPopup = page.getByTestId("child-popup").element().parentElement!;

			dispatch(childTrigger, "mouseleave", { relatedTarget: childPopup });
			dispatch(parentPopup, "mouseleave", { relatedTarget: childPopup });
			dispatch(childPopup, "mouseenter");
			await away();
			dispatch(document.body, "mousemove");

			await rest(CLOSE_DELAY + 10);
			await settle();

			expect(page.getByTestId("child-popup").query()).toBe(null);
			expect(page.getByTestId("parent-popup").query()).toBe(null);
		});
	});
	describe("with no delays, the pointer sent from element to element", () => {
		const NO_DELAYS = { triggerProps: { delay: 0, closeDelay: 0 } };
		const parentPositioner = () => page.getByTestId("parent-positioner").element();

		/** The pointer leaves `from` for `to`, and enters `to`. */
		function moveInto(from: Element, to: Element) {
			dispatch(from, "mouseleave", { relatedTarget: to });
			dispatch(to, "mouseenter");
		}

		/** Opens the parent on hover and moves the pointer into its positioner. */
		async function hoverParentOpen() {
			const trigger = page.getByTestId("parent-trigger").element();
			fakeHover(trigger);
			await expect.element(page.getByTestId("parent-popup")).toBeInTheDocument();
			moveInto(trigger, parentPositioner());
			await settle();
		}

		it("closes a nested card and its parent when the pointer leaves both", async () => {
			await render(PreviewCardNested, NO_DELAYS);
			await hoverParentOpen();

			const childTrigger = page.getByTestId("child-trigger").element();
			fakeHover(childTrigger);
			await expect.element(page.getByTestId("child-popup")).toBeInTheDocument();
			const childPositioner = page.getByTestId("child-positioner").element();
			dispatch(childTrigger, "mouseleave", { relatedTarget: childPositioner });
			moveInto(parentPositioner(), childPositioner);
			await settle();

			// Moving into the nested card keeps its parent open.
			expect(page.getByTestId("parent-popup").element()).toBeVisible();
			expect(page.getByTestId("child-popup").element()).toBeVisible();

			dispatch(childPositioner, "mouseleave", { relatedTarget: document.body });

			await expect.element(page.getByTestId("child-popup")).not.toBeInTheDocument();
			await expect.element(page.getByTestId("parent-popup")).not.toBeInTheDocument();
		});

		it("closes on leave once a nested card closed after its portal unmounted while open", async () => {
			const screen = await render(PreviewCardNested, { ...NO_DELAYS, childOpen: false });
			await hoverParentOpen();

			await screen.rerender({ childOpen: true, childPortal: true });
			await expect.element(page.getByTestId("child-popup")).toBeVisible();
			// The nested card's portal unmounts while it is open, and then the card closes.
			await screen.rerender({ childOpen: true, childPortal: false });
			await screen.rerender({ childOpen: false, childPortal: false });
			expect(page.getByTestId("parent-popup").element()).toBeVisible();

			dispatch(parentPositioner(), "mouseleave", { relatedTarget: document.body });

			await expect.element(page.getByTestId("parent-popup")).not.toBeInTheDocument();
		});

		it("closes on leave while a kept-mounted card nested in it is closed", async () => {
			await render(PreviewCardNested, { ...NO_DELAYS, childKeepMounted: true });
			await hoverParentOpen();
			// The nested card stays mounted while closed.
			expect(page.getByTestId("child-popup").element()).not.toBeVisible();

			dispatch(parentPositioner(), "mouseleave", { relatedTarget: document.body });

			await expect.element(page.getByTestId("parent-popup")).not.toBeInTheDocument();
		});
	});
});
