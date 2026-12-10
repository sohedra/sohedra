// Checkbox.Root in a Field beyond what every field control shares: the id a Field.Label points at,
// what the field gives it, a remount, focus during mount, its validity, validation, its labels, a
// Field.Item, and the ids, labels and descriptions of a CheckboxGroup's checkboxes in a Field.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { hiddenInput } from "../../kit/kit-form.js";
import { tabAway } from "../../kit/kit-keyboard.js";
import CheckboxGroupDemo from "../checkbox-group/fixtures/checkbox-group-demo.svelte";
import CheckboxGroupInField from "../checkbox-group/fixtures/checkbox-group-in-field.svelte";
import CheckboxFieldBound from "./fixtures/checkbox-field-bound.svelte";
import CheckboxFieldRemount from "./fixtures/checkbox-field-remount.svelte";
import CheckboxFocusOnMount from "./fixtures/checkbox-focus-on-mount.svelte";
import CheckboxIdField from "./fixtures/checkbox-id-field.svelte";
import CheckboxInField from "./fixtures/checkbox-in-field.svelte";
import CheckboxInItem from "./fixtures/checkbox-in-item.svelte";
import CheckboxInSohedraForm from "./fixtures/checkbox-in-sohedra-form.svelte";

/** The element a Field.Label's `for` points at: the native button, else the hidden input. */
function labelControl(container: HTMLElement, nativeButton: boolean) {
	return nativeButton
		? container.querySelector<HTMLElement>('[role="checkbox"]')!
		: hiddenInput(container);
}

