// Tabs.List and the keys it leaves alone: the arrows across its orientation, a key that moves
// nothing, an end with Control or Meta held, and the arrows it keeps from the elements around it.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import TabsFixture, { type PartSpec } from "./fixtures/tabs-demo.svelte";

/** Three tabs. */
const three = (): PartSpec[] => [0, 1, 2].map(() => ({ props: {} }));

describe("<Tabs.List /> keys it doesn't move with", () => {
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
			await settle();
			expect(tabs[1]).toHaveFocus();
		},
	);
});
