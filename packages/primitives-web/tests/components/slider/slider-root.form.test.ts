// Slider in a form: the submitted values of a thumb and a range, an external form, external
// errors cleared on change, a native reset back to defaultValue, and the `input` and `change`
// events a thumb's range input fires for the user's changes and not otherwise.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { changeValue, recordInputEvents } from "../../kit/kit-form.js";
import { tabTo } from "../../kit/kit-keyboard.js";
import { holdPointer } from "../../kit/kit-pointer.js";
import SliderInField from "./fixtures/slider-in-field.svelte";
import SliderInForm from "./fixtures/slider-in-form.svelte";

const USD_NUMBER_FORMAT: Intl.NumberFormatOptions = {
	style: "currency",
	currency: "USD",
};

/**
 * An `onsubmit` spy that keeps the page from loading and returns the form's entry for `name`
 * (`null` when the form has none).
 */
function formDataSpy(name: string) {
	return vi.fn((event: SubmitEvent) => {
		event.preventDefault();
		return new FormData(event.currentTarget as HTMLFormElement).get(name);
	});
}

/** The named entries of the slider's form. */
const formData = () => new FormData(page.getByTestId("form").element() as HTMLFormElement);

describe("Slider.Root", () => {
	describe("Form", () => {
		it("clears external errors on change", async () => {
			const screen = await render(SliderInField, {
				form: { errors: { test: "test" } },
				field: { name: "test", "data-testid": "field" },
				root: { "data-testid": "slider", defaultValue: 50 },
				showValue: true,
				track: true,
				thumbs: [{ props: { "data-testid": "thumb" } }],
				error: true,
			});

			const slider = screen.getByRole("slider").element();

			await expect.element(slider).toHaveAttribute("aria-invalid", "true");
			await expect.element(screen.getByTestId("error")).toHaveTextContent("test");

			tabTo(slider);
			await expect.element(slider).toHaveFocus();

			await userEvent.keyboard(`{Shift>}{ArrowRight}`);

			await expect.element(slider).not.toHaveAttribute("aria-invalid");
			expect(screen.getByTestId("error").query()).toBe(null);
		});

		describe("form submission", () => {
			it("should include the slider value", async () => {
				const onsubmit = formDataSpy("slider");
				const screen = await render(SliderInField, {
					form: { onsubmit },
					field: { name: "slider" },
					root: { defaultValue: 25, format: USD_NUMBER_FORMAT },
				});

				const submit = screen.getByRole("button").element();
				dispatch(submit, "click");

				expect(onsubmit).toHaveBeenCalledTimes(1);
				expect(onsubmit.mock.results.at(-1)?.value).toBe("25");
			});

			it("should include range slider value", async () => {
				let entries: FormDataEntryValue[] = [];
				const onsubmit = vi.fn((event: SubmitEvent) => {
					event.preventDefault();
					entries = new FormData(event.currentTarget as HTMLFormElement).getAll("slider");
				});
				const screen = await render(SliderInField, {
					form: { onsubmit },
					field: { name: "slider" },
					root: { defaultValue: [25, 50], format: USD_NUMBER_FORMAT },
					thumbs: [{}, {}],
				});

				const submit = screen.getByRole("button").element();
				dispatch(submit, "click");

				expect(onsubmit).toHaveBeenCalledTimes(1);
				expect(entries).toEqual(["25", "50"]);
			});

			it("submits clamped range slider values to onFormSubmit", async () => {
				const handleSubmit = vi.fn();

				const screen = await render(SliderInField, {
					form: { onFormSubmit: handleSubmit },
					field: { name: "slider" },
					root: { defaultValue: [19, 41], min: 20, max: 40 },
					thumbs: [{}, {}],
				});

				const submit = screen.getByRole("button").element();
				dispatch(submit, "click");

				expect(handleSubmit).toHaveBeenCalledWith(
					{ slider: [20, 40] },
					expect.objectContaining({ reason: "none" }),
				);
			});

			it("submits a clamped single-thumb slider value to onFormSubmit", async () => {
				const handleSubmit = vi.fn();

				const screen = await render(SliderInField, {
					form: { onFormSubmit: handleSubmit },
					field: { name: "slider" },
					root: { defaultValue: 5, min: 20, max: 40 },
				});

				const submit = screen.getByRole("button").element();
				dispatch(submit, "click");

				expect(handleSubmit).toHaveBeenCalledWith(
					{ slider: 20 },
					expect.objectContaining({ reason: "none" }),
				);
			});

			it("submits to an external form when `form` is provided", async () => {
				const onsubmit = formDataSpy("slider");

				const screen = await render(SliderInField, {
					externalForm: { onsubmit },
					root: { name: "slider", form: "external-form", defaultValue: 25 },
				});

				dispatch(screen.getByRole("button").element(), "click");

				expect(onsubmit.mock.results.at(-1)?.value).toBe("25");
			});
		});
	});

	it("restores defaultValue on a form reset without calling onValueChange", async () => {
		const onValueChange = vi.fn();
		const screen = await render(SliderInForm, { defaultValue: 20, onValueChange });
		const slider = screen.getByRole("slider").element();

		slider.focus();
		dispatch(slider, "keydown", { key: "ArrowRight" });
		await expect.element(slider).toHaveAttribute("aria-valuenow", "21");
		await expect.element(screen.getByTestId("root")).toHaveAttribute("data-dirty");
		expect(onValueChange).toHaveBeenCalledTimes(1);

		dispatch(screen.getByText("Reset").element(), "click");

		await expect.element(slider).toHaveAttribute("aria-valuenow", "20");
		expect((slider as HTMLInputElement).value).toBe("20");
		expect(formData().getAll("volume")).toEqual(["20"]);
		await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-dirty");
		expect(onValueChange).toHaveBeenCalledTimes(1);
	});

	it("restores a range's defaultValue on a form reset", async () => {
		const onValueChange = vi.fn();
		const screen = await render(SliderInForm, { thumbs: 2, defaultValue: [20, 60], onValueChange });
		const [first, second] = screen.getByRole("slider").elements() as [HTMLElement, HTMLElement];

		second!.focus();
		dispatch(second!, "keydown", { key: "End" });
		first!.focus();
		dispatch(first!, "keydown", { key: "PageUp" });
		expect(formData().getAll("volume")).toEqual(["30", "100"]);

		dispatch(screen.getByText("Reset").element(), "click");

		await expect.element(second).toHaveAttribute("aria-valuenow", "60");
		await expect.element(first).toHaveAttribute("aria-valuenow", "20");
		expect(formData().getAll("volume")).toEqual(["20", "60"]);
		expect(onValueChange).toHaveBeenCalledTimes(2);
	});

	describe("the range input's events", () => {
		/** A 200px control, so a real press at `x` asks for `x / 2`. */
		const sized = {
			controlProps: { "data-testid": "control", style: "width: 200px; height: 20px" },
		};

		/** Drags with the real mouse on the control from `from` to `to` (px), then lets go. */
		async function drag(control: Locator, from: number, to: number) {
			await userEvent.hover(control, { position: { x: from, y: 10 } });
			const press = await holdPointer();
			await userEvent.hover(control, { position: { x: to, y: 10 } });
			await press.release();
		}

		it("fires input then change, once, when a key moves the thumb", async () => {
			const screen = await render(SliderInForm, { defaultValue: 50 });
			const slider = screen.getByRole("slider");
			const events = recordInputEvents(slider.element() as HTMLInputElement);

			tabTo(slider.element());
			await userEvent.keyboard("{ArrowRight}");

			await expect.element(slider).toHaveAttribute("aria-valuenow", "51");
			expect(events).toEqual(["input 51", "change 51"]);
		});

		it("fires input for the press and each move of a drag, and change once on release", async () => {
			const screen = await render(SliderInForm, { ...sized, defaultValue: 0 });
			const slider = screen.getByRole("slider");
			const events = recordInputEvents(slider.element() as HTMLInputElement);

			await drag(screen.getByTestId("control"), 40, 100);

			await expect.element(slider).toHaveAttribute("aria-valuenow", "50");
			expect(events).toEqual(["input 20", "input 50", "change 50"]);
		});

		it("fires no change on release when the press changed nothing", async () => {
			const screen = await render(SliderInForm, { ...sized, defaultValue: 20 });
			const slider = screen.getByRole("slider");
			const events = recordInputEvents(slider.element() as HTMLInputElement);

			await drag(screen.getByTestId("control"), 40, 40);

			await expect.element(slider).toHaveAttribute("aria-valuenow", "20");
			expect(events).toEqual([]);
		});

		it("fires on the input of each thumb a change moves, and on no other", async () => {
			const screen = await render(SliderInForm, { thumbs: 2, defaultValue: [20, 80] });
			const [first, second] = screen.getByRole("slider").elements() as HTMLInputElement[];
			const firstEvents = recordInputEvents(first!);
			const secondEvents = recordInputEvents(second!);

			tabTo(first!);
			await userEvent.keyboard("{ArrowRight}");

			await expect.element(first!).toHaveAttribute("aria-valuenow", "21");
			expect(firstEvents).toEqual(["input 21", "change 21"]);
			expect(secondEvents).toEqual([]);
		});

		it("fires on a thumb's input when a drag pushes that thumb along", async () => {
			const screen = await render(SliderInForm, { ...sized, thumbs: 2, defaultValue: [20, 25] });
			const [first, second] = screen.getByRole("slider").elements() as HTMLInputElement[];
			const firstEvents = recordInputEvents(first!);
			const secondEvents = recordInputEvents(second!);

			await drag(screen.getByTestId("control"), 40, 100);

			await expect.element(second!).toHaveAttribute("aria-valuenow", "50");
			expect(firstEvents).toEqual(["input 50", "change 50"]);
			expect(secondEvents).toEqual(["input 50", "change 50"]);
		});

		it("fires nothing for a value the app sets", async () => {
			const screen = await render(SliderInForm, { value: 20 });
			const slider = screen.getByRole("slider");
			const events = recordInputEvents(slider.element() as HTMLInputElement);

			await screen.rerender({ value: 30 });

			await expect.element(slider).toHaveAttribute("aria-valuenow", "30");
			expect(events).toEqual([]);
		});

		it("fires nothing for a change the app cancels", async () => {
			const screen = await render(SliderInForm, {
				defaultValue: 50,
				onValueChange: (_value, details) => details.cancel(),
			});
			const slider = screen.getByRole("slider");
			const events = recordInputEvents(slider.element() as HTMLInputElement);

			tabTo(slider.element());
			await userEvent.keyboard("{ArrowRight}");

			await expect.element(slider).toHaveAttribute("aria-valuenow", "50");
			expect(events).toEqual([]);
		});

		it("fires nothing more for a change assistive technology makes on the input", async () => {
			const screen = await render(SliderInForm, { defaultValue: 50 });
			const slider = screen.getByRole("slider");
			const events = recordInputEvents(slider.element() as HTMLInputElement);

			changeValue(slider, 60);

			await expect.element(slider).toHaveAttribute("aria-valuenow", "60");
			expect(events).toEqual(["change 60"]);
		});
	});

	it("keeps the value when the reset is prevented", async () => {
		const screen = await render(SliderInForm, { defaultValue: 20 });
		const slider = screen.getByRole("slider").element();
		const form = screen.getByTestId("form").element();
		form.addEventListener("reset", (event) => event.preventDefault());

		slider.focus();
		dispatch(slider, "keydown", { key: "ArrowRight" });
		dispatch(screen.getByText("Reset").element(), "click");
		await new Promise((resolve) => setTimeout(resolve, 20));

		await expect.element(slider).toHaveAttribute("aria-valuenow", "21");
		expect(formData().getAll("volume")).toEqual(["21"]);
	});
});
