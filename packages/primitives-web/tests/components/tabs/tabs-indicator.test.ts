// Tabs.Indicator: its position and size from the active tab as tabs, layout and transforms change,
// and rendering before hydration.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { TabsIndicatorState } from "#lib/components/tabs/tabs-types.js";

import { nextFrame } from "../../kit/kit-frames.js";
import IndicatorFixture, { type IndicatorTab } from "./fixtures/tabs-indicator-layout.svelte";

function getCssDimensions(element: HTMLElement) {
	const css = getComputedStyle(element);
	let width = Number.parseFloat(css.width) || 0;
	let height = Number.parseFloat(css.height) || 0;
	if (Math.round(width) !== element.offsetWidth || Math.round(height) !== element.offsetHeight) {
		width = element.offsetWidth;
		height = element.offsetHeight;
	}
	return { width, height };
}

function expectSize(actual: string, expected: number) {
	const actualNumber = Number.parseFloat(actual);
	expect(Math.abs(actualNumber - expected)).toBeLessThanOrEqual(0.01);
}

function expectBubblePositionVariables(
	bubble: HTMLElement,
	tabList: HTMLElement,
	activeTab: HTMLElement,
) {
	const tabRect = activeTab.getBoundingClientRect();
	const tabListRect = tabList.getBoundingClientRect();
	const { width: tabWidth, height: tabHeight } = getCssDimensions(activeTab);
	const { width: tabListWidth, height: tabListHeight } = getCssDimensions(tabList);
	const scaleX = tabListWidth > 0 ? tabListRect.width / tabListWidth : 1;
	const scaleY = tabListHeight > 0 ? tabListRect.height / tabListHeight : 1;

	const relativeLeft =
		(tabRect.left - tabListRect.left) / scaleX + tabList.scrollLeft - tabList.clientLeft;
	const relativeTop =
		(tabRect.top - tabListRect.top) / scaleY + tabList.scrollTop - tabList.clientTop;
	const relativeRight = tabList.scrollWidth - relativeLeft - tabWidth;
	const relativeBottom = tabList.scrollHeight - relativeTop - tabHeight;

	const style = window.getComputedStyle(bubble);
	expectSize(style.getPropertyValue("--active-tab-left"), relativeLeft);
	expectSize(style.getPropertyValue("--active-tab-right"), relativeRight);
	expectSize(style.getPropertyValue("--active-tab-top"), relativeTop);
	expectSize(style.getPropertyValue("--active-tab-bottom"), relativeBottom);
	expectSize(style.getPropertyValue("--active-tab-width"), tabWidth);
	expectSize(style.getPropertyValue("--active-tab-height"), tabHeight);
}

// Styles that turn the indicator into a box laid over the active tab using the CSS variables it
// exposes, as consumers position it.
const STYLED_INDICATOR_CSS = `
	[data-testid="bubble"] {
		position: absolute;
		top: 0;
		left: 0;
		width: var(--active-tab-width);
		height: var(--active-tab-height);
		transform: translate(var(--active-tab-left), var(--active-tab-top));
	}
`;

const threeTabs = (style?: string, third?: string): IndicatorTab[] => [
	{ value: 1, style, text: "One" },
	{ value: 2, style, text: "Two" },
	{ value: 3, style: third ?? style, text: "Three" },
];

