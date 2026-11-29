// Meter.Value: the formatted value it shows, and the arguments its `children` snippet receives.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import MeterDemo from "./fixtures/meter-demo.svelte";

describe("Meter.Value", () => {
	describe("prop: children", () => {
		it("renders the value when children is not provided", async () => {
			const screen = await render(MeterDemo, { value: 30, withValue: true });

			const value = screen.getByTestId("value");
			await expect.element(value).toBeInTheDocument();
			expect(value.element().textContent).toBe(
				(0.3).toLocaleString(undefined, { style: "percent" }),
			);
		});

		it("renders a formatted value when a format is provided", async () => {
			const format: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };
			function formatValue(v: number) {
				return new Intl.NumberFormat(undefined, format).format(v);
			}

			const screen = await render(MeterDemo, { value: 30, format, withValue: true });

			const value = screen.getByTestId("value");
			await expect.element(value).toBeInTheDocument();
			expect(value.element().textContent).toBe(formatValue(30));
		});

		it("accepts a render function", async () => {
			const renderSpy = vi.fn();
			const format: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };
			function formatValue(v: number) {
				return new Intl.NumberFormat(undefined, format).format(v);
			}
			await render(MeterDemo, { value: 30, format, onValueChildren: renderSpy });
			expect(renderSpy.mock.lastCall?.[0]).toEqual(formatValue(30));
			expect(renderSpy.mock.lastCall?.[1]).toEqual(30);
		});

		it("passes updated arguments to the render function when value changes", async () => {
			const renderSpy = vi.fn();

			const screen = await render(MeterDemo, { value: 30, onValueChildren: renderSpy });

			expect(renderSpy.mock.lastCall?.[0]).toEqual(
				(0.3).toLocaleString(undefined, { style: "percent" }),
			);
			expect(renderSpy.mock.lastCall?.[1]).toEqual(30);

			await screen.rerender({ value: 60 });

			expect(renderSpy.mock.lastCall?.[0]).toEqual(
				(0.6).toLocaleString(undefined, { style: "percent" }),
			);
			expect(renderSpy.mock.lastCall?.[1]).toEqual(60);
		});

		it("shows what its children snippet renders in place of the formatted value", async () => {
			const screen = await render(MeterDemo, {
				value: 30,
				onValueChildren: (_formattedValue: string, value: number) => `${value} of 100`,
			});

			await expect.element(screen.getByTestId("value")).toHaveTextContent("30 of 100");
		});

		it("is hidden from assistive technology, which reads the root's aria-valuetext", async () => {
			const screen = await render(MeterDemo, { value: 30, withValue: true });

			await expect.element(screen.getByTestId("value")).toHaveAttribute("aria-hidden", "true");
		});
	});
});
