// ToggleGroup's value: uncontrolled and controlled, disabled, one pressed toggle or several (and the
// switch between them), onValueChange and its cancel.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { ToggleGroup } from "#lib/components/toggle-group/index.js";

import ToggleGroupFixture from "./fixtures/toggle-group-demo.svelte";

describe("ToggleGroup", () => {
	it("renders a `group`", async () => {
		await render(ToggleGroup, { "aria-label": "My Toggle Group" });

		expect(page.getByRole("group", { name: "My Toggle Group" }).query()).not.toBe(null);
	});

	describe("uncontrolled", () => {
		it("pressed state", async () => {
			await render(ToggleGroupFixture);

			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];

			expect(button1).toHaveAttribute("aria-pressed", "false");
			expect(button2).toHaveAttribute("aria-pressed", "false");

			await userEvent.click(button1);

			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button1).toHaveAttribute("data-pressed");
			expect(button2).toHaveAttribute("aria-pressed", "false");

			await userEvent.click(button2);

			expect(button2).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("data-pressed");
			expect(button1).toHaveAttribute("aria-pressed", "false");
		});

		it("prop: defaultValue", async () => {
			await render(ToggleGroupFixture, { group: { defaultValue: ["two"] } });

			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];

			expect(button2).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("data-pressed");
			expect(button1).toHaveAttribute("aria-pressed", "false");

			await userEvent.click(button1);

			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button1).toHaveAttribute("data-pressed");
			expect(button2).toHaveAttribute("aria-pressed", "false");
		});

		it("when Toggles omit value", async () => {
			await render(ToggleGroupFixture, { toggles: [{}, { value: "" }] });

			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];

			expect(button2).toHaveAttribute("aria-pressed", "false");
			expect(button1).toHaveAttribute("aria-pressed", "false");

			await userEvent.click(button1);
			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("aria-pressed", "false");

			await userEvent.click(button2);
			expect(button1).toHaveAttribute("aria-pressed", "false");
			expect(button2).toHaveAttribute("aria-pressed", "true");
		});

		it("should warn if Toggle value is not set and ToggleGroup value is defined", async () => {
			vi.spyOn(console, "error")
				.mockName("console.error")
				.mockImplementation(() => {});

			await render(ToggleGroupFixture, { group: { defaultValue: ["one"] }, toggles: [{}, {}] });

			expect(console.error).toHaveBeenCalledExactlyOnceWith(
				"Sohedra: A `<Toggle>` component rendered in a `<ToggleGroup>` has no explicit `value` prop. This will cause issues between the Toggle Group and Toggle values. Provide the `<Toggle>` with a `value` prop matching the `<ToggleGroup>` values prop type.",
			);
		});
	});

	// Sohedra spec case: the default written to an unset `bind:value` doesn't count as a given value.
	it("does not warn about Toggles without a value when the group has none", async () => {
		vi.spyOn(console, "error")
			.mockName("console.error")
			.mockImplementation(() => {});

		await render(ToggleGroupFixture, { toggles: [{}, {}] });

		expect(console.error).not.toHaveBeenCalled();
	});

	describe("controlled", () => {
		it("pressed state", async () => {
			const screen = await render(ToggleGroupFixture, { group: { value: ["two"] } });

			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];

			expect(button1).toHaveAttribute("aria-pressed", "false");
			expect(button2).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("data-pressed");

			await screen.rerender({ group: { value: ["one"] } });

			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button1).toHaveAttribute("data-pressed");
			expect(button2).toHaveAttribute("aria-pressed", "false");

			await screen.rerender({ group: { value: ["two"] } });

			expect(button2).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("data-pressed");
			expect(button1).toHaveAttribute("aria-pressed", "false");
		});

		it("prop: value", async () => {
			const screen = await render(ToggleGroupFixture, { group: { value: ["two"] } });

			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];

			expect(button2).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("data-pressed");
			expect(button1).toHaveAttribute("aria-pressed", "false");

			await screen.rerender({ group: { value: ["one"] } });

			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button1).toHaveAttribute("data-pressed");
			expect(button2).toHaveAttribute("aria-pressed", "false");
		});
	});

	describe("prop: disabled", () => {
		it("can disable the whole group", async () => {
			await render(ToggleGroupFixture, { group: { disabled: true } });

			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];

			expect(button1).toHaveAttribute("aria-disabled", "true");
			expect(button1).toHaveAttribute("data-disabled");
			expect(button2).toHaveAttribute("aria-disabled", "true");
			expect(button2).toHaveAttribute("data-disabled");
		});

		it("can disable individual items", async () => {
			await render(ToggleGroupFixture, {
				toggles: [{ value: "one" }, { value: "two", disabled: true }],
			});

			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];

			expect(button1).toHaveAttribute("aria-disabled", "false");
			expect(button1).not.toHaveAttribute("data-disabled");
			expect(button2).toHaveAttribute("aria-disabled", "true");
			expect(button2).toHaveAttribute("data-disabled");
		});
	});

	describe("prop: multiple", () => {
		it("sets data-multiple only when true", async () => {
			const screen = await render(ToggleGroupFixture, { toggles: [{ value: "one" }] });

			const group = page.getByRole("group").element();
			expect(group).not.toHaveAttribute("data-multiple");

			await screen.rerender({ group: { multiple: true } });
			expect(group).toHaveAttribute("data-multiple");

			await screen.rerender({ group: { multiple: false } });
			expect(group).not.toHaveAttribute("data-multiple");
		});

		it("multiple items can be pressed when true", async () => {
			await render(ToggleGroupFixture, {
				group: { multiple: true, defaultValue: ["one"] },
			});

			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];

			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("aria-pressed", "false");

			await userEvent.click(button2);

			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("aria-pressed", "true");
		});

		it("only one item can be pressed when false", async () => {
			await render(ToggleGroupFixture, { group: { defaultValue: ["one"] } });

			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];

			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("aria-pressed", "false");

			await userEvent.click(button2);

			expect(button1).toHaveAttribute("aria-pressed", "false");
			expect(button2).toHaveAttribute("aria-pressed", "true");
		});

		it("when Toggles omit value", async () => {
			await render(ToggleGroupFixture, {
				group: { multiple: true },
				toggles: [{ value: "" }, {}],
			});

			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];

			expect(button2).toHaveAttribute("aria-pressed", "false");
			expect(button1).toHaveAttribute("aria-pressed", "false");

			await userEvent.click(button1);
			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("aria-pressed", "false");

			await userEvent.click(button2);
			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("aria-pressed", "true");

			await userEvent.click(button1);
			expect(button1).toHaveAttribute("aria-pressed", "false");
			expect(button2).toHaveAttribute("aria-pressed", "true");
		});
	});

	describe("prop: multiple transitions", () => {
		it.each([
			["standalone", false],
			["nested in Toolbar.Group", true],
		] as const)("preserves selection and roving focus when %s", async (_label, toolbar) => {
			const screen = await render(ToggleGroupFixture, {
				toolbar,
				group: { "data-testid": "toggle-group", defaultValue: ["one"], multiple: false },
				toggles: [
					{ value: "one", text: "One" },
					{ value: "two", text: "Two" },
				],
			});
			const group = page.getByTestId("toggle-group").element();
			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];
			const groupProps = { "data-testid": "toggle-group", defaultValue: ["one"] };

			expect(group).not.toHaveAttribute("data-multiple");
			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("aria-pressed", "false");

			await userEvent.keyboard("[Tab][ArrowRight]");
			await expect.element(button2).toHaveFocus();

			await userEvent.click(button2);
			expect(button1).toHaveAttribute("aria-pressed", "false");
			expect(button2).toHaveAttribute("aria-pressed", "true");

			await screen.rerender({ group: { ...groupProps, multiple: true } });
			expect(group).toHaveAttribute("data-multiple");

			await userEvent.click(button1);
			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("aria-pressed", "true");

			await userEvent.click(button2);
			expect(button1).toHaveAttribute("aria-pressed", "true");
			expect(button2).toHaveAttribute("aria-pressed", "false");

			await screen.rerender({ group: { ...groupProps, multiple: false } });
			expect(group).not.toHaveAttribute("data-multiple");

			await userEvent.click(button2);
			expect(button1).toHaveAttribute("aria-pressed", "false");
			expect(button2).toHaveAttribute("aria-pressed", "true");

			await userEvent.keyboard("[ArrowLeft]");
			await expect.element(button1).toHaveFocus();
		});
	});

	describe("prop: onValueChange", () => {
		it("fires when an Item is clicked", async () => {
			const onValueChange = vi.fn();

			await render(ToggleGroupFixture, { group: { onValueChange } });

			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];

			expect(onValueChange.mock.calls.length).toBe(0);

			await userEvent.click(button1);

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0]![0]).toEqual(["one"]);

			await userEvent.click(button2);

			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.calls[1]![0]).toEqual(["two"]);
		});

		it("does not change the value when the event is canceled", async () => {
			const onValueChange = vi.fn((_value: string[], eventDetails: { cancel(): void }) => {
				eventDetails.cancel();
			});

			await render(ToggleGroupFixture, { group: { onValueChange } });

			const [button1] = page.getByRole("button").elements() as [HTMLElement];

			await userEvent.click(button1);

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(button1).toHaveAttribute("aria-pressed", "false");
		});

		it.each([{ key: "Enter" }, { key: "Space" }])(
			"fires when the $key is pressed",
			async ({ key }) => {
				const onValueChange = vi.fn();

				await render(ToggleGroupFixture, { group: { onValueChange } });

				const [button1, button2] = page.getByRole("button").elements() as [
					HTMLElement,
					HTMLElement,
				];

				expect(onValueChange.mock.calls.length).toBe(0);

				button1.focus();
				await expect.element(button1).toHaveFocus();

				await userEvent.keyboard(`[${key}]`);

				expect(onValueChange.mock.calls.length).toBe(1);
				expect(onValueChange.mock.calls[0]![0]).toEqual(["one"]);

				button2.focus();
				await expect.element(button2).toHaveFocus();

				await userEvent.keyboard(`[${key}]`);

				expect(onValueChange.mock.calls.length).toBe(2);
				expect(onValueChange.mock.calls[1]![0]).toEqual(["two"]);
			},
		);
	});
});
