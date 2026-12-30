import { MouseButton } from "@opentui/core";
import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { Switch } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import FieldMisplaced from "../field/fixtures/field-misplaced.svelte";
import SwitchApp from "./fixtures/switch-app.svelte";

async function draw(props: ComponentProps<typeof SwitchApp> = {}) {
	const screen = await drawScreen(SwitchApp, props);
	const { act, boxOf, linesOf, mouse, setup } = screen;
	return {
		...screen,
		/** What the switch and its thumb show. */
		shown: () => `${linesOf("switch says")![0]!.split(" ")[0]} ${linesOf("thumb")![0]}`,
		says: (id: "switch" | "field") => linesOf(`${id} says`)![0],
		/** The main button goes down on the switch and up at `x`, `y`. */
		drag: (x: number, y: number) => {
			const [fromX, fromY] = boxOf("switch");
			return act(() => mouse.drag(fromX, fromY, x, y));
		},
		rightClick: () => {
			const [x, y] = boxOf("switch");
			return act(() => mouse.click(x, y, MouseButton.RIGHT));
		},
		/** A key as the kitty protocol sends one that is held: `:2` is a repeat. */
		holdSpace: async () => {
			for (const kind of [1, 2, 2]) {
				await act(() => setup.renderer.stdin.emit("data", Buffer.from(`\x1b[32;1:${kind}u`)));
			}
		},
	};
}

const ON = "on ●";
const OFF = "off ○";

