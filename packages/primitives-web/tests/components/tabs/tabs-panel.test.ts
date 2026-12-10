// Tabs.Panel: its context, panels that share a value, and its open and close animations.

import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import TabsPanel from "#lib/components/tabs/tabs-panel.svelte";

import TabsFixture, { type PartSpec } from "./fixtures/tabs-demo.svelte";

const part = (value: unknown, props: Record<string, unknown> = {}, text?: string): PartSpec => ({
	key: String(value),
	props: { value, ...props },
	text,
});

describe("<Tabs.Panel />", () => {
	// `SOHEDRA_ANIMATIONS_DISABLED` is restored after each test (tests/setup.ts).

	it("throws a descriptive error when rendered outside <Tabs.Root>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(TabsPanel, { value: "1", keepMounted: true })).rejects.toThrow(
				"Sohedra: <Tabs.Panel> must be placed within <Tabs.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("panels sharing a value", () => {
		it("keeps the surviving registration when a shadowed panel unmounts", async () => {
			const panels = (shadowedMounted: boolean) => [
				{
					key: "shadowed",
					show: shadowedMounted,
					props: { value: "b", keepMounted: true, "data-testid": "shadowed" },
				},
				{ key: "owner", props: { value: "b", keepMounted: true, "data-testid": "owner" } },
			];
			const screen = await render(TabsFixture, {
				fixedValue: "a",
				tabs: [part("a", {}, "A"), part("b", {}, "B")],
				panels: panels(true),
			});

			const tabB = page.getByRole("tab").elements()[1];
			const owner = page.getByTestId("owner").element() as HTMLElement;

			// The last panel to register owns the value.
			expect(tabB).toHaveAttribute("aria-controls", owner.id);

			await screen.rerender({ panels: panels(false) });

			expect(page.getByTestId("shadowed").query()).toBe(null);
			expect(tabB).toHaveAttribute("aria-controls", owner.id);
		});
	});

	it("sets the panel index data attribute", async () => {
		await render(TabsFixture, {
			root: { defaultValue: "one" },
			tabs: [part("one")],
			panels: [part("one", { "data-testid": "panel" })],
		});

		expect(page.getByTestId("panel").element()).toHaveAttribute("data-index", "0");
	});

	describe("animations", () => {
		afterEach(() => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
		});

		it("triggers enter animation via data-starting-style when mounting", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			let transitionFinished = false;
			await render(TabsFixture, {
				css: `
					.animation-test-panel {
						transition: opacity 1ms;
					}

					.animation-test-panel[data-starting-style],
					.animation-test-panel[data-ending-style] {
						opacity: 0;
					}
				`,
				root: { defaultValue: "one" },
				tabs: [part("one", {}, "One"), part("two", {}, "Two")],
				panels: [
					part("one", {}, "Panel one"),
					part(
						"two",
						{
							class: "animation-test-panel",
							"data-testid": "panel-two",
							ontransitionend: () => {
								transitionFinished = true;
							},
						},
						"Panel two",
					),
				],
			});

			expect(page.getByTestId("panel-two").query()).toBeNull();

			await userEvent.click(page.getByRole("tab", { name: "Two" }).element());

			await vi.waitFor(() => {
				expect(transitionFinished).toBe(true);
			});

			expect(page.getByTestId("panel-two").element()).not.toBeNull();
		});

		it("applies data-ending-style before unmount", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			await render(TabsFixture, {
				css: `
					@keyframes test-anim {
						to {
							opacity: 0;
						}
					}

					.animation-test-panel[data-ending-style] {
						animation: test-anim 100ms;
					}
				`,
				root: { defaultValue: "one" },
				tabs: [part("one", {}, "One"), part("two", {}, "Two")],
				panels: [
					part("one", { class: "animation-test-panel", "data-testid": "panel-one" }, "Panel one"),
					part("two", {}, "Panel two"),
				],
			});

			expect(page.getByTestId("panel-one").element()).not.toBeNull();

			await userEvent.click(page.getByRole("tab", { name: "Two" }).element());

			await vi.waitFor(() => {
				expect(page.getByTestId("panel-one").query()).toHaveAttribute("data-ending-style");
			});

			await vi.waitFor(() => {
				expect(page.getByTestId("panel-one").query()).toBeNull();
			});
		});
	});
});
