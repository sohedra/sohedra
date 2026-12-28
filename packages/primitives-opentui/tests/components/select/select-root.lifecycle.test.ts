import { type ComponentProps, flushSync } from "svelte";
import { describe, expect, it, onTestFinished } from "vitest";

import type { SelectRootOpenChangeEventDetails } from "../../../src/index.js";
import { drawSelect, focusClosed } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectBare from "./fixtures/select-bare.svelte";
import SelectMany from "./fixtures/select-many.svelte";

const FRUIT = ["Apple", "Banana", "Cherry"];

type AppProps = ComponentProps<typeof SelectApp>;
type Details = SelectRootOpenChangeEventDetails;

/** An `onOpenChange` that keeps the popup mounted after it closed. */
const keepsMounted = (open: boolean, details: Details) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};

/** The app, with what `onOpenChangeComplete` told it in `completed`. */
async function draw({ root, ...props }: AppProps = {}) {
	const completed: boolean[] = [];
	const select = await drawSelect(SelectApp, {
		...props,
		root: { onOpenChangeComplete: (open) => void completed.push(open), ...root },
	});
	return { ...select, completed };
}

describe("Select.Root", () => {
	describe("onOpenChangeComplete", () => {
		it("isn't called on mount while the select is closed", async () => {
			const { completed } = await draw();
			expect(completed).toEqual([]);
		});

		it("is called once after an opening and once after a close", async () => {
			const { completed, click, press } = await draw();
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

		it("that opens the select again keeps it open, and the next close unmounts it", async () => {
			let reopens = true;
			const completed: boolean[] = [];
			const select = await drawSelect(SelectApp, {
				open: true,
				root: {
					onOpenChangeComplete: (open) => {
						completed.push(open);
						if (open || !reopens) return;
						reopens = false;
						select.app.setOpen(true);
					},
				},
			});
			await select.press("Escape");
			expect(select.listed()).toEqual(FRUIT);
			expect(select.saysOpen()).toBe(true);
			await select.press("Escape");
			expect(select.listed()).toBeNull();
			expect(completed.filter((open) => !open)).toHaveLength(2);
		});
	});

	describe("a popup kept mounted by preventUnmountOnClose()", () => {
		it("stays until unmount(), which completes the close once", async () => {
			const { app, completed, act, click, listed, saysOpen } = await draw({
				root: { defaultOpen: true, onOpenChange: keepsMounted },
			});
			await click("item Banana");
			expect(saysOpen()).toBe(false);
			expect(listed()).not.toBeNull();
			expect(completed).toEqual([true]);
			await act(app.unmount);
			expect(listed()).toBeNull();
			expect(completed).toEqual([true, false]);
		});

		it("stays after its trigger closed it too", async () => {
			const { app, act, click, listed, saysOpen } = await draw({
				root: { onOpenChange: keepsMounted },
			});
			await click("trigger");
			await click("trigger");
			expect(saysOpen()).toBe(false);
			expect(listed()).not.toBeNull();
			await act(app.unmount);
			expect(listed()).toBeNull();
		});

		it("stays when it is asked for after an await, before the next frame", async () => {
			const { app, act, press, listed } = await draw({
				root: {
					defaultOpen: true,
					onOpenChange: (open, details) =>
						void Promise.resolve().then(() => keepsMounted(open, details)),
				},
			});
			await press("Escape");
			expect(listed()).not.toBeNull();
			await act(app.unmount);
			expect(listed()).toBeNull();
		});

		it("unmounts by itself on a close after the app reopened it", async () => {
			const { app, completed, act, click, listed } = await draw({
				open: true,
				root: { onOpenChange: keepsMounted },
			});
			await click("item Banana");
			expect(listed()).not.toBeNull();
			await act(() => app.setOpen(true));
			await act(() => app.setOpen(false));
			expect(listed()).toBeNull();
			expect(completed.filter((open) => !open)).toEqual([false]);
		});

		it("isn't kept by a close the app canceled", async () => {
			let isCanceled = true;
			const { press, listed, saysOpen } = await draw({
				root: {
					defaultOpen: true,
					onOpenChange: (open, details) => {
						if (open || !isCanceled) return;
						details.preventUnmountOnClose();
						details.cancel();
					},
				},
			});
			await press("Escape");
			expect(saysOpen()).toBe(true);
			isCanceled = false;
			await press("Escape");
			expect(listed()).toBeNull();
		});

		it.each([
			{ name: "at once", later: false },
			{ name: "a microtask later", later: true },
		])("stays when the app applies the close to its own `open` $name", async ({ later }) => {
			const completed: boolean[] = [];
			const select = await drawSelect(SelectApp, {
				open: true,
				keepsOpen: true,
				root: {
					onOpenChangeComplete: (open) => void completed.push(open),
					onOpenChange: (open, details) => {
						keepsMounted(open, details);
						const apply = () => select.app.setOpen(open);
						if (later) {
							queueMicrotask(apply);
						} else {
							apply();
						}
					},
				},
			});
			await select.press("Escape");
			expect(select.saysOpen()).toBe(false);
			expect(select.listed()).not.toBeNull();
			expect(completed).toEqual([true]);
			await select.act(select.app.unmount);
			expect(select.listed()).toBeNull();
			expect(completed).toEqual([true, false]);
		});

		it("leaves none of its items to Tab", async () => {
			const { press, focus, focused, listed } = await draw({
				value: "banana",
				root: { modal: false, onOpenChange: keepsMounted },
			});
			await focus("trigger");
			await press("Enter");
			expect(focused()).toBe("item Banana");
			await press("Tab");
			expect(focused()).toBe("after");
			expect(listed()).not.toBeNull();
			await press("Tab");
			expect(focused()).toBe("before");
			await press("Tab");
			expect(focused()).toBe("trigger");
			await press("Tab");
			expect(focused()).toBe("after");
		});

		it("keeps its highlight under a mouse that moves on", async () => {
			const { app, act, focus, press, hover, highlighted, saysOpen } = await draw({
				root: { onOpenChange: keepsMounted },
			});
			await focus("trigger");
			await press("Down");
			await press("Down");
			expect(highlighted()).toEqual(["Banana"]);
			await act(app.close);
			expect(saysOpen()).toBe(false);
			await hover("item Cherry");
			expect(highlighted()).toEqual(["Banana"]);
		});
	});

	describe("unmount()", () => {
		it("does nothing to an open popup, and a later close still unmounts it", async () => {
			const { app, completed, act, press, listed } = await draw({ root: { defaultOpen: true } });
			await act(app.unmount);
			expect(listed()).toEqual(FRUIT);
			expect(completed).toEqual([true]);
			await press("Escape");
			expect(listed()).toBeNull();
			expect(completed).toEqual([true, false]);
		});

		it.each([
			{ name: "right after close()", calls: ["close", "unmount"] as const, keeps: true },
			{ name: "twice", calls: ["close", "unmount", "unmount"] as const, keeps: true },
			{ name: "after the popup unmounted by itself", calls: ["close"] as const, keeps: false },
		])("$name completes the close once", async ({ calls, keeps }) => {
			const { app, completed, act, listed } = await draw({
				root: { defaultOpen: true, ...(keeps ? { onOpenChange: keepsMounted } : {}) },
			});
			await act(() => {
				for (const call of calls) {
					app[call]();
				}
			});
			await act(app.unmount);
			expect(listed()).toBeNull();
			expect(completed).toEqual([true, false]);
		});
	});

	it("mounts no popup for a value the app sets, whose label shows without it", async () => {
		const { props, act, find, label } = await draw({
			value: "apple",
			root: { items: { apple: "Apple", cherry: "Cherry" } },
		});
		props.value = "cherry";
		await act();
		expect(label()).toBe("Cherry");
		expect(find("popup")).toBeUndefined();
	});

	describe("that goes", () => {
		it("while it is open takes its popup and backdrop along, and reports nothing", async () => {
			const { log, props, act, click, listed, screen } = await draw({ value: "banana" });
			await click("trigger");
			log.length = 0;
			props.mounted = false;
			await act();
			expect(listed()).toBeNull();
			expect(screen().join("\n").trim()).toMatch(/^Before\s+After$/);
			await click("after");
			expect(log).toEqual(["pressed:after"]);
		});

		it("while it is closed with its items mounted keeps the app's value", async () => {
			const select = await draw({ value: "banana" });
			await focusClosed(select);
			select.props.mounted = false;
			await select.act();
			await select.act(() => new Promise((resolve) => setImmediate(resolve)));
			expect(select.app.heldValue()).toBe("banana");
			expect(select.log).toEqual([]);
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
	});

	it("chooses from items that sit in the Positioner, without a Portal or a Popup", async () => {
		const { log, click, find, label } = await drawSelect(SelectBare, {});
		await click("trigger");
		await click("item Banana");
		expect(label()).toBe("Banana");
		expect(find("positioner")?.visible).toBe(false);
		expect(log).toEqual(['"banana":item-press', "false:item-press"]);
	});

	it("many in one app make Node.js warn of no leak as focus goes through them", async () => {
		const warned: string[] = [];
		const onWarning = ({ message }: Error) => void warned.push(message);
		process.on("warning", onWarning);
		onTestFinished(() => void process.off("warning", onWarning));
		const { focus, press, focused, find, act } = await drawSelect(SelectMany, { count: 12 });
		await focus("trigger 0");
		for (let i = 0; i < 11; i++) {
			await press("Tab");
		}
		expect(focused()).toBe("trigger 11");
		await expect.poll(async () => (await act(), find("popup 11"))).toBeDefined();
		expect(warned).toEqual([]);
	});
});
