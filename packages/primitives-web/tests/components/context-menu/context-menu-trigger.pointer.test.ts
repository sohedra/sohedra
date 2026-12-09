// ContextMenu.Trigger pointer and touch: should open menu on long press on touchscreen devices;
// should cancel long press when touch moves beyond threshold; keeps a pending long press when touch
// movement stays within the threshold; cancels a pending long press when the touch ends; cancels a…

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ContextMenuDemo from "./fixtures/context-menu-demo.svelte";

// A touch point as the trigger reads it. Desktop WebKit's `Touch` constructor throws ("Illegal
// constructor") and `TouchEvent` only takes real touches, so the events are plain `Event`s of the
// touch types carrying plain points, in every browser.

function touch(target: Element, x: number, y: number, identifier = 0) {
	return { identifier, target, clientX: x, clientY: y };
}

function fireTouch(type: string, target: Element, touches: ReturnType<typeof touch>[] = []) {
	const event = new Event(type, { bubbles: true, cancelable: true });
	Object.defineProperty(event, "touches", { value: touches });
	dispatch(target, event);
}

describe("ContextMenu.Trigger", () => {
	describe("interactions", () => {
		useFakeTime();

		describe("long press", () => {
			it("should open menu on long press on touchscreen devices", async () => {
				await render(ContextMenuDemo);

				const trigger = page.getByTestId("trigger").element();
				fireTouch("touchstart", trigger, [touch(trigger, 100, 100)]);

				await rest(500);

				expect(page.getByRole("menu").query()).not.toBe(null);
			});

			it("should cancel long press when touch moves beyond threshold", async () => {
				const onOpenChange = vi.fn();
				await render(ContextMenuDemo, { rootProps: { onOpenChange } });

				const trigger = page.getByTestId("trigger").element();
				fireTouch("touchstart", trigger, [touch(trigger, 100, 100)]);
				// More than 10px of movement cancels the long press.
				fireTouch("touchmove", trigger, [touch(trigger, 120, 100)]);

				await rest(500);

				expect(page.getByRole("menu").query()).toBe(null);
				expect(onOpenChange.mock.calls.length).toBe(0);
			});

			it("keeps a pending long press when touch movement stays within the threshold", async () => {
				await render(ContextMenuDemo);

				const trigger = page.getByTestId("trigger").element();
				fireTouch("touchstart", trigger, [touch(trigger, 100, 100)]);
				fireTouch("touchmove", trigger, [touch(trigger, 105, 105)]);

				await rest(500);

				expect(page.getByRole("menu").query()).not.toBe(null);
			});

			it("cancels a pending long press when the touch ends", async () => {
				const onOpenChange = vi.fn();
				await render(ContextMenuDemo, { rootProps: { onOpenChange } });

				const trigger = page.getByTestId("trigger").element();
				fireTouch("touchstart", trigger, [touch(trigger, 100, 100)]);
				fireTouch("touchend", trigger);
				await rest(500);

				expect(onOpenChange).not.toHaveBeenCalled();
				expect(page.getByRole("menu").query()).toBe(null);
			});

			it("cancels a pending long press when the gesture becomes multi-touch", async () => {
				const onOpenChange = vi.fn();
				await render(ContextMenuDemo, { rootProps: { onOpenChange } });

				const trigger = page.getByTestId("trigger").element();
				const firstTouch = touch(trigger, 100, 100);
				const touches = [firstTouch, touch(trigger, 120, 100, 1)];

				fireTouch("touchstart", trigger, [firstTouch]);
				fireTouch("touchmove", trigger, touches);
				fireTouch("touchmove", trigger, [firstTouch]);
				await rest(500);

				expect(onOpenChange).not.toHaveBeenCalled();
				expect(page.getByRole("menu").query()).toBe(null);

				fireTouch("touchend", trigger);
				fireTouch("touchstart", trigger, [firstTouch]);
				fireTouch("touchstart", trigger, touches);
				await rest(500);

				expect(onOpenChange).not.toHaveBeenCalled();
				expect(page.getByRole("menu").query()).toBe(null);
			});

			it("delays outside-press dismissal after opening from a long press", async () => {
				await render(ContextMenuDemo);

				const trigger = page.getByTestId("trigger").element();
				fireTouch("touchstart", trigger, [touch(trigger, 100, 100)]);
				await rest(500);

				dispatch(document.body, "mousedown");
				expect(page.getByRole("menu").query()).not.toBe(null);

				await rest(500);
				dispatch(document.body, "mousedown");
				expect(page.getByRole("menu").query()).toBe(null);
			});

			it("does not open on long press when disabled", async () => {
				const onOpenChange = vi.fn();
				await render(ContextMenuDemo, {
					rootProps: { disabled: true, onOpenChange },
				});

				const trigger = page.getByTestId("trigger").element();
				fireTouch("touchstart", trigger, [touch(trigger, 100, 100)]);

				await rest(500);

				expect(page.getByTestId("popup").query()).toBe(null);
				expect(onOpenChange.mock.calls.length).toBe(0);
			});
		});
	});
});
