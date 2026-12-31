// Combobox.Trigger (pointer): closes a popup that typing opened; closes a popup that ArrowDown
// in the input opened; closes a popup the trigger opened on the next press; commits selection when
// the input is outside the popup; commits selection when the input is inside the popup and the…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const FRUITS = ["Apple", "Banana", "Cherry"];

const alphaBeta = [
	{ value: "alpha", text: "Alpha" },
	{ value: "beta", text: "Beta" },
];

describe("<Combobox.Trigger /> press toggle", () => {
	it("closes a popup that typing opened", async () => {
		const onOpenChange = vi.fn();
		await render(ComboboxTree, {
			items: FRUITS,
			withTrigger: true,
			rootProps: { onOpenChange },
		});
		const input = page.getByTestId("input").element();
		input.focus();
		await userEvent.keyboard("a");
		await vi.waitFor(() => page.getByRole("listbox").element());
		expect(onOpenChange).toHaveBeenLastCalledWith(
			true,
			expect.objectContaining({ reason: "input-change" }),
		);
		await userEvent.click(page.getByTestId("trigger").element());
		await vi.waitFor(() =>
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ reason: "trigger-press" }),
			),
		);
		expect(input).toHaveAttribute("aria-expanded", "false");
	});

	it("closes a popup that ArrowDown in the input opened", async () => {
		const onOpenChange = vi.fn();
		await render(ComboboxTree, {
			items: FRUITS,
			withTrigger: true,
			rootProps: { onOpenChange },
		});
		const input = page.getByTestId("input").element();
		input.focus();
		await userEvent.keyboard("{ArrowDown}");
		await vi.waitFor(() => page.getByRole("listbox").element());
		await userEvent.click(page.getByTestId("trigger").element());
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		expect(onOpenChange).toHaveBeenCalledTimes(2);
		expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
		expect(input).toHaveAttribute("aria-expanded", "false");
	});

	it("closes a popup the trigger opened on the next press", async () => {
		const onOpenChange = vi.fn();
		await render(ComboboxTree, {
			items: FRUITS,
			withTrigger: true,
			rootProps: { onOpenChange },
		});
		await userEvent.click(page.getByTestId("trigger").element());
		await vi.waitFor(() => page.getByRole("listbox").element());
		await userEvent.click(page.getByTestId("trigger").element());
		await vi.waitFor(() =>
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ reason: "trigger-press" }),
			),
		);
	});
});

