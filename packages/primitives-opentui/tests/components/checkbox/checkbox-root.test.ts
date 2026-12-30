import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import CheckboxApp from "./fixtures/checkbox-app.svelte";

async function draw(props: ComponentProps<typeof CheckboxApp> = {}) {
	const screen = await drawScreen(CheckboxApp, props, { width: 60 });
	const { act, linesOf, setup } = screen;
	return {
		...screen,
		/** The brackets with their mark. */
		mark: () => linesOf("checkbox")![0]!.slice(0, 3),
		says: (id: "checkbox" | "field") => linesOf(`${id} says`)![0],
		/** A key as the kitty protocol sends one that is held: `:2` is a repeat. */
		hold: async (key: "Space" | "Enter") => {
			const code = key === "Space" ? 32 : 13;
			for (const kind of [1, 2, 2]) {
				await act(() => setup.renderer.stdin.emit("data", Buffer.from(`\x1b[${code};1:${kind}u`)));
			}
		},
	};
}

describe("Checkbox.Root", () => {
	it("is ticked and unticked by a click on it or its label, once each, and tells the app", async () => {
		const { app, log, click, mark } = await draw();
		expect(mark()).toBe("[ ]");
		await click("checkbox");
		expect(mark()).toBe("[x]");
		expect(app.heldChecked()).toBe(true);
		await click("label", 25);
		expect(mark()).toBe("[ ]");
		expect(log).toEqual(["true:none", "false:none"]);
	});

	it("is ticked by Space, once while it is held, and not by Enter", async () => {
		const { log, focus, press, hold } = await draw();
		await focus("checkbox");
		await hold("Space");
		await press("Enter");
		expect(log.filter((entry) => entry.endsWith(":none"))).toEqual(["true:none"]);
	});

	it("stays as it is when onCheckedChange cancels", async () => {
		const { app, click, mark, says } = await draw({
			root: { onCheckedChange: (_next, details) => details.cancel() },
		});
		await click("checkbox");
		expect(mark()).toBe("[ ]");
		expect(app.heldChecked()).toBe(false);
		expect(says("field")).toBe("focused");
	});

	it("follows the app, which it doesn't tell of that", async () => {
		const { props, act, log, mark } = await draw({ checked: true });
		expect(mark()).toBe("[x]");
		props.checked = false;
		await act();
		expect(mark()).toBe("[ ]");
		expect(log).toEqual([]);
	});

	it("starts ticked with defaultChecked", async () => {
		const { mark, says } = await draw({ root: { defaultChecked: true } });
		expect(mark()).toBe("[x]");
		expect(says("field")).toBe("filled");
	});

	it("stays mixed while the app says so, and tells of the state under it", async () => {
		const { props, act, log, click, mark, says } = await draw({ root: { indeterminate: true } });
		expect(mark()).toBe("[-]");
		await click("checkbox");
		await click("checkbox");
		await click("checkbox");
		expect(says("checkbox")).toBe("mixed focused dirty filled");
		expect(log).toEqual(["true:none", "false:none", "true:none"]);
		props.root = {};
		await act();
		expect(mark()).toBe("[x]");
	});

	it.each([
		{ by: "itself", props: { root: { disabled: true } } },
		{ by: "its field", props: { field: { disabled: true } } },
		{ by: "its item", props: { item: { disabled: true } } },
	])("disabled by $by takes no press and no focus, and submits nothing", async ({ props }) => {
		const { log, click, focus, press, focused, says } = await draw(props);
		await click("checkbox");
		await click("label", 25);
		await focus("checkbox");
		await press("Space");
		await press("Enter");
		expect(focused()).toBeNull();
		expect(says("checkbox")).toBe("off disabled");
		expect(log).toEqual([]);
	});

	it("takes focus while it is read-only, and no press but the Enter that submits", async () => {
		const { log, click, press, says } = await draw({ root: { readOnly: true } });
		await click("checkbox");
		await press("Space");
		await click("label", 25);
		expect(says("checkbox")).toBe("off read-only focused");
		await press("Enter");
		expect(log).toEqual(['submit:{"terms":false}']);
	});

	describe("in its Field", () => {
		it("is focused from the start when it is made so", async () => {
			const { focused, says } = await draw({ root: { focused: true } });
			expect(focused()).toBe("checkbox");
			expect(says("field")).toBe("focused");
		});

		it("is dirty while it isn't as at first, and touched once left", async () => {
			const { click, focus, says } = await draw({ root: { defaultChecked: true } });
			await click("checkbox");
			expect(says("field")).toBe("focused dirty");
			await click("checkbox");
			await focus("elsewhere");
			expect(says("field")).toBe("touched filled");
		});

		it("is validated as it is left with onBlur, and not as it goes or is disabled", async () => {
			const validate = vi.fn(() => "No");
			const { props, act, focus, says, linesOf } = await draw({
				field: { validationMode: "onBlur", validate },
			});
			await focus("checkbox");
			props.mounted = false;
			await act();
			props.mounted = true;
			await act();
			await focus("checkbox");
			props.root = { disabled: true };
			await act();
			expect(says("field")).toBe("-");
			expect(validate).not.toHaveBeenCalled();
			props.root = {};
			await act();
			await focus("checkbox");
			await focus("elsewhere");
			expect(validate).toHaveBeenCalledExactlyOnceWith(false, {});
			expect(linesOf("error")).toEqual(["No"]);
		});

		it("is validated once with each change with onChange", async () => {
			const validate = vi.fn((checked: unknown) => (checked ? null : "No"));
			const { props, act, click, linesOf } = await draw({
				field: { validationMode: "onChange", validate },
			});
			await click("checkbox");
			props.checked = false;
			await act();
			expect(validate.mock.calls.map(([checked]) => checked)).toEqual([true, false]);
			expect(linesOf("error")).toEqual(["No"]);
		});
	});

	describe("in a Form", () => {
		it("is submitted by Enter as whether it is ticked, unless the app's handler keeps the key", async () => {
			const { props, act, log, focus, press } = await draw({ root: { name: "own" } });
			await focus("checkbox");
			await press("Space");
			log.length = 0;
			await press("Enter");
			expect(log).toEqual(['submit:{"terms":true}']);
			props.root = { onKeyDown: (key) => key.preventSohedraHandler() };
			await act();
			await press("Enter");
			await press("Space");
			expect(log).toHaveLength(1);
		});

		it("is submitted once by an Enter that is held", async () => {
			const { log, focus, hold } = await draw();
			await focus("checkbox");
			await hold("Enter");
			expect(log).toEqual(['submit:{"terms":false}']);
		});

		it("is submitted under its own name in a field without one", async () => {
			const { app, act, log } = await draw({ field: {}, root: { name: "own" } });
			await act(app.submit);
			expect(log).toEqual(['submit:{"own":false}']);
		});

		it("holds the form back while it is required and not ticked", async () => {
			const { app, act, log, press, focused, linesOf } = await draw({ root: { required: true } });
			await act(app.submit);
			expect(log).toEqual([]);
			expect(linesOf("missing")).toEqual(["Accept them"]);
			expect(focused()).toBe("checkbox");
			await press("Space");
			expect(linesOf("missing")).toBeNull();
			expect(linesOf("checkbox says")).toEqual(["on required focused dirty filled valid"]);
			await press("Enter");
			expect(log.at(-1)).toBe('submit:{"terms":true}');
		});

		it("loses the form's error for it as it changes", async () => {
			const { click, says } = await draw({ form: { errors: { terms: "Too old" } } });
			expect(says("checkbox")).toBe("off invalid");
			await click("checkbox");
			expect(says("checkbox")).not.toContain("invalid");
		});

		it("goes back to its default on a reset, without telling the app", async () => {
			const { app, act, log, click, mark } = await draw({ root: { defaultChecked: true } });
			await click("checkbox");
			log.length = 0;
			await act(app.reset);
			expect(mark()).toBe("[x]");
			expect(app.heldChecked()).toBe(true);
			expect(log).toEqual([]);
		});
	});
});
