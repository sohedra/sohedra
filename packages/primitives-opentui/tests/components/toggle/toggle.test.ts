import { KeyEvent, MouseEvent } from "@opentui/core";
import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ToggleChangeEventDetails, ToggleProps } from "../../../src/index.js";
import { drawEntry } from "../../kit/kit-entry.js";
import ToggleApp from "./fixtures/toggle-app.svelte";

async function draw(props: ComponentProps<typeof ToggleApp> = {}) {
	const app = await drawEntry(ToggleApp, props);
	return { ...app, star: () => app.linesOf("star")![0] };
}

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("Toggle", () => {
	it("goes on and off by a click, Enter and Space, and gives what caused it", async () => {
		const heard: ToggleChangeEventDetails[] = [];
		const onPressedChange: ToggleProps["onPressedChange"] = (_pressed, details) =>
			void heard.push(details);
		const { click, press, focused, star, app, told } = await draw({ star: { onPressedChange } });
		expect(star()).toBe("☆");
		await click("star");
		expect([star(), app.pressedNow(), focused()]).toEqual(["★", true, "star"]);
		await press("Enter");
		expect([star(), app.pressedNow()]).toEqual(["☆", false]);
		await press("Space");
		expect(star()).toBe("★");
		expect(told()).toEqual(["true:none", "false:none", "true:none"]);
		expect(heard[0]!.event).toBeInstanceOf(MouseEvent);
		expect(heard[1]!.event).toBeInstanceOf(KeyEvent);
	});

	it("starts on with `defaultPressed`, and tells of a change of that, which does nothing", async () => {
		const errors = vi.spyOn(console, "error").mockImplementation(() => {});
		const { props, act, star, told } = await draw({ star: { defaultPressed: true } });
		expect(star()).toBe("★");
		props.star = { defaultPressed: false };
		await act();
		expect(star()).toBe("★");
		expect(errors).toHaveBeenCalledWith(expect.stringContaining("default pressed state"));
		expect(told()).toEqual([]);
	});

	it("shows what the app sets, and stays when the app drops or cancels a change", async () => {
		const { props, act, app, click, star, told } = await draw({
			pressed: false,
			keepsPressed: true,
		});
		await act(() => app.setPressed(true));
		expect(star()).toBe("★");
		await click("star");
		expect(star()).toBe("★");
		props.keepsPressed = false;
		props.star = { onPressedChange: (_pressed, details) => details.cancel() };
		await act();
		await click("star");
		expect(star()).toBe("★");
		expect(told()).toEqual(["false:none", "false:none"]);
	});

	it.each([
		{ by: "`disabled`", props: { star: { disabled: true } } },
		{ by: "a disabled fieldset around it", props: { isOff: true } },
	])("is turned off by $by: nothing presses it, and Tab passes it", async ({ props: off }) => {
		const { props, act, click, focus, press, focused, star, linesOf, told } = await draw(off);
		expect([star(), linesOf("pin")]).toEqual(["☆ off", ["Pin off"]]);
		for (const id of ["star", "pin"]) {
			await click(id);
			await focus(id);
			await press("Enter");
		}
		expect(told()).toEqual([]);
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("after");
		props.star = {};
		props.isOff = false;
		await act();
		await click("star");
		expect([star(), linesOf("pin")]).toEqual(["★", ["Pin"]]);
	});

	it("is pressed once by each press as the app's own button", async () => {
		const { click, press, linesOf, told } = await draw();
		await click("pin");
		expect(linesOf("pin")).toEqual(["Pinned"]);
		await press("Enter");
		expect(told()).toEqual(["pin true", "pin false"]);
	});
});
