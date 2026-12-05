// How Popover closes: Escape and a press outside, presses no real input makes (after a touch, on
// the document, on text, a plain event), a press inside an iframe, and stacked popovers: the one
// opened last answers an Escape that reaches the page, and a press inside it is its own.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverFrame from "./fixtures/popover-frame.svelte";
import PopoverLayers from "./fixtures/popover-layers.svelte";

/** Moves focus to the page, so an Escape reaches the document and no popover's own handler. */
function focusPage() {
	if (document.activeElement instanceof HTMLElement) {
		document.activeElement.blur();
	}
	expect(document.activeElement).toBe(document.body);
}

/** Whether each popover's popup is in the document. */
function shown(...names: string[]) {
	return names.map((name) => page.getByTestId(name).query() !== null);
}

describe("Popover dismissal", () => {
	it("opens on click and closes on Escape and outside click", async () => {
		await render(PopoverDemo, {
			title: "Title",
			description: "Description",
			outsideButton: "Outside",
		});
		const trigger = page.getByRole("button", { name: "Toggle" });
		expect(page.getByRole("dialog").query()).toBe(null);
		await userEvent.click(trigger);
		await expect.element(page.getByRole("dialog")).toBeInTheDocument();
		const dialog = page.getByRole("dialog").element();
		expect(dialog.textContent).toContain("Content");
		await expect.element(trigger).toHaveAttribute("aria-expanded", "true");
		expect(trigger.element().getAttribute("aria-controls")).toBe(dialog.id);
		expect(dialog.getAttribute("aria-labelledby")).toBe(page.getByText("Title").element().id);
		expect(dialog.closest("[data-sohedra-portal]")?.parentElement).toBe(document.body);
		await userEvent.keyboard("{Escape}");
		await expect.poll(() => page.getByRole("dialog").query()).toBe(null);
		await userEvent.click(trigger);
		await expect.element(page.getByRole("dialog")).toBeInTheDocument();
		await userEvent.click(page.getByRole("button", { name: "Outside" }));
		await expect.poll(() => page.getByRole("dialog").query()).toBe(null);
	});

	it("dismisses a keyboard-reopened popup on a virtual outside click after a touch session", async () => {
		await render(PopoverDemo, {
			variant: "detached",
			triggers: ["Trigger"],
			outsideButton: "Outside",
		});

		const trigger = page.getByRole("button", { name: "Trigger" });
		await userEvent.click(trigger);
		await expect.element(page.getByRole("dialog")).toBeInTheDocument();
		const popup = page.getByRole("dialog").element();

		// No browser here emulates a touch pointer: the tap is dispatched with its pointer type.
		dispatch(popup, "pointerdown", { pointerType: "touch", button: 0 });
		dispatch(popup, "pointerup", { pointerType: "touch", button: 0 });
		dispatch(popup, "click");
		await userEvent.keyboard("{Escape}");
		await expect.poll(() => page.getByRole("dialog").query()).toBe(null);

		// Escape returned focus to the trigger, where Enter reopens it.
		await expect.element(trigger).toHaveFocus();
		await userEvent.keyboard("{Enter}");
		await expect.element(page.getByRole("dialog")).toBeInTheDocument();

		// A virtual click (a screen reader's, `detail: 0`) has no pointerdown to replace the previous
		// session's touch type, and no real input here makes one.
		dispatch(page.getByRole("button", { name: "Outside" }), "click", { detail: 0 });
		await expect.poll(() => page.getByRole("dialog").query()).toBe(null);
	});
});

describe("Popover dismissal by events no real input sends", () => {
	it("closes for a click on the document itself, as an outside press", async () => {
		await render(PopoverDemo, { open: true });
		await expect.element(page.getByRole("dialog")).toBeInTheDocument();

		// A script, or Firefox on Windows, targets the document itself.
		dispatch(document, "pointerdown", { pointerType: "mouse", button: 0 });
		dispatch(document, "mousedown", { button: 0 });
		dispatch(document, "click", { detail: 1 });

		await expect.poll(() => page.getByRole("dialog").query()).toBe(null);
	});

	it("closes for an outside click with no mouse fields, as a click no press began", async () => {
		await render(PopoverDemo, { open: true, outsideButton: "Outside" });
		await expect.element(page.getByRole("dialog")).toBeInTheDocument();

		// A plain `Event` is the only click that carries no `detail`, `button` or pointer type.
		page
			.getByRole("button", { name: "Outside" })
			.element()
			.dispatchEvent(new Event("click", { bubbles: true }));

		await expect.poll(() => page.getByRole("dialog").query()).toBe(null);
	});

	it("stays open for a press on a text node inside the popup", async () => {
		await render(PopoverDemo, { open: true, content: "Content" });
		const popup = page.getByRole("dialog");
		await expect.element(popup).toBeInTheDocument();
		const text = [...popup.element().childNodes].find((node) => node.nodeType === Node.TEXT_NODE);

		// Only a script makes a text node an event's target.
		dispatch(text!, "pointerdown", { pointerType: "mouse", button: 0 });
		dispatch(text!, "mousedown", { button: 0 });
		dispatch(text!, "click", { detail: 1 });

		await expect.element(popup).toBeInTheDocument();
	});
});

