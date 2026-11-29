// A drawer's swipe wiring as its parts run it: a gesture's session from press to release, and what
// the drawer does with its progress.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { firePointer } from "../../kit/kit-swipe.js";
import DrawerSwipeBox from "./fixtures/drawer-swipe-box.svelte";

describe("A drawer's swipe", () => {
	it("does not prevent touch scrolling during swipe interactions", async () => {
		await render(DrawerSwipeBox);
		const element = page.getByTestId("swipe-box").element();

		dispatch(element, "pointerdown", {
			button: 0,
			buttons: 1,
			pointerId: 1,
			clientX: 0,
			clientY: 100,
			bubbles: true,
			pointerType: "mouse",
			movementX: 0,
			movementY: 0,
		});

		await settle();

		// First move establishes the baseline (iOS pointermove delay handling).
		dispatch(element, "pointermove", {
			pointerId: 1,
			buttons: 1,
			clientX: 0,
			clientY: 100,
			bubbles: true,
			movementX: 0,
			movementY: 0,
		});

		await settle();

		// Move up (unsupported) should not block the default touch scroll behavior.
		dispatch(element, "pointermove", {
			pointerId: 1,
			buttons: 1,
			clientX: 0,
			clientY: 50,
			bubbles: true,
			movementX: 0,
			movementY: -50,
		});

		await settle();

		const touchMoveBefore = new Event("touchmove", { bubbles: true, cancelable: true });
		element.dispatchEvent(touchMoveBefore);
		expect(touchMoveBefore.defaultPrevented).toBe(false);

		// Once a supported direction is detected, touchmove should still not be prevented.
		dispatch(element, "pointermove", {
			pointerId: 1,
			buttons: 1,
			clientX: 0,
			clientY: 150,
			bubbles: true,
			movementX: 0,
			movementY: 100,
		});

		await settle();

		const touchMoveAfter = new Event("touchmove", { bubbles: true, cancelable: true });
		element.dispatchEvent(touchMoveAfter);
		expect(touchMoveAfter.defaultPrevented).toBe(false);
	});

	it("continues firing onProgress when swipe progress is clamped", async () => {
		const onProgress = vi.fn();
		await render(DrawerSwipeBox, { directions: ["right"], onProgress });
		const element = page.getByTestId("swipe-box").element();

		const widthDescriptor = Object.getOwnPropertyDescriptor(element, "offsetWidth");
		if (!widthDescriptor || widthDescriptor.configurable) {
			Object.defineProperty(element, "offsetWidth", { value: 200, configurable: true });
		}

		const move = (clientX: number, movementX: number) =>
			dispatch(element, "pointermove", {
				pointerId: 1,
				buttons: 1,
				clientX,
				clientY: 0,
				bubbles: true,
				movementX,
				movementY: 0,
			});

		dispatch(element, "pointerdown", {
			button: 0,
			buttons: 1,
			pointerId: 1,
			clientX: 0,
			clientY: 0,
			bubbles: true,
			pointerType: "mouse",
			movementX: 0,
			movementY: 0,
		});

		await settle();

		// Baseline move.
		move(0, 0);

		await settle();

		move(50, 50);

		await settle();

		const callsAfterForward = onProgress.mock.calls.length;

		// Move past the starting point in the opposite direction; progress is clamped to 0.
		move(-10, -60);

		await settle();

		const callsAfterReverse = onProgress.mock.calls.length;
		expect(callsAfterReverse).toBeGreaterThan(callsAfterForward);

		move(-20, -10);

		await settle();

		expect(onProgress.mock.calls.length).toBeGreaterThan(callsAfterReverse);
		expect(onProgress.mock.calls.at(-1)?.[0]).toBe(0);
	});

	it("preserves inline transform and transition when resetting drag styles", async () => {
		await render(DrawerSwipeBox, {
			style: "transform: scale(0.9); transition: opacity 200ms ease",
			withReset: true,
		});
		const element = page.getByTestId("swipe-box").element();
		const initialTransform = element.style.transform;
		const initialTransition = element.style.transition;

		async function moveTo(clientY: number, movementY: number) {
			dispatch(element, "pointermove", {
				pointerId: 1,
				buttons: 1,
				clientX: 0,
				clientY,
				bubbles: true,
				pointerType: "mouse",
				movementX: 0,
				movementY,
			});

			await settle();
		}

		expect(initialTransform).not.toBe("");
		expect(initialTransition).not.toBe("");

		dispatch(page.getByRole("button", { name: "Reset", exact: true }).element(), "click");

		await settle();

		expect(element.style.transform).toBe(initialTransform);
		expect(element.style.transition).toBe(initialTransition);

		dispatch(element, "pointerdown", {
			button: 0,
			buttons: 1,
			pointerId: 1,
			clientX: 0,
			clientY: 0,
			bubbles: true,
			pointerType: "mouse",
			movementX: 0,
			movementY: 0,
		});

		await settle();

		await moveTo(0, 0);
		await moveTo(12, 12);
		await moveTo(16, 4);

		dispatch(element, "pointerup", {
			pointerId: 1,
			clientX: 0,
			clientY: 16,
			bubbles: true,
		});

		await settle();

		expect(element.style.transform).toBe(initialTransform);
		expect(element.style.transition).toBe(initialTransition);
	});
});

