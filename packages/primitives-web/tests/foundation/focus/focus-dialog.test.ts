// The focus manager through a Dialog: the initial focus in a radio group, where focus returns
// (also from a removed reference), focus leaving a non-modal popup, and the page hidden behind a
// modal one.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, nextTask, settle } from "../../kit/kit-frames.js";
import AriaHiddenDialog from "./fixtures/focus-aria-hidden-dialog.svelte";
import FfmDialog from "./fixtures/focus-dialog.svelte";
import RemovedReference from "./fixtures/focus-removed-reference.svelte";

async function waitFrames(count: number) {
	for (let index = 0; index < count; index += 1) {
		await nextFrame();
	}
}

describe("FocusManager", () => {
	describe("prop: initialFocus", () => {
		it("default behavior focuses the checked radio in a named group", async () => {
			await render(FfmDialog, { content: "radios" });

			dispatch(page.getByTestId("reference").element(), "click");
			await settle();

			await vi.waitFor(() => {
				expect(page.getByTestId("radio-two").element()).toHaveFocus();
			});
		});

		// Svelte applies `autofocus` in a microtask after the open: focus is inside by then, so the
		// initial focus leaves it.
		it("respects autoFocus", async () => {
			await render(FfmDialog, { content: "autofocus" });

			dispatch(page.getByTestId("reference").element(), "click");
			await settle();
			// Initial focus lands on a frame (the original's stub runs it at once): check after it.
			await waitFrames(2);

			expect(page.getByTestId("input").element()).toHaveFocus();
		});
	});

	describe("prop: returnFocus", () => {
		it("when true", async () => {
			const screen = await render(FfmDialog);

			page.getByTestId("reference").element().focus();
			dispatch(page.getByTestId("reference").element(), "click");
			await settle();

			await vi.waitFor(() => {
				expect(page.getByTestId("one").element()).toHaveFocus();
			});

			page.getByTestId("two").element().focus();
			await settle();

			await screen.rerender({ popupProps: { finalFocus: false } });

			expect(page.getByTestId("two").element()).toHaveFocus();

			dispatch(page.getByTestId("three").element(), "click");
			await settle();
			expect(page.getByTestId("reference").element()).not.toHaveFocus();
		});

		it("return to the first focusable descendent of the reference, if the reference is not focusable", async () => {
			const reference = document.createElement("div");
			reference.setAttribute("data-testid", "non-focusable-reference");
			const openDialog = document.createElement("button");
			openDialog.setAttribute("data-testid", "open-dialog");
			reference.append(openDialog);
			document.body.append(reference);

			try {
				await render(FfmDialog, { popupProps: { finalFocus: reference } });

				page.getByTestId("reference").element().focus();
				await userEvent.keyboard("{Enter}");

				expect(page.getByTestId("three").element()).toBeInTheDocument();

				await userEvent.keyboard("{Escape}");

				await vi.waitFor(() => {
					expect(page.getByTestId("three").query()).not.toBeInTheDocument();
				});

				await vi.waitFor(() => {
					expect(page.getByTestId("open-dialog").element()).toHaveFocus();
				});
			} finally {
				reference.remove();
			}
		});

		it("preserves tabbable context next to reference element if removed (modal)", async () => {
			await render(RemovedReference);

			dispatch(page.getByTestId("reference").element(), "click");
			await settle();

			dispatch(page.getByTestId("remove").element(), "click");
			await settle();

			await userEvent.tab();

			expect(page.getByTestId("fallback").element()).toHaveFocus();
		});

		it("preserves tabbable context next to reference element if removed (non-modal)", async () => {
			await render(RemovedReference, { modal: false });

			dispatch(page.getByTestId("reference").element(), "click");
			await settle();

			dispatch(page.getByTestId("remove").element(), "click");
			await settle();

			await userEvent.tab();

			expect(page.getByTestId("fallback").element()).toHaveFocus();
		});
	});

	describe("prop: modal", () => {
		it("closeOnFocusOut: false keeps a non-modal element open when focus leaves", async () => {
			await render(FfmDialog, {
				rootProps: { modal: false, disablePointerDismissal: true },
			});

			dispatch(page.getByTestId("reference").element(), "click");
			await settle();

			expect(page.getByTestId("floating").element()).toBeInTheDocument();
			await vi.waitFor(() => {
				expect(page.getByTestId("one").element()).toHaveFocus();
			});

			await userEvent.tab();
			expect(page.getByTestId("two").element()).toHaveFocus();

			await userEvent.tab();
			expect(page.getByTestId("three").element()).toHaveFocus();

			// Move focus out of the floating element entirely.
			await userEvent.tab();

			// Wait for the (potential) setTimeout that wraps onOpenChange(false).
			await nextTask();
			await settle();

			// With `closeOnFocusOut={false}`, focus leaving the floating element does not close it.
			expect(page.getByTestId("floating").element()).toBeInTheDocument();
			expect(page.getByTestId("last").element()).toHaveFocus();
		});

		it("fallback to floating element when it has no tabbable content", async () => {
			await render(FfmDialog, {
				content: "empty",
				rootProps: { defaultOpen: true },
			});
			await settle();

			await vi.waitFor(() => {
				expect(page.getByTestId("floating").element()).toHaveFocus();
			});
			await userEvent.tab();
			expect(page.getByTestId("floating").element()).toHaveFocus();
			await userEvent.tab({ shift: true });
			expect(page.getByTestId("floating").element()).toHaveFocus();
		});

		it("true - applies aria-hidden to outside nodes", async () => {
			await render(AriaHiddenDialog);

			dispatch(page.getByTestId("reference").element(), "click");
			await settle();

			expect(page.getByTestId("reference").element()).toHaveAttribute("aria-hidden", "true");
			expect(page.getByTestId("floating").element()).not.toHaveAttribute("aria-hidden");
			expect(page.getByTestId("aria-live").element()).not.toHaveAttribute("aria-hidden");
			expect(page.getByTestId("btn-1").element()).toHaveAttribute("aria-hidden", "true");
			expect(page.getByTestId("btn-2").element()).toHaveAttribute("aria-hidden", "true");

			dispatch(page.getByTestId("reference").element(), "click");

			expect(page.getByTestId("reference").element()).not.toHaveAttribute("aria-hidden");
			expect(page.getByTestId("aria-live").element()).not.toHaveAttribute("aria-hidden");
			expect(page.getByTestId("btn-1").element()).not.toHaveAttribute("aria-hidden");
			expect(page.getByTestId("btn-2").element()).not.toHaveAttribute("aria-hidden");
		});
	});
});
