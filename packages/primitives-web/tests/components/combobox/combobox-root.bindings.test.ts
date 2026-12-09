// Combobox.Root (bindings): publishes an inline transition in a single store transaction; settles
// inputOwnsFormValue through the useStore path when inline is set; exposes real commands to a
// descendant ref callback on the first commit; gives form value ownership to the hidden input when…

import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { WebTypes } from "#lib/foundation/kernel/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import ComboboxAnchorProbe from "./fixtures/combobox-anchor-probe.svelte";
import ComboboxAutocompleteEarliestCommand from "./fixtures/combobox-autocomplete-earliest-command.svelte";
import ComboboxAutocompleteOutsideInput from "./fixtures/combobox-autocomplete-outside-input.svelte";
import ComboboxAutocompleteOwnership from "./fixtures/combobox-autocomplete-ownership.svelte";

type Store = ComboboxStore<WebTypes>;

const OUTSIDE_INPUT = new URL(
	"./fixtures/combobox-autocomplete-outside-input.svelte",
	import.meta.url,
);

describe("combobox store synchronization", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	/**
	 * Every rendered control carrying the form name: the visible `combobox` input, the visually
	 * hidden one, or the hidden inputs of `multiple` mode.
	 */
	function namedControls(name: string) {
		return Array.from(document.querySelectorAll(`[name="${name}"]`));
	}

	it("publishes an inline transition in a single store transaction", async () => {
		let store: Store | null = null;
		const snapshots: string[] = [];

		// `keepMounted` is required: a closed Combobox.Portal renders nothing, so without it the
		// popup input never mounts and the test would pass vacuously.
		const view = await render(ComboboxAutocompleteOwnership, {
			inline: false,
			onStore: (next: Store) => (store = next),
			onObserve: (entry: string) => snapshots.push(entry),
		});

		expect(store).not.toBe(null);
		// The original subscribes after the first render: only the runs the change causes count.
		snapshots.length = 0;
		await view.rerender({ inline: true });

		// Catches a forward split (inline published before ownership).
		expect(snapshots).not.toContain("true:false");

		// Catches a reverse-order split (ownership published before inline).
		const changed = snapshots.filter(
			(snapshot, index) => index === 0 || snapshot !== snapshots[index - 1],
		);
		expect(changed).toEqual(["true:true"]);
	});

	it("settles inputOwnsFormValue through the useStore path when inline is set", async () => {
		const observed: string[] = [];

		const view = await render(ComboboxAutocompleteOwnership, {
			inline: false,
			onObserve: (entry: string) => observed.push(entry),
		});

		observed.length = 0;
		await view.rerender({ inline: true });

		expect(observed[observed.length - 1]).toBe("true:true");
	});

	it("exposes real commands to a descendant ref callback on the first commit", async () => {
		const handleOpenChange = vi.fn();
		let dispatched = false;

		await render(ComboboxAutocompleteEarliestCommand, {
			onOpenChange: handleOpenChange,
			onDispatch: () => (dispatched = true),
		});

		expect(dispatched).toBe(true);
		expect(handleOpenChange).toHaveBeenCalled();
		expect(handleOpenChange.mock.calls[0]![0]).toBe(true);
	});

	it("gives form value ownership to the hidden input when the input is inside the popup", async () => {
		let store: Store | null = null;
		const view = await render(ComboboxAutocompleteOwnership, {
			inline: false,
			onStore: (next: Store) => (store = next),
		});

		expect(store!.inputInsidePopup).toBe(true);
		expect(store!.inputOwnsFormValue).toBe(false);
		// Ownership is two-sided: the popup input lacks the name, and exactly one control has it.
		expect(page.getByTestId("popup-input").element()).not.toHaveAttribute("name");
		expect(namedControls("search")).toHaveLength(1);
		expect(namedControls("search")[0]).toHaveAttribute("aria-hidden", "true");

		// Unmounting and remounting the popup input re-registers it, the other writer of where the
		// input sits.
		await view.rerender({ withPopupInput: false });
		expect(namedControls("search")).toHaveLength(1);

		await view.rerender({ withPopupInput: true });
		expect(store!.inputOwnsFormValue).toBe(false);
		expect(page.getByTestId("popup-input").element()).not.toHaveAttribute("name");
		expect(namedControls("search")).toHaveLength(1);
		expect(namedControls("search")[0]).toHaveAttribute("aria-hidden", "true");
	});

	it("keeps form value ownership across hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(OUTSIDE_INPUT));
		expect(page.getByTestId("input").element()).toHaveAttribute("role", "combobox");
		expect(namedControls("search")).toHaveLength(1);
		expect(namedControls("search")[0]).toBe(page.getByTestId("input").element());

		hydrateOnPage(container, ComboboxAutocompleteOutsideInput, {});

		expect(page.getByTestId("input").element()).toHaveAttribute("role", "combobox");
		expect(namedControls("search")).toHaveLength(1);
		expect(namedControls("search")[0]).toBe(page.getByTestId("input").element());
	});

	describe("interaction anchor", () => {
		// The original's `anchorElement` is the element the popup is positioned against, here
		// `positionerAnchor`. It also clears positioning by hand (`store.clearPositioning()`), a
		// React store call with no counterpart; the reopen after Escape checks the same restore.
		it("follows the input, and returns to it after a trigger press or a change of open state", async () => {
			let store: Store | null = null;
			await render(ComboboxAnchorProbe, { onStore: (next: Store) => (store = next) });
			const input = page.getByTestId("input").element();
			const trigger = page.getByTestId("trigger").element();
			expect(store!.positionerAnchor).toBe(input);

			// A trigger press opens the popup, and the anchor stays on the input.
			dispatch(trigger, "mousedown");
			await expect.element(page.getByRole("listbox")).toBeInTheDocument();
			await vi.waitFor(() => expect(store!.positionerAnchor).toBe(input));
			await userEvent.keyboard("{Escape}");
			await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
			expect(store!.positionerAnchor).toBe(input);

			await userEvent.click(input);
			await expect.element(page.getByRole("listbox")).toBeInTheDocument();
			expect(store!.positionerAnchor).toBe(input);
		});
	});
});
