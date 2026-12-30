import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import MenubarDemo from "./fixtures/menubar-demo.svelte";

async function draw(props: ComponentProps<typeof MenubarDemo> = {}) {
	const bar = await drawEntry(MenubarDemo, props);
	return {
		...bar,
		/** The menus on the screen. */
		open: () =>
			["file", "recent", "edit", "view"].filter((id) => bar.linesOf(`${id}-popup`) !== null),
	};
}

describe("Menubar", () => {
	it("is one stop for Tab: the trigger that had the focus last", async () => {
		const { focus, press, focused } = await draw();
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("file");
		await press("Right");
		await press("Tab");
		expect(focused()).toBe("after");
		await press("Tab", { shift: true });
		expect(focused()).toBe("edit");
	});

	it("is reached past a first menu that is disabled", async () => {
		const { focus, press, focused, open, click } = await draw({ isFileDisabled: true });
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("edit");
		await press("Left");
		expect(focused()).toBe("view");
		await click("file");
		expect(open()).toEqual([]);
	});

	it.each(["Enter", "Space", "Down"] as const)(
		"opens a menu with %s, on its first item",
		async (key) => {
			const { focus, press, focused, open } = await draw();
			await focus("edit");
			await press(key);
			expect(open()).toEqual(["edit"]);
			expect(focused()).toBe("undo");
		},
	);

	it("closes with Tab from an open menu, or a submenu, on to what is after it", async () => {
		const { focus, press, focused, open } = await draw();
		await focus("edit");
		await press("Down");
		await press("Tab");
		expect(open()).toEqual([]);
		expect(focused()).toBe("after");
		await focus("file");
		await press("Down");
		await press("Down");
		await press("Right");
		expect(open()).toEqual(["file", "recent"]);
		await press("Tab");
		expect(open()).toEqual([]);
		expect(focused()).toBe("after");
	});

	it("closes one level for each Escape", async () => {
		const { focus, press, focused, open } = await draw();
		await focus("file");
		await press("Down");
		await press("Down");
		await press("Right");
		await press("Escape");
		expect(open()).toEqual(["file"]);
		expect(focused()).toBe("recent");
		await press("Escape");
		expect(open()).toEqual([]);
		expect(focused()).toBe("file");
	});

	it("goes from the last menu nowhere with `loopFocus={false}`, closed and open", async () => {
		const { focus, press, focused, open } = await draw({ loopFocus: false });
		await focus("file");
		await press("Left");
		expect(focused()).toBe("file");
		await focus("view");
		await press("Right");
		expect(focused()).toBe("view");
		await press("Down");
		await press("Right");
		expect(open()).toEqual(["view"]);
		expect(focused()).toBe("zoom");
	});

	describe("right to left", () => {
		it("stands the other way around, and the arrows go the way they point", async () => {
			const { boxOf, focus, press, focused, open } = await draw({ direction: "rtl" });
			expect(boxOf("view")[0]).toBeLessThan(boxOf("edit")[0]);
			expect(boxOf("edit")[0]).toBeLessThan(boxOf("file")[0]);
			await focus("file");
			await press("Left");
			expect(focused()).toBe("edit");
			await press("Down");
			await press("Right");
			expect(open()).toEqual(["file"]);
		});

		it("opens and closes a submenu with the other arrows", async () => {
			const { focus, press, focused, open } = await draw({ direction: "rtl" });
			await focus("file");
			await press("Down");
			await press("Down");
			await press("Left");
			expect(focused()).toBe("notes");
			await press("Right");
			expect(open()).toEqual(["file"]);
			expect(focused()).toBe("recent");
		});
	});

	describe("with orientation vertical", () => {
		it("opens a menu beside its trigger with Right, and closes it with Left", async () => {
			const { focus, press, focused, open, boxOf } = await draw({ orientation: "vertical" });
			await focus("edit");
			await press("Right");
			expect(open()).toEqual(["edit"]);
			expect(focused()).toBe("undo");
			const [x, y, width] = boxOf("edit");
			expect(boxOf("edit-popup").slice(0, 2)).toEqual([x + width, y]);
			await press("Left");
			expect(open()).toEqual([]);
			expect(focused()).toBe("edit");
		});

		it("keeps the vertical arrows in an open menu", async () => {
			const { focus, press, focused, open } = await draw({ orientation: "vertical" });
			await focus("file");
			await press("Right");
			await press("Up");
			expect(focused()).toBe("recent");
			await press("Down");
			expect(focused()).toBe("new");
			expect(open()).toEqual(["file"]);
		});
	});

	it("follows the orientation as the app changes it", async () => {
		const { props, act, focus, press, focused, boxOf } = await draw();
		expect(boxOf("edit")[1]).toBe(boxOf("file")[1]);
		props.orientation = "vertical";
		await act();
		expect(boxOf("edit")[1]).toBe(boxOf("file")[1] + 1);
		await focus("file");
		await press("Down");
		expect(focused()).toBe("edit");
	});
});
