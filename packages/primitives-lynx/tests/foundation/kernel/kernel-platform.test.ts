// The Lynx platform: its clock is the one Lynx stamps events with, and a focus Lynx refuses is
// dropped, not left as an unhandled rejection.
import { fireEvent, render } from "@sohedra/lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { lynxPlatform } from "../../../src/foundation/kernel/index.js";
import KernelFocus from "./fixtures/kernel-focus.svelte";

describe("lynxPlatform", () => {
	it("tells time on the clock of Lynx's event timestamps", () => {
		expect(Math.abs(lynxPlatform.scheduler.now() - Date.now())).toBeLessThan(1000);
	});

	it("drops a focus Lynx refuses", async () => {
		const { lynx } = await render(KernelFocus);
		lynx.respondInvoke(() => ({ code: 3 }));
		await fireEvent.tap(document.querySelector("#target") as Element);
		await vi.waitFor(() =>
			expect(lynx.invocations.map(({ method }) => method)).toContain("setFocus"),
		);
	});
});
