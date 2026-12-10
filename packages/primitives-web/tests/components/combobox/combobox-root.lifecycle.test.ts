// Combobox.Root (lifecycle): allows an attempted open to be canceled; handles closing after a
// changed query is cleared; clears a multiple inline query on close; exposes an unmount action that
// is ignored while open; automatically…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { createOwner } from "../../kit/kit-owner.svelte.js";
import { animateClosing } from "../../kit/kit-style.js";
import ComboboxClosesInEffect from "./fixtures/combobox-closes-in-effect.svelte";
import ComboboxDefaultOpen from "./fixtures/combobox-default-open.svelte";
import ComboboxLifecycleCombobox from "./fixtures/combobox-lifecycle-combobox.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

type Actions = { close(): void; unmount(): void; setOpen(open: boolean): void };

const closes = (spy: ReturnType<typeof vi.fn>) => spy.mock.calls.filter(([open]) => !open);

const single = [{ value: "a", text: "a" }];

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("coverage edge cases", () => {
		it("allows an attempted open to be canceled", async () => {
			const onOpenChange = vi.fn((_open: boolean, details: { cancel(): void }) => {
				details.cancel();
			});
			await render(ComboboxTree, { rendered: [], rootProps: { onOpenChange } });

			await userEvent.click(page.getByRole("combobox").element());

			expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("handles closing after a changed query is cleared", async () => {
			await render(ComboboxTree, {
				items: ["apple"],
				rootProps: { defaultOpen: true },
			});

			const input = page.getByRole("combobox").element();
			await userEvent.type(input, "a");
			await userEvent.clear(input);
			await userEvent.keyboard("{Escape}");

			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("clears a multiple inline query on close", async () => {
			await render(ComboboxTree, {
				items: ["apple"],
				bareList: true,
				withTrigger: true,
				rootProps: { multiple: true, inline: true, open: true },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "a");
			dispatch(page.getByTestId("trigger").element(), "click");

			expect(input).toHaveValue("");
		});

		it("exposes an unmount action that is ignored while open", async () => {
			const onOpenChangeComplete = vi.fn();
			const view = await render(ComboboxTree, {
				withPortal: false,
				rootProps: { defaultOpen: true, onOpenChangeComplete },
			});
			const actions = view.component.actions();

			actions.unmount();
			await settle();

			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			expect(page.getByRole("combobox").element()).toHaveAttribute("aria-expanded", "true");
		});
	});

	describe("manual unmount lifecycle", () => {
		it("automatically unmounts with an actions ref and completes closing once", async () => {
			const onOpenChangeComplete = vi.fn();
			const view = await render(ComboboxLifecycleCombobox, { onOpenChangeComplete });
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
			const view = await render(ComboboxLifecycleCombobox, {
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
			const view = await render(ComboboxLifecycleCombobox, {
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
			await render(ComboboxLifecycleCombobox, {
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
			const view = await render(ComboboxLifecycleCombobox, {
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
			const view = await render(ComboboxLifecycleCombobox, {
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
			const view = await render(ComboboxLifecycleCombobox, {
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
			const view = await render(ComboboxLifecycleCombobox, {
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
			const view = await render(ComboboxLifecycleCombobox, {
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
			const view = await render(ComboboxLifecycleCombobox, {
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
			const view = await render(ComboboxLifecycleCombobox, { onOpenChange });
			const actions = view.component;

			actions.close();
			await settle();
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(page.getByRole("combobox").element()).toHaveAttribute("aria-expanded", "false");
		});

		it("completes closing once when `unmount` is called twice in one batch", async () => {
			const onOpenChangeComplete = vi.fn();
			const view = await render(ComboboxLifecycleCombobox, {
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

	describe("prop: open", () => {
		it("controls the open state", async () => {
			const view = await render(ComboboxTree, {
				rendered: single,
				withTrigger: true,
				rootProps: { open: false },
			});

			const input = page.getByRole("combobox").element();

			await userEvent.click(input);
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});

			await view.rerender({ rootProps: { open: true } });
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").element()).not.toBe(null);
			});

			await userEvent.click(document.body);
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").element()).not.toBe(null);
			});
		});

		const items = ["Apple", "Apricot", "Banana", "Grape", "Orange"];

		it("keeps filtering responsive after selection when inline and open is controlled", async () => {
			await render(ComboboxTree, {
				items,
				bareList: true,
				rootProps: { open: true, inline: true },
			});

			const input = page.getByTestId("input").element();

			await userEvent.type(input, "ap");

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "Banana" }).query()).toBe(null);
			});

			await userEvent.click(page.getByRole("option", { name: "Apple" }).element());

			await userEvent.clear(input);
			await userEvent.type(input, "ba");

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "Banana" }).element()).not.toBe(null);
			});
		});

		it("releases filtering when a controlled popup ignores a close request", async () => {
			const onOpenChange = vi.fn();

			await render(ComboboxTree, {
				items,
				inputInside: true,
				withTrigger: true,
				rootProps: { open: true, onOpenChange },
			});

			const input = page.getByTestId("input").element();

			await userEvent.type(input, "ap");

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "Banana" }).query()).toBe(null);
			});

			await userEvent.click(page.getByRole("option", { name: "Apple" }).element());

			expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
			expect(page.getByRole("dialog").element()).not.toBe(null);

			await userEvent.clear(input);
			await userEvent.type(input, "ba");

			expect(input).toHaveValue("ba");
			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "Banana" }).element()).not.toBe(null);
			});
			expect(page.getByRole("option", { name: "Apple" }).query()).toBe(null);
		});

		it("keeps filtered content stable when a controlled close is deferred", async () => {
			animateClosing(".animation-test-popup", "10s");
			let closeTimeout: ReturnType<typeof setTimeout> | undefined;
			onTestFinished(() => clearTimeout(closeTimeout));

			const owner = createOwner({
				open: true,
				onOpenChange: (nextOpen: boolean) => {
					if (!nextOpen) {
						clearTimeout(closeTimeout);
						closeTimeout = setTimeout(() => {
							owner.open = false;
						}, 50);
					}
				},
			});

			await render(ComboboxTree, {
				items: ["Apple", "Apricot", "Banana"],
				popupProps: { class: "animation-test-popup" },
				rootProps: owner,
			});
			await userEvent.type(page.getByTestId("input").element(), "ap");
			await userEvent.click(page.getByRole("option", { name: "Apple" }).element());

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			expect(page.getByTestId("input").element()).toHaveValue("Apple");
			expect(page.getByRole("option", { name: "Apple" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "Apricot" }).element()).not.toBe(null);
		});
	});

	describe("prop: onOpenChange", () => {
		it("fires when opening and closing", async () => {
			const onOpenChange = vi.fn();

			await render(ComboboxTree, {
				rendered: single,
				withTrigger: true,
				rootProps: { onOpenChange },
			});

			const input = page.getByRole("combobox").element();

			await userEvent.click(input);
			await vi.waitFor(() => {
				expect(onOpenChange.mock.calls.length).toBeGreaterThan(0);
			});
			expect(onOpenChange.mock.lastCall?.[0]).toBe(true);

			// Close by clicking outside
			await userEvent.click(document.body);
			await vi.waitFor(() => {
				expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
			});
		});

		// The store's own open-change events are counted in core (combobox-store.svelte.test.ts).
		it("ignores a request to open an open popup before anything is notified", async () => {
			const onOpenChange = vi.fn();
			await render(ComboboxTree, {
				rendered: [
					{ value: "apple", text: "apple" },
					{ value: "apricot", text: "apricot" },
				],
				rootProps: { onOpenChange },
			});
			const input = page.getByRole("combobox");
			(input.element() as HTMLElement).focus();

			await userEvent.keyboard("a");
			await expect.element(page.getByRole("listbox")).toBeInTheDocument();
			expect(onOpenChange).toHaveBeenCalledTimes(1);

			// Each keystroke and press on the input requests an open.
			await userEvent.keyboard("p");
			await userEvent.click(input);
			expect(onOpenChange).toHaveBeenCalledTimes(1);
		});
	});

	describe("closing before the popup attaches", () => {
		const listbox = () => page.getByRole("listbox", { includeHidden: true });

		it("unmounts the popup when an effect closes it on mount", async () => {
			const onOpenChangeComplete = vi.fn();
			await render(ComboboxClosesInEffect, { open: true, onOpenChangeComplete });

			await expect.poll(() => onOpenChangeComplete.mock.lastCall).toEqual([false]);
			expect(listbox().query()).toBe(null);
		});

		it("finishes closing when an effect closes it right after a press opens it", async () => {
			const onOpenChangeComplete = vi.fn();
			await render(ComboboxClosesInEffect, { onOpenChangeComplete });

			await userEvent.click(page.getByTestId("trigger"));

			await expect.poll(() => onOpenChangeComplete.mock.lastCall).toEqual([false]);
			// The press mounts the list while closed so its items can register; it isn't left closing.
			expect(listbox().element()).not.toHaveAttribute("data-ending-style");
		});
	});

	it("calls onOpenChangeComplete after the closed popup resets the input", async () => {
		const calls: string[] = [];
		await render(ComboboxTree, {
			rendered: [{ value: "apple", text: "apple" }],
			withOutside: true,
			rootProps: {
				onInputValueChange: (value: string) => calls.push(`inputValueChange:${value}`),
				onOpenChangeComplete: (open: boolean) => calls.push(`openChangeComplete:${open}`),
			},
		});
		await userEvent.type(page.getByTestId("input"), "ap");
		await expect.poll(() => calls).toContain("openChangeComplete:true");
		calls.length = 0;

		await userEvent.click(page.getByTestId("outside"));

		await expect.poll(() => calls).toContain("openChangeComplete:false");
		expect(calls).toEqual(["inputValueChange:", "openChangeComplete:false"]);
	});

	describe("prop: defaultOpen", () => {
		it("mounts the popup on the first render", async () => {
			const mountedOnRender: boolean[] = [];
			await render(ComboboxDefaultOpen, {
				onRender: (mounted: boolean) => mountedOnRender.push(mounted),
			});

			expect(mountedOnRender[0]).toBe(true);
		});
	});
});
