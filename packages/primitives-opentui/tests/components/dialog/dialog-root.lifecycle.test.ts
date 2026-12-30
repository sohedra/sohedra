import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished } from "vitest";

import type { DialogRootChangeEventDetails } from "../../../src/index.js";
import { type DialogAppProps, drawDialog } from "../../kit/kit-dialog.js";

/** An `onOpenChange` that keeps the popup mounted after it closed. */
const keepsMounted = (open: boolean, details: DialogRootChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};

/** The app, with what `onOpenChangeComplete` told it in `completed`. */
async function draw({ root, ...props }: DialogAppProps = {}) {
	const completed: boolean[] = [];
	const dialog = await drawDialog({
		...props,
		root: { onOpenChangeComplete: (open) => void completed.push(open), ...root },
	});
	return { ...dialog, completed };
}

describe("Dialog.Root", () => {
	it("calls `onOpenChangeComplete` once after each change, a frame later, and not on mount", async () => {
		const { app, completed, keys, act, focus } = await draw();
		await focus("trigger");
		keys.pressEnter();
		flushSync();
		expect(completed).toEqual([]);
		await act();
		expect(completed).toEqual([true]);
		await act(() => {
			app.close();
			flushSync();
			expect(completed).toEqual([true]);
		});
		expect(completed).toEqual([true, false]);
	});

	it("keeps a popup mounted after preventUnmountOnClose() until unmount(), out of reach of keys", async () => {
		const { app, completed, act, openByMouse, press, focused, isOpen, linesOf } = await draw({
			root: { onOpenChange: keepsMounted },
		});
		await openByMouse();
		await press("Escape");
		expect(isOpen()).toBe(true);
		expect(linesOf("trigger")).toEqual(["Rename ▼"]);
		expect(focused()).toBe("trigger");
		await press("Tab");
		expect(focused()).toBe("after");
		expect(completed).toEqual([true]);
		await act(app.unmount);
		expect(isOpen()).toBe(false);
		expect(completed).toEqual([true, false]);
	});

	it("leaves the page the mouse as it closes, though the app keeps its popup shown", async () => {
		const { log, openByMouse, press, click, isOpen } = await draw({
			root: { onOpenChange: keepsMounted },
			backdrop: false,
			viewport: false,
			popup: { top: 5 },
		});
		await openByMouse();
		await press("Escape");
		expect(isOpen()).toBe(true);
		await click("before");
		expect(log).toEqual(["false:escape-key", "before"]);
	});

	it("unmount() does nothing to an open popup", async () => {
		const { app, act, openByMouse, isOpen, press } = await draw();
		await openByMouse();
		await act(app.unmount);
		expect(isOpen()).toBe(true);
		await press("Escape");
		expect(isOpen()).toBe(false);
	});

	it("opens again right after it closed", async () => {
		const { app, act, openByMouse, press, isOpen, focused, completed } = await draw();
		await openByMouse();
		await act(() => {
			app.close();
			flushSync();
			app.setOpen(true);
		});
		expect(isOpen()).toBe(true);
		expect(focused()).toBe("name");
		await press("Escape");
		expect(isOpen()).toBe(false);
		expect(completed.at(-1)).toBe(false);
	});

	it("that goes while it is open takes its popup along, leaves the page usable, and tells nothing", async () => {
		const { log, props, act, openByMouse, press, click, isOpen, screen, focused } = await draw();
		await openByMouse();
		props.mounted = false;
		await act();
		expect(isOpen()).toBe(false);
		expect(screen().join("\n").trim()).toMatch(/^Before\s+After$/);
		await press("Escape");
		await click("after");
		await press("Tab");
		expect(focused()).toBe("before");
		expect(log).toEqual(["after"]);
	});

	it("leaves no listener behind, however often it opens or goes", async () => {
		const { props, act, setup, openByMouse, press } = await draw();
		const listeners = () => {
			const { keyInput, root } = setup.renderer;
			return [keyInput.listenerCount("keypress"), root.listenerCount("layout-changed")];
		};
		const before = listeners();
		for (let i = 0; i < 3; i++) {
			await openByMouse();
			await press("Escape");
		}
		expect(listeners()).toEqual(before);
		await openByMouse();
		props.mounted = false;
		await act();
		expect(listeners()).toEqual(before);
	});
});

describe("Dialog.Portal", () => {
	it.each([
		{ where: "in a Viewport", props: {} },
		{ where: "right in it", props: { viewport: false, backdrop: false, popup: { top: 5 } } },
	] satisfies {
		where: string;
		props: DialogAppProps;
	}[])(
		"with `keepMounted` has the popup $where from the start, hidden, and the same each time",
		async ({ props }) => {
			const { find, isOpen, openByMouse, press, focus, focused, type, textIn, click } = await draw({
				...props,
				portal: { keepMounted: true },
			});
			const popup = find("popup");
			expect(popup).toBeDefined();
			expect(isOpen()).toBe(false);
			await focus("trigger");
			await press("Tab");
			expect(focused()).toBe("after");
			await openByMouse();
			await type("hi");
			await press("Escape");
			expect(isOpen()).toBe(false);
			await click("after");
			expect(focused()).toBe("after");
			await openByMouse();
			expect(find("popup")).toBe(popup);
			expect(textIn("name")).toBe("hi");
		},
	);

	it("without it makes the popup anew each time", async () => {
		const { find, openByMouse, press, type, textIn } = await draw();
		await openByMouse();
		await type("hi");
		await press("Escape");
		expect(find("popup")).toBeUndefined();
		await openByMouse();
		expect(textIn("name")).toBe("");
	});
});

it("Dialogs in one app make Node.js warn of no leak", async () => {
	const warned: string[] = [];
	const onWarning = ({ message }: Error) => void warned.push(message);
	process.on("warning", onWarning);
	onTestFinished(() => void process.off("warning", onWarning));
	const { openByMouse, press } = await draw();
	for (let i = 0; i < 12; i++) {
		await openByMouse();
		await press("Escape");
	}
	expect(warned.filter((message) => message.includes("leak"))).toEqual([]);
});
