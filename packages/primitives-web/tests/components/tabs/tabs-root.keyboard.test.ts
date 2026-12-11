// Tabs.Root and the keyboard: arrow keys, Home and End, looping, activation on focus or on Enter
// and Space, and the keys it leaves alone.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import RootAsyncControlled from "./fixtures/tabs-async-controlled.svelte";
import TabsFixture, { type PartSpec } from "./fixtures/tabs-demo.svelte";

const flushMicrotasks = () => settle();

/** Three tabs, the given one disabled. */
const three = (disabled?: number): PartSpec[] =>
	[0, 1, 2].map((index) => ({ props: index === disabled ? { disabled: true } : {} }));

describe("<Tabs.Root /> keyboard navigation", () => {
	describe("keyboard navigation when focus is on a tab", () => {
		const keyboardNavigationCases = [
			{
				name: "horizontal ltr",
				orientation: "horizontal",
				direction: undefined,
				previousItemKey: "ArrowLeft",
				nextItemKey: "ArrowRight",
			},
			{
				name: "horizontal rtl",
				orientation: "horizontal",
				direction: "rtl",
				previousItemKey: "ArrowRight",
				nextItemKey: "ArrowLeft",
			},
			{
				name: "vertical",
				orientation: "vertical",
				direction: undefined,
				previousItemKey: "ArrowUp",
				nextItemKey: "ArrowDown",
			},
		] as const;

		describe.each(keyboardNavigationCases)(
			"when focus is on a tab element in a $name tablist",
			({ orientation, direction, previousItemKey, nextItemKey }) => {
				async function setup(
					value: number,
					list: Record<string, unknown>,
					tabs: PartSpec[] = three(),
				) {
					const handleChange = vi.fn();
					const handleKeyDown = vi.fn();
					const result = await render(TabsFixture, {
						direction,
						fixedValue: value,
						root: { onValueChange: handleChange, orientation },
						list: { ...list, onkeydown: handleKeyDown },
						tabs,
					});
					return {
						...result,
						handleChange,
						handleKeyDown,
						tabs: page.getByRole("tab").elements() as HTMLElement[],
					};
				}

				async function press(tab: HTMLElement, key: string) {
					dispatch(tab, "keydown", { key });
					await flushMicrotasks();
				}

				describe(`${previousItemKey}`, () => {
					describe("with `activateOnFocus = false`", () => {
						it("moves focus to the last tab without activating it if focus is on the first tab", async () => {
							const { tabs, handleChange, handleKeyDown } = await setup(0, {
								activateOnFocus: false,
							});
							const [firstTab, , lastTab] = tabs;
							firstTab!.focus();
							await settle();

							await press(firstTab!, previousItemKey);

							expect(lastTab).toHaveFocus();
							expect(handleChange.mock.calls.length).toBe(0);
							expect(handleKeyDown.mock.calls.length).toBe(1);
							expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
						});

						it("moves focus to the previous tab without activating it", async () => {
							const { tabs, handleChange, handleKeyDown } = await setup(1, {
								activateOnFocus: false,
							});
							const [firstTab, secondTab] = tabs;
							secondTab!.focus();
							await settle();

							await press(secondTab!, previousItemKey);

							expect(firstTab).toHaveFocus();
							expect(handleChange.mock.calls.length).toBe(0);
							expect(handleKeyDown.mock.calls.length).toBe(1);
							expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
						});

						it("moves focus to a disabled tab without activating it", async () => {
							const { tabs, handleKeyDown } = await setup(2, { activateOnFocus: false }, three(1));
							const [, disabledTab, lastTab] = tabs;
							lastTab!.focus();
							await settle();

							await press(lastTab!, previousItemKey);

							expect(disabledTab).toHaveFocus();
							expect(handleKeyDown.mock.calls.length).toBe(1);
							expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
						});
					});

					describe("with `activateOnFocus = true`", () => {
						it("moves focus to the last tab while activating it if focus is on the first tab", async () => {
							const { tabs, handleChange, handleKeyDown } = await setup(0, {
								activateOnFocus: true,
							});
							const [firstTab, , lastTab] = tabs;
							firstTab!.focus();
							await settle();

							await press(firstTab!, previousItemKey);

							expect(lastTab).toHaveFocus();
							expect(handleChange.mock.calls.length).toBe(1);
							expect(handleChange.mock.calls[0]![0]).toBe(2);
							expect(handleKeyDown.mock.calls.length).toBe(1);
							expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
						});

						it("moves focus to the previous tab while activating it", async () => {
							const { tabs, handleChange, handleKeyDown } = await setup(1, {
								activateOnFocus: true,
							});
							const [firstTab, secondTab] = tabs;
							secondTab!.focus();
							await settle();

							await press(secondTab!, previousItemKey);

							expect(firstTab).toHaveFocus();
							expect(handleChange.mock.calls.length).toBe(1);
							expect(handleChange.mock.calls[0]![0]).toBe(0);
							expect(handleKeyDown.mock.calls.length).toBe(1);
							expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
						});
					});

					it("moves focus to a disabled tab without activating it", async () => {
						const { tabs, handleKeyDown } = await setup(2, {}, three(1));
						const [, disabledTab, lastTab] = tabs;
						lastTab!.focus();
						await settle();

						await press(lastTab!, previousItemKey);

						expect(disabledTab).toHaveFocus();
						expect(handleKeyDown.mock.calls.length).toBe(1);
						expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
					});
				});

				describe(`${nextItemKey}`, () => {
					describe("with `activateOnFocus = false`", () => {
						it("moves focus to the first tab without activating it if focus is on the last tab", async () => {
							const { tabs, handleChange, handleKeyDown } = await setup(2, {
								activateOnFocus: false,
							});
							const [firstTab, , lastTab] = tabs;
							lastTab!.focus();
							await settle();

							await press(lastTab!, nextItemKey);

							expect(firstTab).toHaveFocus();
							expect(handleChange.mock.calls.length).toBe(0);
							expect(handleKeyDown.mock.calls.length).toBe(1);
							expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
						});

						it("moves focus to the next tab without activating it", async () => {
							const { tabs, handleChange, handleKeyDown } = await setup(1, {
								activateOnFocus: false,
							});
							const [, secondTab, lastTab] = tabs;
							secondTab!.focus();
							await settle();

							await press(secondTab!, nextItemKey);

							expect(lastTab).toHaveFocus();
							expect(handleChange.mock.calls.length).toBe(0);
							expect(handleKeyDown.mock.calls.length).toBe(1);
							expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
						});

						it("moves focus to a disabled tab without activating it", async () => {
							const { tabs, handleChange, handleKeyDown } = await setup(
								0,
								{ activateOnFocus: false },
								three(1),
							);
							const [firstTab, disabledTab, thirdTab] = tabs;
							firstTab!.focus();
							await settle();

							await press(firstTab!, nextItemKey);

							expect(disabledTab).toHaveFocus();
							expect(handleChange.mock.calls.length).toBe(0);
							expect(handleKeyDown.mock.calls.length).toBe(1);
							expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);

							await press(disabledTab!, nextItemKey);
							expect(thirdTab).toHaveFocus();
						});
					});

					describe("with `activateOnFocus = true`", () => {
						it("moves focus to the first tab while activating it if focus is on the last tab", async () => {
							const { tabs, handleChange, handleKeyDown } = await setup(2, {
								activateOnFocus: true,
							});
							const [firstTab, , lastTab] = tabs;
							lastTab!.focus();
							await settle();

							await press(lastTab!, nextItemKey);

							expect(firstTab).toHaveFocus();
							expect(handleChange.mock.calls.length).toBe(1);
							expect(handleChange.mock.calls[0]![0]).toBe(0);
							expect(handleKeyDown.mock.calls.length).toBe(1);
							expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
						});

						it("moves focus to the next tab while activating it", async () => {
							const { tabs, handleChange, handleKeyDown } = await setup(1, {
								activateOnFocus: true,
							});
							const [, secondTab, lastTab] = tabs;
							secondTab!.focus();
							await settle();

							await press(secondTab!, nextItemKey);

							expect(lastTab).toHaveFocus();
							expect(handleChange.mock.calls.length).toBe(1);
							expect(handleChange.mock.calls[0]![0]).toBe(2);
							expect(handleKeyDown.mock.calls.length).toBe(1);
							expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
						});
					});

					it("moves focus to a disabled tab without activating it", async () => {
						const { tabs, handleChange, handleKeyDown } = await setup(0, {}, three(1));
						const [firstTab, disabledTab, thirdTab] = tabs;
						firstTab!.focus();
						await settle();

						await press(firstTab!, nextItemKey);

						expect(disabledTab).toHaveFocus();
						expect(handleChange.mock.calls.length).toBe(0);
						expect(handleKeyDown.mock.calls.length).toBe(1);
						expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);

						await press(disabledTab!, nextItemKey);
						expect(thirdTab).toHaveFocus();
					});
				});

				describe("modifier keys", () => {
					// Dispatched: WebKit takes Control or Meta with an arrow key as a browser shortcut and
					// leaves the page. The modifier's keydown, then the arrow's with its flag, then the keyup.
					const chord = (tab: HTMLElement, modifier: string, key: string) => {
						const flags = {
							shiftKey: modifier === "Shift",
							ctrlKey: modifier === "Control",
							altKey: modifier === "Alt",
							metaKey: modifier === "Meta",
						};
						dispatch(tab, "keydown", { key: modifier, ...flags });
						dispatch(tab, "keydown", { key, ...flags });
						dispatch(tab, "keyup", { key: modifier });
					};

					it.each([
						{ modifierKey: "Shift" },
						{ modifierKey: "Control" },
						{ modifierKey: "Alt" },
						{ modifierKey: "Meta" },
					])(
						"does not move focus when modifier key: $modifierKey is pressed",
						async ({ modifierKey }) => {
							const { tabs, handleChange, handleKeyDown } = await setup(0, {});
							const [firstTab] = tabs;

							await userEvent.keyboard("[Tab]");
							expect(firstTab).toHaveFocus();

							chord(firstTab!, modifierKey, nextItemKey);
							expect(firstTab).toHaveFocus();
							expect(handleChange.mock.calls.length).toBe(0);
							expect(handleKeyDown.mock.calls.length).toBe(2);

							chord(firstTab!, modifierKey, previousItemKey);
							expect(firstTab).toHaveFocus();
							expect(handleChange.mock.calls.length).toBe(0);
							expect(handleKeyDown.mock.calls.length).toBe(4);
						},
					);
				});
			},
		);

		describe("when focus is on a tab regardless of orientation", () => {
			async function setup(value: number, list: Record<string, unknown>, tabs = three()) {
				const handleChange = vi.fn();
				const handleKeyDown = vi.fn();
				await render(TabsFixture, {
					fixedValue: value,
					root: { onValueChange: handleChange },
					list: { ...list, onkeydown: handleKeyDown },
					tabs,
				});
				return {
					handleChange,
					handleKeyDown,
					tabs: page.getByRole("tab").elements() as HTMLElement[],
				};
			}

			describe("Home", () => {
				it("when `activateOnFocus = false`, moves focus to the first tab without activating it", async () => {
					const { tabs, handleChange, handleKeyDown } = await setup(2, { activateOnFocus: false });
					const [firstTab, , lastTab] = tabs;
					lastTab!.focus();
					await settle();

					dispatch(lastTab!, "keydown", { key: "Home" });
					await flushMicrotasks();

					expect(firstTab).toHaveFocus();
					expect(handleChange.mock.calls.length).toBe(0);
					expect(handleKeyDown.mock.calls.length).toBe(1);
					expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
				});

				it("when `activateOnFocus = true`, moves focus to the first tab while activating it", async () => {
					const { tabs, handleChange, handleKeyDown } = await setup(2, { activateOnFocus: true });
					const [firstTab, , lastTab] = tabs;
					lastTab!.focus();
					await settle();

					dispatch(lastTab!, "keydown", { key: "Home" });
					await flushMicrotasks();

					expect(firstTab).toHaveFocus();
					expect(handleChange.mock.calls.length).toBe(1);
					expect(handleChange.mock.calls[0]![0]).toBe(0);
					expect(handleKeyDown.mock.calls.length).toBe(1);
					expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
				});

				it.each([{ activateOnFocus: false }, { activateOnFocus: true }])(
					"when `activateOnFocus = $activateOnFocus`, moves focus to a disabled tab without activating it",
					async ({ activateOnFocus }) => {
						const { tabs, handleChange, handleKeyDown } = await setup(
							2,
							{ activateOnFocus },
							three(0),
						);
						const [disabledTab, , lastTab] = tabs;
						lastTab!.focus();
						await settle();

						dispatch(lastTab!, "keydown", { key: "Home" });
						await flushMicrotasks();

						expect(disabledTab).toHaveFocus();
						expect(handleChange.mock.calls.length).toBe(0);
						expect(handleKeyDown.mock.calls.length).toBe(1);
						expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
					},
				);
			});

			describe("End", () => {
				it("when `activateOnFocus = false`, moves focus to the last tab without activating it", async () => {
					const { tabs, handleChange, handleKeyDown } = await setup(0, { activateOnFocus: false });
					const [firstTab, , lastTab] = tabs;
					firstTab!.focus();
					await settle();

					dispatch(firstTab!, "keydown", { key: "End" });
					await flushMicrotasks();

					expect(lastTab).toHaveFocus();
					expect(handleChange.mock.calls.length).toBe(0);
					expect(handleKeyDown.mock.calls.length).toBe(1);
					expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
				});

				it("when `activateOnFocus = true`, moves focus to the last tab while activating it", async () => {
					const { tabs, handleChange, handleKeyDown } = await setup(0, { activateOnFocus: true });
					const [firstTab, , lastTab] = tabs;
					firstTab!.focus();
					await settle();

					dispatch(firstTab!, "keydown", { key: "End" });
					await flushMicrotasks();

					expect(lastTab).toHaveFocus();
					expect(handleChange.mock.calls.length).toBe(1);
					expect(handleChange.mock.calls[0]![0]).toBe(2);
					expect(handleKeyDown.mock.calls.length).toBe(1);
					expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
				});

				it.each([{ activateOnFocus: false }, { activateOnFocus: true }])(
					"when `activateOnFocus = $activateOnFocus`, moves focus to a disabled tab without activating it",
					async ({ activateOnFocus }) => {
						const { tabs, handleChange, handleKeyDown } = await setup(
							0,
							{ activateOnFocus },
							three(2),
						);
						const [firstTab, , disabledTab] = tabs;
						firstTab!.focus();
						await settle();

						dispatch(firstTab!, "keydown", { key: "End" });
						await flushMicrotasks();

						expect(disabledTab).toHaveFocus();
						expect(handleChange.mock.calls.length).toBe(0);
						expect(handleKeyDown.mock.calls.length).toBe(1);
						expect(handleKeyDown.mock.calls[0]![0]).toHaveProperty("defaultPrevented", true);
					},
				);
			});
		});

		it("should allow to focus first tab when there are no active tabs", async () => {
			await render(TabsFixture, { root: { defaultValue: 0 }, tabs: [{}, {}] });

			expect(
				page
					.getByRole("tab")
					.elements()
					.map((tab) => tab.getAttribute("tabIndex")),
			).toEqual(["0", "-1"]);
		});
	});

	describe("highlight synchronization on external value change relative to focus", () => {
		it.each([true, false])(
			"keeps controlled async activation and focus aligned with activateOnFocus=%s",
			async (activateOnFocus) => {
				const onValueChange = vi.fn();
				await render(RootAsyncControlled, { activateOnFocus, onValueChange });
				const [firstTab, disabledTab, thirdTab] = page.getByRole("tab").elements() as HTMLElement[];

				firstTab!.focus();
				await settle();
				await userEvent.keyboard("{ArrowRight}");
				expect(disabledTab).toHaveFocus();
				expect(firstTab).toHaveAttribute("aria-selected", "true");

				await userEvent.keyboard("{ArrowRight}");
				expect(thirdTab).toHaveFocus();

				// Without activateOnFocus, focusing the tab must not select it until Enter is pressed.
				expect(onValueChange.mock.calls).toEqual(activateOnFocus ? [[2]] : []);
				if (!activateOnFocus) {
					await userEvent.keyboard("{Enter}");
				}

				await vi.waitFor(() => expect(thirdTab).toHaveAttribute("aria-selected", "true"));
				expect(thirdTab).toHaveFocus();
				expect(onValueChange).toHaveBeenCalledWith(2);
			},
		);

		it("when focus is outside the tablist, highlight follows the new active tab (tabIndex=0 moves)", async () => {
			const screen = await render(TabsFixture, {
				fixedValue: 0,
				list: { activateOnFocus: false },
				tabs: three(),
			});

			const [firstTab, secondTab, thirdTab] = page.getByRole("tab").elements() as HTMLElement[];

			expect(firstTab!.tabIndex).toBe(0);

			await screen.rerender({ fixedValue: 2 });
			await flushMicrotasks();

			expect(firstTab!.tabIndex).toBe(-1);
			expect(secondTab!.tabIndex).toBe(-1);
			expect(thirdTab!.tabIndex).toBe(0);

			await screen.rerender({ fixedValue: 1 });
			await flushMicrotasks();

			expect(firstTab!.tabIndex).toBe(-1);
			expect(secondTab!.tabIndex).toBe(0);
			expect(thirdTab!.tabIndex).toBe(-1);
		});

		it("when focus is inside the tablist, highlight stays put on external change and arrow keys continue from the focused tab", async () => {
			const screen = await render(TabsFixture, {
				fixedValue: 0,
				list: { activateOnFocus: false },
				tabs: [{ text: "Tab 1" }, { text: "Tab 2" }, { text: "Tab 3" }],
			});

			const [firstTab, secondTab, thirdTab] = page.getByRole("tab").elements() as HTMLElement[];

			firstTab!.focus();
			await settle();
			expect(firstTab).toHaveProperty("tabIndex", 0);

			await screen.rerender({ fixedValue: 2 });
			await flushMicrotasks();

			// Highlight should not change (still on first tab), but selection did
			expect(firstTab!.tabIndex).toBe(0);
			expect(secondTab!.tabIndex).toBe(-1);
			expect(thirdTab!.tabIndex).toBe(-1);
			expect(firstTab).toHaveAttribute("aria-selected", "false");
			expect(thirdTab).toHaveAttribute("aria-selected", "true");

			// Arrow navigation should continue from the highlighted tab
			dispatch(firstTab!, "keydown", { key: "ArrowRight" });
			await flushMicrotasks();

			expect(secondTab).toHaveFocus();
			// Selection remains the externally-set tab since activateOnFocus=false
			expect(thirdTab).toHaveAttribute("aria-selected", "true");
			expect(secondTab).toHaveAttribute("aria-selected", "false");
		});
	});
});

