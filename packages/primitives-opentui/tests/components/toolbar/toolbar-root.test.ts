import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import { drawToolbar } from "../../kit/kit-toolbar.js";
import ToolbarInFieldset from "./fixtures/toolbar-in-fieldset.svelte";

const PRESSED = ["Undo", "Bold", "Right", "Help"];

describe("Toolbar.Root", () => {
	it("lays its items out in a row, or in a column when it is vertical", async () => {
		const { props, act, linesOf } = await drawToolbar();
		expect(linesOf("toolbar")).toEqual(["Undo  Redo  Bold | Left Right Help 12"]);
		props.direction = "rtl";
		await act();
		expect(linesOf("toolbar")).toEqual(["12     Help  Right Left| Bold  Redo  Undo"]);
		props.root = { orientation: "vertical" };
		await act();
		expect(linesOf("toolbar")).toEqual([
			"Undo",
			"Redo",
			"Bold",
			"---",
			"Left",
			"Right",
			"Help",
			"12",
		]);
	});

	it("turns off everything in it but links with `disabled`", async () => {
		const { props, act, click, focus, press, type, textIn, linesOf, told } = await drawToolbar({
			root: { disabled: true },
		});
		for (const id of PRESSED) {
			await click(id);
			await focus(id);
			await press("Enter");
		}
		await focus("Size");
		await type("3");
		expect(told()).toEqual(["Help", "Help"]);
		expect(textIn("Size")).toBe("12");
		expect(linesOf("toolbar")![0]).toContain("(Undo)  (Redo)  (Bold)");
		props.root = {};
		await act();
		for (const id of PRESSED) {
			await click(id);
		}
		expect(told()).toEqual(["Undo", "Bold", "align:Right", "Help"]);
	});

	it.each([
		{ by: "a disabled fieldset around it", off: { disabled: true } },
		{ by: "a disabled group around its items", off: { isGroupOff: true } },
	])("is turned off by $by, but for links", async ({ off }) => {
		const { props, act, click, focus, type, textIn, told } = await drawEntry(
			ToolbarInFieldset,
			off,
		);
		const useAll = async () => {
			for (const id of ["Bold", "Left", "Help"]) {
				await click(id);
			}
			await focus("Size");
			await type("3");
			return [...told(), textIn("Size")];
		};
		expect(await useAll()).toEqual(["Help", ""]);
		props.disabled = false;
		props.isGroupOff = false;
		await act();
		expect(await useAll()).toEqual(["Bold", "align:Left", "Help", "3"]);
	});

	it("gives focus to its link alone in a fieldset that is off, as a browser does", async () => {
		const { props, act, focus, press, focused } = await drawEntry(ToolbarInFieldset, {
			disabled: true,
		});
		const tabTo = async () => {
			await focus("before");
			await press("Tab");
			return focused();
		};
		const goOn = async () => {
			await press("Right");
			return focused();
		};
		expect([await tabTo(), await goOn()]).toEqual(["Help", "Help"]);
		props.disabled = false;
		await act();
		expect([await tabTo(), await goOn(), await goOn()]).toEqual(["Help", "Size", "Bold"]);
		props.disabled = true;
		await act();
		expect([await tabTo(), await goOn()]).toEqual(["Help", "Help"]);
	});

	it("tells its parts what their state is", async () => {
		const told: Record<string, object[]> = {};
		const { props, act } = await drawToolbar({
			group: { disabled: true },
			tools: [{ name: "Undo", props: { focusableWhenDisabled: false } }],
			told,
		});
		const last = (part: string) => told[part]!.at(-1);
		const orientation = "horizontal";
		expect(last("Root")).toEqual({ disabled: false, orientation });
		expect(last("Group")).toEqual({ disabled: true, orientation });
		expect(last("Button Undo")).toEqual({ disabled: false, focusable: false, orientation });
		expect(last("Button Bold")).toEqual({ disabled: true, focusable: true, orientation });
		expect(last("Link")).toEqual({ orientation });
		props.root = { orientation: "vertical", disabled: true };
		await act();
		for (const part of ["Root", "Group", "Button Undo", "Link"]) {
			expect(last(part)).toMatchObject({ orientation: "vertical" });
		}
		expect(last("Button Undo")).toMatchObject({ disabled: true });
	});
});

describe("Toolbar.Group", () => {
	it("turns off the items in it alone with `disabled`", async () => {
		const { click, visit, told } = await drawToolbar({ group: { disabled: true } });
		for (const id of ["Undo", "Bold", "Right"]) {
			await click(id);
		}
		expect(told()).toEqual(["Undo", "align:Right"]);
		expect(await visit("Redo", "Right", 1)).toEqual(["Bold"]);
	});
});

describe("Toolbar.Separator", () => {
	it("lies across the toolbar, unless the app says how", async () => {
		const { props, act, linesOf } = await drawToolbar();
		expect(linesOf("separator")).toEqual(["|"]);
		props.root = { orientation: "vertical" };
		await act();
		expect(linesOf("separator")).toEqual(["---"]);
		props.separator = { orientation: "vertical" };
		await act();
		expect(linesOf("separator")).toEqual(["|"]);
	});
});
