// PreviewCard.Portal: a closed card it keeps mounted, hidden, or unmounts. Its part contract runs
// in preview-card.conformance.test.ts.
import { isInaccessible } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import PreviewCardDemo from "./fixtures/preview-card-demo.svelte";

describe("PreviewCard.Portal", () => {
	describe("prop: keepMounted", () => {
		it("renders the closed card as hidden instead of unmounting it", async () => {
			await render(PreviewCardDemo, { portalProps: { keepMounted: true } });
			await expect.element(page.getByTestId("popup")).toBeInTheDocument();
			expect(isInaccessible(page.getByTestId("popup").element())).toBe(true);
		});

		it("unmounts the closed card by default", async () => {
			await render(PreviewCardDemo);
			await expect.element(page.getByTestId("trigger")).toBeInTheDocument();
			expect(page.getByTestId("popup").query()).toBe(null);
		});
	});
});
