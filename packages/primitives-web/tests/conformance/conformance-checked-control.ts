// The suite every checked control runs (Switch, Checkbox, Radio): a press, a script's click or set
// on the hidden input, disabled and readOnly, native labels, ancestors' clicks, a Fieldset, and,
// for a control that also unchecks, `bind:checked`, the unchecked value, a plain form and a reset.
import { type Component, flushSync, mount, unmount } from "svelte";
import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { hiddenInput } from "../kit/kit-form.js";

/**
 * Describes a checked control to the suite: its role, its hidden input, and the fixtures the
 * suite renders it with. Each fixture passes the props it is given on to the control.
 */
export type CheckedControlSetup = {
	/** The role the control's visible element has. */
	role: "switch" | "checkbox" | "radio";
	/** The type of the hidden input the control renders. */
	inputType: "checkbox" | "radio";
	/**
	 * Whether a press only checks the control (a radio): it has no `checked` of its own and never
	 * unchecks, so the cases that uncheck it, bind `checked`, submit it as a checkbox or read its
	 * own aria-readonly (its group's) are left out.
	 */
	checksOnly?: boolean;
	/**
	 * The fixtures' prop that hears a change, called with the new state (or value) and the change's
	 * details: `onCheckedChange` unless given (a radio's group's `onValueChange`).
	 */
	changeProp?: "onValueChange";
	/**
	 * The control alone, sized so a real pointer can press it. Nothing else on the page has its
	 * role or renders text.
	 */
	demo: Component<Record<string, unknown>>;
	/**
	 * The control with `bind:checked` to the parent's `$state`, which starts at `initial` and is
	 * shown in `data-testid="bound"`.
	 */
	bound?: Component<Record<string, unknown>>;
	/**
	 * The control in a `<form>` with a "Submit" and a "Reset" button. With `binding: "state"`,
	 * `checked` is bound to a `$state` that starts at `initial` and is shown, outside the form, in
	 * `data-testid="bound"`. A submit is prevented and handed to `onFormSubmit`. With `form` set,
	 * the control sits outside the form, which takes that id; with `nativeCheckbox`, the form also
	 * holds a native checkbox of that name.
	 */
	inForm?: Component<Record<string, unknown>>;
	/** The control inside a wrapping `<label data-testid="label">` that ends with `text`. */
	inLabel: Component<Record<string, unknown>>;
	/**
	 * Native `<label for>`s (`labels`: `for` and `text`) before the control, which `renderButton`
	 * renders as a native `<button>` (with `nativeButton`).
	 */
	withLabels: Component<Record<string, unknown>>;
	/**
	 * The control inside a `<div>` whose click calls `onParentClick`, rendered as a native
	 * `<button>` with `renderButton` (and `nativeButton`), sized for a real pointer.
	 */
	inParent: Component<Record<string, unknown>>;
	/** The control alone in a Fieldset.Root that takes `disabled`, sized for a real pointer. */
	inFieldset: Component<Record<string, unknown>>;
};

/** An `onFormSubmit` spy that returns the submitted form's entry for `name` (`null` if none). */
function formEntrySpy(name: string) {
	return vi.fn((event: SubmitEvent) =>
		new FormData(event.currentTarget as HTMLFormElement).get(name),
	);
}

