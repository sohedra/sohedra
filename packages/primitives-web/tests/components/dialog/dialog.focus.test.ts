// Where focus goes as a dialog closes (into its close confirmation, never an unrelated field,
// nowhere when its popup unmounts with focus outside, past hidden targets after a popup opened it),
// and a dialog opened with an unrelated popover: which is hidden, which press closes which.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { userEvent as testingUserEvent } from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle, nextFrame } from "../../kit/kit-frames.js";
import { liftPopups } from "../../kit/kit-style.js";
import SelectOpensDialog from "../select/fixtures/select-opens-dialog.svelte";
import DialogAfterDefaultOpenPopover from "./fixtures/dialog-after-default-open-popover.svelte";
import DialogBasic from "./fixtures/dialog-basic.svelte";
import DialogCloseConfirmation from "./fixtures/dialog-close-confirmation.svelte";
import DialogNonmodalLeak from "./fixtures/dialog-nonmodal-leak.svelte";
import DialogPopoverHidesTrigger from "./fixtures/dialog-popover-hides-trigger.svelte";
import DialogScrollAreaTrapFocus from "./fixtures/dialog-scroll-area-trap-focus.svelte";
import DialogUnmountedWithFocusOutside from "./fixtures/dialog-unmounted-with-focus-outside.svelte";
import DialogUnrelatedPopups from "./fixtures/dialog-unrelated-popups.svelte";

/** Testing Library's simulated input, for the case a real pointer cannot keep (see the case). */
const simulatedUser = testingUserEvent.setup();

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

describe("Dialog.Root", () => {
	it("returns focus into the dialog when a close confirmation opened by an outside press closes", async () => {
		await render(DialogCloseConfirmation);

		await userEvent.click(page.getByTestId("trigger").element());
		await page.getByRole("dialog").findElement();

		const textarea = page.getByTestId("textarea").element();
		await userEvent.click(textarea);
		await userEvent.keyboard("x");
		expect(textarea).toHaveFocus();

		// Pressing the backdrop moves focus to the body before the close is
		// canceled and the confirmation dialog opens.
		await userEvent.click(page.getByTestId("backdrop").element());

		const goBack = await page.getByTestId("go-back").findElement();
		await vi.waitFor(() => {
			expect(goBack).toHaveFocus();
		});

		await userEvent.keyboard("[Enter]");

		await vi.waitFor(() => {
			expect(page.getByTestId("go-back").query()).toBe(null);
		});
		await vi.waitFor(() => {
			expect(textarea).toHaveFocus();
		});
	});

	it("does not leak a non-modal popup field into an unrelated dialog return focus", async () => {
		await render(DialogNonmodalLeak);

		const field = page.getByTestId("nonmodal-field").element();
		await userEvent.click(field);
		expect(field).toHaveFocus();

		// Blur the field to the body and open the confirmation while it is focused.
		await userEvent.click(page.getByTestId("surface").element());

		const goBack = await page.getByTestId("go-back").findElement();
		await vi.waitFor(() => {
			expect(goBack).toHaveFocus();
		});

		await userEvent.keyboard("[Enter]");

		await vi.waitFor(() => {
			expect(page.getByTestId("go-back").query()).toBe(null);
		});

		// The modal gate keeps the non-modal field out of the shared stack, so the
		// confirmation must not restore focus into the unrelated dialog.
		await settle();
		expect(field).not.toHaveFocus();
	});
});

