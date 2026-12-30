import { describe, expect, it } from "vitest";

import { type Desktop, typeIn } from "../../kit/kit-focus.js";
import { byId, classesOf } from "../../kit/kit-screen.js";
import { holdTimers } from "../../kit/kit-time.js";
import {
	drawDesktop,
	drawPhone,
	drawRenderedDesktop,
	select,
	walk,
} from "../../kit/kit-toolbar.js";

holdTimers();

const press = async (desktop: Desktop, key: string) => (await walk(desktop, key, 1))[0];

describe("A toolbar's text field", () => {
	it("keeps an arrow until its caret is at the end it goes to", async () => {
		const { desktop } = await drawDesktop({}, "size");
		await select(1);
		expect(await press(desktop, "ArrowLeft")).toBe("size");
		expect(await press(desktop, "ArrowRight")).toBe("size");
		await select(0);
		expect(await press(desktop, "ArrowRight")).toBe("size");
		expect(await press(desktop, "ArrowLeft")).toBe("help");
		await desktop.focus(byId("size"));
		await select(2);
		expect(await press(desktop, "ArrowLeft")).toBe("size");
		expect(await press(desktop, "ArrowRight")).toBe("undo");
	});

	it("starts with its caret at the end of its text, as Lynx has it and doesn't tell", async () => {
		const { desktop } = await drawDesktop({}, "size");
		expect(await press(desktop, "ArrowRight")).toBe("undo");
		expect(await press(desktop, "ArrowLeft")).toBe("size");
		expect(await press(desktop, "ArrowLeft")).toBe("size");
		await select(0);
		expect(await press(desktop, "ArrowLeft")).toBe("help");
	});

	it("knows the text the user typed, and the one the app wrote", async () => {
		const { desktop, rerender } = await drawDesktop({}, "size");
		await typeIn(byId("size"), "34");
		await select(2);
		expect(await press(desktop, "ArrowRight")).toBe("size");
		await select(4);
		expect(await press(desktop, "ArrowRight")).toBe("undo");
		await desktop.focus(byId("size"));
		await rerender({ size: { value: "123456" } });
		await select(4);
		expect(await press(desktop, "ArrowRight")).toBe("size");
	});

	it("keeps an arrow while some of its text is selected, or Shift selects", async () => {
		const { desktop } = await drawDesktop({}, "size");
		await select(0, 2);
		expect(await press(desktop, "ArrowRight")).toBe("size");
		await select(2);
		await desktop.press("ArrowRight", { shiftKey: true });
		expect(desktop.focused).toBe("size");
	});

	it("lets an arrow go on while it is off, and takes no text", async () => {
		const { desktop, rerender } = await drawDesktop({ size: { disabled: true } }, "size");
		await select(1);
		expect(classesOf("size")).toContain("ui-disabled");
		expect(byId("size").attribute("readonly")).toBe(true);
		expect(await press(desktop, "ArrowRight")).toBe("undo");
		await rerender({ size: { disabled: true, focusableWhenDisabled: false } });
		expect(byId("size").attribute("disabled")).toBe(true);
		expect(await press(desktop, "ArrowLeft")).toBe("help");
		await rerender({ size: {} });
		expect(byId("size").attribute("readonly")).not.toBe(true);
	});

	it.each([{ disabled: true }, { format: { disabled: true } }, { size: { disabled: true } }])(
		"takes no text on a phone with %o",
		async (props) => {
			await drawPhone(props);
			await expect(typeIn(byId("size"), "3")).rejects.toThrow("readonly or disabled");
		},
	);
});

describe("A number field in a toolbar", () => {
	it("steps with the arrows that a vertical toolbar goes along", async () => {
		const { desktop } = await drawRenderedDesktop({ orientation: "vertical" }, "size");
		expect(await press(desktop, "ArrowUp")).toBe("size");
		expect(byId("size").text).toBe("13");
	});

	it("goes on along a horizontal toolbar from the ends of its text", async () => {
		const { desktop } = await drawRenderedDesktop({}, "size");
		await select(1);
		expect(await press(desktop, "ArrowRight")).toBe("size");
		await select(2);
		expect(await press(desktop, "ArrowRight")).toBe("help");
	});

	it("is off, or read-only, as it says itself", async () => {
		const { rerender } = await drawRenderedDesktop({ number: { disabled: true } });
		expect(byId("size").attribute("disabled")).toBe(true);
		await rerender({ number: { readOnly: true } });
		expect(byId("size").attribute("disabled")).toBe(false);
		expect(byId("size").attribute("readonly")).toBe(true);
	});
});
