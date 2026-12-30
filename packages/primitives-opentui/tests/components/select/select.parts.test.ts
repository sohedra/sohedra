import { elementOf } from "@sohedra/svelte-opentui";
import type { ComponentProps } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import type { SelectRootOpenChangeEventDetails } from "../../../src/index.js";
import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectInPopup from "./fixtures/select-in-popup.svelte";
import SelectStates from "./fixtures/select-states.svelte";
import SelectValueRef from "./fixtures/select-value-ref.svelte";

type StatesProps = Omit<ComponentProps<typeof SelectStates>, "told">;

/** The select, with every state its parts were given in `told`. */
async function draw(props: StatesProps = {}) {
	const told: Record<string, object[]> = {};
	const select = await drawSelect(SelectStates, { ...props, told });
	return {
		...select,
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

const keepsMounted = (open: boolean, details: SelectRootOpenChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};

describe("Select's parts", () => {
	it("are told whether the select is open", async () => {
		const { focus, press, last } = await draw({ root: { onOpenChange: keepsMounted } });
		expect(last("Trigger")).toMatchObject({ open: false });
		expect(last("Icon")).toEqual({ open: false });
		await focus("trigger");
		await press("Enter");
		const parts = ["Trigger", "Icon", "Backdrop", "Positioner", "Popup", "Arrow"];
		for (const part of parts) {
			expect(last(part)).toMatchObject({ open: true });
		}
		await press("Escape");
		for (const part of parts) {
			expect(last(part)).toMatchObject({ open: false });
		}
	});

	it("are told the side and the alignment of the popup", async () => {
		const { click, last } = await draw();
		await click("trigger");
		for (const part of ["Positioner", "Popup", "Arrow"]) {
			expect(last(part)).toMatchObject({ side: "bottom", align: "center" });
		}
		expect(last("Trigger")).toMatchObject({ popupSide: "bottom" });
	});

	it.each([
		{ name: "no value", props: {}, shows: true },
		{ name: "null", props: { value: null }, shows: true },
		{ name: "a value whose text is empty", props: { value: "" }, shows: true },
		{
			name: "null with a label in items",
			props: { value: null, root: { items: [{ value: null, label: "Any" }] } },
			shows: true,
		},
		{ name: "an empty list", props: { value: [], root: { multiple: true } }, shows: true },
		{ name: "a value", props: { value: "small" }, shows: false },
		{ name: "a list", props: { value: ["small"], root: { multiple: true } }, shows: false },
	])("say `placeholder: $shows` for $name", async ({ props, shows }) => {
		const { last } = await draw(props);
		expect(last("Trigger")).toMatchObject({ placeholder: shows });
		expect(last("Value")).toMatchObject({ placeholder: shows });
	});

	it("say that the select is read-only or disabled", async () => {
		const { props, act, last } = await draw({ root: { readOnly: true } });
		expect(last("Trigger")).toMatchObject({ readOnly: true, disabled: false });
		props.root = { disabled: true };
		await act();
		expect(last("Trigger")).toMatchObject({ readOnly: false, disabled: true });
	});

	describe("`transitionStatus`", () => {
		it("says that the popup and the backdrop come and go, for a frame each", async () => {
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

		it("says that a mark kept mounted comes and goes, and settles", async () => {
			const { props, act, click, history, last, forget } = await draw({
				value: "large",
				keepMounted: true,
			});
			await click("trigger");
			forget();
			props.value = "small";
			await act();
			expect(history("mark small", "transitionStatus")).toContain("starting");
			expect(last("mark small")).toEqual({ selected: true, transitionStatus: undefined });
			expect(last("mark large")).toEqual({ selected: false, transitionStatus: undefined });
		});
	});

	describe("`instant`", () => {
		it.each(["Enter", "Down"] as const)('is "click" for an opening by %s', async (key) => {
			const { focus, press, last } = await draw();
			await focus("trigger");
			await press(key);
			expect(last("Popup")).toMatchObject({ instant: "click" });
			expect(last("Positioner")).toMatchObject({ instant: "click" });
		});

		it('is "click" for a close by Enter on an item', async () => {
			const { click, press, last } = await draw({ root: { onOpenChange: keepsMounted } });
			await click("trigger");
			await press("Down");
			await press("Enter");
			expect(last("Popup")).toMatchObject({ open: false, instant: "click" });
		});

		it('is "dismiss" for a close by Escape, also of a popup whose `open` is the app\'s', async () => {
			const { act, click, press, last, app } = await draw({
				open: false,
				root: { onOpenChange: keepsMounted },
			});
			await click("trigger");
			await press("Escape");
			expect(last("Popup")).toMatchObject({ open: false, instant: "dismiss" });
			await act(app.unmount);
		});

		it("is nothing for an opening and a close by a click", async () => {
			const { click, last } = await draw({ root: { onOpenChange: keepsMounted } });
			await click("trigger");
			expect(last("Popup")).toMatchObject({ open: true, instant: undefined });
			await click("item small");
			expect(last("Popup")).toMatchObject({ open: false, instant: undefined });
		});

		it("is nothing any more once the app closes a popup that a key opened", async () => {
			const { props, act, focus, press, last } = await draw({
				open: false,
				root: { onOpenChange: keepsMounted },
			});
			await focus("trigger");
			await press("Enter");
			expect(last("Popup")).toMatchObject({ instant: "click" });
			props.open = true;
			await act();
			props.open = false;
			await act();
			expect(last("Popup")).toMatchObject({ open: false, instant: undefined });
		});

		it("is nothing any more once the app opens again what Escape closed", async () => {
			const { props, act, click, press, last } = await draw({
				open: false,
				root: { onOpenChange: keepsMounted },
			});
			await click("trigger");
			await press("Escape");
			props.open = true;
			await act();
			expect(last("Popup")).toMatchObject({ open: true, instant: undefined });
		});
	});
});

describe("Select.ItemIndicator", () => {
	it("is there only while its item is chosen", async () => {
		const { props, act, click, linesOf, find } = await draw({ value: "large" });
		await click("trigger");
		expect(linesOf("mark large")).toEqual(["on"]);
		expect(find("mark small")).toBeUndefined();
		props.value = "small";
		await act();
		expect(linesOf("mark small")).toEqual(["on"]);
		expect(find("mark large")).toBeUndefined();
	});

	it("stays one element with `keepMounted`, and says whether its item is chosen", async () => {
		const { props, act, click, linesOf, find } = await draw({ value: "large", keepMounted: true });
		await click("trigger");
		const mark = find("mark small");
		expect(linesOf("mark small")).toEqual(["off"]);
		props.value = "small";
		await act();
		expect(linesOf("mark small")).toEqual(["on"]);
		expect(find("mark small")).toBe(mark);
		props.value = "large";
		await act();
		expect(linesOf("mark small")).toEqual(["off"]);
		expect(find("mark small")).toBe(mark);
	});
});

describe("Select.Icon", () => {
	it("is a down arrow, or what the app puts in it", async () => {
		const { linesOf } = await draw();
		expect(linesOf("default icon")).toEqual(["▼"]);
		expect(linesOf("icon")).toEqual(["closed"]);
	});
});

describe("Select.Value", () => {
	it("is the element of its render snippet, given its props and state", async () => {
		const { find, linesOf } = await draw({ value: "small" });
		expect(find("value")).toBeDefined();
		expect(linesOf("value")).toEqual(["a size"]);
	});
});

describe("Select.Value's element", () => {
	it("takes the app's options, and is bound to ref until it is gone", async () => {
		const attached: unknown[] = [];
		const { app, props, act, find, boxOf } = await drawSelect(SelectValueRef, {
			onAttach: (element) => void attached.push(element),
		});
		expect(boxOf("value")[0]).toBe(3);
		expect(attached).toEqual([elementOf(find("value")!)]);
		expect(app.boundRef()).toBe(attached[0]);
		props.isShown = false;
		await act();
		expect(app.boundRef()).toBeNull();
	});

	it("is missed with a warning when its render snippet doesn't spread its props", async () => {
		const told = vi.spyOn(console, "warn").mockImplementation(() => {});
		onTestFinished(() => told.mockRestore());
		await drawSelect(SelectValueRef, { ignoresProps: true });
		expect(told).toHaveBeenCalledWith(
			"Sohedra: The render snippet must spread `props` onto an element.",
		);
	});
});

describe("Select.Portal", () => {
	it("draws the popup above all of the app, also from a popup with less room", async () => {
		const { click, listed, boxOf } = await drawSelect(SelectInPopup, {});
		await click("trigger");
		expect(listed()).toEqual(["Gala", "Fuji"]);
		const [panelX, panelY, panelWidth, panelHeight] = boxOf("panel");
		const [x, y, width, height] = boxOf("popup");
		expect(x + width).toBeGreaterThan(panelX + panelWidth);
		expect(y + height).toBeGreaterThan(panelY + panelHeight - 1);
	});
});

describe("Select.Separator", () => {
	it("is a horizontal line that neither the mouse nor Tab stops at", async () => {
		const { click, last, linesOf, find, focused } = await draw();
		await click("trigger");
		expect(last("Separator")).toEqual({ orientation: "horizontal" });
		expect(linesOf("separator")).toEqual(["--"]);
		await click("separator");
		expect(find("separator")!.focusable).toBe(false);
		expect(focused()).toBe("popup");
	});
});

describe("Select.Root's id", () => {
	it("is its trigger's", async () => {
		const { find } = await draw({ root: { id: "size" }, trigger: { id: undefined } });
		expect(find("size")?.focusable).toBe(true);
	});

	it("gives way to the trigger's own", async () => {
		const { find } = await draw({ root: { id: "size" }, trigger: { id: "own" } });
		expect(find("own")?.focusable).toBe(true);
		expect(find("size")).toBeUndefined();
	});
});

describe("the app's own handlers", () => {
	it("on each part run beside the select's", async () => {
		const heard: string[] = [];
		const hear = (name: string) => () => void heard.push(name);
		const { focus, press, click, hover, act, mouse, boxOf, label } = await drawSelect(SelectApp, {
			root: { modal: false },
			trigger: {
				onFocus: hear("trigger focus"),
				onKeyDown: hear("trigger key"),
				onMouseDown: hear("trigger press"),
			},
			popup: { onFocus: hear("popup focus"), onMouseMove: hear("popup move") },
			list: { onMouseDown: hear("list press") },
			backdrop: { onMouseDown: hear("backdrop press") },
			items: ["Apple", "Banana"].map((name) => ({
				value: name,
				label: name,
				props: {
					onMouseMove: hear(`${name} move`),
					onMouseOut: hear(`${name} out`),
					onMouseDown: hear(`${name} press`),
				},
			})),
		});
		/** What was heard since the last call. */
		const since = () => heard.splice(0);
		await focus("trigger");
		await press("Enter");
		expect(since()).toEqual(expect.arrayContaining(["trigger focus", "trigger key"]));
		await press("Escape");
		await click("trigger");
		expect(since()).toEqual(expect.arrayContaining(["trigger press", "popup focus"]));
		await hover("item Apple");
		await hover("item Banana");
		expect(since()).toEqual(
			expect.arrayContaining(["Apple move", "popup move", "Apple out", "Banana move"]),
		);
		await click("item Banana");
		expect(since()).toEqual(expect.arrayContaining(["Banana press", "list press"]));
		expect(label()).toBe("Banana");
		await click("trigger");
		const [, y, , height] = boxOf("popup");
		await act(() => mouse.click(30, y + height));
		expect(since()).toContain("backdrop press");
	});
});
