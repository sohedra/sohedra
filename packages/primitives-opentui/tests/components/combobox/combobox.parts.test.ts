import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import type { ComboboxRootOpenChangeEventDetails } from "../../../src/index.js";
import { drawCombobox } from "../../kit/kit-combobox.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ComboboxStates from "./fixtures/combobox-states.svelte";

type StatesProps = Omit<ComponentProps<typeof ComboboxStates>, "told">;
const CONTROLS = ["Input", "Trigger", "InputGroup"];

/** The combobox, with every state its parts were given in `told`. */
async function draw(props: StatesProps = {}) {
	const told: Record<string, object[]> = {};
	const screen = await drawScreen(ComboboxStates, { ...props, told });
	return {
		...screen,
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

const keepsMounted = (open: boolean, details: ComboboxRootOpenChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};

describe("Combobox's parts", () => {
	it("are told whether the combobox is open", async () => {
		const { focus, press, last } = await draw({
			keepMounted: true,
			root: { onOpenChange: keepsMounted },
		});
		const parts = [...CONTROLS, "Clear", "Backdrop", "Positioner", "Popup", "Arrow"];
		await focus("input");
		await press("Down");
		for (const part of parts) {
			expect(last(part)).toMatchObject({ open: true });
		}
		await press("Escape");
		for (const part of parts) {
			expect(last(part)).toMatchObject({ open: false });
		}
	});

	it("are told the popup's side, and that the list is empty", async () => {
		const { focus, press, type, last } = await draw();
		await focus("input");
		for (const part of CONTROLS) {
			expect(last(part)).toMatchObject({ popupSide: null, listEmpty: false });
		}
		await press("Down");
		for (const part of CONTROLS) {
			expect(last(part)).toMatchObject({ popupSide: "bottom", listEmpty: false });
		}
		expect(last("Popup")).toMatchObject({ side: "bottom", align: "center", empty: false });
		await type("zz");
		for (const part of CONTROLS) {
			expect(last(part)).toMatchObject({ listEmpty: true });
		}
		for (const part of ["Popup", "Positioner", "List"]) {
			expect(last(part)).toMatchObject({ empty: true });
		}
	});

	it("are told whether the combobox has a value", async () => {
		const { focus, press, last } = await draw({ keepMounted: true });
		for (const part of ["Trigger", "InputGroup"]) {
			expect(last(part)).toMatchObject({ placeholder: true });
		}
		expect(last("Clear")).toMatchObject({ visible: false });
		await focus("input");
		await press("Down");
		await press("Enter");
		for (const part of ["Trigger", "InputGroup"]) {
			expect(last(part)).toMatchObject({ placeholder: false });
		}
		expect(last("Clear")).toMatchObject({ visible: true });
	});

	it.each([{ inline: false }, { inline: true }])(
		"are told what the Field around them knows, inline=$inline",
		async ({ inline }) => {
			const { focus, last } = await draw({ root: { inline } });
			await focus("input");
			for (const part of CONTROLS) {
				expect(last(part)).toMatchObject({ focused: true, touched: false });
			}
		},
	);

	it("are told that a value must be chosen", async () => {
		const { props, act, last } = await draw({ root: { required: true } });
		expect(last("Input")).toMatchObject({ required: true });
		expect(last("Trigger")).toMatchObject({ required: true });
		props.root = {};
		await act();
		expect(last("Input")).toMatchObject({ required: false });
		expect(last("Trigger")).toMatchObject({ required: false });
	});

	it("are told that the combobox is read-only, or disabled, or that they are alone", async () => {
		const chipped = { chips: true, value: ["Small"], open: true };
		const readOnly = await draw({ ...chipped, root: { multiple: true, readOnly: true } });
		for (const part of [...CONTROLS, "Chip"]) {
			expect(readOnly.last(part)).toMatchObject({ readOnly: true, disabled: false });
		}
		const parts = [...CONTROLS, "Clear", "Chip", "ChipRemove", "item Small"];
		const disabled = await draw({ ...chipped, root: { multiple: true, disabled: true } });
		for (const part of parts) {
			expect(disabled.last(part)).toMatchObject({ disabled: true });
		}
		const alone = await draw({ ...chipped, root: { multiple: true }, disabled: true });
		for (const part of ["Input", "Trigger", "Clear", "item Small"]) {
			expect(alone.last(part)).toMatchObject({ disabled: true });
		}
		expect(alone.last("InputGroup")).toMatchObject({ disabled: false });
	});

	it("are told of an item that it is highlighted and chosen", async () => {
		const { focus, press, last } = await draw({ value: "Large" });
		await focus("input");
		await press("Down");
		expect(last("item Large")).toEqual({ disabled: false, selected: true, highlighted: true });
		await press("Up");
		expect(last("item Small")).toEqual({ disabled: false, selected: false, highlighted: true });
		expect(last("item Large")).toMatchObject({ highlighted: false });
	});

	it("say that the popup, the backdrop and the clear button come and go, for a frame each", async () => {
		const { app, act, focus, press, history, forget } = await draw({
			root: { onOpenChange: keepsMounted },
		});
		await focus("input");
		await press("Down");
		expect(history("Popup", "transitionStatus")).toEqual(["starting", undefined]);
		expect(history("Backdrop", "transitionStatus")).toEqual(["starting", undefined]);
		await press("Enter");
		expect(history("Clear", "transitionStatus")).toEqual(["starting", undefined]);
		forget();
		await press("Down");
		await press("Escape");
		expect(history("Popup", "transitionStatus").at(-1)).toBe("ending");
		await act(app.unmount);
	});

	describe("`instant`", () => {
		it('is "click" for a choice by Enter, "dismiss" for Escape, and nothing for the mouse', async () => {
			for (const { close, instant } of [
				{ close: "Enter", instant: "click" },
				{ close: "Escape", instant: "dismiss" },
				{ close: "click", instant: undefined },
			] as const) {
				const { focus, press, click, last } = await draw({ root: { onOpenChange: keepsMounted } });
				await focus("input");
				await press("Down");
				await (close === "click" ? click("item Large") : press(close));
				expect(last("Popup")).toMatchObject({ open: false, instant });
			}
		});
	});
});

describe("Combobox.ItemIndicator", () => {
	it("is there only while its item is chosen, or always with `keepMounted`", async () => {
		const { find, linesOf, props, act } = await draw({ open: true, value: "Small" });
		expect(linesOf("mark Small")).toEqual(["on"]);
		expect(find("mark Large")).toBeUndefined();
		const mark = find("mark Small");
		props.keepMounted = true;
		props.value = "Large";
		await act();
		expect(find("mark Small")).toBe(mark);
		expect(linesOf("mark Small")).toEqual(["off"]);
		expect(linesOf("mark Large")).toEqual(["on"]);
	});
});

describe("Combobox.Icon", () => {
	it("is a down arrow by itself", async () => {
		const { linesOf } = await draw();
		expect(linesOf("icon")).toEqual(["▼"]);
	});
});

describe("Combobox.Portal", () => {
	it("draws the popup above all of the app", async () => {
		const { focus, press, screen, boxOf } = await drawCombobox({ positioner: { sideOffset: 8 } });
		await focus("input");
		await press("Down");
		const [, y] = boxOf("after");
		expect(screen().join("\n")).toContain("Apple");
		expect(boxOf("popup")[1]).toBeLessThanOrEqual(y);
		expect(boxOf("popup")[1] + boxOf("popup")[3]).toBeGreaterThan(y);
	});
});

describe("Combobox.Separator", () => {
	it("is a horizontal line that neither the arrows nor Tab stop at", async () => {
		const { focus, press, focused, last, linesOf } = await draw();
		await focus("input");
		await press("Down");
		expect(last("Separator")).toEqual({ orientation: "horizontal" });
		expect(linesOf("separator")).toEqual(["--"]);
		await press("Down");
		expect(last("item Large")).toMatchObject({ highlighted: true });
		await press("Down");
		expect(last("item Large")).toMatchObject({ highlighted: false });
		await press("Tab");
		expect(focused()).not.toBe("separator");
	});
});

describe("Combobox.Root's id", () => {
	it("is its trigger's while the input is in the popup, and gives way to the trigger's own", async () => {
		const { find, props, act } = await drawCombobox({
			inside: true,
			root: { id: "fruit" },
			trigger: { id: undefined },
		});
		expect(find("fruit")).toBeDefined();
		props.trigger = { id: "own" };
		await act();
		expect(find("own")).toBeDefined();
		expect(find("fruit")).toBeUndefined();
	});
});
