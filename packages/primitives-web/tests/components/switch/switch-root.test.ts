// Switch.Root behaviour that only a switch has: its keys, its own attributes and the thumb's, a
// cancelled change, and its hidden input; and how a wrapping or a later native label names and
// presses it. What every checked control shares runs in switch.conformance.test.ts.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import type { SwitchRootChangeEventDetails } from "#lib/components/switch/index.js";

import { hiddenInput } from "../../kit/kit-form.js";
import SwitchDemo from "./fixtures/switch-demo.svelte";
import SwitchInField from "./fixtures/switch-in-field.svelte";
import SwitchRootInLabel from "./fixtures/switch-root-in-label.svelte";
import SwitchRootWithLabels from "./fixtures/switch-root-with-labels.svelte";

// An empty switch has no size, and userEvent only clicks visible elements.
const SIZED = "display: inline-block; width: 16px; height: 16px";

const cancel = (_checked: boolean, details: SwitchRootChangeEventDetails) => details.cancel();

describe("Switch.Root", () => {
	it("starts from defaultChecked when checked isn't given", async () => {
		const screen = await render(SwitchDemo, { defaultChecked: true });
		await expect.element(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
		expect(hiddenInput(screen.container).checked).toBe(true);
	});

	it("renders no text beside the switch", async () => {
		const screen = await render(SwitchDemo, { name: "switch-name", uncheckedValue: "off" });
		expect(screen.container.textContent).toBe("");
	});

	it.each([
		{ key: "Enter", input: "{Enter}" },
		{ key: "Space", input: " " },
	])("toggles with the $key key", async ({ input }) => {
		const screen = await render(SwitchDemo);
		const root = screen.getByRole("switch");
		await expect.element(root).toHaveAttribute("aria-checked", "false");

		await userEvent.tab();
		await expect.element(root).toHaveFocus();

		await userEvent.keyboard(input);
		await expect.element(root).toHaveAttribute("aria-checked", "true");
	});

	it("renders as a native button that Enter, Space and a press toggle", async () => {
		const screen = await render(SwitchRootWithLabels, {
			labels: [],
			nativeButton: true,
			renderButton: true,
			style: SIZED,
		});
		const root = screen.getByRole("switch");
		await expect.element(root).toHaveAttribute("aria-checked", "false");
		expect(screen.container.querySelector("button")).toBe(root.element());

		await userEvent.tab();
		await expect.element(root).toHaveFocus();

		await userEvent.keyboard("{Enter}");
		await expect.element(root).toHaveAttribute("aria-checked", "true");

		await userEvent.keyboard(" ");
		await expect.element(root).toHaveAttribute("aria-checked", "false");

		await userEvent.click(root);
		await expect.element(root).toHaveAttribute("aria-checked", "true");
	});

	it("lets the user's attributes override its own", async () => {
		const screen = await render(SwitchDemo, { role: "checkbox", "data-testid": "switch" });
		await expect.element(screen.getByTestId("switch")).toHaveAttribute("role", "checkbox");
	});

	it("calls onclick when it is pressed", async () => {
		const onclick = vi.fn();
		const screen = await render(SwitchDemo, { onclick });

		await userEvent.click(screen.getByRole("switch"));

		expect(onclick.mock.calls.length).toBe(1);
	});

	it("puts its state attributes on the root and the thumb", async () => {
		const screen = await render(SwitchDemo, {
			thumb: true,
			defaultChecked: true,
			disabled: true,
			readOnly: true,
			required: true,
		});
		const root = screen.getByRole("switch");
		const thumb = screen.getByTestId("thumb");

		await expect.element(root).toHaveAttribute("data-checked", "");
		await expect.element(root).toHaveAttribute("data-disabled", "");
		await expect.element(root).toHaveAttribute("data-readonly", "");
		await expect.element(root).toHaveAttribute("data-required", "");

		await expect.element(thumb).toHaveAttribute("data-checked", "");
		await expect.element(thumb).toHaveAttribute("data-disabled", "");
		await expect.element(thumb).toHaveAttribute("data-readonly", "");
		await expect.element(thumb).toHaveAttribute("data-required", "");

		await screen.rerender({ disabled: false, readOnly: false });
		await userEvent.click(root);

		await expect.element(root).toHaveAttribute("data-unchecked", "");
		await expect.element(root).not.toHaveAttribute("data-checked");

		await expect.element(thumb).toHaveAttribute("data-unchecked", "");
		await expect.element(thumb).not.toHaveAttribute("data-checked");
	});

	describe("when onCheckedChange cancels", () => {
		it("stays as it is after a press on the switch", async () => {
			const screen = await render(SwitchInField, {
				control: { "data-testid": "button", onCheckedChange: cancel },
			});
			const root = screen.getByTestId("button");

			await userEvent.click(root);

			await expect.element(root).toHaveAttribute("aria-checked", "false");
			expect(hiddenInput(screen.container).checked).toBe(false);
			await expect.element(root).not.toHaveAttribute("data-dirty");
			await expect.element(root).not.toHaveAttribute("data-filled");
		});

		it("stays as it is after a click on the hidden input", async () => {
			const screen = await render(SwitchInField, {
				control: { "data-testid": "button", onCheckedChange: cancel },
			});
			const root = screen.getByTestId("button");
			const input = hiddenInput(screen.container);

			// A real pointer can't reach the visually hidden input: a label or a script clicks it.
			input.click();

			await expect.element(root).toHaveAttribute("aria-checked", "false");
			expect(input.checked).toBe(false);
			await expect.element(root).not.toHaveAttribute("data-dirty");
			await expect.element(root).not.toHaveAttribute("data-filled");
		});
	});

	describe("disabled", () => {
		it("has no disabled attribute when disabled is not set", async () => {
			const screen = await render(SwitchDemo);
			await expect.element(screen.getByRole("switch")).not.toHaveAttribute("disabled");
		});
	});

	describe("required", () => {
		it("sets aria-required", async () => {
			const screen = await render(SwitchDemo, { required: true });
			await expect.element(screen.getByRole("switch")).toHaveAttribute("aria-required", "true");
		});

		it("has no aria-required when required is not set", async () => {
			const screen = await render(SwitchDemo);
			await expect.element(screen.getByRole("switch")).not.toHaveAttribute("aria-required");
		});
	});

	describe("the hidden input", () => {
		it("is what bind:inputRef holds", async () => {
			const screen = await render(SwitchDemo);

			expect(screen.component.getInputRef()).toBe(hiddenInput(screen.container));
		});

		it("has no value attribute by default", async () => {
			const screen = await render(SwitchDemo);

			expect(hiddenInput(screen.container)).not.toHaveAttribute("value");
		});

		it("takes the value attribute, and the root does not", async () => {
			const screen = await render(SwitchDemo, { value: "1" });

			expect(hiddenInput(screen.container)).toHaveAttribute("value", "1");
			await expect.element(screen.getByRole("switch")).not.toHaveAttribute("value");
		});
	});

	describe("with native labels", () => {
		it("toggles exactly once when the switch itself is clicked inside a wrapping <label>", async () => {
			const onCheckedChange = vi.fn();
			const screen = await render(SwitchRootInLabel, { onCheckedChange, style: SIZED });

			await userEvent.click(screen.getByRole("switch"));

			await expect.element(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
			expect(hiddenInput(screen.container).checked).toBe(true);
			expect(onCheckedChange).toHaveBeenCalledTimes(1);
		});

		// A label mounted later is observed.
		it("names the switch by a native label mounted after it, and drops a removed one", async () => {
			const screen = await render(SwitchRootWithLabels, { labels: [], id: "late" });
			const root = screen.getByRole("switch");
			await expect.element(root).not.toHaveAttribute("aria-labelledby");

			await screen.rerender({ labels: [{ for: "late", text: "Late label" }], id: "late" });
			await expect.element(root).toHaveAccessibleName("Late label");

			await screen.rerender({ labels: [], id: "late" });
			await expect.element(root).not.toHaveAttribute("aria-labelledby");
		});
	});
});
