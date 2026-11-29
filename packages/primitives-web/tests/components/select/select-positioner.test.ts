// Select.Positioner: where a positioner kept in the document sits once the popup closed.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import SelectDemo from "./fixtures/select-demo.svelte";

describe("Select.Positioner", () => {
	describe("when kept in the document while closed", () => {
		it("keeps no coordinates from its last placement", async () => {
			await render(SelectDemo, {
				rootProps: { defaultOpen: true },
				triggerProps: { style: "width: 72px; height: 36px" },
				positionerProps: { alignItemWithTrigger: false },
				popupProps: { style: "width: 52px; height: 24px" },
				items: [],
			});
			const positioner = page.getByTestId("positioner");
			await expect.poll(() => (positioner.element() as HTMLElement).style.transform).not.toBe("");

			await userEvent.keyboard("{Escape}");

			await expect.poll(() => (positioner.element() as HTMLElement).hidden).toBe(true);
			// The positioner sits at the viewport's origin until it is placed again.
			const closed = positioner.element() as HTMLElement;
			await expect.poll(() => closed.style.position).toBe("fixed");
			expect(closed.style.transform).toBe("");
			expect(closed.style.top).toBe("0px");
			expect(closed.style.left).toBe("0px");
		});
	});
});
