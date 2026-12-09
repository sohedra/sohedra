// Combobox.Row: a row of the grid its List becomes, whose items are its cells.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import ComboboxGridRows from "./fixtures/combobox-grid-rows.svelte";

describe("Combobox.Row", () => {
	it("renders a row of the grid, whose items are its gridcells", async () => {
		await render(ComboboxGridRows, { rows: [["1", "2"], ["3"]] });

		const rows = page.getByRole("grid").getByRole("row").elements();
		expect(rows).toHaveLength(2);
		expect(
			Array.from(rows[0]!.querySelectorAll('[role="gridcell"]'), (cell) => cell.textContent),
		).toEqual(["1", "2"]);
		expect(rows[1]!.querySelectorAll('[role="gridcell"]')).toHaveLength(1);
	});
});
