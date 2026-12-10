// Dialogs and popups nested in each other: the count of open dialogs nested in a popup, the
// `nested` flag of each popup in a tree, and which of them an outside press, a press inside or
// Escape closes.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle, nextFrame } from "../../kit/kit-frames.js";
import { liftPopups } from "../../kit/kit-style.js";
import DialogNestedDialogInPopover from "./fixtures/dialog-nested-dialog-in-popover.svelte";
import DialogNestedFlags from "./fixtures/dialog-nested-flags.svelte";
import DialogNestedPopoverInDialog from "./fixtures/dialog-nested-popover-in-dialog.svelte";
import DialogPopupNestedCount from "./fixtures/dialog-popup-nested-count.svelte";
import DialogSelectInDialog from "./fixtures/dialog-select-in-dialog.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

const nestedDialogs = (testId: string) =>
	getComputedStyle(page.getByTestId(testId).element()).getPropertyValue("--nested-dialogs");

describe("Dialog.Popup", () => {
	describe("nested dialog count", () => {
		it("provides the number of open nested dialogs as a CSS variable", async () => {
			await render(DialogPopupNestedCount, { variant: "three" });

			await userEvent.click(page.getByRole("button", { name: "Trigger 0", exact: true }).element());

			await vi.waitFor(() => {
				expect(page.getByTestId("popup0").element()).not.toBe(null);
			});

			expect(nestedDialogs("popup0")).toBe("0");

			await userEvent.click(page.getByRole("button", { name: "Trigger 1", exact: true }).element());

			await vi.waitFor(() => {
				expect(page.getByTestId("popup1").element()).not.toBe(null);
			});

			expect(nestedDialogs("popup0")).toBe("1");

			await userEvent.click(page.getByRole("button", { name: "Trigger 2", exact: true }).element());

			await vi.waitFor(() => {
				expect(page.getByTestId("popup2").element()).not.toBe(null);
			});

			expect(nestedDialogs("popup0")).toBe("2");

			await userEvent.click(page.getByRole("button", { name: "Close 2", exact: true }).element());

			expect(nestedDialogs("popup0")).toBe("1");

			await userEvent.click(page.getByRole("button", { name: "Close 1", exact: true }).element());

			expect(nestedDialogs("popup0")).toBe("0");
		});

		it("decrements the count when an open nested dialog is unmounted", async () => {
			await render(DialogPopupNestedCount, { variant: "unmount-open" });

			await userEvent.click(page.getByRole("button", { name: "Trigger 0", exact: true }).element());

			await vi.waitFor(() => {
				expect(page.getByTestId("popup0").element()).not.toBe(null);
			});

			expect(nestedDialogs("popup0")).toBe("0");

			await userEvent.click(page.getByRole("button", { name: "Trigger 1", exact: true }).element());

			await vi.waitFor(() => {
				expect(page.getByTestId("popup1").element()).not.toBe(null);
			});

			expect(nestedDialogs("popup0")).toBe("1");

			// The app removes the nested dialog: its button is behind the modal backdrop, so a script
			// clicks it.
			(
				page
					.getByRole("button", { name: "toggle", exact: true, includeHidden: true })
					.element() as HTMLElement
			).click();
			await settle();

			expect(nestedDialogs("popup0")).toBe("0");
		});

		it("does not change the count when a closed nested dialog is unmounted", async () => {
			await render(DialogPopupNestedCount, { variant: "unmount-closed" });

			await userEvent.click(page.getByRole("button", { name: "Trigger 0", exact: true }).element());

			await vi.waitFor(() => {
				expect(page.getByTestId("popup0").element()).not.toBe(null);
			});

			expect(nestedDialogs("popup0")).toBe("0");

			await userEvent.click(page.getByRole("button", { name: "toggle", exact: true }).element());

			expect(nestedDialogs("popup0")).toBe("0");
		});

		it("adds up two sibling nested dialogs open at once, and keeps the one still open", async () => {
			const screen = await render(DialogPopupNestedCount, { variant: "siblings" });
			const parent = page.getByTestId("popup0");
			await expect.element(parent).not.toHaveAttribute("data-nested-dialog-open");

			await screen.rerender({ variant: "siblings", openA: true, openB: true });
			await expect.element(page.getByTestId("popupB")).toBeInTheDocument();
			await vi.waitFor(() => expect(nestedDialogs("popup0")).toBe("2"));
			await expect.element(parent).toHaveAttribute("data-nested-dialog-open");

			await screen.rerender({ variant: "siblings", openA: false, openB: true });
			await expect.element(page.getByTestId("popupA")).not.toBeInTheDocument();
			expect(nestedDialogs("popup0")).toBe("1");
			await expect.element(parent).toHaveAttribute("data-nested-dialog-open");

			await screen.rerender({ variant: "siblings", openA: false, openB: false });
			await expect.element(page.getByTestId("popupB")).not.toBeInTheDocument();
			expect(nestedDialogs("popup0")).toBe("0");
			await expect.element(parent).not.toHaveAttribute("data-nested-dialog-open");
		});

		it("increments for nested alert dialog and decrements on close (cross-type)", async () => {
			await render(DialogPopupNestedCount, { variant: "alert" });

			await userEvent.click(
				page.getByRole("button", { name: "Open Dialog", exact: true }).element(),
			);
			await vi.waitFor(() => expect(page.getByTestId("parent-dialog").element()).not.toBe(null));

			const parent = page.getByTestId("parent-dialog").element();
			expect(getComputedStyle(parent).getPropertyValue("--nested-dialogs")).toBe("0");

			await userEvent.click(
				page.getByRole("button", { name: "Open Alert", exact: true }).element(),
			);
			await vi.waitFor(() => expect(page.getByTestId("nested-alert").element()).not.toBe(null));
			await vi.waitFor(() => {
				expect(getComputedStyle(parent).getPropertyValue("--nested-dialogs")).toBe("1");
			});

			await userEvent.click(
				page.getByRole("button", { name: "Close Alert", exact: true }).element(),
			);
			await vi.waitFor(() => {
				expect(getComputedStyle(parent).getPropertyValue("--nested-dialogs")).toBe("0");
			});
		});
	});
});

