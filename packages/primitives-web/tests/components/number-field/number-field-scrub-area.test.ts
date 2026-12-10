// NumberField.ScrubArea without a scrub: its role, the presses that start none, and the clicks it
// passes on.
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextTask } from "../../kit/kit-frames.js";
import NumberFieldScrub from "./fixtures/number-field-scrub.svelte";

describe("NumberField.ScrubArea", () => {
	it("has the presentation role", async () => {
		const screen = await render(NumberFieldScrub, { withInput: false, withCursor: false });
		expect(screen.getByRole("presentation").query()).not.toBe(null);
	});

	// The presses are dispatched: the kit's pointer presses the main button only, and a scrub
	// starts on a press the browser would lock the pointer for.
	describe("presses that start no scrub", () => {
		async function setup(props: Record<string, unknown> = {}) {
			const screen = await render(NumberFieldScrub, {
				defaultValue: 0,
				"data-testid": "root",
				scrubAreaProps: { "data-testid": "scrub-area" },
				...props,
			});
			return { scrubArea: screen.getByTestId("scrub-area"), root: screen.getByTestId("root") };
		}

		it("ignores other pointer buttons", async () => {
			const { scrubArea, root } = await setup();

			dispatch(scrubArea, "pointerdown", { button: 1 });

			await expect.element(root).not.toHaveAttribute("data-scrubbing");
		});

		it("starts no scrub while the field is read-only", async () => {
			const { scrubArea, root } = await setup({ readOnly: true });
			const box = scrubArea.element().getBoundingClientRect();

			dispatch(scrubArea, "pointerdown", {
				clientX: box.left + box.width / 2,
				clientY: box.top + box.height / 2,
			});

			await expect.element(root).not.toHaveAttribute("data-scrubbing");
		});

		it("keeps a selection the user's onfocus sets when a mouse press focuses the input", async () => {
			const screen = await render(NumberFieldScrub, {
				defaultValue: 100,
				withCursor: false,
				inputProps: {
					onfocus: (event: FocusEvent) => (event.currentTarget as HTMLInputElement).select(),
				},
				scrubAreaProps: { "data-testid": "scrub-area" },
			});
			const input = screen.getByRole("textbox");
			const element = input.element() as HTMLInputElement;
			// The press scrubs until the test ends: a lock headless Chromium grants on Linux (macOS
			// denies it) would hold the real pointer into the next test, so it is denied here.
			if (!userAgent.engine.webkit) {
				const pointerLock = vi
					.spyOn(Element.prototype, "requestPointerLock")
					.mockRejectedValue(new DOMException("Pointer lock denied.", "NotAllowedError"));
				onTestFinished(() => pointerLock.mockRestore());
			}

			dispatch(screen.getByTestId("scrub-area"), "pointerdown", { pointerType: "mouse" });

			await expect.element(input).toHaveFocus();
			expect(element.selectionStart).toBe(0);
			expect(element.selectionEnd).toBe(element.value.length);
		});
	});

	describe("clicks", () => {
		it("runs onclick once for a click without a scrub", async () => {
			const handleClick = vi.fn();
			const screen = await render(NumberFieldScrub, {
				defaultValue: 0,
				inputFirst: false,
				scrubAreaProps: {
					"data-testid": "scrub-area",
					onclick: handleClick,
					style: "display: inline-block; width: 100px; height: 40px",
				},
			});

			// A real click, so the native click and the one the area sends after a scrub can both
			// happen; the area's is a task later.
			await userEvent.click(screen.getByTestId("scrub-area"));
			await nextTask();
			await nextTask();

			expect(handleClick).toHaveBeenCalledTimes(1);
		});

		it("runs the onclick of an element inside it", async () => {
			const handleScrubAreaClick = vi.fn();
			const handleLabelClick = vi.fn();
			const screen = await render(NumberFieldScrub, {
				defaultValue: 0,
				withInput: false,
				onlabelclick: handleLabelClick,
				scrubAreaProps: { onclick: handleScrubAreaClick },
			});

			await userEvent.click(screen.getByText("Amount"));

			expect(handleLabelClick.mock.calls.length).toBe(1);
			expect(handleScrubAreaClick.mock.calls.length).toBe(1);
		});
	});
});
