// Popover's triggers outside its Root on Lynx: a handle opens the popover with the trigger's payload,
// and one trigger takes over from another.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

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

	it("need a Root or a handle", async () => {
		await expect(render(PopoverOrphan)).rejects.toThrow(/Popover\.Trigger/);
	});
});
