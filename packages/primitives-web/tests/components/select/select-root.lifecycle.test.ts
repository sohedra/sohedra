// Select.Root's popup over its closing: `preventUnmountOnClose()` keeping it mounted until the
// `unmount()` action, the `close()` action, a controlled open the app applies itself, a close
// before the popup attached, and what a popup kept mounted still offers.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { nextFrame, settle } from "../../kit/kit-frames.js";
import SelectClosesInEffect from "./fixtures/select-closes-in-effect.svelte";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectOwnedOpen from "./fixtures/select-owned-open.svelte";

type OpenChangeDetails = { preventUnmountOnClose(): void; cancel(): void; reason: string };

const closes = (spy: ReturnType<typeof vi.fn>) => spy.mock.calls.filter(([open]) => !open);
const listbox = () => page.getByRole("listbox");
const trigger = () => page.getByRole("combobox");

/** An `onOpenChange` that keeps the popup mounted after it closes. */
const preventUnmount = (open: boolean, details: OpenChangeDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};

/** Calls one of the fixture's actions, then applies what it queued. */
async function runAction(action: () => void) {
	action();
	await settle();
}

describe("Select.Root", () => {
	describe("unmount()", () => {
		it("completes closing once after the popup already unmounted by itself", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(SelectOwnedOpen, { onOpenChangeComplete });
			expect(onOpenChangeComplete).not.toHaveBeenCalled();

			await userEvent.click(trigger());
			await expect.element(listbox()).toBeVisible();
			await userEvent.keyboard("{Escape}");
			await expect.poll(() => listbox().query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);

			// Calling the action after the automatic unmount must not repeat the completion.
			await runAction(() => screen.component.unmount());
			expect(closes(onOpenChangeComplete)).toHaveLength(1);
		});

		it("unmounts a popup kept mounted after closing, then a later close unmounts by itself", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(SelectOwnedOpen, {
				defaultOpen: true,
				onOpenChangeComplete,
				onOpenChange: preventUnmount,
			});

			await userEvent.click(page.getByRole("option"));
			expect(listbox().query()).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			await runAction(() => screen.component.unmount());
			expect(listbox().query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);

			await screen.rerender({ open: true });
			await expect.element(listbox()).toBeVisible();
			await screen.rerender({ open: false });
			await expect.poll(() => listbox().query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(2);
		});

		it("drops a kept-mounted close's opt-out once a controlled reopen interrupts it", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(SelectOwnedOpen, {
				defaultOpen: true,
				onOpenChangeComplete,
				onOpenChange: preventUnmount,
			});

			await userEvent.click(page.getByRole("option"));
			expect(listbox().query()).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			await screen.rerender({ open: true });
			await screen.rerender({ open: false });

			await expect.poll(() => listbox().query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);
		});

		it("ignores an opt-out on a close the app cancels", async () => {
			let cancel = true;
			await render(SelectOwnedOpen, {
				defaultOpen: true,
				onOpenChange: (open: boolean, details: OpenChangeDetails) => {
					if (!open && cancel) {
						details.preventUnmountOnClose();
						details.cancel();
					}
				},
			});

			await userEvent.click(page.getByRole("option"));
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
			expect(listbox().query()).not.toBe(null);
			cancel = false;
			await userEvent.click(page.getByRole("option"));

			await expect.poll(() => listbox().query()).toBe(null);
		});

		it("keeps the opt-out when the app applies a controlled close", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(SelectOwnedOpen, {
				defaultOpen: true,
				onOpenChangeComplete,
				onOpenChange: preventUnmount,
			});

			await userEvent.click(page.getByRole("option"));
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
			expect(listbox().query()).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

			await runAction(() => screen.component.unmount());
			expect(listbox().query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);
		});

		it("keeps the opt-out when the app applies a controlled close a microtask later", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(SelectOwnedOpen, {
				defaultOpen: true,
				deferUpdate: true,
				onOpenChangeComplete,
				onOpenChange: preventUnmount,
			});

			await userEvent.click(page.getByRole("option"));
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
			expect(listbox().query()).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

			await runAction(() => screen.component.unmount());
			expect(listbox().query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);
		});

		it("is ignored while the popup is open", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(SelectOwnedOpen, { defaultOpen: true, onOpenChangeComplete });
			const popup = listbox().element();

			await runAction(() => screen.component.unmount());

			expect(listbox().element()).toBe(popup);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
		});

		it("unmounts when close() and unmount() are called together", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(SelectOwnedOpen, {
				defaultOpen: true,
				onOpenChangeComplete,
				onOpenChange: preventUnmount,
			});

			await runAction(() => {
				screen.component.close();
				screen.component.unmount();
			});

			expect(listbox().query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);
		});

		it("lets a later close unmount after it was called while open", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(SelectOwnedOpen, { defaultOpen: true, onOpenChangeComplete });

			// A stale exit-animation callback can call `unmount()` after a quick reopen.
			await runAction(() => screen.component.unmount());
			expect(listbox().query()).not.toBe(null);

			await userEvent.keyboard("{Escape}");

			await expect.poll(() => listbox().query()).toBe(null);
			expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
		});

		it("lets a later close unmount after it and a reopen came together", async () => {
			const onOpenChangeComplete = vi.fn();
			let reopenOnComplete = true;
			let optOut = true;
			const holder: { setOpen?: (open: boolean) => void } = {};
			const screen = await render(SelectOwnedOpen, {
				defaultOpen: true,
				onOpenChange: (open: boolean, details: OpenChangeDetails) => {
					if (!open && optOut) {
						details.preventUnmountOnClose();
					}
				},
				onOpenChangeComplete: (open: boolean) => {
					onOpenChangeComplete(open);
					// An exit-animation callback that reopens right after it unmounts.
					if (!open && reopenOnComplete) {
						reopenOnComplete = false;
						holder.setOpen?.(true);
					}
				},
			});
			holder.setOpen = (open) => screen.component.setOpen(open);

			await runAction(() => screen.component.close());
			expect(listbox().query()).not.toBe(null);
			await runAction(() => screen.component.unmount());
			expect(listbox().query()).not.toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);

			optOut = false;
			await userEvent.click(page.getByRole("option"));

			await expect.poll(() => listbox().query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(2);
		});

		it("completes closing once when called twice together", async () => {
			const onOpenChangeComplete = vi.fn();
			const screen = await render(SelectOwnedOpen, {
				defaultOpen: true,
				onOpenChangeComplete,
				onOpenChange: preventUnmount,
			});
			await userEvent.click(page.getByRole("option"));
			expect(listbox().query()).not.toBe(null);

			await runAction(() => {
				screen.component.unmount();
				screen.component.unmount();
			});

			expect(listbox().query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);
		});

		it("unmounts a popup the trigger closed and kept mounted", async () => {
			const screen = await render(SelectDemo, { rootProps: { onOpenChange: preventUnmount } });
			await userEvent.click(trigger());
			await expect.poll(() => listbox().query()).not.toBe(null);
			await userEvent.click(trigger());
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
			expect(listbox().query()).not.toBe(null);

			await nextFrame();
			screen.component.unmount();

			await expect.poll(() => listbox().query()).toBe(null);
		});
	});

	describe("close()", () => {
		it("closes with the imperative reason, so onOpenChange can keep the popup mounted", async () => {
			const reasons: string[] = [];
			const screen = await render(SelectOwnedOpen, {
				defaultOpen: true,
				onOpenChange: (open: boolean, details: OpenChangeDetails) => {
					reasons.push(details.reason);
					preventUnmount(open, details);
				},
			});

			await runAction(() => screen.component.close());
			expect(reasons).toEqual([REASONS.imperativeAction]);
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
			expect(listbox().query()).not.toBe(null);

			await runAction(() => screen.component.unmount());
			expect(listbox().query()).toBe(null);
		});

		it("calls no onOpenChange while the popup is closed", async () => {
			const onOpenChange = vi.fn();
			const screen = await render(SelectOwnedOpen, { onOpenChange });

			await runAction(() => screen.component.close());

			expect(onOpenChange).not.toHaveBeenCalled();
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
		});
	});

	describe("closed by the app before the popup attached", () => {
		/** Whether the listbox, mounted or not, is left closing. */
		const leftClosing = () =>
			page
				.getByRole("listbox", { includeHidden: true })
				.query()
				?.hasAttribute("data-ending-style") ?? false;

		it("finishes closing when an effect closes it on mount", async () => {
			const onOpenChangeComplete = vi.fn();
			await render(SelectClosesInEffect, { open: true, onOpenChangeComplete });

			await expect.poll(() => onOpenChangeComplete.mock.lastCall).toEqual([false]);
			expect(leftClosing()).toBe(false);
		});

		it("finishes closing when an effect closes it right after a press opens it", async () => {
			const onOpenChangeComplete = vi.fn();
			await render(SelectClosesInEffect, { onOpenChangeComplete });

			await userEvent.click(trigger());

			await expect.poll(() => onOpenChangeComplete.mock.lastCall).toEqual([false]);
			// The press mounts the list while closed so its items can register; it isn't left closing.
			expect(leftClosing()).toBe(false);
		});
	});

	describe("when the popup closes and stays mounted", () => {
		it("leaves no option in the tab order once Tab moves focus out", async () => {
			await render(SelectDemo, {
				rootProps: { defaultValue: "1", modal: false, onOpenChange: preventUnmount },
				items: [
					{ value: "1", label: "1" },
					{ value: "2", label: "2" },
				],
			});
			await userEvent.click(trigger());
			const option = page.getByRole("option", { name: "1" });
			await expect.element(option).toHaveFocus();
			await expect.element(option).toHaveAttribute("tabindex", "0");

			await userEvent.tab();

			await expect.element(page.getByRole("button", { name: "Outside" })).toHaveFocus();
			await expect.element(page.getByTestId("popup")).not.toHaveAttribute("data-open");
			await expect.element(option).toHaveAttribute("tabindex", "-1");
		});
	});
});
