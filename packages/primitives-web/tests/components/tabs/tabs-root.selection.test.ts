// Tabs.Root selecting: onValueChange for user and automatic changes (the fallback when the selected
// tab is disabled or removed, cancels), and object values.

import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { TabsRootChangeEventDetails } from "#lib/components/tabs/tabs-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import TabsFixture, { type PartSpec, parts, texts } from "./fixtures/tabs-demo.svelte";
import ObjectValues, { MIXED, TABS } from "./fixtures/tabs-object-values.svelte";

describe("<Tabs.Root /> with object values", () => {
	it("selects an uncontrolled object default and switches on click", async () => {
		await render(ObjectValues, {});

		const [first, second] = page.getByRole("tab").elements() as HTMLElement[];
		expect(first).toHaveAttribute("aria-selected", "true");
		expect(page.getByTestId("one-panel").element()).toBeInTheDocument();

		await userEvent.click(second!);

		expect(second).toHaveAttribute("aria-selected", "true");
		expect(page.getByTestId("two-panel").element()).toBeInTheDocument();
		expect(page.getByTestId("one-panel").query()).toBe(null);
	});

	it("selects the clicked tab when the value is bound to a user $state", async () => {
		const screen = await render(ObjectValues, { bound: true });

		const [first, second] = page.getByRole("tab").elements() as HTMLElement[];
		expect(first).toHaveAttribute("aria-selected", "true");

		await userEvent.click(second!);

		expect(second).toHaveAttribute("aria-selected", "true");
		expect(first).toHaveAttribute("aria-selected", "false");
		expect(screen.component.getValue()).toEqual(TABS[1]);
	});

	// The original's "should support values of different types" with its plain object: the values
	// are module constants, as the shim's `$state` props would proxy an object passed through them.
	it("should support values of different types", async () => {
		await render(ObjectValues, { mixed: true });

		const tabElements = page.getByRole("tab").elements() as HTMLElement[];
		const tabPanelElements = page
			.getByRole("tabpanel", { includeHidden: true })
			.elements() as HTMLElement[];

		for (let index = 0; index < MIXED.length; index += 1) {
			expect(tabPanelElements[index]).toHaveAttribute("aria-labelledby", tabElements[index]!.id);

			tabElements[index]!.click();
			await settle();

			expect(tabElements[index]).toHaveAttribute("aria-selected", "true");
			expect(tabPanelElements[index]).not.toHaveAttribute("hidden");
		}
	});
});

