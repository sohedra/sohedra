// Slider.Thumb: its index, the ARIA it forwards to its input, its own disabled, key handling a
// user's onkeydown can stop, the input's change, tabindex, children, inputRef, and the stacking.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { changeValue } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import { tabTo } from "../../kit/kit-keyboard.js";
import SliderDemo from "./fixtures/slider-demo.svelte";
import SliderInputRef from "./fixtures/slider-input-ref.svelte";
import SliderThumbRender from "./fixtures/slider-thumb-render.svelte";

// Dispatched pointer events have no pointer the browser could capture.
beforeEach(() => {
	const spies = [
		vi.spyOn(Element.prototype, "setPointerCapture").mockImplementation(() => {}),
		vi.spyOn(Element.prototype, "hasPointerCapture").mockReturnValue(false),
		vi.spyOn(Element.prototype, "releasePointerCapture").mockImplementation(() => {}),
	];
	return () => spies.forEach((spy) => spy.mockRestore());
});

const USD_NUMBER_FORMAT: Intl.NumberFormatOptions = {
	style: "currency",
	currency: "USD",
};

describe("Slider.Thumb", () => {
	it("sets the thumb index data attribute", async () => {
		const screen = await render(SliderDemo, {
			track: false,
			defaultValue: 50,
			thumbs: [{ "data-testid": "thumb" }],
		});

		await expect.element(screen.getByTestId("thumb")).toHaveAttribute("data-index", "0");
	});

	describe("ARIA attributes", () => {
		it.each([
			{ attr: "aria-label" },
			{ attr: "aria-labelledby" },
			{ attr: "aria-describedby" },
			{ attr: "aria-valuetext" },
		])("forwards $attr to the input", async ({ attr }) => {
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				thumbs: [{ [attr]: "test" }],
			});
			await expect.element(screen.getByRole("slider")).toHaveAttribute(attr, "test");
		});

		it("prefers getAriaValueText over a direct aria-valuetext prop", async () => {
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				thumbs: [
					{
						"aria-valuetext": "ignored",
						getAriaValueText: (formatted) => `${formatted} percent`,
					},
				],
			});
			await expect
				.element(screen.getByRole("slider"))
				.toHaveAttribute("aria-valuetext", "50 percent");
		});
	});

	describe("prop: disabled", () => {
		it("renders data-disabled on a thumb disabled on its own", async () => {
			const screen = await render(SliderDemo, {
				defaultValue: 50,
				track: false,
				thumbs: [{ disabled: true, "data-testid": "thumb" }],
			});

			await expect.element(screen.getByTestId("thumb")).toHaveAttribute("data-disabled");
			await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-disabled");
		});
	});

	describe("prop: onkeydown", () => {
		it("forwards key events that the slider does not handle", async () => {
			const handleKeyDown = vi.fn();
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				thumbs: [{ onkeydown: handleKeyDown }],
			});

			const slider = screen.getByRole("slider").element();
			slider.focus();
			await settle();
			dispatch(slider, "keydown", { key: "Enter" });
			expect(handleKeyDown).toHaveBeenCalledTimes(1);
		});

		it.each([{ key: "ArrowRight" }, { key: "PageUp" }])(
			"forwards handled $key key events",
			async ({ key }) => {
				const handleKeyDown = vi.fn();
				const screen = await render(SliderDemo, {
					track: false,
					defaultValue: 50,
					thumbs: [{ onkeydown: handleKeyDown }],
				});

				const slider = screen.getByRole("slider").element();
				slider.focus();
				await settle();
				dispatch(slider, "keydown", { key });

				expect(handleKeyDown).toHaveBeenCalledTimes(1);
			},
		);

		it("allows preventing the internal key handling", async () => {
			const handleKeyDown = vi.fn((event: KeyboardEvent) => {
				event.preventDefault();
			});

			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				thumbs: [{ onkeydown: handleKeyDown }],
			});

			const slider = screen.getByRole("slider").element();
			slider.focus();
			await settle();
			dispatch(slider, "keydown", { key: "ArrowRight" });

			expect(handleKeyDown).toHaveBeenCalledTimes(1);
			await expect.element(slider).toHaveAttribute("aria-valuenow", "50");
		});

		it("does not commit NaN when more thumbs are rendered than values", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();

			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: [10, 20],
				onValueChange,
				onValueCommitted,
				thumbs: [{}, {}, {}],
			});

			const extraThumb = screen.getByRole("slider").elements()[2]!;
			extraThumb.focus();
			await settle();
			dispatch(extraThumb, "keydown", { key: "ArrowRight" });

			expect(onValueChange).not.toHaveBeenCalled();
			expect(onValueCommitted).not.toHaveBeenCalled();
		});
	});

	describe("change", () => {
		it("handles change events", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				onValueChange: handleValueChange,
			});

			const slider = screen.getByRole("slider").element();
			await expect.element(slider).toHaveAttribute("aria-valuenow", "50");
			changeValue(slider, "51");
			expect(handleValueChange.mock.calls.length).toBe(1);
			await expect.element(slider).toHaveAttribute("aria-valuenow", "51");
		});

		it("does not change the value beyond min and max", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				min: 40,
				max: 60,
				onValueChange: handleValueChange,
			});

			const slider = screen.getByRole("slider").element();
			await expect.element(slider).toHaveAttribute("aria-valuenow", "50");

			changeValue(slider, "30");
			await expect.element(slider).toHaveAttribute("aria-valuenow", "40");
			expect(handleValueChange.mock.calls.length).toBe(1);
			changeValue(slider, "30");
			expect(handleValueChange.mock.calls.length).toBe(1);

			changeValue(slider, "70");
			await expect.element(slider).toHaveAttribute("aria-valuenow", "60");
			expect(handleValueChange.mock.calls.length).toBe(2);
			changeValue(slider, "70");
			expect(handleValueChange.mock.calls.length).toBe(2);
		});

		it("handles non-integer values", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				min: -100,
				max: 100,
				step: 0.00000001,
				onValueChange: handleValueChange,
			});

			const slider = screen.getByRole("slider").element();
			await expect.element(slider).toHaveAttribute("aria-valuenow", "50");
			await expect.element(slider).toHaveAttribute("step", "1e-8");

			changeValue(slider, "51.1");
			await expect.element(slider).toHaveAttribute("aria-valuenow", "51.1");

			changeValue(slider, "0.00000005");
			await expect.element(slider).toHaveAttribute("aria-valuenow", "5e-8");

			changeValue(slider, "1e-7");
			await expect.element(slider).toHaveAttribute("aria-valuenow", "1e-7");
		});
	});

	describe("prop: tabindex", () => {
		it("does not apply tabindex to the thumb element by default", async () => {
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				thumbs: [{ "data-testid": "thumb" }],
			});

			await expect.element(screen.getByTestId("thumb")).not.toHaveAttribute("tabindex");
			expect(screen.getByRole("slider").element()).toHaveProperty("tabIndex", 0);
		});

		it("can be removed from the tab sequence", async () => {
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				thumbs: [{ tabindex: -1 }],
			});

			expect(screen.getByRole("slider").element()).toHaveProperty("tabIndex", -1);
			await expect.element(document.body).toHaveFocus();
			await userEvent.keyboard("[Tab]");
			await expect.element(document.body).toHaveFocus();
		});
	});

	describe("prop: children", () => {
		it("renders the nested input as a sibling to children", async () => {
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				thumbs: [{ "data-testid": "thumb" }],
				child: true,
			});

			const thumb = screen.getByTestId("thumb").element();
			expect(thumb.querySelector('input[type="range"]')).toBe(screen.getByRole("slider").element());
			expect(thumb.querySelector('[data-testid="child"]')).toBe(
				screen.getByTestId("child").element(),
			);
		});

		it.each(["short", "long"] as const)(
			"renders the nested input when using the %s form render prop",
			async (form) => {
				const screen = await render(SliderThumbRender, { form });

				const thumb = screen.getByTestId("thumb").element();
				expect(thumb.querySelector('input[type="range"]')).toBe(
					screen.getByRole("slider").element(),
				);
				expect(thumb.querySelector('[data-testid="child"]')).toBe(
					screen.getByTestId("child").element(),
				);
			},
		);
	});

	describe("prop: inputRef", () => {
		it("can focus the input element", async () => {
			const screen = await render(SliderInputRef);

			await expect.element(document.body).toHaveFocus();
			await userEvent.click(screen.getByText("Button").element());
			await expect.element(screen.getByRole("slider")).toHaveFocus();
		});
	});

	it("preserves the grab offset when dragging a vertical thumb", async () => {
		const onValueChange = vi.fn();

		const screen = await render(SliderDemo, {
			track: false,
			defaultValue: 50,
			orientation: "vertical",
			onValueChange,
			thumbs: [{ "data-testid": "thumb" }],
		});

		const control = screen.getByTestId("control").element();
		const thumb = screen.getByTestId("thumb").element();
		vi.spyOn(control, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 10, 100));
		vi.spyOn(thumb, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 40, 10, 20));

		dispatch(thumb, "pointerdown", { button: 0, buttons: 1, clientX: 5, clientY: 60 });
		dispatch(document.body, "pointermove", { buttons: 1, clientX: 5, clientY: 80 });

		expect(onValueChange).toHaveBeenLastCalledWith(
			30,
			expect.objectContaining({ activeThumbIndex: 0, reason: "drag" }),
		);
	});

	describe("stacking order", () => {
		it("relies on DOM order before any thumb is used", async () => {
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: [20, 20],
				thumbs: [{ "data-testid": "thumb-0" }, { "data-testid": "thumb-1" }],
			});

			expect(screen.getByTestId("thumb-0").element().style.zIndex).toBe("");
			expect(screen.getByTestId("thumb-1").element().style.zIndex).toBe("");
		});

		it("keeps the most recently active thumb on top after focus moves away", async () => {
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: [20, 20],
				thumbs: [{ "data-testid": "thumb-0" }, { "data-testid": "thumb-1" }],
			});

			const [thumb0, thumb1] = [
				screen.getByTestId("thumb-0").element(),
				screen.getByTestId("thumb-1").element(),
			];

			tabTo(screen.getByRole("slider").elements()[0]!);
			await expect.element(screen.getByRole("slider").elements()[0]!).toHaveFocus();
			expect(thumb0.style.zIndex).toBe("2");

			tabTo(screen.getByRole("slider").elements()[1]!);
			await expect.element(screen.getByRole("slider").elements()[1]!).toHaveFocus();
			expect(thumb1.style.zIndex).toBe("2");

			tabTo(null);
			await expect.element(document.body).toHaveFocus();
			expect(thumb1.style.zIndex).toBe("1");
			expect(thumb0.style.zIndex).toBe("");
		});
	});

	describe("prop: format", () => {
		it("formats the value", async () => {
			function formatValue(v: number) {
				return new Intl.NumberFormat(undefined, USD_NUMBER_FORMAT).format(v);
			}

			const screen = await render(SliderDemo, {
				withValue: true,
				defaultValue: 50,
				format: USD_NUMBER_FORMAT,
			});

			const value = screen.getByTestId("value").element();
			const slider = screen.getByRole("slider").element();
			expect(value.textContent).toBe(formatValue(50));
			await expect.element(slider).toHaveAttribute("aria-valuetext", formatValue(50));
		});

		it("recomputes the thumb aria text when the format option changes", async () => {
			function formatValue(v: number) {
				return new Intl.NumberFormat(undefined, USD_NUMBER_FORMAT).format(v);
			}

			const screen = await render(SliderDemo, { defaultValue: 50 });

			const slider = screen.getByRole("slider").element();
			await expect.element(slider).not.toHaveAttribute("aria-valuetext");

			await screen.rerender({ format: USD_NUMBER_FORMAT });

			await expect.element(slider).toHaveAttribute("aria-valuetext", formatValue(50));
		});

		it("formats range values", async () => {
			function formatValue(v: number) {
				return new Intl.NumberFormat(undefined, USD_NUMBER_FORMAT).format(v);
			}

			const screen = await render(SliderDemo, {
				withValue: true,
				thumbs: 2,
				defaultValue: [50, 75],
				format: USD_NUMBER_FORMAT,
			});

			const value = screen.getByTestId("value").element();
			expect(value.textContent).toBe(`${formatValue(50)} – ${formatValue(75)}`);
			const [slider1, slider2] = screen.getByRole("slider").elements() as [
				HTMLElement,
				HTMLElement,
			];
			await expect
				.element(slider1)
				.toHaveAttribute("aria-valuetext", `${formatValue(50)} start range`);
			await expect
				.element(slider2)
				.toHaveAttribute("aria-valuetext", `${formatValue(75)} end range`);
		});
	});

	describe("prop: locale", () => {
		it("sets the locale when formatting a single value", async () => {
			const format: Intl.NumberFormatOptions = {
				style: "decimal",
				minimumFractionDigits: 2,
				maximumFractionDigits: 2,
			};
			const expectedValue = new Intl.NumberFormat("de-DE", format).format(70.51);

			const screen = await render(SliderDemo, {
				withValue: true,
				value: 70.51,
				format,
				step: 0.01,
				locale: "de-DE",
			});

			await expect.element(screen.getByTestId("value")).toHaveTextContent(expectedValue);
		});

		it("sets the locale when formatting a range value", async () => {
			const format: Intl.NumberFormatOptions = {
				style: "decimal",
				minimumFractionDigits: 2,
				maximumFractionDigits: 2,
			};
			const expectedValue = `${new Intl.NumberFormat("de-DE", format).format(24.8)} – ${new Intl.NumberFormat("de-DE", format).format(70.51)}`;

			const screen = await render(SliderDemo, {
				withValue: true,
				thumbs: 2,
				value: [24.8, 70.51],
				format,
				step: 0.01,
				locale: "de-DE",
			});

			await expect.element(screen.getByTestId("value")).toHaveTextContent(expectedValue);
		});
	});
});