describe("<Tabs.Indicator />", () => {
	it("exposes null active tab state when the selected value has no matching tab", async () => {
		const indicatorStates: TabsIndicatorState[] = [];
		await render(IndicatorFixture, {
			value: "missing",
			tabs: [{ value: "one", text: "One" }],
			indicators: [{ "data-testid": "bubble" }],
			probe: (state: TabsIndicatorState) => {
				indicatorStates.push(state);
			},
		});

		await vi.waitFor(() => {
			expect(indicatorStates.length).toBeGreaterThan(0);
		});

		const state = indicatorStates.at(-1)!;
		expect(state.activeTabPosition).toBe(null);
		expect(state.activeTabSize).toBe(null);
		expect(page.getByTestId("bubble").element() as HTMLElement).toHaveAttribute("hidden");
	});

	describe("rendering", () => {
		it("should not render when no tab is active", async () => {
			await render(IndicatorFixture, { value: null });

			expect(page.getByTestId("bubble").query()).toBe(null);
		});

		// Activates the last tab on purpose: its offset is non-zero, so if the rect-based path were
		// (wrongly) used under rotation the indicator would land visibly off.
		function renderTransformedTabs(
			wrapperStyle: string,
			listStyle = "display: flex; position: relative",
		) {
			return render(IndicatorFixture, {
				value: 3,
				css: STYLED_INDICATOR_CSS,
				wrapperStyle,
				listProps: { style: listStyle },
				tabs: threeTabs("width: 80px; height: 32px"),
			});
		}

		function waitForEdgesToMatch(
			edge: "left" | "top" | "right" | "bottom",
			bubble: HTMLElement,
			activeTab: HTMLElement,
		) {
			return vi.waitFor(() => {
				const bubbleRect = bubble.getBoundingClientRect();
				const tabRect = activeTab.getBoundingClientRect();
				expect(Math.abs(bubbleRect[edge] - tabRect[edge])).toBeLessThanOrEqual(1);
			});
		}

		// The indicator and the active tab share the ancestor transform, so when the indicator is
		// positioned correctly their on-screen rects coincide, whatever the transform.
		async function expectBubbleToOverlapActiveTab(bubble: HTMLElement, activeTab: HTMLElement) {
			await waitForEdgesToMatch("left", bubble, activeTab);
			await waitForEdgesToMatch("top", bubble, activeTab);
			await waitForEdgesToMatch("right", bubble, activeTab);
			await waitForEdgesToMatch("bottom", bubble, activeTab);
		}

		it("should set CSS variables corresponding to the active tab", async () => {
			await render(IndicatorFixture, { value: 2, tabs: threeTabs() });

			const bubble = page.getByTestId("bubble").element() as HTMLElement;
			const activeTab = (page.getByRole("tab").elements() as HTMLElement[])[1]!;
			const tabList = page.getByRole("tablist").element() as HTMLElement;

			await vi.waitFor(() => {
				expectBubblePositionVariables(bubble, tabList, activeTab);
			});
		});

		it("should update the position and movement variables when the active tab changes", async () => {
			const screen = await render(IndicatorFixture, { value: 2, tabs: threeTabs() });

			await screen.rerender({ value: 3 });

			const bubble = page.getByTestId("bubble").element() as HTMLElement;
			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			const tabList = page.getByRole("tablist").element() as HTMLElement;

			expectBubblePositionVariables(bubble, tabList, tabs[2]!);

			await screen.rerender({ value: 1 });
			await vi.waitFor(() => {
				expectBubblePositionVariables(bubble, tabList, tabs[0]!);
			});
		});

		it("should update the position variables when the tab list is resized", async () => {
			const screen = await render(IndicatorFixture, {
				value: 1,
				rootProps: { style: "width: 400px" },
				listProps: { style: "display: flex" },
				tabs: [
					{ value: 1, style: "flex: 1 1 auto", text: "One" },
					{ value: 2, style: "flex: 1 1 auto", text: "Two" },
				],
			});

			const bubble = page.getByTestId("bubble").element() as HTMLElement;
			const activeTab = (page.getByRole("tab").elements() as HTMLElement[])[0]!;
			const tabList = page.getByRole("tablist").element() as HTMLElement;

			expectBubblePositionVariables(bubble, tabList, activeTab);

			await screen.rerender({ rootProps: { style: "width: 800px" } });

			await vi.waitFor(() => {
				expectBubblePositionVariables(bubble, tabList, activeTab);
			});
		});

		it("should account for scroll and border when the tab list is transformed", async () => {
			await render(IndicatorFixture, {
				value: 3,
				wrapperStyle: "transform: scale(1.5)",
				listProps: {
					"data-testid": "tab-list",
					style:
						"width: 240px; display: flex; gap: 8px; overflow-x: auto; border: 6px solid black; padding: 4px",
				},
				tabs: [1, 2, 3, 4, 5].map((value) => ({
					value,
					style: "flex: 0 0 120px",
					text: `${value}`,
				})),
			});

			const bubble = page.getByTestId("bubble").element() as HTMLElement;
			const tabList = page.getByTestId("tab-list").element() as HTMLElement;
			const activeTab = (page.getByRole("tab").elements() as HTMLElement[])[2]!;

			tabList.scrollLeft = 80;

			await vi.waitFor(() => {
				expectBubblePositionVariables(bubble, tabList, activeTab);
			});
		});

		it("accounts for a scrolled container between the tab list and the active tab", async () => {
			await render(IndicatorFixture, {
				value: 3,
				css: STYLED_INDICATOR_CSS,
				listProps: { style: "display: flex; position: relative" },
				// 240px of tabs inside a 200px viewport, so the container scrolls by 40px.
				scroller: "display: flex; width: 200px; overflow-x: auto",
				tabs: threeTabs("width: 80px; height: 32px; flex-shrink: 0"),
			});

			const scroller = page.getByTestId("scroller").element() as HTMLElement;
			const bubble = page.getByTestId("bubble").element() as HTMLElement;
			const activeTab = (page.getByRole("tab").elements() as HTMLElement[])[2]!;

			scroller.scrollLeft = 40;
			// Scrolling on its own doesn't notify the indicator (only tab resizes do), so nudge the
			// active tab to flush the scrolled position through a recomputation.
			activeTab.style.width = "84px";

			await expectBubbleToOverlapActiveTab(bubble, activeTab);
		});

		it.each([
			["a 2D rotation", "transform: rotate(40deg)"],
			["a size-preserving flip", "transform: scaleX(-1)"],
			["the rotate longhand", "rotate: 40deg"],
			["a flipping scale longhand", "scale: -1 1"],
			["a 3D rotation", "transform: perspective(600px) rotateY(35deg)"],
		])("overlays the active tab when an ancestor has %s", async (_name, wrapperStyle) => {
			await renderTransformedTabs(wrapperStyle);

			const bubble = page.getByTestId("bubble").element() as HTMLElement;
			const activeTab = (page.getByRole("tab").elements() as HTMLElement[])[2]!;

			await expectBubbleToOverlapActiveTab(bubble, activeTab);
			expect(bubble).not.toHaveAttribute("hidden");
		});

		it("sets transformed offsets relative to the tab list when the list is not the offset parent", async () => {
			await renderTransformedTabs(
				"position: relative; transform: rotate(40deg)",
				"display: flex; margin-left: 40px",
			);

			const bubble = page.getByTestId("bubble").element() as HTMLElement;

			await vi.waitFor(() => {
				expectSize(window.getComputedStyle(bubble).getPropertyValue("--active-tab-left"), 160);
			});
			await vi.waitFor(() => {
				expectSize(window.getComputedStyle(bubble).getPropertyValue("--active-tab-top"), 0);
			});
		});

		it.each([
			["has its own transform translation", "transform: translateX(12px) translateY(4px)"],
			["uses the translate longhand", "translate: 12px 4px"],
			// 50% of 80px = 40px across, 25% of 32px = 8px down.
			["uses percentages in the translate longhand", "translate: 50% 25%"],
		])("follows the active tab when it %s", async (_name, transform) => {
			await render(IndicatorFixture, {
				value: 3,
				css: STYLED_INDICATOR_CSS,
				listProps: { style: "display: flex; position: relative" },
				tabs: threeTabs("width: 80px; height: 32px", `width: 80px; height: 32px; ${transform}`),
			});

			const bubble = page.getByTestId("bubble").element() as HTMLElement;
			const activeTab = (page.getByRole("tab").elements() as HTMLElement[])[2]!;

			await expectBubbleToOverlapActiveTab(bubble, activeTab);
		});

		const fixedTabs = (first = "width: 100px; flex-shrink: 0"): IndicatorTab[] => [
			{ value: 1, style: first, testid: "first-tab", text: "One" },
			{ value: 2, style: "width: 100px; flex-shrink: 0", text: "Two" },
			{ value: 3, style: "width: 100px; flex-shrink: 0", text: "Three" },
		];
		const fixedList = {
			"data-testid": "tab-list",
			style: "width: 300px; display: flex; overflow: hidden",
		};

		it("updates position when a different tab resizes", async () => {
			await render(IndicatorFixture, { value: 2, listProps: fixedList, tabs: fixedTabs() });

			const bubble = page.getByTestId("bubble").element() as HTMLElement;
			const tabList = page.getByTestId("tab-list").element() as HTMLElement;
			const activeTab = (page.getByRole("tab").elements() as HTMLElement[])[1]!;

			await vi.waitFor(() => {
				expectBubblePositionVariables(bubble, tabList, activeTab);
			});

			page
				.getByTestId("first-tab")
				.element()
				.setAttribute("style", "width: 140px; flex-shrink: 0;");

			await vi.waitFor(() => {
				expectBubblePositionVariables(bubble, tabList, activeTab);
			});
		});

		it("keeps observing a tab whose rendered element type changes", async () => {
			const tabs = (asAnchor: boolean): IndicatorTab[] => [
				{ ...fixedTabs()[0]!, anchor: asAnchor },
				fixedTabs()[1]!,
			];
			const screen = await render(IndicatorFixture, {
				value: 2,
				listProps: fixedList,
				tabs: tabs(false),
			});

			const bubble = page.getByTestId("bubble").element() as HTMLElement;
			const tabList = page.getByTestId("tab-list").element() as HTMLElement;
			const activeTab = (page.getByRole("tab").elements() as HTMLElement[])[1]!;

			await vi.waitFor(() => {
				expectBubblePositionVariables(bubble, tabList, activeTab);
			});

			await screen.rerender({ tabs: tabs(true) });

			const swappedTab = page.getByTestId("first-tab").element() as HTMLElement;
			expect(swappedTab.tagName).toBe("A");

			// Drain the resize entries the swap itself produces, so the assertion below can only be
			// satisfied by the observer having followed the tab to its new element.
			await nextFrame();
			await nextFrame();

			swappedTab.setAttribute("style", "width: 160px; flex-shrink: 0;");

			await vi.waitFor(() => {
				expectBubblePositionVariables(bubble, tabList, activeTab);
			});
		});

		it("falls back to offset positions when the tab list is scaled to zero", async () => {
			await render(IndicatorFixture, {
				value: 2,
				wrapperStyle: "transform: scale(0)",
				listProps: {
					"data-testid": "tab-list",
					style: "position: relative; width: 300px; display: flex; overflow: hidden",
				},
				tabs: fixedTabs().slice(0, 2),
			});

			const bubble = page.getByTestId("bubble").element() as HTMLElement;
			const activeTab = (page.getByRole("tab").elements() as HTMLElement[])[1]!;

			// The collapsed bounding rects can't be divided by, so the indicator uses the
			// untransformed offsets instead of producing `NaN` positions.
			await vi.waitFor(() => {
				expectSize(
					window.getComputedStyle(bubble).getPropertyValue("--active-tab-left"),
					activeTab.offsetLeft,
				);
			});

			const style = window.getComputedStyle(bubble);
			expectSize(style.getPropertyValue("--active-tab-top"), activeTab.offsetTop);
			expectSize(style.getPropertyValue("--active-tab-width"), 100);
			expect(bubble).not.toHaveAttribute("hidden");
		});

		it("updates position when a new tab is inserted and then resized", async () => {
			const tabs = (insertedTabWidth: number | null): IndicatorTab[] => [
				...(insertedTabWidth == null
					? []
					: [
							{
								value: 0,
								style: `width: ${insertedTabWidth}px; flex-shrink: 0`,
								testid: "inserted-tab",
								text: "Inserted",
							},
						]),
				{ value: 1, style: "width: 100px; flex-shrink: 0", text: "One" },
				{ value: 2, style: "width: 100px; flex-shrink: 0", text: "Two" },
				{ value: 3, style: "width: 100px; flex-shrink: 0", text: "Three" },
			];
			const screen = await render(IndicatorFixture, {
				value: 2,
				listProps: {
					"data-testid": "tab-list",
					style: "width: 320px; display: flex; overflow: hidden",
				},
				tabs: tabs(null),
			});

			const bubble = page.getByTestId("bubble").element() as HTMLElement;
			const tabList = page.getByTestId("tab-list").element() as HTMLElement;

			await vi.waitFor(() => {
				expectBubblePositionVariables(
					bubble,
					tabList,
					page.getByRole("tab", { selected: true }).element() as HTMLElement,
				);
			});

			await screen.rerender({ tabs: tabs(60) });

			const insertedTab = page.getByTestId("inserted-tab").element() as HTMLElement;

			await vi.waitFor(() => {
				expectBubblePositionVariables(
					bubble,
					tabList,
					page.getByRole("tab", { selected: true }).element() as HTMLElement,
				);
			});

			insertedTab.setAttribute("style", "width: 120px; flex-shrink: 0;");

			await vi.waitFor(() => {
				expectBubblePositionVariables(
					bubble,
					tabList,
					page.getByRole("tab", { selected: true }).element() as HTMLElement,
				);
			});
		});

		it("updates all indicators when a different tab resizes", async () => {
			await render(IndicatorFixture, {
				value: 2,
				listProps: fixedList,
				tabs: fixedTabs(),
				indicators: [{ "data-testid": "bubble-1" }, { "data-testid": "bubble-2" }],
			});

			const bubble1 = page.getByTestId("bubble-1").element() as HTMLElement;
			const bubble2 = page.getByTestId("bubble-2").element() as HTMLElement;
			const tabList = page.getByTestId("tab-list").element() as HTMLElement;
			const activeTab = (page.getByRole("tab").elements() as HTMLElement[])[1]!;

			await vi.waitFor(() => {
				expectBubblePositionVariables(bubble1, tabList, activeTab);
			});
			await vi.waitFor(() => {
				expectBubblePositionVariables(bubble2, tabList, activeTab);
			});

			page
				.getByTestId("first-tab")
				.element()
				.setAttribute("style", "width: 140px; flex-shrink: 0;");

			await vi.waitFor(() => {
				expectBubblePositionVariables(bubble1, tabList, activeTab);
			});
			await vi.waitFor(() => {
				expectBubblePositionVariables(bubble2, tabList, activeTab);
			});
		});

		it("perf: single tab resize does not fan out excessive indicator rerenders", async () => {
			const renderIndicatorSpy = vi.fn();
			await render(IndicatorFixture, {
				value: 50,
				listProps: {
					"data-testid": "tab-list",
					style: "width: 1200px; display: flex; overflow: hidden",
				},
				tabs: Array.from({ length: 100 }, (_, i) => ({
					value: i + 1,
					style: "width: 120px; flex-shrink: 0",
					testid: `tab-${i + 1}`,
					text: `${i + 1}`,
				})),
				probe: renderIndicatorSpy,
			});

			const bubble = page.getByTestId("bubble").element() as HTMLElement;
			const tabList = page.getByTestId("tab-list").element() as HTMLElement;

			await vi.waitFor(() => {
				expectBubblePositionVariables(
					bubble,
					tabList,
					page.getByRole("tab", { selected: true }).element() as HTMLElement,
				);
			});

			const initialRenderCount = renderIndicatorSpy.mock.calls.length;
			page.getByTestId("tab-1").element().setAttribute("style", "width: 180px; flex-shrink: 0;");

			await vi.waitFor(() => {
				expectBubblePositionVariables(
					bubble,
					tabList,
					page.getByRole("tab", { selected: true }).element() as HTMLElement,
				);
			});

			expect(renderIndicatorSpy.mock.calls.length - initialRenderCount).toBeLessThan(5);
		});
	});
});
