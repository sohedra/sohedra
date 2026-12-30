import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import type { MenuRootChangeEventDetails } from "../../../src/index.js";
import { type AppProps, drawMenu } from "../../kit/kit-menu.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MenuMany from "./fixtures/menu-many.svelte";

/** An `onOpenChange` that keeps the popup mounted after it closed. */
const keepsMounted = (open: boolean, details: MenuRootChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};

/** The app, with what `onOpenChangeComplete` told it in `completed`. */
async function draw({ root, ...props }: AppProps = {}) {
	const completed: boolean[] = [];
	const menu = await drawMenu({
		...props,
		root: { onOpenChangeComplete: (open) => void completed.push(open), ...root },
	});
	return { ...menu, completed, saysOpen: () => menu.linesOf("trigger")![0]!.includes("▲") };
}

describe("Menu.Root", () => {
	describe("onOpenChangeComplete", () => {
		it("is called once after an opening and once after a close, and not on mount", async () => {
			const { completed, click, press } = await draw();
			expect(completed).toEqual([]);
			await click("trigger");
			expect(completed).toEqual([true]);
			await press("Escape");
			expect(completed).toEqual([true, false]);
		});

		it("waits for a frame after an opening, as there is no animation to wait for", async () => {
			const { completed, keys, act, focus } = await draw();
			await focus("trigger");
			keys.pressEnter();
			flushSync();
			expect(completed).toEqual([]);
			await act();
			expect(completed).toEqual([true]);
		});
	});

	describe("a popup kept mounted by preventUnmountOnClose()", () => {
		it("stays until unmount(), which completes the close once", async () => {
			const { app, completed, act, click, listed, saysOpen } = await draw({
				root: { defaultOpen: true, onOpenChange: keepsMounted },
			});
			await click("item Cut");
			expect(saysOpen()).toBe(false);
			expect(listed()).not.toBeNull();
			expect(completed).toEqual([true]);
			await act(app.unmount);
			expect(listed()).toBeNull();
			expect(completed).toEqual([true, false]);
		});

		it("unmounts by itself on a later close that doesn't keep it", async () => {
			let keeps = true;
			const { openByMouse, press, listed } = await draw({
				root: {
					modal: false,
					onOpenChange: (open, details) => keeps && keepsMounted(open, details),
				},
			});
			await openByMouse();
			await press("Escape");
			expect(listed()).not.toBeNull();
			keeps = false;
			await openByMouse();
			await press("Escape");
			expect(listed()).toBeNull();
		});

		it("opens again on a Space right after a letter on its trigger", async () => {
			const { log, openByKey, press, type, focused, highlighted } = await draw({
				root: { modal: false, onOpenChange: keepsMounted },
			});
			await openByKey();
			await press("Escape");
			log.length = 0;
			await type("c");
			expect(highlighted()).toEqual([]);
			await type(" ");
			expect(log).toEqual(["true:trigger-press"]);
			expect(focused()).toBe("item Copy");
		});

		it("leaves its items neither to Tab, nor to the keys and the mouse", async () => {
			const { log, press, type, focus, hover, focused, highlighted, listed, openByKey } =
				await draw({
					root: { modal: false, onOpenChange: keepsMounted },
				});
			await openByKey();
			await press("Escape");
			expect(listed()).not.toBeNull();
			expect(focused()).toBe("trigger");
			await press("Tab");
			expect(focused()).toBe("after");
			await focus("popup");
			await press("Down");
			await type("p");
			await focus("trigger");
			await hover("item Paste");
			expect(highlighted()).toEqual([]);
			expect(log).toEqual(["false:escape-key"]);
		});
	});

	it("unmount() does nothing to an open popup", async () => {
		const { app, act, openByMouse, press, listed, completed } = await draw();
		await openByMouse();
		await act(app.unmount);
		expect(listed()).not.toBeNull();
		await press("Escape");
		expect(completed).toEqual([true, false]);
	});

	describe("with a Portal that keeps the popup mounted", () => {
		const kept = { portal: { keepMounted: true } };

		it("has it from the start, hidden, and the same one each time", async () => {
			const { find, listed, openByMouse, press } = await draw(kept);
			const popup = find("popup");
			expect(popup).toBeDefined();
			expect(listed()).toBeNull();
			await openByMouse();
			expect(listed()).not.toBeNull();
			await press("Escape");
			expect(listed()).toBeNull();
			expect(find("popup")).toBe(popup);
		});

		it("gives none of its hidden items to Tab, a typed name or the arrows", async () => {
			const { focus, press, type, focused, listed } = await draw(kept);
			await focus("before");
			await press("Tab");
			expect(focused()).toBe("trigger");
			await type("c");
			expect(focused()).toBe("trigger");
			expect(listed()).toBeNull();
			await press("Tab");
			expect(focused()).toBe("after");
		});

		it("highlights nothing on an opening after one that did", async () => {
			const { openByKey, openByMouse, press, highlighted } = await draw(kept);
			await openByKey();
			await press("Down");
			await press("Escape");
			await openByMouse();
			expect(highlighted()).toEqual([]);
			await press("Down");
			expect(highlighted()).toEqual(["Copy"]);
		});

		it("keeps what was ticked in it", async () => {
			const { openByMouse, click, press, ticked } = await draw({
				...kept,
				items: [{ label: "Wrap", kind: "checkbox" }],
			});
			await openByMouse();
			await click("item Wrap");
			await press("Escape");
			await openByMouse();
			expect(ticked()).toEqual(["Wrap"]);
		});

		it("opens and closes a submenu as often as asked", async () => {
			const { openByKey, press, listed, focused } = await draw({
				items: [{ label: "Share", keepMounted: true, items: [{ label: "Mail" }] }],
			});
			await openByKey();
			for (let i = 0; i < 2; i++) {
				await press("Right");
				expect(focused()).toBe("item Mail");
				await press("Left");
				expect(listed("popup Share")).toBeNull();
				expect(focused()).toBe("item Share");
			}
		});
	});

	describe("that goes", () => {
		it("while it is open takes its popups along, and reports nothing", async () => {
			const { log, props, act, openByKey, press, click, listed, screen } = await draw({
				items: [{ label: "Share", items: [{ label: "Mail" }] }],
			});
			await openByKey();
			await press("Right");
			log.length = 0;
			props.mounted = false;
			await act();
			expect(listed()).toBeNull();
			expect(screen().join("\n").trim()).toMatch(/^Before\s+After$/);
			await click("after");
			expect(log).toEqual(["after"]);
		});

		it("with the focus on a submenu's trigger makes Svelte warn of nothing", async () => {
			const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
			onTestFinished(() => warned.mockRestore());
			const { props, act, openByKey, press, focused } = await draw({
				items: [{ label: "Share", items: [{ label: "Mail" }] }],
			});
			await openByKey();
			await press("Right");
			await press("Left");
			expect(focused()).toBe("item Share");
			props.mounted = false;
			await act();
			expect(warned).not.toHaveBeenCalled();
		});

		it("right after it closed doesn't complete the close", async () => {
			const { app, completed, props, act, click } = await draw();
			await click("trigger");
			await act(() => {
				app.close();
				flushSync();
				props.mounted = false;
			});
			expect(completed).toEqual([true]);
		});

		it("while the button is held on its trigger leaves nothing behind", async () => {
			const { log, props, act, hold, letGo, click } = await draw();
			await hold("trigger", 3);
			props.mounted = false;
			await act();
			await letGo("page", 35);
			await click("after");
			expect(log).toEqual(["true:trigger-press", "after"]);
		});
	});

	it("many in one app make Node.js warn of no leak as focus goes through them", async () => {
		const warned: string[] = [];
		const onWarning = ({ message }: Error) => void warned.push(message);
		process.on("warning", onWarning);
		onTestFinished(() => void process.off("warning", onWarning));
		const { focus, press, focused } = await drawScreen(MenuMany, { count: 12 });
		await focus("trigger 0");
		for (let i = 0; i < 11; i++) {
			await press("Tab");
		}
		expect(focused()).toBe("trigger 11");
		expect(warned.filter((message) => message.includes("leak"))).toEqual([]);
	});
});
