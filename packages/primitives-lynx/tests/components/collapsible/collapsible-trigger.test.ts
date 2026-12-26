// Collapsible.Trigger on Lynx: a press opens and closes the panel, unless the trigger or the
// collapsible is disabled, or `onOpenChange` cancels it.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { CollapsibleRootChangeEventDetails } from "../../../src/index.js";
import CollapsibleDemo from "./fixtures/collapsible-demo.svelte";

const state = () => screen.getByTestId("open").text;

describe("Collapsible.Trigger", () => {
	it("opens and closes the panel, and tells why", async () => {
		const onOpenChange = vi.fn((_open: boolean, _details: CollapsibleRootChangeEventDetails) => {});
		await render(CollapsibleDemo, { props: { onOpenChange } });
		await userEvent.tap(screen.getByTestId("trigger"));
		expect(state()).toBe("open");
		await userEvent.tap(screen.getByTestId("trigger"));
		expect(state()).toBe("closed");
		expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
		expect(onOpenChange.mock.calls[0]![1].reason).toBe(REASONS.triggerPress);
	});

	it("stays closed when onOpenChange cancels", async () => {
		const onOpenChange = (_open: boolean, details: CollapsibleRootChangeEventDetails) =>
			details.cancel();
		await render(CollapsibleDemo, { props: { onOpenChange } });
		await userEvent.tap(screen.getByTestId("trigger"));
		expect(state()).toBe("closed");
	});

	it.each([{ disabled: true }, { triggerDisabled: true }])(
		"does nothing with %o",
		async (props) => {
			await render(CollapsibleDemo, { props });
			const trigger = screen.getByTestId("trigger");
			await userEvent.tap(trigger);
			expect(state()).toBe("closed");
			expect(trigger.attribute("accessibility-traits")).toBe("button,disabled");
			expect(trigger.attribute("class")).toContain("ui-disabled");
		},
	);
});
