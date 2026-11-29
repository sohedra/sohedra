// Select.ItemText: the error outside an item.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { Select } from "#lib/components/select/index.js";

describe("Select.ItemText", () => {
	it("throws a descriptive error when rendered outside Select.Item", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Select.ItemText)).rejects.toThrow(
				"Sohedra: <Select.ItemText> must be placed within <Select.Item>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
