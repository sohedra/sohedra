// CheckboxGroup's value: its element, which checkboxes it checks, onValueChange and its cancel,
// defaultValue (two groups' kept apart), disabled, and the parent's cycle with `indeterminate`
// forced, around a nested group and in a Field. Other presses: checkbox-root.selection.test.ts.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { CheckboxGroupChangeEventDetails } from "#lib/components/checkbox-group/checkbox-group-types.js";
import CheckboxGroup from "#lib/components/checkbox-group/checkbox-group.svelte";

import CheckboxGroupDemo, { type CheckboxSpec } from "./fixtures/checkbox-group-demo.svelte";
import CheckboxGroupInField from "./fixtures/checkbox-group-in-field.svelte";
import CheckboxGroupNested from "./fixtures/checkbox-group-nested.svelte";

/** Checkboxes with these props, each in a Field.Item when `item`. */
const boxes = (list: Array<Record<string, unknown>>, extra: Partial<CheckboxSpec> = {}) =>
	list.map((props) => ({ ...extra, props }));

describe("CheckboxGroup", () => {
	it("puts its id on its element", async () => {
		const screen = await render(CheckboxGroup, { id: "group-id" });

		await expect.element(screen.getByRole("group")).toHaveAttribute("id", "group-id");
	});

	describe("value", () => {
		it("checks the checkboxes whose names it holds, and follows their presses", async () => {
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				initial: ["red"],
				checkboxes: boxes([
					{ name: "red", "data-testid": "red" },
					{ name: "green", "data-testid": "green" },
					{ name: "blue", "data-testid": "blue" },
				]),
			});
			const red = screen.getByTestId("red");
			const green = screen.getByTestId("green");
			const blue = screen.getByTestId("blue");

			await expect.element(red).toHaveAttribute("aria-checked", "true");
			await expect.element(green).toHaveAttribute("aria-checked", "false");
			await expect.element(blue).toHaveAttribute("aria-checked", "false");

			await userEvent.click(green);

			await expect.element(red).toHaveAttribute("aria-checked", "true");
			await expect.element(green).toHaveAttribute("aria-checked", "true");
			await expect.element(blue).toHaveAttribute("aria-checked", "false");

			await userEvent.click(blue);

			await expect.element(red).toHaveAttribute("aria-checked", "true");
			await expect.element(green).toHaveAttribute("aria-checked", "true");
			await expect.element(blue).toHaveAttribute("aria-checked", "true");

			await userEvent.click(green);

			await expect.element(red).toHaveAttribute("aria-checked", "true");
			await expect.element(green).toHaveAttribute("aria-checked", "false");
			await expect.element(blue).toHaveAttribute("aria-checked", "true");
		});

		it("takes an empty string as a checkbox's value", async () => {
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				initial: [""],
				checkboxes: boxes([
					{ value: "", "data-testid": "empty" },
					{ value: "other", "data-testid": "other" },
				]),
			});
			const empty = screen.getByTestId("empty");
			const other = screen.getByTestId("other");

			await expect.element(empty).toHaveAttribute("aria-checked", "true");
			await expect.element(other).toHaveAttribute("aria-checked", "false");

			await userEvent.click(empty);

			await expect.element(empty).toHaveAttribute("aria-checked", "false");
		});

		it("takes a controlled value that becomes undefined as an empty array", async () => {
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				initial: ["red"],
				setters: { Clear: undefined },
				checkboxes: boxes([{ value: "red", "data-testid": "red" }]),
			});

			await expect.element(screen.getByTestId("red")).toHaveAttribute("aria-checked", "true");

			await userEvent.click(screen.getByText("Clear"));

			await expect.element(screen.getByTestId("red")).toHaveAttribute("aria-checked", "false");
		});
	});

	describe("onValueChange", () => {
		it("is called with the value each press makes", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				initial: [],
				group: { onValueChange: handleValueChange },
				checkboxes: boxes([
					{ name: "red", "data-testid": "red" },
					{ name: "green", "data-testid": "green" },
					{ name: "blue", "data-testid": "blue" },
				]),
			});

			await userEvent.click(screen.getByTestId("red"));

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0]![0]).toEqual(["red"]);

			await userEvent.click(screen.getByTestId("green"));

			expect(handleValueChange.mock.calls.length).toBe(2);
			expect(handleValueChange.mock.calls[1]![0]).toEqual(["red", "green"]);

			await userEvent.click(screen.getByTestId("blue"));

			expect(handleValueChange.mock.calls.length).toBe(3);
			expect(handleValueChange.mock.calls[2]![0]).toEqual(["red", "green", "blue"]);
		});

		it("starts from an empty array when defaultValue is left out", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(CheckboxGroupDemo, {
				group: { onValueChange: handleValueChange },
				checkboxes: boxes([
					{ name: "red", "data-testid": "red" },
					{ name: "green", "data-testid": "green" },
					{ name: "blue", "data-testid": "blue" },
				]),
			});
			const red = screen.getByTestId("red");

			await userEvent.click(red);
			expect(handleValueChange.mock.calls[0]![0]).toEqual(["red"]);

			await userEvent.click(screen.getByTestId("green"));
			expect(handleValueChange.mock.calls[1]![0]).toEqual(["red", "green"]);

			await userEvent.click(red);
			expect(handleValueChange.mock.calls[2]![0]).toEqual(["green"]);
		});

		it("leaves the group as it was when it cancels", async () => {
			const handleValueChange = vi.fn(
				(_value: string[], eventDetails: CheckboxGroupChangeEventDetails) => {
					eventDetails.cancel();
				},
			);
			const screen = await render(CheckboxGroupDemo, {
				group: { onValueChange: handleValueChange },
				checkboxes: boxes([
					{ value: "red", "data-testid": "red" },
					{ value: "green", "data-testid": "green" },
				]),
			});
			const red = screen.getByTestId("red");

			await userEvent.click(red);

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0]![0]).toEqual(["red"]);
			await expect.element(red).toHaveAttribute("aria-checked", "false");
			await expect.element(screen.getByTestId("green")).toHaveAttribute("aria-checked", "false");
		});
	});

	describe("defaultValue", () => {
		it("takes null as an empty array", async () => {
			const screen = await render(CheckboxGroup, { defaultValue: null as unknown as string[] });

			await expect.element(screen.getByRole("group")).toBeInTheDocument();
		});

		it("checks the checkboxes it holds at first", async () => {
			const screen = await render(CheckboxGroupDemo, {
				group: { defaultValue: ["red"] },
				checkboxes: boxes([
					{ name: "red", "data-testid": "red" },
					{ name: "green", "data-testid": "green" },
					{ name: "blue", "data-testid": "blue" },
				]),
			});
			const red = screen.getByTestId("red");
			const green = screen.getByTestId("green");
			const blue = screen.getByTestId("blue");

			await expect.element(red).toHaveAttribute("aria-checked", "true");
			await expect.element(green).toHaveAttribute("aria-checked", "false");
			await expect.element(blue).toHaveAttribute("aria-checked", "false");

			await userEvent.click(green);

			await expect.element(red).toHaveAttribute("aria-checked", "true");
			await expect.element(green).toHaveAttribute("aria-checked", "true");
			await expect.element(blue).toHaveAttribute("aria-checked", "false");
		});

		it("keeps two groups' left-out defaults apart", async () => {
			const groupOf = (prefix: string) => ({
				group: { allValues: [`${prefix}-1`, `${prefix}-2`] },
				checkboxes: boxes([
					{ parent: true, "data-testid": `${prefix}-parent` },
					{ value: `${prefix}-1`, "data-testid": `${prefix}-1` },
					{ value: `${prefix}-2`, "data-testid": `${prefix}-2` },
				]),
			});
			// Two renders share the page, so the checkboxes are found on the page.
			await render(CheckboxGroupDemo, groupOf("a"));
			await render(CheckboxGroupDemo, groupOf("b"));
			const aParent = page.getByTestId("a-parent");
			const a1 = page.getByTestId("a-1");
			const a2 = page.getByTestId("a-2");
			const bParent = page.getByTestId("b-parent");
			const b1 = page.getByTestId("b-1");
			const b2 = page.getByTestId("b-2");

			await userEvent.click(a1);
			await expect.element(aParent).toHaveAttribute("aria-checked", "mixed");
			await expect.element(bParent).toHaveAttribute("aria-checked", "false");
			await expect.element(b1).toHaveAttribute("aria-checked", "false");
			await expect.element(b2).toHaveAttribute("aria-checked", "false");

			await userEvent.click(bParent);
			await expect.element(b1).toHaveAttribute("aria-checked", "true");
			await expect.element(b2).toHaveAttribute("aria-checked", "true");
			await expect.element(a1).toHaveAttribute("aria-checked", "true");
			await expect.element(a2).toHaveAttribute("aria-checked", "false");

			await userEvent.click(aParent);
			await expect.element(a1).toHaveAttribute("aria-checked", "true");
			await expect.element(a2).toHaveAttribute("aria-checked", "true");
			await expect.element(bParent).toHaveAttribute("aria-checked", "true");

			await userEvent.click(b1);
			await expect.element(bParent).toHaveAttribute("aria-checked", "mixed");
			await expect.element(aParent).toHaveAttribute("aria-checked", "true");
		});
	});

	describe("disabled", () => {
		const colors = (extra: Record<string, unknown> = {}) =>
			boxes([
				{ name: "red", "data-testid": "red", ...extra },
				{ name: "green", "data-testid": "green" },
				{ name: "blue", "data-testid": "blue" },
			]);

		it("disables every checkbox", async () => {
			const screen = await render(CheckboxGroupDemo, {
				group: { disabled: true },
				checkboxes: colors(),
			});

			for (const id of ["red", "green", "blue"]) {
				await expect.element(screen.getByTestId(id)).toHaveAttribute("aria-disabled", "true");
			}
		});

		it("disables no checkbox when false", async () => {
			const screen = await render(CheckboxGroupDemo, {
				group: { disabled: false },
				checkboxes: colors(),
			});

			for (const id of ["red", "green", "blue"]) {
				await expect.element(screen.getByTestId(id)).not.toHaveAttribute("aria-disabled", "true");
			}
		});

		it("wins over a checkbox's own disabled", async () => {
			const screen = await render(CheckboxGroupDemo, {
				group: { disabled: true },
				checkboxes: colors({ disabled: false }),
			});

			for (const id of ["red", "green", "blue"]) {
				await expect.element(screen.getByTestId(id)).toHaveAttribute("aria-disabled", "true");
			}
		});
	});

	describe("with a parent checkbox whose indeterminate the app forces", () => {
		const allValues = ["a", "b", "c"];
		const cancel = (_: string[], details: CheckboxGroupChangeEventDetails) => details.cancel();

		/** The parent (`indeterminate` as given) and a child per value, `disabled` ones disabled. */
		const specs = (indeterminate: boolean, disabled = ""): CheckboxSpec[] => [
			{ key: "parent", props: { parent: true, indeterminate, "data-testid": "parent" } },
			...allValues.map((value) => ({
				key: value,
				props: { value, disabled: value === disabled, "data-testid": value },
			})),
		];

		/** The values of the children shown checked. */
		const checked = () =>
			allValues.filter(
				(value) => page.getByTestId(value).element().getAttribute("aria-checked") === "true",
			);

		/** The group bound to an empty value, its children cycled to none from the mixed ["a"]. */
		async function cycledToNone() {
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				initial: [],
				group: { allValues },
				checkboxes: specs(false),
			});
			const parent = screen.getByTestId("parent");
			await userEvent.click(screen.getByTestId("a"));
			await userEvent.click(parent);
			await expect.poll(checked).toEqual(allValues);
			await userEvent.click(parent);
			await expect.poll(checked).toEqual([]);
			await screen.rerender({ checkboxes: specs(true) });
			await expect.element(parent).toHaveAttribute("aria-checked", "mixed");
			return { screen, parent };
		}

		it("returns to the mixed value once no longer forced after a full cycle", async () => {
			const { screen, parent } = await cycledToNone();

			await screen.rerender({ checkboxes: specs(false) });
			await expect.element(parent).toHaveAttribute("aria-checked", "false");
			await userEvent.click(parent);

			await expect.poll(checked).toEqual(["a"]);
		});

		it("checks every child while forced indeterminate after a full cycle", async () => {
			const { parent } = await cycledToNone();

			await userEvent.click(parent);

			await expect.poll(checked).toEqual(allValues);
		});

		it("keeps the mixed value when a press while forced indeterminate is canceled", async () => {
			const { screen, parent } = await cycledToNone();

			await screen.rerender({ group: { allValues, onValueChange: cancel } });
			await userEvent.click(parent);
			await expect.poll(checked).toEqual([]);

			await screen.rerender({ group: { allValues }, checkboxes: specs(false) });
			await expect.element(parent).toHaveAttribute("aria-checked", "false");
			await userEvent.click(parent);

			await expect.poll(checked).toEqual(["a"]);
		});

		it("keeps the cycle when forced indeterminate while already mixed", async () => {
			// An unchecked disabled child keeps the group mixed once all the others are checked.
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				initial: [],
				group: { allValues },
				checkboxes: specs(false, "a"),
			});
			const parent = screen.getByTestId("parent");
			await userEvent.click(screen.getByTestId("b"));
			await userEvent.click(parent);
			await expect.element(parent).toHaveAttribute("aria-checked", "mixed");
			await expect.poll(checked).toEqual(["b", "c"]);

			await screen.rerender({ checkboxes: specs(true, "a") });
			await userEvent.click(parent);
			await expect.poll(checked).toEqual([]);

			await screen.rerender({ checkboxes: specs(false, "a") });
			await userEvent.click(parent);
			await expect.poll(checked).toEqual(["b"]);
		});
	});

	describe("with a nested group whose parent forces the outer parent's indeterminate", () => {
		const leaves = ["x", "y", "n1", "n2"];

		/** The leaves shown checked. */
		const checked = () =>
			leaves.filter(
				(value) => page.getByTestId(value).element().getAttribute("aria-checked") === "true",
			);

		it.each([
			{
				name: "returns the outer parent to the value the nested parent set",
				clicked: ["nested-parent"],
				before: ["n1", "n2"],
				expected: [leaves, [], ["n1", "n2"]],
			},
			{
				// Checking all lands on the value the outer parent last proposed.
				name: "checks all from the outer parent after a nested child is unchecked twice",
				clicked: ["outer-parent", "n1", "outer-parent", "n1"],
				before: ["x", "y", "n2"],
				expected: [leaves],
			},
			{
				// The nested group appends its value, so the outer value comes back in another order.
				name: "returns the outer parent to its mixed value after a nested child goes and comes back",
				clicked: ["x", "outer-parent", "n1", "n1"],
				before: leaves,
				expected: [[], ["x"]],
			},
			{
				name: "checks all from the outer parent after a nested child is checked after a full cycle",
				clicked: ["x", "outer-parent", "outer-parent", "n1"],
				before: ["n1"],
				expected: [leaves, [], leaves],
			},
		])("$name", async ({ clicked, before, expected }) => {
			const screen = await render(CheckboxGroupNested);

			for (const id of clicked) {
				await userEvent.click(screen.getByTestId(id));
			}
			await expect.poll(checked).toEqual(before);

			for (const leavesChecked of expected) {
				await userEvent.click(screen.getByTestId("outer-parent"));
				await expect.poll(checked).toEqual(leavesChecked);
			}
		});
	});

	describe("with a parent checkbox in a Field", () => {
		it("drops data-dirty once the parent returns to the initial value", async () => {
			const screen = await render(CheckboxGroupInField, {
				field: { name: "fruits" },
				group: { defaultValue: ["banana", "apple"], allValues: ["apple", "banana", "cherry"] },
				checkboxes: [
					{ props: { parent: true, "data-testid": "parent" } },
					...["apple", "banana", "cherry"].map((value) => ({ props: { value }, item: true })),
				],
			});
			const group = screen.getByRole("group");
			const parent = screen.getByTestId("parent");

			await userEvent.click(parent);
			await userEvent.click(parent);
			await expect.element(group).toHaveAttribute("data-dirty", "");

			await userEvent.click(parent);

			await expect.element(group).not.toHaveAttribute("data-dirty");
		});
	});
});
