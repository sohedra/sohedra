// Tabs.Root: its children and the tab/panel links, the selected value and its types, the fallback
// past disabled tabs and the tab stop on a disabled selected tab, orientation, and pointer
// selection.

import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import TabsRoot from "#lib/components/tabs/tabs-root.svelte";

import { settle } from "../../kit/kit-frames.js";
import TabsFixture, { type PartSpec, parts, texts } from "./fixtures/tabs-demo.svelte";

describe("<Tabs.Root />", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("prop: children", () => {
		it("should accept a null child", async () => {
			await render(TabsFixture, { fixedValue: 0, tabs: parts([1]) });

			expect(page.getByRole("tab").elements()).toHaveLength(1);
		});

		it("should support empty children", async () => {
			const screen = await render(TabsRoot, { value: 1 });

			// `toBeEmptyDOMElement()`: no elements and no text, ignoring the anchors Svelte keeps.
			const root = screen.container.firstElementChild!;
			expect(root.children).toHaveLength(0);
			expect(root.textContent).toBe("");
		});

		it("puts the selected child in tab order", async () => {
			const screen = await render(TabsFixture, { fixedValue: 1, tabs: parts([0, 1]) });

			expect(
				page
					.getByRole("tab")
					.elements()
					.map((tab) => tab.tabIndex),
			).toEqual([-1, 0]);

			await screen.rerender({ fixedValue: 0 });

			expect(
				page
					.getByRole("tab")
					.elements()
					.map((tab) => tab.tabIndex),
			).toEqual([0, -1]);
		});

		const explicitIds: PartSpec[] = [
			{ props: { value: "tab-0" } },
			{ props: { value: "tab-1", id: "explicit-tab-id-1" } },
			{ props: { value: "tab-2" } },
			{ props: { value: "tab-3", id: "explicit-tab-id-3" } },
		];
		const shuffledPanels = parts(["tab-1", "tab-0", "tab-2", "tab-3"], { keepMounted: true });

		it("sets the aria-labelledby attribute on tab panels to the corresponding tab id", async () => {
			await render(TabsFixture, {
				root: { defaultValue: "tab-0" },
				tabs: explicitIds,
				panels: shuffledPanels,
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			const tabPanels = page
				.getByRole("tabpanel", { includeHidden: true })
				.elements() as HTMLElement[];

			expect(tabPanels[0]).toHaveAttribute("aria-labelledby", tabs[1]!.id);
			expect(tabPanels[1]).toHaveAttribute("aria-labelledby", tabs[0]!.id);
			expect(tabPanels[2]).toHaveAttribute("aria-labelledby", tabs[2]!.id);
			expect(tabPanels[3]).toHaveAttribute("aria-labelledby", tabs[3]!.id);
		});

		it("sets the aria-controls attribute on tabs to the corresponding tab panel id", async () => {
			await render(TabsFixture, {
				root: { defaultValue: "tab-0" },
				tabs: explicitIds,
				panels: shuffledPanels,
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			const tabPanels = page
				.getByRole("tabpanel", { includeHidden: true })
				.elements() as HTMLElement[];

			expect(tabs[0]).toHaveAttribute("aria-controls", tabPanels[1]!.id);
			expect(tabs[1]).toHaveAttribute("aria-controls", tabPanels[0]!.id);
			expect(tabs[2]).toHaveAttribute("aria-controls", tabPanels[2]!.id);
			expect(tabs[3]).toHaveAttribute("aria-controls", tabPanels[3]!.id);
		});

		it("sets aria-controls on the first tab when no value is provided", async () => {
			await render(TabsFixture, {
				tabs: parts([0, 1]),
				panels: parts([0, 1], { keepMounted: true }),
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			const tabPanels = page
				.getByRole("tabpanel", { includeHidden: true })
				.elements() as HTMLElement[];

			expect(tabs[0]).toHaveAttribute("aria-controls", tabPanels[0]!.id);
			expect(tabs[1]).toHaveAttribute("aria-controls", tabPanels[1]!.id);
			expect(tabPanels[0]).toHaveAttribute("aria-labelledby", tabs[0]!.id);
			expect(tabPanels[1]).toHaveAttribute("aria-labelledby", tabs[1]!.id);
		});

		it("syncs aria-controls to the mounted tab panel when keepMounted is false", async () => {
			await render(TabsFixture, {
				root: { defaultValue: "tab-0" },
				tabs: [
					{ text: "Tab 0", props: { value: "tab-0" } },
					{ text: "Tab 1", props: { value: "tab-1" } },
				],
				panels: [
					{ text: "Panel 0", props: { value: "tab-0" } },
					{ text: "Panel 1", props: { value: "tab-1" } },
				],
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			const [firstTabPanel] = page.getByRole("tabpanel").elements() as HTMLElement[];

			expect(tabs[0]).toHaveAttribute("aria-controls", firstTabPanel!.id);
			expect(tabs[1]).not.toHaveAttribute("aria-controls");

			await userEvent.click(tabs[1]!);

			await vi.waitFor(() => {
				expect(tabs[1]).toHaveAttribute(
					"aria-controls",
					page.getByText("Panel 1", { exact: true }).element().id,
				);
			});

			const [secondTabPanel] = page.getByRole("tabpanel").elements() as HTMLElement[];
			expect(secondTabPanel).toHaveTextContent("Panel 1");
			expect(tabs[0]).not.toHaveAttribute("aria-controls");
		});

		it("cleans and replaces panel registrations", async () => {
			const panel = (key: string, value: string, show = true): PartSpec[] => [
				{ key, show, props: { value, keepMounted: true } },
			];
			const screen = await render(TabsFixture, {
				fixedValue: "a",
				tabs: [
					{ text: "A", props: { value: "a" } },
					{ text: "B", props: { value: "b" } },
				],
				panels: panel("panel-a", "a"),
			});
			const [tabA, tabB] = page.getByRole("tab").elements() as HTMLElement[];

			expect(tabA).toHaveAttribute(
				"aria-controls",
				page.getByRole("tabpanel", { includeHidden: true }).element().id,
			);
			expect(tabB).not.toHaveAttribute("aria-controls");

			await screen.rerender({ panels: panel("panel-b", "b") });
			expect(tabA).not.toHaveAttribute("aria-controls");
			expect(tabB).toHaveAttribute(
				"aria-controls",
				page.getByRole("tabpanel", { includeHidden: true }).element().id,
			);

			await screen.rerender({ panels: panel("panel-b", "b", false) });
			expect(tabA).not.toHaveAttribute("aria-controls");
			expect(tabB).not.toHaveAttribute("aria-controls");

			await screen.rerender({ panels: panel("panel-c", "b") });
			expect(tabA).not.toHaveAttribute("aria-controls");
			expect(tabB).toHaveAttribute(
				"aria-controls",
				page.getByRole("tabpanel", { includeHidden: true }).element().id,
			);
		});
	});

	describe("prop: value", () => {
		it("should pass selected prop to children", async () => {
			await render(TabsFixture, { fixedValue: 1, tabs: parts([0, 1]) });

			const tabElements = page.getByRole("tab").elements() as HTMLElement[];
			expect(tabElements[0]).toHaveAttribute("aria-selected", "false");
			expect(tabElements[1]).toHaveAttribute("aria-selected", "true");
		});

		it("should support values of different types", async () => {
			// The object is a class instance, which `$state` doesn't proxy: the test renderer passes
			// these values through `$state` props, which would proxy a plain object. The plain-object
			// version, with module constants, is in tabs-root.object-values.test.ts.
			const objectValue = new (class TabValue {
				value = 2;
			})();
			const tabValues = [0, "1", objectValue, () => 3, Symbol("4"), /5/];
			await render(TabsFixture, {
				tabs: parts(tabValues),
				panels: parts(tabValues, { keepMounted: true }),
			});

			const tabElements = page.getByRole("tab").elements() as HTMLElement[];
			const tabPanelElements = page
				.getByRole("tabpanel", { includeHidden: true })
				.elements() as HTMLElement[];

			for (let index = 0; index < tabValues.length; index += 1) {
				expect(tabPanelElements[index]).toHaveAttribute("aria-labelledby", tabElements[index]!.id);

				tabElements[index]!.click();
				await settle();

				expect(tabElements[index]).toHaveAttribute("aria-selected", "true");
				expect(tabPanelElements[index]).not.toHaveAttribute("hidden");
			}
		});

		it("should support a function as the default value", async () => {
			const functionValue = () => 1;
			await render(TabsFixture, {
				root: { defaultValue: functionValue },
				tabs: parts([0, functionValue]),
			});

			expect(page.getByRole("tab").elements()[1]).toHaveAttribute("aria-selected", "true");
		});
	});

	describe("disabled tabs", () => {
		it("should select the second tab when the first one is disabled", async () => {
			await render(TabsFixture, {
				tabs: [{ text: "Disabled tab", props: { disabled: true } }, { text: "Enabled tab" }],
				panels: [
					{ text: "Disabled panel", props: { keepMounted: true } },
					{ text: "Enabled panel", props: { keepMounted: true } },
				],
			});

			const [disabledTab, enabledTab] = page.getByRole("tab").elements() as HTMLElement[];
			const [disabledPanel, enabledPanel] = page
				.getByRole("tabpanel", { includeHidden: true })
				.elements() as HTMLElement[];

			expect(disabledTab).toHaveAttribute("aria-selected", "false");
			expect(enabledTab).toHaveAttribute("aria-selected", "true");
			expect(disabledPanel).toHaveAttribute("hidden");
			expect(enabledPanel).not.toHaveAttribute("hidden");
			expect(enabledPanel).toHaveTextContent("Enabled panel");
		});

		it("should select the third tab when first two tabs are disabled", async () => {
			await render(TabsFixture, { tabs: texts(4, "Tab", [0, 1]), panels: texts(4, "Panel") });

			const tabs = page.getByRole("tab").elements() as HTMLElement[];

			// The first non-disabled tab (tab 2) should be selected
			expect(tabs[2]).toHaveAttribute("aria-selected", "true");
			expect(tabs[0]).toHaveAttribute("aria-selected", "false");
			expect(tabs[1]).toHaveAttribute("aria-selected", "false");
			expect(tabs[3]).toHaveAttribute("aria-selected", "false");
		});

		it("should still honor explicit defaultValue even if it points to a disabled tab", async () => {
			await render(TabsFixture, {
				root: { defaultValue: 0 },
				tabs: texts(3, "Tab", [0]),
				panels: texts(3, "Panel"),
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];

			// The explicitly set disabled tab should be selected
			expect(tabs[0]).toHaveAttribute("aria-selected", "true");
			expect(tabs[1]).toHaveAttribute("aria-selected", "false");
			expect(tabs[2]).toHaveAttribute("aria-selected", "false");
		});

		it("keeps the tab stop on a disabled selected tab, since disabled tabs stay focusable", async () => {
			await render(TabsFixture, {
				root: { defaultValue: 1 },
				tabs: texts(3, "Tab", [0, 1]),
				panels: texts(3, "Panel"),
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			await expect.element(tabs[1]!).toHaveAttribute("tabindex", "0");
			expect(tabs[1]).toHaveAttribute("aria-selected", "true");
			expect(tabs[0]).toHaveAttribute("tabindex", "-1");
			expect(tabs[2]).toHaveAttribute("tabindex", "-1");
		});

		it("keeps the tab stop on the selected tab when every tab is disabled", async () => {
			await render(TabsFixture, {
				root: { defaultValue: 1 },
				tabs: texts(2, "Tab", [0, 1]),
				panels: texts(2, "Panel"),
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			await expect.element(tabs[1]!).toHaveAttribute("tabindex", "0");
			expect(tabs[0]).toHaveAttribute("tabindex", "-1");
		});

		it("continues honoring an initially disabled explicit defaultValue after defaultValue changes", async () => {
			const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
			const screen = await render(TabsFixture, {
				root: { defaultValue: 0 },
				tabs: texts(3, "Tab", [0]),
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			expect(tabs[0]).toHaveAttribute("aria-selected", "true");

			await screen.rerender({ root: { defaultValue: 1 } });

			expect(errorSpy).toHaveBeenCalledWith(
				expect.stringContaining(
					"Sohedra: A component is changing the default value state of an uncontrolled Tabs after being initialized.",
				),
			);
			expect(tabs[0]).toHaveAttribute("aria-selected", "true");
			expect(tabs[1]).toHaveAttribute("aria-selected", "false");
			expect(tabs[2]).toHaveAttribute("aria-selected", "false");
		});

		it("should still honor explicit value prop even if it points to a disabled tab", async () => {
			await render(TabsFixture, {
				fixedValue: 0,
				tabs: texts(3, "Tab", [0]),
				panels: texts(3, "Panel"),
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];

			// The explicitly set disabled tab should be selected
			expect(tabs[0]).toHaveAttribute("aria-selected", "true");
			expect(tabs[1]).toHaveAttribute("aria-selected", "false");
			expect(tabs[2]).toHaveAttribute("aria-selected", "false");
		});

		it("does not set tabIndex=0 on disabled tabs when they are programmatically selected", async () => {
			const screen = await render(TabsFixture, {
				fixedValue: 1,
				tabs: texts(3, "Tab", [0]),
				panels: texts(3, "Panel"),
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];

			// Initially, tab 1 is selected and should be highlighted (tabIndex=0)
			expect(tabs[1]).toHaveAttribute("tabindex", "0");
			expect(tabs[0]).toHaveAttribute("tabindex", "-1");
			expect(tabs[2]).toHaveAttribute("tabindex", "-1");

			// Programmatically select the disabled tab 0
			await screen.rerender({ fixedValue: 0 });
			await settle();

			// The disabled tab should be selected but NOT highlighted (tabIndex should remain -1)
			expect(tabs[0]).toHaveAttribute("aria-selected", "true");
			expect(tabs[0]).toHaveAttribute("tabindex", "-1");

			// The previously highlighted tab should retain the highlight
			expect(tabs[1]).toHaveAttribute("tabindex", "0");
		});

		it("does not select any tab when all tabs are disabled", async () => {
			await render(TabsFixture, {
				tabs: texts(3, "Tab", [0, 1, 2]),
				panels: texts(3, "Panel").map((panel) => ({ ...panel, props: { keepMounted: true } })),
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			const panels = page
				.getByRole("tabpanel", { includeHidden: true })
				.elements() as HTMLElement[];

			// No tab should be selected
			expect(tabs[0]).toHaveAttribute("aria-selected", "false");
			expect(tabs[1]).toHaveAttribute("aria-selected", "false");
			expect(tabs[2]).toHaveAttribute("aria-selected", "false");

			// All panels should be hidden
			expect(panels[0]).toHaveAttribute("hidden");
			expect(panels[1]).toHaveAttribute("hidden");
			expect(panels[2]).toHaveAttribute("hidden");
		});
	});

	describe("prop: orientation", () => {
		// The original nests an empty Tabs.Root in the list; an empty list renders the same tablist.
		it("does not add aria-orientation by default", async () => {
			await render(TabsFixture, { fixedValue: 0 });

			expect(page.getByRole("tablist").element()).not.toHaveAttribute("aria-orientation");
		});

		it("adds the proper aria-orientation when vertical", async () => {
			await render(TabsFixture, { fixedValue: 0, root: { orientation: "vertical" } });

			expect(page.getByRole("tablist").element()).toHaveAttribute("aria-orientation", "vertical");
		});
	});

	describe("pointer navigation", () => {
		const panels = texts(3, "Panel").map((panel) => ({ ...panel, props: { keepMounted: true } }));

		it("selects the clicked tab", async () => {
			await render(TabsFixture, {
				root: { defaultValue: 0 },
				list: { activateOnFocus: false },
				tabs: [{ text: "Tab 1" }, { text: "Tab 2" }, { text: "Tab 3" }],
				panels,
			});

			// `force`: Playwright waits for an `aria-disabled` element to become enabled before clicking.
			await userEvent.click(page.getByRole("tab", { name: "Tab 2" }).element(), { force: true });

			const tabPanels = page
				.getByRole("tabpanel", { includeHidden: true })
				.elements() as HTMLElement[];
			expect(tabPanels[0]).toHaveAttribute("hidden");
			expect(tabPanels[1]).not.toHaveAttribute("hidden");
			expect(tabPanels[2]).toHaveAttribute("hidden");
		});

		it("does not select the clicked disabled tab", async () => {
			await render(TabsFixture, {
				root: { defaultValue: 0 },
				list: { activateOnFocus: false },
				tabs: [{ text: "Tab 1" }, { text: "Tab 2", props: { disabled: true } }, { text: "Tab 3" }],
				panels,
			});

			// `force`: Playwright waits for an `aria-disabled` element to become enabled before clicking.
			await userEvent.click(page.getByRole("tab", { name: "Tab 2" }).element(), { force: true });

			const tabPanels = page
				.getByRole("tabpanel", { includeHidden: true })
				.elements() as HTMLElement[];
			expect(tabPanels[0]).not.toHaveAttribute("hidden");
			expect(tabPanels[1]).toHaveAttribute("hidden");
			expect(tabPanels[2]).toHaveAttribute("hidden");
		});
	});
});
