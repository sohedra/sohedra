// The focus queue: one pending focus per page, focused on a frame of its own.
import { afterEach, describe, expect, it, vi } from "vitest";

import { enqueueFocus } from "#lib/foundation/kernel/index.js";

afterEach(() => {
	vi.restoreAllMocks();
	document.body.replaceChildren();
});

function nextFrame(): Promise<void> {
	return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

describe("enqueueFocus", () => {
	it("cancels a frame only through the requestAnimationFrame that requested it", async () => {
		const first = document.createElement("button");
		const second = document.createElement("button");
		document.body.append(first, second);

		// A native frame, and a stand-in that hands out the same handle for the queued focus.
		const nativeFrame = vi.fn();
		const nativeHandle = requestAnimationFrame(nativeFrame);
		const stub = vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => nativeHandle);
		enqueueFocus(first);
		stub.mockRestore();

		// The newer request cancels the older one, whose handle means nothing natively.
		enqueueFocus(second);
		await nextFrame();
		await nextFrame();

		expect(nativeFrame).toHaveBeenCalledOnce();
		expect(second).toHaveFocus();
	});
});
