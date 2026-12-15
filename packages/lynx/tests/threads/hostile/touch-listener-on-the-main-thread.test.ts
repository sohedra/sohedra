// A component's top-level `on(root, "touchstart", …)`, which runs on the main thread as the first
// frame is drawn. Since Svelte 5.60, `on()` adds a touch listener at once, as it adds any other: the
// call throws the error that names it, the first frame is not drawn, and the background makes the
// page.

import { describe, expect, it } from "@rstest/core";

import TouchOnRoot from "../../fixtures/threads/page/TouchOnRoot.svelte";
import drawTouchOnRoot from "../../fixtures/threads/page/TouchOnRoot.svelte?first-frame";
import { startSveltePage } from "../svelte-page.ts";

describe("a touch listener on the root in a component's top-level code", () => {
	it("stops the first frame with the error that names the call, and the background makes the page", async () => {
		const page = startSveltePage(TouchOnRoot, { firstFrame: { draw: drawTouchOnRoot } });
		expect(page.engine.texts()).toEqual([]);
		await page.settle();
		expect(page.errors).toEqual([
			expect.objectContaining({
				code: "first_frame_threw",
				cause: expect.objectContaining({
					code: "called_on_main_thread",
					message: expect.stringMatching(/^A call of on\(root, …\) ran on the main thread/),
				}),
			}),
		]);
		expect(page.engine.texts()).toEqual(["first frame"]);
	});
});
