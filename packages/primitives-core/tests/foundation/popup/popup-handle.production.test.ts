// A popup's own handle in production: Dialog's, opened with a payload while no Root is attached,
// stays silent. The file mocks `esm-env` with `DEV: false` (in a file of its own, as a mock applies
// to the whole module graph).
import type * as EsmEnv from "esm-env";
import { describe, expect, it, vi } from "vitest";

import { createDialogHandle } from "../../../src/components/dialog/index.js";

vi.mock("esm-env", async (importOriginal) => ({
	...(await importOriginal<typeof EsmEnv>()),
	DEV: false,
}));

describe("PopupHandle in production", () => {
	it("does not warn for a detached payload open in production", () => {
		const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

		try {
			const handle = createDialogHandle<number>();

			handle.openWithPayload(8);

			expect(handle.isOpen).toBe(false);
			expect(consoleWarn.mock.calls.length).toBe(0);
		} finally {
			consoleWarn.mockRestore();
		}
	});
});
