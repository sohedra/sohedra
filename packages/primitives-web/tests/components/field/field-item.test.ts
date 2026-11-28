// Field.Item: the disabled state it shows and hands to its render snippet.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import FieldItemState from "./fixtures/field-item-state.svelte";

describe("Field.Item", () => {
	describe("disabled", () => {
		it("shows the disabled state and hands it to its render snippet", async () => {
			const renderItem = vi.fn();

			const screen = await render(FieldItemState, {
				item: { disabled: true },
				onItemState: renderItem,
			});

			await expect.element(screen.getByTestId("item")).toHaveAttribute("data-disabled");
			expect(renderItem.mock.lastCall?.[0].disabled).toBe(true);
		});
	});
});
