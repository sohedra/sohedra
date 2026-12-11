// Popover.Root on Lynx: a tap outside closes it, a tap inside a nested popover keeps both open, a
// tap outside closes both, and a closed popup unmounts a frame later.
import { fireEvent, render, screen } from "@sohedra/lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";

const state = () => screen.getByText(/^outer /).textContent;

describe("Popover.Root", () => {
	it("closes on a tap outside", async () => {
		const onOpenChange = vi.fn();
		await render(PopoverDemo, { props: { onOpenChange } });
		await fireEvent.tap(byId("outer-trigger"));
		await fireEvent.tap(byId("outside"));
		expect(state()).toBe("outer closed, inner closed");
		expect(onOpenChange.mock.lastCall?.[1].reason).toBe("outside-press");
	});

	it("keeps both open on a tap inside the nested one, and closes both on a tap outside", async () => {
		await render(PopoverDemo);
		await fireEvent.tap(byId("outer-trigger"));
		await fireEvent.tap(byId("inner-trigger"));
		expect(state()).toBe("outer open, inner open");
		await fireEvent.tap(byId("inner-content"));
		expect(state()).toBe("outer open, inner open");
		await fireEvent.tap(byId("outside"));
		expect(state()).toBe("outer closed, inner closed");
	});

	it("unmounts its popup a frame after it closes", async () => {
		await render(PopoverDemo);
		await fireEvent.tap(byId("outer-trigger"));
		expect(screen.queryByText("Outer popover")).not.toBeNull();
		await fireEvent.tap(byId("outside"));
		await vi.waitFor(() => expect(screen.queryByText("Outer popover")).toBeNull());
	});

	it("unmounts its popup when it closes after its opening completed", async () => {
		await render(PopoverDemo);
		await fireEvent.tap(byId("outer-trigger"));
		await new Promise((resolve) => setTimeout(resolve, 100));
		await fireEvent.tap(byId("outside"));
		await vi.waitFor(() => expect(screen.queryByText("Outer popover")).toBeNull());
	});

	it("opens and closes after Lynx's main thread drew its first frame", async () => {
		await render(PopoverDemo, { lynx: { firstFrame: true } });
		await fireEvent.tap(byId("outer-trigger"));
		expect(state()).toBe("outer open, inner closed");
		await fireEvent.tap(byId("outside"));
		expect(state()).toBe("outer closed, inner closed");
	});
});