describe("Switch.Root", () => {
	describe("turns over", () => {
		it("by a click on it or on its label, once each, and tells the app of it", async () => {
			const { app, log, click, shown } = await draw();
			expect(shown()).toBe(OFF);
			await click("switch");
			expect(shown()).toBe(ON);
			expect(app.heldChecked()).toBe(true);
			await click("label");
			expect(shown()).toBe(OFF);
			expect(log).toEqual(["true:none:up", "false:none:down"]);
		});

		it("by Enter and Space, once for a key that is held", async () => {
			const { log, focus, press, holdSpace, shown } = await draw();
			await focus("switch");
			await press("Enter");
			expect(shown()).toBe(ON);
			await holdSpace();
			expect(shown()).toBe(OFF);
			await press("Down");
			expect(log).toEqual(["true:none:return", "false:none:space"]);
		});
	});

	it("stays as it is for another button, and for a press that ends beside it", async () => {
		const { log, rightClick, drag } = await draw();
		await rightClick();
		await drag(30, 6);
		expect(log).toEqual([]);
	});

	describe("while the app refuses", () => {
		it("stays when onCheckedChange cancels, and its field hears nothing", async () => {
			const { app, click, press, shown, says } = await draw({
				field: { validationMode: "onChange", validate: () => "No" },
				root: { onCheckedChange: (_next, details) => details.cancel() },
			});
			await click("switch");
			await press("Space");
			expect(shown()).toBe(OFF);
			expect(app.heldChecked()).toBe(false);
			expect(says("field")).toBe("focused");
		});

		it("stays when the binding doesn't take the new state", async () => {
			const { click, shown } = await draw({ checked: true, accepts: () => false });
			await click("switch");
			expect(shown()).toBe(ON);
		});

		it("stays when the app's own press handler prevents it", async () => {
			const { log, click, press } = await draw({
				root: { onPress: (event) => event.preventSohedraHandler() },
			});
			await click("switch");
			await press("Enter");
			expect(log).toEqual([]);
		});
	});

	it("follows the app, which it doesn't tell of that", async () => {
		const { props, act, log, click, shown } = await draw({ checked: true });
		expect(shown()).toBe(ON);
		props.checked = false;
		await act();
		expect(shown()).toBe(OFF);
		expect(log).toEqual([]);
		await click("switch");
		expect(log).toEqual(["true:none:up"]);
	});

	it("starts on with defaultChecked, which the app's own state goes over", async () => {
		const { shown } = await draw({ root: { defaultChecked: true } });
		expect(shown()).toBe(ON);
		const held = await draw({ checked: false, root: { defaultChecked: true } });
		expect(held.shown()).toBe(OFF);
	});

	describe("disabled", () => {
		it.each([
			{ by: "itself", props: { root: { disabled: true } } },
			{ by: "its field", props: { field: { disabled: true } } },
		])("by $by takes no press and no focus, and says so", async ({ props }) => {
			const { log, click, focus, press, focused, says } = await draw(props);
			await click("switch");
			await click("label");
			await focus("switch");
			await press("Enter");
			expect(log).toEqual([]);
			expect(focused()).toBeNull();
			expect(says("switch")).toBe("off disabled");
		});

		it("under the user lets go of its field's focus, and takes no key", async () => {
			const { props, act, log, focus, press, says } = await draw();
			await focus("switch");
			props.root = { disabled: true };
			await act();
			expect(says("field")).toBe("-");
			await press("Enter");
			expect(log).toEqual([]);
		});
	});

	it("takes focus while it is read-only, and no press", async () => {
		const { log, click, press, focused, says } = await draw({ root: { readOnly: true } });
		await click("switch");
		await press("Space");
		await click("label");
		expect(focused()).toBe("switch");
		expect(says("switch")).toBe("off read-only focused");
		expect(log).toEqual([]);
	});

	describe("in its Field", () => {
		it("is filled while on, dirty while not as at first, and touched once left", async () => {
			const { click, focus, says } = await draw({ root: { defaultChecked: true } });
			expect(says("field")).toBe("filled");
			await click("switch");
			expect(says("field")).toBe("focused dirty");
			await click("switch");
			await focus("elsewhere");
			expect(says("field")).toBe("touched filled");
			expect(says("switch")).toBe("on touched filled");
		});

		it("is validated once with each change, the app's too, with onChange", async () => {
			const validate = vi.fn((on: unknown) => (on ? null : "Needed"));
			const { props, act, click, linesOf } = await draw({
				field: { validationMode: "onChange", validate },
			});
			await click("switch");
			await click("switch");
			expect(validate.mock.calls.map(([on]) => on)).toEqual([true, false]);
			expect(linesOf("error")).toEqual(["Needed"]);
			props.checked = true;
			await act();
			expect(validate).toHaveBeenCalledTimes(3);
			expect(linesOf("error")).toBeNull();
		});

		it("is validated as it is left with onBlur, and not as it goes or is disabled", async () => {
			const validate = vi.fn(() => "Needed");
			const field = { validationMode: "onBlur", validate } as const;
			const { props, act, focus, says } = await draw({ field });
			await focus("switch");
			props.mounted = false;
			await act();
			expect(says("field")).toBe("-");
			props.mounted = true;
			await act();
			await focus("switch");
			props.root = { disabled: true };
			await act();
			await focus("elsewhere");
			expect(validate).not.toHaveBeenCalled();
			props.root = {};
			await act();
			await focus("switch");
			await focus("elsewhere");
			expect(validate).toHaveBeenCalledExactlyOnceWith(false, {});
		});
	});

	describe("in a Form", () => {
		it("is submitted as whether it is on, under its field's name", async () => {
			const { app, act, log, click } = await draw({ root: { name: "own" } });
			await act(app.submit);
			await click("switch");
			await act(app.submit);
			expect(log).toEqual(['submit:{"wifi":false}', "true:none:up", 'submit:{"wifi":true}']);
		});

		it("holds the form back while it is required and off, and gets the focus", async () => {
			const { app, act, log, press, focused, linesOf } = await draw({ root: { required: true } });
			await act(app.submit);
			expect(log).toEqual([]);
			expect(linesOf("missing")).toEqual(["Turn it on"]);
			expect(linesOf("switch says")).toEqual(["off required focused invalid"]);
			expect(focused()).toBe("switch");
			await press("Space");
			expect(linesOf("missing")).toBeNull();
			await act(app.submit);
			expect(log.at(-1)).toBe('submit:{"wifi":true}');
		});

		it("goes back to its default on a reset, without telling the app", async () => {
			const { app, act, log, click, shown, says } = await draw({ root: { defaultChecked: true } });
			await click("switch");
			log.length = 0;
			await act(app.reset);
			expect(shown()).toBe(ON);
			expect(app.heldChecked()).toBe(true);
			expect(says("field")).toBe("focused filled");
			expect(log).toEqual([]);
		});
	});
});

describe("Switch.Thumb", () => {
	it("throws outside a Root", async () => {
		await expect(drawScreen(FieldMisplaced, { part: Switch.Thumb })).rejects.toThrow(
			"Sohedra: <Switch.Thumb> must be placed within <Switch.Root>.",
		);
	});
});
