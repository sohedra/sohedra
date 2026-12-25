// Tabs.List: its attributes, the arrow keys with and without looping, where the tab stop goes
// when tabs are removed, and the scroll that shows the selected tab.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import TabsFixture, { type PartSpec, parts } from "./fixtures/tabs-demo.svelte";

const tab = (value: unknown, props: Record<string, unknown> = {}, text?: string): PartSpec => ({
	key: String(value),
	props: { value, ...props },
	text,
});

describe("<Tabs.List />", () => {
	describe("accessibility attributes", () => {
		it("sets the aria-selected attribute on the active tab", async () => {
			await render(TabsFixture, {
				root: { defaultValue: 1 },
				tabs: [tab(1, {}, "Tab 1"), tab(2, {}, "Tab 2"), tab(3, {}, "Tab 3")],
			});

			const tab1 = page.getByText("Tab 1", { exact: true }).element() as HTMLElement;
			const tab2 = page.getByText("Tab 2", { exact: true }).element() as HTMLElement;
			const tab3 = page.getByText("Tab 3", { exact: true }).element() as HTMLElement;

			expect(tab1).toHaveAttribute("aria-selected", "true");
			expect(tab2).toHaveAttribute("aria-selected", "false");
			expect(tab3).toHaveAttribute("aria-selected", "false");

			tab2.click();
			await settle();

			expect(tab1).toHaveAttribute("aria-selected", "false");
			expect(tab2).toHaveAttribute("aria-selected", "true");
			expect(tab3).toHaveAttribute("aria-selected", "false");

			tab3.click();
			await settle();

			expect(tab1).toHaveAttribute("aria-selected", "false");
			expect(tab2).toHaveAttribute("aria-selected", "false");
			expect(tab3).toHaveAttribute("aria-selected", "true");

			tab1.click();
			await settle();

			expect(tab1).toHaveAttribute("aria-selected", "true");
			expect(tab2).toHaveAttribute("aria-selected", "false");
			expect(tab3).toHaveAttribute("aria-selected", "false");
		});
	});

	describe("prop: loopFocus", () => {
		it("does not wrap focus past the first tab when `loopFocus` is false", async () => {
			await render(TabsFixture, {
				fixedValue: 0,
				list: { loopFocus: false },
				tabs: [tab(0), tab(1), tab(2)],
			});

			const [firstTab, , lastTab] = page.getByRole("tab").elements() as HTMLElement[];
			firstTab!.focus();
			await settle();

			dispatch(firstTab!, "keydown", { key: "ArrowLeft" });
			await settle();

			expect(firstTab).toHaveFocus();
			expect(lastTab).not.toHaveFocus();
		});

		it("does not wrap focus past the last tab when `loopFocus` is false", async () => {
			await render(TabsFixture, {
				fixedValue: 2,
				list: { loopFocus: false },
				tabs: [tab(0), tab(1), tab(2)],
			});

			const [firstTab, , lastTab] = page.getByRole("tab").elements() as HTMLElement[];
			lastTab!.focus();
			await settle();

			dispatch(lastTab!, "keydown", { key: "ArrowRight" });
			await settle();

			expect(lastTab).toHaveFocus();
			expect(firstTab).not.toHaveFocus();
		});
	});

	describe("keyboard navigation", () => {
		it("moves focus to a tab disabled with the `disabled` prop", async () => {
			await render(TabsFixture, {
				fixedValue: 0,
				tabs: [tab(0), tab(1, { disabled: true }), tab(2)],
			});

			const [firstTab, disabledTab] = page.getByRole("tab").elements() as HTMLElement[];
			firstTab!.focus();
			await settle();

			dispatch(firstTab!, "keydown", { key: "ArrowRight" });
			await settle();

			expect(disabledTab).toHaveFocus();
		});

		it("skips a natively disabled tab in a single keypress", async () => {
			await render(TabsFixture, {
				fixedValue: 0,
				tabs: [tab(0), { ...tab(1), render: "disabled-button" }, tab(2)],
			});

			const [firstTab, , lastTab] = page.getByRole("tab").elements() as HTMLElement[];
			firstTab!.focus();
			await settle();

			dispatch(firstTab!, "keydown", { key: "ArrowRight" });
			await settle();

			expect(lastTab).toHaveFocus();

			dispatch(lastTab!, "keydown", { key: "ArrowLeft" });
			await settle();

			expect(firstTab).toHaveFocus();
		});
	});

	describe("roving focus after tab removal", () => {
		it("moves the tab stop off a hidden successor when the highlighted tab is removed", async () => {
			const tabs = (showMiddleTab: boolean) => [
				tab(0, {}, "Tab 0"),
				{ ...tab(1, {}, "Tab 1"), show: showMiddleTab },
				tab(2, { hidden: true }, "Tab 2"),
				tab(3, {}, "Tab 3"),
			];
			const screen = await render(TabsFixture, {
				root: { defaultValue: 0 },
				tabs: tabs(true),
			});

			const selectedTab = page.getByText("Tab 0", { exact: true }).element() as HTMLElement;
			selectedTab.focus();
			await settle();
			dispatch(selectedTab, "keydown", { key: "ArrowRight" });
			await settle();

			await screen.rerender({ tabs: tabs(false) });

			const all = page.getByRole("tab", { includeHidden: true }).elements() as HTMLElement[];
			expect(all.map((element) => element.tabIndex)).toEqual([0, -1, -1]);
		});

		it("can fall back to a tab that is focusable when disabled", async () => {
			const tabs = (showSelectedTab: boolean) => [
				tab(0, { disabled: true }, "Tab 0"),
				tab(1, {}, "Tab 1"),
				{ ...tab(2, {}, "Tab 2"), show: showSelectedTab },
			];
			const screen = await render(TabsFixture, { fixedValue: 2, tabs: tabs(true) });

			await screen.rerender({ tabs: tabs(false) });

			expect(page.getByText("Tab 0", { exact: true }).element()).toHaveAttribute("tabindex", "0");
			expect(page.getByText("Tab 1", { exact: true }).element()).toHaveAttribute("tabindex", "-1");
		});

		it("keeps the tab stop on the selected tab when focus is inside the list", async () => {
			const tabs = (showFirstTab: boolean) => [
				{ ...tab(0, {}, "Tab 0"), show: showFirstTab },
				tab(1, {}, "Tab 1"),
				tab(2, {}, "Tab 2"),
			];
			const screen = await render(TabsFixture, { fixedValue: 2, tabs: tabs(true) });

			const selectedTab = page.getByText("Tab 2", { exact: true }).element() as HTMLElement;
			selectedTab.focus();
			await settle();

			await screen.rerender({ tabs: tabs(false) });

			const [unselectedTab] = page.getByRole("tab").elements() as HTMLElement[];
			expect([unselectedTab!.tabIndex, selectedTab.tabIndex]).toEqual([-1, 0]);
		});

		it("keeps tracking a successor through subsequent removals", async () => {
			const tabs = (showFirstTab: boolean, showSelectedTab: boolean) => [
				{ ...tab(0, {}, "Tab 0"), show: showFirstTab },
				{ ...tab(1, {}, "Tab 1"), show: showSelectedTab },
				tab(2, {}, "Tab 2"),
				tab(3, {}, "Tab 3"),
			];
			const screen = await render(TabsFixture, { fixedValue: 1, tabs: tabs(true, true) });

			await screen.rerender({ tabs: tabs(true, false) });

			expect(page.getByText("Tab 2", { exact: true }).element()).toHaveAttribute("tabindex", "0");

			await screen.rerender({ tabs: tabs(false, false) });

			expect(page.getByText("Tab 2", { exact: true }).element()).toHaveAttribute("tabindex", "0");
			expect(page.getByText("Tab 3", { exact: true }).element()).toHaveAttribute("tabindex", "-1");
		});
	});

	it("scrolls to the selected tab when it mounts away from the page's edge", async () => {
		await render(TabsFixture, {
			root: { defaultValue: 2 },
			list: {
				"data-testid": "list",
				style: "display: flex; width: 100px; margin-left: 400px; overflow-x: auto",
			},
			tabs: parts([0, 1, 2, 3], { style: "flex: none; box-sizing: border-box; width: 80px" }),
		});

		await expect.poll(() => page.getByTestId("list").element().scrollLeft).toBe(140);
	});

	it("can be named via `aria-label`", async () => {
		await render(TabsFixture, {
			root: { defaultValue: 0 },
			list: { "aria-label": "string label" },
			tabs: [tab(0)],
		});

		expect(page.getByRole("tablist").element()).toHaveAccessibleName("string label");
	});

	it("can be named via `aria-labelledby`", async () => {
		await render(TabsFixture, {
			heading: { id: "label-id", text: "complex name" },
			root: { defaultValue: 0 },
			list: { "aria-labelledby": "label-id" },
			tabs: [tab(0)],
		});

		expect(page.getByRole("tablist").element()).toHaveAccessibleName("complex name");
	});
});