/** Runs the checked-control suite for the control `name` (`"Switch.Root"`). */
export function describeCheckedControl(name: string, setup: () => CheckedControlSetup): void {
	// The cases for a control that unchecks are left out for a radio, not reported as skipped.
	const unchecks = !setup().checksOnly;
	/** `spy` as the prop that hears a change. */
	const change = (spy: unknown) => ({ [setup().changeProp ?? "onCheckedChange"]: spy });
	// Only the cases for a control that unchecks render these.
	const bound = () => setup().bound!;
	const inForm = () => setup().inForm!;

	describe(`${name} checked control`, () => {
		describe("a script's click on the hidden input", () => {
			// No pointer reaches the visually hidden input: a native label or a script clicks it.
			function clickHiddenInput(container: HTMLElement) {
				hiddenInput(container, setup().inputType).dispatchEvent(
					new MouseEvent("click", { bubbles: true }),
				);
			}

			it.each([["disabled"], ["readOnly"]] as const)("changes nothing when %s", async (key) => {
				const onCheckedChange = vi.fn();
				const screen = await render(setup().demo, { [key]: true, ...change(onCheckedChange) });
				const root = screen.getByRole(setup().role);

				clickHiddenInput(screen.container);

				expect(onCheckedChange).not.toHaveBeenCalled();
				await expect.element(root).toHaveAttribute("aria-checked", "false");
				// The event is not cancelable, so the browser's toggle is not undone by
				// `preventDefault()`: the input is set back to the control's value.
				expect(hiddenInput(screen.container, setup().inputType).checked).toBe(false);
			});

			it("still toggles when it is neither", async () => {
				const onCheckedChange = vi.fn();
				const screen = await render(setup().demo, change(onCheckedChange));

				clickHiddenInput(screen.container);

				expect(onCheckedChange).toHaveBeenCalledTimes(1);
				await expect
					.element(screen.getByRole(setup().role))
					.toHaveAttribute("aria-checked", "true");
				expect(hiddenInput(screen.container, setup().inputType).checked).toBe(true);
			});

			it("follows a script's click on the hidden input", async () => {
				const screen = await render(setup().demo);

				hiddenInput(screen.container, setup().inputType).click();

				await expect
					.element(screen.getByRole(setup().role))
					.toHaveAttribute("aria-checked", "true");
			});

			// The case is a click some listener already cancelled, which no real input sends.
			it("ignores a click on the hidden input cancelled before the control handles it", async () => {
				const onCheckedChange = vi.fn();
				const screen = await render(setup().demo, change(onCheckedChange));
				const event = new MouseEvent("click", { bubbles: true, cancelable: true });
				event.preventDefault();

				hiddenInput(screen.container, setup().inputType).dispatchEvent(event);

				await expect
					.element(screen.getByRole(setup().role))
					.toHaveAttribute("aria-checked", "false");
				expect(onCheckedChange).not.toHaveBeenCalled();
			});
		});

		// Autofill, an extension or a script sets the hidden input's `checked` and announces it, as on
		// a native checkbox. No pointer reaches the visually hidden input, so the events are dispatched.
		describe("a state set on the hidden input from outside", () => {
			function setFromOutside(container: HTMLElement, events = ["input", "change"]) {
				const input = hiddenInput(container, setup().inputType);
				input.checked = true;
				for (const type of events) {
					input.dispatchEvent(new Event(type, { bubbles: true }));
				}
			}

			if (unchecks) {
				it.each([[["input", "change"]], [["input"]], [["change"]]])(
					"is taken as a change when announced with %j",
					async (events) => {
						const onCheckedChange = vi.fn();
						const screen = await render(setup().demo, change(onCheckedChange));

						setFromOutside(screen.container, events);

						await expect
							.element(screen.getByRole(setup().role))
							.toHaveAttribute("aria-checked", "true");
						expect(onCheckedChange).toHaveBeenCalledTimes(1);
						expect(onCheckedChange.mock.calls[0]![0]).toBe(true);
					},
				);

				it("writes the state through bind:checked", async () => {
					const screen = await render(bound(), { initial: false });

					setFromOutside(screen.container);

					await expect.element(screen.getByTestId("bound")).toHaveTextContent("true");
				});
			}

			it("sets the hidden input back when onCheckedChange cancels", async () => {
				const screen = await render(
					setup().demo,
					change((_checked: unknown, details: { cancel: () => void }) => details.cancel()),
				);

				setFromOutside(screen.container);

				await expect
					.element(screen.getByRole(setup().role))
					.toHaveAttribute("aria-checked", "false");
				expect(hiddenInput(screen.container, setup().inputType).checked).toBe(false);
			});

			it.each([["disabled"], ["readOnly"]] as const)(
				"is refused when %s, and the hidden input is set back",
				async (key) => {
					const onCheckedChange = vi.fn();
					const screen = await render(setup().demo, { [key]: true, ...change(onCheckedChange) });

					setFromOutside(screen.container);

					await expect
						.element(screen.getByRole(setup().role))
						.toHaveAttribute("aria-checked", "false");
					expect(hiddenInput(screen.container, setup().inputType).checked).toBe(false);
					expect(onCheckedChange).not.toHaveBeenCalled();
				},
			);
		});

		describe("a press", () => {
			it("changes its state", async () => {
				const screen = await render(setup().demo);
				const root = screen.getByRole(setup().role);
				await expect.element(root).toHaveAttribute("aria-checked", "false");

				await userEvent.click(root);

				await expect.element(root).toHaveAttribute("aria-checked", "true");
			});

			if (unchecks) {
				it("calls onCheckedChange with the new state", async () => {
					const handleChange = vi.fn();
					const screen = await render(setup().demo, change(handleChange));

					await userEvent.click(screen.getByRole(setup().role));

					expect(handleChange.mock.calls.length).toBe(1);
					expect(handleChange.mock.calls[0]![0]).toBe(true);
				});
			}

			it("hands onCheckedChange the event with the modifier keys held", async () => {
				const handleChange = vi.fn(
					(_checked: boolean, details: { event: Event }) => details.event as MouseEvent,
				);
				const screen = await render(setup().demo, change(handleChange));

				await userEvent.keyboard("{Shift>}");
				await userEvent.click(screen.getByRole(setup().role));
				await userEvent.keyboard("{/Shift}");

				expect(handleChange.mock.calls.length).toBe(1);
				expect(handleChange.mock.results[0]!.value.shiftKey).toBe(true);
			});

			it.each([false, true])(
				"sends one click to its ancestors (nativeButton=%s)",
				async (nativeButton) => {
					const handleParentClick = vi.fn();
					const screen = await render(setup().inParent, {
						onParentClick: handleParentClick,
						nativeButton,
						renderButton: nativeButton,
					});

					await userEvent.click(screen.getByRole(setup().role));

					await expect
						.element(screen.getByRole(setup().role))
						.toHaveAttribute("aria-checked", "true");
					expect(handleParentClick).toHaveBeenCalledTimes(1);
				},
			);

			it.each([false, true])(
				"sends no click to its ancestors when onclick stops it (nativeButton=%s)",
				async (nativeButton) => {
					const handleParentClick = vi.fn();
					const screen = await render(setup().inParent, {
						onParentClick: handleParentClick,
						nativeButton,
						renderButton: nativeButton,
						onclick: (event: MouseEvent) => event.stopPropagation(),
					});

					await userEvent.click(screen.getByRole(setup().role));

					await expect
						.element(screen.getByRole(setup().role))
						.toHaveAttribute("aria-checked", "true");
					expect(handleParentClick).toHaveBeenCalledTimes(0);
				},
			);
		});

		if (unchecks) {
			it("follows checked when the parent changes it", async () => {
				const screen = await render(setup().demo, { checked: false });
				const root = screen.getByRole(setup().role);
				await expect.element(root).toHaveAttribute("aria-checked", "false");

				await screen.rerender({ checked: true });
				await expect.element(root).toHaveAttribute("aria-checked", "true");

				await screen.rerender({ checked: false });
				await expect.element(root).toHaveAttribute("aria-checked", "false");
			});
		}

		it("tolerates a script's focus, blur and click before its hidden input mounts", async () => {
			const screen = await render(setup().demo, {
				[createAttachmentKey()]: (element: HTMLElement) => {
					element.focus();
					element.blur();
					element.click();
				},
			});

			await expect.element(screen.getByRole(setup().role)).toHaveAttribute("aria-checked", "false");
		});

		it("puts the name on the hidden input only", async () => {
			const screen = await render(setup().demo, { name: "switch-name" });

			await expect
				.element(page.elementLocator(hiddenInput(screen.container, setup().inputType)))
				.toHaveAttribute("name", "switch-name");
			await expect.element(screen.getByRole(setup().role)).not.toHaveAttribute("name");
		});

		it("pins an unnamed hidden input with no size to the viewport, until it fails validation", async () => {
			const screen = await render(setup().demo, {});
			const input = hiddenInput(screen.container, setup().inputType);
			expect(input.getBoundingClientRect()).toMatchObject({ top: 0, left: 0, width: 0, height: 0 });

			// A field's error reaches its input as a custom validity.
			input.setCustomValidity("invalid");
			expect(input.checkValidity()).toBe(false);

			expect(input.getBoundingClientRect()).toMatchObject({ width: 1, height: 1 });
		});

		describe("disabled", () => {
			it("sets aria-disabled, not the disabled attribute", async () => {
				const screen = await render(setup().demo, { disabled: true });
				const root = screen.getByRole(setup().role);

				await expect.element(root).not.toHaveAttribute("disabled");
				await expect.element(root).toHaveAttribute("aria-disabled", "true");
			});

			it("does not change when pressed while disabled", async () => {
				const screen = await render(setup().demo, { disabled: true });
				const root = screen.getByRole(setup().role);
				await expect.element(root).toHaveAttribute("aria-checked", "false");

				// `force`: the pointer presses an aria-disabled element, which it otherwise waits on.
				await userEvent.click(root, { force: true });

				await expect.element(root).toHaveAttribute("aria-checked", "false");
			});

			it("is disabled in a disabled Fieldset", async () => {
				const screen = await render(setup().inFieldset, { disabled: true });
				const root = screen.getByRole(setup().role);

				await expect.element(root).toHaveAttribute("aria-disabled", "true");
				await expect.element(root).toHaveAttribute("data-disabled");

				await userEvent.click(root, { force: true });

				await expect.element(root).toHaveAttribute("aria-checked", "false");
			});

			it("stays enabled in an enabled Fieldset", async () => {
				const screen = await render(setup().inFieldset, { disabled: false });
				const root = screen.getByRole(setup().role);

				await expect.element(root).not.toHaveAttribute("aria-disabled");
				await expect.element(root).not.toHaveAttribute("data-disabled");

				await userEvent.click(root);

				await expect.element(root).toHaveAttribute("aria-checked", "true");
			});
		});

		describe("readOnly", () => {
			// A radio's group carries aria-readonly: the radio role doesn't take it.
			if (unchecks) {
				it("sets aria-readonly", async () => {
					const screen = await render(setup().demo, { readOnly: true });
					await expect
						.element(screen.getByRole(setup().role))
						.toHaveAttribute("aria-readonly", "true");
				});

				it("has no aria-readonly when readOnly is not set", async () => {
					const screen = await render(setup().demo);
					await expect.element(screen.getByRole(setup().role)).not.toHaveAttribute("aria-readonly");
				});
			}

			it("does not change when pressed while read-only", async () => {
				const screen = await render(setup().demo, { readOnly: true });
				const root = screen.getByRole(setup().role);
				await expect.element(root).toHaveAttribute("aria-checked", "false");

				await userEvent.click(root);

				await expect.element(root).toHaveAttribute("aria-checked", "false");
			});

			it("does not change when its label is clicked", async () => {
				const screen = await render(setup().inLabel, { readOnly: true, text: "Read-only" });
				const root = screen.getByRole(setup().role);
				await expect.element(root).toHaveAttribute("aria-checked", "false");

				await userEvent.click(screen.getByText("Read-only"));

				await expect.element(root).toHaveAttribute("aria-checked", "false");
			});
		});

		describe("with native labels", () => {
			it("is named by a sibling label linked to its hidden input", async () => {
				const screen = await render(setup().withLabels, {
					labels: [{ for: "switch-input", text: "Label" }],
					id: "switch-input",
				});

				const label = screen.getByText("Label").element();
				expect(label.id).not.toBe("");
				await expect
					.element(screen.getByRole(setup().role))
					.toHaveAttribute("aria-labelledby", label.id);
			});

			it("follows the label of its hidden input's new id", async () => {
				const screen = await render(setup().withLabels, {
					labels: [
						{ for: "switch-input-a", text: "Label A" },
						{ for: "switch-input-b", text: "Label B" },
					],
					id: "switch-input-a",
				});
				const root = screen.getByRole(setup().role);
				const labelA = screen.getByText("Label A").element();

				expect(labelA.id).not.toBe("");
				await expect.element(root).toHaveAttribute("aria-labelledby", labelA.id);

				await screen.rerender({ id: "switch-input-b" });

				const labelB = screen.getByText("Label B");
				await expect.poll(() => labelB.element().id).not.toBe("");
				await expect.element(root).toHaveAttribute("aria-labelledby", labelB.element().id);
				expect(labelB.element().id).not.toBe(labelA.id);
			});

			it("toggles when a wrapping label is clicked", async () => {
				const screen = await render(setup().inLabel);
				const root = screen.getByRole(setup().role);
				await expect.element(root).toHaveAttribute("aria-checked", "false");

				await userEvent.click(screen.getByTestId("label"));

				await expect.element(root).toHaveAttribute("aria-checked", "true");
			});

			it("toggles when a label linked with for is clicked", async () => {
				const screen = await render(setup().withLabels, {
					labels: [{ for: "mySwitch", text: "Toggle" }],
					id: "mySwitch",
				});
				const root = screen.getByRole(setup().role);
				await expect.element(root).toHaveAttribute("aria-checked", "false");

				await userEvent.click(screen.getByText("Toggle"));

				await expect.element(root).toHaveAttribute("aria-checked", "true");
			});

			it("puts its id on the native button when nativeButton is set", async () => {
				const screen = await render(setup().withLabels, {
					labels: [{ for: "mySwitch", text: "Toggle" }],
					id: "mySwitch",
					nativeButton: true,
					renderButton: true,
				});
				const root = screen.getByRole(setup().role);

				await expect.element(root).toHaveAttribute("id", "mySwitch");
				await expect
					.element(page.elementLocator(hiddenInput(screen.container, setup().inputType)))
					.not.toHaveAttribute("id", "mySwitch");

				await expect.element(root).toHaveAttribute("aria-checked", "false");
				await userEvent.click(screen.getByText("Toggle"));
				await expect.element(root).toHaveAttribute("aria-checked", "true");
			});
		});

		if (unchecks) {
			describe("bind:checked", () => {
				it("writes the new value through bind:checked", async () => {
					const screen = await render(bound(), { initial: false });
					await expect.element(screen.getByTestId("bound")).toHaveTextContent("false");

					await userEvent.click(screen.getByRole(setup().role));

					await expect.element(screen.getByTestId("bound")).toHaveTextContent("true");
					await expect
						.element(screen.getByRole(setup().role))
						.toHaveAttribute("aria-checked", "true");
				});

				it("writes defaultChecked to a bound undefined value", async () => {
					const screen = await render(bound(), { defaultChecked: true });
					await expect.element(screen.getByTestId("bound")).toHaveTextContent("true");
					await expect
						.element(screen.getByRole(setup().role))
						.toHaveAttribute("aria-checked", "true");
				});
			});
		}

		it("calls onCheckedChange with the reason `none`", async () => {
			const onCheckedChange = vi.fn();
			const screen = await render(setup().demo, change(onCheckedChange));

			await userEvent.click(screen.getByRole(setup().role));

			expect(onCheckedChange).toHaveBeenCalledTimes(1);
			expect(onCheckedChange.mock.calls[0]![1].reason).toBe("none");
		});

		if (unchecks) {
			it("renders the uncheckedValue input only while unchecked", async () => {
				const screen = await render(setup().demo, { name: "switch-name", uncheckedValue: "off" });
				const uncheckedInput = () => screen.container.querySelector('input[type="hidden"]');
				expect(uncheckedInput()).toHaveAttribute("name", "switch-name");
				expect(uncheckedInput()).toHaveAttribute("value", "off");

				await userEvent.click(screen.getByRole(setup().role));

				await expect
					.element(screen.getByRole(setup().role))
					.toHaveAttribute("aria-checked", "true");
				expect(uncheckedInput()).toBeNull();
			});

			describe("in a plain form", () => {
				it("submits its value as a native checkbox does", async () => {
					const submitSpy = formEntrySpy("test-switch");
					const screen = await render(inForm(), {
						name: "test-switch",
						onFormSubmit: submitSpy,
					});
					const submit = screen.getByRole("button", { name: "Submit" });

					await userEvent.click(submit);

					expect(submitSpy.mock.calls.length).toBe(1);
					expect(submitSpy.mock.results.at(-1)?.value).toBe(null);

					await userEvent.click(screen.getByRole(setup().role));
					await userEvent.click(submit);

					expect(submitSpy.mock.calls.length).toBe(2);
					expect(submitSpy.mock.results.at(-1)?.value).toBe("on");
				});

				it("submits the same entries as a native checkbox in the same form", async () => {
					const submitSpy = vi.fn((event: SubmitEvent) => {
						const formData = new FormData(event.currentTarget as HTMLFormElement);
						return {
							native: { get: formData.get("native"), getAll: formData.getAll("native") },
							custom: { get: formData.get("custom"), getAll: formData.getAll("custom") },
						};
					});
					// A test id: the native checkbox has a checkbox's role too.
					const screen = await render(inForm(), {
						name: "custom",
						nativeCheckbox: "native",
						onFormSubmit: submitSpy,
						"data-testid": "custom",
					});
					const submit = screen.getByRole("button", { name: "Submit" });
					const native = screen.container.querySelector<HTMLInputElement>('input[name="native"]')!;

					await userEvent.click(submit);
					expect(submitSpy.mock.results.at(-1)?.value).toEqual({
						native: { get: null, getAll: [] },
						custom: { get: null, getAll: [] },
					});

					await userEvent.click(page.elementLocator(native));
					await userEvent.click(screen.getByTestId("custom"));
					await userEvent.click(submit);
					expect(submitSpy.mock.results.at(-1)?.value).toEqual({
						native: { get: "on", getAll: ["on"] },
						custom: { get: "on", getAll: ["on"] },
					});
				});

				it("submits uncheckedValue while off, and its value while on", async () => {
					const submitSpy = formEntrySpy("test-switch");
					const screen = await render(inForm(), {
						name: "test-switch",
						uncheckedValue: "off",
						onFormSubmit: submitSpy,
					});
					const root = screen.getByRole(setup().role);
					const submit = screen.getByRole("button", { name: "Submit" });

					await userEvent.click(submit);

					expect(submitSpy.mock.calls.length).toBe(1);
					expect(submitSpy.mock.results.at(-1)?.value).toBe("off");

					await userEvent.click(root);
					await userEvent.click(submit);

					expect(submitSpy.mock.calls.length).toBe(2);
					expect(submitSpy.mock.results.at(-1)?.value).toBe("on");

					await userEvent.click(root);
					await userEvent.click(submit);

					expect(submitSpy.mock.calls.length).toBe(3);
					expect(submitSpy.mock.results.at(-1)?.value).toBe("off");
				});

				it("submits any uncheckedValue string while off", async () => {
					const submitSpy = formEntrySpy("test-switch");
					const screen = await render(inForm(), {
						name: "test-switch",
						uncheckedValue: "false",
						onFormSubmit: submitSpy,
					});
					const submit = screen.getByRole("button", { name: "Submit" });

					await userEvent.click(submit);

					expect(submitSpy.mock.calls.length).toBe(1);
					expect(submitSpy.mock.results.at(-1)?.value).toBe("false");

					await userEvent.click(screen.getByRole(setup().role));
					await userEvent.click(submit);

					expect(submitSpy.mock.calls.length).toBe(2);
					expect(submitSpy.mock.results.at(-1)?.value).toBe("on");
				});

				it("submits no uncheckedValue while disabled", async () => {
					const submitSpy = formEntrySpy("test-switch");
					const screen = await render(inForm(), {
						name: "test-switch",
						uncheckedValue: "off",
						disabled: true,
						onFormSubmit: submitSpy,
					});

					await userEvent.click(screen.getByRole("button", { name: "Submit" }));

					expect(submitSpy.mock.calls.length).toBe(1);
					expect(submitSpy.mock.results.at(-1)?.value).toBe(null);
				});

				it("sends the form input then change, and its data, after a press and a set from outside", async () => {
					const screen = await render(inForm(), { name: "test-switch" });
					const form = screen.container.querySelector("form")!;
					const input = hiddenInput(screen.container, setup().inputType);
					const events: string[] = [];
					const record = (event: Event) => events.push(`${event.type} ${input.checked}`);
					form.addEventListener("input", record);
					form.addEventListener("change", record);

					await userEvent.click(screen.getByRole(setup().role));

					await expect
						.element(screen.getByRole(setup().role))
						.toHaveAttribute("aria-checked", "true");
					expect(events).toEqual(["input true", "change true"]);
					expect(new FormData(form).get("test-switch")).toBe("on");

					// A script's set on the visually hidden input: no pointer reaches it.
					input.checked = false;
					input.dispatchEvent(new Event("input", { bubbles: true }));
					input.dispatchEvent(new Event("change", { bubbles: true }));

					await expect
						.element(screen.getByRole(setup().role))
						.toHaveAttribute("aria-checked", "false");
					expect(events).toEqual(["input true", "change true", "input false", "change false"]);
					expect(new FormData(form).get("test-switch")).toBe(null);
				});

				it("sends the form no input or change when the parent changes checked", async () => {
					const screen = await render(inForm(), { name: "test-switch", checked: false });
					const form = screen.container.querySelector("form")!;
					const events: string[] = [];
					form.addEventListener("input", (event) => events.push(event.type));
					form.addEventListener("change", (event) => events.push(event.type));

					await screen.rerender({ checked: true });

					await expect
						.element(screen.getByRole(setup().role))
						.toHaveAttribute("aria-checked", "true");
					expect(new FormData(form).get("test-switch")).toBe("on");
					expect(events).toEqual([]);
				});

				describe("outside the form it names with form", () => {
					it("submits its value to that form", async () => {
						const submitSpy = formEntrySpy("test-switch");
						const screen = await render(inForm(), {
							name: "test-switch",
							form: "external-form",
							onFormSubmit: submitSpy,
						});

						await userEvent.click(screen.getByRole(setup().role));
						await userEvent.click(screen.getByRole("button", { name: "Submit" }));

						expect(submitSpy.mock.calls.length).toBe(1);
						expect(submitSpy.mock.results.at(-1)?.value).toBe("on");
					});

					it("submits uncheckedValue to that form while off", async () => {
						const submitSpy = formEntrySpy("test-switch");
						const screen = await render(inForm(), {
							name: "test-switch",
							form: "external-form",
							uncheckedValue: "off",
							onFormSubmit: submitSpy,
						});

						await userEvent.click(screen.getByRole("button", { name: "Submit" }));

						expect(submitSpy.mock.calls.length).toBe(1);
						expect(submitSpy.mock.results.at(-1)?.value).toBe("off");
					});
				});
			});

			describe("form reset", () => {
				it("puts the form data back on defaultChecked as soon as the form is reset", async () => {
					const screen = await render(inForm(), { defaultChecked: true, name: "test-switch" });
					const form = screen.container.querySelector("form")!;
					await userEvent.click(screen.getByRole(setup().role));
					expect(new FormData(form).get("test-switch")).toBe(null);

					form.reset();

					expect(new FormData(form).get("test-switch")).toBe("on");
				});

				it("writes the reset value through bind:checked", async () => {
					const screen = await render(inForm(), {
						binding: "state",
						initial: true,
						defaultChecked: false,
					});
					await expect.element(screen.getByTestId("bound")).toHaveTextContent("true");

					screen.container.querySelector("form")!.reset();

					await expect.element(screen.getByTestId("bound")).toHaveTextContent("false");
					await expect
						.element(screen.getByRole(setup().role))
						.toHaveAttribute("aria-checked", "false");
					expect(hiddenInput(screen.container, setup().inputType).checked).toBe(false);
				});

				// `reset` isn't composed: inside a shadow root it never reaches the document.
				it("resets inside a shadow root", async () => {
					const host = document.body.appendChild(document.createElement("div"));
					const root = host.attachShadow({ mode: "open" });
					const app = mount(inForm(), {
						target: root.appendChild(document.createElement("div")),
						props: { name: "test-switch" },
					});
					flushSync();
					try {
						const control = root.querySelector<HTMLElement>(`[role="${setup().role}"]`)!;
						await userEvent.click(page.elementLocator(control));
						await expect
							.element(page.elementLocator(control))
							.toHaveAttribute("aria-checked", "true");

						await userEvent.click(page.elementLocator(root.querySelector('button[type="reset"]')!));

						await expect.poll(() => control.getAttribute("aria-checked")).toBe("false");
					} finally {
						void unmount(app);
						host.remove();
					}
				});
			});
		}
	});
}
