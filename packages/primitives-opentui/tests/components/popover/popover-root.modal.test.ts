import { describe, expect, it } from "vitest";

import { drawPopover, TRIGGER } from "../../kit/kit-popover.js";

describe("Popover.Root with `modal`", () => {
	it.each([true, "trap-focus"] as const)(
		"as %s keeps Tab and Shift+Tab in the popup",
		async (modal) => {
			const { openByMouse, press, focused, shown } = await drawPopover({ root: { modal } });
			await openByMouse();
			const visited: (string | null)[] = [];
			for (let i = 0; i < 3; i++) {
				await press("Tab");
				visited.push(focused());
			}
			await press("Tab", { shift: true });
			visited.push(focused());
			expect(visited).toEqual(["name", "close", "rename", "close"]);
			expect(shown()).not.toBeNull();
		},
	);

	it("lets Tab leave a popup without a Close part, which has no way out of its own", async () => {
		const { openByMouse, focus, press, focused } = await drawPopover({
			root: { modal: "trap-focus" },
			close: null,
		});
		await openByMouse();
		await focus("name");
		await press("Tab");
		expect(focused()).toBe("after");
	});

	it("leaves the trigger its own press, which closes it", async () => {
		const { openByMouse, click, shown, told, props, act } = await drawPopover({
			root: { modal: true },
		});
		await openByMouse();
		await click(TRIGGER);
		expect(shown()).toBeNull();
		expect(told()).toEqual(["false:trigger-press"]);
		await openByMouse();
		// The trigger moves while the popover is open.
		props.triggers = [{ name: "Account", props: { marginLeft: 20 } }];
		await act();
		await click(TRIGGER);
		expect(told()).toEqual(["false:trigger-press"]);
	});

	it("takes the mouse from the app below, also once the terminal is resized", async () => {
		const { openByMouse, setup, act, mouse, boxOf, told, shown } = await drawPopover({
			root: { modal: true, onOpenChange: (open, details) => !open && details.cancel() },
		});
		await openByMouse();
		await act(() => setup.resize(60, 24));
		const [x, y] = boxOf("after");
		await act(() => mouse.click(x, y));
		expect(shown()).not.toBeNull();
		expect(told()).toEqual(["false:outside-press"]);
	});

	it("takes the mouse from nothing while a hover holds it open", async () => {
		const { hover, click, told } = await drawPopover({
			root: { modal: true },
			triggers: [{ name: "Account", props: { openOnHover: true, delay: 0 } }],
		});
		await hover(TRIGGER);
		await click("after");
		expect(told()).toEqual(["true:trigger-hover", "false:outside-press", "after"]);
	});
});
