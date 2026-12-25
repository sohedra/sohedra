// The Lynx platform: its clock is the one Lynx stamps events with, and a focus Lynx refuses is
// dropped, not left as an unhandled rejection.
import { hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { lynxPlatform } from "../../../src/foundation/kernel/index.js";
import KernelFocus from "./fixtures/kernel-focus.svelte";

describe("lynxPlatform", () => {
	it("tells time on the clock of Lynx's event timestamps", () => {
		expect(Math.abs(lynxPlatform.scheduler.now() - Date.now())).toBeLessThan(1000);
	});

	it("drops a focus Lynx refuses", async () => {
		await render(KernelFocus);
		const refuse = vi.fn(() => {
			throw new Error("It takes no focus.");
		});
		hostApp.answer("setFocus", refuse);
		await userEvent.tap(screen.getByTestId("target"));
		expect(refuse).toHaveBeenCalledOnce();
	});
});
