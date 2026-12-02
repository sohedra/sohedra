// Slider.Value: the formatted value or range it shows, its `for` naming every thumb's input, and
// the values its children snippet gets.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import SliderValueChildren from "./fixtures/slider-value-children.svelte";

describe("Slider.Value", () => {
	it("renders a single value", async () => {
		const screen = await render(SliderValueChildren, { defaultValue: 40 });
		await expect.element(screen.getByTestId("output")).toHaveTextContent("40");
	});

	it("renders a range", async () => {
		const screen = await render(SliderValueChildren, { defaultValue: [40, 65] });
		await expect.element(screen.getByTestId("output")).toHaveTextContent("40 – 65");
	});

	it("associates the output with every thumb input", async () => {
		const screen = await render(SliderValueChildren, { defaultValue: [40, 65], thumbs: 2 });

		const thumbIds = screen
			.getByRole("slider")
			.elements()
			.map((thumb) => thumb.id);

		expect(thumbIds).not.toContain("");
		expect(new Set(thumbIds).size).toBe(thumbIds.length);
		await expect.element(screen.getByTestId("output")).toHaveAttribute("for", thumbIds.join(" "));
	});

	it("renders all thumb values", async () => {
		const screen = await render(SliderValueChildren, { defaultValue: [40, 60, 80, 95] });
		await expect.element(screen.getByTestId("output")).toHaveTextContent("40 – 60 – 80 – 95");
	});

	it("recomputes the formatted output when the format option changes", async () => {
		function formatValue(v: number, format?: Intl.NumberFormatOptions) {
			return new Intl.NumberFormat(undefined, format).format(v);
		}

		const screen = await render(SliderValueChildren, { defaultValue: 40 });

		expect(screen.getByTestId("output").element().textContent).toBe(formatValue(40));

		await screen.rerender({ format: { style: "currency", currency: "USD" } });

		expect(screen.getByTestId("output").element().textContent).toBe(
			formatValue(40, { style: "currency", currency: "USD" }),
		);
	});

	describe("prop: children", () => {
		it("accepts a render function", async () => {
			const format: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };
			function formatValue(v: number) {
				return new Intl.NumberFormat(undefined, format).format(v);
			}
			const renderSpy = vi.fn();
			await render(SliderValueChildren, {
				defaultValue: [40, 60],
				format,
				onRender: renderSpy,
			});

			expect(renderSpy.mock.lastCall?.[0]).toEqual([formatValue(40), formatValue(60)]);
			expect(renderSpy.mock.lastCall?.[1]).toEqual([40, 60]);
		});
	});
});
