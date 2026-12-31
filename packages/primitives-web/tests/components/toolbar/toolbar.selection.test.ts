// Toggles in a toolbar, directly in a ToggleGroup or rendered by a Toolbar.Button: the toolbar's keys
// move between them, a press selects, and disabled ones are skipped.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ToolbarFixture, { type ToolbarItemSpec } from "./fixtures/toolbar-demo.svelte";

function toggleButton(
	value: string,
	props: Record<string, unknown> = {},
	toggle: Record<string, unknown> = {},
): ToolbarItemSpec {
	return { kind: "toggle-button", props: { value, ...props }, toggle };
}

function toggle(value: string, props: Record<string, unknown> = {}): ToolbarItemSpec {
	return { kind: "toggle", props: { value, "data-testid": value, ...props } };
}

describe("Toolbar.Button", () => {
	describe("rendering other Sohedra components", () => {
		describe("Toggle and ToggleGroup", () => {
			it("renders toggle and toggle group", async () => {
				await render(ToolbarFixture, {
					items: [
						toggleButton("apple"),
						{ kind: "toggle-group", items: [toggleButton("one"), toggleButton("two")] },
					],
				});

				expect(page.getByRole("button").elements().length).toBe(3);
				page
					.getByRole("button")
					.elements()
					.forEach((button) => {
						expect(button).toHaveAttribute("aria-pressed");
					});
			});

			it("handles interactions", async () => {
				const onPressedChange = vi.fn();
				await render(ToolbarFixture, {
					items: [
						toggleButton("apple", {}, { onPressedChange }),
						{
							kind: "toggle-group",
							items: [
								toggleButton("one", {}, { onPressedChange }),
								toggleButton("two", {}, { onPressedChange }),
							],
						},
					],
				});

				const [button1, button2, button3] = page.getByRole("button").elements() as [
					HTMLElement,
					HTMLElement,
					HTMLElement,
				];

				[button1, button2, button3].forEach((button) => {
					expect(button).toHaveAttribute("aria-pressed", "false");
				});
				expect(onPressedChange).toHaveBeenCalledTimes(0);

				await userEvent.keyboard("[Tab]");
				await vi.waitFor(() => {
					expect(button1).toHaveFocus();
				});

				await userEvent.keyboard("[Enter]");
				expect(onPressedChange).toHaveBeenCalledTimes(1);
				expect(button1).toHaveAttribute("aria-pressed", "true");

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => {
					expect(button2).toHaveFocus();
				});

				await userEvent.keyboard("[Space]");
				expect(onPressedChange).toHaveBeenCalledTimes(2);
				expect(button2).toHaveAttribute("aria-pressed", "true");

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => {
					expect(button3).toHaveFocus();
				});

				await userEvent.keyboard("[Enter]");
				expect(onPressedChange).toHaveBeenCalledTimes(3);
				expect(button3).toHaveAttribute("aria-pressed", "true");
			});

			it("disabled state", async () => {
				const onPressedChange = vi.fn();
				await render(ToolbarFixture, {
					items: [
						toggleButton("apple", { disabled: true }, { onPressedChange }),
						{
							kind: "toggle-group",
							items: [
								toggleButton("one", { disabled: true }, { onPressedChange }),
								toggleButton("two", { disabled: true }, { onPressedChange }),
							],
						},
					],
				});
				const [button1, button2, button3] = page.getByRole("button").elements() as [
					HTMLElement,
					HTMLElement,
					HTMLElement,
				];

				[button1, button2, button3].forEach((button) => {
					expect(button).toHaveAttribute("aria-pressed", "false");
					expect(button).not.toHaveAttribute("disabled");
					expect(button).toHaveAttribute("data-disabled");
					expect(button).toHaveAttribute("aria-disabled", "true");
				});
				expect(onPressedChange).toHaveBeenCalledTimes(0);

				await userEvent.keyboard("[Tab]");
				await vi.waitFor(() => {
					expect(button1).toHaveFocus();
				});
				await userEvent.keyboard("[Enter]");
				await userEvent.keyboard("[Space]");
				expect(onPressedChange).toHaveBeenCalledTimes(0);

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => {
					expect(button2).toHaveFocus();
				});
				await userEvent.keyboard("[Enter]");
				await userEvent.keyboard("[Space]");
				expect(onPressedChange).toHaveBeenCalledTimes(0);

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => {
					expect(button3).toHaveFocus();
				});
				await userEvent.keyboard("[Enter]");
				await userEvent.keyboard("[Space]");
				expect(onPressedChange).toHaveBeenCalledTimes(0);
			});

			it("navigates and selects direct ToggleGroup > Toggle children", async () => {
				const onValueChange = vi.fn();
				await render(ToolbarFixture, {
					items: [
						{
							kind: "toggle-group",
							props: { defaultValue: ["one"], onValueChange },
							items: [toggle("one"), toggle("two"), toggle("three")],
						},
					],
				});

				const one = page.getByTestId("one").element();
				const two = page.getByTestId("two").element();
				const three = page.getByTestId("three").element();

				expect(one).toHaveAttribute("aria-pressed", "true");

				await userEvent.keyboard("[Tab]");
				await vi.waitFor(() => {
					expect(one).toHaveFocus();
				});

				// toggles past the first must be reachable (previously treated as disabled)
				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => {
					expect(two).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => {
					expect(three).toHaveFocus();
				});

				await userEvent.keyboard("[Enter]");
				expect(onValueChange).toHaveBeenCalledTimes(1);
				// exclusive selection replaces the previous value
				expect(onValueChange.mock.calls[0]![0]).toEqual(["three"]);
				expect(one).toHaveAttribute("aria-pressed", "false");
				expect(three).toHaveAttribute("aria-pressed", "true");
			});

			it("skips disabled direct ToggleGroup > Toggle children", async () => {
				await render(ToolbarFixture, {
					items: [
						{
							kind: "toggle-group",
							items: [toggle("one"), toggle("two", { disabled: true }), toggle("three")],
						},
					],
				});

				const one = page.getByTestId("one").element();
				const two = page.getByTestId("two").element();
				const three = page.getByTestId("three").element();

				expect(two).toBeDisabled();

				await userEvent.keyboard("[Tab]");
				await vi.waitFor(() => {
					expect(one).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => {
					expect(three).toHaveFocus();
				});
				expect(two).not.toHaveAttribute("tabindex", "0");
			});

			it("supports multiple selection for direct ToggleGroup > Toggle children", async () => {
				const onValueChange = vi.fn();
				await render(ToolbarFixture, {
					items: [
						{
							kind: "toggle-group",
							props: { multiple: true, defaultValue: ["one"], onValueChange },
							items: [toggle("one"), toggle("two")],
						},
					],
				});

				const one = page.getByTestId("one").element();
				const two = page.getByTestId("two").element();

				await userEvent.keyboard("[Tab]");
				await vi.waitFor(() => {
					expect(one).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => {
					expect(two).toHaveFocus();
				});

				await userEvent.keyboard("[Enter]");
				expect(onValueChange.mock.calls[0]![0]).toEqual(["one", "two"]);
				expect(one).toHaveAttribute("aria-pressed", "true");
				expect(two).toHaveAttribute("aria-pressed", "true");
			});

			it("supports a controlled ToggleGroup value", async () => {
				let value: string[] = [];
				const screen = await render(ToolbarFixture, {
					items: [
						{
							kind: "toggle-group",
							props: {
								value,
								onValueChange: (next: string[]) => {
									value = next;
								},
							},
							items: [toggle("one"), toggle("two")],
						},
					],
				});
				const one = page.getByTestId("one").element();

				expect(one).toHaveAttribute("aria-pressed", "false");

				await userEvent.keyboard("[Tab]");
				await vi.waitFor(() => {
					expect(one).toHaveFocus();
				});

				await userEvent.keyboard("[Enter]");
				// React's `App` re-renders with the state its setter got.
				await screen.rerender({
					items: [
						{
							kind: "toggle-group",
							props: { value },
							items: [toggle("one"), toggle("two")],
						},
					],
				});
				expect(one).toHaveAttribute("aria-pressed", "true");
			});

			it("disables direct ToggleGroup children when Toolbar.Group is disabled", async () => {
				await render(ToolbarFixture, {
					items: [
						{ kind: "button", props: { "data-testid": "before" } },
						{
							kind: "group",
							props: { disabled: true },
							items: [{ kind: "toggle-group", items: [toggle("one"), toggle("two")] }],
						},
						{ kind: "button", props: { "data-testid": "after" } },
					],
				});

				const before = page.getByTestId("before").element();
				const one = page.getByTestId("one").element();
				const two = page.getByTestId("two").element();
				const after = page.getByTestId("after").element();

				[one, two].forEach((toggleElement) => {
					expect(toggleElement).toBeDisabled();
					expect(toggleElement).toHaveAttribute("data-disabled");
				});

				await userEvent.keyboard("[Tab]");
				await vi.waitFor(() => {
					expect(before).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => {
					expect(after).toHaveFocus();
				});
				expect(one).not.toHaveAttribute("tabindex", "0");
				expect(two).not.toHaveAttribute("tabindex", "0");
			});

			it("skips a direct Toggle that becomes disabled at runtime", async () => {
				const items = (twoDisabled?: boolean): ToolbarItemSpec[] => [
					{
						kind: "toggle-group",
						items: [toggle("one"), toggle("two", { disabled: twoDisabled }), toggle("three")],
					},
				];
				const screen = await render(ToolbarFixture, { items: items() });

				const one = page.getByTestId("one").element();
				const three = page.getByTestId("three").element();

				await userEvent.keyboard("[Tab]");
				await vi.waitFor(() => {
					expect(one).toHaveFocus();
				});

				await screen.rerender({ items: items(true) });

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => {
					expect(three).toHaveFocus();
				});
			});
		});
	});
});
