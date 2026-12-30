// useButton in the terminal: a click that ends on the box presses it, and so do Enter and Space,
// the user's onPress before the part's; a disabled one hears none of them.
import { KeyEvent, type MouseEvent } from "@opentui/core";
import { MouseButtons } from "@opentui/core/testing";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import { drawn } from "../../kit/kit-app.js";
import ButtonPress from "./fixtures/button-press.svelte";

/** Enter, as OpenTUI parses it. */
const ENTER = {
	name: "return",
	ctrl: false,
	meta: false,
	shift: false,
	option: false,
	sequence: "\r",
	number: false,
	raw: "\r",
	source: "raw",
} as const;

async function draw(props: Record<string, unknown> = {}) {
	const heard: string[] = [];
	const user = {
		onPress: () => heard.push("user"),
		onMouseDown: () => heard.push("down"),
		...(props.user as object),
	};
	const setup = await drawn(ButtonPress, { ...props, heard, user });
	await setup.renderOnce();
	return { setup, heard, box: setup.renderer.root.findDescendantById("part")! };
}

describe("useButton", () => {
	it("presses on a click, the user's handlers first", async () => {
		const { setup, heard } = await draw();
		await setup.mockMouse.click(1, 1);
		expect(heard).toEqual(["down", "user", "own"]);
	});

	it("doesn't press when the mouse goes up beside the box", async () => {
		const { setup, heard } = await draw();
		await setup.mockMouse.drag(1, 1, 12, 1);
		expect(heard).toEqual(["down"]);
		await setup.mockMouse.drag(12, 1, 1, 1);
		expect(heard).toEqual(["down"]);
	});

	it("presses when the mouse moves from its label to its padding, or back", async () => {
		const { setup, heard } = await draw({ label: "ab" });
		await setup.mockMouse.moveTo(0, 0);
		await setup.mockMouse.drag(0, 0, 4, 1);
		expect(heard).toEqual(["down", "user", "own"]);
		await setup.mockMouse.drag(4, 1, 0, 0);
		expect(heard.slice(3)).toEqual(["down", "user", "own"]);
	});

	it("doesn't press when the press began with another button", async () => {
		const { setup, heard } = await draw();
		await setup.mockMouse.pressDown(1, 1, MouseButtons.RIGHT);
		await setup.mockMouse.release(1, 1, MouseButtons.LEFT);
		expect(heard).toEqual(["down"]);
	});

	it("doesn't press once the user's handler prevents the press as it begins", async () => {
		const onMouseDown = (event: SohedraEvent<MouseEvent>) => event.preventSohedraHandler();
		const { setup, heard } = await draw({ user: { onMouseDown } });
		await setup.mockMouse.click(1, 1);
		expect(heard).toEqual([]);
	});

	it("forgets a press that ended beside it unseen", async () => {
		const { setup, heard } = await draw({ label: "ab" });
		await setup.mockMouse.pressDown(0, 0);
		await setup.mockMouse.release(8, 0);
		await setup.mockMouse.pressDown(8, 0);
		await setup.mockMouse.release(0, 0);
		expect(heard).toEqual(["down"]);
	});

	it("presses on Enter and Space", async () => {
		const { setup, heard, box } = await draw();
		box.focus();
		setup.mockInput.pressEnter();
		setup.mockInput.pressKey(" ");
		setup.mockInput.pressKey("a");
		expect(heard).toEqual(["user", "own", "user", "own"]);
	});

	it("presses once while a key is held", async () => {
		const { heard, box } = await draw();
		const held = (repeated: boolean) =>
			new KeyEvent({ ...ENTER, repeated, eventType: "press" } as ConstructorParameters<
				typeof KeyEvent
			>[0]);
		box.onKeyDown?.(held(false));
		box.onKeyDown?.(held(true));
		expect(heard).toEqual(["user", "own"]);
	});

	it("hears no press while disabled, the user's handler neither", async () => {
		const { setup, heard, box } = await draw({ disabled: true });
		await setup.mockMouse.click(1, 1);
		expect(box.focusable).toBe(false);
		expect(heard).toEqual(["down"]);
	});
});
