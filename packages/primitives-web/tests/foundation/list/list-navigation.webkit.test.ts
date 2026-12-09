// List navigation in WebKit, through a Menu: a `mousemove` without movement, which WebKit fires on
// the item that scrolls under a resting pointer, neither moves the highlight nor ends keyboard
// modality. The cases run in the WebKit project only.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import ListMenu from "./fixtures/list-menu.svelte";

describe.skipIf(server.browser !== "webkit")("list navigation (WebKit)", () => {
	async function openWithArrow() {
		await render(ListMenu);
		dispatch(page.getByRole("button", { name: "Toggle" }), "keydown", {
			key: "ArrowDown",
		});
		await expect.element(page.getByTestId("item-0")).toHaveFocus();
	}

	it("ignores stationary mousemove events fired when the list scrolls beneath the pointer", async () => {
		await openWithArrow();

		dispatch(page.getByTestId("item-1"), "mousemove");
		await expect.element(page.getByTestId("item-0")).toHaveFocus();
		await expect.element(page.getByTestId("item-1")).not.toHaveAttribute("data-highlighted");

		// An actual pointer movement still moves the highlight.
		dispatch(page.getByTestId("item-1"), "mousemove", {
			movementX: 10,
			movementY: 10,
		});
		await expect.element(page.getByTestId("item-1")).toHaveFocus();
		await expect.element(page.getByTestId("item-1")).toHaveAttribute("data-highlighted");
	});

	it("keeps keyboard modality when a stationary pointermove fires on the popup", async () => {
		await openWithArrow();

		// The stationary sequence bubbles a `pointermove` through the popup before the item gets
		// the `mousemove`.
		dispatch(page.getByRole("menu"), "pointermove", { pointerType: "mouse" });
		dispatch(page.getByTestId("item-1"), "mousemove");
		await expect.element(page.getByTestId("item-0")).toHaveFocus();

		// Scrolling can also move the highlighted item out from under the pointer, which must not
		// reset the keyboard highlight as though the pointer had left it.
		dispatch(page.getByTestId("item-0"), "pointerleave", {
			pointerType: "mouse",
			relatedTarget: page.getByRole("menu").element(),
		});
		await expect.element(page.getByTestId("item-0")).toHaveAttribute("data-highlighted");
	});
});
