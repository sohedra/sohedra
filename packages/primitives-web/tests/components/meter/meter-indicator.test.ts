// Meter.Indicator: its width clamped to the range, and the positioning styles it sets.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import MeterDemo from "./fixtures/meter-demo.svelte";

describe("Meter.Indicator", () => {
	describe("value bounds", () => {
		it("clamps the width to 100% when the value exceeds max", async () => {
			const screen = await render(MeterDemo, { value: 150, withIndicator: true });

			await expect.element(screen.getByTestId("indicator")).toBeInTheDocument();
			expect((screen.getByTestId("indicator").element() as HTMLElement).style.width).toBe("100%");
		});

		it("clamps the width to 0% when the value is below min", async () => {
			const screen = await render(MeterDemo, { value: -10, withIndicator: true });

			await expect.element(screen.getByTestId("indicator")).toBeInTheDocument();
			expect((screen.getByTestId("indicator").element() as HTMLElement).style.width).toBe("0%");
		});

		it("produces a finite width when min equals max", async () => {
			const screen = await render(MeterDemo, { value: 5, min: 5, max: 5, withIndicator: true });

			await expect.element(screen.getByTestId("indicator")).toBeInTheDocument();
			expect((screen.getByTestId("indicator").element() as HTMLElement).style.width).toBe("0%");
		});
	});

	describe("internal styles", () => {
		it("sets positioning styles", async () => {
			const screen = await render(MeterDemo, {
				value: 33,
				style: "width: 100px",
				withIndicator: true,
			});

			await expect.element(screen.getByTestId("indicator")).toBeInTheDocument();
			const style = getComputedStyle(screen.getByTestId("indicator").element());

			expect(style.left).toBe("0px");
			expect(style.width).toBe("33px");
		});

		it("sets zero width when value is 0", async () => {
			const screen = await render(MeterDemo, {
				value: 0,
				style: "width: 100px",
				withIndicator: true,
			});

			await expect.element(screen.getByTestId("indicator")).toBeInTheDocument();
			const style = getComputedStyle(screen.getByTestId("indicator").element());

			expect(style.insetInlineStart).toBe("0px");
			expect(style.width).toBe("0px");
		});
	});
});
