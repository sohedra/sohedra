import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import { drawToolbar } from "../../kit/kit-toolbar.js";
import ToolbarInTrigger from "./fixtures/toolbar-in-trigger.svelte";
import ToolbarWithControls from "./fixtures/toolbar-with-controls.svelte";

/** The buttons, and what each says when it is pressed. */
const CONTROLS = [
	["wrap", "wrap:true"],
	["mute", "mute:true"],
	["left", "align:left"],
	["right", "align:right"],
] as const;
const ORDER = ["wrap", "mute", "left", "right", "share", "more", "size"];

const draw = (props: ComponentProps<typeof ToolbarWithControls> = {}) =>
	drawEntry(ToolbarWithControls, props);

describe("Toolbar.Button", () => {
	it("is pressed by a click, Enter and Space, and takes the focus", async () => {
		const { click, press, focused, told } = await drawToolbar();
		await click("Redo");
		expect(focused()).toBe("Redo");
		await press("Enter");
		await press("Space");
		expect(told()).toEqual(["Redo", "Redo", "Redo"]);
	});

	it("is pressed by nothing while it is disabled, and keeps the focus as it becomes so", async () => {
		const { props, act, focus, press, click, focused, told } = await drawToolbar();
		await focus("Undo");
		props.tools = [{ name: "Undo", props: { disabled: true } }];
		await act();
		await press("Enter");
		await press("Space");
		await click("Undo");
		expect(told()).toEqual([]);
		expect(focused()).toBe("Undo");
		await press("Right");
		expect(focused()).toBe("Bold");
	});
});

describe("Toolbar.Link", () => {
	it("is pressed by a click and Enter, and its press goes where the app says", async () => {
		const { click, focus, press, told } = await drawToolbar();
		await click("Help");
		await focus("Help");
		await press("Enter");
		expect(told()).toEqual(["Help", "Help"]);
	});
});

describe("other components as a toolbar's items", () => {
	it("are items of the toolbar, one by one", async () => {
		const { focus, press, focused } = await draw();
		await focus("wrap");
		const seen = [focused()];
		for (let i = 1; i < ORDER.length; i++) {
			await press("Right");
			seen.push(focused());
		}
		expect(seen).toEqual(ORDER);
	});

	it.each(CONTROLS)("work as themselves: %s says %s", async (id, says) => {
		const { click, focus, press, told } = await draw();
		await click(id);
		expect(told()).toEqual([says]);
		await focus(id);
		await press("Enter");
		await press("Space");
		expect(told()).toHaveLength(2);
	});

	it("open a dialog, whose keys leave the toolbar where it is", async () => {
		const { click, press, focused, told } = await draw();
		await click("share");
		expect(focused()).toBe("link");
		await press("Right");
		expect(focused()).toBe("link");
		await press("Escape");
		expect(focused()).toBe("share");
		await press("Right");
		expect(focused()).toBe("more");
		expect(told()).toEqual(["dialog:true", "dialog:false"]);
	});

	it("still take focus while they are disabled, and do nothing", async () => {
		const { click, focus, press, focused, told } = await draw({ disabled: true });
		for (const id of ORDER.slice(0, -1)) {
			await click(id);
			await focus(id);
			expect(focused()).toBe(id);
			await press("Enter");
			await press("Down");
		}
		expect(told()).toEqual([]);
	});

	it("may be disabled themselves", async () => {
		const { focus, press, click, focused, told } = await draw({ isFixed: true });
		await focus("wrap");
		await click("size");
		await press("Up");
		expect(focused()).toBe("wrap");
		expect(told()).toEqual([]);
	});

	it("have a key of their own before a vertical toolbar moves with it", async () => {
		const heard: string[] = [];
		const { find, focus, press, focused, told } = await draw({ orientation: "vertical" });
		await focus("size");
		find("size")!.on("focused", () => void heard.push("size"));
		await press("Up");
		await press("Down");
		expect(focused()).toBe("size");
		expect(told()).toEqual(["size:6", "size:5"]);
		await focus("more");
		await press("Down");
		expect(focused()).toBe("copy");
		expect(told()).toEqual(["menu:true"]);
		expect(heard).toEqual([]);
	});
});

describe("a toolbar's button that another part is rendered as", () => {
	it("takes focus while that part is off, and does nothing", async () => {
		const { props, act, click, focus, press, focused, linesOf, told } = await drawEntry(
			ToolbarInTrigger,
			{},
		);
		await focus("before");
		const path = [];
		for (const key of ["Tab", "Enter", "Right", "Right", "Tab"] as const) {
			await press(key);
			path.push(focused());
		}
		expect(path).toEqual(["more", "more", "two", "more", "after"]);
		await click("more");
		expect([told(), linesOf("more")]).toEqual([[], ["(More)"]]);
		props.disabled = false;
		await act();
		await click("more");
		expect([told(), linesOf("more")]).toEqual([["more:true"], ["More"]]);
	});

	it("is passed by the arrows then with `focusableWhenDisabled={false}`", async () => {
		const { props, act, focus, press, focused } = await drawEntry(ToolbarInTrigger, {
			hasFirst: true,
		});
		await focus("one");
		await press("Right");
		expect(focused()).toBe("more");
		props.focusableWhenDisabled = false;
		await act();
		await focus("one");
		await press("Right");
		expect(focused()).toBe("two");
		await press("Left");
		expect(focused()).toBe("one");
	});

	it("is passed by the arrows then if it is a toggle, which says that it is off", async () => {
		const { focus, press, focused, linesOf } = await drawEntry(ToolbarInTrigger, {});
		await focus("two");
		await press("Right");
		expect([focused(), linesOf("pin")]).toEqual(["more", ["(Pin)"]]);
	});

	it("is an item of the toolbar though that part takes no focus itself", async () => {
		const { focus, press, focused } = await drawEntry(ToolbarInTrigger, { hasStepper: true });
		await focus("two");
		await press("Right");
		expect(focused()).toBe("up");
		await press("Right");
		expect(focused()).toBe("more");
	});
});
