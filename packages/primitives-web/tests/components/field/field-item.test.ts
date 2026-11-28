// Field.Item: the disabled state it shows and reports.
import { describe, expect, it, vi } from "vitest";

import { createRenderer, screen } from "../../shim/index.js";
import FieldItemFixture from "./fixtures/field-item-fixture.svelte";

describe("<Field.Item />", () => {
	const { render } = createRenderer();

	describe("prop: disabled", () => {
		it("reflects disabled state on the item", async () => {
			const renderItem = vi.fn();

			await render(FieldItemFixture, { item: { disabled: true }, onItemState: renderItem });

			expect(screen.getByTestId("item")).toHaveAttribute("data-disabled");
			expect(renderItem.mock.lastCall?.[0].disabled).toBe(true);
		});
	});
});
