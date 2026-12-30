import { describe, expect, it, vi } from "vitest";

import { start } from "../../helpers/app.ts";

const Page = svelte`
	<script>
		let { onUp } = $props();
	</script>
	<box width={10} height={3} onMouseUp={onUp}><text>Press</text></box>
`;
const RIGHT = 2;
/** As VS Code's terminal sends them: the right button goes down, and the mouse moves with none. */
const RIGHT_DOWN = "\x1b[<2;3;2M";
const MOVE = "\x1b[<35;5;2M";

/** An app whose terminal is told of each turn of the mouse, off and on. */
async function startWithMouse() {
	const onUp = vi.fn();
	const app = await start(Page, { onUp });
	// OpenTUI finds what is under the mouse in the last frame.
	await app.frame();
	const { mockMouse: mouse, renderer } = app.setup;
	const turns: boolean[] = [];
	const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(renderer), "useMouse")!;
	Object.defineProperty(renderer, "useMouse", {
		get: () => setter.get!.call(renderer),
		set(isOn: boolean) {
			turns.push(isOn);
			setter.set!.call(renderer, isOn);
		},
	});
	const send = (bytes: string) => void renderer.stdin.emit("data", Buffer.from(bytes));
	return { ...app, mouse, renderer, turns, onUp, send };
}

describe("a terminal that loses the release of a mouse button", () => {
	it("is asked for the mouse again as it moves with no button down", async () => {
		const { renderer, turns, send } = await startWithMouse();
		send(RIGHT_DOWN);
		expect(turns).toEqual([]);
		send(MOVE);
		expect([turns, renderer.useMouse]).toEqual([[false, true], true]);
		send(MOVE);
		expect(turns).toHaveLength(2);
	});

	it("is left alone after whole clicks, and while a button drags", async () => {
		const { mouse, turns, onUp } = await startWithMouse();
		await mouse.click(2, 1);
		await mouse.click(2, 1, RIGHT);
		await mouse.moveTo(4, 1);
		await mouse.drag(1, 1, 6, 1);
		await mouse.moveTo(4, 1);
		expect(turns).toEqual([]);
		expect(onUp).toHaveBeenCalled();
	});

	it("keeps the mouse off for an app that turned it off", async () => {
		const { renderer, turns, send } = await startWithMouse();
		send(RIGHT_DOWN);
		renderer.useMouse = false;
		send(MOVE);
		expect([turns, renderer.useMouse]).toEqual([[false], false]);
	});

	it("is left alone once the app has ended", async () => {
		const { turns, unmount, send } = await startWithMouse();
		send(RIGHT_DOWN);
		await unmount();
		send(MOVE);
		expect(turns).toEqual([]);
	});
});
