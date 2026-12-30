// The Lynx platform: its clock is the one Lynx stamps events with; focus moves as the host can, and
// one Lynx refuses is dropped, not left as an unhandled rejection.
import { hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { lynxPlatform } from "../../../src/foundation/kernel/index.js";
import KernelFocus from "./fixtures/kernel-focus.svelte";

describe("lynxPlatform", () => {
	it("tells time on the clock of Lynx's event timestamps", () => {
		expect(Math.abs(lynxPlatform.scheduler.now() - Date.now())).toBeLessThan(1000);
	});

	it("moves keyboard focus on a desktop", async () => {
		await render(KernelFocus, { systemInfo: { platform: "macOS" } });
		const setFocus = vi.fn();
		hostApp.answer("setFocus", setFocus);
		await userEvent.tap(screen.getByTestId("target"));
		expect(setFocus.mock.calls).toEqual([[{ focus: true }, screen.getByTestId("target")]]);
	});

	it("focuses a text field on a phone, and only it", async () => {
		await render(KernelFocus);
		const focus = vi.fn();
		const readerFocus = vi.fn();
		hostApp.answer("focus", focus);
		hostApp.answer("requestAccessibilityFocus", readerFocus);
		await userEvent.tap(screen.getByTestId("target"));
		expect(focus).toHaveBeenCalledOnce();
		expect(readerFocus).not.toHaveBeenCalled();
	});

	it("moves the screen reader's focus on a phone to an element without `focus`", async () => {
		await render(KernelFocus);
		hostApp.answer("focus", () => {
			throw new Error("It has no such method.");
		});
		const readerFocus = vi.fn();
		hostApp.answer("requestAccessibilityFocus", readerFocus);
		await userEvent.tap(screen.getByTestId("target"));
		expect(readerFocus).toHaveBeenCalledOnce();
	});

	it("drops a focus Lynx refuses", async () => {
		await render(KernelFocus);
		const refuse = vi.fn(() => {
			throw new Error("It takes no focus.");
		});
		hostApp.answer("focus", refuse);
		hostApp.answer("requestAccessibilityFocus", refuse);
		await userEvent.tap(screen.getByTestId("target"));
		expect(refuse).toHaveBeenCalledTimes(2);
	});
});
