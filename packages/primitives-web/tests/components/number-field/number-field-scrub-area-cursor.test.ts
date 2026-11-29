// NumberField.ScrubAreaCursor: the virtual cursor a mouse scrub shows once the pointer is locked,
// and when it shows none (touch, a denied lock, a tap). It doesn't render in WebKit, which has no
// pointer lock. The page's pointer lock is stubbed: headless browsers deny it.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import { holdPointer } from "../../kit/kit-pointer.js";
import NumberFieldCursorAlone from "./fixtures/number-field-cursor-alone.svelte";
import NumberFieldScrub from "./fixtures/number-field-scrub.svelte";

/** A size for the area, which holds nothing but the cursor, so a real pointer can press it. */
const SIZED = "display: inline-block; width: 40px; height: 20px";

/** Stubs `requestPointerLock` with `lock` until the test ends. */
function stubPointerLock(lock: () => Promise<void>) {
	const original = Element.prototype.requestPointerLock;
	Element.prototype.requestPointerLock = vi.fn(lock) as typeof Element.prototype.requestPointerLock;
	return () => {
		Element.prototype.requestPointerLock = original;
	};
}

describe.skipIf(userAgent.engine.webkit)("NumberField.ScrubAreaCursor", () => {
	it("has the presentation role", async () => {
		const screen = await render(NumberFieldScrub, { withInput: false, withCursor: false });
		expect(screen.getByRole("presentation").query()).not.toBe(null);
	});

	it("throws a descriptive error when rendered outside NumberField.ScrubArea", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(NumberFieldCursorAlone)).rejects.toThrow(
				"Sohedra: <NumberField.ScrubAreaCursor> must be placed within <NumberField.ScrubArea>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("renders while the mouse scrubs", async () => {
		const restore = stubPointerLock(() => Promise.resolve());
		try {
			const screen = await render(NumberFieldScrub, {
				scrubAreaProps: { "data-testid": "scrub-area", style: SIZED },
				cursorProps: { "data-testid": "scrub-area-cursor" },
			});

			await userEvent.hover(screen.getByTestId("scrub-area"));
			await holdPointer();

			await expect.poll(() => page.getByTestId("scrub-area-cursor").query()).not.toBe(null);
		} finally {
			restore();
		}
	});

	it("renders a cursor only for the scrubbing area", async () => {
		const restore = stubPointerLock(() => Promise.resolve());
		try {
			const screen = await render(NumberFieldScrub, {
				scrubAreaProps: { "data-testid": "scrub-area-1", style: SIZED },
				cursorProps: { "data-testid": "scrub-area-cursor" },
				secondArea: true,
			});

			await userEvent.hover(screen.getByTestId("scrub-area-1"));
			await holdPointer();
			await expect.element(page.getByTestId("scrub-area-cursor").first()).toBeInTheDocument();

			expect(page.getByTestId("scrub-area-cursor").elements()).toHaveLength(1);
		} finally {
			restore();
		}
	});

	it("doesn't render for a touch scrub", async () => {
		const screen = await render(NumberFieldScrub, {
			withInput: false,
			cursorProps: { "data-testid": "scrub-area-cursor" },
		});

		// A touch press, dispatched: no browser here emulates a touch pointer.
		dispatch(screen.getByRole("presentation"), "pointerdown", { pointerType: "touch" });
		await nextFrame();

		expect(page.getByTestId("scrub-area-cursor").query()).toBe(null);
	});

	it("doesn't render when the pointer lock is denied", async () => {
		const requestLockStub = vi.fn(() => {
			throw new Error("User denied pointer lock");
		});
		const restore = stubPointerLock(requestLockStub);
		try {
			const screen = await render(NumberFieldScrub, {
				withInput: false,
				scrubAreaProps: { style: SIZED },
				cursorProps: { "data-testid": "scrub-area-cursor" },
			});

			await userEvent.hover(screen.getByRole("presentation"));
			await holdPointer();
			await nextFrame();

			expect(page.getByTestId("scrub-area-cursor").query()).toBe(null);
			expect(requestLockStub).toHaveBeenCalled();
		} finally {
			restore();
		}
	});

	it("doesn't render after a quick tap when the pointer lock comes later", async () => {
		// The pointer lock arrives after the pointer was released (a tap).
		let grantLock = () => {};
		const restore = stubPointerLock(
			() =>
				new Promise<void>((resolve) => {
					grantLock = resolve;
				}),
		);
		try {
			const screen = await render(NumberFieldScrub, {
				scrubAreaProps: { "data-testid": "scrub-area", style: SIZED },
				cursorProps: { "data-testid": "scrub-area-cursor" },
			});

			await userEvent.click(screen.getByTestId("scrub-area"));
			grantLock();
			await settle();
			await nextFrame();

			// After a tap, no cursor stays.
			expect(page.getByTestId("scrub-area-cursor").query()).toBe(null);
		} finally {
			restore();
		}
	});
});
