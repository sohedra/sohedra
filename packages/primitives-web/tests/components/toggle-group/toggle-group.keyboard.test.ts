// ToggleGroup's roving tab stop: the arrow keys along its orientation and direction, Home and End,
// and Enter and Space pressing a toggle.

import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ToggleGroupFixture from "./fixtures/toggle-group-demo.svelte";

const three = [{ value: "one" }, { value: "two" }, { value: "three" }];

describe("ToggleGroup", () => {
	describe("prop: orientation", () => {
		it("vertical", async () => {
			await render(ToggleGroupFixture, { group: { orientation: "vertical" } });

			const group = page.getByRole("group").query();
			expect(group).toHaveAttribute("data-orientation", "vertical");
		});

		it('does not render aria-orientation on role="group"', async () => {
			await render(ToggleGroupFixture, { group: { orientation: "horizontal" } });

			const group = page.getByRole("group").query();
			expect(group).not.toHaveAttribute("aria-orientation");
		});
	});
	describe("keyboard interactions", () => {
		const arrowKeyCases: Array<{
			direction: "ltr" | "rtl";
			orientation: Orientation;
			nextKey: string;
			prevKey: string;
			ignoredNextKey: string;
			ignoredPrevKey: string;
		}> = [
			{
				direction: "ltr",
				orientation: "horizontal",
				nextKey: "ArrowRight",
				prevKey: "ArrowLeft",
				ignoredNextKey: "ArrowDown",
				ignoredPrevKey: "ArrowUp",
			},
			{
				direction: "ltr",
				orientation: "vertical",
				nextKey: "ArrowDown",
				prevKey: "ArrowUp",
				ignoredNextKey: "ArrowRight",
				ignoredPrevKey: "ArrowLeft",
			},
			{
				direction: "rtl",
				orientation: "horizontal",
				nextKey: "ArrowLeft",
				prevKey: "ArrowRight",
				ignoredNextKey: "ArrowDown",
				ignoredPrevKey: "ArrowUp",
			},
			{
				direction: "rtl",
				orientation: "vertical",
				nextKey: "ArrowDown",
				prevKey: "ArrowUp",
				ignoredNextKey: "ArrowLeft",
				ignoredPrevKey: "ArrowRight",
			},
		];

		it.each(arrowKeyCases)(
			"$direction, orientation: $orientation moves focus with arrow keys",
			async ({ direction, orientation, nextKey, prevKey, ignoredNextKey, ignoredPrevKey }) => {
				await render(ToggleGroupFixture, {
					direction,
					group: { orientation },
					toggles: three,
				});

				const [button1, button2, button3] = page.getByRole("button").elements() as [
					HTMLElement,
					HTMLElement,
					HTMLElement,
				];

				await userEvent.keyboard("[Tab]");

				expect(button1).toHaveAttribute("tabindex", "0");
				await expect.element(button1).toHaveFocus();

				await userEvent.keyboard(`[${nextKey}]`);

				expect(button2).toHaveAttribute("tabindex", "0");
				await expect.element(button2).toHaveFocus();

				await userEvent.keyboard(`[${nextKey}]`);

				expect(button3).toHaveAttribute("tabindex", "0");
				await expect.element(button3).toHaveFocus();

				// loop to the beginning
				await userEvent.keyboard(`[${nextKey}]`);

				expect(button1).toHaveAttribute("tabindex", "0");
				await expect.element(button1).toHaveFocus();

				await userEvent.keyboard(`[${prevKey}]`);

				expect(button3).toHaveAttribute("tabindex", "0");
				await expect.element(button3).toHaveFocus();

				await userEvent.keyboard(`[${prevKey}]`);

				expect(button2).toHaveAttribute("tabindex", "0");
				await expect.element(button2).toHaveFocus();

				// keys from the other axis should not move focus
				await userEvent.keyboard(`[${ignoredNextKey}]`);

				expect(button2).toHaveAttribute("tabindex", "0");
				await expect.element(button2).toHaveFocus();

				await userEvent.keyboard(`[${ignoredPrevKey}]`);

				expect(button2).toHaveAttribute("tabindex", "0");
				await expect.element(button2).toHaveFocus();
			},
		);

		it("Home key moves focus to the first item", async () => {
			await render(ToggleGroupFixture, { toggles: three });

			const [button1, button2, button3] = page.getByRole("button").elements() as [
				HTMLElement,
				HTMLElement,
				HTMLElement,
			];

			await userEvent.keyboard("[Tab]");
			await expect.element(button1).toHaveFocus();

			await userEvent.keyboard("[ArrowRight][ArrowRight]");
			await expect.element(button3).toHaveFocus();

			await userEvent.keyboard("[Home]");
			expect(button1).toHaveAttribute("tabindex", "0");
			await expect.element(button1).toHaveFocus();

			await userEvent.keyboard("[ArrowRight]");
			await expect.element(button2).toHaveFocus();

			await userEvent.keyboard("[Home]");
			expect(button1).toHaveAttribute("tabindex", "0");
			await expect.element(button1).toHaveFocus();
		});

		it("End key moves focus to the last item", async () => {
			await render(ToggleGroupFixture, { toggles: three });

			const [button1, button2, button3] = page.getByRole("button").elements() as [
				HTMLElement,
				HTMLElement,
				HTMLElement,
			];

			await userEvent.keyboard("[Tab]");
			await expect.element(button1).toHaveFocus();

			await userEvent.keyboard("[End]");
			expect(button3).toHaveAttribute("tabindex", "0");
			await expect.element(button3).toHaveFocus();

			await userEvent.keyboard("[ArrowLeft]");
			await expect.element(button2).toHaveFocus();

			await userEvent.keyboard("[End]");
			expect(button3).toHaveAttribute("tabindex", "0");
			await expect.element(button3).toHaveFocus();
		});

		it("Tab still reaches the group once the toggle that had focus is disabled", async () => {
			const screen = await render(ToggleGroupFixture, { toggles: three });
			const [button1, button2] = page.getByRole("button").elements() as HTMLElement[];
			await userEvent.keyboard("[Tab]");
			await userEvent.keyboard("[ArrowRight]");
			await expect.element(button2!).toHaveFocus();
			button2!.blur();
			await screen.rerender({
				toggles: three.map((toggle, index) => ({ ...toggle, disabled: index === 1 })),
			});
			await expect.element(button1!).toHaveAttribute("tabindex", "0");
		});

		it.each([{ key: "Enter" }, { key: "Space" }])(
			"key: $key toggles the pressed state",
			async ({ key }) => {
				await render(ToggleGroupFixture);

				const [button1] = page.getByRole("button").elements() as [HTMLElement];

				expect(button1).toHaveAttribute("aria-pressed", "false");

				button1.focus();
				await expect.element(button1).toHaveFocus();

				await userEvent.keyboard(`[${key}]`);

				expect(button1).toHaveAttribute("aria-pressed", "true");

				await userEvent.keyboard(`[${key}]`);

				expect(button1).toHaveAttribute("aria-pressed", "false");
			},
		);
	});
});