describe("A drawer's swipe release", () => {
	it("provides swipe velocity on release", async () => {
		const onRelease = vi.fn();
		await render(DrawerSwipeBox, { directions: ["right"], onRelease });
		const element = page.getByTestId("swipe-box").element();

		firePointer(element, "pointerdown", {
			button: 0,
			buttons: 1,
			clientX: 0,
			clientY: 0,
			timeStamp: 1000,
		});

		await settle();

		firePointer(element, "pointermove", { buttons: 1, clientX: 0, clientY: 0, timeStamp: 1100 });

		await settle();

		firePointer(element, "pointermove", { buttons: 1, clientX: 50, clientY: 0, timeStamp: 1200 });

		await settle();

		firePointer(element, "pointerup", { clientX: 50, clientY: 0, timeStamp: 1300 });

		await settle();

		const details = onRelease.mock.calls[0]?.[0];
		expect(details?.velocityX).toBeCloseTo(0.25, 2);
		expect(details?.velocityY).toBeCloseTo(0, 2);
	});

	it.each([
		{ trailingTime: 1040, releaseTime: 1048, expectedVelocity: 2.5 },
		{ trailingTime: 1040, releaseTime: 1113, expectedVelocity: 0 },
		{ trailingTime: 1113, releaseTime: 1121, expectedVelocity: 0 },
	])(
		"handles a stationary move at $trailingTime and release at $releaseTime",
		async ({ trailingTime, releaseTime, expectedVelocity }) => {
			const onRelease = vi.fn();
			await render(DrawerSwipeBox, { onRelease });
			const element = page.getByTestId("swipe-box").element();

			firePointer(element, "pointerdown", {
				button: 0,
				buttons: 1,
				clientX: 0,
				clientY: 0,
				timeStamp: 1000,
			});

			await settle();

			for (const [clientY, timeStamp] of [
				[20, 1008],
				[40, 1016],
				[60, 1024],
				[80, 1032],
			]) {
				firePointer(element, "pointermove", { buttons: 1, clientX: 0, clientY, timeStamp });

				await settle();
			}

			// Chrome on Android emits an effectively stationary sample right before `pointerup`.
			firePointer(element, "pointermove", {
				buttons: 1,
				clientX: 0,
				clientY: 80.5,
				timeStamp: trailingTime,
			});

			await settle();

			firePointer(element, "pointerup", { clientX: 0, clientY: 80.5, timeStamp: releaseTime });

			await settle();

			// Keep the last moving sample (20px / 8ms), unless it is older than 80ms.
			const details = onRelease.mock.calls[0]?.[0];
			expect(details?.releaseVelocityY).toBeCloseTo(expectedVelocity, 4);
			expect(details?.releaseVelocityX).toBeCloseTo(0, 2);
		},
	);

	it("measures release velocity from the first move rather than the press", async () => {
		const onRelease = vi.fn();
		await render(DrawerSwipeBox, { onRelease });
		const element = page.getByTestId("swipe-box").element();

		firePointer(element, "pointerdown", {
			button: 0,
			buttons: 1,
			clientX: 0,
			clientY: 0,
			timeStamp: 1000,
		});

		await settle();

		// The first move arrives 200ms after the press and re-anchors the drag origin.
		firePointer(element, "pointermove", { buttons: 1, clientX: 0, clientY: 5, timeStamp: 1200 });

		await settle();

		firePointer(element, "pointermove", { buttons: 1, clientX: 0, clientY: 15, timeStamp: 1208 });

		await settle();

		firePointer(element, "pointerup", { clientX: 0, clientY: 15, timeStamp: 1216 });

		await settle();

		// 10px over 8ms. Measuring from the press would report 0.05.
		const details = onRelease.mock.calls[0]?.[0];
		expect(details?.releaseVelocityY).toBeCloseTo(1.25, 4);
	});

	it("does not report a previous gesture velocity for a release without movement", async () => {
		const onRelease = vi.fn();
		await render(DrawerSwipeBox, { onRelease });
		const element = page.getByTestId("swipe-box").element();

		firePointer(element, "pointerdown", {
			button: 0,
			buttons: 1,
			clientX: 0,
			clientY: 0,
			timeStamp: 1000,
		});

		await settle();

		firePointer(element, "pointermove", { buttons: 1, clientX: 0, clientY: 40, timeStamp: 1008 });

		await settle();

		firePointer(element, "pointermove", { buttons: 1, clientX: 0, clientY: 120, timeStamp: 1016 });

		await settle();

		firePointer(element, "pointerup", { clientX: 0, clientY: 120, timeStamp: 1024 });

		await settle();

		expect(onRelease.mock.calls[0]?.[0]?.releaseVelocityY).toBeGreaterThan(1);

		firePointer(element, "pointerdown", {
			button: 0,
			buttons: 1,
			pointerId: 2,
			clientX: 0,
			clientY: 0,
			timeStamp: 5000,
		});

		await settle();

		firePointer(element, "pointerup", { pointerId: 2, clientX: 0, clientY: 0, timeStamp: 5016 });

		await settle();

		const secondRelease = onRelease.mock.calls[1]?.[0];
		expect(secondRelease?.releaseVelocityY).toBe(0);
	});
});
