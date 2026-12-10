// Checkbox.Root as a group's parent checkbox: its checked and mixed states, the presses that tick
// all, none and the user's own selection, cancelled changes, disabled children, and the children
// its aria-controls names.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { CheckboxGroupChangeEventDetails } from "#lib/components/checkbox-group/checkbox-group-types.js";
import type { CheckboxRootChangeEventDetails } from "#lib/components/checkbox/checkbox-types.js";

import CheckboxGroupDemo, {
	type CheckboxSpec,
} from "../checkbox-group/fixtures/checkbox-group-demo.svelte";

const allValues = ["a", "b", "c"];

const boxes = (list: Array<Record<string, unknown>>): CheckboxSpec[] =>
	list.map((props, index) => ({ key: String(index), props }));

/** The group's checkboxes but the parent. */
const children = () =>
	page
		.getByRole("checkbox")
		.elements()
		.filter((element) => element.getAttribute("data-parent") == null)
		.map((element) => page.elementLocator(element));

const cancel = (_: unknown, eventDetails: { cancel(): void }) => eventDetails.cancel();

describe("Checkbox.Root", () => {
	describe("as a parent checkbox", () => {
		it("ticks every child, then none, without calling their onCheckedChange", async () => {
			const parentCheckedChange = vi.fn();
			const childCheckedChange = vi.fn();
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				initial: [],
				group: { allValues },
				checkboxes: boxes([
					{ parent: true, "data-testid": "parent", onCheckedChange: parentCheckedChange },
					{ value: "a" },
					{ value: "b", onCheckedChange: childCheckedChange },
					{ value: "c" },
				]),
			});
			const checkboxes = children();
			const parent = screen.getByTestId("parent");

			for (const checkbox of checkboxes) {
				await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
			}

			await userEvent.click(parent);
			await expect.element(parent).toHaveAttribute("aria-checked", "true");
			for (const checkbox of checkboxes) {
				await expect.element(checkbox).toHaveAttribute("aria-checked", "true");
			}
			expect(parentCheckedChange.mock.calls.length).toBe(1);
			expect(childCheckedChange.mock.calls.length).toBe(0);

			await userEvent.click(parent);
			await expect.element(parent).toHaveAttribute("aria-checked", "false");
			for (const checkbox of checkboxes) {
				await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
			}
			expect(parentCheckedChange.mock.calls.length).toBe(2);
			expect(childCheckedChange.mock.calls.length).toBe(0);
		});

		it("is mixed while some children are checked", async () => {
			const childCheckedChange = vi.fn();
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				initial: [],
				group: { allValues },
				checkboxes: boxes([
					{ parent: true, "data-testid": "parent" },
					{ value: "a", onCheckedChange: childCheckedChange },
					{ value: "b" },
					{ value: "c" },
				]),
			});
			const checkboxes = children();
			for (const checkbox of checkboxes) {
				await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
			}

			await userEvent.click(checkboxes[0]!);
			expect(childCheckedChange.mock.calls.length).toBe(1);

			await expect.element(screen.getByTestId("parent")).toHaveAttribute("aria-checked", "mixed");
		});

		it("updates an uncontrolled group from its children's presses, calling onValueChange once each", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(CheckboxGroupDemo, {
				group: { allValues, onValueChange: handleValueChange },
				checkboxes: boxes([
					{ parent: true, "data-testid": "parent" },
					{ value: "a", "data-testid": "checkboxA" },
					{ value: "b", "data-testid": "checkboxB" },
					{ value: "c", "data-testid": "checkboxC" },
				]),
			});
			const parent = screen.getByTestId("parent");
			const checkboxA = screen.getByTestId("checkboxA");
			const checkboxB = screen.getByTestId("checkboxB");
			const checkboxC = screen.getByTestId("checkboxC");

			await userEvent.click(checkboxA);

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0]![0]).toEqual(["a"]);
			await expect.element(parent).toHaveAttribute("aria-checked", "mixed");
			await expect.element(checkboxA).toHaveAttribute("aria-checked", "true");
			await expect.element(checkboxB).toHaveAttribute("aria-checked", "false");

			await userEvent.click(parent);

			expect(handleValueChange.mock.calls.length).toBe(2);
			expect(handleValueChange.mock.calls[1]![0]).toEqual(["a", "b", "c"]);
			await expect.element(parent).toHaveAttribute("aria-checked", "true");
			for (const checkbox of [checkboxA, checkboxB, checkboxC]) {
				await expect.element(checkbox).toHaveAttribute("aria-checked", "true");
			}

			await userEvent.click(parent);

			expect(handleValueChange.mock.calls.length).toBe(3);
			expect(handleValueChange.mock.calls[2]![0]).toEqual([]);
			await expect.element(parent).toHaveAttribute("aria-checked", "false");
			for (const checkbox of [checkboxA, checkboxB, checkboxC]) {
				await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
			}
		});

		it("is mixed from the start when the bound value holds some children", async () => {
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				initial: ["a"],
				group: { allValues },
				checkboxes: boxes([
					{ parent: true, "data-testid": "parent" },
					{ value: "a", "data-testid": "checkboxA" },
					{ value: "b" },
					{ value: "c" },
				]),
			});

			await expect.element(screen.getByTestId("parent")).toHaveAttribute("aria-checked", "mixed");
			await expect.element(screen.getByTestId("checkboxA")).toHaveAttribute("aria-checked", "true");
		});

		it("is checked once every child is pressed checked", async () => {
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				initial: ["a"],
				group: { allValues },
				checkboxes: boxes([
					{ parent: true, "data-testid": "parent" },
					{ value: "a", "data-testid": "checkboxA" },
					{ value: "b" },
					{ value: "c" },
				]),
			});
			await expect.element(screen.getByTestId("parent")).toHaveAttribute("aria-checked", "mixed");
			const checkboxA = screen.getByTestId("checkboxA");
			await expect.element(checkboxA).toHaveAttribute("aria-checked", "true");

			for (const checkbox of children()) {
				if (checkbox.element() !== checkboxA.element()) {
					await userEvent.click(checkbox);
				}
			}

			await expect.element(screen.getByTestId("parent")).toHaveAttribute("aria-checked", "true");
		});

		it("cycles all, none, then the user's own selection after a child's press", async () => {
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				initial: [],
				group: { allValues },
				checkboxes: boxes([
					{ parent: true, "data-testid": "parent" },
					{ value: "a", "data-testid": "checkboxA" },
					{ value: "b" },
					{ value: "c" },
				]),
			});
			const checkboxes = children();
			const checkboxA = screen.getByTestId("checkboxA");
			const parent = screen.getByTestId("parent");

			await userEvent.click(checkboxA);
			await expect.element(parent).toHaveAttribute("aria-checked", "mixed");

			await userEvent.click(parent);
			for (const checkbox of checkboxes) {
				await expect.element(checkbox).toHaveAttribute("aria-checked", "true");
			}

			await userEvent.click(parent);
			for (const checkbox of checkboxes) {
				await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
			}

			await userEvent.click(parent);
			await expect.element(parent).toHaveAttribute("aria-checked", "mixed");
			await expect.element(checkboxA).toHaveAttribute("aria-checked", "true");
			for (const checkbox of checkboxes) {
				await expect
					.element(checkbox)
					.toHaveAttribute(
						"aria-checked",
						checkbox.element() === checkboxA.element() ? "true" : "false",
					);
			}
		});

		it("selects no child without a value of its own", async () => {
			const screen = await render(CheckboxGroupDemo, {
				group: { allValues: ["a"] },
				checkboxes: boxes([
					{ parent: true, "data-testid": "parent" },
					{ id: "standalone", "data-testid": "no-value" },
					{ value: "a", "data-testid": "checkbox-a" },
				]),
			});
			const parent = screen.getByTestId("parent");
			const noValue = screen.getByTestId("no-value");

			await userEvent.click(parent);

			await expect.element(parent).toHaveAttribute("aria-checked", "true");
			await expect
				.element(screen.getByTestId("checkbox-a"))
				.toHaveAttribute("aria-checked", "true");
			await expect.element(noValue).toHaveAttribute("aria-checked", "false");
			expect(noValue.element().nextElementSibling).toHaveAttribute("id", "standalone");
		});

		describe("made indeterminate by its own prop", () => {
			const manualParent = {
				group: { value: [], allValues: ["one"] },
				checkboxes: [
					{ props: { parent: true, indeterminate: true, "data-testid": "parent" } },
					{ props: { value: "one" } },
				],
			};

			it("is mixed", async () => {
				const screen = await render(CheckboxGroupDemo, manualParent);

				await expect.element(screen.getByTestId("parent")).toHaveAttribute("aria-checked", "mixed");
			});

			it("sets its hidden input's indeterminate property", async () => {
				await render(CheckboxGroupDemo, manualParent);

				const input = document.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
				expect(input.indeterminate).toBe(true);
			});
		});

		describe("when a change is cancelled", () => {
			it("leaves every checkbox as it was when the parent's onCheckedChange cancels", async () => {
				const handleValueChange = vi.fn();
				const handleParentChange = vi.fn(
					(_checked: boolean, eventDetails: CheckboxRootChangeEventDetails) =>
						cancel(_checked, eventDetails),
				);
				const screen = await render(CheckboxGroupDemo, {
					group: { allValues, onValueChange: handleValueChange },
					checkboxes: boxes([
						{ parent: true, "data-testid": "parent", onCheckedChange: handleParentChange },
						{ value: "a", "data-testid": "checkboxA" },
						{ value: "b", "data-testid": "checkboxB" },
						{ value: "c", "data-testid": "checkboxC" },
					]),
				});

				await userEvent.click(screen.getByTestId("parent"));

				expect(handleParentChange.mock.calls.length).toBe(1);
				expect(handleValueChange.mock.calls.length).toBe(0);
				for (const id of ["parent", "checkboxA", "checkboxB", "checkboxC"]) {
					await expect.element(screen.getByTestId(id)).toHaveAttribute("aria-checked", "false");
				}
			});

			it("leaves the parent and the child as they were when the child's onCheckedChange cancels", async () => {
				const handleValueChange = vi.fn();
				const handleChildChange = vi.fn(cancel);
				const screen = await render(CheckboxGroupDemo, {
					group: { allValues, onValueChange: handleValueChange },
					checkboxes: boxes([
						{ parent: true, "data-testid": "parent" },
						{ value: "a", "data-testid": "checkboxA", onCheckedChange: handleChildChange },
						{ value: "b" },
						{ value: "c" },
					]),
				});

				await userEvent.click(screen.getByTestId("checkboxA"));

				expect(handleChildChange.mock.calls.length).toBe(1);
				expect(handleValueChange.mock.calls.length).toBe(0);
				await expect.element(screen.getByTestId("parent")).toHaveAttribute("aria-checked", "false");
				await expect
					.element(screen.getByTestId("checkboxA"))
					.toHaveAttribute("aria-checked", "false");
			});

			it("proposes all again after the group cancels a press that proposed all", async () => {
				const handleValueChange = vi.fn(
					(_value: string[], eventDetails: CheckboxGroupChangeEventDetails) =>
						eventDetails.cancel(),
				);
				const screen = await render(CheckboxGroupDemo, {
					group: { value: ["a"], allValues, onValueChange: handleValueChange },
					checkboxes: boxes([
						{ parent: true, "data-testid": "parent" },
						{ value: "a" },
						{ value: "b" },
						{ value: "c" },
					]),
				});
				const parent = screen.getByTestId("parent");

				// From a mixed state the parent attempts to check all. The group cancels, so the cycle
				// must not move on: the second press proposes all again, not none.
				await userEvent.click(parent);
				await userEvent.click(parent);

				expect(handleValueChange).toHaveBeenCalledTimes(2);
				expect(handleValueChange.mock.calls[0]![0]).toEqual(allValues);
				expect(handleValueChange.mock.calls[1]![0]).toEqual(allValues);
			});

			it("still proposes none after the group cancels a child's press", async () => {
				const handleValueChange = vi.fn(
					(_value: string[], eventDetails: CheckboxGroupChangeEventDetails) =>
						eventDetails.cancel(),
				);
				const screen = await render(CheckboxGroupDemo, {
					group: { value: allValues, allValues, onValueChange: handleValueChange },
					checkboxes: boxes([
						{ parent: true, "data-testid": "parent" },
						{ value: "a", "data-testid": "checkboxA" },
						{ value: "b" },
						{ value: "c" },
					]),
				});

				// The child's uncheck is cancelled, so the parent still sees every child checked and
				// proposes none.
				await userEvent.click(screen.getByTestId("checkboxA"));
				await userEvent.click(screen.getByTestId("parent"));

				expect(handleValueChange).toHaveBeenCalledTimes(2);
				expect(handleValueChange.mock.calls[0]![0]).toEqual(["b", "c"]);
				expect(handleValueChange.mock.calls[1]![0]).toEqual([]);
			});
		});

		describe("with disabled children", () => {
			it("leaves an unchecked disabled child unchecked, and stays mixed", async () => {
				const screen = await render(CheckboxGroupDemo, {
					binding: true,
					initial: [],
					group: { allValues },
					checkboxes: boxes([
						{ parent: true, "data-testid": "parent" },
						{ value: "a", disabled: true, "data-testid": "checkboxA" },
						{ value: "b" },
						{ value: "c" },
					]),
				});
				const parent = screen.getByTestId("parent");

				await userEvent.click(parent);

				await expect.element(parent).toHaveAttribute("aria-checked", "mixed");
				await expect
					.element(screen.getByTestId("checkboxA"))
					.toHaveAttribute("aria-checked", "false");
			});

			it("leaves a checked disabled child checked through all and none", async () => {
				const screen = await render(CheckboxGroupDemo, {
					binding: true,
					initial: ["a"],
					group: { allValues },
					checkboxes: boxes([
						{ parent: true, "data-testid": "parent" },
						{ value: "a", "data-testid": "checkboxA", disabled: true },
						{ value: "b", "data-testid": "checkboxB" },
						{ value: "c" },
					]),
				});
				const checkboxA = screen.getByTestId("checkboxA");
				const checkboxB = screen.getByTestId("checkboxB");
				const parent = screen.getByTestId("parent");

				await userEvent.click(parent);
				await expect.element(checkboxA).toHaveAttribute("aria-checked", "true");
				await expect.element(checkboxB).toHaveAttribute("aria-checked", "true");

				await userEvent.click(parent);
				await expect.element(checkboxA).toHaveAttribute("aria-checked", "true");
				await expect.element(checkboxB).toHaveAttribute("aria-checked", "false");

				// Only the disabled child is checked, which is as unchecked as the group gets.
				await userEvent.click(parent);
				await expect.element(checkboxA).toHaveAttribute("aria-checked", "true");
				await expect.element(checkboxB).toHaveAttribute("aria-checked", "true");
			});
		});

		describe("aria-controls", () => {
			it("names each child's element, space-separated", async () => {
				const screen = await render(CheckboxGroupDemo, {
					binding: true,
					initial: [],
					group: { allValues },
					checkboxes: boxes([
						{ parent: true, "data-testid": "parent" },
						...allValues.map((value) => ({ value, "data-testid": value })),
					]),
				});

				await expect
					.element(screen.getByTestId("parent"))
					.toHaveAttribute(
						"aria-controls",
						allValues.map((value) => screen.getByTestId(value).element().id).join(" "),
					);
			});

			it("names a native button child by its own id", async () => {
				const screen = await render(CheckboxGroupDemo, {
					group: { allValues: ["a"] },
					checkboxes: [
						{ props: { parent: true, "data-testid": "parent" }, render: "button" },
						{ props: { id: "custom", value: "a", "data-testid": "a" }, render: "button" },
					],
				});

				await expect.element(screen.getByTestId("a")).toHaveAttribute("id", "custom");
				await expect
					.element(screen.getByTestId("parent"))
					.toHaveAttribute("aria-controls", "custom");
			});

			it.each([false, true])(
				"names the id a child's render snippet gives (nativeButton=%s)",
				async (nativeButton) => {
					const screen = await render(CheckboxGroupDemo, {
						group: { allValues: ["a"] },
						checkboxes: [
							{
								props: { parent: true, "data-testid": "parent" },
								render: nativeButton ? "button" : undefined,
							},
							{
								props: { value: "a" },
								render: nativeButton ? "button" : "span",
								renderId: "rendered",
							},
						],
					});

					await expect
						.element(screen.getByTestId("parent"))
						.toHaveAttribute("aria-controls", "rendered");
				},
			);

			it("names the child's element, not the hidden input its id goes to without nativeButton", async () => {
				const screen = await render(CheckboxGroupDemo, {
					group: { allValues: ["a"] },
					checkboxes: boxes([
						{ parent: true, "data-testid": "parent" },
						{ id: "custom", value: "a", "data-testid": "a" },
					]),
				});

				// The custom `id` lands on the hidden input, so `aria-controls` has to name the exposed
				// element instead.
				expect(document.querySelector('input[type="checkbox"][id="custom"]')).not.toBe(null);
				expect(screen.getByTestId("a").element().id).not.toBe("custom");
				await expect
					.element(screen.getByTestId("parent"))
					.toHaveAttribute("aria-controls", screen.getByTestId("a").element().id);
			});

			it("reads no id off Object.prototype for a value named like one of its keys", async () => {
				const screen = await render(CheckboxGroupDemo, {
					group: { allValues: ["a", "constructor"] },
					checkboxes: boxes([
						{ parent: true, "data-testid": "parent" },
						{ value: "a", "data-testid": "a" },
					]),
				});

				await expect
					.element(screen.getByTestId("parent"))
					.toHaveAttribute("aria-controls", screen.getByTestId("a").element().id);
			});

			it("drops a child that unmounts", async () => {
				const all = boxes([
					{ parent: true, "data-testid": "parent" },
					{ value: "a", "data-testid": "a" },
					{ value: "b", "data-testid": "b" },
				]);
				const screen = await render(CheckboxGroupDemo, { group: { allValues }, checkboxes: all });
				await screen.rerender({ checkboxes: all.slice(0, 2) });

				await expect
					.element(screen.getByTestId("parent"))
					.toHaveAttribute("aria-controls", screen.getByTestId("a").element().id);
			});

			it("names both children sharing a value, and the one left once the other unmounts", async () => {
				const all = boxes([
					{ parent: true, "data-testid": "parent" },
					{ value: "a", "data-testid": "a" },
					{ value: "b", "data-testid": "b" },
					{ value: "b", "data-testid": "second-b" },
				]);
				const screen = await render(CheckboxGroupDemo, { group: { allValues }, checkboxes: all });
				const id = (testid: string) => screen.getByTestId(testid).element().id;

				await expect
					.element(screen.getByTestId("parent"))
					.toHaveAttribute("aria-controls", `${id("a")} ${id("b")} ${id("second-b")}`);

				await screen.rerender({ checkboxes: all.slice(0, 3) });

				await expect
					.element(screen.getByTestId("parent"))
					.toHaveAttribute("aria-controls", `${id("a")} ${id("b")}`);
			});
		});
	});
});
