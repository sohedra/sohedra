// Toast.Viewport's pointer leave: closing the hovered toast shrinks the viewport out from under a
// resting pointer, the browser sends a native mouseleave, and the stack collapses.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import ToastHoverClose from "./fixtures/toast-hover-close.svelte";

describe("Toast.Viewport pointer leave", () => {
	it("collapses when closing the hovered toast moves the stack out from under the pointer", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
		await render(ToastHoverClose);
		const viewport = page.getByTestId("viewport");
		await expect.element(page.getByTestId("close-Second")).toBeVisible();

		await userEvent.hover(page.getByTestId("close-Second"));
		await expect.element(viewport).toHaveAttribute("data-expanded");

		await userEvent.click(page.getByTestId("close-Second"));
		await settle();

		await expect.poll(() => page.getByTestId("root-Second").query()).toBeNull();
		await expect.element(viewport).not.toHaveAttribute("data-expanded");
		await expect.element(page.getByTestId("root-First")).not.toHaveAttribute("data-expanded");
	});
});
