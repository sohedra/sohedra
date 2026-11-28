// Switch.Root under clicks and props: its state, change and click callbacks, the disabled,
// read-only and required props, its attributes and style hooks, and native labels.
import { describe, expect, it, vi } from "vitest";

import type { SwitchRootChangeEventDetails } from "#lib/components/switch/index.js";
import SwitchRoot from "#lib/components/switch/switch-root.svelte";

import { act, createRenderer, fireEvent, screen, waitFor } from "../../shim/index.js";
import SwitchInField from "./fixtures/switch-in-field.svelte";
import SwitchRootImperativeAttach from "./fixtures/switch-root-imperative-attach.svelte";
import SwitchRootInLabel from "./fixtures/switch-root-in-label.svelte";
import SwitchRootInParent from "./fixtures/switch-root-in-parent.svelte";
import SwitchRootInputRef from "./fixtures/switch-root-input-ref.svelte";
import SwitchRootToggleFromOutside from "./fixtures/switch-root-toggle-from-outside.svelte";
import SwitchRootWithLabels from "./fixtures/switch-root-with-labels.svelte";
import SwitchWithThumb from "./fixtures/switch-with-thumb.svelte";

const cancel = (_checked: boolean, details: SwitchRootChangeEventDetails) => details.cancel();

describe("<Switch.Root />", () => {
	const { render } = createRenderer();

	describe("interactions", () => {
		it("tolerates imperative interaction in its ref callback before the hidden input mounts", async () => {
			await render(SwitchRootImperativeAttach);

			expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false");
		});

		it("should change its state when clicked", async () => {
			await render(SwitchRoot);
			const switchElement = screen.getByRole("switch");

			expect(switchElement).toHaveAttribute("aria-checked", "false");

			await act(async () => {
				switchElement.click();
			});

			expect(switchElement).toHaveAttribute("aria-checked", "true");
		});

		it("should update its state when changed from outside", async () => {
			await render(SwitchRootToggleFromOutside);
			const switchElement = screen.getByRole("switch");
			const button = screen.getByText("Toggle");

			expect(switchElement).toHaveAttribute("aria-checked", "false");
			await act(async () => {
				button.click();
			});

			expect(switchElement).toHaveAttribute("aria-checked", "true");

			await act(async () => {
				button.click();
			});

			expect(switchElement).toHaveAttribute("aria-checked", "false");
		});

		it("should update its state if the underlying input is toggled", async () => {
			await render(SwitchRoot);
			const switchElement = screen.getByRole("switch");
			const internalInput = screen.getByRole("checkbox", { hidden: true });

			await act(async () => {
				internalInput.click();
			});

			expect(switchElement).toHaveAttribute("aria-checked", "true");
		});

		it("ignores a hidden input click canceled before the component handles it", async () => {
			const handleCheckedChange = vi.fn();
			await render(SwitchRoot, { onCheckedChange: handleCheckedChange });

			const switchElement = screen.getByRole("switch");
			const input = screen.getByRole("checkbox", { hidden: true });
			const event = new MouseEvent("click", { bubbles: true, cancelable: true });
			event.preventDefault();

			fireEvent(input, event);

			expect(handleCheckedChange).not.toHaveBeenCalled();
			expect(switchElement).toHaveAttribute("aria-checked", "false");
		});
	});

	describe("extra props", () => {
		it("should override the built-in attributes", async () => {
			await render(SwitchRoot, { role: "checkbox", "data-testid": "switch" });
			expect(screen.getByTestId("switch")).toHaveAttribute("role", "checkbox");
		});

		it("sets `aria-labelledby` from a sibling label associated with the hidden input", async () => {
			await render(SwitchRootWithLabels, {
				labels: [{ for: "switch-input", text: "Label" }],
				id: "switch-input",
			});

			const label = screen.getByText("Label");
			expect(label.id).not.toBe("");
			expect(screen.getByRole("switch")).toHaveAttribute("aria-labelledby", label.id);
		});

		it("updates fallback `aria-labelledby` when the hidden input id changes", async () => {
			const { setProps } = await render(SwitchRootWithLabels, {
				labels: [
					{ for: "switch-input-a", text: "Label A" },
					{ for: "switch-input-b", text: "Label B" },
				],
				id: "switch-input-a",
			});

			const switchEl = screen.getByRole("switch");
			const labelA = screen.getByText("Label A");

			expect(labelA.id).not.toBe("");
			expect(switchEl).toHaveAttribute("aria-labelledby", labelA.id);

			await setProps({ id: "switch-input-b" });

			const labelB = screen.getByText("Label B");

			await waitFor(() => {
				expect(switchEl).toHaveAttribute("aria-labelledby", labelB.id);
			});
			expect(labelB.id).not.toBe("");
			expect(labelB.id).not.toBe(labelA.id);
		});

		it("prefers `aria-label` over an associated label", async () => {
			await render(SwitchRootInLabel, { "aria-label": "Wi-Fi", text: "Wi-Fi" });
			await render(SwitchInField, {
				label: "wrapping",
				labelText: "Bluetooth",
				"aria-label": "Bluetooth",
			});

			const [nativeLabelled, fieldLabelled] = screen.getAllByRole("switch");
			expect(nativeLabelled).not.toHaveAttribute("aria-labelledby");
			expect(nativeLabelled).toHaveAccessibleName("Wi-Fi");
			expect(fieldLabelled).not.toHaveAttribute("aria-labelledby");
			expect(fieldLabelled).toHaveAccessibleName("Bluetooth");
		});
	});

	describe("prop: onCheckedChange", () => {
		it("should call onCheckedChange when clicked", async () => {
			const handleChange = vi.fn();
			await render(SwitchRoot, { onCheckedChange: handleChange });
			const switchElement = screen.getByRole("switch");

			await act(async () => {
				switchElement.click();
			});

			expect(handleChange.mock.calls.length).toBe(1);
			expect(handleChange.mock.calls[0][0]).toBe(true);
		});

		it("should report keyboard modifier event properties when calling onCheckedChange", async () => {
			const handleChange = vi.fn(
				(_checked: boolean, eventDetails: SwitchRootChangeEventDetails) => eventDetails,
			);
			const { user } = await render(SwitchRoot, { onCheckedChange: handleChange });
			const switchElement = screen.getByRole("switch");

			await user.keyboard("{Shift>}");
			await user.click(switchElement);
			await user.keyboard("{/Shift}");

			expect(handleChange.mock.calls.length).toBe(1);
			expect((handleChange.mock.results[0]!.value.event as MouseEvent).shiftKey).toBe(true);
		});

		it("does not change state when canceled via a root click", async () => {
			const { user } = await render(SwitchInField, {
				"data-testid": "button",
				onCheckedChange: cancel,
			});

			const switchElement = screen.getByTestId("button");
			const input = screen.getByRole<HTMLInputElement>("checkbox", { hidden: true });

			await user.click(switchElement);

			expect(switchElement).toHaveAttribute("aria-checked", "false");
			expect(input.checked).toBe(false);
			expect(switchElement).not.toHaveAttribute("data-dirty");
			expect(switchElement).not.toHaveAttribute("data-filled");
		});

		it("does not change state when canceled via a hidden input click", async () => {
			const { user } = await render(SwitchInField, {
				"data-testid": "button",
				onCheckedChange: cancel,
			});

			const switchElement = screen.getByTestId("button");
			const input = screen.getByRole<HTMLInputElement>("checkbox", { hidden: true });

			await user.click(input);

			expect(switchElement).toHaveAttribute("aria-checked", "false");
			expect(input.checked).toBe(false);
			expect(switchElement).not.toHaveAttribute("data-dirty");
			expect(switchElement).not.toHaveAttribute("data-filled");
		});
	});

	describe("prop: onClick", () => {
		it("should call onClick when clicked", async () => {
			const handleClick = vi.fn();
			await render(SwitchRoot, { onclick: handleClick });
			const switchElement = screen.getByRole("switch");

			await act(async () => {
				switchElement.click();
			});

			expect(handleClick.mock.calls.length).toBe(1);
		});

		it.each([false, true])(
			"propagates a single click event to ancestors per user click (nativeButton=%s)",
			async (nativeButton) => {
				const handleParentClick = vi.fn();
				await render(SwitchRootInParent, {
					onParentClick: handleParentClick,
					nativeButton,
					renderButton: nativeButton,
				});

				fireEvent.click(screen.getByRole("switch"));

				expect(handleParentClick).toHaveBeenCalledTimes(1);
				expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
			},
		);

		it.each([false, true])(
			"does not propagate to ancestors when stopPropagation() is called (nativeButton=%s)",
			async (nativeButton) => {
				const handleParentClick = vi.fn();
				await render(SwitchRootInParent, {
					onParentClick: handleParentClick,
					nativeButton,
					renderButton: nativeButton,
					onclick: (event: MouseEvent) => event.stopPropagation(),
				});

				fireEvent.click(screen.getByRole("switch"));

				expect(handleParentClick).toHaveBeenCalledTimes(0);
				expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
			},
		);
	});

	describe("prop: disabled", () => {
		it("uses aria-disabled instead of HTML disabled", async () => {
			await render(SwitchRoot, { disabled: true });
			expect(screen.getByRole("switch")).not.toHaveAttribute("disabled");
			expect(screen.getByRole("switch")).toHaveAttribute("aria-disabled", "true");
		});

		it("should not have the `disabled` attribute when `disabled` is not set", async () => {
			await render(SwitchRoot);
			expect(screen.getByRole("switch")).not.toHaveAttribute("disabled");
		});

		it("should not change its state when clicked", async () => {
			await render(SwitchRoot, { disabled: true });
			const switchElement = screen.getByRole("switch");

			expect(switchElement).toHaveAttribute("aria-checked", "false");

			await act(async () => {
				switchElement.click();
			});

			expect(switchElement).toHaveAttribute("aria-checked", "false");
		});
	});

	describe("prop: readOnly", () => {
		it("should have the `aria-readonly` attribute", async () => {
			await render(SwitchRoot, { readOnly: true });
			expect(screen.getByRole("switch")).toHaveAttribute("aria-readonly", "true");
		});

		it("should not have the aria attribute when `readOnly` is not set", async () => {
			await render(SwitchRoot);
			expect(screen.getByRole("switch")).not.toHaveAttribute("aria-readonly");
		});

		it("should not change its state when clicked", async () => {
			await render(SwitchRoot, { readOnly: true });
			const switchElement = screen.getByRole("switch");

			expect(switchElement).toHaveAttribute("aria-checked", "false");

			await act(async () => {
				switchElement.click();
			});

			expect(switchElement).toHaveAttribute("aria-checked", "false");
		});

		it("should not change its state when its label is clicked", async () => {
			await render(SwitchRootInLabel, { readOnly: true, text: "" });
			const switchElement = screen.getByRole("switch");

			expect(switchElement).toHaveAttribute("aria-checked", "false");

			const labelElement = screen.getByTestId("label");

			await act(async () => {
				labelElement.click();
			});

			expect(switchElement).toHaveAttribute("aria-checked", "false");
		});
	});

	describe("prop: required", () => {
		it("should have the `aria-required` attribute", async () => {
			await render(SwitchRoot, { required: true });
			expect(screen.getByRole("switch")).toHaveAttribute("aria-required", "true");
		});

		it("should not have the aria attribute when `required` is not set", async () => {
			await render(SwitchRoot);
			expect(screen.getByRole("switch")).not.toHaveAttribute("aria-required");
		});
	});

	describe("prop: inputRef", () => {
		it("should be able to access the native input", async () => {
			const { component } = await render(SwitchRootInputRef);
			const internalInput = screen.getByRole("checkbox", { hidden: true });

			expect(component.getInputRef()).toBe(internalInput);
		});
	});

	it("should place the style hooks on the root and the thumb", async () => {
		const { setProps } = await render(SwitchWithThumb, {
			defaultChecked: true,
			disabled: true,
			readOnly: true,
			required: true,
		});

		const switchElement = screen.getByRole("switch");
		const thumb = screen.getByTestId("thumb");

		expect(switchElement).toHaveAttribute("data-checked", "");
		expect(switchElement).toHaveAttribute("data-disabled", "");
		expect(switchElement).toHaveAttribute("data-readonly", "");
		expect(switchElement).toHaveAttribute("data-required", "");

		expect(thumb).toHaveAttribute("data-checked", "");
		expect(thumb).toHaveAttribute("data-disabled", "");
		expect(thumb).toHaveAttribute("data-readonly", "");
		expect(thumb).toHaveAttribute("data-required", "");

		await setProps({ disabled: false, readOnly: false });
		fireEvent.click(switchElement);

		expect(switchElement).toHaveAttribute("data-unchecked", "");
		expect(switchElement).not.toHaveAttribute("data-checked");

		expect(thumb).toHaveAttribute("data-unchecked", "");
		expect(thumb).not.toHaveAttribute("data-checked");
	});

	it("should set the name attribute only on the input", async () => {
		await render(SwitchRoot, { name: "switch-name" });

		const switchElement = screen.getByRole("switch");
		const input = screen.getByRole("checkbox", { hidden: true });

		expect(input).toHaveAttribute("name", "switch-name");
		expect(switchElement).not.toHaveAttribute("name");
	});

	it("should not set the value attribute by default", async () => {
		await render(SwitchRoot);

		const input = screen.getByRole("checkbox", { hidden: true });

		expect(input).not.toHaveAttribute("value");
	});

	it("should set the value attribute only on the input", async () => {
		await render(SwitchRoot, { value: "1" });

		const switchElement = screen.getByRole("switch");
		const input = screen.getByRole("checkbox", { hidden: true });

		expect(input).toHaveAttribute("value", "1");
		expect(switchElement).not.toHaveAttribute("value");
	});

	describe("with native <label>", () => {
		it("should toggle the switch when a wrapping <label> is clicked", async () => {
			const { user } = await render(SwitchRootInLabel);

			const switchElement = screen.getByRole("switch");
			expect(switchElement).toHaveAttribute("aria-checked", "false");

			await user.click(screen.getByTestId("label"));
			expect(switchElement).toHaveAttribute("aria-checked", "true");
		});

		it("should toggle the switch when a explicitly linked <label> is clicked", async () => {
			const { user } = await render(SwitchRootWithLabels, {
				labels: [{ for: "mySwitch", text: "Toggle" }],
				id: "mySwitch",
			});

			const switchElement = screen.getByRole("switch");
			expect(switchElement).toHaveAttribute("aria-checked", "false");

			await user.click(screen.getByText("Toggle"));
			expect(switchElement).toHaveAttribute("aria-checked", "true");
		});

		it("should associate `id` with the native button when `nativeButton=true`", async () => {
			const { user } = await render(SwitchRootWithLabels, {
				labels: [{ for: "mySwitch", text: "Toggle" }],
				id: "mySwitch",
				nativeButton: true,
				renderButton: true,
			});

			const switchElement = screen.getByRole("switch");
			expect(switchElement).toHaveAttribute("id", "mySwitch");

			const hiddenInput = screen.getByRole("checkbox", { hidden: true });
			expect(hiddenInput).not.toHaveAttribute("id", "mySwitch");

			expect(switchElement).toHaveAttribute("aria-checked", "false");
			await user.click(screen.getByText("Toggle"));
			expect(switchElement).toHaveAttribute("aria-checked", "true");
		});
	});
});