describe("Dialog.Root whose popup unmounts while focus is outside it", () => {
	const fields = [
		{ name: "a field that takes focus", autoFocus: true },
		{ name: "a field that doesn't take focus", autoFocus: false },
	];

	/** Opens the dialog, then waits for focus to land in it. */
	async function openDialog() {
		await userEvent.click(page.getByRole("button", { name: "Open dialog" }));
		// The unrelated popover's popup is a dialog too.
		const dialog = page.getByTestId("dialog");
		await vi.waitFor(() => expect(dialog.element().contains(document.activeElement)).toBe(true));
		return dialog;
	}

	it.each(fields)(
		"returns no focus when the unmount also replaces a focused element outside with $name",
		async ({ autoFocus }) => {
			await render(DialogUnmountedWithFocusOutside, { scenario: "replaced", autoFocus });
			const dialog = await openDialog();
			const edit = page.getByRole("button", { name: "Edit" });
			(edit.element() as HTMLElement).focus();
			await expect.element(edit).toHaveFocus();
			await expect.element(dialog).toBeInTheDocument();

			await userEvent.keyboard("{Enter}");

			await expect.poll(() => dialog.query()).toBe(null);
			await settle();
			expect(document.activeElement).toBe(
				autoFocus ? page.getByRole("textbox", { name: "Editor" }).element() : document.body,
			);
		},
	);

	it.each(fields)(
		"returns no focus when the unmount comes with an unrelated popover's close, mounting $name",
		async ({ autoFocus }) => {
			await render(DialogUnmountedWithFocusOutside, { scenario: "popover", autoFocus });
			const dialog = await openDialog();
			await userEvent.click(page.getByRole("button", { name: "Actions" }));
			const edit = page.getByRole("button", { name: "Edit" });
			(edit.element() as HTMLElement).focus();
			await expect.element(edit).toHaveFocus();
			await expect.element(dialog).toBeInTheDocument();

			await userEvent.keyboard("{Enter}");

			const editor = page.getByRole("textbox", { name: "Editor" });
			await expect.element(editor).toBeInTheDocument();
			await expect.poll(() => edit.query()).toBe(null);
			await settle();
			expect(document.activeElement).toBe(autoFocus ? editor.element() : document.body);
		},
	);
});