describe("Checkbox.Root", () => {
	describe("in a Field", () => {
		it.each([false, true])(
			"drops an explicit id when the prop is removed (nativeButton=%s)",
			async (nativeButton) => {
				const screen = await render(CheckboxIdField, { checkboxId: "explicit", nativeButton });

				const label = screen.getByTestId("label");
				expect(labelControl(screen.container, nativeButton)).toHaveAttribute("id", "explicit");
				await expect.element(label).toHaveAttribute("for", "explicit");

				await screen.rerender({ checkboxId: undefined });

				const control = labelControl(screen.container, nativeButton);
				await expect.poll(() => control.id).not.toBe("");
				expect(control).not.toHaveAttribute("id", "explicit");
				await expect.element(label).toHaveAttribute("for", control.id);
			},
		);

		it.each([false, true])(
			"gives a new id-less checkbox its own id, not the unmounted one's (nativeButton=%s)",
			async (nativeButton) => {
				const screen = await render(CheckboxIdField, {
					checkboxKey: "explicit",
					checkboxId: "explicit",
					nativeButton,
				});

				const label = screen.getByTestId("label");
				expect(labelControl(screen.container, nativeButton)).toHaveAttribute("id", "explicit");
				await expect.element(label).toHaveAttribute("for", "explicit");

				await screen.rerender({ checkboxKey: "generated", checkboxId: undefined });

				const control = labelControl(screen.container, nativeButton);
				await expect.poll(() => control.id).not.toBe("");
				expect(control).not.toHaveAttribute("id", "explicit");
				await expect.element(label).toHaveAttribute("for", control.id);
			},
		);

		it("takes the field's control id when its id is empty", async () => {
			const screen = await render(CheckboxInField, { control: { id: "" } });

			const label = screen.getByText("Label");
			const input = hiddenInput(screen.container);
			const checkbox = screen.getByRole("checkbox");

			expect(input.id).not.toBe("");
			await expect.element(label).toHaveAttribute("for", input.id);

			await userEvent.click(label);
			await expect.element(checkbox).toHaveAttribute("aria-checked", "true");
		});

		it("is disabled by a disabled Field.Root", async () => {
			const screen = await render(CheckboxInField, { root: { disabled: true } });

			await expect.element(screen.getByRole("checkbox")).toHaveAttribute("aria-disabled", "true");
		});

		it("submits under the Field.Root's name", async () => {
			const screen = await render(CheckboxInField, { root: { name: "field-checkbox" } });

			await expect
				.element(page.elementLocator(hiddenInput(screen.container)))
				.toHaveAttribute("name", "field-checkbox");
		});

		it("loses data-filled when a press unchecks it after it started checked", async () => {
			const screen = await render(CheckboxInField, {
				control: { "data-testid": "button", defaultChecked: true },
			});
			const button = screen.getByTestId("button");

			await expect.element(button).toHaveAttribute("data-filled");

			await userEvent.click(button);

			await expect.element(button).not.toHaveAttribute("data-filled", "");
		});

		it("leaves the field without data-filled when a controlled checkbox mounts again unchecked", async () => {
			const screen = await render(CheckboxFieldRemount);
			const root = screen.getByTestId("root");
			await expect.element(root).toHaveAttribute("data-filled", "");

			await userEvent.click(screen.getByText("clear"));

			await expect.element(root).not.toHaveAttribute("data-filled");
		});

		it("keeps the field focused when it takes focus as it mounts", async () => {
			const screen = await render(CheckboxFocusOnMount);

			await expect.element(screen.getByTestId("root")).toHaveAttribute("data-focused", "");
		});

		it("shows data-invalid while the field is invalid", async () => {
			const screen = await render(CheckboxInField, {
				control: { "data-testid": "button" },
				root: { invalid: true },
			});

			await expect.element(screen.getByTestId("button")).toHaveAttribute("data-invalid", "");
		});

		it("shows data-valid once a required checkbox is ticked and blurred in onBlur mode", async () => {
			const screen = await render(CheckboxInField, {
				control: { "data-testid": "button", required: true },
				root: { validationMode: "onBlur" },
			});
			const button = screen.getByTestId("button");

			await expect.element(button).not.toHaveAttribute("data-valid");
			await expect.element(button).not.toHaveAttribute("data-invalid");

			await userEvent.click(button);
			(button.element() as HTMLElement).focus();
			await tabAway();

			await expect.element(button).toHaveAttribute("data-valid", "");
			await expect.element(button).not.toHaveAttribute("data-invalid");
		});

		it("validates on submit in onSubmit mode, then on each change while required", async () => {
			const screen = await render(CheckboxInSohedraForm, { control: { required: true } });
			const checkbox = screen.getByRole("checkbox");
			await expect.element(checkbox).not.toHaveAttribute("aria-invalid");

			await userEvent.click(checkbox);
			await expect.element(checkbox).toHaveAttribute("data-checked", "");
			await userEvent.click(checkbox);
			await expect.element(checkbox).toHaveAttribute("data-unchecked", "");
			await expect.element(checkbox).not.toHaveAttribute("aria-invalid");

			await userEvent.click(screen.getByText("Submit"));
			await expect.element(checkbox).toHaveAttribute("aria-invalid", "true");

			await userEvent.click(checkbox);
			await expect.element(checkbox).toHaveAttribute("data-checked", "");
			await expect.element(checkbox).not.toHaveAttribute("aria-invalid");

			await userEvent.click(checkbox);
			await expect.element(checkbox).toHaveAttribute("data-unchecked", "");
			await expect.element(checkbox).toHaveAttribute("aria-invalid");

			await userEvent.click(checkbox);
			await expect.element(checkbox).toHaveAttribute("data-checked", "");
			await expect.element(checkbox).not.toHaveAttribute("aria-invalid");
		});

		it("validates once per press in onChange mode", async () => {
			const validate = vi.fn();
			const screen = await render(CheckboxInField, {
				root: { validationMode: "onChange", validate },
			});

			await userEvent.click(screen.getByRole("checkbox"));

			expect(validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.lastCall?.[0]).toBe(true);
		});

		it("validates again in onChange mode when its bound value changes from outside", async () => {
			const validateSpy = vi.fn((value: unknown) => ((value as boolean) ? "error" : null));
			const screen = await render(CheckboxFieldBound, {
				"data-testid": "button",
				root: { validationMode: "onChange", validate: validateSpy, name: "terms" },
			});
			const button = screen.getByTestId("button");
			const toggle = screen.getByText("Toggle externally");

			await expect.element(button).not.toHaveAttribute("aria-invalid");
			const initialCallCount = validateSpy.mock.calls.length;

			await userEvent.click(toggle);

			await expect.element(button).toHaveAttribute("aria-invalid", "true");
			expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
			expect(validateSpy.mock.lastCall?.[0]).toBe(true);
		});

		describe("Field.Label", () => {
			it("points at the hidden input beside it, names the checkbox and presses it", async () => {
				const screen = await render(CheckboxInField, { label: "sibling" });

				const label = screen.getByText("Label").element();
				expect(label.getAttribute("id")).not.toBe(null);

				expect(label.getAttribute("for")).toBe(hiddenInput(screen.container).getAttribute("id"));

				const checkbox = screen.getByRole("checkbox");
				expect(checkbox.element().getAttribute("aria-labelledby")).toBe(label.getAttribute("id"));
				await expect.element(checkbox).toHaveAttribute("aria-checked", "false");

				await userEvent.click(screen.getByText("Label"));
				await expect.element(checkbox).toHaveAttribute("aria-checked", "true");
			});

			it("points at the hidden input of the checkbox it wraps, and names it", async () => {
				const screen = await render(CheckboxInField, { label: "wrapping", labelText: "OK" });

				const label = screen.getByTestId("label").element();
				expect(label.getAttribute("for")).not.toBe(null);
				expect(label.getAttribute("for")).toBe(hiddenInput(screen.container).getAttribute("id"));

				const checkbox = screen.getByRole("checkbox");
				expect(label.getAttribute("id")).not.toBe(null);
				expect(checkbox.element().getAttribute("aria-labelledby")).toBe(label.getAttribute("id"));

				await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
				await userEvent.click(screen.getByText("OK"));
				await expect.element(checkbox).toHaveAttribute("aria-checked", "true");
			});
		});
	});

	describe("in a Field.Item", () => {
		it("is disabled by a disabled Field.Item", async () => {
			const screen = await render(CheckboxInItem, { item: { disabled: true } });
			const checkbox = screen.getByRole("checkbox");

			await expect.element(checkbox).toHaveAttribute("aria-disabled", "true");
			await expect.element(checkbox).toHaveAttribute("data-disabled", "");

			// `force`: the pointer presses an aria-disabled element, which it otherwise waits on.
			await userEvent.click(checkbox, { force: true });
			await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		});

		it("is pointed at and named by the item's Field.Label", async () => {
			const screen = await render(CheckboxInItem);

			const label = screen.getByText("Item label");
			await expect.element(label).toHaveAttribute("for", hiddenInput(screen.container).id);
			await expect
				.element(screen.getByRole("checkbox"))
				.toHaveAttribute("aria-labelledby", label.element().id);

			await userEvent.click(label);
			await expect.element(screen.getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
		});
	});

	describe("in a CheckboxGroup in a Field", () => {
		const sharedFieldRootGroup = (nativeButton: boolean) => ({
			field: { name: "apples" },
			fieldLabel: "Apples",
			group: { allValues: ["fuji", "gala"] },
			checkboxes: [
				{ parent: true, "data-testid": "parent" },
				{ value: "fuji", "data-testid": "fuji" },
				{ value: "gala", "data-testid": "gala" },
			].map((props) => ({ props, render: nativeButton ? ("button" as const) : undefined })),
		});

		// `expectedCount` is required: a set of unique ids is trivially unique when it is empty, so
		// a regression that drops every id would otherwise pass.
		function expectUniqueIds(expectedCount: number) {
			const ids = Array.from(document.querySelectorAll("[id]"), (element) => element.id);
			expect(ids).toHaveLength(expectedCount);
			expect(new Set(ids).size).toBe(ids.length);
		}

		it.each([false, true])(
			"keeps every id unique in a group sharing one Field.Root (nativeButton=%s)",
			async (nativeButton) => {
				const screen = await render(CheckboxGroupInField, sharedFieldRootGroup(nativeButton));

				expectUniqueIds(nativeButton ? 4 : 7);
				// The relationship has to reach the exposed checkboxes, not the hidden inputs.
				expect(
					screen.getByTestId("parent").element().getAttribute("aria-controls")!.split(" "),
				).toEqual([
					screen.getByTestId("fuji").element().id,
					screen.getByTestId("gala").element().id,
				]);
			},
		);

		it.each([false, true])(
			"keeps every id unique without allValues in a shared Field.Root (nativeButton=%s)",
			async (nativeButton) => {
				await render(CheckboxGroupInField, {
					field: { name: "apples" },
					fieldLabel: "Apples",
					checkboxes: [{ value: "fuji" }, { value: "gala" }].map((props) => ({
						props,
						render: nativeButton ? ("button" as const) : undefined,
					})),
				});

				expectUniqueIds(nativeButton ? 3 : 5);
			},
		);

		it("names each checkbox in a shared Field.Root by its own label", async () => {
			const screen = await render(CheckboxGroupInField, {
				field: { name: "apples" },
				group: { allValues: ["fuji", "gala"] },
				checkboxes: [
					{ props: { parent: true, "data-testid": "parent" }, label: "native", labelText: "All" },
					{ props: { value: "fuji", "data-testid": "fuji" }, label: "native", labelText: "Fuji" },
					{ props: { value: "gala", "data-testid": "gala" }, label: "native", labelText: "Gala" },
				],
			});

			for (const [index, name] of ["All", "Fuji", "Gala"].entries()) {
				const testId = ["parent", "fuji", "gala"][index]!;
				const labelId = screen.getByTestId(testId).element().getAttribute("aria-labelledby")!;
				expect(document.getElementById(labelId)).toHaveTextContent(name);
			}
		});

		it("points each item's wrapping label at its checkbox's input, which a press on it toggles", async () => {
			const changeSpy = vi.fn();
			const screen = await render(CheckboxGroupInField, {
				field: { name: "apple" },
				group: { defaultValue: ["fuji-apple", "gala-apple"] },
				checkboxes: [
					{ props: { value: "fuji-apple" }, labelText: "Fuji" },
					{ props: { value: "gala-apple" }, labelText: "Gala" },
					{
						props: { value: "granny-smith-apple", onCheckedChange: changeSpy },
						labelText: "Granny Smith",
					},
				].map((spec) => ({ ...spec, item: true, label: "wrapping" as const })),
			});
			const checkboxes = screen.getByRole("checkbox").elements();
			const labels = screen.getByTestId("label").elements();
			const inputs = document.querySelectorAll('input[type="checkbox"]');

			for (const [index, checkbox] of checkboxes.entries()) {
				const label = labels[index]!;
				const input = inputs[index]!;

				expect(label.getAttribute("for")).not.toBe(null);
				expect(label.getAttribute("for")).toBe(input.getAttribute("id"));
				expect(label.getAttribute("id")).not.toBe(null);
				expect(label.getAttribute("id")).toBe(checkbox.getAttribute("aria-labelledby"));
			}

			await userEvent.click(screen.getByText("Granny Smith"));
			expect(changeSpy.mock.calls.length).toBe(1);
		});

		it("points each item's label at its checkbox's input, and its description at the checkbox", async () => {
			const changeSpy = vi.fn();
			const screen = await render(CheckboxGroupInField, {
				field: { name: "apple" },
				group: { defaultValue: ["fuji-apple", "gala-apple"] },
				checkboxes: [
					{
						props: { value: "fuji-apple" },
						labelText: "Fuji",
						description: "A fuji apple is the round, edible fruit of an apple tree",
					},
					{
						props: { value: "gala-apple", onCheckedChange: changeSpy },
						labelText: "Gala",
						description: "A gala apple is the round, edible fruit of an apple tree",
					},
				].map((spec) => ({ ...spec, item: true, label: "after" as const })),
			});
			const checkboxes = screen.getByRole("checkbox").elements();
			const labels = screen.getByTestId("label").elements();
			const descriptions = screen.getByTestId("description").elements();
			const inputs = document.querySelectorAll('input[type="checkbox"]');

			for (const [index, checkbox] of checkboxes.entries()) {
				const label = labels[index]!;
				const description = descriptions[index]!;
				const input = inputs[index]!;

				expect(label.getAttribute("for")).not.toBe(null);
				expect(label.getAttribute("for")).toBe(input.getAttribute("id"));
				expect(label.getAttribute("id")).not.toBe(null);
				expect(label.getAttribute("id")).toBe(checkbox.getAttribute("aria-labelledby"));
				expect(description.getAttribute("id")).not.toBe(null);
				expect(description.getAttribute("id")).toBe(checkbox.getAttribute("aria-describedby"));
			}

			await userEvent.click(screen.getByText("Gala"));
			expect(changeSpy.mock.calls.length).toBe(1);
		});

		it("gives a valueless child of a parent checkbox's group an input id", async () => {
			await render(CheckboxGroupDemo, { group: { allValues: ["one"] }, checkboxes: [{}] });

			expect(document.querySelector<HTMLInputElement>('input[type="checkbox"]')!.id).not.toBe("");
		});

		it("gives a valueless native button child of a parent checkbox's group an id", async () => {
			const screen = await render(CheckboxGroupDemo, {
				group: { allValues: ["one"] },
				checkboxes: [{ render: "button" }],
			});

			expect(screen.getByRole("checkbox").element().id).not.toBe("");
		});
	});
});
