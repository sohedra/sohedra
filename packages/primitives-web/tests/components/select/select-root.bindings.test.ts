// Select.Root's context: a child that reads it can open the select as its element first attaches.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import SelectWithOpener from "./fixtures/select-with-opener.svelte";

describe("Select.Root", () => {
	describe("its context", () => {
		it("gives a child's attachment setOpen on the first render", async () => {
			const handleOpenChange = vi.fn();
			let invoked = false;

			await render(SelectWithOpener, {
				onOpenChange: handleOpenChange,
				onInvoke: () => (invoked = true),
			});

			expect(invoked).toBe(true);
			expect(handleOpenChange).toHaveBeenCalled();
			expect(handleOpenChange.mock.calls[0]![0]).toBe(true);
		});
	});
});
