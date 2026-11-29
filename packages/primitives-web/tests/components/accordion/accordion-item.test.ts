// Accordion.Item: outside a root, and its state while it opens.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { Accordion } from "#lib/components/accordion/index.js";

import ItemStateSpy from "./fixtures/accordion-item-state-spy.svelte";
import OutsideRoot from "./fixtures/accordion-outside-root.svelte";

describe("Accordion.Item", () => {
	it("throws when rendered outside an Accordion.Root", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(OutsideRoot, { part: "item" })).rejects.toThrow(
				"Sohedra: <Accordion.Item> must be placed within <Accordion.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("state", () => {
		it("does not report hidden=true after the item has started opening", async () => {
			const renderSpy = vi.fn<(state: Accordion.Item.State) => void>();
			await render(ItemStateSpy, { spy: renderSpy });

			await userEvent.click(page.getByRole("button", { name: "Trigger" }).element());

			expect(renderSpy.mock.calls.some(([state]) => state.open && state.hidden)).toBe(false);
			expect(renderSpy.mock.calls.some(([state]) => state.open)).toBe(true);
		});
	});
});
