import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import type { MenuRootChangeEventDetails } from "../../../src/index.js";
import { drawMenu } from "../../kit/kit-menu.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MenuStates from "./fixtures/menu-states.svelte";

type StatesProps = Omit<ComponentProps<typeof MenuStates>, "told">;

/** The menu, with every state its parts were given in `told`. */
async function draw(props: StatesProps = {}) {
	const told: Record<string, object[]> = {};
	const menu = await drawScreen(MenuStates, { ...props, told });
	return {
		...menu,
		/** The state `part` was given last. */
		last: (part: string) => told[part]?.at(-1),
		/** Each other value of `key` in the states `part` was given, in order. */
		history: (part: string, key: string) =>
			(told[part] ?? [])
				.map((state) => (state as Record<string, unknown>)[key])
				.filter((value, index, all) => index === 0 || value !== all[index - 1]),
		forget: () => {
			for (const states of Object.values(told)) {
				states.length = 0;
			}
		},
	};
}

const keepsMounted = (open: boolean, details: MenuRootChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};

describe("Menu's parts", () => {
	it("are told whether the menu is open", async () => {
		const { focus, press, last } = await draw({ root: { onOpenChange: keepsMounted } });
		expect(last("Trigger")).toEqual({ open: false, disabled: false });
		await focus("trigger");
		await press("Enter");
		const parts = ["Trigger", "Backdrop", "Positioner", "Popup", "Arrow"];
		for (const part of parts) {
			expect(last(part)).toMatchObject({ open: true });
		}
		await press("Escape");
		for (const part of parts) {
			expect(last(part)).toMatchObject({ open: false });
		}
	});

	it("are told the side and the alignment of the popup, and whether it is a submenu's", async () => {
		const { focus, press, last } = await draw();
		await focus("trigger");
		await press("Up");
		for (const part of ["Positioner", "Popup", "Arrow"]) {
			expect(last(part)).toMatchObject({ side: "bottom", align: "center" });
		}
		expect(last("Popup")).toMatchObject({ nested: false });
		await press("Right");
		expect(last("submenu's Popup")).toMatchObject({
			nested: true,
			side: "inline-end",
			align: "start",
		});
	});

	it("that are items are told whether they are highlighted, ticked and open", async () => {
		const { focus, press, last } = await draw();
		await focus("trigger");
		await press("Enter");
		expect(last("CheckboxItem")).toEqual({ disabled: false, highlighted: true, checked: false });
		await press("Enter");
		expect(last("CheckboxItem")).toEqual({ disabled: false, highlighted: true, checked: true });
		await press("Down");
		expect(last("CheckboxItem")).toMatchObject({ highlighted: false });
		expect(last("RadioItem")).toEqual({ disabled: false, highlighted: true, checked: true });
		expect(last("SubmenuTrigger")).toEqual({ disabled: false, highlighted: false, open: false });
		await press("Up");
		await press("Up");
		await press("Right");
		expect(last("SubmenuTrigger")).toEqual({ disabled: false, highlighted: false, open: true });
	});

	it("are told that they are disabled, each on its own or all with the menu", async () => {
		const { props, act, last } = await draw({ open: true, disabled: true });
		for (const part of ["CheckboxItem", "RadioGroup", "RadioItem", "SubmenuTrigger"]) {
			expect(last(part)).toMatchObject({ disabled: true });
		}
		expect(last("Trigger")).toMatchObject({ disabled: false });
		props.disabled = false;
		await act();
		expect(last("CheckboxItem")).toMatchObject({ disabled: false });
		props.root = { disabled: true };
		await act();
		for (const part of ["Trigger", "CheckboxItem", "RadioItem", "SubmenuTrigger"]) {
			expect(last(part)).toMatchObject({ disabled: true });
		}
	});

	it("are told that the popup and the backdrop come and go, for a frame each", async () => {
		const { click, press, history, forget } = await draw();
		await click("trigger");
		for (const part of ["Popup", "Backdrop"]) {
			expect(history(part, "transitionStatus").slice(-2)).toEqual(["starting", undefined]);
		}
		forget();
		await press("Escape");
		for (const part of ["Popup", "Backdrop"]) {
			expect(history(part, "transitionStatus")).toContain("ending");
		}
	});

	describe("`instant`", () => {
		it.each(["Enter", "Down"] as const)('is "click" for an opening by %s', async (key) => {
			const { focus, press, last } = await draw();
			await focus("trigger");
			await press(key);
			expect(last("Popup")).toMatchObject({ instant: "click" });
			expect(last("Positioner")).toMatchObject({ instant: "click" });
			expect(last("Viewport")).toMatchObject({ instant: "click" });
		});

		it('is "click" for a submenu that Enter opens', async () => {
			const { focus, press, last } = await draw();
			await focus("trigger");
			await press("Up");
			await press("Enter");
			expect(last("submenu's Popup")).toMatchObject({ open: true, instant: "click" });
		});

		it('is "dismiss" for a close by Escape', async () => {
			const { act, click, press, last, app } = await draw({ root: { onOpenChange: keepsMounted } });
			await click("trigger");
			await press("Escape");
			expect(last("Popup")).toMatchObject({ open: false, instant: "dismiss" });
			await act(app.unmount);
		});

		it("is nothing for an opening by a click", async () => {
			const { click, last } = await draw();
			await click("trigger");
			expect(last("Popup")).toMatchObject({ open: true, instant: undefined });
		});
	});
});

