// Toast.Root on Lynx: a finger swipes it away. It follows by its CSS variables, and goes past 40 pixels.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { Toast, type ToastRootProps } from "../../../src/index.js";
import ToastAnchored from "./fixtures/toast-anchored.svelte";
import ToastDemo from "./fixtures/toast-demo.svelte";

const byId = (id: string) => screen.getByTestId(id);
const isShown = (id: string) => screen.queryAllByTestId(id).length > 0;
const classOf = (id: string) => String(byId(id).attribute("class"));

type Touch = "touchstart" | "touchmove" | "touchend" | "touchcancel";

async function draw(props: Pick<ToastRootProps, "swipeDirection"> = {}) {
	const manager = Toast.createToastManager();
	const onClose = vi.fn();
	const ontap = vi.fn();
	await render(ToastDemo, { props: { manager, timeout: 0, ...props } });
	const actionProps = { children: "Undo", ontap };
	manager.add({ id: "a", title: "Archived", actionProps, onClose });
	flushSync();
	await fireEvent(byId("first"), "layoutchange");
	/** A finger's event on the part `id`, `x` and `y` from where it went down: the part goes with it. */
	const touch = async (type: Touch, x: number, y: number, id = "a-title") => {
		await fireEvent.layout(byId(id), { left: 100 + x, top: 700 + y, width: 0, height: 0 });
		await fireEvent(byId(id), type);
	};
	/** Drags a finger from its first place through `points`. */
	const drag = async (points: readonly (readonly [number, number])[], id = "a-title") => {
		await touch("touchstart", 0, 0, id);
		for (const [x, y] of points) await touch("touchmove", x, y, id);
	};
	return { onClose, ontap, touch, drag };
}

const moved = (x: string, y: string) => ({
	"--toast-swipe-movement-x": x,
	"--toast-swipe-movement-y": y,
});

describe("Toast.Root", () => {
	it("follows a finger along one axis, and goes once it is let go past the threshold", async () => {
		const { onClose, drag, touch } = await draw();
		expect(byId("a")).toHaveStyle(moved("0px", "0px"));
		await drag([
			[2, 0],
			[30, 5],
			[62, 9],
		]);
		// It counts from the finger's first move.
		expect(byId("a")).toHaveStyle({ ...moved("60px", "0px"), transition: "none" });
		expect(classOf("a")).toContain("ui-swiping");
		await touch("touchend", 62, 9);
		expect(onClose).toHaveBeenCalledOnce();
		await vi.waitFor(() => expect(isShown("a")).toBe(false));
	});

	it.each([
		{
			name: "a short swipe",
			points: [
				[2, 0],
				[30, 0],
			],
			end: "touchend",
		},
		{
			name: "one that comes back",
			points: [
				[2, 0],
				[70, 0],
				[20, 0],
			],
			end: "touchend",
		},
		{
			name: "one that the page takes over",
			points: [
				[2, 0],
				[70, 0],
			],
			end: "touchcancel",
		},
		{
			name: "one in another direction",
			points: [
				[-2, 0],
				[-90, 0],
			],
			end: "touchend",
		},
	] as const)("goes back after $name", async ({ points, end }) => {
		const { onClose, drag, touch } = await draw();
		await drag(points);
		const [x, y] = points.at(-1)!;
		await touch(end, x, y);
		expect(onClose).not.toHaveBeenCalled();
		expect(byId("a")).toHaveStyle(moved("0px", "0px"));
		expect(classOf("a")).not.toContain("ui-swiping");
	});

	it("starts afresh with a new finger, after one whose end Lynx never told", async () => {
		const { onClose, drag, touch } = await draw();
		await drag([
			[1, 0],
			[30, 0],
		]);
		await touch("touchstart", 90, 0);
		expect(byId("a")).toHaveStyle(moved("0px", "0px"));
		await touch("touchmove", 91, 0);
		await touch("touchend", 91, 0);
		expect(onClose).not.toHaveBeenCalled();
	});

	it("swipes only in its `swipeDirection`", async () => {
		const { onClose, drag, touch } = await draw({ swipeDirection: "up" });
		await drag([
			[0, -2],
			[0, -80],
		]);
		expect(classOf("a")).toContain("ui-swipe-direction-up");
		await touch("touchend", 0, -80);
		expect(onClose).toHaveBeenCalledOnce();
	});

	it("leaves a finger on a button in it to the button", async () => {
		const { onClose, ontap, drag, touch } = await draw();
		await drag(
			[
				[2, 0],
				[80, 0],
			],
			"a-action",
		);
		await touch("touchend", 80, 0, "a-action");
		expect(onClose).not.toHaveBeenCalled();
		await userEvent.tap(byId("a-action"));
		expect(ontap).toHaveBeenCalledOnce();
	});

	it("swipes away nowhere with an anchor", async () => {
		await render(ToastAnchored);
		for (const [type, left] of [
			["touchstart", 0],
			["touchmove", 2],
			["touchmove", 90],
		] as const) {
			await fireEvent.layout(byId("copied"), { left, top: 0, width: 0, height: 0 });
			await fireEvent(byId("copied"), type);
		}
		expect(classOf("copied")).not.toContain("ui-swiping");
	});
});
