// Popover.Root on Lynx: a tap outside closes it, a tap inside a nested popover keeps both open, a
// tap outside closes both, and a closed popup unmounts; `close()` closes it, and its children get
// the active trigger's payload.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { openOuter } from "../../kit/kit-popover.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";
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
});
