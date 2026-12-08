// Select.Trigger: the error outside a root, focus landing on it while the popup is open, the release
// of a press that opened the select (in a shadow root too), a screen reader's press, the disabled
// trigger, the placeholder state, the attributes that follow the popup, and aria-required.

import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Select } from "#lib/components/select/index.js";

import { dispatch, screenReaderPress } from "../../kit/kit-events.js";
import { nextTask } from "../../kit/kit-frames.js";
import { holdPointer } from "../../kit/kit-pointer.js";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectOpensDialog from "./fixtures/select-opens-dialog.svelte";

const AB = [
	{ value: "a", label: "a" },
	{ value: "b", label: "b" },
];

const trigger = () => page.getByRole("combobox");
const listbox = () => page.getByRole("listbox");
const value = () => page.getByTestId("value");
/** Select.Value with a test id and no placeholder. */
const VALUE_PROPS = { "data-testid": "value", placeholder: undefined };

/** Moves focus to the trigger from a script: the open popup covers it, so no click reaches it. */
function focusTrigger() {
	(trigger().element() as HTMLElement).focus();
}

describe("Select.Trigger", () => {
	it("throws a descriptive error when rendered outside Select.Root", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Select.Trigger)).rejects.toThrow(
				"Sohedra: <Select.Trigger> must be placed within <Select.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("when focus lands on it while the popup is open", () => {
		it("closes an aligned popup, which would otherwise cover it", async () => {
			const onOpenChange = vi.fn();
			await render(SelectDemo, {
				style: "padding-top: 200px; min-height: 600px",
				rootProps: { defaultOpen: true, defaultValue: "a", onOpenChange },
				positionerProps: { alignItemWithTrigger: true },
				items: AB,
			});
			// `data-side="none"`: the popup is aligned over the trigger.
			await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "none");

			focusTrigger();

			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
			expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason: "none" }));
		});

		it("keeps a popup that isn't aligned with it open", async () => {
			const onOpenChange = vi.fn();
			await render(SelectDemo, {
				rootProps: { defaultOpen: true, onOpenChange },
				positionerProps: { alignItemWithTrigger: false },
				items: [{ value: "a", label: "a" }],
			});
			await expect.element(listbox()).toBeVisible();

			focusTrigger();

			await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
			expect(onOpenChange).not.toHaveBeenCalled();
		});
	});

	describe("a press that opens the select", () => {
		it("ignores a later release elsewhere after a fast click opened it", async () => {
			const onOpenChange = vi.fn();
			await render(SelectDemo, { rootProps: { onOpenChange } });
			// A trackpad tap: the press and its release in one task, which a real pointer can't time.
			dispatch(trigger(), "mousedown", { button: 0 });
			dispatch(trigger(), "mouseup", { button: 0 });
			await expect.element(listbox()).toBeVisible();
			onOpenChange.mockClear();

			// A release with no press of its own, away from the trigger.
			dispatch(document.body, "mouseup", { clientX: 600, clientY: 600 });
			await nextTask();

			await expect.element(listbox()).toBeVisible();
			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("ignores a held press released after the select closed and opened again", async () => {
			const onOpenChange = vi.fn();
			// Not modal, so the pointer can move to an outside button while the select is open.
			await render(SelectDemo, { rootProps: { onOpenChange, modal: false } });
			await userEvent.hover(trigger());
			const press = await holdPointer();
			await expect.element(listbox()).toBeVisible();

			await userEvent.keyboard("{Escape}");
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(listbox()).toBeVisible();
			onOpenChange.mockClear();

			await userEvent.hover(page.getByRole("button", { name: "Outside" }));
			await press.release();

			await expect.element(listbox()).toBeVisible();
			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("keeps the popup open when the press is released inside a popup in a shadow root", async () => {
			const host = document.createElement("div");
			document.body.append(host);
			onTestFinished(() => host.remove());
			const shadowRoot = host.attachShadow({ mode: "open" });
			await render(SelectDemo, {
				portalProps: { container: shadowRoot },
				positionerProps: { alignItemWithTrigger: false },
				items: [{ value: "a", label: "a" }],
			});
			// A held press: its release is sent where the case needs it, which a real pointer can't
			// aim inside a shadow root.
			dispatch(trigger(), "pointerdown", { pointerType: "mouse", button: 0 });
			dispatch(trigger(), "mousedown", { button: 0 });
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
			const popup = shadowRoot.querySelector('[role="listbox"]');
			expect(popup).not.toBe(null);

			dispatch(popup!, "mouseup", { button: 0, clientX: 500, clientY: 500 });
			await nextTask();

			await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
		});

		describe("when released off the trigger", () => {
			/** Opens the select with a held press on its trigger, beside a popup placed below it. */
			async function pressTrigger() {
				await render(SelectDemo, {
					style: "padding: 100px",
					positionerProps: { alignItemWithTrigger: false },
					items: [{ value: "a", label: "a" }],
				});
				await userEvent.hover(trigger());
				const press = await holdPointer();
				await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
				return press;
			}

			/** Moves the held pointer `distance` pixels left of the trigger, at its middle. */
			async function moveLeftOfTrigger(distance: number) {
				const rect = trigger().element().getBoundingClientRect();
				await userEvent.hover(page.elementLocator(document.documentElement), {
					position: { x: rect.left - distance, y: rect.top + rect.height / 2 },
				});
			}

			it("keeps the popup open when the press slips up to 5px off the trigger", async () => {
				const press = await pressTrigger();

				await moveLeftOfTrigger(4);
				await press.release();
				await nextTask();

				await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
			});

			it("closes the popup when the press is dragged further off and released", async () => {
				const press = await pressTrigger();

				await moveLeftOfTrigger(6);
				await press.release();

				await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
			});
		});
	});

	// A screen reader moves focus to its cursor only after the press: the trigger takes focus first,
	// so the popup doesn't remember the control focused before as where focus returns.
	describe("a screen reader's press", () => {
		const outside = () => page.getByRole("button", { name: "Outside" });

		it("focuses the trigger before it opens the popup", async () => {
			const onfocus = vi.fn();
			await render(SelectDemo, { triggerProps: { onfocus } });
			(outside().element() as HTMLElement).focus();

			screenReaderPress(trigger());

			await expect.element(listbox()).toBeVisible();
			expect(onfocus).toHaveBeenCalledOnce();
		});

		it("leaves focus where it is when the press's default was prevented", async () => {
			const onfocus = vi.fn();
			await render(SelectDemo, {
				triggerProps: { onfocus, onmousedown: (event) => event.preventDefault() },
			});
			(outside().element() as HTMLElement).focus();

			screenReaderPress(trigger());

			await expect.element(listbox()).toBeVisible();
			expect(onfocus).not.toHaveBeenCalled();
		});

		it("returns focus to the trigger from a dialog an item opened, all pressed with a screen reader", async () => {
			await render(SelectOpensDialog);
			const sourceTrigger = page.getByTestId("source-trigger");
			// The reader's cursor moves to the trigger and leaves DOM focus on the control before it.
			(page.getByRole("button", { name: "Before" }).element() as HTMLElement).focus();

			screenReaderPress(sourceTrigger);
			const item = page.getByRole("option", { name: "Custom" });
			await expect.element(item).toHaveFocus();
			screenReaderPress(item);
			const close = page.getByRole("button", { name: "Close" });
			await expect.element(close).toHaveFocus();
			screenReaderPress(close);

			await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
			await expect.element(sourceTrigger).toHaveFocus();
		});
	});

	describe("when disabled", () => {
		it("leaves the tab order when it isn't rendered as a button", async () => {
			await render(SelectDemo, {
				rootProps: { disabled: true },
				triggerAs: "div",
				triggerProps: { nativeButton: false },
			});

			await expect.element(trigger()).toHaveAttribute("tabindex", "-1");
		});

		it("can't be focused with Tab", async () => {
			await render(SelectDemo, {
				rootProps: { defaultValue: "b" },
				triggerProps: { disabled: true },
				items: AB,
			});
			await expect.element(trigger()).toHaveAttribute("data-disabled");

			await userEvent.tab();

			await expect.element(trigger()).not.toHaveFocus();
		});

		it("doesn't open the popup on a click", async () => {
			const handleOpenChange = vi.fn();
			await render(SelectDemo, {
				rootProps: { defaultValue: "b", onOpenChange: handleOpenChange },
				triggerProps: { disabled: true },
				items: AB,
			});

			// Playwright waits for a disabled element to be enabled: the click is forced.
			await userEvent.click(trigger(), { force: true });
			await nextTask();

			expect(listbox().query()).toBe(null);
			expect(handleOpenChange.mock.calls.length).toBe(0);
		});
	});

	describe("the placeholder state", () => {
		it("shows data-placeholder for a null value", async () => {
			await render(SelectDemo, {
				value: null,
				valueProps: VALUE_PROPS,
				items: [{ value: "a", label: "a" }],
			});

			await expect.element(trigger()).toHaveAttribute("data-placeholder");
			await expect.element(value()).toHaveAttribute("data-placeholder");
		});

		it("shows data-placeholder for a value itemToStringValue turns into an empty string", async () => {
			const shippingMethods = [
				{ id: "", name: "Default" },
				{ id: "standard", name: "Standard" },
				{ id: "express", name: "Express" },
				{ id: "overnight", name: "Overnight" },
			];
			await render(SelectDemo, {
				rootProps: {
					defaultValue: shippingMethods[0],
					itemToStringValue: (item) => (item as { id: string }).id,
					itemToStringLabel: (item) => (item as { name: string }).name,
				},
				valueProps: VALUE_PROPS,
			});

			await expect.element(trigger()).toHaveAttribute("data-placeholder");
			await expect.element(value()).toHaveAttribute("data-placeholder");
			expect(value().element().textContent).toBe("Default");
		});

		it("shows data-placeholder for the label of a null item the root is given", async () => {
			const fonts = [{ label: "Select font", value: null }];
			await render(SelectDemo, { rootProps: { items: fonts }, valueProps: VALUE_PROPS });

			await expect.element(trigger()).toHaveAttribute("data-placeholder");
			await expect.element(value()).toHaveAttribute("data-placeholder");
			expect(value().element().textContent).toBe("Select font");
		});

		it("shows no data-placeholder for a value", async () => {
			await render(SelectDemo, {
				rootProps: { defaultValue: "a" },
				valueProps: VALUE_PROPS,
				items: AB,
			});

			await expect.element(trigger()).not.toHaveAttribute("data-placeholder");
			await expect.element(value()).not.toHaveAttribute("data-placeholder");
		});

		it("shows no data-placeholder for a multiple select with a default value", async () => {
			await render(SelectDemo, {
				rootProps: { multiple: true, defaultValue: ["a"] },
				valueProps: VALUE_PROPS,
				items: AB,
			});

			await expect.element(trigger()).not.toHaveAttribute("data-placeholder");
			await expect.element(value()).not.toHaveAttribute("data-placeholder");
		});
	});

	describe("the attributes that follow the popup", () => {
		it("shows the popup's side in data-popup-side while it is open", async () => {
			await render(SelectDemo, {
				positionerProps: { side: "right", alignItemWithTrigger: false },
				items: [{ value: "apple", label: "apple" }],
			});
			await expect.element(trigger()).not.toHaveAttribute("data-popup-side");

			await userEvent.click(trigger());
			await expect.poll(() => listbox().query()).not.toBe(null);
			await expect.element(trigger()).toHaveAttribute("data-popup-side", "right");

			// A click on the page's far corner, which the modal select's backdrop covers.
			await userEvent.click(page.elementLocator(document.documentElement), {
				position: { x: window.innerWidth - 5, y: window.innerHeight - 5 },
			});
			await expect.poll(() => listbox().query()).toBe(null);
			await expect.element(trigger()).not.toHaveAttribute("data-popup-side");
		});

		it("shows the side the popup is placed on while it is aligned with the trigger", async () => {
			await render(SelectDemo, {
				style: "padding-top: 100px; padding-left: 10px",
				rootProps: { defaultValue: "apple" },
				triggerProps: { style: "width: 120px; height: 36px" },
				popupProps: { style: "max-height: none" },
				items: [
					{ value: "apple", label: "apple" },
					{ value: "orange", label: "orange" },
				],
			});

			await userEvent.click(trigger());

			await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "none");
			await expect.element(trigger()).toHaveAttribute("data-popup-side", "bottom");
		});

		it("shows data-popup-open and data-pressed while the popup is open", async () => {
			await render(SelectDemo);

			await userEvent.click(trigger());

			await expect.element(trigger()).toHaveAttribute("data-popup-open");
			await expect.element(trigger()).toHaveAttribute("data-pressed");
		});
	});

	it("sets aria-required when the root is required", async () => {
		await render(SelectDemo, { rootProps: { required: true } });

		await expect.element(trigger()).toHaveAttribute("aria-required", "true");
	});
});
