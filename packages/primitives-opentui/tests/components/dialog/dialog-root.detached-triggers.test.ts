import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import DialogDetached from "./fixtures/dialog-detached.svelte";

const NOTES = "trigger notes.txt";
const PLAN = "trigger plan.md";

const draw = (props: ComponentProps<typeof DialogDetached> = {}) =>
	drawScreen(DialogDetached, props);

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("Dialog.Root with several triggers", () => {
	describe.each([{ inside: false }, { inside: true }])("that are in it: $inside", ({ inside }) => {
		it("opens from each, with its payload, and gives it focus back", async () => {
			const { log, click, press, linesOf, focused } = await draw({ inside });
			await click(PLAN);
			expect(linesOf("file")).toEqual(["plan.md"]);
			expect([linesOf(NOTES), linesOf(PLAN)]).toEqual([["notes.txt ▼"], ["plan.md ▲"]]);
			await press("Escape");
			expect(focused()).toBe(PLAN);
			await click(NOTES);
			expect(linesOf("file")).toEqual(["notes.txt"]);
			await click("close");
			expect(focused()).toBe(NOTES);
			expect(log).toEqual([
				`true:trigger-press:${PLAN}`,
				`false:escape-key:${PLAN}`,
				`true:trigger-press:${NOTES}`,
				`false:close-press:${NOTES}`,
			]);
		});

		it("goes to another trigger that is pressed, open, and closes on that one's press", async () => {
			const { log, click, linesOf, find, focused } = await draw({ inside, root: { modal: false } });
			await click(NOTES);
			const popup = find("popup");
			await click(PLAN);
			expect(linesOf("file")).toEqual(["plan.md"]);
			expect(find("popup")).toBe(popup);
			await click(PLAN);
			expect(linesOf("popup")).toBeNull();
			expect(focused()).toBe(PLAN);
			expect(log.map((entry) => entry.split(":", 1)[0])).toEqual(["true", "true", "false"]);
		});
	});

	it("shows a payload that changes while it is open", async () => {
		const { props, act, click, linesOf } = await draw();
		await click(NOTES);
		props.suffix = " (2)";
		await act();
		expect(linesOf("file")).toEqual(["notes.txt (2)"]);
	});

	it("starts open for `defaultTriggerId`, and follows `triggerId`", async () => {
		const first = await draw({ root: { defaultOpen: true, defaultTriggerId: PLAN } });
		expect(first.linesOf("file")).toEqual(["plan.md"]);
		await first.press("Escape");
		expect(first.focused()).toBe(PLAN);
		const { props, act, linesOf } = await draw({ root: { open: true, triggerId: NOTES } });
		expect(linesOf("file")).toEqual(["notes.txt"]);
		props.root = { open: true, triggerId: PLAN };
		await act();
		expect(linesOf("file")).toEqual(["plan.md"]);
		expect(linesOf(PLAN)).toEqual(["plan.md ▲"]);
	});

	it("opens and closes from code: for a trigger, for none, or with a payload of its own", async () => {
		const { log, app, act, linesOf, focused } = await draw();
		await act(() => app.handle.open(PLAN));
		expect(app.handle.isOpen).toBe(true);
		expect(linesOf("file")).toEqual(["plan.md"]);
		await act(() => app.handle.close());
		expect(app.handle.isOpen).toBe(false);
		expect(focused()).toBe(PLAN);
		await act(() => app.handle.openWithPayload("from code"));
		expect(linesOf("file")).toEqual(["from code"]);
		expect(linesOf(PLAN)).toEqual(["plan.md ▼"]);
		await act(() => app.handle.close());
		await act(() => app.handle.open(null));
		expect(linesOf("popup")).not.toBeNull();
		expect(log.slice(0, 2)).toEqual([
			`true:imperative-action:${PLAN}`,
			`false:imperative-action:${PLAN}`,
		]);
	});

	it("opens without a trigger for an id it doesn't know, and says so", async () => {
		const told = vi.spyOn(console, "warn").mockImplementation(() => {});
		const { app, act, linesOf } = await draw();
		await act(() => app.handle.open("gone"));
		expect(linesOf("popup")).not.toBeNull();
		expect(told).toHaveBeenCalledWith(expect.stringContaining('No trigger found with id "gone"'));
	});

	it("ignores its handle while there is no Root, says so, and follows the next one", async () => {
		const told = vi.spyOn(console, "warn").mockImplementation(() => {});
		const { app, props, act, click, linesOf } = await draw({ mounted: false });
		await act(() => app.handle.open(PLAN));
		await act(() => app.handle.openWithPayload("lost"));
		await act(() => app.handle.close());
		await click(PLAN);
		expect(app.handle.isOpen).toBe(false);
		expect(told).toHaveBeenCalledTimes(3);
		props.mounted = true;
		await act();
		expect(linesOf("popup")).toBeNull();
		await click(PLAN);
		expect(linesOf("file")).toEqual(["plan.md"]);
		props.mounted = false;
		await act();
		expect(app.handle.isOpen).toBe(false);
		expect(linesOf(PLAN)).toEqual(["plan.md ▼"]);
		props.mounted = true;
		await act();
		expect(linesOf("popup")).toBeNull();
		await click(NOTES);
		expect(linesOf("file")).toEqual(["notes.txt"]);
	});

	it("stays open as the trigger that opened it goes, and goes on with the others", async () => {
		const { props, act, click, press, linesOf } = await draw();
		await click(PLAN);
		props.names = ["notes.txt"];
		await act();
		expect(linesOf("popup")).not.toBeNull();
		await press("Escape");
		expect(linesOf("popup")).toBeNull();
		await click(NOTES);
		expect(linesOf("file")).toEqual(["notes.txt"]);
	});
});
