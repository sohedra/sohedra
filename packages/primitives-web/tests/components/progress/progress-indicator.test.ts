// Progress.Indicator: the positioning styles and the width it sets while determinate, and no style
// while indeterminate.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import ProgressDemo from "./fixtures/progress-demo.svelte";

describe("Progress.Indicator", () => {
	describe("internal styles", () => {
		it("determinate", async () => {
			const screen = await render(ProgressDemo, {
				value: 33,
				withIndicator: true,
				indicatorAsSpan: true,
			});

			await expect.element(screen.getByTestId("indicator")).toBeInTheDocument();
			const indicator = screen.getByTestId("indicator").element() as HTMLElement;

			expect(indicator.tagName).toBe("SPAN");
			expect(getComputedStyle(indicator).insetInlineStart).toBe("0px");
			expect(indicator.style.width).toBe("33%");
		});

		it("sets zero width when value is 0", async () => {
			const screen = await render(ProgressDemo, { value: 0, withIndicator: true });

			await expect.element(screen.getByTestId("indicator")).toBeInTheDocument();
			const style = getComputedStyle(screen.getByTestId("indicator").element());

			expect(style.insetInlineStart).toBe("0px");
			expect(style.width).toBe("0px");
		});

		it("indeterminate", async () => {
			const screen = await render(ProgressDemo, { value: null, withIndicator: true });

			await expect.element(screen.getByTestId("indicator")).toBeInTheDocument();
			const indicator = screen.getByTestId("indicator").element();

			expect(indicator.getAttribute("style")).toBeNull();
		});
	});
});
