// Meter.Root: its ARIA value attributes and label link, `aria-valuetext` from the formatted value
// or getAriaValueText, the range and its clamping, `format` and `locale`. Text and styles are read
// with a plain `expect` once an attribute assertion before them has passed.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { Meter } from "#lib/components/meter/index.js";

import MeterDemo from "./fixtures/meter-demo.svelte";
import MeterUnit from "./fixtures/meter-unit.svelte";

function formatPercent(value: number) {
	return value.toLocaleString(undefined, { style: "percent" });
}

describe("Meter.Root", () => {
	describe("ARIA attributes", () => {
		it("sets the correct aria attributes", async () => {
			const screen = await render(MeterDemo, {
				value: 30,
				label: "Battery Level",
				withIndicator: true,
			});

			const meter = screen.getByRole("meter");

			await expect.element(meter).toHaveAttribute("aria-valuenow", "30");
			await expect.element(meter).toHaveAttribute("aria-valuemin", "0");
			await expect.element(meter).toHaveAttribute("aria-valuemax", "100");
			await expect.element(meter).toHaveAttribute("aria-valuetext", formatPercent(0.3));
			await expect.element(meter).toHaveAccessibleName("Battery Level");
			expect(meter.element().getAttribute("aria-labelledby")).toBe(
				screen.getByText("Battery Level").element().getAttribute("id"),
			);
		});

		it("defaults aria-valuetext to the localized formatted value, matching Meter.Value", async () => {
			// German percent formatting inserts a narrow no-break space before `%`, so the localized
			// output differs from the raw `30%` string.
			const expected = new Intl.NumberFormat("de-DE", { style: "percent" }).format(0.3);

			const screen = await render(MeterDemo, { value: 30, locale: "de-DE", withValue: true });

			const meter = screen.getByRole("meter");
			await expect.element(meter).toHaveAttribute("aria-valuetext", expected);
			expect(meter.element().getAttribute("aria-valuetext")).toBe(
				screen.getByTestId("value").element().textContent,
			);
		});

		it("rounds the default aria-valuetext like the displayed value", async () => {
			const expected = formatPercent(0.33333);

			const screen = await render(MeterDemo, { value: 33.333, withValue: true });

			const meter = screen.getByRole("meter");
			await expect.element(meter).toHaveAttribute("aria-valuetext", expected);
			expect(meter.element().getAttribute("aria-valuetext")).toBe(
				screen.getByTestId("value").element().textContent,
			);
		});

		it("refreshes aria-valuenow, aria-valuetext, the value text, and the indicator when value changes", async () => {
			const fiftyPercent = formatPercent(0.5);
			const seventySevenPercent = formatPercent(0.77);

			const screen = await render(MeterDemo, { value: 50, withValue: true, withIndicator: true });
			const meter = screen.getByRole("meter");
			const value = screen.getByTestId("value");
			const indicator = screen.getByTestId("indicator");

			await expect.element(meter).toHaveAttribute("aria-valuenow", "50");
			await expect.element(meter).toHaveAttribute("aria-valuetext", fiftyPercent);
			expect(value.element().textContent).toBe(fiftyPercent);
			expect((indicator.element() as HTMLElement).style.width).toBe("50%");

			await screen.rerender({ value: 77 });

			await expect.element(meter).toHaveAttribute("aria-valuenow", "77");
			await expect.element(meter).toHaveAttribute("aria-valuetext", seventySevenPercent);
			expect(value.element().textContent).toBe(seventySevenPercent);
			expect((indicator.element() as HTMLElement).style.width).toBe("77%");
		});
	});

	describe("prop: getAriaValueText", () => {
		it("re-reads the state an inline getAriaValueText reads", async () => {
			const screen = await render(MeterUnit);
			const element = screen.getByRole("meter");
			await expect
				.element(element)
				.toHaveAttribute("aria-valuetext", `${formatPercent(0.3)} of GB`);

			await userEvent.click(screen.getByRole("button", { name: "Switch unit" }));

			await expect
				.element(element)
				.toHaveAttribute("aria-valuetext", `${formatPercent(0.3)} of TB`);
		});

		it("uses the returned text and receives the formatted and raw value", async () => {
			const formatted = formatPercent(0.3);
			const getAriaValueText = vi.fn(
				(formattedValue: string, value: number) => `${value} of 100 (${formattedValue})`,
			);

			const screen = await render(MeterDemo, { value: 30, getAriaValueText, withValue: true });

			const meter = screen.getByRole("meter");
			await expect.element(meter).toHaveAttribute("aria-valuetext", `30 of 100 (${formatted})`);
			expect(getAriaValueText).toHaveBeenCalledWith(formatted, 30);
			// getAriaValueText only affects the spoken text, not the visible value.
			expect(screen.getByTestId("value").element().textContent).toBe(formatted);
		});
	});

	describe("range", () => {
		it("formats the value as its position within a custom range and keeps the indicator in sync", async () => {
			const expected = formatPercent(0.5);

			const screen = await render(MeterDemo, {
				value: 0.5,
				min: 0,
				max: 1,
				withValue: true,
				withIndicator: true,
			});

			const meter = screen.getByRole("meter");
			await expect.element(meter).toHaveAttribute("aria-valuenow", "0.5");
			await expect.element(meter).toHaveAttribute("aria-valuetext", expected);
			expect(screen.getByTestId("value").element().textContent).toBe(expected);
			expect((screen.getByTestId("indicator").element() as HTMLElement).style.width).toBe("50%");
		});

		it("formats the value relative to a non-zero min", async () => {
			const expected = formatPercent(0.5);

			const screen = await render(MeterDemo, { value: 30, min: 20, max: 40, withValue: true });

			await expect.element(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", expected);
			expect(screen.getByTestId("value").element().textContent).toBe(expected);
		});

		it("keeps range attributes, formatted text, and the indicator synchronized on rerender", async () => {
			const initialValue = formatPercent(0.5);
			const updatedValue = formatPercent(0.75);

			const screen = await render(MeterDemo, {
				value: 20,
				min: 10,
				max: 30,
				withValue: true,
				withIndicator: true,
			});

			const meter = screen.getByRole("meter");
			const value = screen.getByTestId("value");
			const indicator = screen.getByTestId("indicator");

			await expect.element(meter).toHaveAttribute("aria-valuemin", "10");
			await expect.element(meter).toHaveAttribute("aria-valuemax", "30");
			await expect.element(meter).toHaveAttribute("aria-valuenow", "20");
			await expect.element(meter).toHaveAttribute("aria-valuetext", initialValue);
			await expect.element(value).toHaveTextContent(initialValue);
			expect((indicator.element() as HTMLElement).style.width).toBe("50%");

			await screen.rerender({ min: 20, max: 60, value: 50 });

			await expect.element(meter).toHaveAttribute("aria-valuemin", "20");
			await expect.element(meter).toHaveAttribute("aria-valuemax", "60");
			await expect.element(meter).toHaveAttribute("aria-valuenow", "50");
			await expect.element(meter).toHaveAttribute("aria-valuetext", updatedValue);
			await expect.element(value).toHaveTextContent(updatedValue);
			expect((indicator.element() as HTMLElement).style.width).toBe("75%");
		});

		it.each([
			{
				label: "value exceeds max",
				props: { value: 150 },
				ariaValueNow: "100",
				ariaValueText: formatPercent(1),
			},
			{
				label: "value is below min",
				props: { value: -10 },
				ariaValueNow: "0",
				ariaValueText: formatPercent(0),
			},
			{
				label: "min equals max",
				props: { value: 5, min: 5, max: 5 },
				ariaValueNow: "5",
				ariaValueText: formatPercent(0),
			},
			{
				label: "value is NaN",
				props: { value: Number.NaN },
				ariaValueNow: "0",
				ariaValueText: formatPercent(0),
			},
		] as const)(
			"normalizes aria attributes when $label",
			async ({ props, ariaValueNow, ariaValueText }) => {
				const screen = await render(Meter.Root, props);

				const meter = screen.getByRole("meter");
				await expect.element(meter).toHaveAttribute("aria-valuenow", ariaValueNow);
				await expect.element(meter).toHaveAttribute("aria-valuetext", ariaValueText);
			},
		);
	});

	describe("prop: format", () => {
		it("formats the value", async () => {
			const format: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };
			function formatValue(v: number) {
				return new Intl.NumberFormat(undefined, format).format(v);
			}

			const screen = await render(MeterDemo, {
				value: 30,
				format,
				withValue: true,
				withIndicator: true,
			});

			const value = screen.getByTestId("value");
			const meter = screen.getByRole("meter");
			await expect.element(meter).toHaveAttribute("aria-valuetext", formatValue(30));
			expect(value.element().textContent).toBe(formatValue(30));
		});

		it("formats the clamped value while clamping range attributes and indicator width", async () => {
			const format: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };
			const expectedValue = new Intl.NumberFormat(undefined, format).format(100);
			const getAriaValueText = vi.fn(
				(formattedValue: string, rawValue: number) => `${formattedValue} (raw: ${rawValue})`,
			);

			const screen = await render(MeterDemo, {
				value: 150,
				format,
				getAriaValueText,
				withValue: true,
				withIndicator: true,
			});

			const meter = screen.getByRole("meter");
			await expect.element(meter).toHaveAttribute("aria-valuenow", "100");
			await expect.element(meter).toHaveAttribute("aria-valuetext", `${expectedValue} (raw: 150)`);
			expect(screen.getByTestId("value").element().textContent).toBe(expectedValue);
			expect(getAriaValueText).toHaveBeenLastCalledWith(expectedValue, 150);
			expect((screen.getByTestId("indicator").element() as HTMLElement).style.width).toBe("100%");
		});
	});

	describe("prop: locale", () => {
		it("sets the locale when formatting the value", async () => {
			// In German locale, numbers use dot as thousands separator and comma as decimal separator
			const expectedValue = new Intl.NumberFormat("de-DE").format(86.49);

			const screen = await render(MeterDemo, {
				value: 86.49,
				format: { style: "decimal", minimumFractionDigits: 2, maximumFractionDigits: 2 },
				locale: "de-DE",
				withValue: true,
			});

			await expect.element(screen.getByTestId("value")).toBeInTheDocument();
			expect(screen.getByTestId("value").element().textContent).toBe(expectedValue);
		});
	});
});
