// Autocomplete.Root: commits a keyboard selection, restores trigger focus, and preserves it on
// reopen; preserves the typed value when the popup is dismissed with Escape; takes browser
// autofill only while its hidden input submits the value; opens the list with the arrow keys but…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { changeValue, hiddenInput } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import { createOwner } from "../../kit/kit-owner.svelte.js";
import AutocompleteControlled from "./fixtures/autocomplete-controlled.svelte";
import AutocompleteFrame from "./fixtures/autocomplete-frame.svelte";
import AutocompleteTree from "./fixtures/autocomplete-tree.svelte";

const alphaBeta = ["alpha", "beta"];

describe("Autocomplete.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("input inside popup composition", () => {
		// The original keeps the subtree mounted in browsers (`keepMounted={!false}`).
		const insidePopup = (rootProps: Record<string, unknown>) => ({
			items: ["alpha", "alpine", "beta"],
			rootProps,
			inputInside: true,
			withTrigger: true,
			withValue: true,
			portalProps: { keepMounted: true },
			popupProps: { "aria-label": "Commands" },
		});

		/** The Field's autocomplete with its input inside the kept-mounted popup. */
		const inField = (rootProps: Record<string, unknown>) => ({
			field: { name: "auto" },
			tree: { ...insidePopup({ defaultValue: "", ...rootProps }), items: alphaBeta },
		});

		it("takes browser autofill on the hidden input", async () => {
			await render(AutocompleteFrame, inField({}));

			changeValue(hiddenInput(document, "text"), "beta");
			await settle();

			expect(page.getByTestId("trigger").element()).toHaveTextContent("beta");
		});

		it.each([{ readOnly: true }, { disabled: true }])(
			"ignores hidden-input autofill with %o",
			async (props) => {
				const onValueChange = vi.fn();
				await render(AutocompleteFrame, inField({ ...props, onValueChange }));

				changeValue(hiddenInput(document, "text"), "beta");
				await settle();

				expect(onValueChange).not.toHaveBeenCalled();
				expect(page.getByTestId("trigger").element()).toHaveTextContent("");
			},
		);

		it("commits a keyboard selection, restores trigger focus, and preserves it on reopen", async () => {
			await render(AutocompleteTree, insidePopup({ autoHighlight: true }));

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);

			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await vi.waitFor(() => expect(input).toHaveFocus());
			await userEvent.type(input, "al");

			const alpha = page.getByRole("option", { name: "alpha" }).element();
			await vi.waitFor(() => expect(alpha).toHaveAttribute("data-highlighted"));
			await userEvent.keyboard("{Enter}");

			await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
			expect(trigger).toHaveFocus();
			expect(trigger).toHaveTextContent("alpha");

			await userEvent.click(trigger);

			expect(await vi.waitFor(() => page.getByTestId("input").element())).toHaveValue("alpha");
			expect(
				await vi.waitFor(() => page.getByRole("option", { name: "alpha" }).element()),
			).not.toBe(null);

			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
		});

		it("preserves the typed value when the popup is dismissed with Escape", async () => {
			const onValueChange = vi.fn();
			await render(AutocompleteTree, insidePopup({ onValueChange }));

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);
			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await vi.waitFor(() => expect(input).toHaveFocus());
			await userEvent.type(input, "al");
			await userEvent.keyboard("{Escape}");

			await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
			expect(trigger).toHaveFocus();
			expect(trigger).toHaveTextContent("al");
			expect(onValueChange.mock.lastCall?.[0]).toBe("al");

			await userEvent.click(trigger);

			expect(await vi.waitFor(() => page.getByTestId("input").element())).toHaveValue("al");
			expect(
				await vi.waitFor(() => page.getByRole("option", { name: "alpha" }).element()),
			).not.toBe(null);
			expect(
				await vi.waitFor(() => page.getByRole("option", { name: "alpine" }).element()),
			).not.toBe(null);
			await vi.waitFor(() => expect(page.getByRole("option", { name: "beta" }).query()).toBe(null));

			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
		});
	});

	it("ignores hidden-input autofill while its own input submits the value", async () => {
		const onValueChange = vi.fn();
		await render(AutocompleteFrame, {
			field: { name: "auto" },
			tree: { rendered: alphaBeta, rootProps: { defaultValue: "al", onValueChange } },
		});

		changeValue(hiddenInput(document, "text"), "beta");
		await settle();

		expect(onValueChange).not.toHaveBeenCalled();
		expect(page.getByTestId("input").element()).toHaveValue("al");
	});

	it("opens the list with the arrow keys but does not commit on item press when readOnly", async () => {
		const onValueChange = vi.fn();
		await render(AutocompleteTree, {
			rendered: alphaBeta,
			rootProps: { defaultValue: "", readOnly: true, onValueChange },
		});

		const input = page.getByTestId("input").element() as HTMLInputElement;
		await userEvent.click(input);
		await userEvent.keyboard("{ArrowDown}");

		expect(await vi.waitFor(() => page.getByRole("listbox").element())).toHaveAttribute(
			"aria-readonly",
			"true",
		);

		await userEvent.click(
			await vi.waitFor(() => page.getByRole("option", { name: "beta" }).element()),
		);

		expect(onValueChange).not.toHaveBeenCalled();
		expect(input.value).toBe("");
	});

	it("does not fill the input with the highlighted item when readOnly", async () => {
		await render(AutocompleteTree, {
			rendered: alphaBeta,
			rootProps: { defaultValue: "", readOnly: true, mode: "both" },
		});

		const input = page.getByTestId("input").element() as HTMLInputElement;
		// Focused without a pointer event so the highlight is reported as keyboard-driven.
		input.focus();
		await settle();

		await userEvent.keyboard("{ArrowDown}");
		await userEvent.keyboard("{ArrowDown}");

		await vi.waitFor(() => {
			expect(page.getByRole("option", { name: "alpha" }).element()).toHaveAttribute(
				"data-highlighted",
			);
		});
		expect(input).toHaveValue("");
	});

	it("drops a pending inline completion when readOnly is turned on", async () => {
		const view = await render(AutocompleteTree, {
			rendered: alphaBeta,
			rootProps: { defaultValue: "", mode: "both" },
		});

		const input = page.getByTestId("input").element() as HTMLInputElement;
		await userEvent.click(input);
		await userEvent.keyboard("a");
		await userEvent.keyboard("{ArrowDown}");
		expect(input).toHaveValue("alpha");

		await view.rerender({ rootProps: { defaultValue: "", mode: "both", readOnly: true } });
		expect(input).toHaveValue("a");

		// The suppressed completion must not come back when editing is restored.
		await view.rerender({ rootProps: { defaultValue: "", mode: "both", readOnly: false } });
		expect(input).toHaveValue("a");
	});

	it('exposes aria-autocomplete="none" when readOnly', async () => {
		await render(AutocompleteTree, {
			rootProps: { defaultValue: "", readOnly: true, mode: "both" },
			withPortal: false,
		});

		expect(page.getByTestId("input").element()).toHaveAttribute("aria-autocomplete", "none");
	});

	it("should pass autoComplete to the visible input", async () => {
		await render(AutocompleteTree, {
			rendered: alphaBeta,
			rootProps: { name: "search" },
			inputProps: { autocomplete: "on" },
		});

		const input = page.getByRole("combobox").element();
		const hidden = hiddenInput(document, "text");

		expect(input).toHaveAttribute("name", "search");
		expect(input).toHaveAttribute("autocomplete", "on");
		expect(hidden).not.toHaveAttribute("name");
		expect(hidden).toHaveAttribute("id");
		expect(hidden).not.toHaveAttribute("autocomplete");
	});

	it("does not expose data-placeholder on Trigger or InputGroup", async () => {
		await render(AutocompleteTree, {
			items: alphaBeta,
			rootProps: { openOnInputClick: true },
			withInputGroup: true,
			withTrigger: true,
		});

		const group = page.getByTestId("group").element();
		const input = page.getByTestId("input").element();
		const trigger = page.getByTestId("trigger").element();

		expect(group).not.toHaveAttribute("data-placeholder");
		expect(trigger).not.toHaveAttribute("data-placeholder");

		await userEvent.type(input, "al");

		expect(group).not.toHaveAttribute("data-placeholder");
		expect(trigger).not.toHaveAttribute("data-placeholder");
	});

	describe("prop: onItemHighlighted", () => {
		it("passes native mouse and pointer events for pointer highlights", async () => {
			const onItemHighlighted = vi.fn();
			await render(AutocompleteTree, {
				rendered: [{ value: "apple", text: "Apple" }],
				rootProps: { open: true, onItemHighlighted },
			});

			const option = page.getByRole("option", { name: "Apple" }).element();
			// With movement: WebKit's list navigation ignores a still pointer.
			const hoverEvent = new MouseEvent("mousemove", { bubbles: true, movementX: 1, movementY: 1 });
			dispatch(option, hoverEvent);
			await vi.waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith(
					"apple",
					expect.objectContaining({ reason: "pointer", event: hoverEvent }),
				);
			});
			expect(onItemHighlighted.mock.lastCall?.[1].event).toBe(hoverEvent);

			// React derives `onPointerLeave` from a `pointerout` leaving the element; Svelte's
			// `onpointerleave` listens for the native `pointerleave`.
			const leaveEvent = new PointerEvent("pointerleave", { pointerType: "mouse" });
			dispatch(option, leaveEvent);
			await vi.waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith(
					undefined,
					expect.objectContaining({ reason: "pointer", event: leaveEvent }),
				);
			});
			expect(onItemHighlighted.mock.lastCall?.[1].event).toBe(leaveEvent);
		});
	});

	describe("prop: mode", () => {
		it.each(["list", "both"] as const)(
			'mode="%s": uses the locale when applying the default filter',
			async (mode) => {
				const items = ["Isparta", "İzmir"];

				await render(AutocompleteTree, {
					items,
					rootProps: { mode, locale: "tr" },
				});

				const input = page.getByRole("combobox").element() as HTMLInputElement;
				await userEvent.type(input, "i");

				expect(page.getByRole("option", { name: "Isparta" }).query()).toBe(null);
				expect(page.getByRole("option", { name: "İzmir" }).element()).not.toBe(null);
			},
		);

		it('mode="list" (default): no inline overlay, consumer handles filtering', async () => {
			const items = ["apple", "banana", "cherry"];

			await render(AutocompleteTree, { items, rootProps: { mode: "list" } });

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await userEvent.click(input);
			await userEvent.type(input, "a");

			expect(page.getByRole("option").elements()).toHaveLength(2); // apple, banana

			await userEvent.keyboard("{ArrowDown}");

			expect(input.value).toBe("a");
			expect(page.getByRole("option").elements()).toHaveLength(2);
		});

		it('mode="both": inline overlay + autocomplete handles filtering', async () => {
			const items = ["apple", "banana", "cherry"];

			await render(AutocompleteTree, { items, rootProps: { mode: "both" } });

			const input = page.getByTestId("input").element() as HTMLInputElement;

			await userEvent.click(input);
			await userEvent.type(input, "a");

			expect(page.getByRole("option").elements()).toHaveLength(2); // apple, banana

			await userEvent.keyboard("{ArrowDown}");

			expect(input.value).toBe("apple");
			expect(page.getByRole("option").elements()).toHaveLength(2);
		});

		it('mode="both": hovering items should not change the inline overlay (preserve temporary value)', async () => {
			const items = ["alpha", "alpine", "beta"];

			await render(AutocompleteTree, { items, rootProps: { mode: "both" } });

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);
			await userEvent.type(input, "al");

			await userEvent.keyboard("{ArrowDown}");
			expect(input.value).toBe("alpha");

			await userEvent.hover(page.getByRole("option", { name: "alpine" }).element());

			dispatch(page.getByRole("option", { name: "alpine" }).element(), "mousemove", {
				movementX: 1,
				movementY: 1,
			});
			expect(input.value).toBe("alpha");
		});

		it('mode="both": external controlled updates replace the temporary inline value', async () => {
			const items = ["apple", "banana"];
			const owner = createOwner({
				mode: "both",
				value: "",
				onValueChange: (value: string) => {
					owner.value = value;
				},
			});

			await render(AutocompleteTree, { items, rootProps: owner });
			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await userEvent.type(input, "a");
			await userEvent.keyboard("{ArrowDown}");
			expect(input.value).toBe("apple");

			// The `update value` button's click.
			owner.value = "ba";
			await settle();
			expect(input.value).toBe("ba");
		});

		it('mode="inline": static items with inline overlay', async () => {
			await render(AutocompleteTree, {
				rendered: ["apple", "banana", "cherry"],
				rootProps: { mode: "inline", openOnInputClick: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await userEvent.click(input);

			await vi.waitFor(() => {
				expect(page.getByRole("option").elements()).toHaveLength(3);
			});

			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(input.value).toBe("apple");
			});

			await userEvent.type(input, "b");

			expect(input.value).toBe("appleb");
			expect(page.getByRole("option").elements()).toHaveLength(3);
		});

		it('mode="none": static items without inline overlay', async () => {
			await render(AutocompleteTree, {
				rendered: ["apple", "banana", "cherry"],
				rootProps: { mode: "none", openOnInputClick: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await userEvent.click(input);
			await userEvent.keyboard("{ArrowDown}");

			expect(input.value).toBe("");
			expect(page.getByRole("option").elements()).toHaveLength(3);

			await userEvent.type(input, "x");
			await userEvent.keyboard("{ArrowDown}");

			expect(input.value).toBe("x");
			expect(page.getByRole("option").elements()).toHaveLength(3);
		});

		it('mode="both": a completion queued after a pointer highlight does not replace an external controlled update', async () => {
			await render(AutocompleteControlled, { mode: "both", items: ["apple", "banana"] });
			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.type(input, "a");
			await userEvent.hover(page.getByRole("option", { name: "apple" }));
			// WebKit's hover reports no movement, which list navigation ignores.
			dispatch(page.getByRole("option", { name: "apple" }), "mousemove", {
				movementX: 1,
				movementY: 1,
			});
			await expect
				.element(page.getByRole("option", { name: "apple" }))
				.toHaveAttribute("data-highlighted");
			expect(input.value).toBe("a");

			dispatch(page.getByText("update value"), "click");

			await expect.poll(() => input.value).toBe("ba");
		});
	});

	describe("prop: value", () => {
		it("treats a controlled null value as an empty query", async () => {
			await render(AutocompleteTree, {
				items: ["apple"],
				rootProps: { mode: "both", value: null, defaultOpen: true },
			});

			expect(page.getByRole("combobox").element()).toHaveValue("");
			expect(page.getByRole("option", { name: "apple" }).element()).not.toBe(null);
		});

		it.for([
			{ mode: "none" as const },
			{ mode: "list" as const },
			{ mode: "inline" as const },
			{ mode: "both" as const },
		])(
			'delivers a burst of controlled input without exceeding the update depth (mode="$mode")',
			async ({ mode }, { onTestFinished }) => {
				const handleValueChange = vi.fn();
				await render(AutocompleteControlled, { mode, onValueChange: handleValueChange });
				const input = page.getByRole("combobox").element() as HTMLInputElement;
				const errors: string[] = [];
				const handleError = (event: ErrorEvent) => {
					errors.push(String(event.error?.message ?? event.message));
					event.preventDefault();
				};
				const expectedValues = Array.from({ length: 120 }, (_, index) => "x".repeat(index + 1));
				window.addEventListener("error", handleError);
				onTestFinished(() => window.removeEventListener("error", handleError));

				// A burst of input events, each a keystroke's: no input produces 120 in one task.
				for (const nextValue of expectedValues) {
					input.value = nextValue;
					input.dispatchEvent(new Event("input", { bubbles: true }));
				}

				await expect.element(page.getByRole("combobox")).toHaveValue(expectedValues.at(-1)!);
				expect(errors).toEqual([]);
				expect(handleValueChange.mock.calls.map(([nextValue]) => nextValue)).toEqual(
					expectedValues,
				);
			},
		);
	});
});
