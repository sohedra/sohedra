import { describe, expect, it, vi } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import { drawToasts } from "../../kit/kit-toast.js";
import ToastSnippets, * as snippets from "./fixtures/toast-snippets.svelte";

describe("Toast.Root", () => {
	it("closes on Escape while it, or a button in it, has focus, and not otherwise", async () => {
		const { add, focus, press, shown } = await drawToasts();
		await add({ id: "a", title: "A" });
		await add({ id: "b", title: "B" });
		await focus("first");
		await press("Escape");
		expect(shown()).toEqual(["B", "A"]);
		await focus("a close");
		await press("Escape");
		expect(shown()).toEqual(["B"]);
		await focus("b");
		await press("Escape");
		expect(shown()).toEqual([]);
	});

	it("leaves an Escape that something prevented", async () => {
		const { add, focus, press, shown, setup } = await drawToasts();
		await add({ id: "a", title: "A" });
		await focus("a");
		setup.renderer.keyInput.prependListener("keypress", (key: { preventDefault(): void }) =>
			key.preventDefault(),
		);
		await press("Escape");
		expect(shown()).toEqual(["A"]);
	});
});

describe("Toast.Close", () => {
	it("closes its toast by the mouse and by a key, after the app's own `onPress`", async () => {
		const { log, add, click, focus, press, shown } = await drawToasts();
		await add({ id: "a", title: "A" });
		await add({ id: "b", title: "B" });
		await click("a close");
		expect(shown()).toEqual(["B"]);
		await focus("b close");
		await press("Space");
		expect(shown()).toEqual([]);
		expect(log).toEqual(["close a", "close b"]);
	});
});

describe("Toast.Action and Toast.Close", () => {
	it("take neither presses nor focus while they are disabled", async () => {
		const { log, click, focus, press, focused } = await drawScreen(ToastSnippets, {
			disabled: true,
		});
		await click("action");
		await click("close");
		await focus("toast");
		await press("Tab");
		expect(focused()).toBe("page");
		expect(log).toEqual([]);
	});
});

describe("Toast.Action", () => {
	it("shows what the toast says, else the app's own children", async () => {
		const { props, act, linesOf } = await drawScreen(ToastSnippets, {});
		expect(linesOf("action")).toEqual(["Retry success"]);
		props.action = "Undo";
		await act();
		expect(linesOf("action")).toEqual(["Undo"]);
	});

	it("is there while its toast has something to show in it", async () => {
		const { manager, act, add, find, linesOf } = await drawToasts();
		await add({ id: "a", title: "A" });
		expect(find("a action")).toBeUndefined();
		await act(() => manager.update("a", { actionProps: { children: "Undo" } }));
		expect(linesOf("a action")).toEqual(["Undo"]);
		await act(() => manager.update("a", { actionProps: { children: 0 } }));
		expect(linesOf("a action")).toEqual(["0"]);
		await act(() => manager.update("a", { actionProps: undefined }));
		expect(find("a action")).toBeUndefined();
	});

	it("is pressed by the mouse and by a key, and takes its props from the toast", async () => {
		const onPress = vi.fn();
		const { add, click, focus, press, shown, boxOf } = await drawToasts();
		await add({ id: "a", title: "A", actionProps: { children: "Undo", onPress, width: 9 } });
		expect(boxOf("a action")[2]).toBe(9);
		await click("a action");
		await focus("a action");
		await press("Enter");
		expect(onPress).toHaveBeenCalledTimes(2);
		expect(shown()).toEqual(["A"]);
	});
});

describe("Toast.Title and Toast.Description", () => {
	it("are there while there are words for them", async () => {
		const { manager, act, add, find, linesOf } = await drawToasts();
		await add({ id: "a", title: "", description: 0 });
		expect(find("a title")).toBeUndefined();
		expect(linesOf("a description")).toEqual(["0"]);
		await act(() => manager.update("a", { title: 0, description: undefined }));
		expect(linesOf("a title")).toEqual(["0"]);
		expect(find("a description")).toBeUndefined();
	});

	it("show what a snippet draws, as an Action does", async () => {
		const { add, linesOf } = await drawToasts();
		await add({
			id: "a",
			title: snippets.loud,
			description: snippets.loud,
			actionProps: { children: snippets.key },
		});
		expect(linesOf("a title")).toEqual(["LOUD"]);
		expect(linesOf("a description")).toEqual(["LOUD"]);
		expect(linesOf("a action")).toEqual(["Undo u"]);
	});

	it("show what the app puts in them in place of the toast's", async () => {
		const { linesOf } = await drawScreen(ToastSnippets, {});
		expect(linesOf("title")).toEqual(["success: Saved"]);
		expect(linesOf("description")).toEqual(["success"]);
	});
});
