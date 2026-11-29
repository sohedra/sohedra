// CheckboxGroup in a Field: data-dirty and data-filled, validation on change, on blur and on
// submit with the group's value, a Field.Item, and a Fieldset. Its checkboxes' ids and labels in
// the field are in checkbox/checkbox-root.field.test.ts.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { tabAway } from "../../kit/kit-keyboard.js";
import type { CheckboxSpec } from "./fixtures/checkbox-group-demo.svelte";
import CheckboxGroupFieldsetAsGroup from "./fixtures/checkbox-group-fieldset-as-group.svelte";
import CheckboxGroupInField from "./fixtures/checkbox-group-in-field.svelte";
import CheckboxGroupInFieldset from "./fixtures/checkbox-group-in-fieldset.svelte";
import CheckboxGroupInForm from "./fixtures/checkbox-group-in-form.svelte";
import CheckboxGroupOrControl from "./fixtures/checkbox-group-or-control.svelte";

/** Checkboxes with these props, each in a Field.Item when `item`. */
const boxes = (list: Array<Record<string, unknown>>, extra: Partial<CheckboxSpec> = {}) =>
	list.map((props) => ({ ...extra, props }));

/** The checkboxes with test id `checkbox`, in document order. */
const checkboxesById = (testid: string) =>
	page
		.getByTestId(testid)
		.elements()
		.map((element) => page.elementLocator(element));

