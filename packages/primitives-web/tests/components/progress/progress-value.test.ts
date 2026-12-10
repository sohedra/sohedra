// Progress.Value: the formatted value it shows, and the arguments its `children` snippet receives,
// determinate and indeterminate.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import ProgressDemo from "./fixtures/progress-demo.svelte";

describe("Progress.Value", () => {
	describe("prop: children", () => {
		it("renders the value when children is not provided", async () => {
			const screen = await render(ProgressDemo, { value: 30, withValue: true });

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

			const screen = await render(ProgressDemo, { value: 30, format, withValue: true });

			const value = screen.getByTestId("value");
			await expect.element(value).toBeInTheDocument();
			expect(value.element().textContent).toBe(formatValue(30));
		});

		describe("it accepts a render function", () => {
			it("numerical value", async () => {
				const renderSpy = vi.fn();
				const format: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };
				function formatValue(v: number) {
					return new Intl.NumberFormat(undefined, format).format(v);
				}
				await render(ProgressDemo, { value: 30, format, onValueChildren: renderSpy });
				expect(renderSpy.mock.lastCall?.[0]).toEqual(formatValue(30));
				expect(renderSpy.mock.lastCall?.[1]).toEqual(30);
			});

			it.each([null, Number.NaN])("indeterminate value %s", async (value) => {
				const renderSpy = vi.fn();
				const format: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };
				await render(ProgressDemo, { value, format, onValueChildren: renderSpy });
				expect(renderSpy.mock.lastCall?.[0]).toEqual("indeterminate");
				expect(renderSpy.mock.lastCall?.[1]).toEqual(value);
			});
		});

		it("is hidden from assistive technology, which reads the root's aria-valuetext", async () => {
			const screen = await render(ProgressDemo, { value: 30, withValue: true });

			await expect.element(screen.getByTestId("value")).toHaveAttribute("aria-hidden", "true");
		});
	});
});
