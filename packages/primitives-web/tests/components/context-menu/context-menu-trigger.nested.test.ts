// ContextMenu.Trigger nested popups: should handle nested context menus correctly

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ContextMenuAroundMenu from "./fixtures/context-menu-around-menu.svelte";
import ContextMenuNested from "./fixtures/context-menu-nested.svelte";

// A touch point as the trigger reads it. Desktop WebKit's `Touch` constructor throws ("Illegal
// constructor") and `TouchEvent` only takes real touches, so the events are plain `Event`s of the
// touch types carrying plain points, in every browser.

describe("ContextMenu.Trigger", () => {
	describe("interactions", () => {
		useFakeTime();

		it("should handle nested context menus correctly", async () => {
			await render(ContextMenuNested);

			const innerTrigger = page.getByText("inner", { exact: true }).element();
			const outerTrigger = page.getByTestId("outer-trigger").element();

			dispatch(innerTrigger, "contextmenu");
			await settle();

			expect(page.getByTestId("inner-menu").query()).not.toBe(null);
			expect(page.getByTestId("outer-menu").query()).toBe(null);

			dispatch(document.body, "pointerdown", { pointerType: "mouse" });
			await settle();

			expect(page.getByTestId("inner-menu").query()).toBe(null);

			dispatch(outerTrigger, "contextmenu");
			await settle();

			expect(page.getByTestId("outer-menu").query()).not.toBe(null);
			expect(page.getByTestId("inner-menu").query()).toBe(null);
		});

		it.each(["item", "checkbox item", "radio item", "submenu item"])(
			"leaves an ordinary menu in it the item that a press on its trigger ends on: %s",
			async (item) => {
				const onItemClick = vi.fn();
				await render(ContextMenuAroundMenu, { onItemClick });

				dispatch(page.getByTestId("trigger"), "mousedown");
				await vi.waitFor(() => page.getByTestId(item).element());
				await rest(600);
				dispatch(page.getByTestId(item), "mouseup");
				await settle();

				expect(onItemClick).toHaveBeenCalledExactlyOnceWith(item);
				expect(page.getByTestId("menu").query()).toBe(null);
			},
		);
	});
});