describe("Combobox.Trigger", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("drag selection", () => {
		it("commits selection when the input is outside the popup", async () => {
			const handleValueChange = vi.fn();

			await render(ComboboxTree, {
				withTrigger: true,
				rendered: alphaBeta,
				rootProps: { onValueChange: handleValueChange },
			});

			const trigger = page.getByTestId("trigger").element();
			dispatch(trigger, "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(trigger, "mousedown", { button: 0 });

			await vi.waitFor(() => page.getByRole("listbox").element());
			const option = await vi.waitFor(() => page.getByRole("option", { name: "Beta" }).element());

			dispatch(option, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => expect(option).toHaveAttribute("data-highlighted"));

			dispatch(option, "mouseup", { button: 0 });

			await vi.waitFor(() => {
				expect(handleValueChange.mock.calls.length).toBe(1);
			});
			expect(handleValueChange.mock.calls[0]![0]).toBe("beta");
		});

		it("commits selection when the input is inside the popup and the pointer is released over an item", async () => {
			const handleValueChange = vi.fn();

			await render(ComboboxTree, {
				withTrigger: true,
				inputInside: true,
				rendered: alphaBeta,
				rootProps: { onValueChange: handleValueChange },
			});

			const trigger = page.getByTestId("trigger").element();
			dispatch(trigger, "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(trigger, "mousedown", { button: 0 });

			await vi.waitFor(() => page.getByRole("listbox").element());
			const option = await vi.waitFor(() => page.getByRole("option", { name: "Beta" }).element());

			dispatch(option, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => expect(option).toHaveAttribute("data-highlighted"));

			dispatch(option, "mouseup", { button: 0 });

			await vi.waitFor(() => {
				expect(handleValueChange.mock.calls.length).toBe(1);
			});
			expect(handleValueChange.mock.calls[0]![0]).toBe("beta");
		});

		it("does not double-commit when a non-primary touch lands on another item", async () => {
			const handleValueChange = vi.fn();

			await render(ComboboxTree, {
				withTrigger: true,
				inputInside: true,
				rendered: alphaBeta,
				rootProps: { onValueChange: handleValueChange },
			});

			const trigger = page.getByTestId("trigger").element();
			dispatch(trigger, "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(trigger, "mousedown", { button: 0 });

			await vi.waitFor(() => page.getByRole("listbox").element());
			const alpha = await vi.waitFor(() => page.getByRole("option", { name: "Alpha" }).element());
			const beta = await vi.waitFor(() => page.getByRole("option", { name: "Beta" }).element());

			// Highlight Alpha so a stray drag-select would be able to commit it.
			dispatch(alpha, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => expect(alpha).toHaveAttribute("data-highlighted"));

			// Primary touch presses Alpha; a second, non-primary touch lands on Beta. Without the
			// `isPrimary` guard the shared ref would flip to Beta, making Alpha's release read as a
			// drag-select and commit once on `mouseup` and again on the following `click`.
			dispatch(alpha, "pointerdown", { pointerType: "touch", isPrimary: true, button: 0 });
			dispatch(beta, "pointerdown", { pointerType: "touch", isPrimary: false, button: 0 });
			dispatch(alpha, "mouseup", { button: 0 });
			dispatch(alpha, "click", { button: 0 });

			await vi.waitFor(() => {
				expect(handleValueChange.mock.calls.length).toBe(1);
			});
			expect(handleValueChange.mock.calls[0]![0]).toBe("alpha");
		});

		it("commits a later drag-select onto an item whose earlier pointerdown never released", async () => {
			const handleValueChange = vi.fn();

			await render(ComboboxTree, {
				withTrigger: true,
				rendered: alphaBeta,
				rootProps: { onValueChange: handleValueChange },
			});

			const trigger = page.getByTestId("trigger").element();

			// Press an item, then close before any matching `mouseup` arrives. The closed-state effect
			// must clear the shared pointerdown ref, otherwise the stale entry makes the next
			// drag-select onto Alpha read as a same-item tap and never commit.
			dispatch(trigger, "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(trigger, "mousedown", { button: 0 });
			await vi.waitFor(() => page.getByRole("listbox").element());
			const alpha = await vi.waitFor(() => page.getByRole("option", { name: "Alpha" }).element());
			dispatch(alpha, "pointerdown", { pointerType: "touch", isPrimary: true, button: 0 });

			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});

			// Reopen and drag-select onto Alpha (gesture starts on the trigger).
			dispatch(trigger, "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(trigger, "mousedown", { button: 0 });
			await vi.waitFor(() => page.getByRole("listbox").element());
			const alphaReopened = await vi.waitFor(() =>
				page.getByRole("option", { name: "Alpha" }).element(),
			);
			dispatch(alphaReopened, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => expect(alphaReopened).toHaveAttribute("data-highlighted"));
			dispatch(alphaReopened, "mouseup", { button: 0 });

			await vi.waitFor(() => {
				expect(handleValueChange.mock.calls.length).toBe(1);
			});
			expect(handleValueChange.mock.calls[0]![0]).toBe("alpha");
		});

		it("does not commit selection if the pointer never hovers the item", async () => {
			const handleValueChange = vi.fn();

			await render(ComboboxTree, {
				withTrigger: true,
				inputInside: true,
				rendered: alphaBeta,
				rootProps: { onValueChange: handleValueChange },
			});

			const trigger = page.getByTestId("trigger").element();
			dispatch(trigger, "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(trigger, "mousedown", { button: 0 });

			await vi.waitFor(() => page.getByRole("listbox").element());
			const option = await vi.waitFor(() => page.getByRole("option", { name: "Beta" }).element());

			dispatch(option, "mouseup", { button: 0 });

			await vi.waitFor(() => {
				expect(handleValueChange.mock.calls.length).toBe(0);
			});
		});
	});

	describe("cancel-open", () => {
		const alphaOnly = {
			withInput: false,
			withTrigger: true,
			rendered: [{ value: "alpha", text: "Alpha" }],
		};

		it("closes the popup when mouseup occurs outside the trigger bounds", async () => {
			const onOpenChange = vi.fn();

			await render(ComboboxTree, { ...alphaOnly, rootProps: { onOpenChange } });

			const trigger = page.getByTestId("trigger").element();
			dispatch(trigger, "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(trigger, "mousedown", { button: 0 });

			await vi.waitFor(() => page.getByRole("listbox").element());

			dispatch(document.body, "mouseup", { button: 0, clientX: 999, clientY: 999 });

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});
			expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
			expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.cancelOpen);
		});

		it("keeps the popup open when mouseup remains near the trigger bounds", async () => {
			await render(ComboboxTree, alphaOnly);

			const trigger = page.getByTestId("trigger").element();
			trigger.getBoundingClientRect = () =>
				({
					left: 0,
					top: 0,
					right: 100,
					bottom: 40,
					width: 100,
					height: 40,
					x: 0,
					y: 0,
					toJSON() {
						return {};
					},
				}) as DOMRect;

			dispatch(trigger, "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(trigger, "mousedown", { button: 0 });

			const listbox = await vi.waitFor(() => page.getByRole("listbox").element());

			dispatch(document.body, "mouseup", { button: 0, clientX: 1, clientY: 1 });

			expect(listbox.isConnected).toBe(true);
		});

		it("closes the popup when the release is more than 5px outside the trigger bounds", async () => {
			await render(ComboboxTree, alphaOnly);

			const trigger = page.getByTestId("trigger").element();
			trigger.getBoundingClientRect = () =>
				DOMRect.fromRect({ x: 100, y: 100, width: 100, height: 40 });

			dispatch(trigger, "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(trigger, "mousedown", { button: 0 });

			await vi.waitFor(() => page.getByRole("listbox").element());

			dispatch(document.body, "mouseup", { button: 0, clientX: 94, clientY: 120 });

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});
		});
	});
});
