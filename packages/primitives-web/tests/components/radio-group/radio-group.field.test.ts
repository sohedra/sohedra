// RadioGroup in a Field: what the field gives it, its labels and descriptions, validation on change,
// on blur, debounced and on submit, an outside message, data-dirty, a Field.Item, and a Fieldset's
// legend and disabled state. Its focused state is in radio-group.focus.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import type { RadioSpec } from "./fixtures/radio-group-demo.svelte";
import RadioGroupFieldsetAsGroup from "./fixtures/radio-group-fieldset-as-group.svelte";
import RadioGroupInField from "./fixtures/radio-group-in-field.svelte";
import RadioGroupInFieldset from "./fixtures/radio-group-in-fieldset.svelte";
import RadioGroupInForm from "./fixtures/radio-group-in-form.svelte";

/** A radio with `value`, test id `testid` and these props. */
function radio(value: unknown, testid?: string, props: Record<string, unknown> = {}): RadioSpec {
	return { props: { value, "data-testid": testid, ...props } };
}

/** The hidden radio inputs, in document order. */
const inputs = () => document.querySelectorAll<HTMLInputElement>('input[type="radio"]');

/** Focuses `testid`'s element from a script, as focus moves without a pointer or a key. */
function focus(testid: string) {
	(page.getByTestId(testid).element() as HTMLElement).focus();
}

