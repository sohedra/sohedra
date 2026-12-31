// Slider in a Field: name and disabled from the Field, the field's touched, dirty and focused
// state, validation in each mode, the labels and description, and a Fieldset that disables it.

import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { changeValue } from "../../kit/kit-form.js";
import { nextTask, settle } from "../../kit/kit-frames.js";
import { tabTo } from "../../kit/kit-keyboard.js";
import SliderFieldset from "./fixtures/slider-fieldset.svelte";
import SliderInField, { type ThumbSpec } from "./fixtures/slider-in-field.svelte";
import SliderInFieldset from "./fixtures/slider-in-fieldset.svelte";

const ARROW_RIGHT = "ArrowRight";

describe("Slider.Root", () => {
	describe("Field", () => {
		it("should receive disabled prop from Field.Root", async () => {
			const screen = await render(SliderInField, {
				field: { disabled: true },
				root: { "data-testid": "root" },
			});

			const root = screen.getByTestId("root").element();
			await expect.element(root).toHaveAttribute("data-disabled", "");
		});

		it("should receive name prop from Field.Root", async () => {
			const screen = await render(SliderInField, { field: { name: "field-slider" } });

			await expect.element(screen.getByRole("slider")).toHaveAttribute("name", "field-slider");
		});

		it("[data-touched]", async () => {
			const screen = await render(SliderInField, { field: {}, root: { "data-testid": "root" } });

			const root = screen.getByTestId("root").element();
			const input = screen.getByRole("slider").element();

			dispatch(input, "focus");
			dispatch(input, "blur");

			await expect.element(root).toHaveAttribute("data-touched", "");
		});

		it("[data-touched] when the window loses focus, though the thumb stays the active element", async () => {
			const screen = await render(SliderInField, { field: {}, root: { "data-testid": "root" } });
			const root = screen.getByTestId("root").element();
			const input = screen.getByRole("slider").element() as HTMLInputElement;
			input.focus();
			await expect.element(root).toHaveAttribute("data-focused", "");

			// A browser's window blur: the element's blur, without a relatedTarget, then the window's.
			dispatch(input, "blur");
			dispatch(window, "blur");

			expect(document.activeElement).toBe(input);
			await expect.element(root).toHaveAttribute("data-touched", "");
			await expect.element(root).not.toHaveAttribute("data-focused");
		});

		it("[data-dirty]", async () => {
			const screen = await render(SliderInField, { field: {}, root: { "data-testid": "root" } });

			const root = screen.getByTestId("root").element();
			const input = screen.getByRole("slider").element();

			await expect.element(root).not.toHaveAttribute("data-dirty");

			changeValue(input, "value");

			await expect.element(root).toHaveAttribute("data-dirty", "");
		});

		it("[data-dirty] with a range value", async () => {
			const screen = await render(SliderInField, {
				field: {},
				root: { "data-testid": "root", defaultValue: [20, 40] },
				thumbs: [{ props: { index: 0 } }, { props: { index: 1 } }],
			});

			const root = screen.getByTestId("root").element();
			const [, input2] = screen.getByRole("slider").elements() as [HTMLElement, HTMLElement];

			await expect.element(root).not.toHaveAttribute("data-dirty");

			changeValue(input2!, "50");

			await expect.element(root).toHaveAttribute("data-dirty", "");

			changeValue(input2!, "40");

			await expect.element(root).not.toHaveAttribute("data-dirty");
		});

		it("[data-focused]", async () => {
			const screen = await render(SliderInField, { field: {}, root: { "data-testid": "root" } });

			const root = screen.getByTestId("root").element();
			const input = screen.getByRole("slider").element();

			await expect.element(root).not.toHaveAttribute("data-focused");

			dispatch(input, "focus");

			await expect.element(root).toHaveAttribute("data-focused", "");

			dispatch(input, "blur");

			await expect.element(root).not.toHaveAttribute("data-focused");
		});

		describe("[data-focused] without a blur event", () => {
			function thumbs(
				props: { firstMounted?: boolean; firstDisabled?: boolean; rangeValue?: boolean } = {},
			) {
				const { firstMounted = true, firstDisabled = false, rangeValue = false } = props;
				const list: ThumbSpec[] = [
					{ key: "first", show: firstMounted, props: { disabled: firstDisabled } },
				];
				if (rangeValue) {
					list.push({ key: "second" });
				}
				return {
					field: { "data-testid": "root" },
					root: { defaultValue: rangeValue ? [20, 40] : 20 },
					thumbs: list,
				};
			}

			it("is removed when the focused thumb becomes disabled", async () => {
				const screen = await render(SliderInField, thumbs());

				screen.getByRole("slider").element().focus();

				await settle();

				await expect.element(screen.getByTestId("root")).toHaveAttribute("data-focused", "");

				await screen.rerender(thumbs({ firstDisabled: true }));

				await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-focused");
			});

			it("is removed when the focused thumb unmounts", async () => {
				const screen = await render(SliderInField, thumbs());

				screen.getByRole("slider").element().focus();

				await settle();

				await expect.element(screen.getByTestId("root")).toHaveAttribute("data-focused", "");

				await screen.rerender(thumbs({ firstMounted: false }));

				await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-focused");
			});

			// A thumb's `blur` deliberately does nothing when focus moves to a sibling thumb, so a thumb
			// that once held focus must not assume it still owns the field's focused state.
			it("is kept when focus moved to a sibling before the first thumb is disabled", async () => {
				const screen = await render(SliderInField, thumbs({ rangeValue: true }));

				const [first, second] = screen.getByRole("slider").elements() as [HTMLElement, HTMLElement];

				first!.focus();

				await settle();
				second!.focus();
				await settle();

				await expect.element(screen.getByTestId("root")).toHaveAttribute("data-focused", "");

				await screen.rerender(thumbs({ rangeValue: true, firstDisabled: true }));

				await expect.element(screen.getByTestId("root")).toHaveAttribute("data-focused", "");
			});

			it("is kept when a sibling thumb is disabled or unmounted", async () => {
				const screen = await render(SliderInField, thumbs({ rangeValue: true }));

				screen.getByRole("slider").elements()[1]!.focus();

				await settle();

				await expect.element(screen.getByTestId("root")).toHaveAttribute("data-focused", "");

				await screen.rerender(thumbs({ rangeValue: true, firstDisabled: true }));

				await expect.element(screen.getByTestId("root")).toHaveAttribute("data-focused", "");

				await screen.rerender(
					thumbs({ rangeValue: true, firstDisabled: true, firstMounted: false }),
				);

				await expect.element(screen.getByTestId("root")).toHaveAttribute("data-focused", "");
			});
		});

		describe("prop: validate", () => {
			it("validationMode=onSubmit", async () => {
				const screen = await render(SliderInField, {
					form: {},
					field: { validate: (val: unknown) => ((val as number) > 90 ? "error" : null) },
					root: { defaultValue: 99, "data-testid": "root" },
					thumbs: [{ props: { "data-testid": "thumb" } }],
					error: true,
				});

				const root = screen.getByTestId("root").element();
				const thumb = screen.getByTestId("thumb").element();
				const input = screen.getByRole("slider").element();
				await expect.element(input).not.toHaveAttribute("aria-invalid");
				expect(screen.getByTestId("error").query()).toBe(null);

				changeValue(input, "98");
				await expect.element(input).not.toHaveAttribute("aria-invalid");
				expect(screen.getByTestId("error").query()).toBe(null);

				dispatch(screen.getByText("submit").element(), "click");
				await expect.element(input).toHaveAttribute("aria-invalid", "true");
				expect(screen.getByTestId("error").query()).not.toBe(null);
				await expect.element(root).toHaveAttribute("data-invalid");
				await expect.element(thumb).toHaveAttribute("data-invalid");

				changeValue(input, "10");
				await expect.element(input).not.toHaveAttribute("aria-invalid");
				expect(screen.getByTestId("error").query()).toBe(null);
				await expect.element(root).not.toHaveAttribute("data-invalid");
				await expect.element(input).not.toHaveAttribute("data-invalid");
				await expect.element(root).toHaveAttribute("data-valid");
				await expect.element(thumb).toHaveAttribute("data-valid");

				changeValue(input, "94");
				await expect.element(input).toHaveAttribute("aria-invalid", "true");
				expect(screen.getByTestId("error").query()).not.toBe(null);

				changeValue(input, "12");
				await expect.element(input).not.toHaveAttribute("aria-invalid");
				expect(screen.getByTestId("error").query()).toBe(null);
			});

			it("moves focus to the range input on invalid submit", async () => {
				const screen = await render(SliderInField, {
					form: {},
					field: { validate: () => "error" },
					root: { defaultValue: 50 },
				});

				const input = screen.getByRole("slider").element();
				await expect.element(input).not.toHaveFocus();

				dispatch(screen.getByText("submit").element(), "click");

				// Slider registers the range input as the field control, so invalid
				// submits focus the native input instead of the non-focusable wrapper.
				await expect.element(input).toHaveFocus();
			});

			it("validationMode=onBlur", async () => {
				const screen = await render(SliderInField, {
					field: {
						validationMode: "onBlur",
						validate: (value: unknown) => ((value as number) > 1 ? "error" : null),
					},
					error: true,
				});

				const input = screen.getByRole("slider").element();
				await expect.element(input).not.toHaveAttribute("aria-invalid");

				changeValue(input, "2");
				await expect.element(input).not.toHaveAttribute("aria-invalid");
				dispatch(input, "blur");
				await settle();
				await expect.element(input).toHaveAttribute("aria-invalid", "true");
			});

			it("validationMode=onBlur preserves single-element array values", async () => {
				const validate = vi.fn<(value: unknown) => null>(() => null);

				const screen = await render(SliderInField, {
					field: { validationMode: "onBlur", validate },
					root: { defaultValue: [25] },
				});

				dispatch(screen.getByRole("slider").element(), "blur");
				await nextTask();
				await settle();

				expect(validate.mock.calls[0]![0]).toEqual([25]);
			});

			it("validationMode=onChange", async () => {
				const screen = await render(SliderInField, {
					field: {
						validationMode: "onChange",
						validate: (value: unknown) => (Number(value) === 1 ? "error" : null),
					},
					root: { defaultValue: 0 },
				});

				const input = screen.getByRole("slider").element();
				await expect.element(input).not.toHaveAttribute("aria-invalid");

				changeValue(input, "1");
				await settle();
				await expect.element(input).toHaveAttribute("aria-invalid", "true");
			});

			it("validates once when changed by the user", async () => {
				const validate = vi.fn();

				const screen = await render(SliderInField, {
					field: { validationMode: "onChange", validate },
					root: { defaultValue: 0 },
				});

				tabTo(screen.getByRole("slider").element());
				await expect.element(screen.getByRole("slider")).toHaveFocus();

				await userEvent.keyboard(`[${ARROW_RIGHT}]`);
				await settle();

				expect(validate).toHaveBeenCalledTimes(1);
				expect(validate.mock.lastCall?.[0]).toBe(1);
			});

			it("validates once with an array value for range sliders when changed by the user", async () => {
				const validate = vi.fn();

				const screen = await render(SliderInField, {
					field: { validationMode: "onChange", validate },
					root: { defaultValue: [0, 5] },
					thumbs: [{ props: { index: 0 } }, { props: { index: 1 } }],
				});

				tabTo(screen.getByRole("slider").elements()[0]!);
				await expect.element(screen.getByRole("slider").elements()[0]!).toHaveFocus();

				await userEvent.keyboard(`[${ARROW_RIGHT}]`);
				await settle();

				expect(validate).toHaveBeenCalledTimes(1);
				expect(validate.mock.lastCall?.[0]).toEqual([1, 5]);
			});

			it("revalidates when the controlled value changes externally", async () => {
				const validateSpy = vi.fn((value: unknown) => (Number(value) === 5 ? "error" : null));

				const screen = await render(SliderInField, {
					field: { validationMode: "onChange", validate: validateSpy, name: "volume" },
					binding: true,
					initial: 0,
				});

				const slider = screen.getByRole("slider").element();
				const toggle = screen.getByText("Set externally").element();

				await expect.element(slider).not.toHaveAttribute("aria-invalid");
				const initialCallCount = validateSpy.mock.calls.length;

				dispatch(toggle, "click");
				await settle();

				expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
				expect(validateSpy.mock.lastCall?.[0]).toBe(5);
				await expect.element(slider).toHaveAttribute("aria-invalid", "true");
			});

			it("receives an array value for range sliders", async () => {
				const validateSpy = vi.fn();
				const onsubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
				const screen = await render(SliderInField, {
					form: { onsubmit },
					field: { validate: validateSpy },
					root: { defaultValue: [5, 12] },
					thumbs: [{ props: { index: 0 } }, { props: { index: 1 } }],
					error: true,
				});

				dispatch(screen.getByText("submit").element(), "click");
				expect(validateSpy.mock.calls.length).toBe(1);
				expect(validateSpy.mock.calls[0]![0]).toEqual([5, 12]);
				expect(onsubmit).toHaveBeenCalledTimes(1);
			});

			it("does not call validate on change when validationMode is omitted", async () => {
				const validateSpy = vi.fn();
				const screen = await render(SliderInField, {
					form: {},
					field: { validate: validateSpy },
					root: { defaultValue: 50 },
					control: { "data-testid": "control" },
					track: true,
					thumbs: [{ props: { "aria-label": "Value" } }],
				});

				expect(validateSpy.mock.calls.length).toBe(0);

				const sliderControl = screen.getByTestId("control").element();
				dispatch(sliderControl, "pointerdown", { buttons: 1, clientX: 10 });
				dispatch(sliderControl, "pointerup", { buttons: 1, clientX: 30 });

				expect(validateSpy.mock.calls.length).toBe(0);
			});
		});

		it("Field.Label", async () => {
			const screen = await render(SliderInField, { field: {}, fieldLabel: true });

			await expect
				.element(screen.getByRole("slider"))
				.toHaveAttribute("aria-labelledby", screen.getByTestId("label").element().id);
		});

		it("Slider.Label", async () => {
			const screen = await render(SliderInField, { sliderLabel: "" });

			await expect
				.element(screen.getByRole("slider"))
				.toHaveAttribute("aria-labelledby", screen.getByTestId("label").element().id);
		});

		it("Slider.Label focuses slider on click", async () => {
			const screen = await render(SliderInField, { sliderLabel: "Volume" });

			await userEvent.click(screen.getByTestId("label").element());

			await expect.element(screen.getByRole("slider")).toHaveFocus();
		});

		it("Slider.Label does not focus a thumb on click for range sliders", async () => {
			const screen = await render(SliderInField, {
				root: { defaultValue: [20, 80] },
				sliderLabel: "Price range",
				track: true,
				thumbs: [
					{ props: { "aria-label": "Minimum price" } },
					{ props: { "aria-label": "Maximum price" } },
				],
			});

			await userEvent.click(screen.getByTestId("label").element());

			const [minimumSlider, maximumSlider] = screen.getByRole("slider").elements() as [
				HTMLElement,
				HTMLElement,
			];
			await expect.element(minimumSlider).not.toHaveFocus();
			await expect.element(maximumSlider).not.toHaveFocus();
		});

		it("does not set aria-labelledby when getAriaLabel is provided", async () => {
			const screen = await render(SliderInField, {
				root: { defaultValue: [20, 80] },
				sliderLabel: "Price range",
				track: true,
				thumbs: [
					{ props: { getAriaLabel: () => "Minimum price" } },
					{ props: { getAriaLabel: () => "Maximum price" } },
				],
			});

			const [minimumSlider, maximumSlider] = screen.getByRole("slider").elements() as [
				HTMLElement,
				HTMLElement,
			];
			await expect.element(minimumSlider).toHaveAttribute("aria-label", "Minimum price");
			await expect.element(maximumSlider).toHaveAttribute("aria-label", "Maximum price");
			await expect.element(minimumSlider).not.toHaveAttribute("aria-labelledby");
			await expect.element(maximumSlider).not.toHaveAttribute("aria-labelledby");
		});

		it("does not set fallback aria-labelledby when no label is rendered", async () => {
			const screen = await render(SliderInField, {
				thumbs: [{ props: { "aria-label": "Volume" } }],
			});

			await expect.element(screen.getByRole("slider")).not.toHaveAttribute("aria-labelledby");
		});

		it("updates Slider.Label linkage when root id changes", async () => {
			const screen = await render(SliderInField, {
				root: { id: "first", defaultValue: 30, "data-testid": "root" },
				sliderLabel: "Volume",
				track: true,
			});

			await screen.rerender({ root: { id: "second", defaultValue: 30, "data-testid": "root" } });

			const slider = screen.getByRole("slider").element();
			await expect.element(slider).toHaveAttribute("aria-labelledby", "second-label");

			const root = screen.getByTestId("root").element();
			await expect.element(root).toHaveAttribute("id", "second");
			await expect.element(screen.getByTestId("label")).toHaveAttribute("id", "second-label");
			await expect.element(root).toHaveAttribute("aria-labelledby", "second-label");
		});

		it("Field.Description", async () => {
			const screen = await render(SliderInField, {
				field: {},
				root: { "data-testid": "slider", "aria-describedby": "external-description" },
				thumbs: [],
				description: true,
			});

			await expect
				.element(screen.getByTestId("slider"))
				.toHaveAttribute(
					"aria-describedby",
					`external-description ${screen.getByTestId("description").element().id}`,
				);
		});
	});

	describe("Fieldset.Root", () => {
		it("passes disabled to a rendered Slider", async () => {
			const screen = await render(SliderFieldset);

			await expect.element(screen.getByTestId("slider-control")).toHaveAttribute("data-disabled");
		});

		it("disables a Slider in it, outside a Field: no press on the track moves it", async () => {
			// Dispatched pointer events have no pointer the browser could capture.
			const spies = [
				vi.spyOn(Element.prototype, "setPointerCapture").mockImplementation(() => {}),
				vi.spyOn(Element.prototype, "hasPointerCapture").mockReturnValue(false),
				vi.spyOn(Element.prototype, "releasePointerCapture").mockImplementation(() => {}),
			];
			onTestFinished(() => spies.forEach((spy) => spy.mockRestore()));
			const onValueChange = vi.fn();
			const screen = await render(SliderInFieldset, { disabled: true, onValueChange });
			const control = screen.getByTestId("control").element();
			vi.spyOn(control, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 10));

			await expect.element(screen.getByTestId("root")).toHaveAttribute("data-disabled");
			await expect.element(screen.getByTestId("thumb")).toHaveAttribute("data-disabled");
			await expect.element(screen.getByRole("slider")).toHaveAttribute("disabled");

			dispatch(control, "pointerdown", { buttons: 1, clientX: 80 });
			dispatch(control, "pointerup", { buttons: 1, clientX: 80 });

			expect(onValueChange).not.toHaveBeenCalled();
			await expect.element(screen.getByRole("slider")).toHaveAttribute("aria-valuenow", "20");
		});

		it("leaves a Slider in an enabled one enabled", async () => {
			const screen = await render(SliderInFieldset, { disabled: false });

			await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-disabled");
		});
	});
});
