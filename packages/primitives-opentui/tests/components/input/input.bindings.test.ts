// Input in the terminal: what is typed goes through onValueChange to its binding, a refused change
// shows the old text again, and a text written from outside is no change of the user's.
import { describe, expect, it, vi } from "vitest";

import type { InputChangeEventDetails, InputProps } from "../../../src/index.js";
import { drawnText } from "../../kit/kit-app.js";
import InputDemo from "./fixtures/input-demo.svelte";

async function draw(props: InputProps = {}) {
	const { setup, frame } = await drawnText(InputDemo, props);
	setup.renderer.root.findDescendantById("input")!.focus();
	return { type: (text: string) => setup.mockInput.typeText(text), frame };
}

describe("Input", () => {
	it("tells of each change, and binds the text", async () => {
		const onValueChange = vi.fn((_value: string, _details: InputChangeEventDetails) => {});
		const { type, frame } = await draw({ onValueChange });
		await type("abc");
		expect(onValueChange.mock.calls.map(([text]) => text)).toEqual(["a", "ab", "abc"]);
		expect(await frame()).toBe("abc\nabc");
	});

	it("shows the old text again when a change is refused", async () => {
		const { type, frame } = await draw({
			onValueChange: (text, details) => text.includes("b") && details.cancel(),
		});
		await type("ab");
		expect(await frame()).toBe("a\na");
	});

	it("shows a text written from outside without telling of a change", async () => {
		const onValueChange = vi.fn();
		const { frame } = await draw({ value: "one", onValueChange });
		expect(await frame()).toBe("one\none");
		expect(onValueChange).not.toHaveBeenCalled();
	});
});
