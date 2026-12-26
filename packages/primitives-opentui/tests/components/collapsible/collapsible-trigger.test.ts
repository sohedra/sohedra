// Collapsible.Trigger in the terminal: a press opens and closes the panel, unless the trigger or the
// collapsible is disabled, or `onOpenChange` cancels it.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";

import type { CollapsibleRootChangeEventDetails } from "../../../src/index.js";
import { drawnText } from "../../kit/kit-app.js";
import CollapsibleDemo from "./fixtures/collapsible-demo.svelte";

describe("Collapsible.Trigger", () => {
	it("opens and closes the panel, and tells why", async () => {
		const onOpenChange = vi.fn((_open: boolean, _details: CollapsibleRootChangeEventDetails) => {});
		const { setup, frame } = await drawnText(CollapsibleDemo, { onOpenChange });
		await setup.mockMouse.click(1, 0);
		expect(await frame()).toContain("open");
		setup.renderer.root.findDescendantById("trigger")!.focus();
		setup.mockInput.pressEnter();
		expect(await frame()).toContain("closed");
		expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
		expect(onOpenChange.mock.calls[0]![1].reason).toBe(REASONS.triggerPress);
	});

	it("stays closed when onOpenChange cancels", async () => {
		const onOpenChange = (_open: boolean, details: CollapsibleRootChangeEventDetails) =>
			details.cancel();
		const { setup, frame } = await drawnText(CollapsibleDemo, { onOpenChange });
		await setup.mockMouse.click(1, 0);
		expect(await frame()).toContain("closed");
	});

	it.each([{ disabled: true }, { triggerDisabled: true }])(
		"does nothing with %o",
		async (props) => {
			const { setup, frame } = await drawnText(CollapsibleDemo, props);
			await setup.mockMouse.click(1, 0);
			expect(await frame()).toContain("closed");
		},
	);
});
