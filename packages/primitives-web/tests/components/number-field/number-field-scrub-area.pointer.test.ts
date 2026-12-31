// NumberField.ScrubArea's scrub: movement steps the value, the cursor follows and wraps, and the
// scrub ends on release or unmount. A locked pointer's movement, which no real input sends here, is
// dispatched (the release on the window), and the pointer lock is stubbed.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, page, userEvent } from "vitest/browser";

import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { pasteText } from "../../kit/kit-form.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import NumberFieldScrub from "./fixtures/number-field-scrub.svelte";

const isWebKit = userAgent.engine.webkit;

let position = { clientX: 0, clientY: 0 };

/** Presses the pointer at the middle of `scrubArea`. */
function pressOn(scrubArea: Locator) {
	const box = scrubArea.element().getBoundingClientRect();
	position = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
	dispatch(scrubArea, "pointerdown", position);
}

/** Moves the locked pointer by `movementX`/`movementY`, over `target`. */
function moveBy(target: Locator | Window, { movementX = 0, movementY = 0 }) {
	position = { clientX: position.clientX + movementX, clientY: position.clientY + movementY };
	dispatch(target, "pointermove", { ...position, movementX, movementY });
}

/** Releases the pointer, as the window hears it. */
function release() {
	dispatch(window, "pointerup");
}

// Headless Chromium denies the pointer lock on macOS and grants it on Linux, where a test ending
// mid-scrub would keep the real pointer locked into the next one. Every test meets a denied lock,
// as on macOS, unless it grants one; WebKit never asks.
beforeEach(() => {
	if (isWebKit) {
		return;
	}
	const pointerLock = vi
		.spyOn(Element.prototype, "requestPointerLock")
		.mockRejectedValue(new DOMException("Pointer lock denied.", "NotAllowedError"));
	return () => pointerLock.mockRestore();
});

/** Grants the pointer lock the file denies, so the cursor shows. */
function grantPointerLock() {
	vi.mocked(Element.prototype.requestPointerLock).mockResolvedValue(undefined);
}