describe("Dialog.Root with an unrelated popover", () => {
	const openings = [
		{
			name: "on mount",
			open: (props: Record<string, unknown>) =>
				render(DialogUnrelatedPopups, { ...props, defaultOpen: true }),
		},
		{
			name: "from one click",
			async open(props: Record<string, unknown>) {
				const result = await render(DialogUnrelatedPopups, props);
				await userEvent.click(
					page.getByRole("button", { name: "Open both", exact: true }).element(),
				);
				return result;
			},
		},
	];

	describe.each(openings)("opened together $name", ({ open }) => {
		describe.each(["dialog", "popover"] as const)("%s first in the markup", (first) => {
			// The popup that comes later in the markup takes focus. A modal dialog hides the rest of the
			// page, but never the subtree holding focus: aria-hidden on focused content is an
			// accessibility error (axe `aria-hidden-focus`), even when the dialog comes first.
			it("hides the popover's portal behind a modal dialog unless it holds focus", async () => {
				await open({ first, dialogModal: true });
				await vi.waitFor(() => expect(page.getByTestId("popover-popup").query()).not.toBe(null));
				await vi.waitFor(() => expect(page.getByTestId("dialog-popup").query()).not.toBe(null));

				const popoverPortal = page.getByTestId("popover-portal").element();
				// The popup later in the markup takes focus once both initial focuses have landed.
				await vi.waitFor(() => {
					expect(popoverPortal.contains(document.activeElement)).toBe(first === "dialog");
				});
				const focusInPopover = popoverPortal.contains(document.activeElement);
				expect(focusInPopover).toBe(first === "dialog");
				expect(popoverPortal.getAttribute("aria-hidden")).toBe(focusInPopover ? null : "true");
				// The inert marker stays: outside-press dismissal reads it.
				expect(popoverPortal.hasAttribute("data-sohedra-inert")).toBe(true);
				expect(page.getByTestId("dialog-portal").element().hasAttribute("aria-hidden")).toBe(false);
			});

			// The press lands in the popover, a separate layer above the dialog when the dialog comes
			// first: a non-modal dialog stays open then, and closes when the popover comes first.
			if (first === "dialog") {
				it("keeps a non-modal dialog open on a press inside the popover", async () => {
					const onDialogOpenChange = vi.fn();
					await open({ first, dialogModal: false, onDialogOpenChange });
					await vi.waitFor(() => expect(page.getByTestId("popover-popup").query()).not.toBe(null));
					await vi.waitFor(() => expect(page.getByTestId("dialog-popup").query()).not.toBe(null));
					await nextFrame();
					onDialogOpenChange.mockClear();

					await userEvent.click(
						page.getByRole("button", { name: "Inside popover", exact: true }).element(),
					);
					await nextFrame();

					expect(page.getByTestId("dialog-popup").query()).not.toBe(null);
					expect(onDialogOpenChange).not.toHaveBeenCalled();
				});
			} else {
				it("closes a non-modal dialog on a press inside the popover", async () => {
					const onDialogOpenChange = vi.fn();
					await open({
						first,
						dialogModal: false,
						onDialogOpenChange,
					});
					await vi.waitFor(() => expect(page.getByTestId("popover-popup").query()).not.toBe(null));
					await vi.waitFor(() => expect(page.getByTestId("dialog-popup").query()).not.toBe(null));
					await nextFrame();
					onDialogOpenChange.mockClear();

					await userEvent.click(
						page.getByRole("button", { name: "Inside popover", exact: true }).element(),
					);

					await vi.waitFor(() => expect(page.getByTestId("dialog-popup").query()).toBe(null));
					// An outside press, or a focus out first when the dialog held focus.
					expect(onDialogOpenChange).toHaveBeenCalledTimes(1);
					expect(onDialogOpenChange.mock.calls[0]![0]).toBe(false);
					expect([REASONS.outsidePress, REASONS.focusOut]).toContain(
						onDialogOpenChange.mock.calls[0]![1].reason,
					);
				});
			}
		});
	});

	// Both close from one press and unmount after the same frame (waiting for exit animations);
	// each returns focus to its trigger, the later in the markup last, so the dialog's trigger
	// keeps it. `SOHEDRA_ANIMATIONS_DISABLED` is restored after each test.
	it("returns focus to the dialog's trigger when one press closes both", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
		const onPopoverOpenChange = vi.fn();
		await render(DialogUnrelatedPopups, {
			first: "popover",
			dialogModal: true,
			defaultOpen: true,
			onPopoverOpenChange,
		});
		await vi.waitFor(() => expect(page.getByTestId("dialog-popup").query()).not.toBe(null));
		await nextFrame();

		const backdrop = page
			.getByTestId("dialog-portal")
			.element()
			.querySelector<HTMLElement>('[role="presentation"]')!;
		// Simulated: the case is one press closing both at once. A real press closes the popover on
		// its start and the dialog on its end, a task apart, and the popover's focus return wins.
		await simulatedUser.click(backdrop);

		await vi.waitFor(() => expect(page.getByTestId("dialog-popup").query()).toBe(null));
		await vi.waitFor(() => expect(page.getByTestId("popover-popup").query()).toBe(null));
		expect(onPopoverOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
		// Each popup returns focus to its trigger once it unmounts, the later one in the markup last.
		await vi.waitFor(() => {
			expect(document.activeElement).toBe(
				page.getByRole("button", { name: "Open dialog", exact: true }).element(),
			);
		});
	});

	// The popover takes focus (it comes later in the markup), so the reopened dialog leaves it
	// exposed; its portal keeps the inert marker, as every portal placed in the update does.
	it("keeps the focused popover exposed when a kept-mounted modal dialog reopens with it", async () => {
		await render(DialogUnrelatedPopups, { keepMounted: true });
		await userEvent.click(page.getByRole("button", { name: "Open both", exact: true }).element());
		await vi.waitFor(() => expect(page.getByTestId("popover-popup").query()).not.toBe(null));
		await userEvent.click(page.getByRole("button", { name: "Close both", exact: true }).element());
		await vi.waitFor(() => expect(page.getByTestId("popover-popup").query()).toBe(null));

		await userEvent.click(page.getByRole("button", { name: "Open both", exact: true }).element());
		await vi.waitFor(() => expect(page.getByTestId("popover-popup").query()).not.toBe(null));

		await nextFrame();

		const popoverPortal = page.getByTestId("popover-portal").element();
		expect(popoverPortal.contains(document.activeElement)).toBe(true);
		expect(popoverPortal.getAttribute("aria-hidden")).toBe(null);
		expect(popoverPortal.hasAttribute("data-sohedra-inert")).toBe(true);
	});
});

