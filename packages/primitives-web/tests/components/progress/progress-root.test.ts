// Progress.Root: its ARIA value attributes and label link, every part's status through the cycle,
// the range and its clamping, getAriaValueText, `format` and `locale`. Text, styles and the parts'
// attributes are read with a plain `expect` once an assertion on the bar before them passed.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import ProgressDemo from "./fixtures/progress-demo.svelte";
import ProgressUnit from "./fixtures/progress-unit.svelte";

/** The element a locator finds, for a plain read. */
function el(locator: Locator): HTMLElement {
	return locator.element() as HTMLElement;
}

/** No element or text inside, only the anchors Svelte keeps. */
function expectEmpty(element: HTMLElement) {
	expect(element.children).toHaveLength(0);
	expect(element.textContent).toBe("");
}

function formatPercent(value: number) {
	return value.toLocaleString(undefined, { style: "percent" });
}

const testProgress = {
	label: "Upload progress",
	withValue: true,
	withIndicator: true,
};

describe("Progress.Root", () => {
	describe("ARIA attributes", () => {
		it("sets the correct aria attributes", async () => {
			const screen = await render(ProgressDemo, {
				value: 30,
				label: "Downloading",
				withValue: true,
				withIndicator: true,
			});

			const progressbar = screen.getByRole("progressbar");
			const label = screen.getByText("Downloading");

			await expect.element(progressbar).toHaveAttribute("aria-valuenow", "30");
			await expect.element(progressbar).toHaveAttribute("aria-valuemin", "0");
			await expect.element(progressbar).toHaveAttribute("aria-valuemax", "100");
			await expect
				.element(progressbar)
				.toHaveAttribute("aria-valuetext", (0.3).toLocaleString(undefined, { style: "percent" }));
			expect(el(progressbar).getAttribute("aria-labelledby")).toBe(el(label).getAttribute("id"));
		});

		it("updates aria-valuenow when the value changes", async () => {
			const screen = await render(ProgressDemo, { ...testProgress, value: 50 });
			const progressbar = screen.getByRole("progressbar");
			await screen.rerender({ value: 77 });
			await expect.element(progressbar).toHaveAttribute("aria-valuenow", "77");
		});
	});

	describe("data attributes", () => {
		it("keeps every composed part synchronized through the status cycle", async () => {
			const screen = await render(ProgressDemo, { ...testProgress, value: null });
			const progressbar = screen.getByRole("progressbar");
			const value = screen.getByTestId("value");
			const indicator = screen.getByTestId("indicator");
			const parts = [
				progressbar,
				screen.getByTestId("label"),
				value,
				screen.getByTestId("track"),
				indicator,
			];

			await expect.element(progressbar).not.toHaveAttribute("aria-valuenow");
			await expect.element(progressbar).toHaveAttribute("aria-valuetext", "indeterminate progress");
			parts.forEach((part) => {
				expect(el(part)).toHaveAttribute("data-indeterminate");
				expect(el(part)).not.toHaveAttribute("data-progressing");
				expect(el(part)).not.toHaveAttribute("data-complete");
			});
			expectEmpty(el(value));
			expect(el(indicator).style.width).toBe("");

			await screen.rerender({ value: 50 });
			await expect.element(progressbar).toHaveAttribute("aria-valuenow", "50");
			parts.forEach((part) => {
				expect(el(part)).not.toHaveAttribute("data-indeterminate");
				expect(el(part)).toHaveAttribute("data-progressing");
				expect(el(part)).not.toHaveAttribute("data-complete");
			});
			expect(el(value).textContent).toBe(formatPercent(0.5));
			expect(el(indicator).style.width).toBe("50%");

			await screen.rerender({ value: 100 });
			await expect.element(progressbar).toHaveAttribute("aria-valuenow", "100");
			parts.forEach((part) => {
				expect(el(part)).not.toHaveAttribute("data-indeterminate");
				expect(el(part)).not.toHaveAttribute("data-progressing");
				expect(el(part)).toHaveAttribute("data-complete");
			});
			expect(el(value).textContent).toBe(formatPercent(1));
			expect(el(indicator).style.width).toBe("100%");

			await screen.rerender({ value: null });
			await expect.element(progressbar).not.toHaveAttribute("aria-valuenow");
			await expect.element(progressbar).toHaveAttribute("aria-valuetext", "indeterminate progress");
			parts.forEach((part) => {
				expect(el(part)).toHaveAttribute("data-indeterminate");
				expect(el(part)).not.toHaveAttribute("data-progressing");
				expect(el(part)).not.toHaveAttribute("data-complete");
			});
			expectEmpty(el(value));
			expect(el(indicator).style.width).toBe("");
		});
	});

	describe("range", () => {
		it("normalizes the formatted value, aria-valuetext, and indicator within a custom range", async () => {
			const expected = (0.5).toLocaleString(undefined, { style: "percent" });

			const screen = await render(ProgressDemo, {
				min: 20,
				max: 40,
				value: 30,
				withValue: true,
				withIndicator: true,
			});

			const progressbar = screen.getByRole("progressbar");
			await expect.element(progressbar).toHaveAttribute("aria-valuetext", expected);
			expect(el(screen.getByTestId("indicator")).style.width).toBe("50%");
			expect(el(screen.getByTestId("value")).textContent).toBe(expected);
		});

		it("clamps aria-valuenow, the value text, and the indicator when the value overshoots max", async () => {
			const expected = (1).toLocaleString(undefined, { style: "percent" });

			const screen = await render(ProgressDemo, {
				min: 0,
				max: 40,
				value: 50,
				withValue: true,
				withIndicator: true,
			});

			const progressbar = screen.getByRole("progressbar");
			await expect.element(progressbar).toHaveAttribute("aria-valuenow", "40");
			await expect.element(progressbar).toHaveAttribute("aria-valuemax", "40");
			await expect.element(progressbar).toHaveAttribute("aria-valuetext", expected);
			expect(el(screen.getByTestId("value")).textContent).toBe(expected);
			expect(el(screen.getByTestId("indicator")).style.width).toBe("100%");
		});

		it("clamps aria-valuenow, the value text, and the indicator when the value undershoots min", async () => {
			const expected = (0).toLocaleString(undefined, { style: "percent" });

			const screen = await render(ProgressDemo, {
				min: 20,
				max: 40,
				value: 10,
				withValue: true,
				withIndicator: true,
			});

			const progressbar = screen.getByRole("progressbar");
			await expect.element(progressbar).toHaveAttribute("aria-valuenow", "20");
			await expect.element(progressbar).toHaveAttribute("aria-valuemin", "20");
			await expect.element(progressbar).toHaveAttribute("aria-valuetext", expected);
			expect(el(screen.getByTestId("value")).textContent).toBe(expected);
			expect(el(screen.getByTestId("indicator")).style.width).toBe("0%");
		});

		it.each([
			{ value: 50, expectedValue: 40 },
			{ value: 10, expectedValue: 20 },
		])(
			"formats the clamped value $expectedValue when a custom-formatted value $value is outside the range",
			async ({ value, expectedValue }) => {
				const format: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };
				const expected = new Intl.NumberFormat(undefined, format).format(expectedValue);
				const getAriaValueText = vi.fn((formattedValue: string, rawValue: number | null) => {
					return `${formattedValue} (raw: ${rawValue})`;
				});

				const screen = await render(ProgressDemo, {
					min: 20,
					max: 40,
					value,
					format,
					getAriaValueText,
					withValue: true,
				});

				const progressbar = screen.getByRole("progressbar");
				await expect.element(progressbar).toHaveAttribute("aria-valuenow", String(expectedValue));
				await expect
					.element(progressbar)
					.toHaveAttribute("aria-valuetext", `${expected} (raw: ${value})`);
				expect(el(screen.getByTestId("value")).textContent).toBe(expected);
				expect(getAriaValueText).toHaveBeenLastCalledWith(expected, value);
			},
		);

		it("reports complete when the value reaches or exceeds max", async () => {
			const screen = await render(ProgressDemo, {
				min: 0,
				max: 40,
				value: 45,
				withIndicator: true,
			});

			await expect.element(screen.getByRole("progressbar")).toHaveAttribute("data-complete");
		});

		it("normalizes aria attributes when min equals max", async () => {
			const expected = (0).toLocaleString(undefined, { style: "percent" });

			const screen = await render(ProgressDemo, {
				min: 5,
				max: 5,
				value: 5,
				withValue: true,
				withIndicator: true,
			});

			const progressbar = screen.getByRole("progressbar");
			await expect.element(progressbar).toHaveAttribute("aria-valuenow", "5");
			await expect.element(progressbar).toHaveAttribute("aria-valuetext", expected);
			expect(el(screen.getByTestId("value")).textContent).toBe(expected);
			expect(el(screen.getByTestId("indicator")).style.width).toBe("0%");
		});

		it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
			"keeps non-finite value %s indeterminate",
			async (value) => {
				const screen = await render(ProgressDemo, { ...testProgress, value });

				const progressbar = screen.getByRole("progressbar");
				await expect.element(progressbar).toHaveAttribute("data-indeterminate");
				await expect.element(progressbar).not.toHaveAttribute("aria-valuenow");
				await expect
					.element(progressbar)
					.toHaveAttribute("aria-valuetext", "indeterminate progress");
				expectEmpty(el(screen.getByTestId("value")));
				expect(el(screen.getByTestId("indicator")).style.width).toBe("");
			},
		);
	});

	describe("prop: getAriaValueText", () => {
		it("re-reads the state an inline getAriaValueText reads", async () => {
			const screen = await render(ProgressUnit);
			const element = screen.getByRole("progressbar");
			await expect
				.element(element)
				.toHaveAttribute("aria-valuetext", `${formatPercent(0.3)} of GB`);

			await userEvent.click(screen.getByRole("button", { name: "Switch unit" }));

			await expect
				.element(element)
				.toHaveAttribute("aria-valuetext", `${formatPercent(0.3)} of TB`);
		});

		it("receives the formatted and raw values for determinate and indeterminate states", async () => {
			const getAriaValueText = vi.fn((formattedValue: string | null, value: number | null) =>
				value == null ? "Waiting to start" : `${formattedValue} uploaded`,
			);

			const screen = await render(ProgressDemo, {
				value: 30,
				getAriaValueText,
				withValue: true,
			});

			const progressbar = screen.getByRole("progressbar");
			const formattedValue = formatPercent(0.3);
			await expect
				.element(progressbar)
				.toHaveAttribute("aria-valuetext", `${formattedValue} uploaded`);
			expect(getAriaValueText).toHaveBeenLastCalledWith(formattedValue, 30);
			expect(el(screen.getByTestId("value")).textContent).toBe(formattedValue);

			await screen.rerender({ value: null });

			await expect.element(progressbar).toHaveAttribute("aria-valuetext", "Waiting to start");
			expect(getAriaValueText).toHaveBeenLastCalledWith("", null);
			expectEmpty(el(screen.getByTestId("value")));
		});
	});

	describe("prop: format", () => {
		it("formats the value", async () => {
			const format: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };
			function formatValue(v: number) {
				return new Intl.NumberFormat(undefined, format).format(v);
			}

			const screen = await render(ProgressDemo, {
				value: 30,
				format,
				withValue: true,
				withIndicator: true,
			});

			const value = screen.getByTestId("value");
			const progressbar = screen.getByRole("progressbar");
			await expect.element(progressbar).toHaveAttribute("aria-valuetext", formatValue(30));
			expect(el(value).textContent).toBe(formatValue(30));
		});

		it("reflects format changes without lagging a commit", async () => {
			const usd: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };
			const eur: Intl.NumberFormatOptions = { style: "currency", currency: "EUR" };
			function formatValue(v: number, options: Intl.NumberFormatOptions) {
				return new Intl.NumberFormat(undefined, options).format(v);
			}

			const screen = await render(ProgressDemo, {
				value: 30,
				format: usd,
				withValue: true,
			});

			const value = screen.getByTestId("value");
			await expect.element(value).toBeInTheDocument();
			expect(el(value).textContent).toBe(formatValue(30, usd));

			await screen.rerender({ format: eur });
			await expect.element(value).not.toHaveTextContent(formatValue(30, usd));
			expect(el(value).textContent).toBe(formatValue(30, eur));
		});
	});

	describe("prop: locale", () => {
		it("sets the locale when formatting the value", async () => {
			// In German locale, numbers use dot as thousands separator and comma as decimal separator
			const expectedValue = new Intl.NumberFormat("de-DE").format(70.51);

			const screen = await render(ProgressDemo, {
				value: 70.51,
				format: { style: "decimal", minimumFractionDigits: 2, maximumFractionDigits: 2 },
				locale: "de-DE",
				withValue: true,
			});

			await expect.element(screen.getByTestId("value")).toHaveTextContent(expectedValue);
		});
	});
});