describe("Popover dismissal across stacked popovers", () => {
	describe("when Escape reaches the page", () => {
		it("closes one popover per Escape, the one opened last first", async () => {
			await render(PopoverLayers, {
				third: true,
				firstOpen: true,
				secondOpen: true,
				thirdOpen: true,
			});
			await expect.element(page.getByTestId("third")).toBeInTheDocument();
			focusPage();

			await userEvent.keyboard("{Escape}");
			await expect.poll(() => shown("first", "second", "third")).toEqual([true, true, false]);
			await userEvent.keyboard("{Escape}");
			await expect.poll(() => shown("first", "second")).toEqual([true, false]);
			await userEvent.keyboard("{Escape}");
			await expect.poll(() => shown("first")).toEqual([false]);
		});

		it("closes the popover opened last after an older one remounts its popup", async () => {
			const screen = await render(PopoverLayers, { firstOpen: true, secondOpen: true });
			await expect.element(page.getByTestId("second")).toBeInTheDocument();
			const firstPopup = page.getByTestId("first").element();
			await screen.rerender({ firstPopupKey: 1 });
			await expect.poll(() => page.getByTestId("first").element()).not.toBe(firstPopup);
			focusPage();

			await userEvent.keyboard("{Escape}");

			await expect.poll(() => shown("first", "second")).toEqual([true, false]);
		});

		it("closes a popover opened while a nested one was open, not the nested one's parent", async () => {
			const onOpenChange = vi.fn();
			const screen = await render(PopoverLayers, {
				nested: true,
				firstOpen: true,
				nestedOpen: true,
				onOpenChange,
			});
			await expect.element(page.getByTestId("nested")).toBeInTheDocument();
			await screen.rerender({ secondOpen: true });
			await expect.element(page.getByTestId("second")).toBeInTheDocument();
			await screen.rerender({ nestedOpen: false });
			await expect.poll(() => shown("nested")).toEqual([false]);
			onOpenChange.mockClear();
			focusPage();

			await userEvent.keyboard("{Escape}");

			await expect.poll(() => shown("first", "second")).toEqual([true, false]);
			expect(
				onOpenChange.mock.calls.map(([name, open, details]) => [name, open, details.reason]),
			).toEqual([["second", false, "escape-key"]]);
		});

		it("closes a nested popover, then its parent, one per Escape", async () => {
			await render(PopoverLayers, { nested: true, firstOpen: true, nestedOpen: true });
			await expect.element(page.getByTestId("nested")).toBeInTheDocument();
			focusPage();

			await userEvent.keyboard("{Escape}");
			await expect.poll(() => shown("first", "nested")).toEqual([true, false]);
			await userEvent.keyboard("{Escape}");
			await expect.poll(() => shown("first")).toEqual([false]);
		});

		it("closes the nested popover first when it opens in the same update as its parent", async () => {
			const screen = await render(PopoverLayers, { nested: true });
			await screen.rerender({ firstOpen: true, nestedOpen: true });
			await expect.element(page.getByTestId("nested")).toBeInTheDocument();
			focusPage();

			await userEvent.keyboard("{Escape}");

			await expect.poll(() => shown("first", "nested")).toEqual([true, false]);
		});
	});

	describe("a press inside an iframe", () => {
		/** Opens the popover with a click, then presses the button in the frame's document. */
		async function pressInFrame(props: Parameters<typeof render<typeof PopoverFrame>>[1]) {
			const onOpenChange = vi.fn();
			await render(PopoverFrame, { ...props, onOpenChange });
			await userEvent.click(page.getByRole("button", { name: "Toggle" }));
			await expect.element(page.getByRole("button", { name: "Inside" })).toHaveFocus();
			// Playwright's click waits for the frame's button: the test's own code can't see into a
			// frame of another origin.
			const frame = page.frameLocator(page.getByTitle("Frame"));
			await userEvent.click(frame.getByRole("button", { name: "In frame" }));
			return onOpenChange;
		}

		it.each([false, true])(
			"closes the popover beside the frame, as focus leaves for it (cross-origin: %s)",
			async (crossOrigin) => {
				const onOpenChange = await pressInFrame({ frame: "outside", crossOrigin });

				await expect.poll(() => page.getByTestId("popup").query()).toBe(null);
				expect(onOpenChange.mock.calls).toEqual([
					[true, "trigger-press"],
					[false, "focus-out"],
				]);
			},
		);

		it("closes the popover when an effect of the page focuses the frame, and that effect runs once", async () => {
			const onOpenChange = vi.fn();
			const onFrameFocused = vi.fn();
			const view = await render(PopoverFrame, { onOpenChange, onFrameFocused });
			await userEvent.click(page.getByRole("button", { name: "Toggle" }));
			await expect.element(page.getByRole("button", { name: "Inside" })).toHaveFocus();

			await view.rerender({ onOpenChange, onFrameFocused, focusFrame: true });

			await expect.poll(() => page.getByTestId("popup").query()).toBe(null);
			expect(onOpenChange.mock.calls).toEqual([
				[true, "trigger-press"],
				[false, "focus-out"],
			]);
			expect(onFrameFocused).toHaveBeenCalledTimes(1);
		});

		it("leaves the popover open when the frame is inside its popup", async () => {
			const onOpenChange = await pressInFrame({ frame: "inside" });

			await expect
				.element(page.getByRole("button", { name: "Toggle" }))
				.toHaveAttribute("aria-expanded", "true");
			expect(onOpenChange.mock.calls).toEqual([[true, "trigger-press"]]);
		});

		it("leaves the popover open when the window loses focus to another window", async () => {
			const onOpenChange = vi.fn();
			await render(PopoverFrame, { onOpenChange });
			await userEvent.click(page.getByRole("button", { name: "Toggle" }));
			await expect.element(page.getByRole("button", { name: "Inside" })).toHaveFocus();

			// No real input blurs the page's window but leaving it, which a test can't do.
			window.dispatchEvent(new FocusEvent("blur"));

			await expect
				.element(page.getByRole("button", { name: "Toggle" }))
				.toHaveAttribute("aria-expanded", "true");
			expect(onOpenChange.mock.calls).toEqual([[true, "trigger-press"]]);
		});
	});

	describe.each([
		{ kind: "non-modal", secondModal: false },
		{ kind: "modal", secondModal: true },
	])("a press inside a $kind popover opened later", ({ secondModal }) => {
		it("leaves the popover underneath open", async () => {
			const onOpenChange = vi.fn();
			await render(PopoverLayers, {
				secondTriggerIn: "first",
				secondModal,
				firstOpen: true,
				onOpenChange,
			});
			await userEvent.click(page.getByRole("button", { name: "Open second" }));
			await expect.element(page.getByTestId("second")).toBeInTheDocument();
			onOpenChange.mockClear();

			await userEvent.click(page.getByRole("button", { name: "Inside second" }));

			expect(shown("first", "second")).toEqual([true, true]);
			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("leaves the popover underneath open when Enter submits a form in it", async () => {
			const onOpenChange = vi.fn();
			const onSubmit = vi.fn();
			await render(PopoverLayers, {
				secondTriggerIn: "first",
				secondModal,
				firstOpen: true,
				onOpenChange,
				onSubmit,
			});
			await userEvent.click(page.getByRole("button", { name: "Open second" }));
			await expect.element(page.getByTestId("second")).toBeInTheDocument();
			onOpenChange.mockClear();
			// Focused by script, so no press reaches the popovers before Enter's implicit submission,
			// which clicks the submit button.
			page.getByRole("textbox", { name: "Second input" }).element().focus();

			await userEvent.keyboard("{Enter}");

			expect(onSubmit).toHaveBeenCalledTimes(1);
			expect(shown("first", "second")).toEqual([true, true]);
			expect(onOpenChange).not.toHaveBeenCalled();
		});
	});

	describe("a press inside a popover opened earlier", () => {
		it("closes the popover opened later as an outside press", async () => {
			const onOpenChange = vi.fn();
			await render(PopoverLayers, { firstTriggerIn: "second", secondOpen: true, onOpenChange });
			await userEvent.click(page.getByRole("button", { name: "Open first" }));
			await expect.element(page.getByTestId("first")).toBeInTheDocument();
			onOpenChange.mockClear();

			await userEvent.click(page.getByRole("button", { name: "Inside second" }));

			await expect.poll(() => shown("first", "second")).toEqual([false, true]);
			expect(
				onOpenChange.mock.calls.map(([name, open, details]) => [name, open, details.reason]),
			).toEqual([["first", false, "outside-press"]]);
		});
	});
});
