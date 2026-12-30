import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import CollapsibleStates from "./fixtures/collapsible-states.svelte";

/** A collapsible whose panel stays mounted, with every state its parts were given. */
async function draw(props: Omit<ComponentProps<typeof CollapsibleStates>, "told"> = {}) {
	const told: Record<string, object[]> = {};
	const screen = await drawScreen(CollapsibleStates, { ...props, told });
	return { ...screen, last: (part: string) => told[part]?.at(-1) };
}

describe("Collapsible's parts", () => {
	it("are told whether the panel is open, which it is at once", async () => {
		const { click, last } = await draw();
		for (const part of ["Root", "Trigger", "Panel"]) {
			expect(last(part)).toEqual({ open: false, disabled: false, transitionStatus: undefined });
		}
		await click("trigger");
		for (const part of ["Root", "Trigger", "Panel"]) {
			expect(last(part)).toEqual({ open: true, disabled: false, transitionStatus: "idle" });
		}
		await click("trigger");
		for (const part of ["Root", "Trigger", "Panel"]) {
			expect(last(part)).toEqual({ open: false, disabled: false, transitionStatus: undefined });
		}
	});

	it("are told what is disabled: all of it, or the trigger alone", async () => {
		const all = await draw({ root: { disabled: true } });
		for (const part of ["Root", "Trigger", "Panel"]) {
			expect(all.last(part)).toMatchObject({ disabled: true });
		}
		const trigger = await draw({ triggerDisabled: true });
		expect(trigger.last("Trigger")).toMatchObject({ disabled: true });
		expect(trigger.last("Root")).toMatchObject({ disabled: false });
	});
});
