// Tabs.Panel in async mode: a panel that suspends while it is being selected.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import PanelSuspense from "./fixtures/tabs-panel-suspense.svelte";

describe("<Tabs.Panel />", () => {
	describe("Suspense integration", () => {
		it("renders a panel that suspends when opened with the boundary outside the root", async () => {
			const suspender = Promise.withResolvers<string>();
			const handleValueChange = vi.fn();

			await render(PanelSuspense, {
				promise: suspender.promise,
				onValueChange: handleValueChange,
			});

			const tabB = page.getByRole("tab", { name: "Tab B" }).element() as HTMLElement;

			tabB.click();
			await settle();

			suspender.resolve("Panel B");
			await settle();

			await page.getByText("Panel B", { exact: true }).findElement();
			expect(handleValueChange.mock.calls).toHaveLength(1);
			expect(handleValueChange.mock.calls[0]![0]).toBe("b");
			expect(handleValueChange.mock.calls[0]![1].reason).toBe("none");
		});
	});
});
