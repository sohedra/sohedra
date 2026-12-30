import { describe, expect, it } from "vitest";

import { ContextMenu } from "../../../src/index.js";
import { drawContextMenu, RIGHT } from "../../kit/kit-context-menu.js";
import { drawEntry } from "../../kit/kit-entry.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ContextMenuBesidePopups from "./fixtures/context-menu-beside-popups.svelte";
import ContextMenuMisplaced from "./fixtures/context-menu-misplaced.svelte";

/** As a terminal sends them: Shift+F10, and the menu key. */
const KEYS = [
	{ name: "Shift+F10", sequence: "\u001b[21;2~" },
	{ name: "the menu key", sequence: "\u001b[29~" },
];
/** How long the button must be held for its release to count. */
const HELD_MS = 550;

describe("ContextMenu.Trigger", () => {
	it("opens the menu as the right button goes down, and says so", async () => {
		const { hold, shown, linesOf, told } = await drawContextMenu();
		await hold("files", { dx: 10, button: RIGHT });
		expect(shown()).not.toBeNull();
		expect(linesOf("files")![0]).toBe("Files*");
		expect(told()).toEqual(["true:trigger-press"]);
	});

	it("opens it neither for the other buttons nor for a click beside it", async () => {
		const { hold, letGo, click, rightClick, shown } = await drawContextMenu();
		await click("files", 10);
		await hold("files", { dx: 10, button: 1 });
		await letGo("files", { dx: 10, button: 1 });
		await rightClick("before");
		expect(shown()).toBeNull();
	});

	it("leaves the main button to what is in it", async () => {
		const { click, told } = await drawContextMenu();
		await click("notes.txt");
		expect(told()).toEqual(["notes.txt"]);
	});

	it("leaves its press to what is around it too, such as a panel that a press picks", async () => {
		const { rightClick, told } = await drawContextMenu({ hearsPresses: true });
		await rightClick("files");
		expect(told()).toEqual(["true:trigger-press", "press 2"]);
	});

	it("opens nothing when the app prevents its press", async () => {
		const { rightClick, shown } = await drawContextMenu({
			trigger: { onMouseDown: (event) => event.preventSohedraHandler() },
		});
		await rightClick("files");
		expect(shown()).toBeNull();
	});

	it("leaves a click on one that is in it to that", async () => {
		const { rightClick, find, shown, told } = await drawContextMenu({ row: {} });
		await rightClick("notes.txt");
		expect(find("row popup")).toBeDefined();
		expect(shown()).toBeNull();
		expect(told()).toEqual(["row:true:trigger-press"]);
	});

	describe("a right click while a menu is open", () => {
		it.each([{ backdrop: false }, { backdrop: true }])(
			"moves the menu there, with backdrop=$backdrop, and focus goes back to what had it first",
			async ({ backdrop }) => {
				const { focus, rightClick, press, shown, at, focused, told } = await drawContextMenu({
					backdrop,
				});
				await focus("plan.md");
				await rightClick("files", { dx: 5, dy: 3 });
				told();
				await rightClick("files", { dx: 25, dy: 1 });
				expect(shown()).not.toBeNull();
				expect(at()).toEqual([25, 3]);
				expect(focused()).toBe("popup");
				expect(told()).toEqual(["false:outside-press", "true:trigger-press"]);
				await press("Escape");
				expect(focused()).toBe("plan.md");
			},
		);

		it("opens the menu of another area, or of one in this", async () => {
			const { rightClick, find, shown } = await drawContextMenu({ row: {} });
			await rightClick("files", { dx: 20, dy: 0 });
			await rightClick("other", { dx: 2, dy: 1 });
			expect(shown()).toBeNull();
			expect(find("other popup")).toBeDefined();
			await rightClick("notes.txt", { dx: 1 });
			expect(find("other popup")).toBeUndefined();
			expect(find("row popup")).toBeDefined();
		});

		it("moves the menu there also on an area in it whose own menu is disabled", async () => {
			const { rightClick, at } = await drawContextMenu({ row: { disabled: true } });
			await rightClick("files", { dx: 20, dy: 0 });
			await rightClick("notes.txt", { dx: 1 });
			expect(at()).toEqual([1, 3]);
		});

		it("is no other click, which only closes the menu", async () => {
			const { rightClick, click, shown, told } = await drawContextMenu();
			await rightClick("files", { dx: 20, dy: 0 });
			await click("files", 1);
			expect(shown()).toBeNull();
			expect(told()).toEqual(["true:trigger-press", "false:outside-press"]);
		});

		it("asks the app's own handler on the trigger first, which can keep that menu closed", async () => {
			const heard: (string | undefined)[] = [];
			const { rightClick, shown, told } = await drawContextMenu({
				trigger: {
					onMouseDown(event) {
						heard.push(`${event.currentTarget?.id} ${event.button}`);
						event.preventSohedraHandler();
					},
				},
			});
			await rightClick("other", { dx: 20, dy: 1 });
			await rightClick("files", { dx: 2, dy: 5 });
			expect(shown()).toBeNull();
			expect(heard).toEqual(["files 2"]);
			expect(told()).toEqual(["other:true:trigger-press", "other:false:outside-press"]);
		});

		it("goes to no area around one whose handler stops it there", async () => {
			const { rightClick, shown, told } = await drawContextMenu({
				row: { disabled: true },
				rowTrigger: { onMouseDown: (event) => event.stopPropagation() },
			});
			await rightClick("other", { dx: 20, dy: 1 });
			await rightClick("notes.txt", { dx: 1 });
			expect(shown()).toBeNull();
			expect(told()).toEqual(["other:true:trigger-press", "other:false:outside-press"]);
		});

		it("is over once it was quick: the next click closes the menu as any other, if the app lets it", async () => {
			const { act, mouse, boxOf, rightClick, click, wait, shown, told } = await drawContextMenu({
				root: {
					onOpenChange: (_, details) =>
						void (details.reason === "outside-press" && details.cancel()),
				},
			});
			await rightClick("other", { dx: 20, dy: 1 });
			const [x, y] = boxOf("files");
			await act(() => mouse.click(x + 2, y + 5, RIGHT));
			await wait(HELD_MS);
			told();
			await click("page", 45);
			expect(shown()).not.toBeNull();
			expect(told()).toEqual(["false:outside-press"]);
		});

		it("is over with the next press, when the app kept its release to the area", async () => {
			const { act, mouse, boxOf, rightClick, click, wait, shown, told } = await drawContextMenu({
				trigger: { onMouseUp: (event) => event.stopPropagation() },
				root: {
					onOpenChange: (_, details) =>
						void (details.reason === "outside-press" && details.cancel()),
				},
			});
			await rightClick("other", { dx: 20, dy: 1 });
			const [x, y] = boxOf("files");
			await act(() => mouse.click(x + 2, y + 5, RIGHT));
			await wait(HELD_MS);
			told();
			await click("page", 45);
			expect(shown()).not.toBeNull();
			expect(told()).toEqual(["false:outside-press"]);
		});

		it("only closes the menu beside every area, or once the app keeps it open", async () => {
			const { rightClick, shown, told } = await drawContextMenu();
			await rightClick("files", { dx: 20, dy: 0 });
			await rightClick("page", { dx: 45 });
			expect(shown()).toBeNull();
			told();
			const kept = await drawContextMenu({
				root: { onOpenChange: (open, details) => !open && details.cancel() },
			});
			await kept.rightClick("files", { dx: 20, dy: 0 });
			await kept.rightClick("files", { dx: 2, dy: 5 });
			expect(kept.at()).toEqual([20, 2]);
			expect(kept.told()).toEqual(["true:trigger-press", "false:outside-press"]);
		});
	});

	describe("the right button, held", () => {
		it("and let go beside the menu closes that again", async () => {
			const { hold, wait, moveTo, letGo, shown, told } = await drawContextMenu();
			await hold("files", { dx: 20, button: RIGHT });
			await wait(HELD_MS);
			await moveTo("files", { dx: 2, dy: 4 });
			await letGo("files", { dx: 2, dy: 4, button: RIGHT });
			expect(shown()).toBeNull();
			expect(told()).toEqual(["true:trigger-press", "false:cancel-open"]);
		});

		it.each(["item Copy", "item Mail"])(
			"and let go on %s, a submenu's too, presses nothing and leaves the menu open",
			async (item) => {
				const { hold, wait, moveTo, letGo, shown, told } = await drawContextMenu({
					share: { defaultOpen: true },
				});
				await hold("files", { dx: 20, button: RIGHT });
				await wait(HELD_MS);
				await moveTo(item, { dx: 2 });
				await letGo(item, { dx: 2, button: RIGHT });
				expect(shown()).not.toBeNull();
				expect(told()).toEqual(["true:trigger-press"]);
			},
		);

		it("and let go before the menu moved there leaves the next menu its own release", async () => {
			const { act, mouse, boxOf, rightClick, press, wait, find } = await drawContextMenu({
				row: {},
			});
			await rightClick("files", { dx: 20, dy: 0 });
			const [x, y] = boxOf("files");
			await act(() => mouse.click(x + 2, y + 5, RIGHT));
			await wait(HELD_MS);
			await press("Escape");
			await rightClick("notes.txt");
			expect(find("row popup")).toBeDefined();
		});

		it("leaves nothing behind when the area goes meanwhile", async () => {
			const { props, act, hold, wait, letGo, shown, told } = await drawContextMenu();
			await hold("files", { dx: 20, button: RIGHT });
			props.mounted = false;
			await act();
			await wait(HELD_MS);
			await letGo("page", { dx: 45, button: RIGHT });
			expect(shown()).not.toBeNull();
			expect(told()).toEqual(["true:trigger-press"]);
		});
	});

	describe.each(KEYS)("$name on what has the focus in it", ({ sequence }) => {
		it("opens the menu below that, for the arrows, and gives it the focus back", async () => {
			const { focus, act, keys, press, at, focused, told } = await drawContextMenu();
			await focus("plan.md");
			await act(() => keys.pressKey(sequence));
			expect(at()).toEqual([0, 4]);
			expect(focused()).toBe("popup");
			await press("Down");
			expect(focused()).toBe("item Copy");
			await press("Escape");
			expect(focused()).toBe("plan.md");
			expect(told()).toEqual(["true:trigger-press", "false:escape-key"]);
		});

		it("opens that of the innermost area alone, and none outside or while it is disabled", async () => {
			const { focus, act, keys, find, shown, props, press } = await drawContextMenu({ row: {} });
			await focus("notes.txt");
			await act(() => keys.pressKey(sequence));
			expect(find("row popup")).toBeDefined();
			expect(shown()).toBeNull();
			await press("Escape");
			await focus("before");
			await act(() => keys.pressKey(sequence));
			props.root = { disabled: true };
			await focus("plan.md");
			await act(() => keys.pressKey(sequence));
			expect(shown()).toBeNull();
		});
	});

	it("takes the key on itself, once the app makes it focusable, and neither one that is prevented nor F10 alone", async () => {
		const { props, focus, act, keys, shown, at } = await drawContextMenu({
			trigger: { focusable: true, onKeyDown: (event) => event.preventDefault() },
		});
		await focus("files");
		await act(() => keys.pressKey(KEYS[0]!.sequence));
		expect(shown()).toBeNull();
		props.trigger = { focusable: true };
		await act(() => keys.pressKey("\u001b[21~"));
		expect(shown()).toBeNull();
		await act(() => keys.pressKey(KEYS[0]!.sequence));
		// Below the whole area, which has the focus itself.
		expect(at()).toEqual([0, 7]);
	});

	it.each([{ modal: false }, { modal: true }])(
		"closes an open menu with modal=$modal, and opens its own",
		async ({ modal }) => {
			const { hold, letGo, click, linesOf } = await drawEntry(ContextMenuBesidePopups, { modal });
			await click("sort");
			expect(linesOf("orders")).not.toBeNull();
			await hold("area", { dx: 25, button: RIGHT });
			await letGo("area", { dx: 25, button: RIGHT });
			expect([linesOf("orders"), linesOf("popup")]).toEqual([null, ["Copy"]]);
		},
	);

	it("opens its menu in a dialog, and none below that", async () => {
		const { hold, letGo, press, focus, linesOf } = await drawEntry(ContextMenuBesidePopups, {});
		const rightClick = async (id: string, dx: number) => {
			await hold(id, { dx, button: RIGHT });
			await letGo(id, { dx, button: RIGHT });
		};
		await focus("rename");
		await press("Enter");
		await rightClick("area", 25);
		expect([linesOf("dialog") !== null, linesOf("popup")]).toEqual([true, null]);
		await rightClick("in dialog", 1);
		expect(linesOf("popup in dialog")).toEqual(["Clear"]);
		await rightClick("area", 25);
		expect([linesOf("popup in dialog"), linesOf("popup")]).toEqual([null, null]);
		expect(linesOf("dialog")).not.toBeNull();
	});

	it("throws outside a Root", async () => {
		await expect(drawScreen(ContextMenuMisplaced, { part: ContextMenu.Trigger })).rejects.toThrow(
			"Sohedra: <ContextMenu.Trigger> must be placed within <ContextMenu.Root>.",
		);
	});
});
