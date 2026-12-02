// ScrollArea.Corner: hidden from the accessibility tree unless told otherwise, and sized by the
// two scrollbars it sits between.
import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { mockProperties } from "../../kit/kit-scroll.js";
import ScrollAreaDemo, { type ScrollbarSpec } from "./fixtures/scroll-area-demo.svelte";

/** Mocks the viewport's layout metrics, before the viewport's first measurement. */
function mockViewportMetrics(viewport: HTMLElement) {
	const metrics = {
		clientHeight: 100,
		scrollHeight: 1000,
		clientWidth: 100,
		scrollWidth: 1000,
	};

	for (const [key, value] of Object.entries(metrics)) {
		const descriptor = Object.getOwnPropertyDescriptor(viewport, key);
		if (!descriptor || descriptor.configurable) {
			mockProperties(viewport, { [key]: value });
		}
	}
}

/** The Root, mocked Viewport and kept-mounted scrollbars the Corner cases render it in. */
const MOCKED_AREA = {
	viewportStyle: "width: 100px; height: 100px",
	// The mock is an attachment passed with the Viewport's props: it runs before the first
	// measurement, a microtask after mount.
	viewportProps: { [createAttachmentKey()]: mockViewportMetrics },
	contentStyle: "width: 1000px; height: 1000px",
	scrollbars: [
		{ orientation: "vertical", props: { keepMounted: true, style: "width: 10px" }, thumb: false },
		{
			orientation: "horizontal",
			props: { keepMounted: true, style: "height: 10px" },
			thumb: false,
		},
	] satisfies ScrollbarSpec[],
};

describe("ScrollArea.Corner", () => {
	it("is hidden from the accessibility tree by default", async () => {
		const screen = await render(ScrollAreaDemo, {
			...MOCKED_AREA,
			cornerProps: { "data-testid": "corner" },
		});

		await expect.element(screen.getByTestId("corner")).toHaveAttribute("aria-hidden", "true");
	});

	it("allows overriding aria-hidden", async () => {
		const screen = await render(ScrollAreaDemo, {
			...MOCKED_AREA,
			cornerProps: { "data-testid": "corner", "aria-hidden": undefined },
		});

		await expect.element(screen.getByTestId("corner")).not.toHaveAttribute("aria-hidden");
	});

	describe("interactions", () => {
		it("should apply correct corner size when both scrollbars are present", async () => {
			const screen = await render(ScrollAreaDemo, {
				rootProps: { style: "width: 200px; height: 200px" },
				contentStyle: "width: 1000px; height: 1000px",
				scrollbars: [
					{ orientation: "vertical", props: { style: "width: 10px" }, thumb: false },
					{ orientation: "horizontal", props: { style: "height: 10px" }, thumb: false },
				],
				cornerProps: { "data-testid": "corner" },
			});

			const corner = await screen.getByTestId("corner").findElement();

			await vi.waitFor(() => {
				const style = getComputedStyle(corner);
				expect({
					width: style.getPropertyValue("--scroll-area-corner-width"),
					height: style.getPropertyValue("--scroll-area-corner-height"),
				}).toEqual({ width: "10px", height: "10px" });
			});
		});
	});
});
