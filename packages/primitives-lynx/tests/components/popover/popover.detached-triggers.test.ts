// Popover's triggers outside its Root on Lynx: a handle opens the popover with the trigger's payload,
// and one trigger takes over from another.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import PopoverDetached from "./fixtures/popover-detached.svelte";
import PopoverOrphan from "./fixtures/popover-orphan.svelte";

describe("Popover's detached triggers", () => {
	it("open the popover with their payload, and close it", async () => {
		const changes: string[] = [];
		await render(PopoverDetached, { props: { changes } });
		await userEvent.tap(screen.getByTestId("one"));
		expect(screen.getByTestId("popup")).toHaveTextContent("first");
		await userEvent.tap(screen.getByTestId("two"));
		expect(screen.getByTestId("popup")).toHaveTextContent("second");
		await userEvent.tap(screen.getByTestId("two"));
		expect(screen.queryByTestId("popup")).toBeNull();
		expect(changes).toEqual(["true trigger-press", "true trigger-press", "false trigger-press"]);
	});

	it("tell the popup's styles that it moved, once it is placed at the other one", async () => {
		await render(PopoverDetached);
		let answer = () => {};
		const box = { left: 0, top: 0, width: 100, height: 40 };
		await userEvent.tap(screen.getByTestId("one"));
		const popup = screen.getByTestId("popup");
		await fireEvent.layout(popup.parent!, box);
		hostApp.answer(
			"boundingClientRect",
			() => new Promise((resolve) => (answer = () => resolve(box))),
		);
		await userEvent.tap(screen.getByTestId("two"));
		await new Promise((resolve) => setTimeout(resolve, 60));
		expect(popup.attribute("class")).not.toContain("ui-instant");
		hostApp.answer("boundingClientRect", () => box);
		answer();
		await vi.waitFor(async () => {
			await fireEvent(popup, "layoutchange");
			expect(popup.attribute("class")).toContain("ui-instant-trigger-change");
		});
	});

	it("need a Root or a handle", async () => {
		await expect(render(PopoverOrphan)).rejects.toThrow(/Popover\.Trigger/);
	});
});
