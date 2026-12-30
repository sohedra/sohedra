import { elementOf } from "@sohedra/svelte-opentui";
import { describe, expect, it, vi } from "vitest";

import { drawPopover, TRIGGER } from "../../kit/kit-popover.js";

describe("Popover.Popup", () => {
	it.each(["Enter", "Space"] as const)("gives focus to its first control after %s", async (key) => {
		const { openByKey, focused } = await drawPopover();
		await openByKey(key);
		expect(focused()).toBe("rename");
	});

	it("has focus itself when nothing in it takes any, and gives it back", async () => {
		const { openByMouse, press, focused, shown } = await drawPopover({
			controls: false,
			close: null,
		});
		await openByMouse();
		expect(focused()).toBe("popup");
		await press("Escape");
		expect(shown()).toBeNull();
		expect(focused()).toBe(TRIGGER);
	});

	it("opened by the app takes focus, and gives it back to what had it", async () => {
		const { app, act, focus, press, focused } = await drawPopover({ open: false });
		await focus("before");
		await act(() => app.setOpen(true));
		expect(focused()).toBe("rename");
		await press("Escape");
		expect(focused()).toBe("before");
	});

	it("takes the focus itself when the control that had it goes", async () => {
		const { openByMouse, props, act, focused, shown, press } = await drawPopover();
		await openByMouse();
		props.controls = false;
		await act();
		expect(focused()).toBe("popup");
		expect(shown()).not.toBeNull();
		await press("Tab");
		expect(focused()).toBe("close");
	});

	describe("initialFocus", () => {
		it("takes the element that gets focus as it opens", async () => {
			const { props, find, openByMouse, focused } = await drawPopover({
				portal: { keepMounted: true },
			});
			props.popup = { initialFocus: elementOf(find("close")!) };
			await openByMouse();
			expect(focused()).toBe("close");
		});

		it.each([
			{ name: "an element", gives: "name", to: "name" },
			{ name: "true", gives: true, to: "rename" },
			{ name: "false", gives: false, to: TRIGGER },
			{ name: "nothing", gives: undefined, to: TRIGGER },
		])("as a function that returns $name gives focus to $to", async ({ gives, to }) => {
			const told: string[] = [];
			const popover = await drawPopover({ portal: { keepMounted: true } });
			popover.props.popup = {
				initialFocus: (by) => {
					told.push(by);
					return typeof gives === "string" ? elementOf(popover.find(gives)!) : gives;
				},
			};
			await popover.openByKey();
			expect(popover.focused()).toBe(to);
			await popover.press("Escape");
			await popover.openByMouse();
			expect(told).toEqual(["keyboard", "mouse"]);
		});

		it("as `false` leaves focus on the trigger, from which Tab goes in", async () => {
			const { openByKey, press, focused } = await drawPopover({ popup: { initialFocus: false } });
			await openByKey();
			expect(focused()).toBe(TRIGGER);
			await press("Tab");
			expect(focused()).toBe("rename");
		});
	});

	describe("finalFocus", () => {
		it("takes the element that gets focus once it closed", async () => {
			const { props, find, openByMouse, click, focused } = await drawPopover();
			props.popup = { finalFocus: elementOf(find("after")!) };
			await openByMouse();
			await click("close");
			expect(focused()).toBe("after");
		});

		it.each([{ keepMounted: false }, { keepMounted: true }])(
			"as `false` gives nothing focus, with keepMounted=$keepMounted",
			async (portal) => {
				const { openByMouse, press, focused, shown } = await drawPopover({
					popup: { finalFocus: false },
					portal,
				});
				await openByMouse();
				await press("Escape");
				expect(shown()).toBeNull();
				expect(focused()).toBeNull();
			},
		);

		it("as a function is told whether the mouse or a key closed it, once each time", async () => {
			const finalFocus = vi.fn(() => true);
			const { openByMouse, openByKey, click, press, focused } = await drawPopover({
				popup: { finalFocus },
			});
			await openByMouse();
			await click("close");
			await openByKey();
			await press("Enter");
			await press("Escape");
			expect(finalFocus.mock.calls).toEqual([["mouse"], ["keyboard"]]);
			expect(focused()).toBe(TRIGGER);
		});
	});

	it("gives focus to what had it before an earlier popover, when the trigger is hidden by then", async () => {
		const { openByMouse, press, click, props, act, focused } = await drawPopover({
			triggers: [{ name: "Account" }, { name: "Team" }],
		});
		await openByMouse();
		await press("Escape");
		await click("trigger Team");
		props.triggers = [{ name: "Account" }, { name: "Team", props: { visible: false } }];
		await act();
		await click("close");
		expect(focused()).toBe(TRIGGER);
	});

	describe("Tab", () => {
		it("goes from the trigger through the popup and on to what is after the trigger", async () => {
			const { openByMouse, focus, press, focused, shown, told } = await drawPopover();
			await openByMouse();
			await focus(TRIGGER);
			const visited: (string | null)[] = [];
			for (let i = 0; i < 3; i++) {
				await press("Tab");
				visited.push(focused());
			}
			expect(visited).toEqual(["rename", "name", "close"]);
			expect(shown()).not.toBeNull();
			await press("Tab");
			expect(focused()).toBe("after");
			expect(shown()).toBeNull();
			expect(told()).toEqual(["false:focus-out"]);
		});

		it("with Shift goes back through the popup to the trigger, which leaves it open", async () => {
			const { openByMouse, focus, press, focused, shown } = await drawPopover();
			await openByMouse();
			await focus("close");
			for (const id of ["name", "rename", TRIGGER]) {
				await press("Tab", { shift: true });
				expect(focused()).toBe(id);
			}
			expect(shown()).not.toBeNull();
			await press("Tab", { shift: true });
			expect(focused()).toBe("before");
			expect(shown()).toBeNull();
		});
	});
});