describe("Menu.CheckboxItemIndicator and Menu.RadioItemIndicator", () => {
	it("are there only while their item is ticked", async () => {
		const { click, find, linesOf } = await draw();
		await click("trigger");
		expect(find("mark wrap")).toBeUndefined();
		expect(linesOf("mark light")).toEqual(["on"]);
		await click("item wrap");
		expect(linesOf("mark wrap")).toEqual(["on"]);
		await click("item dark");
		expect(find("mark light")).toBeUndefined();
	});

	it("stay one element with `keepMounted`, and say whether their item is ticked", async () => {
		const { click, find, linesOf, last } = await draw({ keepMounted: true });
		await click("trigger");
		const mark = find("mark wrap");
		expect(linesOf("mark wrap")).toEqual(["off"]);
		await click("item wrap");
		expect(linesOf("mark wrap")).toEqual(["on"]);
		expect(find("mark wrap")).toBe(mark);
		expect(last("CheckboxItemIndicator")).toMatchObject({
			checked: true,
			highlighted: expect.any(Boolean),
			transitionStatus: undefined,
		});
		await click("item dark");
		expect(linesOf("mark light")).toEqual(["off"]);
	});
});

describe("the app's own handlers", () => {
	it("on each part run beside the menu's", async () => {
		const heard: string[] = [];
		const hear = (name: string) => () => void heard.push(name);
		const { log, focus, press, click, hover } = await drawMenu({
			root: { modal: false },
			trigger: {
				onFocus: hear("trigger focus"),
				onKeyDown: hear("trigger key"),
				onMouseDown: hear("trigger press"),
				onMouseMove: hear("trigger move"),
			},
			popup: {
				onFocus: hear("popup focus"),
				onMouseMove: hear("popup move"),
				onMouseDown: hear("popup press"),
			},
			list: { onMouseDown: hear("list press") },
			backdrop: { onMouseDown: hear("backdrop press") },
			items: ["Copy", "Cut"].map((label) => ({
				label,
				props: {
					onMouseMove: hear(`${label} move`),
					onMouseOut: hear(`${label} out`),
					onMouseDown: hear(`${label} press`),
				},
			})),
		});
		/** What was heard since the last call. */
		const since = () => heard.splice(0);
		await focus("trigger");
		await press("Enter");
		expect(since()).toEqual(expect.arrayContaining(["trigger focus", "trigger key"]));
		await press("Escape");
		await hover("trigger");
		await click("trigger");
		expect(since()).toEqual(
			expect.arrayContaining(["trigger move", "trigger press", "popup focus"]),
		);
		await hover("item Copy");
		await hover("item Cut");
		expect(since()).toEqual(
			expect.arrayContaining(["Copy move", "popup move", "Copy out", "Cut move"]),
		);
		await click("item Cut");
		expect(since()).toEqual(expect.arrayContaining(["Cut press", "list press", "popup press"]));
		expect(log.slice(-2)).toEqual(["Cut", "false:item-press"]);
		await click("trigger");
		await click("backdrop", 35);
		expect(since()).toContain("backdrop press");
	});
});
