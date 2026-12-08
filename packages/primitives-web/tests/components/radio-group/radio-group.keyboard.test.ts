// RadioGroup's keys: Space chooses the focused radio and Enter doesn't, the arrow keys move focus
// and choose the radio they reach (wrapping at the ends, along both axes, swapped in a
// right-to-left DirectionProvider), the arrows a modifier stops, and which radio holds the tab stop.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import RadioGroupDemo, { type RadioSpec } from "./fixtures/radio-group-demo.svelte";
import RadioGroupInField from "./fixtures/radio-group-in-field.svelte";

/** A radio with `value`, test id `testid` and these props. */
function radio(value: unknown, testid?: string, props: Record<string, unknown> = {}): RadioSpec {
	return { props: { value, "data-testid": testid, ...props } };
}

/** A radio rendered through a native `<button>`. */
function buttonRadio(value: unknown, testid: string, props: Record<string, unknown> = {}) {
	return { ...radio(value, testid, props), render: "button" } satisfies RadioSpec;
}

/** Focuses `testid`'s element from a script, as a test's starting point. */
function focus(testid: string) {
	(page.getByTestId(testid).element() as HTMLElement).focus();
}

const tabStops = () =>
	page
		.getByRole("radio")
		.elements()
		.filter((element) => element.getAttribute("tabindex") === "0");

/** The `tabindex` of each radio by test id, hidden ones included. */
const tabIndexes = (...testids: string[]) =>
	testids.map((testid) =>
		document.querySelector(`[data-testid="${testid}"]`)?.getAttribute("tabindex"),
	);