// The element focused before the dialog opened can be hidden by then, as an item of a closed
// popup is: focus returns to the newest earlier element that can take it, never to one hidden or
// behind a modal popup, and never to a trigger that was never focused.
describe("Dialog.Root opened from a popup", () => {
	it.each([
		{ name: "", keepMountedDialog: false },
		{ name: " (the dialog kept mounted)", keepMountedDialog: true },
	])(
		"returns focus to the trigger of the select whose item opened it$name",
		async ({ keepMountedDialog }) => {
			await render(SelectOpensDialog, { keepMountedDialog });
			const sourceTrigger = page.getByTestId("source-trigger");

			await userEvent.click(sourceTrigger);
			await userEvent.click(page.getByRole("option", { name: "Custom" }));
			const close = page.getByRole("button", { name: "Close" });
			await expect.element(close).toHaveFocus();

			await userEvent.keyboard("{Escape}");

			await expect.element(sourceTrigger).toHaveFocus();
		},
	);

	it("leaves the trigger of a popover open on mount without focus when it closes", async () => {
		const screen = await render(DialogAfterDefaultOpenPopover);
		await userEvent.click(page.getByRole("button", { name: "Got it" }));
		await expect.element(page.getByRole("button", { name: "Got it" })).not.toBeInTheDocument();
		(document.activeElement as HTMLElement | null)?.blur();

		screen.component.openDialog();
		await expect.element(page.getByRole("button", { name: "Close" })).toHaveFocus();
		await userEvent.keyboard("{Escape}");

		await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
		await settle();
		await expect.element(page.getByRole("button", { name: "Tip" })).not.toHaveFocus();
	});

	it.each([
		{ name: "its trigger", live: false },
		// A live region stays exposed to assistive technology behind a modal popup.
		{ name: "its trigger in a live region", live: true },
	])(
		"doesn't move focus behind it to $name when a popover in it hides its own trigger",
		async ({ live }) => {
			await render(DialogPopoverHidesTrigger, { live });
			// Hidden too: behind the open dialog, the trigger outside a live region is aria-hidden.
			const dialogTrigger = page.getByRole("button", { name: "Create", includeHidden: true });
			await userEvent.click(dialogTrigger);
			await userEvent.click(page.getByRole("button", { name: "Template" }));

			await userEvent.click(page.getByRole("button", { name: "Blank" }));

			await expect.element(page.getByRole("button", { name: "Blank" })).not.toBeInTheDocument();
			await settle();
			await expect.element(page.getByRole("dialog")).toBeInTheDocument();
			await expect.element(dialogTrigger).not.toHaveFocus();
		},
	);
});

describe("Dialog.Root with every part", () => {
	it("opens on click, traps focus, and closes on Escape with focus returned", async () => {
		await render(DialogBasic);
		const trigger = page.getByTestId("trigger").element();
		await userEvent.click(trigger);
		const dialog = await page.getByRole("dialog").findElement();
		expect(trigger).toHaveAttribute("aria-expanded", "true");
		expect(trigger.getAttribute("aria-controls")).toBe(dialog.id);
		expect(dialog.getAttribute("aria-labelledby")).toBe(
			page.getByText("Title", { exact: true }).element().id,
		);
		expect(dialog.getAttribute("aria-describedby")).toBe(
			page.getByText("Description", { exact: true }).element().id,
		);
		await vi.waitFor(() => expect(page.getByTestId("input").element()).toHaveFocus());
		await userEvent.tab();
		expect(page.getByTestId("close").element()).toHaveFocus();
		await userEvent.tab();
		await vi.waitFor(() => expect(page.getByTestId("input").element()).toHaveFocus());
		await userEvent.keyboard("{Escape}");
		await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
		await vi.waitFor(() => expect(trigger).toHaveFocus());
	});
});

describe("Dialog.Root with a ScrollArea in its popup", () => {
	it("keeps focus trapped when dialog content contains a non-scrollable scroll area", async () => {
		await render(DialogScrollAreaTrapFocus);

		const popup = page.getByRole("dialog").element();
		const outsideBefore = page.getByTestId("outside-before").element();
		const outsideAfter = page.getByTestId("outside-after").element();

		await vi.waitFor(() => {
			expect(popup.contains(document.activeElement)).toBe(true);
		});

		await userEvent.keyboard("[Tab]");
		expect(popup.contains(document.activeElement)).toBe(true);

		await userEvent.keyboard("[Tab]");
		expect(popup.contains(document.activeElement)).toBe(true);

		await userEvent.keyboard("[ShiftLeft>][Tab][/ShiftLeft]");
		expect(popup.contains(document.activeElement)).toBe(true);

		expect(outsideBefore).not.toHaveFocus();
		expect(outsideAfter).not.toHaveFocus();
	});
});