describe("CheckboxGroup", () => {
	describe("in a Field", () => {
		it("shows data-dirty while its value differs from the initial one", async () => {
			const screen = await render(CheckboxGroupInField, {
				field: { name: "fruits" },
				group: { defaultValue: ["apple"] },
				checkboxes: boxes(
					[
						{ value: "apple", "data-testid": "apple" },
						{ value: "banana", "data-testid": "banana" },
					],
					{ item: true },
				),
			});
			const group = screen.getByRole("group");
			const banana = screen.getByTestId("banana");

			await expect.element(group).not.toHaveAttribute("data-dirty");

			await userEvent.click(banana);

			await expect.element(group).toHaveAttribute("data-dirty", "");

			await userEvent.click(banana);

			await expect.element(group).not.toHaveAttribute("data-dirty");
		});

		it("shows data-filled from its value, though no checkbox holds that value", async () => {
			const screen = await render(CheckboxGroupInField, {
				field: { name: "fruits" },
				group: { defaultValue: ["cherry"] },
				checkboxes: boxes([{ value: "apple", "data-testid": "apple" }], { item: true }),
			});
			const group = screen.getByRole("group");
			const apple = screen.getByTestId("apple");

			await expect.element(group).toHaveAttribute("data-filled", "");

			await userEvent.click(apple);
			await userEvent.click(apple);

			await expect.element(group).toHaveAttribute("data-filled", "");
		});

		it("shows data-filled on every checkbox while any is checked", async () => {
			const screen = await render(CheckboxGroupInField, {
				group: { defaultValue: ["1", "2"] },
				checkboxes: [
					{ props: { name: "1", "data-testid": "button-1" } },
					{ props: { name: "2", "data-testid": "button-2" } },
				],
			});
			const button1 = screen.getByTestId("button-1");
			const button2 = screen.getByTestId("button-2");

			await expect.element(button1).toHaveAttribute("data-filled");
			await expect.element(button2).toHaveAttribute("data-filled");

			await userEvent.click(button1);

			await expect.element(button1).toHaveAttribute("data-filled");
			await expect.element(button2).toHaveAttribute("data-filled");

			await userEvent.click(button2);

			await expect.element(button1).not.toHaveAttribute("data-filled");
			await expect.element(button2).not.toHaveAttribute("data-filled");
		});

		describe("validation", () => {
			const required = { match: "valueMissing" as const, text: "required" };

			it("keeps the required error in onChange mode until every required checkbox is ticked", async () => {
				const screen = await render(CheckboxGroupInField, {
					field: { name: "protocols", validationMode: "onChange" },
					errors: [required],
					group: { defaultValue: [] },
					checkboxes: boxes(
						[
							{ value: "http", "data-testid": "cb-http", required: true },
							{ value: "https", "data-testid": "cb-https", required: true },
						],
						{ item: true },
					),
				});

				expect(screen.getByTestId("error").query()).toBe(null);

				// Ticking the second checkbox must not clear the requirement on the first.
				await userEvent.click(screen.getByTestId("cb-https"));
				await expect.element(screen.getByTestId("error")).toHaveTextContent("required");

				await userEvent.click(screen.getByTestId("cb-http"));
				await expect.poll(() => screen.getByTestId("error").query()).toBe(null);
			});

			it("keeps the required error in onBlur mode until every required checkbox is ticked", async () => {
				const screen = await render(CheckboxGroupInField, {
					field: { name: "protocols", validationMode: "onBlur" },
					errors: [required],
					group: { defaultValue: [] },
					checkboxes: boxes(
						[
							{ value: "http", "data-testid": "cb-http", required: true },
							{ value: "https", "data-testid": "cb-https", required: true },
						],
						{ item: true },
					),
				});

				await userEvent.click(screen.getByTestId("cb-https"));
				expect(screen.getByTestId("error").query()).toBe(null);

				(screen.getByTestId("cb-https").element() as HTMLElement).focus();
				await tabAway();
				await expect.element(screen.getByTestId("error")).toHaveTextContent("required");

				await userEvent.click(screen.getByTestId("cb-http"));
				await expect.poll(() => screen.getByTestId("error").query()).toBe(null);
			});

			it("leaves no stale custom error as checkboxes are toggled in onChange mode", async () => {
				const validateSpy = vi.fn((value: unknown) =>
					(value as string[]).length < 2 ? "pick two" : null,
				);
				const screen = await render(CheckboxGroupInField, {
					field: { name: "protocols", validationMode: "onChange", validate: validateSpy },
					group: { defaultValue: [] },
					checkboxes: boxes(
						[
							{ value: "http", "data-testid": "cb-http" },
							{ value: "https", "data-testid": "cb-https" },
						],
						{ item: true },
					),
				});
				const http = screen.getByTestId("cb-http");
				const https = screen.getByTestId("cb-https");

				await userEvent.click(http);
				await expect.element(http).toHaveAttribute("aria-invalid", "true");

				// Selecting both clears the field's error; no stale custom result keeps the group invalid.
				await userEvent.click(https);
				await expect.element(http).not.toHaveAttribute("aria-invalid");
				await expect.element(https).not.toHaveAttribute("aria-invalid");

				// Unticking one brings the real error back, not a phantom from an earlier commit.
				await userEvent.click(http);
				await expect.element(https).toHaveAttribute("aria-invalid", "true");
			});

			it("clears the custom validity of a disabled checkbox's input once the group is valid", async () => {
				const validate = (nextValue: unknown) =>
					(nextValue as string[]).length < 2 ? "pick two" : null;
				const checkboxes = (disabled: boolean) =>
					boxes(
						[
							{ value: "http", "data-testid": "cb-http", disabled },
							{ value: "https", "data-testid": "cb-https" },
						],
						{ item: true },
					);
				const screen = await render(CheckboxGroupInField, {
					field: { name: "protocols", validationMode: "onChange", validate },
					binding: true,
					initial: [],
					checkboxes: checkboxes(false),
				});

				await userEvent.click(screen.getByTestId("cb-http"));

				const httpInput = document.querySelector<HTMLInputElement>(
					'input[type="checkbox"][value="http"]',
				);
				await expect.poll(() => httpInput?.validity.customError).toBe(true);

				await screen.rerender({ checkboxes: checkboxes(true) });
				await userEvent.click(screen.getByTestId("cb-https"));

				await expect.poll(() => httpInput?.validity.customError).toBe(false);
			});

			it("validates on submit in onSubmit mode, then on each change, with the group's value", async () => {
				const validateSpy = vi.fn((value: unknown) => {
					const v = value as string[];
					if (v.length === 0) {
						return "custom error 1";
					}
					if (v.length < 2) {
						return "custom error 2";
					}
					if (v.includes("two")) {
						return "custom error 3";
					}
					return null;
				});
				const screen = await render(CheckboxGroupInForm, {
					field: { name: "test", validate: validateSpy },
					group: { defaultValue: [] },
					checkboxes: boxes(
						[
							{ value: "one", "data-testid": "checkbox" },
							{ value: "two", "data-testid": "checkbox" },
							{ value: "three", "data-testid": "checkbox" },
						],
						{ item: true },
					),
				});
				const checkboxes = checkboxesById("checkbox");
				const [checkbox1, checkbox2, checkbox3] = checkboxes;
				for (const checkbox of checkboxes) {
					await expect.element(checkbox).not.toHaveAttribute("aria-invalid");
				}

				await userEvent.click(checkbox2!);
				for (const checkbox of checkboxes) {
					await expect.element(checkbox).not.toHaveAttribute("aria-invalid");
				}

				await userEvent.click(screen.getByText("Submit"));
				for (const checkbox of checkboxes) {
					await expect.element(checkbox).toHaveAttribute("aria-invalid");
				}

				await userEvent.click(checkbox1!);
				expect(validateSpy.mock.lastCall?.[0]).toEqual(["two", "one"]);
				for (const checkbox of checkboxes) {
					await expect.element(checkbox).toHaveAttribute("aria-invalid");
				}
				await userEvent.click(checkbox2!);
				await userEvent.click(checkbox3!);
				expect(validateSpy.mock.lastCall?.[0]).toEqual(["one", "three"]);
				for (const checkbox of checkboxes) {
					await expect.element(checkbox).not.toHaveAttribute("aria-invalid");
				}
			});

			it("validates on each change in onChange mode, with the group's value", async () => {
				const validateSpy = vi.fn((value: unknown) =>
					(value as string[]).includes("one") ? "error" : null,
				);
				await render(CheckboxGroupInField, {
					field: { validationMode: "onChange", validate: validateSpy, name: "apple" },
					group: { defaultValue: ["one"] },
					checkboxes: boxes(
						[
							{ value: "one", "data-testid": "checkbox" },
							{ value: "two", "data-testid": "checkbox" },
							{ value: "three", "data-testid": "checkbox" },
						],
						{ item: true },
					),
				});
				const checkboxes = checkboxesById("checkbox");
				const [checkbox1, checkbox2, checkbox3] = checkboxes;

				for (const checkbox of checkboxes) {
					await expect.element(checkbox).not.toHaveAttribute("aria-invalid");
				}

				await userEvent.click(checkbox1!);
				for (const checkbox of checkboxes) {
					await expect.element(checkbox).not.toHaveAttribute("aria-invalid");
				}
				expect(validateSpy.mock.calls.length).toBe(1);
				expect(validateSpy.mock.lastCall?.[0]).toEqual([]);

				await userEvent.click(checkbox2!);
				for (const checkbox of checkboxes) {
					await expect.element(checkbox).not.toHaveAttribute("aria-invalid");
				}
				expect(validateSpy.mock.calls.length).toBe(2);
				expect(validateSpy.mock.lastCall?.[0]).toEqual(["two"]);

				await userEvent.click(checkbox1!);
				for (const checkbox of checkboxes) {
					await expect.element(checkbox).toHaveAttribute("aria-invalid", "true");
				}
				expect(validateSpy.mock.calls.length).toBe(3);
				expect(validateSpy.mock.lastCall?.[0]).toEqual(["two", "one"]);

				await userEvent.click(checkbox3!);
				for (const checkbox of checkboxes) {
					await expect.element(checkbox).toHaveAttribute("aria-invalid", "true");
				}
			});

			it("validates the group's value when the parent checkbox is pressed", async () => {
				const validateSpy = vi.fn((_value: unknown) => null);
				const screen = await render(CheckboxGroupInField, {
					field: { validationMode: "onChange", validate: validateSpy, name: "fruits" },
					group: { allValues: ["apple", "orange"] },
					checkboxes: boxes([
						{ parent: true, "data-testid": "parent" },
						{ value: "apple" },
						{ value: "orange" },
					]),
				});
				const parent = screen.getByTestId("parent");

				await userEvent.click(parent);
				expect(validateSpy).toHaveBeenCalledTimes(1);
				expect(validateSpy.mock.lastCall?.[0]).toEqual(["apple", "orange"]);

				await userEvent.click(parent);
				expect(validateSpy).toHaveBeenCalledTimes(2);
				expect(validateSpy.mock.lastCall?.[0]).toEqual([]);
			});

			it("validates again in onChange mode when its bound value changes from outside", async () => {
				const validateSpy = vi.fn((value: unknown) =>
					(value as string[]).includes("one") ? "error" : null,
				);
				const screen = await render(CheckboxGroupInField, {
					field: { validationMode: "onChange", validate: validateSpy, name: "apple" },
					binding: true,
					initial: [],
					setters: { "Select externally": ["one"] },
					checkboxes: boxes(
						[
							{ value: "one", "data-testid": "checkbox" },
							{ value: "two", "data-testid": "checkbox" },
						],
						{ item: true },
					),
				});
				const checkboxes = checkboxesById("checkbox");

				for (const checkbox of checkboxes) {
					await expect.element(checkbox).not.toHaveAttribute("aria-invalid");
				}
				const initialCallCount = validateSpy.mock.calls.length;

				await userEvent.click(screen.getByText("Select externally"));

				for (const checkbox of checkboxes) {
					await expect.element(checkbox).toHaveAttribute("aria-invalid", "true");
				}
				expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
				expect(validateSpy.mock.lastCall?.[0]).toEqual(["one"]);
			});

			it("validates in onBlur mode each time a checkbox is blurred, with the group's value", async () => {
				const validateSpy = vi.fn((value: unknown) =>
					(value as string[]).includes("one") ? "error" : null,
				);
				await render(CheckboxGroupInField, {
					field: { validationMode: "onBlur", validate: validateSpy, name: "apple" },
					errors: [{}],
					group: { defaultValue: ["one"] },
					checkboxes: boxes(
						[
							{ value: "one", "data-testid": "checkbox" },
							{ value: "two", "data-testid": "checkbox" },
							{ value: "three", "data-testid": "checkbox" },
						],
						{ item: true },
					),
				});
				const checkboxes = checkboxesById("checkbox");
				const [checkbox1, , checkbox3] = checkboxes;
				const blur = (checkbox: typeof checkbox1) => (checkbox!.element() as HTMLElement).blur();

				for (const checkbox of checkboxes) {
					await expect.element(checkbox).not.toHaveAttribute("aria-invalid");
				}

				await userEvent.click(checkbox1!);
				expect(validateSpy.mock.calls.length).toBe(0);
				(checkbox1!.element() as HTMLElement).focus();
				blur(checkbox1);
				await expect.poll(() => validateSpy.mock.calls.length).toBe(1);
				expect(validateSpy.mock.lastCall?.[0]).toEqual([]);

				for (const checkbox of checkboxes) {
					await expect.element(checkbox).not.toHaveAttribute("aria-invalid");
				}

				await userEvent.click(checkbox3!);
				expect(validateSpy.mock.calls.length).toBe(1);
				(checkbox3!.element() as HTMLElement).focus();
				blur(checkbox3);
				await expect.poll(() => validateSpy.mock.calls.length).toBe(2);
				expect(validateSpy.mock.lastCall?.[0]).toEqual(["three"]);

				for (const checkbox of checkboxes) {
					await expect.element(checkbox).not.toHaveAttribute("aria-invalid");
				}

				await userEvent.click(checkbox1!);
				expect(validateSpy.mock.calls.length).toBe(2);
				(checkbox1!.element() as HTMLElement).focus();
				blur(checkbox1);
				await expect.poll(() => validateSpy.mock.calls.length).toBe(3);
				expect(validateSpy.mock.lastCall?.[0]).toEqual(["three", "one"]);

				for (const checkbox of checkboxes) {
					await expect.element(checkbox).toHaveAttribute("aria-invalid", "true");
				}
			});
		});

		describe("its labels", () => {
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

			it("is named by the Field.Label, which points at none of its checkboxes", async () => {
				const screen = await render(CheckboxGroupInField, sharedFieldRootGroup(false));

				const label = screen.getByText("Apples");
				await expect.element(label).not.toHaveAttribute("for");
				await expect
					.element(screen.getByRole("group"))
					.toHaveAttribute("aria-labelledby", label.element().id);
			});

			it("describes the group and each checkbox by the group's Field.Description", async () => {
				const screen = await render(CheckboxGroupInField, {
					field: { name: "apple" },
					group: { defaultValue: [], "aria-describedby": "external-description" },
					groupDescription: "Group description",
					checkboxes: [
						{
							props: { value: "fuji-apple", "aria-describedby": "checkbox-description" },
							item: true,
							label: "wrapping",
							labelText: "Fuji",
						},
					],
				});

				const groupDescriptionId = screen
					.getByTestId("group-description")
					.element()
					.getAttribute("id");
				expect(groupDescriptionId).not.toBe(null);
				expect(screen.getByRole("group").element().getAttribute("aria-describedby")).toContain(
					groupDescriptionId,
				);
				expect(screen.getByRole("checkbox").element().getAttribute("aria-describedby")).toContain(
					groupDescriptionId,
				);
				await expect
					.element(screen.getByRole("checkbox"))
					.toHaveAttribute("aria-describedby", `checkbox-description ${groupDescriptionId}`);
				await expect
					.element(screen.getByRole("group"))
					.toHaveAttribute("aria-describedby", `external-description ${groupDescriptionId}`);
			});

			it("lets the Field.Label point at the control that replaces the group", async () => {
				const screen = await render(CheckboxGroupOrControl, { multi: true });

				// The group is named through `aria-labelledby`, so it suppresses `for` entirely.
				await expect.element(screen.getByText("Answer")).not.toHaveAttribute("for");

				await screen.rerender({ multi: false });

				await expect
					.element(screen.getByText("Answer"))
					.toHaveAttribute("for", screen.getByTestId("control").element().id);
			});
		});

		describe("with Field.Items", () => {
			it("doesn't let a checkbox its Field.Item disables change", async () => {
				const onValueChange = vi.fn();
				const screen = await render(CheckboxGroupInField, {
					field: { name: "apple" },
					group: { defaultValue: [], onValueChange },
					checkboxes: [
						{ item: { disabled: true }, props: { value: "fuji-apple" } },
						{ item: true, props: { value: "gala-apple" } },
					],
				});
				const checkboxes = screen.getByRole("checkbox");

				// `force`: the pointer presses an aria-disabled element, which it otherwise waits on.
				await userEvent.click(checkboxes.nth(0), { force: true });
				expect(onValueChange.mock.calls.length).toBe(0);
				await userEvent.click(checkboxes.nth(1));
				expect(onValueChange.mock.calls.length).toBe(1);
			});

			it("points a Field.Item's label at its parent checkbox, which a press on it toggles", async () => {
				const screen = await render(CheckboxGroupInField, {
					group: { allValues: ["a", "b"] },
					checkboxes: [
						{
							item: true,
							label: "wrapping",
							labelText: "Toggle all",
							props: { parent: true, "data-testid": "parent" },
						},
						{ props: { value: "a", "data-testid": "a" } },
						{ props: { value: "b", "data-testid": "b" } },
					],
				});
				const label = screen.getByText("Toggle all").element().closest("label") as HTMLLabelElement;
				const parent = screen.getByTestId("parent");

				expect(label).toHaveAttribute("for");
				expect(label.control).toHaveAttribute("type", "checkbox");
				await userEvent.click(screen.getByText("Toggle all"));
				await expect.element(parent).toHaveAttribute("aria-checked", "true");
				await expect.element(screen.getByTestId("a")).toHaveAttribute("aria-checked", "true");
				await expect.element(screen.getByTestId("b")).toHaveAttribute("aria-checked", "true");
			});
		});
	});

	describe("in a Fieldset", () => {
		it("is disabled with every checkbox in a disabled Fieldset", async () => {
			const screen = await render(CheckboxGroupInFieldset, { disabled: true });
			const group = screen.getByTestId("group");

			await expect.element(group).toHaveAttribute("data-disabled");
			for (const id of ["checkbox-a", "checkbox-b"]) {
				await expect.element(screen.getByTestId(id)).toHaveAttribute("aria-disabled", "true");
				await expect.element(screen.getByTestId(id)).toHaveAttribute("data-disabled");
			}

			// `force`: the pointer presses an aria-disabled element, which it otherwise waits on.
			await userEvent.click(screen.getByTestId("checkbox-b"), { force: true });
			await userEvent.click(screen.getByTestId("checkbox-a"), { force: true });

			await expect
				.element(screen.getByTestId("checkbox-a"))
				.toHaveAttribute("aria-checked", "true");
			await expect
				.element(screen.getByTestId("checkbox-b"))
				.toHaveAttribute("aria-checked", "false");
		});

		it("stays enabled in an enabled Fieldset", async () => {
			const screen = await render(CheckboxGroupInFieldset, { disabled: false });

			await expect.element(screen.getByTestId("group")).not.toHaveAttribute("data-disabled");
			await expect.element(screen.getByTestId("checkbox-b")).not.toHaveAttribute("data-disabled");

			await userEvent.click(screen.getByTestId("checkbox-b"));

			await expect
				.element(screen.getByTestId("checkbox-b"))
				.toHaveAttribute("aria-checked", "true");
		});

		it("disables its checkboxes as the element a disabled Fieldset.Root renders", async () => {
			const screen = await render(CheckboxGroupFieldsetAsGroup);

			await expect.element(screen.getByTestId("checkbox")).toHaveAttribute("data-disabled");
		});
	});
});
