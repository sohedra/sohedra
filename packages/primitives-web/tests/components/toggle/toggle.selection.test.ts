// Toggle's pressed state: controlled, uncontrolled and bound, onPressedChange and its cancel (also
// in a group), disabled, and a render snippet in a group.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Toggle, type ToggleChangeEventDetails } from "#lib/components/toggle/index.js";

import ToggleGroupFixture from "../toggle-group/fixtures/toggle-group-demo.svelte";
import ToggleBound from "./fixtures/toggle-bound.svelte";
import ToggleControlled from "./fixtures/toggle-controlled.svelte";
import ToggleRenderInGroup from "./fixtures/toggle-render-in-group.svelte";

describe("Toggle", () => {
	describe("pressed state", () => {
		it("controlled", async () => {
			await render(ToggleControlled);
			const checkbox = page.getByRole("checkbox").element();
			const button = page.getByRole("button").element();

			expect(button).toHaveAttribute("aria-pressed", "false");
			await userEvent.click(checkbox);

			expect(button).toHaveAttribute("aria-pressed", "true");

			await userEvent.click(checkbox);

			expect(button).toHaveAttribute("aria-pressed", "false");
		});

		it("uncontrolled", async () => {
			await render(Toggle, { defaultPressed: false });

			const button = page.getByRole("button").element();

			expect(button).toHaveAttribute("aria-pressed", "false");
			await userEvent.click(button);

			expect(button).toHaveAttribute("aria-pressed", "true");

			await userEvent.click(button);

			expect(button).toHaveAttribute("aria-pressed", "false");
		});

		it("writes the pressed state to a bound value", async () => {
			await render(ToggleBound, { pressed: undefined });
			const button = page.getByRole("button").element();
			const output = page.getByRole("status").element();

			expect(output).toHaveTextContent("false");
			await userEvent.click(button);

			expect(button).toHaveAttribute("aria-pressed", "true");
			expect(output).toHaveTextContent("true");
		});
	});

	describe("prop: onPressedChange", () => {
		it("is called when the pressed state changes", async () => {
			const handlePressed = vi.fn();

			await render(Toggle, { defaultPressed: false, onPressedChange: handlePressed });

			const button = page.getByRole("button").element();

			await userEvent.click(button);

			expect(handlePressed.mock.calls.length).toBe(1);
			expect(handlePressed.mock.calls[0]![0]).toBe(true);
			expect((handlePressed.mock.calls[0]![1] as ToggleChangeEventDetails).reason).toBe("none");
		});

		it("does not change the pressed state when the event is canceled", async () => {
			await render(Toggle, {
				defaultPressed: false,
				onPressedChange: (_pressed: boolean, eventDetails: ToggleChangeEventDetails) => {
					eventDetails.cancel();
				},
			});

			const button = page.getByRole("button").element();

			await userEvent.click(button);

			expect(button).toHaveAttribute("aria-pressed", "false");
		});

		it("canceling in a grouped Toggle prevents the group value from changing", async () => {
			const onValueChange = vi.fn();

			await render(ToggleGroupFixture, {
				group: { onValueChange },
				toggles: [
					{
						value: "one",
						onPressedChange: (_pressed: boolean, eventDetails: ToggleChangeEventDetails) => {
							eventDetails.cancel();
						},
					},
					{ value: "two" },
				],
			});

			const [button1] = page.getByRole("button").elements() as [HTMLElement];

			await userEvent.click(button1);

			expect(button1).toHaveAttribute("aria-pressed", "false");
			expect(onValueChange.mock.calls.length).toBe(0);
		});
	});

	describe("prop: disabled", () => {
		it("disables the component", async () => {
			const handlePressed = vi.fn();
			await render(Toggle, { disabled: true, onPressedChange: handlePressed });

			const button = page.getByRole("button").element();

			expect(button).toHaveAttribute("disabled");
			expect(button).toHaveAttribute("data-disabled");
			expect(button).toHaveAttribute("aria-pressed", "false");

			await userEvent.click(button, { force: true });

			expect(handlePressed.mock.calls.length).toBe(0);
			expect(button).toHaveAttribute("aria-pressed", "false");
		});
	});

	describe("prop: render", () => {
		it("should pass composite props", async () => {
			const renderSpy = vi.fn();

			await render(ToggleRenderInGroup, { onRenderProps: renderSpy });

			expect(renderSpy.mock.lastCall?.[0]).toHaveProperty("tabindex", 0);
		});
	});

	it("renders no value, form or type attribute", async () => {
		await render(Toggle, { value: "bold", form: "f", type: "submit" } as Record<string, unknown>);
		const button = page.getByRole("button").element();

		expect(button).not.toHaveAttribute("value");
		expect(button).not.toHaveAttribute("form");
		expect(button).toHaveAttribute("type", "button");
	});
});