describe("nested flag", () => {
	it.each([
		["dialog", false],
		["dialog > dialog", false],
		["dialog > popover", false],
		["dialog > popover > popover", true],
		["popover", false],
		["popover > dialog", true],
		["popover > dialog > dialog", true],
		["popover > dialog > popover", true],
	])("%s: %s", async (id, nested) => {
		await render(DialogNestedFlags);
		const probe = await vi.waitFor(() => page.getByTestId(id).element());
		expect(probe.getAttribute("data-nested")).toBe(String(nested));
	});
});

describe("Dialog.Root", () => {
	describe("nested popups", () => {
		describe.each([{ modal: true }, { modal: false }, { modal: "trap-focus" as const }])(
			"modal: $modal",
			({ modal }) => {
				async function openBoth() {
					const result = await render(DialogNestedPopoverInDialog, { modal });
					await userEvent.click(page.getByRole("button", { name: "Open", exact: true }).element());
					await vi.waitFor(() => expect(page.getByTestId("dialog-popup").query()).not.toBe(null));
					await userEvent.click(
						page.getByRole("button", { name: "Open popover", exact: true }).element(),
					);
					await vi.waitFor(() => expect(page.getByTestId("popover-popup").query()).not.toBe(null));
					return result;
				}

				it("should not dismiss the dialog when dismissing outside a nested modal popover", async () => {
					await openBoth();

					const popoverInternalBackdrop = page.getByTestId("popover-positioner").element()
						.previousElementSibling as HTMLElement;
					await userEvent.click(popoverInternalBackdrop);

					await vi.waitFor(() => expect(page.getByTestId("popover-popup").query()).toBe(null));
					await nextFrame();
					expect(page.getByTestId("dialog-popup").query()).not.toBe(null);
				});

				it("keeps the dialog open on a press inside the nested popover", async () => {
					await openBoth();

					await userEvent.click(
						page.getByRole("button", { name: "Inside popover", exact: true }).element(),
					);

					await nextFrame();
					expect(page.getByTestId("popover-popup").query()).not.toBe(null);
					expect(page.getByTestId("dialog-popup").query()).not.toBe(null);
				});

				it("closes only the nested popover on Escape", async () => {
					await openBoth();

					await userEvent.keyboard("[Escape]");

					await vi.waitFor(() => expect(page.getByTestId("popover-popup").query()).toBe(null));
					await nextFrame();
					expect(page.getByTestId("dialog-popup").query()).not.toBe(null);
				});
			},
		);

		describe("a dialog nested in a popover", () => {
			async function openBoth(viewport: boolean, props: Record<string, unknown> = {}) {
				const result = await render(DialogNestedDialogInPopover, { viewport, ...props });
				await userEvent.click(
					page.getByRole("button", { name: "Open popover", exact: true }).element(),
				);
				await vi.waitFor(() => expect(page.getByTestId("popover-popup").query()).not.toBe(null));
				await userEvent.click(
					page.getByRole("button", { name: "Open dialog", exact: true }).element(),
				);
				await vi.waitFor(() => expect(page.getByTestId("dialog-popup").query()).not.toBe(null));
				return result;
			}

			it("should not close the parent popover when Escape is pressed in the dialog", async () => {
				await openBoth(false);

				await userEvent.keyboard("[Escape]");

				await vi.waitFor(() => expect(page.getByTestId("dialog-popup").query()).toBe(null));
				await nextFrame();
				expect(page.getByTestId("popover-popup").query()).not.toBe(null);
			});

			it("keeps the popover open when an Escape on the page closes the dialog after a backdrop press", async () => {
				const onPopoverOpenChange = vi.fn();
				await openBoth(false, { disablePointerDismissal: true, onPopoverOpenChange });
				onPopoverOpenChange.mockClear();

				// The dialog stays open, but the press moves focus to the page.
				await userEvent.click(page.getByTestId("dialog-backdrop").element());
				expect(document.activeElement).toBe(document.body);
				expect(page.getByTestId("dialog-popup").query()).not.toBe(null);

				await userEvent.keyboard("[Escape]");

				await vi.waitFor(() => expect(page.getByTestId("dialog-popup").query()).toBe(null));
				await nextFrame();
				expect(page.getByTestId("popover-popup").query()).not.toBe(null);
				expect(onPopoverOpenChange).not.toHaveBeenCalled();
			});

			it("closes only the dialog when its Backdrop is pressed", async () => {
				await openBoth(false);

				await userEvent.click(page.getByTestId("dialog-backdrop").element());

				await vi.waitFor(() => expect(page.getByTestId("dialog-popup").query()).toBe(null));
				await nextFrame();
				expect(page.getByTestId("popover-popup").query()).not.toBe(null);
			});

			it("closes only the dialog when its Viewport is pressed outside the popup", async () => {
				await openBoth(true);

				// A press on the Viewport away from the popup in its top-left corner.
				await userEvent.click(page.getByTestId("dialog-viewport"), {
					position: { x: 400, y: 400 },
				});

				await vi.waitFor(() => expect(page.getByTestId("dialog-popup").query()).toBe(null));
				await nextFrame();
				expect(page.getByTestId("popover-popup").query()).not.toBe(null);
			});
		});
	});
});