describe("<Tabs.Root />", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("prop: onValueChange", () => {
		it("when `activateOnFocus = true` should call onValueChange on pointerdown", async () => {
			const handleChange = vi.fn();
			const handlePointerDown = vi.fn();
			await render(TabsFixture, {
				fixedValue: 0,
				root: { onValueChange: handleChange },
				list: { activateOnFocus: true },
				tabs: [{}, { props: { onpointerdown: handlePointerDown } }],
			});

			const tab = page.getByRole("tab").elements()[1]!;
			// The press is held: release it when the test ends, or the next test's pointer would drag
			// from here.
			onTestFinished(() => userEvent.pointer({ keys: "[/MouseLeft]", target: tab }));
			await userEvent.pointer({ keys: "[MouseLeft>]", target: tab });
			expect(handleChange.mock.calls.length).toBe(1);
			expect(handlePointerDown.mock.calls.length).toBe(1);
		});

		it("should call onValueChange when clicking", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, {
				fixedValue: 0,
				root: { onValueChange: handleChange },
				tabs: parts([0, 1]),
			});

			dispatch(page.getByRole("tab").elements()[1]!, "click");
			expect(handleChange.mock.calls.length).toBe(1);
			expect(handleChange.mock.calls[0]![0]).toBe(1);
			expect(handleChange.mock.calls[0]![1].activationDirection).toBe("right");
		});

		it("should not call onValueChange on non-main button clicks", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, {
				fixedValue: 0,
				root: { onValueChange: handleChange },
				tabs: parts([0, 1]),
			});

			dispatch(page.getByRole("tab").elements()[1]!, "click", { button: 2 });
			expect(handleChange.mock.calls.length).toBe(0);
		});

		it("should not call onValueChange when already active", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, {
				fixedValue: 0,
				root: { onValueChange: handleChange },
				tabs: parts([0, 1]),
			});

			dispatch(page.getByRole("tab").elements()[0]!, "click");
			expect(handleChange.mock.calls.length).toBe(0);
		});

		it("when `activateOnFocus = true` should call onValueChange if an unactive tab gets focused", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, {
				fixedValue: 0,
				root: { onValueChange: handleChange },
				list: { activateOnFocus: true },
				tabs: parts([0, 1]),
			});

			const [firstTab] = page.getByRole("tab").elements() as HTMLElement[];
			firstTab!.focus();
			await settle();

			dispatch(firstTab!, "keydown", { key: "ArrowRight" });
			await settle();

			expect(handleChange.mock.calls.length).toBe(1);
			expect(handleChange.mock.calls[0]![0]).toBe(1);
		});

		it("when `activateOnFocus = false` should not call onValueChange if an unactive tab gets focused", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, {
				fixedValue: 1,
				root: { onValueChange: handleChange },
				list: { activateOnFocus: false },
				tabs: parts([0, 1]),
			});

			const [firstTab] = page.getByRole("tab").elements() as HTMLElement[];
			firstTab!.focus();
			await settle();

			expect(handleChange.mock.calls.length).toBe(0);
		});

		it("calls onValueChange when auto-selecting the first tab on mount", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, { root: { onValueChange: handleChange }, tabs: texts(3, "Tab") });

			expect(handleChange.mock.calls.length).toBe(1);
			expect(handleChange.mock.calls[0]![0]).toBe(0);
			expect(handleChange.mock.calls[0]![1].reason).toBe("initial");
			expect(handleChange.mock.calls[0]![1].activationDirection).toBe("none");

			expect(page.getByRole("tab").elements()[0]).toHaveAttribute("aria-selected", "true");
		});

		it("calls onValueChange with the selected value when the implicit default matches a later tab", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, {
				root: { onValueChange: handleChange },
				tabs: [
					{ text: "Tab 1", props: { value: 1 } },
					{ text: "Tab 0", props: { value: 0 } },
					{ text: "Tab 2", props: { value: 2 } },
				],
			});

			expect(handleChange.mock.calls.length).toBe(1);
			expect(handleChange.mock.calls[0]![0]).toBe(0);
			expect(handleChange.mock.calls[0]![1].reason).toBe("initial");

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			expect(tabs[0]).toHaveAttribute("aria-selected", "false");
			expect(tabs[1]).toHaveAttribute("aria-selected", "true");
		});

		it("calls onValueChange when the implicit first tab is disabled", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, {
				root: { onValueChange: handleChange },
				tabs: texts(3, "Tab", [0]),
			});

			expect(handleChange.mock.calls.length).toBe(1);
			expect(handleChange.mock.calls[0]![0]).toBe(1);
			expect(handleChange.mock.calls[0]![1].reason).toBe("initial");
			expect(handleChange.mock.calls[0]![1].activationDirection).toBe("none");

			expect(page.getByRole("tab").elements()[1]).toHaveAttribute("aria-selected", "true");
		});

		it("does not cancel automatic value changes", async () => {
			const handleChange = vi.fn((_value: unknown, eventDetails: TabsRootChangeEventDetails) => {
				eventDetails.cancel();
			});
			await render(TabsFixture, {
				root: { onValueChange: handleChange },
				tabs: texts(2, "Tab", [0]),
			});

			expect(handleChange.mock.calls.length).toBe(1);
			const details = handleChange.mock.calls[0]![1];
			expect(handleChange.mock.calls[0]![0]).toBe(1);
			expect(details.reason).toBe("initial");
			expect(details.event).toBeInstanceOf(Event);
			expect(details.event.type).toBe("sohedra");
			expect(details.trigger).toBe(undefined);
			expect(details.activationDirection).toBe("none");

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			expect(tabs[0]).toHaveAttribute("aria-selected", "false");
			expect(tabs[1]).toHaveAttribute("aria-selected", "true");
		});

		it("does not move an uncontrolled selection when a user-initiated change is canceled", async () => {
			const handleChange = vi.fn((_value: unknown, eventDetails: TabsRootChangeEventDetails) => {
				if (eventDetails.reason === "none") {
					eventDetails.cancel();
				}
			});
			await render(TabsFixture, {
				root: { defaultValue: 0, onValueChange: handleChange },
				tabs: texts(2, "Tab"),
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			expect(tabs[0]).toHaveAttribute("aria-selected", "true");

			await userEvent.click(tabs[1]!);

			expect(handleChange).toHaveBeenCalledTimes(1);
			expect(handleChange.mock.calls[0]![1].reason).toBe("none");
			// The canceled click must not commit the new value in an uncontrolled root.
			expect(tabs[0]).toHaveAttribute("aria-selected", "true");
			expect(tabs[1]).toHaveAttribute("aria-selected", "false");
		});

		it("calls onValueChange with null when all tabs are initially disabled", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, {
				root: { onValueChange: handleChange },
				tabs: texts(2, "Tab", [0, 1]),
			});

			expect(handleChange.mock.calls.length).toBe(1);
			expect(handleChange.mock.calls[0]![0]).toBe(null);
			expect(handleChange.mock.calls[0]![1].reason).toBe("initial");
			expect(handleChange.mock.calls[0]![1].activationDirection).toBe("none");

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			expect(tabs[0]).toHaveAttribute("aria-selected", "false");
			expect(tabs[1]).toHaveAttribute("aria-selected", "false");
		});

		it("does not emit missing when an enabled tab appears after all tabs were disabled", async () => {
			const handleChange = vi.fn();
			const screen = await render(TabsFixture, {
				root: { onValueChange: handleChange },
				tabs: texts(2, "Tab", [0, 1]),
			});

			expect(handleChange.mock.calls.length).toBe(1);
			expect(handleChange.mock.calls[0]![0]).toBe(null);
			expect(handleChange.mock.calls[0]![1].reason).toBe("initial");

			await screen.rerender({ tabs: texts(2, "Tab", [0]) });

			expect(handleChange.mock.calls.length).toBe(1);
			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			expect(tabs[0]).toHaveAttribute("aria-selected", "false");
			expect(tabs[1]).toHaveAttribute("aria-selected", "false");
		});

		it("does not call onValueChange on initial render when defaultValue is provided", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, {
				root: { defaultValue: 1, onValueChange: handleChange },
				tabs: texts(3, "Tab"),
			});

			expect(handleChange.mock.calls.length).toBe(0);
			expect(page.getByRole("tab").elements()[1]).toHaveAttribute("aria-selected", "true");
		});

		it("does not call onValueChange on initial render when defaultValue is null", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, {
				root: { defaultValue: null, onValueChange: handleChange },
				tabs: texts(2, "Tab"),
			});

			expect(handleChange.mock.calls.length).toBe(0);
			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			expect(tabs[0]).toHaveAttribute("aria-selected", "false");
			expect(tabs[1]).toHaveAttribute("aria-selected", "false");
		});

		it("treats defaultValue={undefined} as an implicit default when the first tab is disabled", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, {
				root: { defaultValue: undefined, onValueChange: handleChange },
				tabs: texts(3, "Tab", [0]),
			});

			expect(handleChange.mock.calls.length).toBe(1);
			expect(handleChange.mock.calls[0]![0]).toBe(1);
			expect(handleChange.mock.calls[0]![1].reason).toBe("initial");
			expect(handleChange.mock.calls[0]![1].activationDirection).toBe("none");

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			expect(tabs[0]).toHaveAttribute("aria-selected", "false");
			expect(tabs[1]).toHaveAttribute("aria-selected", "true");
		});

		it("calls onValueChange when the selected tab becomes disabled", async () => {
			const handleChange = vi.fn();
			const screen = await render(TabsFixture, {
				root: { defaultValue: 0, onValueChange: handleChange },
				tabs: texts(3, "Tab"),
			});

			await screen.rerender({ tabs: texts(3, "Tab", [0]) });

			await vi.waitFor(() => {
				expect(handleChange).toHaveBeenCalledExactlyOnceWith(
					1,
					expect.objectContaining({ reason: "disabled", activationDirection: "none" }),
				);
			});

			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			expect(tabs[0]).toHaveAttribute("aria-selected", "false");
			expect(tabs[1]).toHaveAttribute("aria-selected", "true");
		});

		it("calls onValueChange when an explicit disabled default becomes disabled again", async () => {
			const handleChange = vi.fn();
			const screen = await render(TabsFixture, {
				root: { defaultValue: 0, onValueChange: handleChange },
				tabs: texts(2, "Tab", [0]),
			});

			expect(handleChange.mock.calls.length).toBe(0);
			expect(page.getByRole("tab").elements()[0]).toHaveAttribute("aria-selected", "true");

			await screen.rerender({ tabs: texts(2, "Tab") });

			expect(handleChange.mock.calls.length).toBe(0);
			expect(page.getByRole("tab").elements()[0]).toHaveAttribute("aria-selected", "true");

			await screen.rerender({ tabs: texts(2, "Tab", [0]) });

			await vi.waitFor(() => {
				expect(handleChange).toHaveBeenCalledExactlyOnceWith(
					1,
					expect.objectContaining({ reason: "disabled" }),
				);
			});
			expect(page.getByRole("tab").elements()[1]).toHaveAttribute("aria-selected", "true");
		});

		it("calls onValueChange when the selected tab becomes disabled with keepMounted panels", async () => {
			const handleChange = vi.fn();
			const panels = texts(2, "Panel").map((panel) => ({ ...panel, props: { keepMounted: true } }));
			const screen = await render(TabsFixture, {
				root: { defaultValue: 0, onValueChange: handleChange },
				tabs: texts(2, "Tab"),
				panels,
			});

			await screen.rerender({ tabs: texts(2, "Tab", [0]) });

			await vi.waitFor(() => {
				expect(handleChange).toHaveBeenCalledExactlyOnceWith(
					1,
					expect.objectContaining({ reason: "disabled" }),
				);
			});

			const tabPanels = page
				.getByRole("tabpanel", { includeHidden: true })
				.elements() as HTMLElement[];
			expect(tabPanels[0]).toHaveAttribute("hidden");
			expect(tabPanels[1]).not.toHaveAttribute("hidden");
		});

		it("calls onValueChange when the selected tab is removed", async () => {
			const handleChange = vi.fn();
			const tabs = (showFirstTab: boolean): PartSpec[] => [
				{ key: "0", show: showFirstTab, text: "Tab 0", props: { value: 0 } },
				{ key: "1", text: "Tab 1", props: { value: 1 } },
				{ key: "2", text: "Tab 2", props: { value: 2 } },
			];
			const screen = await render(TabsFixture, {
				root: { defaultValue: 0, onValueChange: handleChange },
				tabs: tabs(true),
			});

			await screen.rerender({ tabs: tabs(false) });

			await vi.waitFor(() => {
				expect(handleChange).toHaveBeenCalledExactlyOnceWith(
					1,
					expect.objectContaining({ reason: "missing" }),
				);
			});

			const [first] = page.getByRole("tab").elements() as HTMLElement[];
			expect(first).toHaveAttribute("aria-selected", "true");
			expect(first).toHaveTextContent("Tab 1");
			expect(first).toHaveAttribute("tabindex", "0");
		});

		it("calls onValueChange with null when the selected tab is removed and no tabs remain", async () => {
			const handleChange = vi.fn();
			const screen = await render(TabsFixture, {
				root: { defaultValue: 0, onValueChange: handleChange },
				tabs: [{ text: "Tab 0" }],
				panels: [{ text: "Panel 0", props: { keepMounted: true } }],
			});

			expect(page.getByRole("tabpanel").element()).not.toHaveAttribute("hidden");

			await screen.rerender({ tabs: [{ text: "Tab 0", show: false }] });

			await vi.waitFor(() => {
				expect(handleChange).toHaveBeenCalledExactlyOnceWith(
					null,
					expect.objectContaining({ reason: "missing" }),
				);
			});

			expect(page.getByRole("tab").elements().length).toBe(0);
			expect(page.getByRole("tabpanel", { includeHidden: true }).element()).toHaveAttribute(
				"hidden",
			);
		});

		it("calls onValueChange with null when a populated tab list is replaced by an empty one", async () => {
			const handleChange = vi.fn();
			const screen = await render(TabsFixture, {
				root: { defaultValue: 0, onValueChange: handleChange },
				tabs: [{ text: "Tab 0" }],
				panels: [{ text: "Panel 0", props: { keepMounted: true } }],
			});

			expect(page.getByRole("tabpanel").element()).not.toHaveAttribute("hidden");

			// The original remounts the list with a new key; an unmounted list is the closest Svelte
			// tree.
			await screen.rerender({ list: false });
			await screen.rerender({ list: {}, tabs: [] });

			await vi.waitFor(() => {
				expect(handleChange).toHaveBeenCalledWith(
					null,
					expect.objectContaining({ reason: "missing" }),
				);
			});

			const panel = page.getByRole("tabpanel", { includeHidden: true }).element() as HTMLElement;
			expect(panel).toHaveAttribute("hidden");
			expect(panel).not.toHaveAttribute("aria-labelledby");
		});

		it("calls onValueChange when an explicit defaultValue points at a tab that is never present", async () => {
			const handleChange = vi.fn();
			await render(TabsFixture, {
				root: { defaultValue: 0, onValueChange: handleChange },
				tabs: [
					{ text: "Tab 1", props: { value: 1 } },
					{ text: "Tab 2", props: { value: 2 } },
				],
			});

			await vi.waitFor(() => {
				expect(handleChange).toHaveBeenCalledExactlyOnceWith(
					1,
					expect.objectContaining({ reason: "missing" }),
				);
			});

			expect(page.getByRole("tab").elements()[0]).toHaveAttribute("aria-selected", "true");
		});

		it("does not emit a second change when the fallback resolves to the current value", async () => {
			const handleValueChange = vi.fn();

			// Tabs can transiently share a value while a dynamic list is reordered. Duplicate values are
			// not a supported configuration and this test makes no claim about the resulting DOM state;
			// it only pins that the automatic fallback settles instead of re-emitting.
			await render(TabsFixture, {
				root: { onValueChange: handleValueChange },
				tabs: [
					{ text: "Stale duplicate", props: { value: "a", disabled: true } },
					{ text: "A", props: { value: "a" } },
				],
			});

			expect(handleValueChange).toHaveBeenCalledTimes(1);
			expect(handleValueChange.mock.calls[0]![0]).toBe("a");
			expect(handleValueChange.mock.calls[0]![1].reason).toBe("initial");
		});

		it("does not call onValueChange when a controlled selected tab becomes disabled", async () => {
			const handleChange = vi.fn();
			const screen = await render(TabsFixture, {
				fixedValue: 0,
				root: { onValueChange: handleChange },
				tabs: texts(2, "Tab"),
			});

			await screen.rerender({ tabs: texts(2, "Tab", [0]) });

			expect(handleChange.mock.calls.length).toBe(0);
			const tabs = page.getByRole("tab").elements() as HTMLElement[];
			expect(tabs[0]).toHaveAttribute("aria-selected", "true");
			expect(tabs[1]).toHaveAttribute("aria-selected", "false");
		});

		it("keeps a roving focus entry point when a controlled selected tab is removed", async () => {
			const handleChange = vi.fn();
			const tabs = (showLastTab: boolean): PartSpec[] => [
				{ key: "0", text: "Tab 0" },
				{ key: "1", text: "Tab 1" },
				{ key: "2", text: "Tab 2", show: showLastTab },
			];
			const screen = await render(TabsFixture, {
				outside: true,
				fixedValue: 2,
				root: { onValueChange: handleChange },
				tabs: tabs(true),
			});

			await screen.rerender({ tabs: tabs(false) });

			expect(handleChange).not.toHaveBeenCalled();
			const [firstTab, secondTab] = page.getByRole("tab").elements() as HTMLElement[];
			expect(firstTab).toHaveAttribute("aria-selected", "false");
			expect(secondTab).toHaveAttribute("aria-selected", "false");
			expect([firstTab!.tabIndex, secondTab!.tabIndex]).toEqual([0, -1]);

			page.getByRole("button", { name: "Before" }).element().focus();
			await settle();
			await userEvent.tab();

			expect(firstTab).toHaveFocus();

			await userEvent.keyboard("{ArrowRight}");

			expect(secondTab).toHaveFocus();
			expect(handleChange).not.toHaveBeenCalled();
		});
	});
});