describe("<Tabs.Root /> keys a tablist doesn't move with", () => {
	async function setup(options: { orientation?: "horizontal" | "vertical"; rtl?: boolean } = {}) {
		const handleChange = vi.fn();
		const handleListKeyDown = vi.fn();
		const handleRootKeyDown = vi.fn();
		await render(TabsFixture, {
			direction: options.rtl ? "rtl" : undefined,
			fixedValue: 0,
			root: {
				onValueChange: handleChange,
				orientation: options.orientation,
				onkeydown: handleRootKeyDown,
			},
			list: { onkeydown: handleListKeyDown },
			tabs: three(),
		});
		const tabs = page.getByRole("tab").elements() as HTMLElement[];
		tabs[0]!.focus();
		await settle();
		return { tabs, handleChange, handleListKeyDown, handleRootKeyDown };
	}

	it.each([
		{ orientation: "horizontal", keys: ["ArrowDown", "ArrowUp"] },
		{ orientation: "vertical", keys: ["ArrowRight", "ArrowLeft"] },
	] as const)(
		"leaves the arrows across a $orientation tablist alone",
		async ({ orientation, keys }) => {
			const { tabs, handleListKeyDown } = await setup({ orientation });
			for (const key of keys) {
				await userEvent.keyboard(`{${key}}`);
				await settle();
				expect(tabs[0]).toHaveFocus();
			}
			expect(handleListKeyDown.mock.calls.map(([event]) => event.defaultPrevented)).toEqual([
				false,
				false,
			]);
		},
	);

	it("keeps Up and Down in a vertical right-to-left tablist", async () => {
		const { tabs } = await setup({ orientation: "vertical", rtl: true });
		await userEvent.keyboard("{ArrowDown}");
		await settle();
		expect(tabs[1]).toHaveFocus();
		await userEvent.keyboard("{ArrowUp}");
		await settle();
		expect(tabs[0]).toHaveFocus();
		await userEvent.keyboard("{ArrowLeft}");
		await settle();
		expect(tabs[0]).toHaveFocus();
	});

	it("lets a key that moves nothing reach the page, its default kept", async () => {
		const { tabs, handleRootKeyDown } = await setup();
		await userEvent.keyboard("{PageDown}");
		await userEvent.keyboard("a");
		await settle();
		expect(tabs[0]).toHaveFocus();
		expect(
			handleRootKeyDown.mock.calls.map(([event]) => [event.key, event.defaultPrevented]),
		).toEqual([
			["PageDown", false],
			["a", false],
		]);
	});

	it("keeps an arrow that moves the focus from the elements around the list", async () => {
		const { tabs, handleRootKeyDown } = await setup();
		await userEvent.keyboard("{ArrowRight}");
		await settle();
		expect(tabs[1]).toHaveFocus();
		expect(handleRootKeyDown).not.toHaveBeenCalled();
	});

	it.each([
		{ modifier: "ctrlKey", key: "Home" },
		{ modifier: "metaKey", key: "End" },
	] as const)(
		"doesn't go to an end with $key while $modifier is held",
		async ({ modifier, key }) => {
			const { tabs } = await setup();
			tabs[1]!.focus();
			await settle();
			// Dispatched: WebKit takes Control or Meta with Home or End as a browser shortcut.
			dispatch(tabs[1]!, "keydown", { key, [modifier]: true });
			await flushMicrotasks();
			expect(tabs[1]).toHaveFocus();
		},
	);
});
