import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import DialogStates from "./fixtures/dialog-states.svelte";

/** The states a part was given, without the ones equal to the one before. */
const changes = (states: object[] = []) =>
	states.filter((state, index) => JSON.stringify(state) !== JSON.stringify(states[index - 1]));

describe("Dialog's parts", () => {
	it("give their children and `render` the state they are in as the dialog opens and closes", async () => {
		const told: Record<string, object[]> = {};
		const { click, press } = await drawScreen(DialogStates, { told });
		await click("trigger");
		await press("Escape");
		const open = { open: true, transitionStatus: undefined };
		const nested = { nested: false, nestedDialogOpen: false };
		expect(changes(told["Trigger"])).toEqual([
			{ open: false, disabled: false },
			{ open: true, disabled: false },
			{ open: false, disabled: false },
		]);
		expect(told["Backdrop"]).toContainEqual(open);
		expect(told["Viewport"]).toContainEqual({ ...open, ...nested });
		expect(told["Popup"]).toContainEqual({ ...open, ...nested });
		expect(told["Close"]).toEqual([{ disabled: false }]);
		expect(told["Title"]).toEqual([{}]);
		expect(told["Description"]).toEqual([{}]);
	});

	it("tell a disabled Trigger and Close so", async () => {
		const told: Record<string, object[]> = {};
		await drawScreen(DialogStates, { told, disabled: true, defaultOpen: true });
		expect(told["Trigger"]!.at(-1)).toEqual({ open: true, disabled: true });
		expect(told["Close"]!.at(-1)).toEqual({ disabled: true });
	});
});
