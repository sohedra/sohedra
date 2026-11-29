// Accordion.Header: outside an item.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import OutsideRoot from "./fixtures/accordion-outside-root.svelte";

describe("Accordion.Header", () => {
	it("throws when rendered outside an Accordion.Item", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(OutsideRoot, { part: "header" })).rejects.toThrow(
				"Sohedra: <Accordion.Header> must be placed within <Accordion.Item>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
