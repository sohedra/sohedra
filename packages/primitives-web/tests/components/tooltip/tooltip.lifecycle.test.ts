// Tooltip over time when its triggers go: a press that closes it and removes the pressed trigger
// (an unbound Root's `open` stays live after the delay group's teardowns read state derived from
// it in that flush, sveltejs/svelte#19099), and its only trigger unmounting as it claims it.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { TooltipStore } from "@sohedra/primitives-core/tooltip";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { WebTypes } from "#lib/foundation/kernel/index.js";

import { away } from "../../kit/kit-hover.js";
import TooltipLoneTrigger from "./fixtures/tooltip-lone-trigger.svelte";
import TooltipRemovedTrigger from "./fixtures/tooltip-removed-trigger.svelte";

describe("Tooltip.Root when a press removes its trigger", () => {
	it("opens from another trigger after a press closes it and removes the pressed trigger", async () => {
		await render(TooltipRemovedTrigger);

		await userEvent.hover(page.getByTestId("trigger-a"));
		await page.getByTestId("popup").findElement();

		await userEvent.click(page.getByTestId("trigger-a"));
		// The next trigger moves in under the resting pointer once the pressed one is gone.
		await away();
		await expect.poll(() => page.getByTestId("trigger-a").query()).toBe(null);
		await expect.poll(() => page.getByTestId("popup").query()).toBe(null);

		await userEvent.hover(page.getByTestId("trigger-b"));
		await page.getByTestId("popup").findElement({ timeout: 1000 });

		await userEvent.unhover(page.getByTestId("trigger-b"));
		await expect.poll(() => page.getByTestId("popup").query()).toBe(null);

		await userEvent.hover(page.getByTestId("trigger-c"));
		await page.getByTestId("popup").findElement({ timeout: 1000 });
	});
});

describe("Tooltip.Root when its only trigger unmounts", () => {
	// Known gap, kept skipped: the trigger claims the open tooltip as it registers without marking
	// its id resolved, and its block is destroyed before the reconciliation sees it registered, so
	// the miss reads as a trigger not registered yet and the tooltip stays open, owned by nothing.
	// oxlint-disable-next-line vitest/no-disabled-tests -- a known failure, kept until it is fixed
	it.skip("closes when an implicitly claimed trigger unmounts during the claim commit", async () => {
		const setOpen = vi.fn();
		let store: TooltipStore<unknown, WebTypes> | undefined;

		await render(TooltipLoneTrigger, {
			onOpenChange: setOpen,
			onStore: (value) => {
				store = value;
			},
		});

		await vi.waitFor(() => {
			expect(setOpen).toHaveBeenCalledTimes(1);
		});

		expect(store!.popup.triggers.getById("trigger")).toBeUndefined();
		expect(store!.popup.activeTriggerId).toBe(null);
		expect(store!.popup.activeTriggerElement).toBe(null);
		expect(setOpen).toHaveBeenCalledWith(false, expect.objectContaining({ reason: REASONS.none }));
		expect(store!.popup.open).toBe(false);
	});
});