describe("RadioGroup", () => {
	describe("Space and Enter", () => {
		it("chooses the focused radio with Space, on its keyup", async () => {
			const handleChange = vi.fn();
			const screen = await render(RadioGroupDemo, {
				group: { onValueChange: handleChange },
				radios: [radio("a", "item")],
			});
			focus("item");
			await expect.element(screen.getByTestId("item")).toHaveFocus();

			await userEvent.keyboard("[Space>]");
			expect(handleChange).not.toHaveBeenCalled();

			await userEvent.keyboard("[/Space]");
			expect(handleChange).toHaveBeenCalledOnce();
			expect(handleChange).toHaveBeenLastCalledWith("a", expect.anything());
		});

		it("doesn't choose the focused radio with Enter", async () => {
			const handleChange = vi.fn();
			const screen = await render(RadioGroupDemo, {
				group: { onValueChange: handleChange },
				radios: [radio("a", "item")],
			});
			const item = screen.getByTestId("item");
			focus("item");
			await expect.element(item).toHaveFocus();

			await userEvent.keyboard("{Enter}");

			expect(handleChange).not.toHaveBeenCalled();
			await expect.element(item).toHaveAttribute("aria-checked", "false");
		});
	});

	describe("the arrow keys", () => {
		it("choose the radio they move focus to, and touch the field", async () => {
			const screen = await render(RadioGroupInField, {
				radios: [radio("a", "a"), radio("b", "b")],
			});
			const group = screen.getByRole("radiogroup");
			const a = screen.getByTestId("a");
			const b = screen.getByTestId("b");

			focus("a");

			await expect.element(group).not.toHaveAttribute("data-touched");
			await expect.element(a).toHaveAttribute("aria-checked", "false");

			await userEvent.keyboard("{ArrowDown}");

			await expect.element(a).toHaveAttribute("aria-checked", "false");
			await expect.element(b).toHaveFocus();
			await expect.element(b).toHaveAttribute("aria-checked", "true");
			await expect.element(group).toHaveAttribute("data-touched", "");
		});

		it.each([
			{ scenario: "metaKey", modifier: "Meta" },
			{ scenario: "ctrlKey", modifier: "Control" },
			{ scenario: "altKey", modifier: "Alt" },
			{ scenario: "single", modifier: undefined },
		])(
			"don't choose a radio on refocus after an arrow that moved nothing ($scenario)",
			async ({ scenario, modifier }) => {
				const onValueChange = vi.fn();
				const screen = await render(RadioGroupDemo, {
					outside: true,
					group: { onValueChange },
					radios: [
						radio("a", undefined, { "aria-label": "A" }),
						radio("b", undefined, { "aria-label": "B", disabled: scenario === "single" }),
					],
				});
				const element = screen.getByRole("radio", { name: "A" });
				(element.element() as HTMLElement).focus();

				await userEvent.keyboard(
					modifier ? `{${modifier}>}{ArrowDown}{/${modifier}}` : "{ArrowDown}",
				);

				await expect.element(element).toHaveFocus();
				await expect.element(element).toHaveAttribute("aria-checked", "false");

				await userEvent.tab();
				await expect.element(screen.getByRole("textbox", { name: "Outside" })).toHaveFocus();

				await userEvent.tab({ shift: true });
				await expect.element(element).toHaveFocus();
				await expect.element(element).toHaveAttribute("aria-checked", "false");
				expect(onValueChange).not.toHaveBeenCalled();
			},
		);

		describe.each([
			{
				direction: "ltr",
				name: "left-to-right",
				horizontalNextKey: "ArrowRight",
				horizontalPrevKey: "ArrowLeft",
			},
			{
				direction: "rtl",
				name: "right-to-left",
				horizontalNextKey: "ArrowLeft",
				horizontalPrevKey: "ArrowRight",
			},
		] as const)("in a $name group", ({ direction, horizontalNextKey, horizontalPrevKey }) => {
			it("move focus along both axes, wrapping at the ends, and Tab leaves and comes back", async () => {
				const screen = await render(RadioGroupDemo, {
					direction,
					outside: true,
					radios: [radio("a", "a"), radio("b", "b"), radio("c", "c")],
				});
				const a = screen.getByTestId("a");
				const b = screen.getByTestId("b");
				const c = screen.getByTestId("c");
				const after = screen.getByTestId("after");

				focus("a");
				await expect.element(a).toHaveFocus();

				await userEvent.keyboard("{ArrowDown}");
				await expect.element(b).toHaveFocus();

				await userEvent.keyboard("{ArrowDown}");
				await expect.element(c).toHaveFocus();

				await userEvent.keyboard("{ArrowDown}");
				await expect.element(a).toHaveFocus();

				await userEvent.keyboard("{ArrowUp}");
				await expect.element(c).toHaveFocus();

				await userEvent.keyboard("{ArrowUp}");
				await expect.element(b).toHaveFocus();

				await userEvent.keyboard("{ArrowUp}");
				await expect.element(a).toHaveFocus();

				await userEvent.keyboard(`{${horizontalPrevKey}}`);
				await expect.element(c).toHaveFocus();

				await userEvent.keyboard(`{${horizontalNextKey}}`);
				await expect.element(a).toHaveFocus();

				await userEvent.tab();
				await expect.element(after).toHaveFocus();

				await userEvent.tab({ shift: true });
				await expect.element(a).toHaveFocus();

				await userEvent.keyboard(`{${horizontalPrevKey}}`);
				await expect.element(c).toHaveFocus();

				await userEvent.tab({ shift: true });
				await userEvent.tab();
				await expect.element(c).toHaveFocus();
			});

			it("move focus with Shift held", async () => {
				const screen = await render(RadioGroupDemo, {
					direction,
					radios: [radio("a", "a"), radio("b", "b"), radio("c", "c")],
				});
				const a = screen.getByTestId("a");
				const b = screen.getByTestId("b");
				const c = screen.getByTestId("c");

				await userEvent.tab();
				await expect.element(a).toHaveFocus();

				await userEvent.keyboard(`{Shift>}{${horizontalNextKey}}`);
				await expect.element(b).toHaveFocus();

				await userEvent.keyboard("{Shift>}{ArrowDown}");
				await expect.element(c).toHaveFocus();
			});
		});
	});

	describe("the tab stop", () => {
		it("is on the checked radio at first", async () => {
			const screen = await render(RadioGroupDemo, {
				group: { defaultValue: "b" },
				radios: [radio("a", "radio-a"), radio("b", "radio-b")],
			});

			await expect.element(screen.getByTestId("radio-a")).not.toHaveAttribute("tabindex", "0");
			await expect.element(screen.getByTestId("radio-b")).toHaveAttribute("tabindex", "0");
		});

		it("moves to the checked radio when the radio holding it is removed", async () => {
			const radios = (showLast: boolean) => [
				{ key: "a", ...radio("a", "a") },
				{ key: "b", ...radio("b", "b") },
				{ key: "c", ...radio("c", "c"), show: showLast },
			];
			const screen = await render(RadioGroupDemo, { fixedValue: "b", radios: radios(true) });

			focus("b");
			await userEvent.keyboard("{ArrowDown}");

			await expect.element(screen.getByTestId("c")).toHaveAttribute("tabindex", "0");

			await screen.rerender({ radios: radios(false) });

			await expect.element(screen.getByTestId("a")).toHaveAttribute("tabindex", "-1");
			await expect.element(screen.getByTestId("b")).toHaveAttribute("tabindex", "0");
		});

		describe("in a disabled group", () => {
			it("is on no radio, so Tab passes the group", async () => {
				const screen = await render(RadioGroupDemo, {
					outside: true,
					group: { disabled: true },
					radios: [radio("a", "a"), radio("b", "b")],
				});

				await expect.element(screen.getByTestId("a")).toHaveAttribute("tabindex", "-1");
				await expect.element(screen.getByTestId("b")).toHaveAttribute("tabindex", "-1");

				await userEvent.tab();
				await expect.element(screen.getByTestId("before")).toHaveFocus();

				await userEvent.tab();
				await expect.element(screen.getByTestId("after")).toHaveFocus();
			});

			it("yields to a radio's own tabindex prop", async () => {
				const screen = await render(RadioGroupDemo, {
					group: { disabled: true },
					radios: [radio("a", "a", { tabindex: 0 })],
				});

				await expect.element(screen.getByTestId("a")).toHaveAttribute("tabindex", "0");
			});
		});

		it("stays on an enabled radio when only one radio is disabled", async () => {
			const screen = await render(RadioGroupDemo, {
				radios: [radio("a", "a", { disabled: true }), radio("b", "b")],
			});

			await expect.element(screen.getByTestId("a")).toHaveAttribute("tabindex", "-1");
			await expect.element(screen.getByTestId("b")).toHaveAttribute("tabindex", "0");
		});

		describe("when the checked radio is disabled", () => {
			it.each([
				{ name: "first radio", checked: "a", disabled: ["a"], tabStop: "b" },
				{ name: "second radio", checked: "b", disabled: ["b"], tabStop: "a" },
				{ name: "leading disabled radios", checked: "b", disabled: ["a", "b"], tabStop: "c" },
			])("moves to the first enabled radio ($name)", async ({ checked, disabled, tabStop }) => {
				const screen = await render(RadioGroupDemo, {
					group: { defaultValue: checked },
					radios: ["a", "b", "c"].map((value) =>
						radio(value, value, { disabled: disabled.includes(value) }),
					),
				});

				await expect.element(screen.getByTestId(tabStop)).toHaveAttribute("tabindex", "0");
				expect(tabStops()).toHaveLength(1);
			});

			it("keeps the group in the tab order when the radio is a native button", async () => {
				const screen = await render(RadioGroupDemo, {
					outside: true,
					group: { defaultValue: "a" },
					radios: [buttonRadio("a", "a", { disabled: true }), buttonRadio("b", "b")],
				});

				focus("before");
				await expect.element(screen.getByTestId("before")).toHaveFocus();

				await userEvent.tab();

				await expect.element(screen.getByTestId("b")).toHaveFocus();
			});

			it("moves to the checked native button radio once it is enabled", async () => {
				const radios = (disabledB: boolean) => [
					buttonRadio("a", "a", { disabled: true }),
					buttonRadio("b", "b", { disabled: disabledB }),
				];
				const screen = await render(RadioGroupDemo, {
					outside: true,
					group: { defaultValue: "b" },
					radios: radios(true),
				});
				await expect.element(screen.getByTestId("b")).toBeDisabled();

				await screen.rerender({ radios: radios(false) });
				await expect.element(screen.getByTestId("b")).not.toBeDisabled();
				await expect.element(screen.getByTestId("b")).toHaveAttribute("tabindex", "0");

				focus("before");
				await expect.element(screen.getByTestId("before")).toHaveFocus();

				await userEvent.tab();

				await expect.element(screen.getByTestId("b")).toHaveFocus();
			});
		});

		it("stays on the checked radio alone when every radio is disabled", async () => {
			const screen = await render(RadioGroupDemo, {
				group: { defaultValue: "b" },
				radios: [radio("a", "a", { disabled: true }), radio("b", "b", { disabled: true })],
			});

			await expect.element(screen.getByTestId("a")).toHaveAttribute("tabindex", "-1");
			await expect.element(screen.getByTestId("b")).toHaveAttribute("tabindex", "0");
		});

		it("follows the checked radio as radios become disabled and enabled", async () => {
			const radios = (enabled: string[]) =>
				["a", "b"].map((value) => radio(value, value, { disabled: !enabled.includes(value) }));
			const screen = await render(RadioGroupDemo, {
				group: { defaultValue: "b" },
				radios: radios([]),
			});
			await expect.poll(() => tabIndexes("a", "b")).toEqual(["-1", "0"]);

			await screen.rerender({ radios: radios(["a"]) });
			await expect.poll(() => tabIndexes("a", "b")).toEqual(["0", "-1"]);

			await screen.rerender({ radios: radios(["a", "b"]) });
			await expect.poll(() => tabIndexes("a", "b")).toEqual(["-1", "0"]);

			await screen.rerender({ radios: radios(["a"]) });
			await expect.poll(() => tabIndexes("a", "b")).toEqual(["0", "-1"]);
		});

		it("lets Tab reach the first enabled radio past a disabled checked native button", async () => {
			const screen = await render(RadioGroupDemo, {
				outside: true,
				group: { defaultValue: "b" },
				radios: [
					buttonRadio("a", "a", { disabled: true }),
					buttonRadio("b", "b", { disabled: true }),
					buttonRadio("c", "c"),
				],
			});
			await expect.poll(() => tabIndexes("a", "b", "c")).toEqual(["-1", "-1", "0"]);

			focus("before");
			await userEvent.tab();

			await expect.element(screen.getByTestId("c")).toHaveFocus();
			await expect.element(screen.getByTestId("b")).toHaveAttribute("aria-checked", "true");
		});

		it("moves off a disabled checked radio to an enabled one while the group has no box", async () => {
			await render(RadioGroupDemo, {
				group: { defaultValue: "a", style: "display: contents" },
				radios: [
					radio("a", "a", { disabled: true }),
					radio("b", "b", { style: "display: none" }),
					radio("c", "c"),
				],
			});

			await expect.poll(() => tabIndexes("a", "b", "c")).toEqual(["-1", "-1", "0"]);
		});

		it("skips disabled and hidden radios while the whole group is hidden", async () => {
			await render(RadioGroupDemo, {
				group: { defaultValue: "a", hidden: true },
				radios: [
					radio("a", "a", { disabled: true }),
					radio("b", "b", { hidden: true }),
					radio("c", "c"),
				],
			});

			await expect.poll(() => tabIndexes("a", "b", "c")).toEqual(["-1", "-1", "0"]);
		});

		it("stays on a radio focused as it mounts, over the checked one", async () => {
			const screen = await render(RadioGroupDemo, {
				group: { defaultValue: "a" },
				radios: [radio("a", "a"), radio("b", "b", { autofocus: true })],
			});

			await expect.element(screen.getByTestId("b")).toHaveFocus();
			await expect.poll(() => tabIndexes("a", "b")).toEqual(["-1", "0"]);
		});

		describe("when the value changes from outside the group", () => {
			it("moves to the newly checked radio", async () => {
				const screen = await render(RadioGroupDemo, {
					outside: true,
					group: { value: "a" },
					radios: [radio("a", "a"), radio("b", "b")],
				});
				await expect.element(screen.getByTestId("a")).toHaveAttribute("tabindex", "0");

				await screen.rerender({ group: { value: "b" } });
				focus("before");
				await userEvent.tab();

				await expect.element(screen.getByTestId("b")).toHaveFocus();
			});

			it.each([
				{ name: "first", from: ["a", "c"], to: ["b", "c"] },
				{ name: "last", from: ["c", "a"], to: ["c", "b"] },
			])(
				"moves to a newly mounted checked radio that replaces the $name radio",
				async ({ from, to }) => {
					const keyed = (values: string[]) =>
						values.map((value) => ({ key: value, ...radio(value, value) }));
					const screen = await render(RadioGroupDemo, {
						outside: true,
						group: { value: "a" },
						radios: keyed(from),
					});
					await expect.element(screen.getByTestId("a")).toHaveAttribute("tabindex", "0");

					await screen.rerender({ group: { value: "b" }, radios: keyed(to) });
					focus("before");
					await userEvent.tab();

					await expect.element(screen.getByTestId("b")).toHaveFocus();
				},
			);

			it("stays on the focused radio", async () => {
				const screen = await render(RadioGroupDemo, {
					outside: true,
					group: { value: "b" },
					radios: [radio("a", "a"), radio("b", "b")],
				});
				focus("before");
				await userEvent.tab();
				await expect.element(screen.getByTestId("b")).toHaveFocus();

				await screen.rerender({ group: { value: "a" } });

				await expect.element(screen.getByTestId("a")).toHaveAttribute("aria-checked", "true");
				expect(tabIndexes("a", "b")).toEqual(["-1", "0"]);
			});
		});

		it("stays on a checked radio that is read-only", async () => {
			const screen = await render(RadioGroupDemo, {
				group: { defaultValue: "b" },
				radios: [radio("a", "a"), radio("b", "b", { readOnly: true })],
			});

			await expect.element(screen.getByTestId("a")).toHaveAttribute("tabindex", "-1");
			await expect.element(screen.getByTestId("b")).toHaveAttribute("tabindex", "0");
		});
	});
});
