// Tabs.Root in each direction and orientation: which arrow key moves the selection, and the
// activation direction it reports.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { TabsPanelState } from "#lib/components/tabs/tabs-types.js";

import { nextFrame, settle } from "../../kit/kit-frames.js";
import TabsFixture from "./fixtures/tabs-demo.svelte";
import RootInPopup from "./fixtures/tabs-in-popup.svelte";
import RootNested from "./fixtures/tabs-nested.svelte";
import RootPanelStates, { type ValueSpec } from "./fixtures/tabs-panel-states.svelte";

const specs = (values: unknown[], props?: Record<string, unknown>): ValueSpec[] =>
	values.map((value) => ({ key: String(value), value, props }));

/** A mock recording `{ value, ...state }` each time a panel renders. */
function panelRenderMock() {
	const mock = vi.fn((_state: Record<string, unknown>) => {});
	const onPanelState = (value: unknown, state: TabsPanelState) => mock({ value, ...state });
	return { mock, onPanelState };
}

function getFirstPanelRenderStateByValue(mock: ReturnType<typeof vi.fn>, value: unknown) {
	return mock.mock.calls.find(([state]) => (state as { value: unknown }).value === value)?.[0];
}

async function waitForSettledPanelTransitions() {
	await nextFrame();
	await nextFrame();
}