/** The scrub field with its area's test id, starting at 0. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(NumberFieldScrub, {
		defaultValue: 0,
		...props,
		scrubAreaProps: { "data-testid": "scrub-area", ...(props.scrubAreaProps as object) },
	});
	return {
		screen,
		scrubArea: screen.getByTestId("scrub-area"),
		input: screen.getByRole("textbox"),
	};
}

describe("NumberField.ScrubArea", () => {
	// Desktop WebKit has `Touch`, but its constructor throws ("Illegal constructor").
	describe.skipIf(isWebKit)("touch input", () => {
		function touches(target: EventTarget, count: number) {
			return Array.from(
				{ length: count },
				() => new Touch({ identifier: 1, target, clientX: 0, clientY: 0 }),
			);
		}

		function touchStart(scrubArea: Locator, count: number) {
			const element = scrubArea.element();
			return dispatch(
				scrubArea,
				new TouchEvent("touchstart", {
					bubbles: true,
					cancelable: true,
					touches: touches(element, count),
				}),
			);
		}

		it("blocks scrolling for a one-finger scrub", async () => {
			const { scrubArea } = await setup({ withCursor: false });
			const notCanceled = touchStart(scrubArea, 1);
			expect(notCanceled).toBe(false);
		});

		it("leaves gestures of several fingers, such as pinch-zoom, to the browser", async () => {
			const { scrubArea } = await setup({ withCursor: false });
			const notCanceled = touchStart(scrubArea, 2);
			expect(notCanceled).toBe(true);
		});
	});

	it("steps the value as the pointer moves", async () => {
		const { scrubArea, input } = await setup();

		pressOn(scrubArea);
		moveBy(scrubArea, { movementX: -10 });

		await expect.element(input).toHaveValue("-10");
		moveBy(scrubArea, { movementX: 5 });

		await expect.element(input).toHaveValue("-5");

		moveBy(scrubArea, { movementX: -2 });

		await expect.element(input).toHaveValue("-7");
	});

	it("steps the value without a ScrubAreaCursor", async () => {
		const { scrubArea, input } = await setup({ withCursor: false });

		pressOn(scrubArea);
		moveBy(scrubArea, { movementX: 3 });

		await expect.element(input).toHaveValue("3");
	});

	// The cursor doesn't render in WebKit, which has no pointer lock.
	it.skipIf(isWebKit)(
		"follows the visual viewport's scale and removes its listeners once the pointer lock ends",
		async () => {
			const visualViewport = window.visualViewport;
			if (!visualViewport) {
				throw new Error("Expected visualViewport in a browser test.");
			}

			let scale = 2;
			const scaleGetter = vi.spyOn(visualViewport, "scale", "get").mockImplementation(() => scale);
			const addEventListener = vi.spyOn(window, "addEventListener");
			const removeEventListener = vi.spyOn(window, "removeEventListener");
			grantPointerLock();

			try {
				const { screen, scrubArea } = await setup({
					"data-testid": "root",
					cursorProps: { "data-testid": "cursor" },
				});
				const root = screen.getByTestId("root");

				pressOn(scrubArea);

				const cursor = page.getByTestId("cursor");
				await expect.element(cursor).toBeInTheDocument();
				expect((cursor.element() as HTMLElement).style.transform).toContain("scale(0.5)");

				scale = 4;
				moveBy(window, { movementX: 4 });
				expect((cursor.element() as HTMLElement).style.transform).toContain("scale(0.25)");

				const pointerUpListener = addEventListener.mock.calls.find(
					([type]) => type === "pointerup",
				);
				const pointerMoveListener = addEventListener.mock.calls.find(
					([type]) => type === "pointermove",
				);
				expect(pointerUpListener).toBeDefined();
				expect(pointerMoveListener).toBeDefined();

				release();

				await expect.element(root).not.toHaveAttribute("data-scrubbing");
				expect(page.getByTestId("cursor").query()).toBe(null);
				// Svelte's `on` passes the listener options as an object (`{ capture: true }`).
				expect(removeEventListener).toHaveBeenCalledWith(
					"pointerup",
					pointerUpListener?.[1],
					expect.objectContaining({ capture: true }),
				);
				expect(removeEventListener).toHaveBeenCalledWith(
					"pointermove",
					pointerMoveListener?.[1],
					expect.objectContaining({ capture: true }),
				);
			} finally {
				scaleGetter.mockRestore();
				addEventListener.mockRestore();
				removeEventListener.mockRestore();
			}
		},
	);

	it("ends the root's scrubbing state when the area unmounts mid-scrub", async () => {
		const { screen, scrubArea } = await setup({ "data-testid": "root", scrubAreaMounted: true });
		const root = screen.getByTestId("root");

		pressOn(scrubArea);
		moveBy(scrubArea, { movementX: -10 });

		await expect.element(root).toHaveAttribute("data-scrubbing");

		// The area unmounts before the release; the root must not stay scrubbing.
		await screen.rerender({ scrubAreaMounted: false });

		await expect.element(root).not.toHaveAttribute("data-scrubbing");
	});

	it("shows the scrubbed value after a paste", async () => {
		const onValueChange = vi.fn();
		const { scrubArea, input } = await setup({ defaultValue: 10, onValueChange });

		// The value is selected so the paste replaces it rather than going in at the caret.
		await userEvent.click(input);
		(input.element() as HTMLInputElement).select();
		pasteText(input, "20");

		await expect.element(input).toHaveValue("20");
		expect(onValueChange.mock.lastCall?.[0]).toBe(20);

		pressOn(scrubArea);
		moveBy(scrubArea, { movementX: 2 });

		expect(onValueChange.mock.lastCall?.[0]).toBe(22);
		await expect.element(input).toHaveValue("22");
	});

	it("reports changes while scrubbing and commits on release", async () => {
		const onValueChange = vi.fn();
		const onValueCommitted = vi.fn();
		const { scrubArea } = await setup({ onValueChange, onValueCommitted });

		pressOn(scrubArea);
		moveBy(scrubArea, { movementX: 3 });

		// One or more changes, depending on the pixel sensitivity
		expect(onValueChange.mock.calls.length).toBeGreaterThan(0);

		release();

		expect(onValueCommitted.mock.calls.length).toBe(1);

		const lastChange = onValueChange.mock.lastCall?.[0];
		const committed = onValueCommitted.mock.calls[0]![0];
		expect(committed).toBe(lastChange);
	});

	// Gecko releases the pointer lock 20 ms late, so the scrub is still live right after the release
	// there; the case below covers that path.
	it.skipIf(userAgent.engine.gecko)(
		"ignores pointer movement once the scrub has ended",
		async () => {
			const { scrubArea, input } = await setup();

			pressOn(scrubArea);
			moveBy(scrubArea, { movementX: 10 });

			await expect.element(input).toHaveValue("10");

			release();
			moveBy(window, { movementX: 10 });

			await expect.element(input).toHaveValue("10");
		},
	);

	// Scrubbing on Gecko: the engine check is stubbed; the time the release waits is behaviour.
	describe.skipIf(isWebKit)("on Gecko", () => {
		useFakeTime();

		it("waits before releasing the pointer lock, so soft clicks aren't swallowed", async () => {
			const gecko = vi.spyOn(userAgent.engine, "gecko", "get").mockReturnValue(true);
			try {
				const onValueCommitted = vi.fn();
				const { screen, scrubArea, input } = await setup({
					"data-testid": "root",
					onValueCommitted,
				});
				const root = screen.getByTestId("root").element();

				pressOn(scrubArea);
				moveBy(scrubArea, { movementX: 10 });

				expect(input.element()).toHaveValue("10");

				release();

				// Firefox needs the pointer lock to outlive the release, so the scrub is still open here.
				expect(onValueCommitted).not.toHaveBeenCalled();
				expect(root).toHaveAttribute("data-scrubbing");

				await rest(20);

				expect(onValueCommitted.mock.calls.length).toBe(1);
				expect(onValueCommitted.mock.lastCall?.[0]).toBe(10);
				expect(root).not.toHaveAttribute("data-scrubbing");
			} finally {
				gecko.mockRestore();
			}
		});
	});

	describe("prop: pixelSensitivity", () => {
		it("changes nothing for a move of no distance when the sensitivity is 0", async () => {
			const onValueChange = vi.fn();
			// `snapOnStep` would show a step of no amount: it would snap 3.5 down to 3.
			const { scrubArea, input } = await setup({
				defaultValue: 3.5,
				step: 1,
				snapOnStep: true,
				onValueChange,
				scrubAreaProps: { pixelSensitivity: 0 },
			});

			pressOn(scrubArea);
			moveBy(scrubArea, { movementX: 0 });

			await expect.element(input).toHaveValue(new Intl.NumberFormat().format(3.5));
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("steps only once the pointer moved at least the sensitivity", async () => {
			const { scrubArea, input } = await setup({ scrubAreaProps: { pixelSensitivity: 5 } });

			pressOn(scrubArea);
			moveBy(scrubArea, { movementX: -2 });

			await expect.element(input).toHaveValue("0");

			moveBy(scrubArea, { movementX: 2 });

			await expect.element(input).toHaveValue("0");

			moveBy(scrubArea, { movementX: 1 });
			moveBy(scrubArea, { movementX: 1 });
			moveBy(scrubArea, { movementX: 1 });
			moveBy(scrubArea, { movementX: 1 });

			await expect.element(input).toHaveValue("0");

			moveBy(scrubArea, { movementX: 1 });

			await expect.element(input).toHaveValue("1");

			moveBy(scrubArea, { movementX: 5 });

			await expect.element(input).toHaveValue("6");

			moveBy(scrubArea, { movementX: -4 });

			await expect.element(input).toHaveValue("6");

			moveBy(scrubArea, { movementX: -1 });

			await expect.element(input).toHaveValue("5");

			moveBy(scrubArea, { movementX: 5 });

			await expect.element(input).toHaveValue("10");
		});
	});

	// The cursor doesn't render in WebKit, which has no pointer lock.
	describe.skipIf(isWebKit)("prop: teleportDistance", () => {
		it("wraps the cursor around the bounds", async () => {
			// A denied lock would unmount the cursor mid-test.
			grantPointerLock();

			const { scrubArea } = await setup({
				// The area is pinned, so its bounds don't move as the value (and the input) grows.
				scrubAreaProps: {
					teleportDistance: 100,
					style: "position: fixed; left: 100px; top: 100px; width: 20px; height: 20px",
				},
				cursorProps: { "data-testid": "cursor" },
			});

			pressOn(scrubArea);

			const cursor = page.getByTestId("cursor");
			await expect.element(cursor).toBeInTheDocument();
			const element = cursor.element() as HTMLElement;
			// The bare cursor has no size, so its wrap coordinates are the bounds themselves.
			expect(element.offsetWidth).toBe(0);

			// Past the right bound (120 + 100 / 2): the cursor comes back at the left one.
			moveBy(scrubArea, { movementX: 5000 });
			expect(element.style.transform).toContain("translate3d(50px,");

			// And the same past the left bound (100 - 100 / 2).
			moveBy(scrubArea, { movementX: -5000 });
			expect(element.style.transform).toContain("translate3d(170px,");
		});
	});

	describe("prop: direction", () => {
		it("scrubs on vertical movement when the direction is vertical", async () => {
			const { scrubArea, input } = await setup({ scrubAreaProps: { direction: "vertical" } });

			pressOn(scrubArea);
			moveBy(scrubArea, { movementX: 10 });

			await expect.element(input).toHaveValue("0");

			// Moving up (negative Y) increases the value.
			moveBy(scrubArea, { movementY: -10 });

			await expect.element(input).toHaveValue("10");

			moveBy(scrubArea, { movementY: 4 });

			await expect.element(input).toHaveValue("6");
		});

		it("scrubs only on movement in its direction", async () => {
			const { scrubArea, input } = await setup({ scrubAreaProps: { direction: "horizontal" } });

			pressOn(scrubArea);
			moveBy(scrubArea, { movementX: 10 });

			await expect.element(input).toHaveValue("10");

			moveBy(scrubArea, { movementY: 10 });

			await expect.element(input).toHaveValue("10");
		});
	});
});
