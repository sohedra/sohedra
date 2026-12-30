import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished } from "vitest";

import type { PopoverRootChangeEventDetails } from "../../../src/index.js";
import { drawn } from "../../kit/kit-app.js";
import { type AppProps, drawPopover, TRIGGER } from "../../kit/kit-popover.js";
import PopoverFailing from "./fixtures/popover-failing.svelte";

/** An `onOpenChange` that keeps the popup mounted after it closed. */
const keepsMounted = (open: boolean, details: PopoverRootChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};

/** The app, with what `onOpenChangeComplete` told it in `completed`. */
async function draw({ root, ...props }: AppProps = {}) {
	const completed: boolean[] = [];
	const popover = await drawPopover({
		...props,
		root: { onOpenChangeComplete: (open) => void completed.push(open), ...root },
	});
	return { ...popover, completed };
}

describe("Popover.Root", () => {
	describe("onOpenChangeComplete", () => {
		it("is called once after an opening and once after a close, and not on mount", async () => {
			const { completed, openByMouse, press } = await draw();
			expect(completed).toEqual([]);
			await openByMouse();
			expect(completed).toEqual([true]);
			await press("Escape");
			expect(completed).toEqual([true, false]);
		});

		it("follows an opening of the app too, a frame after it", async () => {
			const { completed, app, act } = await draw({ open: false });
			app.setOpen(true);
			flushSync();
			expect(completed).toEqual([]);
			await act();
			expect(completed).toEqual([true]);
		});
	});

	describe("a popup kept mounted by preventUnmountOnClose()", () => {
		it("stays until unmount(), which completes the close once", async () => {
			const { app, completed, act, click, shown, saysOpen } = await draw({
				root: { defaultOpen: true, onOpenChange: keepsMounted },
			});
			await click("close");
			expect(saysOpen()).toBe(false);
			expect(shown()).not.toBeNull();
			expect(completed).toEqual([true]);
			await act(app.unmount);
			await act(app.unmount);
			expect(shown()).toBeNull();
			expect(completed).toEqual([true, false]);
		});

		it("leaves the page the mouse, also of one that was modal", async () => {
			const { openByMouse, press, click, shown, told } = await draw({
				root: { modal: true, onOpenChange: keepsMounted },
			});
			await openByMouse();
			await press("Escape");
			expect(shown()).not.toBeNull();
			told();
			await click("after");
			expect(told()).toEqual(["after"]);
		});

		it("unmounts by itself on a later close that doesn't keep it", async () => {
			let keeps = true;
			const { openByMouse, press, shown } = await draw({
				root: { onOpenChange: (open, details) => keeps && keepsMounted(open, details) },
			});
			await openByMouse();
			await press("Escape");
			expect(shown()).not.toBeNull();
			keeps = false;
			await openByMouse();
			await press("Escape");
			expect(shown()).toBeNull();
		});

		it("leaves its controls neither to Tab nor to the mouse, and opens again", async () => {
			const { openByKey, press, click, shown, focused, told, saysOpen } = await draw({
				root: { onOpenChange: keepsMounted },
			});
			await openByKey();
			await press("Escape");
			expect(shown()).not.toBeNull();
			expect(focused()).toBe(TRIGGER);
			await press("Tab");
			expect(focused()).toBe("after");
			await click("rename");
			await click("close");
			expect(told()).toEqual(["false:escape-key"]);
			await click(TRIGGER);
			expect(saysOpen()).toBe(true);
			expect(focused()).toBe("rename");
		});
	});

	it("unmount() does nothing to an open popup", async () => {
		const { app, act, openByMouse, shown } = await draw();
		await openByMouse();
		await act(app.unmount);
		expect(shown()).not.toBeNull();
	});

	it("that goes while it is open takes its popups along, and reports nothing", async () => {
		const { props, act, openByMouse, click, shown, shownInside, told, screen } = await draw({
			inner: {},
		});
		await openByMouse();
		await click("more");
		told();
		props.mounted = false;
		await act();
		expect([shown(), shownInside()]).toEqual([null, null]);
		expect(screen().join("\n").trim()).toMatch(/^Before\s+After$/);
		await click("after");
		expect(told()).toEqual(["after"]);
	});

	it("listens to the app's keys only while it is open, and once", async () => {
		const { setup, openByMouse, press, props, act } = await draw();
		const { keyInput } = setup.renderer;
		const before = keyInput.listenerCount("keypress");
		await openByMouse();
		const open = keyInput.listenerCount("keypress");
		expect(open).toBeGreaterThan(before);
		await press("Escape");
		expect(keyInput.listenerCount("keypress")).toBe(before);
		await openByMouse();
		expect(keyInput.listenerCount("keypress")).toBe(open);
		props.mounted = false;
		await act();
		expect(keyInput.listenerCount("keypress")).toBe(before);
	});

	it("many in one app make Node.js warn of no leak as each opens", async () => {
		const warned: string[] = [];
		const onWarning = ({ message }: Error) => void warned.push(message);
		process.on("warning", onWarning);
		onTestFinished(() => void process.off("warning", onWarning));
		const names = Array.from({ length: 12 }, (_, index) => `${index}`);
		const { focus, press, shown } = await draw({ triggers: names.map((name) => ({ name })) });
		for (const name of names) {
			await focus(`trigger ${name}`);
			await press("Enter");
			expect(shown()![0]).toBe(name);
		}
		expect(warned.filter((message) => message.includes("leak"))).toEqual([]);
	});

	it("gives an error of the shown popup to the boundary around it", async () => {
		const setup = await drawn(PopoverFailing, {}, 30, 4);
		await setup.renderOnce();
		expect(setup.captureCharFrame()).toContain("caught: content failed");
		expect(setup.captureCharFrame()).toContain("the rest");
	});
});
