// Popover.Root on Lynx: a tap outside closes it, a tap inside a nested popover keeps both open, a
// tap outside closes both, and a closed popup unmounts; `close()` closes it, and its children get
// the active trigger's payload. Asked to close as Android's Back asks, the highest one closes.
import {
	fireEvent,
	render,
	screen,
	userEvent,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { PopoverRootChangeEventDetails } from "../../../src/index.js";
import { openOuter } from "../../kit/kit-popover.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverDetached from "./fixtures/popover-detached.svelte";
import PopoverKept from "./fixtures/popover-kept.svelte";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Root", () => {
	it("closes on a tap outside", async () => {
		const onOpenChange = vi.fn();
		await render(PopoverDemo, { props: { onOpenChange } });
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		await userEvent.tap(screen.getByTestId("outside"));
		expect(screen.getByTestId("state")).toHaveTextContent("outer closed, inner closed");
		expect(onOpenChange.mock.lastCall?.[1].reason).toBe("outside-press");
	});

	it("keeps both open on a tap inside the nested one, and closes both on a tap outside", async () => {
		await render(PopoverDemo);
		const state = screen.getByTestId("state");
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		await userEvent.tap(screen.getByTestId("inner-trigger"));
		expect(state).toHaveTextContent("outer open, inner open");
		await userEvent.tap(screen.getByTestId("inner-content"));
		expect(state).toHaveTextContent("outer open, inner open");
		await userEvent.tap(screen.getByTestId("outside"));
		expect(state).toHaveTextContent("outer closed, inner closed");
	});

	it("unmounts its popup once it closes", async () => {
		await render(PopoverDemo);
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		const popup = screen.getByText("Outer popover");
		await userEvent.tap(screen.getByTestId("outside"));
		expect(popup).not.toBeOnTheScreen();
		expect(screen.getByTestId("page").parent!.children).toHaveLength(1);
	});

	it("closes through close()", async () => {
		const onOpenChange = vi.fn();
		const { rerender } = await render(PopoverParts, { props: { onOpenChange, closeNow: false } });
		await openOuter();
		await rerender({ closeNow: true });
		expect(screen.getByTestId("trigger-state")).toHaveTextContent("closed");
		expect(onOpenChange.mock.lastCall?.[1].reason).toBe("imperative-action");
	});

	it("passes the active trigger's payload to its children", async () => {
		await render(PopoverParts);
		expect(screen.getByTestId("payload")).toHaveTextContent("none");
		await openOuter();
		expect(screen.getByTestId("payload")).toHaveTextContent("from the trigger");
	});

	it("stays mounted after a close that asked for it, until unmount()", async () => {
		const props = { keeps: true, unmountNow: false };
		const { rerender } = await render(PopoverDetached, { props });
		await userEvent.tap(screen.getByTestId("one"));
		const popup = screen.getByTestId("popup");
		await userEvent.tap(screen.getByTestId("one"));
		expect(popup).toBeOnTheScreen();
		await rerender({ unmountNow: true });
		expect(popup).not.toBeOnTheScreen();
	});
});

/** The overlay a popup is drawn in. */
function overlayOf(element: ScreenElement): ScreenElement {
	let at: ScreenElement | null = element;
	while (at && at.tag !== "overlay") at = at.parent;
	return at!;
}

describe("Popover.Root on a desktop", () => {
	it("closes on Escape, the nested one first", async () => {
		const onOpenChange = vi.fn();
		await render(PopoverDemo, { systemInfo: { platform: "macOS" }, props: { onOpenChange } });
		const state = screen.getByTestId("state");
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		await userEvent.tap(screen.getByTestId("inner-trigger"));
		await fireEvent(screen.getByTestId("inner-content"), "keydown", { key: "Escape" });
		expect(state).toHaveTextContent("outer open, inner closed");
		await fireEvent(screen.getByTestId("inner-trigger"), "keydown", { key: "Escape" });
		expect(state).toHaveTextContent("outer closed, inner closed");
		expect(onOpenChange.mock.lastCall?.[1].reason).toBe("escape-key");
	});
});

describe("Popover.Root, asked to close as Android's Back asks", () => {
	it("closes, and says why", async () => {
		const onOpenChange = vi.fn();
		await render(PopoverDemo, { props: { onOpenChange } });
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		await fireEvent(overlayOf(screen.getByText("Outer popover")), "requestclose");
		expect(screen.getByTestId("state")).toHaveTextContent("outer closed, inner closed");
		expect(onOpenChange.mock.lastCall?.[1].reason).toBe("escape-key");
	});

	it("closes the nested one first, whichever overlay was asked", async () => {
		await render(PopoverDemo);
		const state = screen.getByTestId("state");
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		const outer = overlayOf(screen.getByText("Outer popover"));
		await userEvent.tap(screen.getByTestId("inner-trigger"));
		await fireEvent(outer, "requestclose");
		expect(state).toHaveTextContent("outer open, inner closed");
		await fireEvent(outer, "requestclose");
		expect(state).toHaveTextContent("outer closed, inner closed");
	});

	it("closes the one below when a closed one is kept mounted above it", async () => {
		await render(PopoverKept);
		await userEvent.tap(screen.getByTestId("lower-trigger"));
		await userEvent.tap(screen.getByTestId("upper-trigger"));
		const upper = overlayOf(screen.getByTestId("upper"));
		await fireEvent(upper, "requestclose");
		expect(screen.getByTestId("kept-state")).toHaveTextContent("lower open, upper closed");
		await fireEvent(upper, "requestclose");
		expect(screen.getByTestId("kept-state")).toHaveTextContent("lower closed, upper closed");
	});

	it("closes one popup for one swipe, which iOS reports several times", async () => {
		await render(PopoverDemo, { systemInfo: { platform: "iOS" } });
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		await userEvent.tap(screen.getByTestId("inner-trigger"));
		const inner = overlayOf(screen.getByTestId("inner-content"));
		await Promise.all([1, 2, 3].map(() => fireEvent(inner, "onRequestClose")));
		expect(screen.getByTestId("state")).toHaveTextContent("outer open, inner closed");
	});

	it("stays open when the change is canceled", async () => {
		const onOpenChange = (open: boolean, details: object) => {
			if (!open) (details as PopoverRootChangeEventDetails).cancel();
		};
		await render(PopoverDemo, { props: { onOpenChange } });
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		await fireEvent(overlayOf(screen.getByText("Outer popover")), "requestclose");
		expect(screen.getByTestId("state")).toHaveTextContent("outer open, inner closed");
	});
});
