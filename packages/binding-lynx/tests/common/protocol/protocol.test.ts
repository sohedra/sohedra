import { expect, it } from "@rstest/core";

import {
	decodeToBackground,
	encodeToBackground,
	TO_BACKGROUND_EVENT,
} from "../../../src/common/protocol/to-background.ts";
import {
	decodeToMainThread,
	encodeToMainThread,
} from "../../../src/common/protocol/to-main-thread.ts";

it("carries a message to the main thread with its mount", () => {
	expect(decodeToMainThread(encodeToMainThread({ items: ["a"] }, 3))).toEqual({
		items: ["a"],
		mount: 3,
	});
});

it("carries a message to the background with its mount", () => {
	const event = encodeToBackground({ t: "ping" }, 4);
	expect(event.type).toBe(TO_BACKGROUND_EVENT);
	expect(decodeToBackground(event)).toEqual({ t: "ping", mount: 4 });
});
