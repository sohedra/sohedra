// CheckboxGroup's value: its element, which checkboxes its value checks, onValueChange and its
// cancel, defaultValue (two groups' defaults kept apart), and disabled. The parent checkbox's
// presses are in checkbox/checkbox-root.selection.test.ts.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { CheckboxGroupChangeEventDetails } from "#lib/components/checkbox-group/checkbox-group-types.js";
import CheckboxGroup from "#lib/components/checkbox-group/checkbox-group.svelte";

import CheckboxGroupDemo, { type CheckboxSpec } from "./fixtures/checkbox-group-demo.svelte";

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
});