describe("RadioGroup", () => {
	describe("in a Field", () => {
		it("gives its radios' inputs the field's name over its own", async () => {
			const screen = await render(RadioGroupInField, {
				field: { name: "test", "data-testid": "field" },
				group: { name: "group" },
				radios: [{ ...radio("a", "item"), item: true }],
			});

			const input = screen.getByTestId("item").element().nextElementSibling as HTMLInputElement;
			expect(input).toHaveAttribute("name", "test");
		});

		it("is disabled with its radios by a disabled Field.Root", async () => {
			const screen = await render(RadioGroupInField, {
				field: { disabled: true },
				radios: [{ ...radio("a", "radio"), item: true }],
			});
			const radioGroup = screen.getByRole("radiogroup");
			const element = screen.getByTestId("radio");

			await expect.element(radioGroup).toHaveAttribute("aria-disabled", "true");
			await expect.element(radioGroup).toHaveAttribute("data-disabled");
			await expect.element(element).toHaveAttribute("aria-disabled", "true");
			await expect.element(element).toHaveAttribute("data-disabled");
		});

		it("submits under the Field.Root's name", async () => {
			const screen = await render(RadioGroupInField, {
				field: { name: "field-radio" },
				group: { value: "a" },
				radios: [{ ...radio("a", "radio"), item: true }],
			});

			const input = screen.getByTestId("radio").element().nextElementSibling as HTMLInputElement;
			expect(input).toHaveAttribute("name", "field-radio");
		});

		it("validates again in onChange mode when its bound value changes from outside", async () => {
			const validateSpy = vi.fn((value: unknown) => ((value as string) === "b" ? "error" : null));
			const screen = await render(RadioGroupInField, {
				field: { validationMode: "onChange", validate: validateSpy, name: "choices" },
				binding: true,
				initial: "a",
				setters: { "Select externally": "b" },
				radios: [
					{ ...radio("a", "radio"), item: true },
					{ ...radio("b", "radio"), item: true },
				],
			});
			const radioGroup = screen.getByRole("radiogroup");
			await expect.element(radioGroup).not.toHaveAttribute("aria-invalid");
			const initialCallCount = validateSpy.mock.calls.length;

			await userEvent.click(screen.getByText("Select externally"));

			await expect.element(radioGroup).toHaveAttribute("aria-invalid", "true");
			expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
			expect(validateSpy.mock.lastCall?.[0]).toBe("b");
		});

		describe("Field.Label", () => {
			it("points each item's wrapping label at its radio, which a press on it chooses", async () => {
				const changeSpy = vi.fn((newValue: unknown) => newValue);
				const screen = await render(RadioGroupInField, {
					field: { name: "options" },
					group: { onValueChange: changeSpy },
					radios: [
						{ ...radio("apple"), item: true, label: "field-wrapping", labelText: "Apple" },
						{ ...radio("banana"), item: true, label: "field-wrapping", labelText: "Banana" },
					],
				});
				const labels = screen.getByTestId("label").elements();

				expect(labels.length).toBe(2);
				expect(labels[0]).toHaveAttribute("for");
				expect(labels[1]).toHaveAttribute("for");

				await userEvent.click(screen.getByText("Apple"));
				expect(changeSpy.mock.calls.length).toBe(1);
				expect(changeSpy.mock.results.at(-1)?.value).toBe("apple");
			});

			it("points each item's label at its radio's input, and its description at the radio", async () => {
				const changeSpy = vi.fn((newValue: unknown) => newValue);
				const screen = await render(RadioGroupInField, {
					field: { name: "options" },
					group: { onValueChange: changeSpy },
					radios: [
						{
							...radio("apple"),
							item: true,
							label: "field-after",
							labelText: "Apple",
							description: "An apple is the round, edible fruit of an apple tree",
						},
						{
							...radio("banana"),
							item: true,
							label: "field-after",
							labelText: "Banana",
							description: "A banana is an elongated, edible fruit",
						},
					],
				});
				const radios = screen.getByRole("radio").elements();
				const labels = screen.getByTestId("label").elements();
				const descriptions = screen.getByTestId("description").elements();

				for (const [index, element] of radios.entries()) {
					const label = labels[index]!;
					const description = descriptions[index]!;
					const input = inputs()[index]!;

					expect(label.getAttribute("for")).not.toBe(null);
					expect(label.getAttribute("for")).toBe(input.getAttribute("id"));
					expect(description.getAttribute("id")).not.toBe(null);
					expect(description.getAttribute("id")).toBe(element.getAttribute("aria-describedby"));
				}

				await userEvent.click(screen.getByText("Banana"));
				expect(changeSpy.mock.results.at(-1)?.value).toBe("banana");
			});
		});

		it("describes the group and each radio by the group's Field.Description", async () => {
			const screen = await render(RadioGroupInField, {
				field: { name: "apple" },
				group: { "aria-describedby": "external-description" },
				groupDescription: "Group description",
				radios: [
					{
						...radio("fuji-apple", undefined, { "aria-describedby": "radio-description" }),
						item: true,
						label: "field-wrapping",
						labelText: "Fuji",
					},
				],
			});

			const groupDescriptionId = screen
				.getByTestId("group-description")
				.element()
				.getAttribute("id");
			expect(groupDescriptionId).not.toBe(null);
			expect(screen.getByRole("radiogroup").element().getAttribute("aria-describedby")).toContain(
				groupDescriptionId,
			);
			expect(screen.getByRole("radio").element().getAttribute("aria-describedby")).toContain(
				groupDescriptionId,
			);
			await expect
				.element(screen.getByRole("radio"))
				.toHaveAttribute("aria-describedby", `radio-description ${groupDescriptionId}`);
			await expect
				.element(screen.getByRole("radiogroup"))
				.toHaveAttribute("aria-describedby", `external-description ${groupDescriptionId}`);
		});

		describe("validationMode", () => {
			it("validates on submit in onSubmit mode, then on each change", async () => {
				const screen = await render(RadioGroupInForm, {
					form: {},
					field: {
						validate: (value: unknown) => {
							if (value === "a") {
								return "custom error a";
							}
							if (value === "c") {
								return "custom error c";
							}
							return null;
						},
					},
					radios: [radio("a", "item"), radio("b", "item"), radio("c", "item")],
				});
				const radioGroup = screen.getByRole("radiogroup");
				const items = screen.getByTestId("item");
				const [radioA, radioB, radioC] = [items.nth(0), items.nth(1), items.nth(2)];
				await expect.element(radioGroup).not.toHaveAttribute("aria-invalid");

				await userEvent.click(radioA);
				await expect.element(radioA).toHaveAttribute("data-checked", "");
				await expect.element(radioGroup).not.toHaveAttribute("aria-invalid");

				await userEvent.click(radioC);
				await expect.element(radioC).toHaveAttribute("data-checked", "");
				await expect.element(radioGroup).not.toHaveAttribute("aria-invalid");

				await userEvent.click(screen.getByText("Submit"));
				await expect.element(radioGroup).toHaveAttribute("aria-invalid");

				await userEvent.click(radioB);
				await expect.element(radioB).toHaveAttribute("data-checked", "");
				await expect.element(radioGroup).not.toHaveAttribute("aria-invalid");
			});

			it("validates in onBlur mode only once focus leaves the group", async () => {
				const validate = vi.fn((value: unknown) => (value === "a" ? "error" : null));
				const screen = await render(RadioGroupInField, {
					field: { validationMode: "onBlur", validate },
					group: { defaultValue: "a" },
					outside: true,
					radios: [radio("a", "radio-a"), radio("b", "radio-b")],
				});
				const group = screen.getByRole("radiogroup");

				focus("radio-a");
				focus("radio-b");
				await expect.element(screen.getByTestId("radio-b")).toHaveFocus();

				expect(validate).not.toHaveBeenCalled();

				focus("after");

				await expect.element(group).toHaveAttribute("aria-invalid", "true");
				expect(validate).toHaveBeenCalledTimes(1);
				expect(validate.mock.calls[0]![0]).toBe("a");
			});

			// Fake time: the debounce is the behaviour. The DOM is read with a plain `expect` once
			// Svelte settled, since `expect.element` advances fake time.
			describe("with validationDebounceTime", () => {
				beforeEach(() => {
					vi.useFakeTimers({
						toFake: [
							"setTimeout",
							"clearTimeout",
							"setInterval",
							"clearInterval",
							"Date",
							"performance",
						],
					});
				});
				afterEach(() => {
					vi.useRealTimers();
				});

				/** Lets `ms` of fake time pass, and the promises it settles, then applies Svelte's updates. */
				async function rest(ms: number) {
					await vi.advanceTimersByTimeAsync(ms);
					await settle();
				}

				it("validates in onChange mode once the debounce time has passed", async () => {
					const validate = vi.fn((value: unknown) => (value === "b" ? "error" : null));
					const screen = await render(RadioGroupInField, {
						field: { validationDebounceTime: 100, validationMode: "onChange", validate },
						errors: [{}],
						radios: [radio("a", "item-a"), radio("b", "item-b")],
					});
					const control = screen.getByRole("radiogroup").element();

					// Fake time: a real click advances it by up to 50 ms, past the case's boundary.
					dispatch(screen.getByTestId("item-b"), "click");

					expect(validate).not.toHaveBeenCalled();
					expect(control).not.toHaveAttribute("aria-invalid");

					await rest(99);

					expect(validate).not.toHaveBeenCalled();
					expect(control).not.toHaveAttribute("aria-invalid");

					await rest(1);

					expect(validate).toHaveBeenCalledTimes(1);
					expect(validate.mock.lastCall?.[0]).toBe("b");
					expect(control).toHaveAttribute("aria-invalid", "true");
					expect(screen.getByText("error").query()).not.toBe(null);
				});
			});
		});

		it("keeps a message set outside the field on another input of the same field", async () => {
			const screen = await render(RadioGroupInField, {
				field: {
					validationMode: "onBlur",
					validate: (value: unknown) => (value === "cats" ? "custom error" : null),
				},
				group: { defaultValue: "cats" },
				radios: [radio("cats", "cats"), radio("dogs", "dogs")],
			});
			const [cats, dogs] = inputs();

			screen.component.validateField();
			await expect.poll(() => cats!.validationMessage).toBe("custom error");

			dogs!.setCustomValidity("external error");
			await userEvent.click(screen.getByTestId("dogs"));

			await expect.poll(() => cats!.validationMessage).toBe("");
			expect(dogs!.validationMessage).toBe("external error");
		});

		it("stays dirty when a bound value goes back to the first value picked", async () => {
			const screen = await render(RadioGroupInField, {
				field: { "data-testid": "root" },
				binding: true,
				initial: null,
				setters: { a: "a", b: "b" },
				radios: [radio("a"), radio("b")],
			});
			const root = screen.getByTestId("root");

			await expect.element(root).not.toHaveAttribute("data-dirty");

			await userEvent.click(screen.getByText("a"));
			await expect.element(root).toHaveAttribute("data-dirty", "");

			await userEvent.click(screen.getByText("b"));
			await userEvent.click(screen.getByText("a"));

			await expect.element(root).toHaveAttribute("data-dirty", "");
		});

		it("doesn't let a radio its Field.Item disables be chosen", async () => {
			const onValueChange = vi.fn();
			const screen = await render(RadioGroupInField, {
				field: { name: "apple" },
				group: { defaultValue: "", onValueChange },
				radios: [
					{ ...radio("fuji-apple"), item: { disabled: true } },
					{ ...radio("gala-apple"), item: true },
				],
			});
			const radios = screen.getByRole("radio");

			// `force`: the pointer presses an aria-disabled element, which it otherwise waits on.
			await userEvent.click(radios.nth(0), { force: true });
			expect(onValueChange.mock.calls.length).toBe(0);
			await userEvent.click(radios.nth(1));
			expect(onValueChange.mock.calls.length).toBe(1);
		});
	});

	describe("in a Fieldset", () => {
		it("is disabled with every radio in a disabled Fieldset", async () => {
			const screen = await render(RadioGroupInFieldset, { disabled: true });
			const group = screen.getByRole("radiogroup");

			await expect.element(group).toHaveAttribute("aria-disabled", "true");
			await expect.element(group).toHaveAttribute("data-disabled");
			for (const id of ["radio-a", "radio-b"]) {
				await expect.element(screen.getByTestId(id)).toHaveAttribute("aria-disabled", "true");
				await expect.element(screen.getByTestId(id)).toHaveAttribute("data-disabled");
			}

			// `force`: the pointer presses an aria-disabled element, which it otherwise waits on.
			await userEvent.click(screen.getByTestId("radio-b"), { force: true });

			await expect.element(screen.getByTestId("radio-a")).toHaveAttribute("aria-checked", "true");
			await expect.element(screen.getByTestId("radio-b")).toHaveAttribute("aria-checked", "false");
		});

		it("stays enabled in an enabled Fieldset", async () => {
			const screen = await render(RadioGroupInFieldset, { disabled: false });

			await expect.element(screen.getByRole("radiogroup")).not.toHaveAttribute("data-disabled");
			await expect.element(screen.getByTestId("radio-b")).not.toHaveAttribute("data-disabled");

			await userEvent.click(screen.getByTestId("radio-b"));

			await expect.element(screen.getByTestId("radio-b")).toHaveAttribute("aria-checked", "true");
		});

		it("is disabled as the element a disabled Fieldset.Root renders", async () => {
			const screen = await render(RadioGroupFieldsetAsGroup);

			await expect
				.element(screen.getByTestId("radio-group"))
				.toHaveAttribute("aria-disabled", "true");
		});

		it("is named by the fieldset's legend", async () => {
			const screen = await render(RadioGroupInField, {
				field: { name: "test" },
				fieldset: {},
				radios: [{ ...radio("a"), item: true }],
			});

			const legend = screen.getByText("Legend").element();
			expect(screen.getByRole("radiogroup").element().getAttribute("aria-labelledby")).toBe(
				legend.getAttribute("id"),
			);
		});

		it("is named by its own aria-labelledby, else the field's label, else the legend", async () => {
			const state = {
				explicit: true,
				fieldLabel: "field-label-a" as string | false,
				legend: "legend-a" as string | false,
			};
			const props = () => ({
				field: { name: "choice" },
				fieldLabel: state.fieldLabel
					? { id: state.fieldLabel, nativeLabel: false }
					: (false as const),
				fieldset: { legend: state.legend ? { id: state.legend } : (false as const) },
				group: state.explicit ? { "aria-labelledby": "explicit-label" } : {},
				radios: [radio("a")],
			});
			const screen = await render(RadioGroupInField, props());
			const radioGroup = screen.getByRole("radiogroup");

			await expect.element(radioGroup).toHaveAttribute("aria-labelledby", "explicit-label");

			state.explicit = false;
			await screen.rerender(props());
			await expect.element(radioGroup).toHaveAttribute("aria-labelledby", "field-label-a");

			state.fieldLabel = false;
			await screen.rerender(props());
			await expect.element(radioGroup).toHaveAttribute("aria-labelledby", "legend-a");

			state.fieldLabel = "field-label-b";
			await screen.rerender(props());
			await expect.element(radioGroup).toHaveAttribute("aria-labelledby", "field-label-b");

			state.fieldLabel = false;
			await screen.rerender(props());
			await expect.element(radioGroup).toHaveAttribute("aria-labelledby", "legend-a");

			state.legend = false;
			await screen.rerender(props());
			await expect.element(radioGroup).not.toHaveAttribute("aria-labelledby");

			state.legend = "legend-b";
			await screen.rerender(props());
			await expect.element(radioGroup).toHaveAttribute("aria-labelledby", "legend-b");

			state.legend = false;
			await screen.rerender(props());
			await expect.element(radioGroup).not.toHaveAttribute("aria-labelledby");
		});
	});
});
