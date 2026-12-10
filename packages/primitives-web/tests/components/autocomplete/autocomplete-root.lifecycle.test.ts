// Autocomplete.Root (lifecycle): exposes the orientation attribute rendered by Separator;
// automatically unmounts with an actions ref and completes closing once; keeps the popup mounted
// until the unmount action completes closing; clears the opt-out when a controlled reopen…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import {
	Autocomplete,
	AutocompleteSeparatorDataAttributes,
} from "#lib/components/autocomplete/index.js";

import { settle } from "../../kit/kit-frames.js";
import AutocompleteLifecycleAutocomplete from "./fixtures/autocomplete-lifecycle-autocomplete.svelte";

type Actions = { close(): void; unmount(): void; setOpen(open: boolean): void };

const closes = (spy: ReturnType<typeof vi.fn>) => spy.mock.calls.filter(([open]) => !open);

describe("Autocomplete.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("exposes the orientation attribute rendered by Separator", async () => {
		await render(Autocomplete.Separator, { orientation: "vertical" });
		const separator = page.getByRole("presentation").element();
		expect(separator).toHaveAttribute(AutocompleteSeparatorDataAttributes.orientation, "vertical");
	});

	describe("manual unmount lifecycle", () => {
		it("automatically unmounts with an actions ref and completes closing once", async () => {
			const onOpenChangeComplete = vi.fn();
			const view = await render(AutocompleteLifecycleAutocomplete, { onOpenChangeComplete });
			const actions = view.component;

			expect(onOpenChangeComplete).not.toHaveBeenCalled();
			await userEvent.click(page.getByRole("combobox").element());
			await vi.waitFor(() => page.getByRole("listbox").element());
			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
			expect(closes(onOpenChangeComplete)).toHaveLength(1);

			// Calling the action after the automatic unmount must not repeat the completion.
			actions.unmount();
			await settle();
			expect(closes(onOpenChangeComplete)).toHaveLength(1);
		});

		it("keeps the popup mounted until the unmount action completes closing", async () => {
			const onOpenChangeComplete = vi.fn();
			const view = await render(AutocompleteLifecycleAutocomplete, {
				defaultOpen: true,
				onOpenChangeComplete,
				onOpenChange: (open: boolean, details: { preventUnmountOnClose(): void }) => {
					if (!open) {
						details.preventUnmountOnClose();
					}
				},
			});
			const actions = view.component;

			await userEvent.click(page.getByRole("option").element());
			expect(page.getByRole("listbox").query()).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			actions.unmount();
			await settle();
			expect(page.getByRole("listbox").query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);

			await view.rerender({ open: true });
			await vi.waitFor(() => page.getByRole("listbox").element());
			await view.rerender({ open: false });
			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
			expect(closes(onOpenChangeComplete)).toHaveLength(2);
		});

		it("clears the opt-out when a controlled reopen interrupts a pending unmount", async () => {
			const onOpenChangeComplete = vi.fn();
			const view = await render(AutocompleteLifecycleAutocomplete, {
				defaultOpen: true,
				onOpenChangeComplete,
				onOpenChange: (open: boolean, details: { preventUnmountOnClose(): void }) => {
					if (!open) {
						details.preventUnmountOnClose();
					}
				},
			});

			await userEvent.click(page.getByRole("option").element());
			expect(page.getByRole("listbox").query()).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			await view.rerender({ open: true });
			await view.rerender({ open: false });
			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
			expect(closes(onOpenChangeComplete)).toHaveLength(1);
		});

		it("ignores an opt-out on a canceled close", async () => {
			let cancel = true;
			await render(AutocompleteLifecycleAutocomplete, {
				defaultOpen: true,
				onOpenChange: (
					open: boolean,
					details: { preventUnmountOnClose(): void; cancel(): void },
				) => {
					if (!open && cancel) {
						details.preventUnmountOnClose();
						details.cancel();
					}
				},
			});

			await userEvent.click(page.getByRole("option").element());
			expect(page.getByRole("combobox").element()).toHaveAttribute("aria-expanded", "true");
			expect(page.getByRole("listbox").query()).not.toBe(null);
			cancel = false;
			await userEvent.click(page.getByRole("option").element());
			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
		});

		it("keeps the opt-out when a controlled close is applied in a transition", async () => {
			const onOpenChangeComplete = vi.fn();
			const view = await render(AutocompleteLifecycleAutocomplete, {
				defaultOpen: true,
				onOpenChangeComplete,
				onOpenChange: (open: boolean, details: { preventUnmountOnClose(): void }) => {
					if (!open) {
						details.preventUnmountOnClose();
					}
				},
			});
			const actions = view.component;

			await userEvent.click(page.getByRole("option").element());
			await vi.waitFor(() =>
				expect(page.getByRole("combobox").element()).toHaveAttribute("aria-expanded", "false"),
			);
			expect(page.getByRole("listbox").query()).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

			actions.unmount();
			await settle();
			expect(page.getByRole("listbox").query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);
		});

		it("closes through the `close` action so `onOpenChange` can opt out", async () => {
			const reasons: string[] = [];
			const view = await render(AutocompleteLifecycleAutocomplete, {
				defaultOpen: true,
				onOpenChange: (
					open: boolean,
					details: { reason: string; preventUnmountOnClose(): void },
				) => {
					reasons.push(details.reason);
					if (!open) {
						details.preventUnmountOnClose();
					}
				},
			});
			const actions = view.component;

			actions.close();
			await settle();
			expect(reasons).toEqual([REASONS.imperativeAction]);
			expect(page.getByRole("combobox").element()).toHaveAttribute("aria-expanded", "false");
			expect(page.getByRole("listbox").query()).not.toBe(null);

			actions.unmount();
			await settle();
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("ignores `unmount` while the popup is open", async () => {
			const onOpenChangeComplete = vi.fn();
			const view = await render(AutocompleteLifecycleAutocomplete, {
				defaultOpen: true,
				onOpenChangeComplete,
			});
			const actions = view.component;
			const popup = page.getByRole("listbox").element();

			actions.unmount();
			await settle();

			expect(page.getByRole("listbox").element()).toBe(popup);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			expect(page.getByRole("combobox").element()).toHaveAttribute("aria-expanded", "true");
		});

		it("unmounts when `close` and `unmount` are called in one batch", async () => {
			const onOpenChangeComplete = vi.fn();
			const view = await render(AutocompleteLifecycleAutocomplete, {
				defaultOpen: true,
				onOpenChangeComplete,
				onOpenChange: (open: boolean, details: { preventUnmountOnClose(): void }) => {
					if (!open) {
						details.preventUnmountOnClose();
					}
				},
			});
			const actions = view.component;

			actions.close();
			actions.unmount();
			await settle();

			expect(page.getByRole("listbox").query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);
		});

		it("still unmounts on a later close after `unmount` was called while open", async () => {
			const onOpenChangeComplete = vi.fn();
			const view = await render(AutocompleteLifecycleAutocomplete, {
				defaultOpen: true,
				onOpenChangeComplete,
			});
			const actions = view.component;

			// A stale exit-animation callback can call `await view.unmount()` after a quick reopen.
			actions.unmount();
			await settle();
			expect(page.getByRole("listbox").query()).not.toBe(null);

			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
			expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
		});

		it("still unmounts on a later close after `unmount` and a reopen in one batch", async () => {
			const onOpenChangeComplete = vi.fn();
			let reopenOnComplete = true;
			let optOut = true;
			const holder: { actions?: Actions } = {};
			const view = await render(AutocompleteLifecycleAutocomplete, {
				defaultOpen: true,
				onOpenChange: (open: boolean, details: { preventUnmountOnClose(): void }) => {
					if (!open && optOut) {
						details.preventUnmountOnClose();
					}
				},
				onOpenChangeComplete: (open: boolean) => {
					onOpenChangeComplete(open);
					// An exit-animation callback that reopens right after it unmounts.
					if (!open && reopenOnComplete) {
						reopenOnComplete = false;
						holder.actions?.setOpen(true);
					}
				},
			});
			const actions = view.component;
			holder.actions = actions;

			actions.close();
			await settle();
			expect(page.getByRole("listbox").query()).not.toBe(null);

			actions.unmount();
			await settle();
			expect(page.getByRole("listbox").query()).not.toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);

			optOut = false;
			await userEvent.click(page.getByRole("option").element());
			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
			expect(closes(onOpenChangeComplete)).toHaveLength(2);
		});

		it("does not call `onOpenChange` when the `close` action is called while closed", async () => {
			const onOpenChange = vi.fn();
			const view = await render(AutocompleteLifecycleAutocomplete, { onOpenChange });
			const actions = view.component;

			actions.close();
			await settle();
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(page.getByRole("combobox").element()).toHaveAttribute("aria-expanded", "false");
		});

		it("completes closing once when `unmount` is called twice in one batch", async () => {
			const onOpenChangeComplete = vi.fn();
			const view = await render(AutocompleteLifecycleAutocomplete, {
				defaultOpen: true,
				onOpenChangeComplete,
				onOpenChange: (open: boolean, details: { preventUnmountOnClose(): void }) => {
					if (!open) {
						details.preventUnmountOnClose();
					}
				},
			});
			const actions = view.component;

			await userEvent.click(page.getByRole("option").element());
			expect(page.getByRole("listbox").query()).not.toBe(null);

			actions.unmount();
			actions.unmount();
			await settle();
			expect(page.getByRole("listbox").query()).toBe(null);
			expect(closes(onOpenChangeComplete)).toHaveLength(1);
		});
	});
});
