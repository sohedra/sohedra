// Toolbar.Root: its role, its context, the arrow keys along its orientation and direction with and
// without wrapping, the tab stop an item focused as it mounts keeps, a disabled toolbar, and the
// items navigation skips.

import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Toolbar } from "#lib/components/toolbar/index.js";

import { nextFrame } from "../../kit/kit-frames.js";
import ToolbarFixture, { type ToolbarItemSpec } from "./fixtures/toolbar-demo.svelte";
import ToolbarFocusedOnMount from "./fixtures/toolbar-focused-on-mount.svelte";
import OptionalConsumers from "./fixtures/toolbar-optional-consumers.svelte";

const link = (): ToolbarItemSpec => ({
	kind: "link",
	props: { href: "https://example.com" },
	text: "Link",
});

describe("Toolbar.Root", () => {
	describe("ARIA attributes", () => {
		it('has role="toolbar"', async () => {
			const screen = await render(Toolbar.Root);

			expect(screen.container.firstElementChild as HTMLElement).toHaveAttribute("role", "toolbar");
		});
	});

	describe("context", () => {
		it("allows optional consumers both outside and inside a toolbar", async () => {
			await render(OptionalConsumers);

			expect(page.getByText("outside", { exact: true }).element()).toBeVisible();
			expect(page.getByText("vertical", { exact: true }).element()).toBeVisible();
		});
	});

	describe("keyboard navigation", () => {
		it.each<{
			direction: "ltr" | "rtl";
			orientation: Orientation;
			nextKey: string;
			prevKey: string;
		}>([
			{ direction: "ltr", orientation: "horizontal", nextKey: "ArrowRight", prevKey: "ArrowLeft" },
			{ direction: "ltr", orientation: "vertical", nextKey: "ArrowDown", prevKey: "ArrowUp" },
			{ direction: "rtl", orientation: "horizontal", nextKey: "ArrowLeft", prevKey: "ArrowRight" },
			{ direction: "rtl", orientation: "vertical", nextKey: "ArrowDown", prevKey: "ArrowUp" },
		])(
			"$direction, orientation: $orientation",
			async ({ direction, orientation, nextKey, prevKey }) => {
				await render(ToolbarFixture, {
					direction,
					root: { dir: direction, orientation },
					items: [
						{ kind: "button" },
						link(),
						{ kind: "group", items: [{ kind: "button" }, { kind: "button" }] },
						{ kind: "input", props: { defaultValue: "" } },
					],
				});
				const [button1, groupedButton1, groupedButton2] = page.getByRole("button").elements() as [
					HTMLElement,
					HTMLElement,
					HTMLElement,
				];
				const linkElement = page.getByText("Link", { exact: true }).element();
				const input = page.getByRole("textbox").element();

				await userEvent.keyboard("[Tab]");
				await expect.element(button1).toHaveFocus();

				await userEvent.keyboard(`[${nextKey}]`);
				await expect.element(linkElement).toHaveFocus();

				await userEvent.keyboard(`[${nextKey}]`);
				await expect.element(groupedButton1).toHaveFocus();

				await userEvent.keyboard(`[${nextKey}]`);
				await expect.element(groupedButton2).toHaveFocus();

				await userEvent.keyboard(`[${nextKey}]`);
				await expect.element(input).toHaveFocus();

				// loop to the beginning
				await userEvent.keyboard(`[${nextKey}]`);
				await expect.element(button1).toHaveFocus();

				await userEvent.keyboard(`[${prevKey}]`);
				await expect.element(input).toHaveFocus();

				await userEvent.keyboard(`[${prevKey}]`);
				await expect.element(groupedButton2).toHaveFocus();
			},
		);

		it("does not wrap focus when loopFocus is false", async () => {
			await render(ToolbarFixture, {
				root: { loopFocus: false },
				items: [
					{ kind: "button", props: { "data-testid": "first" } },
					{ kind: "button", props: { "data-testid": "last" } },
				],
			});
			const first = page.getByTestId("first").element();
			const last = page.getByTestId("last").element();

			await userEvent.keyboard("[Tab]");
			await expect.element(first).toHaveFocus();

			await userEvent.keyboard("[ArrowLeft]");
			await expect.element(first).toHaveFocus();

			await userEvent.keyboard("[ArrowRight]");
			await expect.element(last).toHaveFocus();

			await userEvent.keyboard("[ArrowRight]");
			await expect.element(last).toHaveFocus();
		});
	});

	describe("the tab stop", () => {
		const button = (name: string) => page.getByRole("button", { name, exact: true });

		it.each([{ focus: "effect" as const }, { focus: "autofocus" as const }])(
			"stays on an item focused as it mounts ($focus)",
			async ({ focus }) => {
				await render(ToolbarFocusedOnMount, { focus });

				await expect.element(button("Second")).toHaveFocus();
				await expect.element(button("Second")).toHaveAttribute("tabindex", "0");
				// WebKit can apply the native `autofocus` a frame later, taking focus back from Before.
				await nextFrame();

				(button("Before").element() as HTMLElement).focus();
				await userEvent.keyboard("[Tab]");
				await expect.element(button("Second")).toHaveFocus();
			},
		);

		it("moves to an item that mounts later with autofocus", async () => {
			const screen = await render(ToolbarFocusedOnMount, { showSecond: false });
			await expect.element(button("First")).toHaveAttribute("tabindex", "0");

			await screen.rerender({ showSecond: true });

			await expect.element(button("Second")).toHaveFocus();
			await expect.element(button("Second")).toHaveAttribute("tabindex", "0");
			await expect.element(button("First")).toHaveAttribute("tabindex", "-1");

			(button("Before").element() as HTMLElement).focus();
			await userEvent.keyboard("[Tab]");
			await expect.element(button("Second")).toHaveFocus();
		});
	});

	describe("prop: disabled", () => {
		it("disables all toolbar items except links", async () => {
			await render(ToolbarFixture, {
				root: { disabled: true },
				items: [
					{ kind: "button" },
					link(),
					{ kind: "input", props: { defaultValue: "" } },
					{
						kind: "group",
						items: [{ kind: "button" }, link(), { kind: "input", props: { defaultValue: "" } }],
					},
				],
			});

			[...page.getByRole("button").elements(), ...page.getByRole("textbox").elements()].forEach(
				(toolbarItem) => {
					expect(toolbarItem).toHaveAttribute("aria-disabled", "true");
					expect(toolbarItem).toHaveAttribute("data-disabled");
				},
			);

			expect(page.getByRole("group").element()).toHaveAttribute("data-disabled");

			page
				.getByText("Link", { exact: true })
				.elements()
				.forEach((linkElement) => {
					expect(linkElement).not.toHaveAttribute("data-disabled");
					expect(linkElement).not.toHaveAttribute("aria-disabled");
				});
		});
	});

	describe("prop: focusableWhenDisabled", () => {
		function expectFocusedWhenDisabled(element: Element) {
			expect(element).toHaveAttribute("data-disabled");
			expect(element).toHaveAttribute("aria-disabled", "true");
			expect(element).toHaveFocus();
		}

		it("toolbar items can be focused when disabled by default", async () => {
			await render(ToolbarFixture, {
				items: [
					{ kind: "button", props: { disabled: true } },
					{
						kind: "group",
						items: [
							{ kind: "button", props: { disabled: true } },
							{ kind: "button", props: { disabled: true } },
						],
					},
					{ kind: "input", props: { defaultValue: "", disabled: true } },
				],
			});

			const input = page.getByRole("textbox").element();
			const buttons = page.getByRole("button").elements();
			[input, ...buttons].forEach((item) => {
				expect(item).not.toHaveAttribute("disabled");
			});

			const [button1, groupedButton1, groupedButton2] = buttons as [
				HTMLElement,
				HTMLElement,
				HTMLElement,
			];

			await userEvent.keyboard("[Tab]");
			await expect.element(button1).toHaveFocus();

			await userEvent.keyboard("[ArrowRight]");
			expectFocusedWhenDisabled(groupedButton1);

			await userEvent.keyboard("[ArrowRight]");
			expectFocusedWhenDisabled(groupedButton2);

			await userEvent.keyboard("[ArrowRight]");
			expectFocusedWhenDisabled(input);

			// loop to the beginning
			await userEvent.keyboard("[ArrowRight]");
			expect(button1).toHaveAttribute("tabindex", "0");

			await userEvent.keyboard("[ArrowLeft]");
			expectFocusedWhenDisabled(input);

			await userEvent.keyboard("[ArrowLeft]");
			expectFocusedWhenDisabled(groupedButton2);
		});

		it("toolbar items can individually disable focusableWhenDisabled", async () => {
			await render(ToolbarFixture, {
				items: [
					{ kind: "button", props: { disabled: true } },
					{
						kind: "group",
						items: [
							{ kind: "button", props: { disabled: true } },
							{ kind: "button", props: { disabled: true, focusableWhenDisabled: false } },
						],
					},
					{ kind: "input", props: { defaultValue: "", disabled: true } },
				],
			});

			const input = page.getByRole("textbox").element();
			const buttons = page.getByRole("button").elements();
			const focusableWhenDisabledButtons = buttons.filter(
				(button) => button.getAttribute("data-focusable") != null,
			);
			[input, ...focusableWhenDisabledButtons].forEach((item) => {
				expect(item).not.toHaveAttribute("disabled");
			});

			const [button1, groupedButton1, groupedButton2] = buttons as [
				HTMLElement,
				HTMLElement,
				HTMLElement,
			];
			expect(groupedButton2).toHaveAttribute("disabled");

			await userEvent.keyboard("[Tab]");
			await expect.element(button1).toHaveFocus();

			await userEvent.keyboard("[ArrowRight]");
			expectFocusedWhenDisabled(groupedButton1);

			await userEvent.keyboard("[ArrowRight]");
			expectFocusedWhenDisabled(input);

			// loop to the beginning
			await userEvent.keyboard("[ArrowRight]");
			expect(button1).toHaveAttribute("tabindex", "0");

			await userEvent.keyboard("[ArrowLeft]");
			expectFocusedWhenDisabled(input);

			await userEvent.keyboard("[ArrowLeft]");
			expectFocusedWhenDisabled(groupedButton1);
		});

		it("moves the initial tab stop off a disabled, non-focusable first item", async () => {
			await render(ToolbarFixture, {
				items: [
					{ kind: "button", props: { disabled: true, focusableWhenDisabled: false } },
					{ kind: "button" },
					{ kind: "button" },
				],
			});

			const [button1, button2, button3] = page.getByRole("button").elements() as [
				HTMLElement,
				HTMLElement,
				HTMLElement,
			];
			// a natively disabled first item cannot hold the single roving tab stop
			expect(button1).toHaveAttribute("disabled");
			expect(button1).not.toHaveAttribute("tabindex", "0");
			expect(button2).toHaveAttribute("tabindex", "0");

			await userEvent.keyboard("[Tab]");
			await expect.element(button2).toHaveFocus();

			await userEvent.keyboard("[ArrowRight]");
			await expect.element(button3).toHaveFocus();

			// looping back skips the disabled first item
			await userEvent.keyboard("[ArrowRight]");
			await expect.element(button2).toHaveFocus();
		});

		it("keeps an enabled item with focusableWhenDisabled={false} navigable", async () => {
			await render(ToolbarFixture, {
				items: [
					{ kind: "button" },
					{ kind: "button", props: { focusableWhenDisabled: false } },
					{ kind: "button" },
				],
			});

			const [button1, button2, button3] = page.getByRole("button").elements() as [
				HTMLElement,
				HTMLElement,
				HTMLElement,
			];
			expect(button2).not.toHaveAttribute("disabled");

			await userEvent.keyboard("[Tab]");
			await expect.element(button1).toHaveFocus();

			await userEvent.keyboard("[ArrowRight]");
			await expect.element(button2).toHaveFocus();

			await userEvent.keyboard("[ArrowRight]");
			await expect.element(button3).toHaveFocus();
		});

		it("skips a disabled Toolbar.Input with focusableWhenDisabled={false}", async () => {
			await render(ToolbarFixture, {
				items: [
					{ kind: "button" },
					{
						kind: "input",
						props: { defaultValue: "", disabled: true, focusableWhenDisabled: false },
					},
					{ kind: "button" },
				],
			});

			const [button1, button2] = page.getByRole("button").elements() as [HTMLElement, HTMLElement];
			const input = page.getByRole("textbox").element();

			await userEvent.keyboard("[Tab]");
			await expect.element(button1).toHaveFocus();

			await userEvent.keyboard("[ArrowRight]");
			await expect.element(input).not.toHaveFocus();
			await expect.element(button2).toHaveFocus();
		});
	});
});