describe("<Tabs.Root /> activation direction", () => {
	describe("activation direction", () => {
		it.each([
			{ orientation: "horizontal", forward: "right", backward: "left" },
			{ orientation: "vertical", forward: "down", backward: "up" },
		] as const)(
			"should set the `data-activation-direction` attribute on the tabs root with orientation=$orientation",
			async ({ orientation, forward, backward }) => {
				const { mock, onPanelState } = panelRenderMock();
				await render(RootPanelStates, {
					root: { "data-testid": "root", orientation },
					tabs: specs([0, 1], orientation === "vertical" ? { style: "display: block" } : {}),
					panels: specs([0, 1]),
					onPanelState,
				});

				// clear the initial render calls from mounting the component
				mock.mockClear();

				const root = page.getByTestId("root").element() as HTMLElement;
				const [tab1, tab2] = page.getByRole("tab").elements() as HTMLElement[];

				expect(root).toHaveAttribute("data-activation-direction", "none");
				await userEvent.click(tab2!);

				expect(getFirstPanelRenderStateByValue(mock, 1)).toEqual(
					expect.objectContaining({ value: 1, tabActivationDirection: forward }),
				);
				expect(root).toHaveAttribute("data-activation-direction", forward);

				await waitForSettledPanelTransitions();
				mock.mockClear();

				await userEvent.click(tab1!);

				expect(getFirstPanelRenderStateByValue(mock, 0)).toEqual(
					expect.objectContaining({ value: 0, tabActivationDirection: backward }),
				);
				expect(root).toHaveAttribute("data-activation-direction", backward);
			},
		);

		it.each([
			{ orientation: "horizontal", forward: "right", backward: "left" },
			{ orientation: "vertical", forward: "down", backward: "up" },
		] as const)(
			"should update `data-activation-direction` on programmatic value changes with orientation=$orientation",
			async ({ orientation, forward, backward }) => {
				const { mock, onPanelState } = panelRenderMock();
				const screen = await render(RootPanelStates, {
					root: { "data-testid": "root", orientation },
					value: 0,
					tabs: specs([0, 1], orientation === "vertical" ? { style: "display: block" } : {}),
					panels: specs([0, 1]),
					onPanelState,
				});

				// clear the initial render calls from mounting the component
				mock.mockClear();

				const root = page.getByTestId("root").element() as HTMLElement;
				const tabs = page.getByRole("tab").elements() as HTMLElement[];
				expect(root).toHaveAttribute("data-activation-direction", "none");
				expect(tabs[0]).toHaveAttribute("data-activation-direction", "none");

				await screen.rerender({ value: 1 });

				expect(getFirstPanelRenderStateByValue(mock, 1)).toEqual(
					expect.objectContaining({ value: 1, tabActivationDirection: forward }),
				);
				expect(root).toHaveAttribute("data-activation-direction", forward);
				expect(tabs[1]).toHaveAttribute("data-activation-direction", forward);

				mock.mockClear();

				await screen.rerender({ value: 0 });

				expect(getFirstPanelRenderStateByValue(mock, 0)).toEqual(
					expect.objectContaining({ value: 0, tabActivationDirection: backward }),
				);
				expect(root).toHaveAttribute("data-activation-direction", backward);
				expect(tabs[0]).toHaveAttribute("data-activation-direction", backward);
			},
		);

		it("keeps activation direction none after automatic disabled fallback", async () => {
			const tabs = (disableFirst: boolean) => [
				{ text: "Tab 0", props: { disabled: disableFirst } },
				{ text: "Tab 1" },
			];
			const screen = await render(TabsFixture, {
				root: { "data-testid": "root", defaultValue: 0 },
				tabs: tabs(false),
				panels: [{ text: "Panel 0" }, { text: "Panel 1" }],
			});

			await screen.rerender({ tabs: tabs(true) });

			await vi.waitFor(() => {
				expect(page.getByRole("tab").elements()[1]).toHaveAttribute("aria-selected", "true");
			});
			expect(page.getByTestId("root").element()).toHaveAttribute(
				"data-activation-direction",
				"none",
			);
		});

		it("resets `data-activation-direction` when the selection is cleared and restored", async () => {
			const screen = await render(RootPanelStates, {
				root: { "data-testid": "root" },
				value: 0,
				tabs: specs([0, 1]),
				indicator: true,
			});

			const root = page.getByTestId("root").element() as HTMLElement;

			await screen.rerender({ value: 1 });
			expect(root).toHaveAttribute("data-activation-direction", "right");

			// Clearing the selection is not a directional transition.
			await screen.rerender({ value: null });
			expect(root).toHaveAttribute("data-activation-direction", "none");
			expect(page.getByTestId("indicator").query()).toBe(null);

			// Neither is selecting a tab again from a cleared state.
			await screen.rerender({ value: 0 });
			expect(root).toHaveAttribute("data-activation-direction", "none");
			expect(page.getByTestId("indicator").element()).not.toBe(null);
		});

		it("should update `data-activation-direction` on programmatic change after a canceled click", async () => {
			const screen = await render(RootPanelStates, {
				root: {
					"data-testid": "root",
					onValueChange: (_value: unknown, eventDetails: { cancel(): void }) => {
						eventDetails.cancel();
					},
				},
				value: 0,
				tabs: specs([0, 1]),
				panels: specs([0, 1]),
			});

			const root = page.getByTestId("root").element() as HTMLElement;
			const [, tab2] = page.getByRole("tab").elements() as HTMLElement[];

			// Click is canceled — value stays at 0
			await userEvent.click(tab2!);
			expect(root).toHaveAttribute("data-activation-direction", "none");

			// A later programmatic change should still compute direction correctly
			await screen.rerender({ value: 1 });

			expect(root).toHaveAttribute("data-activation-direction", "right");
		});

		it("should update `data-activation-direction` on programmatic change after a controlled parent ignores click", async () => {
			const screen = await render(RootPanelStates, {
				root: { "data-testid": "root", onValueChange: () => {} },
				value: 0,
				tabs: specs([0, 1]),
				panels: specs([0, 1]),
			});

			const root = page.getByTestId("root").element() as HTMLElement;
			const [, tab2] = page.getByRole("tab").elements() as HTMLElement[];

			// Click fires onValueChange but parent doesn't update value
			await userEvent.click(tab2!);

			// A later programmatic change should still compute direction correctly
			await screen.rerender({ value: 1 });

			expect(root).toHaveAttribute("data-activation-direction", "right");
		});

		it("should compute correct direction when adding and selecting a new tab in one controlled update", async () => {
			const { mock, onPanelState } = panelRenderMock();
			const screen = await render(RootPanelStates, {
				root: { "data-testid": "root" },
				value: 0,
				tabs: specs([0, 1]),
				panels: specs([0, 1]),
				onPanelState,
			});

			// clear the initial render calls from mounting the component
			mock.mockClear();

			const root = page.getByTestId("root").element() as HTMLElement;
			expect(root).toHaveAttribute("data-activation-direction", "none");

			await screen.rerender({ tabs: specs([0, 1, 2]), panels: specs([0, 1, 2]), value: 2 });

			expect(getFirstPanelRenderStateByValue(mock, 2)).toEqual(
				expect.objectContaining({ value: 2, tabActivationDirection: "right" }),
			);
			expect(root).toHaveAttribute("data-activation-direction", "right");
		});

		it("should compute correct direction on final render when adding and selecting a new tab in one controlled update with out of order string values", async () => {
			const { mock, onPanelState } = panelRenderMock();
			const screen = await render(RootPanelStates, {
				root: { "data-testid": "root" },
				value: "Overview",
				tabs: specs(["Overview", "Projects"]),
				panels: specs(["Overview", "Projects"]),
				onPanelState,
			});

			// clear the initial render calls from mounting the component
			mock.mockClear();

			const root = page.getByTestId("root").element() as HTMLElement;
			expect(root).toHaveAttribute("data-activation-direction", "none");

			const values = ["Overview", "Projects", "Account"];
			await screen.rerender({ tabs: specs(values), panels: specs(values), value: "Account" });

			expect(mock).toHaveBeenLastCalledWith(
				expect.objectContaining({ tabActivationDirection: "right" }),
			);
			expect(root).toHaveAttribute("data-activation-direction", "right");
		});
	});

	describe("nested tabs", () => {
		it("keeps a nested root independent from the one hosting its panel", async () => {
			await render(RootNested);

			const [outerTab1, outerTab2] = page
				.getByTestId("outer-list")
				.getByRole("tab")
				.elements() as HTMLElement[];
			const [innerTab1, innerTab2] = page
				.getByTestId("inner-list")
				.getByRole("tab")
				.elements() as HTMLElement[];

			const outerPanel1 = page.getByTestId("outer-panel-1").element() as HTMLElement;
			const innerPanel1 = page.getByText("Inner panel 1", { exact: true }).element() as HTMLElement;

			// Each root wires its own tabs and panels together.
			expect(outerTab1).toHaveAttribute("aria-controls", outerPanel1.id);
			expect(innerTab1).toHaveAttribute("aria-controls", innerPanel1.id);
			expect(innerPanel1).toHaveAttribute("aria-labelledby", innerTab1!.id);

			// Arrow keys within the nested list stay within the nested list.
			innerTab1!.focus();
			await settle();
			await userEvent.keyboard("{ArrowRight}");

			expect(innerTab2).toHaveFocus();
			expect(innerTab2).toHaveAttribute("aria-selected", "false");

			await userEvent.keyboard("{Enter}");

			expect(innerTab2).toHaveAttribute("aria-selected", "true");
			expect(page.getByText("Inner panel 2", { exact: true }).element()).not.toHaveAttribute(
				"hidden",
			);
			expect(outerTab1).toHaveAttribute("aria-selected", "true");
			expect(outerTab2).toHaveAttribute("aria-selected", "false");

			// Selecting an outer tab unmounts the nested root along with its panel.
			await userEvent.click(outerTab2!);

			await vi.waitFor(() => {
				expect(page.getByTestId("inner-list").query()).toBe(null);
			});
			expect(page.getByText("Outer panel 2", { exact: true }).element()).not.toHaveAttribute(
				"hidden",
			);
		});
	});

	describe("popups", () => {
		it.each(["popover", "dialog"] as const)("works inside a %s", async (kind) => {
			await render(RootInPopup, { kind });

			await userEvent.click(page.getByRole("button", { name: "Open" }).element());

			const tab1 = page.getByRole("tab", { name: "Overview" }).element() as HTMLElement;
			await vi.waitFor(() => {
				expect(tab1).toHaveFocus();
			});

			await userEvent.keyboard("{ArrowRight}");

			const tab2 = page.getByRole("tab", { name: "Projects" }).element() as HTMLElement;
			await vi.waitFor(() => {
				expect(tab2).toHaveFocus();
			});
		});
	});
});
