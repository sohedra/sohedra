// Tabs.Tab: its context, rendering through other elements, activation by pointer and keys, and
// the presses that must not activate it.

import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Tabs } from "#lib/components/tabs/index.js";
import TabsTab from "#lib/components/tabs/tabs-tab.svelte";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import TabsFixture, { type PartSpec } from "./fixtures/tabs-demo.svelte";
import TabsTabRender from "./fixtures/tabs-tab-render.svelte";
import TabStateProbe from "./fixtures/tabs-tab-state-probe.svelte";

const tab = (value: unknown, props: Record<string, unknown> = {}, text?: string): PartSpec => ({
	key: String(value),
	props: { value, ...props },
	text,
});

describe("<Tabs.Tab />", () => {
	describe("prop: nativeButton", () => {
		it("renders as an anchor and toggles selection when `nativeButton` is false", async () => {
			await render(TabsFixture, {
				root: { defaultValue: "overview" },
				tabs: [
					{ ...tab("overview", {}, "Overview"), render: "anchor", href: "#overview" },
					{ ...tab("details", {}, "Details"), render: "anchor", href: "#details" },
				],
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			expect(tabs[0]!.tagName).toBe("A");
			expect(tabs[0]).toHaveAttribute("aria-selected", "true");
			expect(tabs[1]).toHaveAttribute("aria-selected", "false");

			await userEvent.click(tabs[1]!);

			expect(tabs[0]).toHaveAttribute("aria-selected", "false");
			expect(tabs[1]).toHaveAttribute("aria-selected", "true");
		});

		it("settles the tab stop on anchor tabs", async () => {
			await render(TabsFixture, {
				root: { defaultValue: "overview" },
				tabs: [
					{ ...tab("overview", {}, "Overview"), render: "anchor", href: "#overview" },
					{ ...tab("details", {}, "Details"), render: "anchor", href: "#details" },
				],
			});

			expect(
				page
					.getByRole("tab")
					.elements()
					.map((element) => element.tabIndex),
			).toEqual([0, -1]);
		});
	});

	it("throws a descriptive error when rendered outside <Tabs.List>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(TabsTab, { value: "1" })).rejects.toThrow(
				"Sohedra: <Tabs.Tab> must be placed within <Tabs.List>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("pointer interaction", () => {
		const twoTabs = (onValueChange: unknown, disabledSecond = false) => ({
			root: { defaultValue: 0, onValueChange },
			list: { activateOnFocus: true },
			tabs: [tab(0, {}, "One"), tab(1, { disabled: disabledSecond }, "Two")],
		});

		it("does not re-commit the value when the active tab is pressed", async () => {
			const handleValueChange = vi.fn();
			await render(TabsFixture, twoTabs(handleValueChange));

			const [firstTab] = page.getByRole("tab").elements() as HTMLElement[];
			await userEvent.pointer({ keys: "[MouseLeft]", target: firstTab! });

			expect(handleValueChange).not.toHaveBeenCalled();
			expect(firstTab).toHaveAttribute("aria-selected", "true");
		});

		it("does not activate a disabled tab that is pressed and focused", async () => {
			const handleValueChange = vi.fn();
			await render(TabsFixture, twoTabs(handleValueChange, true));

			const [firstTab, secondTab] = page.getByRole("tab").elements() as HTMLElement[];
			// `force`: Playwright waits for an `aria-disabled` element to become enabled before clicking.
			await userEvent.click(secondTab!, { force: true });
			// Disabled tabs stay focusable, and `activateOnFocus` must not select them.
			secondTab!.focus();
			await settle();

			expect(secondTab).toHaveFocus();
			expect(handleValueChange).not.toHaveBeenCalled();
			expect(firstTab).toHaveAttribute("aria-selected", "true");
			expect(secondTab).toHaveAttribute("aria-selected", "false");
		});

		it("does not activate a tab focused by a held secondary-button press", async () => {
			const handleValueChange = vi.fn();
			await render(TabsFixture, twoTabs(handleValueChange));

			const [, secondTab] = page.getByRole("tab").elements() as HTMLElement[];
			// The press is held: release it when the test ends, or the next test's pointer would drag.
			onTestFinished(() => userEvent.pointer({ keys: "[/MouseRight]", target: secondTab! }));
			await userEvent.pointer({ keys: "[MouseRight>]", target: secondTab! });
			secondTab!.focus();
			await settle();

			expect(handleValueChange).not.toHaveBeenCalled();
			expect(secondTab).toHaveAttribute("aria-selected", "false");
		});

		it("activates on focus again once a secondary-button press has ended", async () => {
			const handleValueChange = vi.fn();
			await render(TabsFixture, twoTabs(handleValueChange));

			const [firstTab, secondTab] = page.getByRole("tab").elements() as HTMLElement[];
			await userEvent.pointer({ keys: "[MouseRight]", target: secondTab! });

			expect(handleValueChange).not.toHaveBeenCalled();

			firstTab!.focus();
			await settle();
			await userEvent.keyboard("{ArrowRight}");

			expect(handleValueChange).toHaveBeenCalledTimes(1);
			expect(secondTab).toHaveAttribute("aria-selected", "true");
		});

		it("activates on focus again once a secondary-button press is cancelled", async () => {
			const handleValueChange = vi.fn();
			await render(TabsFixture, twoTabs(handleValueChange));

			const [firstTab, secondTab] = page.getByRole("tab").elements() as HTMLElement[];
			dispatch(secondTab!, "pointerdown", { button: 2 });
			dispatch(secondTab!, "pointercancel");

			firstTab!.focus();
			await settle();
			await userEvent.keyboard("{ArrowRight}");

			expect(handleValueChange).toHaveBeenCalledTimes(1);
			expect(secondTab).toHaveAttribute("aria-selected", "true");
		});
	});

	describe("keyboard activation", () => {
		it.each([
			["Enter", "{Enter}"],
			["Space", " "],
		])("activates the focused tab with %s when `activateOnFocus` is false", async (_label, key) => {
			await render(TabsFixture, {
				root: { defaultValue: 0 },
				tabs: [tab(0, {}, "One"), tab(1, {}, "Two")],
			});

			const [firstTab, secondTab] = page.getByRole("tab").elements() as HTMLElement[];
			firstTab!.focus();
			await settle();
			await userEvent.keyboard("{ArrowRight}");

			expect(secondTab).toHaveFocus();
			expect(secondTab).toHaveAttribute("aria-selected", "false");

			await userEvent.keyboard(key);

			expect(secondTab).toHaveAttribute("aria-selected", "true");
			expect(firstTab).toHaveAttribute("aria-selected", "false");
		});
	});

	describe("state", () => {
		it("exposes tab activation direction through the render snippet", async () => {
			const tabRenderMock = vi.fn();
			const screen = await render(TabStateProbe, { value: 0, onState: tabRenderMock });

			tabRenderMock.mockClear();

			await screen.rerender({ value: 1 });

			expect(
				tabRenderMock.mock.calls.some(
					([state]) =>
						state.value === 1 && state.active === true && state.tabActivationDirection === "right",
				),
			).toBe(true);
		});
	});

	it("is exported as Tabs.Tab", () => {
		expect(Tabs.Tab).toBe(TabsTab);
	});

	describe("prop: render", () => {
		it("labels the panel with the id of its render element", async () => {
			await render(TabsTabRender, { id: "custom" });

			await expect.element(page.getByRole("tab")).toHaveAttribute("id", "custom");
			await expect.element(page.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "custom");
		});

		it("doesn't reference a missing id when the render element removes it", async () => {
			await render(TabsTabRender, { removeId: true });

			await expect.element(page.getByRole("tab")).not.toHaveAttribute("id");
			await expect.element(page.getByRole("tabpanel")).not.toHaveAttribute("aria-labelledby");
		});
	});
});
