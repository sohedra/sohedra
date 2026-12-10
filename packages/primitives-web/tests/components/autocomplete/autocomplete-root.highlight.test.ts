// Autocomplete.Root (highlight): calls onItemHighlighted when the popup auto highlights on open;
// highlights the first item when typing and keeps it during filtering; does not highlight on open
// via click or when pressing arrow keys initially; highlights the first item when opening via…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import AutocompleteTree from "./fixtures/autocomplete-tree.svelte";

/**
 * A pointer move over the popup with movement: WebKit's list navigation ignores a still one (as
 * `user.hover` makes), so the list would stay out of pointer modality.
 */

function enterPointerModality(element: Element) {
	dispatch(element, "pointermove", { movementX: 1, movementY: 1, pointerType: "mouse" });
}

describe("Autocomplete.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: autoHighlight", () => {
		it("calls onItemHighlighted when the popup auto highlights on open", async () => {
			const onItemHighlighted = vi.fn();

			await render(AutocompleteTree, {
				items: ["alpha", "alpine", "beta"],
				rootProps: { autoHighlight: true, onItemHighlighted },
			});

			const input = page.getByTestId("input").element() as HTMLInputElement;
			await userEvent.type(input, "a");

			const firstOption = await vi.waitFor(() =>
				page.getByRole("option", { name: "alpha" }).element(),
			);
			expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0);

			const [value, eventDetails] = onItemHighlighted.mock.lastCall ?? [];
			expect(value).toBe("alpha");
			expect(eventDetails.reason).toBe("none");

			await vi.waitFor(() => {
				expect(firstOption).toHaveAttribute("data-highlighted");
			});
		});

		it("highlights the first item when typing and keeps it during filtering", async () => {
			await render(AutocompleteTree, {
				rendered: ["new york", "new york city", "newcastle"],
				rootProps: { autoHighlight: true },
			});

			const input = page.getByRole("combobox").element();
			await userEvent.click(input);
			await userEvent.type(input, "new");

			const newYorkOption = page.getByRole("option", { name: "new york" }).element();
			expect(newYorkOption).toHaveAttribute("data-highlighted");
			expect(input.getAttribute("aria-activedescendant")).toBe(newYorkOption.id);

			// Trailing space should not clear highlight if matches remain
			await userEvent.type(input, " ");

			expect(newYorkOption).toHaveAttribute("data-highlighted");
			expect(input.getAttribute("aria-activedescendant")).toBe(newYorkOption.id);
		});

		it("does not highlight on open via click or when pressing arrow keys initially", async () => {
			await render(AutocompleteTree, {
				items: ["apple", "banana"],
				rootProps: { autoHighlight: true, openOnInputClick: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			dispatch(input, "click");

			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			await userEvent.keyboard("{Escape}");
			await userEvent.click(input);

			expect(input).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("{ArrowUp}");
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant");
			});
		});

		it("highlights the first item when opening via ArrowDown", async () => {
			await render(AutocompleteTree, {
				items: ["alpha", "beta", "gamma"],
				rootProps: { autoHighlight: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await userEvent.click(input);
			await userEvent.keyboard("{ArrowDown}");

			const firstOption = await vi.waitFor(() =>
				page.getByRole("option", { name: "alpha" }).element(),
			);
			expect(firstOption).toHaveAttribute("data-highlighted");
			expect(input.getAttribute("aria-activedescendant")).toBe(firstOption.id);
		});

		it("links aria-activedescendant to the highlighted item after filtering", async () => {
			await render(AutocompleteTree, {
				items: ["feature", "fix"],
				rootProps: { autoHighlight: true },
			});

			const input = page.getByRole("combobox").element();
			await userEvent.click(input);

			// Type 'f' — both items remain, first should be highlighted
			await userEvent.type(input, "f");
			const firstOption = page.getByRole("option", { name: "feature" }).element();
			expect(firstOption).toHaveAttribute("data-highlighted");
			expect(input.getAttribute("aria-activedescendant")).toBe(firstOption.id);

			// Type 'i' — filters to "fix" and highlight should follow, with ids stable
			await userEvent.type(input, "i");
			const fixOption = page.getByRole("option", { name: "fix" }).element();
			expect(fixOption).toHaveAttribute("data-highlighted");
			expect(input.getAttribute("aria-activedescendant")).toBe(fixOption.id);
		});

		it("does not highlight first/last item when pressing ArrowDown/ArrowUp initially", async () => {
			await render(AutocompleteTree, {
				items: ["alpha", "beta", "gamma"],
			});

			const input = page.getByTestId("input").element() as HTMLInputElement;

			await userEvent.click(input);
			expect(input).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant");
			});
		});

		it("retains highlight when clearing the query with autoHighlight enabled", async () => {
			await render(AutocompleteTree, {
				items: ["apple", "banana", "cherry"],
				rootProps: { autoHighlight: true, openOnInputClick: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await userEvent.click(input);
			await userEvent.type(input, "ban");

			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			expect(input).toHaveAttribute("aria-activedescendant");

			const highlightedBefore = input.getAttribute("aria-activedescendant");
			expect(highlightedBefore).not.toBe(null);

			await userEvent.clear(input);

			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			expect(input.getAttribute("aria-activedescendant")).toBe(highlightedBefore);
		});

		it('highlights the first item immediately when behavior is "always"', async () => {
			await render(AutocompleteTree, {
				items: ["alpha", "beta", "gamma"],
				rootProps: { autoHighlight: "always", defaultOpen: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			const firstOption = page.getByRole("option", { name: "alpha" }).element();

			expect(input).toHaveAttribute("aria-activedescendant", firstOption.id);
			expect(firstOption).toHaveAttribute("data-highlighted");
		});

		it('keeps the latest pointer highlight on outside blur when behavior is "always"', async () => {
			await render(AutocompleteTree, {
				items: ["apple", "banana", "cherry"],
				rootProps: { autoHighlight: "always", keepHighlight: true, open: true, inline: true },
				bareList: true,
				outside: "outside",
			});

			const input = page.getByTestId("input").element() as HTMLInputElement;
			const banana = page.getByRole("option", { name: "banana" }).element();

			input.focus();
			await settle();

			await userEvent.hover(banana);

			dispatch(banana, "mousemove", { movementX: 1, movementY: 1 });

			await vi.waitFor(() => {
				expect(banana).toHaveAttribute("data-highlighted");
			});
			expect(input).toHaveAttribute("aria-activedescendant", banana.id);

			const outside = page.getByTestId("outside").element();
			dispatch(outside, "pointerdown");
			dispatch(input, "blur", { relatedTarget: outside });
			dispatch(outside, "focus");
			await settle();

			expect(banana).toHaveAttribute("data-highlighted");
			expect(input).toHaveAttribute("aria-activedescendant", banana.id);

			expect(page.getByRole("option", { name: "apple" }).element()).not.toHaveAttribute(
				"data-highlighted",
			);
		});

		describe("asynchronous items", () => {
			/** The `AsyncAutocomplete`: no items until a test passes them. */
			const asyncTree = (rootProps: Record<string, unknown> = {}, keepMounted = false) => ({
				items: [] as string[],
				rootProps: { autoHighlight: true, filter: null, ...rootProps },
				withTrigger: true,
				withClear: true,
				portalProps: { keepMounted },
			});

			it("highlights a candidate arriving after typing", async () => {
				const view = await render(AutocompleteTree, asyncTree());
				const input = page.getByRole("combobox").element();
				await userEvent.type(input, "32");
				await view.rerender({ items: ["32", "320"] });

				const option = page.getByRole("option", { name: "32" }).element();
				expect(option).toHaveAttribute("data-highlighted");
				expect(input).toHaveAttribute("aria-activedescendant", option.id);

				await userEvent.keyboard("{Enter}");
				expect(input).toHaveValue("32");
			});

			it("highlights asynchronous results while an inline input stays focused", async () => {
				const view = await render(AutocompleteTree, {
					items: [] as string[],
					rootProps: { inline: true, defaultOpen: true, autoHighlight: true },
					bareList: true,
				});
				const input = page.getByRole("combobox").element();
				await userEvent.type(input, "32");
				await view.rerender({ items: ["32"] });

				const option = page.getByRole("option").element();
				expect(option).toHaveAttribute("data-highlighted");
				expect(input).toHaveAttribute("aria-activedescendant", option.id);
			});

			it.each([true, "always"] as const)(
				"handles asynchronous results after an inline input blurs with autoHighlight=%s",
				async (autoHighlight) => {
					const view = await render(AutocompleteTree, {
						items: [] as string[],
						rootProps: { inline: true, defaultOpen: true, autoHighlight },
						bareList: true,
						outside: "Blur target",
					});
					const input = page.getByRole("combobox").element();
					await userEvent.type(input, "32");
					await userEvent.click(page.getByRole("button", { name: "Blur target" }).element());
					await view.rerender({ items: ["32"] });

					const option = page.getByRole("option").element();
					expect(option.hasAttribute("data-highlighted")).toBe(autoHighlight === "always");
					expect(input.getAttribute("aria-activedescendant")).toBe(
						autoHighlight === "always" ? option.id : null,
					);
				},
			);

			it("discards the request when the clear button clears the query", async () => {
				const view = await render(AutocompleteTree, asyncTree());
				const input = page.getByRole("combobox").element();
				await userEvent.type(input, "32");
				await userEvent.click(page.getByTestId("clear").element());
				await view.rerender({ items: ["32"] });

				expect(input).toHaveValue("");
				expect(page.getByRole("option").element()).not.toHaveAttribute("data-highlighted");
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			it.each([false, true])(
				"discards the request when closing with keepMounted=%s",
				async (keepMounted) => {
					const view = await render(AutocompleteTree, asyncTree({}, keepMounted));
					const input = page.getByRole("combobox").element();
					await userEvent.type(input, "32");
					await userEvent.keyboard("{Escape}");
					await vi.waitFor(() => expect(input).toHaveAttribute("aria-expanded", "false"));
					await userEvent.click(page.getByTestId("trigger").element());
					await vi.waitFor(() => expect(input).toHaveAttribute("aria-expanded", "true"));
					await view.rerender({ items: ["32"] });

					expect(input).toHaveValue("32");
					expect(page.getByRole("option").element()).not.toHaveAttribute("data-highlighted");
					expect(input).not.toHaveAttribute("aria-activedescendant");
				},
			);

			it("discards the request when a controlled popup closes", async () => {
				const view = await render(AutocompleteTree, asyncTree({ open: true }));
				const input = page.getByRole("combobox").element();
				await userEvent.type(input, "32");
				await view.rerender(asyncTree({ open: false }));
				await view.rerender(asyncTree({ open: true }));
				await view.rerender({ ...asyncTree({ open: true }), items: ["32"] });

				expect(input).toHaveValue("32");
				expect(page.getByRole("option").element()).not.toHaveAttribute("data-highlighted");
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});
		});
	});

	describe("prop: keepHighlight", () => {
		it("keeps the current highlight when the pointer leaves the list", async () => {
			await render(AutocompleteTree, {
				items: ["apple", "banana"],
				rootProps: { autoHighlight: true, keepHighlight: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);
			await userEvent.type(input, "ap");

			const apple = await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());
			await vi.waitFor(() => expect(apple).toHaveAttribute("data-highlighted"));

			// Hovering puts the list into pointer modality, so leaving it runs the reset path.
			await userEvent.hover(apple);
			dispatch(apple, "mousemove", { movementX: 1, movementY: 1 });
			enterPointerModality(apple);

			const outside = document.createElement("div");
			document.body.appendChild(outside);
			dispatch(apple, "pointerleave", { pointerType: "mouse", relatedTarget: outside });

			await vi.waitFor(() => expect(apple).toHaveAttribute("data-highlighted"));
			outside.remove();
		});

		it("clears the highlight when the pointer leaves the list without keepHighlight", async () => {
			await render(AutocompleteTree, {
				items: ["apple", "banana"],
				rootProps: { autoHighlight: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);
			await userEvent.type(input, "ap");

			const apple = await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());
			await vi.waitFor(() => expect(apple).toHaveAttribute("data-highlighted"));

			await userEvent.hover(apple);

			dispatch(apple, "mousemove", { movementX: 1, movementY: 1 });
			enterPointerModality(apple);

			const outside = document.createElement("div");
			document.body.appendChild(outside);
			dispatch(apple, "pointerleave", { pointerType: "mouse", relatedTarget: outside });

			await vi.waitFor(() => expect(apple).not.toHaveAttribute("data-highlighted"));
			outside.remove();
		});

		it("continues keyboard navigation from the kept highlight after pointer leave", async () => {
			await render(AutocompleteTree, {
				items: ["apple", "banana", "carrot"],
				rootProps: { autoHighlight: true, keepHighlight: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);
			await userEvent.type(input, "a");

			const apple = await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());
			await vi.waitFor(() => expect(apple).toHaveAttribute("data-highlighted"));

			// Hovering puts the list into pointer modality, so leaving it runs the reset path.
			await userEvent.hover(apple);
			dispatch(apple, "mousemove", { movementX: 1, movementY: 1 });
			enterPointerModality(apple);

			const outside = document.createElement("div");
			document.body.appendChild(outside);
			dispatch(apple, "pointerleave", { pointerType: "mouse", relatedTarget: outside });

			await userEvent.keyboard("{ArrowDown}");

			const banana = page.getByRole("option", { name: "banana" }).element();
			await vi.waitFor(() => expect(banana).toHaveAttribute("data-highlighted"));
			outside.remove();
		});
	});

	describe("highlight when items change", () => {
		/** The tree with `items`, each item labelled by `itemToStringValue` when given. */
		const tree = (rootProps: Record<string, unknown>, items: string[]) => ({
			items,
			label: (item: unknown) =>
				(rootProps.itemToStringValue as ((item: string) => string) | undefined)?.(item as string) ??
				(item as string),
			rootProps,
		});

		it.each([
			{ mode: "inline", keepHighlight: false },
			{ mode: "both", keepHighlight: false },
			{ mode: "inline", keepHighlight: true },
			{ mode: "both", keepHighlight: true },
		] as const)(
			"preserves the typed input when a hovered item moves in $mode mode (keepHighlight=$keepHighlight)",
			async ({ mode, keepHighlight }) => {
				const onItemHighlighted = vi.fn();
				const rootProps = { open: true, mode, keepHighlight, onItemHighlighted };
				const view = await render(
					AutocompleteTree,
					tree(rootProps, ["Apple", "Apricot", "Avocado"]),
				);
				const input = page.getByRole("combobox");
				await userEvent.type(input, "a");
				const avocado = page.getByRole("option", { name: "Avocado" });
				await userEvent.hover(avocado);
				// WebKit's hover reports no movement, which list navigation ignores.
				dispatch(avocado, "mousemove", { movementX: 1, movementY: 1 });
				await expect.element(avocado).toHaveAttribute("data-highlighted");
				await expect.element(input).toHaveValue("a");
				onItemHighlighted.mockClear();

				await view.rerender(
					tree(rootProps, keepHighlight ? ["Avocado"] : ["Avocado", "Apple", "Apricot"]),
				);
				if (keepHighlight) {
					// Shrinking the list leaves the stationary pointer outside it.
					await userEvent.unhover(avocado);
				}

				await expect.element(avocado).toHaveAttribute("data-highlighted");
				await expect.element(input).toHaveValue("a");
				expect(onItemHighlighted.mock.calls).toEqual([
					["Avocado", expect.objectContaining({ index: 0, reason: REASONS.none })],
				]);
				await userEvent.keyboard("{Enter}");
				await expect.element(input).toHaveValue("Avocado");
			},
		);

		it.each([{ mode: "inline" as const }, { mode: "both" as const }])(
			"updates the $mode keyboard completion when a moved item changes its label",
			async ({ mode }) => {
				const view = await render(
					AutocompleteTree,
					tree({ open: true, mode }, ["Apple", "Apricot"]),
				);
				const input = page.getByRole("combobox");
				await userEvent.type(input, "a");
				await userEvent.keyboard("{ArrowDown}{ArrowDown}");
				await expect
					.element(page.getByRole("option", { name: "Apricot" }))
					.toHaveAttribute("data-highlighted");
				await expect.element(input).toHaveValue("Apricot");

				await view.rerender(
					tree(
						{
							open: true,
							mode,
							itemToStringValue: (item: string) => (item === "Apricot" ? "Ripe apricot" : item),
						},
						["Apricot", "Apple"],
					),
				);

				await expect
					.element(page.getByRole("option", { name: "Ripe apricot" }))
					.toHaveAttribute("data-highlighted");
				await expect.element(input).toHaveValue("Ripe apricot");
			},
		);

		it.each([
			{ name: "autoHighlight after typing", autoHighlight: true, defaultValue: "a" },
			{
				name: 'autoHighlight="always" on open',
				autoHighlight: "always" as const,
				defaultValue: "ap",
			},
		])("accepts the first async result with $name", async ({ autoHighlight, defaultValue }) => {
			const rootProps = { open: true, defaultValue, autoHighlight, filter: null };
			const view = await render(AutocompleteTree, tree(rootProps, ["Apple", "Avocado", "Apricot"]));
			const input = page.getByRole("combobox");
			await userEvent.click(input);
			if (defaultValue === "a") {
				await userEvent.keyboard("p");
			}
			await expect.element(input).toHaveValue("ap");
			await expect
				.element(page.getByRole("option", { name: "Apple" }))
				.toHaveAttribute("data-highlighted");

			await view.rerender(tree(rootProps, ["Apricot", "Apple"]));

			await expect
				.element(page.getByRole("option", { name: "Apricot" }))
				.toHaveAttribute("data-highlighted");
			await userEvent.keyboard("{Enter}");
			await expect.element(input).toHaveValue("Apricot");
		});

		it("resets a keyboard highlight when typing restarts autoHighlight under the same trimmed query", async () => {
			const rootProps = { open: true, autoHighlight: true, filter: null };
			const view = await render(AutocompleteTree, tree(rootProps, ["Apple", "Apricot"]));
			const input = page.getByRole("combobox");
			await userEvent.type(input, "ap");
			await userEvent.keyboard("{ArrowDown}{ArrowUp}");
			const apple = page.getByRole("option", { name: "Apple" });
			await expect.element(apple).toHaveAttribute("data-highlighted");

			// The input edit resets to the first match before fresh results arrive.
			await userEvent.keyboard(" ");
			await expect.element(input).toHaveValue("ap ");
			await expect.element(apple).toHaveAttribute("data-highlighted");

			await view.rerender(tree(rootProps, ["Apricot", "Apple"]));
			await expect
				.element(page.getByRole("option", { name: "Apricot" }))
				.toHaveAttribute("data-highlighted");
		});

		it.each([
			{ name: "keeps the item under the same query", query: "ap", expected: "Apple" },
			{ name: "keeps the index under a new query", query: "a", expected: "Apricot" },
		])("$name when refreshed results reorder the matches", async ({ query, expected }) => {
			const props = (value: string, items: string[]) =>
				tree({ open: true, mode: "inline", autoHighlight: true, value }, items);
			const view = await render(AutocompleteTree, props("ap", ["Apple", "Apricot"]));
			await userEvent.click(page.getByRole("combobox"));
			await userEvent.keyboard("{ArrowDown}");
			await expect
				.element(page.getByRole("option", { name: "Apple" }))
				.toHaveAttribute("data-highlighted");

			await view.rerender(props(query, ["Apricot", "Apple"]));

			await expect
				.element(page.getByRole("option", { name: expected }))
				.toHaveAttribute("data-highlighted");
		});
	});
});
