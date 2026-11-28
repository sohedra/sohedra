// Switch.Root in a Field and a Fieldset: the state, name and disabled it takes from them, the
// style hooks it shares, validation by mode, and Field.Label and Field.Description links.
import { describe, expect, it, vi } from "vitest";

import { act, createRenderer, fireEvent, screen } from "../../shim/index.js";
import SwitchFieldBound from "./fixtures/switch-field-bound.svelte";
import SwitchFieldRemount from "./fixtures/switch-field-remount.svelte";
import SwitchInField from "./fixtures/switch-in-field.svelte";
import SwitchInFieldset from "./fixtures/switch-in-fieldset.svelte";
import SwitchInSohedraForm from "./fixtures/switch-in-sohedra-form.svelte";

describe("<Switch.Root />", () => {
	const { render } = createRenderer();

	describe("Field", () => {
		it("should receive disabled prop from Field.Root", async () => {
			await render(SwitchInField, { root: { disabled: true } });

			const switchElement = screen.getByRole("switch");
			expect(switchElement).toHaveAttribute("data-disabled");
		});

		it("should receive name prop from Field.Root", async () => {
			await render(SwitchInField, { root: { name: "field-switch" } });

			const input = screen.getByRole("checkbox", { hidden: true });
			expect(input).toHaveAttribute("name", "field-switch");
		});

		it("[data-touched]", async () => {
			await render(SwitchInField, { "data-testid": "button" });

			const button = screen.getByTestId("button");

			fireEvent.focus(button);
			fireEvent.blur(button);

			expect(button).toHaveAttribute("data-touched", "");
		});

		it("[data-dirty]", async () => {
			await render(SwitchInField, { "data-testid": "button" });

			const button = screen.getByTestId("button");

			expect(button).not.toHaveAttribute("data-dirty");

			fireEvent.click(button);

			expect(button).toHaveAttribute("data-dirty", "");
		});

		describe("[data-filled]", () => {
			it("adds [data-filled] attribute when checked after being initially unchecked", async () => {
				await render(SwitchInField, { "data-testid": "button" });

				const button = screen.getByTestId("button");

				expect(button).not.toHaveAttribute("data-filled");

				fireEvent.click(button);

				expect(button).toHaveAttribute("data-filled", "");

				fireEvent.click(button);

				expect(button).not.toHaveAttribute("data-filled");
			});

			it("clears [data-filled] when a controlled switch remounts unchecked", async () => {
				await render(SwitchFieldRemount);

				const root = screen.getByTestId("root");
				expect(root).toHaveAttribute("data-filled", "");

				fireEvent.click(screen.getByText("clear"));

				expect(root).not.toHaveAttribute("data-filled");
			});

			it("removes [data-filled] attribute when unchecked after being initially checked", async () => {
				await render(SwitchInField, { "data-testid": "button", defaultChecked: true });

				const button = screen.getByTestId("button");

				expect(button).toHaveAttribute("data-filled");

				fireEvent.click(button);

				expect(button).not.toHaveAttribute("data-filled", "");
			});
		});

		it("[data-focused]", async () => {
			await render(SwitchInField, { "data-testid": "button" });

			const button = screen.getByTestId("button");

			expect(button).not.toHaveAttribute("data-focused");

			fireEvent.focus(button);

			expect(button).toHaveAttribute("data-focused", "");

			fireEvent.blur(button);

			expect(button).not.toHaveAttribute("data-focused");
		});

		it("does not set [data-focused] when disabled", async () => {
			await render(SwitchInField, { disabled: true, "data-testid": "button" });

			const button = screen.getByTestId("button");

			fireEvent.focus(button);

			expect(button).not.toHaveAttribute("data-focused");
		});

		describe("[data-focused] without a blur event", () => {
			it("is removed when the focused switch becomes disabled", async () => {
				const { setProps } = await render(SwitchInField, { "data-testid": "first" });

				const button = screen.getByTestId("first");
				await act(() => {
					button.focus();
				});

				expect(screen.getByTestId("root")).toHaveAttribute("data-focused", "");
				expect(button).toHaveAttribute("data-focused", "");

				await setProps({ disabled: true });

				expect(screen.getByTestId("root")).not.toHaveAttribute("data-focused");
				expect(button).not.toHaveAttribute("data-focused");
			});

			it("is removed when the focused switch unmounts", async () => {
				const { setProps } = await render(SwitchInField, { "data-testid": "first" });

				await act(() => {
					screen.getByTestId("first").focus();
				});

				expect(screen.getByTestId("root")).toHaveAttribute("data-focused", "");

				await setProps({ mounted: false });

				expect(screen.getByTestId("root")).not.toHaveAttribute("data-focused");
			});
		});

		it("prop: validationMode=onSubmit", async () => {
			await render(SwitchInSohedraForm, { control: { required: true } });

			const button = screen.getByRole("switch");
			expect(button).not.toHaveAttribute("aria-invalid");

			fireEvent.click(screen.getByText("Submit"));
			expect(button).toHaveAttribute("aria-invalid", "true");
			expect(screen.queryByTestId("error")).not.toBe(null);

			fireEvent.click(button);
			expect(button).not.toHaveAttribute("aria-invalid");
			expect(screen.queryByTestId("error")).toBe(null);

			fireEvent.click(button);
			expect(button).toHaveAttribute("aria-invalid", "true");
			expect(screen.queryByTestId("error")).not.toBe(null);
		});

		it("prop: validationMode=onChange", async () => {
			await render(SwitchInField, {
				"data-testid": "button",
				root: {
					validationMode: "onChange",
					validate: (value: unknown) => {
						const checked = value as boolean;
						return checked ? "error" : null;
					},
				},
			});

			const button = screen.getByTestId("button");

			expect(button).not.toHaveAttribute("aria-invalid");

			fireEvent.click(button);

			expect(button).toHaveAttribute("aria-invalid", "true");
		});

		it("validates once when changed by the user", async () => {
			const validate = vi.fn();

			const { user } = await render(SwitchInField, {
				root: { validationMode: "onChange", validate },
			});

			await user.click(screen.getByRole("switch"));

			expect(validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.lastCall?.[0]).toBe(true);
		});

		it("revalidates when a controlled value changes externally", async () => {
			const validateSpy = vi.fn((value: unknown) => ((value as boolean) ? "error" : null));

			await render(SwitchFieldBound, {
				"data-testid": "button",
				root: { validationMode: "onChange", validate: validateSpy, name: "newsletters" },
			});

			const button = screen.getByTestId("button");
			const toggle = screen.getByText("Toggle externally");

			expect(button).not.toHaveAttribute("aria-invalid");
			const initialCallCount = validateSpy.mock.calls.length;

			fireEvent.click(toggle);

			expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
			expect(validateSpy.mock.lastCall?.[0]).toBe(true);
			expect(button).toHaveAttribute("aria-invalid", "true");
		});

		it("prop: validationMode=onBlur", async () => {
			await render(SwitchInField, {
				"data-testid": "button",
				errors: [{}],
				root: {
					validationMode: "onBlur",
					validate: (value: unknown) => {
						const checked = value as boolean;
						return checked ? "error" : null;
					},
				},
			});

			const button = screen.getByTestId("button");

			expect(button).not.toHaveAttribute("aria-invalid");

			fireEvent.click(button);
			fireEvent.blur(button);

			expect(button).toHaveAttribute("aria-invalid", "true");
		});

		describe("Field.Label", () => {
			describe("implicit", () => {
				it("sets `for` on the label", async () => {
					await render(SwitchInField, { label: "wrapping", labelText: "OK" });

					const label = screen.getByTestId("label");
					expect(label.getAttribute("for")).not.toBe(null);

					const input = document.querySelector('input[type="checkbox"]');
					expect(label.getAttribute("for")).toBe(input?.getAttribute("id"));

					const switchEl = screen.getByRole("switch");
					expect(switchEl.getAttribute("aria-labelledby")).toBe(label.getAttribute("id"));
					expect(switchEl).toHaveAttribute("aria-checked", "false");

					fireEvent.click(label);
					expect(switchEl).toHaveAttribute("aria-checked", "true");
				});
			});

			describe("explicit association", () => {
				it("when the label is sibling to the switch", async () => {
					await render(SwitchInField, { label: "sibling" });

					const label = screen.getByTestId("label");
					const switchEl = screen.getByRole("switch");
					const input = document.querySelector('input[type="checkbox"]');

					expect(label.getAttribute("for")).not.toBe(null);

					expect(label.getAttribute("for")).toBe(input?.getAttribute("id"));
					expect(switchEl.getAttribute("aria-labelledby")).toBe(label.getAttribute("id"));

					expect(switchEl).toHaveAttribute("aria-checked", "false");

					fireEvent.click(label);
					expect(switchEl).toHaveAttribute("aria-checked", "true");
				});

				it("when rendering a non-native button", async () => {
					await render(SwitchInField, {
						label: "sibling",
						labelText: "OK",
						renderSpan: true,
						nativeButton: false,
					});

					const label = screen.getByTestId("label");
					expect(label.getAttribute("for")).not.toBe(null);
					const input = document.querySelector('input[type="checkbox"]');
					expect(input?.getAttribute("id")).toBe(label.getAttribute("for"));
					const switchEl = screen.getByRole("switch");
					expect(switchEl.getAttribute("aria-labelledby")).toBe(label.getAttribute("id"));
				});

				it("when rendering a non-native label", async () => {
					await render(SwitchInField, { label: "non-native", "data-testid": "button" });

					const label = screen.getByTestId("label");
					const switchEl = screen.getByRole("switch");

					expect(label.getAttribute("for")).toBe(null);
					expect(label.getAttribute("id")).not.toBe(null);

					expect(switchEl.getAttribute("aria-labelledby")).toBe(label.getAttribute("id"));
					expect(switchEl).toHaveAttribute("aria-checked", "false");

					// non-native labels cannot toggle a non-native-button switch
					fireEvent.click(label);
					expect(switchEl).not.toHaveAttribute("aria-checked", "true");
				});
			});
		});

		it("Field.Description", async () => {
			await render(SwitchInField, {
				"data-testid": "button",
				"aria-describedby": "external-description",
				description: true,
			});

			const internalInput = screen.queryByRole<HTMLInputElement>("checkbox", { hidden: true });
			const description = screen.getByTestId("description");

			expect(internalInput).toHaveAttribute("aria-describedby", description.id);
			expect(screen.getByRole("switch")).toHaveAttribute(
				"aria-describedby",
				`external-description ${description.id}`,
			);
		});
	});
});

// A switch directly in a Fieldset.Root (no Field) is disabled with it: the switch is a `<span>`,
// which a native `<fieldset disabled>` does not disable.
describe("<Switch.Root /> in a Fieldset", () => {
	const { render } = createRenderer();

	it("is disabled in a disabled Fieldset", async () => {
		await render(SwitchInFieldset, { disabled: true });
		const root = screen.getByRole("switch");

		expect(root).toHaveAttribute("aria-disabled", "true");
		expect(root).toHaveAttribute("data-disabled");

		fireEvent.click(root);

		expect(root).toHaveAttribute("aria-checked", "false");
	});

	it("stays enabled in an enabled Fieldset", async () => {
		await render(SwitchInFieldset, { disabled: false });
		const root = screen.getByRole("switch");

		expect(root).not.toHaveAttribute("aria-disabled");
		expect(root).not.toHaveAttribute("data-disabled");

		fireEvent.click(root);

		expect(root).toHaveAttribute("aria-checked", "true");
	});
});
