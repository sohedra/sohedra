// Popover's focus: Tab out of the popup, untabbable content after an outside press, where focus
// returns when the popup closes (a field that focuses itself as the trigger hides keeps it), a
// closing popup out of the focus order, and a focusout to the window.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { PopoverRootChangeEventDetails } from "#lib/components/popover/popover-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame } from "../../kit/kit-frames.js";
import PopoverClosing from "./fixtures/popover-closing.svelte";
import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverDisappearingTrigger from "./fixtures/popover-disappearing-trigger.svelte";
import PopoverProgrammaticOpen from "./fixtures/popover-programmatic-open.svelte";
import PopoverRenameOnClose from "./fixtures/popover-rename-on-close.svelte";

/** Two frames, so queued focus handling and frame callbacks have run. */
async function twoFrames() {
	await nextFrame();
	await nextFrame();
}

describe("Popover focus", () => {
	it("calls `onOpenChange` once when Tab moves focus out of the popup", async () => {
		const onOpenChange = vi.fn<(open: boolean, details: PopoverRootChangeEventDetails) => void>();
		await render(PopoverDemo, {
			rootProps: { onOpenChange },
			title: "Title",
			description: "Description",
			close: "Close",
		});

		await userEvent.tab();
		await expect.element(page.getByRole("button", { name: "Toggle" })).toHaveFocus();
		await userEvent.keyboard("{Enter}");
		await expect.element(page.getByRole("button", { name: "Close" })).toHaveFocus();
		onOpenChange.mockClear();

		await userEvent.tab();
		await expect.poll(() => page.getByRole("dialog").query()).toBe(null);
		await twoFrames();

		// Only the trigger's focus guard closes it.
		expect(onOpenChange.mock.calls.map(([open, details]) => [open, details.reason])).toEqual([
			[false, "focus-out"],
		]);
		expect(onOpenChange.mock.calls[0]![1].trigger).toHaveAttribute("data-sohedra-focus-guard");
	});

	// A press outside a non-modal popup makes its content untabbable until focus enters it again.
	it("keeps the popup's content untabbable when another detached trigger takes it over", async () => {
		await render(PopoverDemo, {
			variant: "detached",
			triggers: ["Trigger 1", "Trigger 2", "Trigger 3"],
			close: "Close",
		});

		await userEvent.click(page.getByRole("button", { name: "Trigger 1" }));
		await expect.element(page.getByRole("dialog")).toBeInTheDocument();
		await userEvent.click(page.getByRole("button", { name: "Trigger 2" }));
		await expect
			.element(page.getByRole("button", { name: "Trigger 2" }))
			.toHaveAttribute("aria-expanded", "true");
		await twoFrames();

		const close = page.getByRole("button", { name: "Close" }).element();
		expect(close).toHaveAttribute("tabindex", "-1");
		expect(close).toHaveAttribute("data-tabindex", "0");
		const insideGuards = document.querySelectorAll(
			'[data-sohedra-focus-guard][data-type="inside"]',
		);
		expect(insideGuards).toHaveLength(2);
		for (const guard of insideGuards) {
			expect(guard).toHaveAttribute("tabindex", "-1");
			expect(guard).toHaveAttribute("data-tabindex", "0");
		}
	});

	describe("while the popup animates out", () => {
		/** Opens the popover, closes it with Escape from inside, and leaves its exit running. */
		async function closeWithEscape(modal?: boolean) {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			await render(PopoverClosing, { modal });
			await userEvent.click(page.getByRole("button", { name: "Toggle" }));
			const inside = page.getByRole("button", { name: "Inside" });
			await expect.element(inside).toHaveFocus();
			const positioner = page.getByTestId("positioner");

			await userEvent.keyboard("{Escape}");

			await expect
				.element(page.getByRole("button", { name: "Toggle" }))
				.toHaveAttribute("aria-expanded", "false");
			await expect.element(page.getByTestId("popup")).toHaveAttribute("data-ending-style");
			return { inside: inside.element() as HTMLElement, positioner };
		}

		it.each([false, true])(
			"returns focus to the trigger as the close starts (modal: %s)",
			async (modal) => {
				const { positioner } = await closeWithEscape(modal);

				await expect.element(page.getByRole("button", { name: "Toggle" })).toHaveFocus();
				expect(positioner.element().isConnected).toBe(true);
			},
		);

		it("is inert, so neither a script nor Tab reaches its content", async () => {
			const { inside, positioner } = await closeWithEscape();
			await expect.element(positioner).toHaveAttribute("inert");

			inside.focus();
			expect(document.activeElement).not.toBe(inside);

			(page.getByRole("button", { name: "After" }).element() as HTMLElement).focus();
			await userEvent.tab();
			expect(document.activeElement).not.toBe(inside);
		});

		it("takes focus again when it reopens before the exit ends", async () => {
			await closeWithEscape();

			await userEvent.click(page.getByRole("button", { name: "Toggle" }));

			await expect.element(page.getByTestId("positioner")).not.toHaveAttribute("inert");
			await expect.element(page.getByRole("button", { name: "Inside" })).toHaveFocus();
		});
	});

	describe("with several triggers in the Root", () => {
		it("returns focus to the active trigger when opening programmatically from body focus", async () => {
			await render(PopoverProgrammaticOpen);

			const trigger1 = page.getByRole("button", { name: "Trigger 1" }).element() as HTMLElement;
			const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

			await userEvent.click(trigger1);
			await userEvent.click(page.getByRole("button", { name: "Close" }));
			await expect.element(trigger1).toHaveFocus();

			// Focus leaves for the page itself, which no key or press reaches in every browser here.
			trigger1.blur();
			expect(document.body).toHaveFocus();

			await userEvent.click(page.getByRole("button", { name: "Open Trigger 2 without focus" }));
			await expect.element(page.getByTestId("content")).toBeVisible();

			await userEvent.click(page.getByRole("button", { name: "Close" }));
			await expect.element(trigger2).toHaveFocus();
		});

		it("returns focus to the previous element when the trigger unmounts while open", async () => {
			await render(PopoverDisappearingTrigger);

			const fallback = page.getByRole("button", { name: "Focus fallback" });
			// Tab, not a press: WebKit does not focus a pressed button.
			await userEvent.tab();
			await expect.element(fallback).toHaveFocus();

			await userEvent.click(page.getByRole("button", { name: "Disappearing trigger" }));
			await expect.element(page.getByTestId("content")).toBeVisible();

			await userEvent.click(page.getByRole("button", { name: "Close" }));
			await expect.poll(() => page.getByTestId("content").query()).toBe(null);
			await expect.element(fallback).toHaveFocus();
		});
	});

	describe("with a trigger that hides after the close", () => {
		/** Opens and closes "Other" (left in the focus history), then renames from "Actions". */
		async function renameAfterOther() {
			await userEvent.click(page.getByRole("button", { name: "Other" }));
			await expect.element(page.getByRole("button", { name: "Item" })).toBeVisible();
			await userEvent.keyboard("{Escape}");
			await expect.element(page.getByRole("button", { name: "Item" })).not.toBeInTheDocument();

			await userEvent.click(page.getByRole("button", { name: "Actions" }));
			await userEvent.click(page.getByRole("button", { name: "Rename" }));
			await expect.element(page.getByRole("textbox", { name: "Name" })).toBeInTheDocument();
			await expect.element(page.getByRole("button", { name: "Rename" })).not.toBeInTheDocument();
			await twoFrames();
		}

		// A field focuses itself in the trigger's place: focus stays on the field, not on an element
		// focused before an earlier popover opened.
		it("leaves focus on a field that focuses itself", async () => {
			await render(PopoverRenameOnClose);
			await renameAfterOther();

			await expect.element(page.getByRole("textbox", { name: "Name" })).toHaveFocus();
		});

		it("focuses the trigger of an earlier popover when nothing else took focus", async () => {
			await render(PopoverRenameOnClose, { autofocus: false });
			await renameAfterOther();

			await expect.element(page.getByRole("button", { name: "Other" })).toHaveFocus();
		});
	});

	it("stays open for a focusout whose related target is the window", async () => {
		await render(PopoverDemo, { close: "Close" });
		await userEvent.click(page.getByRole("button", { name: "Toggle" }));
		const close = page.getByRole("button", { name: "Close" });
		await expect.element(close).toHaveFocus();

		// Only a script names the window as where focus went.
		dispatch(close, "focusout", { relatedTarget: window });
		await twoFrames();

		await expect.element(page.getByRole("dialog")).toBeInTheDocument();
	});
});
