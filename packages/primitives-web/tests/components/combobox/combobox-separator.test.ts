// Combobox.Separator: exposes the orientation attribute it renders.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { Combobox, ComboboxSeparatorDataAttributes } from "#lib/components/combobox/index.js";

describe("Combobox.Separator", () => {
	it("exposes the orientation attribute rendered by Separator", async () => {
		await render(Combobox.Separator, { orientation: "vertical" });
		const separator = page.getByRole("presentation").element();
		expect(separator).toHaveAttribute(ComboboxSeparatorDataAttributes.orientation, "vertical");
	});
});