describe("Dialog.Root with a Select inside", () => {
	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
		{ name: "multiple detached triggers", variant: "multiple" as const },
	])("when using $name", ({ variant }) => {
		describe("nested popups", () => {
			it("should not dismiss the dialog when dismissing outside a nested select popup", async () => {
				await render(DialogSelectInDialog, { variant });

				const dialogTrigger = page.getByRole("button", { name: "Open", exact: true }).element();
				await userEvent.click(dialogTrigger);

				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).not.toBe(null);
				});

				const selectTrigger = page.getByTestId("select-trigger").element();

				await userEvent.click(selectTrigger);

				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).not.toBe(null);
				});

				const selectPositioner = page.getByTestId("select-positioner").element();
				const selectInternalBackdrop = selectPositioner.previousElementSibling as HTMLElement;

				await userEvent.click(selectInternalBackdrop);

				await vi.waitFor(() => {
					expect(page.getByRole("listbox").query()).toBe(null);
				});
				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).not.toBe(null);
				});

				const dialogPopup = page.getByTestId("dialog-popup").element();
				const dialogInternalBackdrop = dialogPopup.previousElementSibling
					?.previousElementSibling as HTMLElement;

				await userEvent.click(dialogInternalBackdrop);

				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).toBe(null);
				});
			});
		});
	});
});
