import { describe, expect, it } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectClosesInEffect from "./fixtures/select-closes-in-effect.svelte";
import SelectOpensDialog from "./fixtures/select-opens-dialog.svelte";

const BACKDROP = { backdrop: {} };

describe("Select.Root", () => {
	describe("a press outside", () => {
		it("closes without choosing", async () => {
			const { app, log, press, click, listed } = await drawSelect(SelectApp, {
				...BACKDROP,
				value: "apple",
			});
			await click("trigger");
			await press("Down");
			await click("after");
			expect(listed()).toBeNull();
			expect(app.heldValue()).toBe("apple");
			expect(log).toEqual(["true:trigger-press", "false:outside-press"]);
		});

		it("doesn't press what is below a modal select, also without a Backdrop", async () => {
			const { log, click, listed } = await drawSelect(SelectApp, {});
			await click("trigger");
			await click("after");
			expect(listed()).toBeNull();
			expect(log).toEqual(["true:trigger-press", "false:outside-press"]);
			await click("after");
			expect(log.at(-1)).toBe("pressed:after");
		});

		it("presses what it lands on with `modal={false}`", async () => {
			const { log, click, listed } = await drawSelect(SelectApp, { root: { modal: false } });
			await click("trigger");
			await click("after");
			expect(listed()).toBeNull();
			expect(log).toEqual(["true:trigger-press", "false:outside-press", "pressed:after"]);
		});
	});

	describe("Tab", () => {
		it("closes without choosing and goes on past the trigger", async () => {
			const { log, focus, press, listed, focused } = await drawSelect(SelectApp, {});
			await focus("trigger");
			await press("Enter");
			await press("Down");
			await press("Tab");
			expect(listed()).toBeNull();
			expect(focused()).toBe("after");
			expect(log).toEqual(["true:trigger-press", "false:focus-out"]);
		});

		it("goes on past a select with `modal={false}` too", async () => {
			const { focus, press, listed, focused } = await drawSelect(SelectApp, {
				root: { modal: false },
			});
			await focus("trigger");
			await press("Enter");
			await press("Tab");
			expect(listed()).toBeNull();
			expect(focused()).toBe("after");
		});

		it("with Shift closes without choosing and goes back to the trigger, whatever `finalFocus` says", async () => {
			const { log, focus, press, listed, focused } = await drawSelect(SelectApp, {
				popup: { finalFocus: false },
			});
			await focus("trigger");
			await press("Enter");
			await press("Down");
			await press("Tab", { shift: true });
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
			expect(log).toEqual(["true:trigger-press", "false:focus-out"]);
		});

		it("goes from the trigger into the popup that is open beside it", async () => {
			const { focus, press, focused } = await drawSelect(SelectApp, {
				root: { modal: false },
				popupButton: true,
			});
			await focus("trigger");
			await press("Enter");
			await focus("trigger");
			await press("Tab");
			expect(focused()).toBe("clear all");
		});

		it("stops once in the list, at its highlighted item", async () => {
			const { focus, press, focused } = await drawSelect(SelectApp, {
				root: { modal: false },
				popupButton: true,
				value: "banana",
			});
			await focus("trigger");
			await press("Enter");
			await focus("clear all");
			await press("Tab");
			expect(focused()).toBe("item Banana");
			await press("Tab");
			expect(focused()).toBe("after");
		});
	});

	it("keeps the value on Escape", async () => {
		const { app, log, focus, press, label } = await drawSelect(SelectApp, { value: "apple" });
		await focus("trigger");
		await press("Down");
		await press("Down");
		await press("Escape");
		expect(label()).toBe("apple");
		expect(app.heldValue()).toBe("apple");
		expect(log).toEqual(["true:list-navigation", "false:escape-key"]);
	});

	it("stays open when a key listener of the app keeps Escape to itself", async () => {
		const { log, setup, click, press, listed } = await drawSelect(SelectApp, {});
		setup.renderer.keyInput.prependListener("keypress", (key) => {
			if (key.name === "escape") {
				key.stopPropagation();
			}
		});
		await click("trigger");
		await press("Escape");
		expect(listed()).not.toBeNull();
		expect(log).toEqual(["true:trigger-press"]);
	});

	it("stays open when the app gives focus back to the trigger, and highlights nothing then", async () => {
		const { log, focus, press, listed, highlighted } = await drawSelect(SelectApp, {});
		await focus("trigger");
		await press("Enter");
		expect(highlighted()).toEqual(["Apple"]);
		await focus("trigger");
		expect(listed()).not.toBeNull();
		expect(highlighted()).toEqual([]);
		expect(log).toEqual(["true:trigger-press"]);
	});

	it("leaves Escape to a dialog that opened over it, when the app keeps it open below that", async () => {
		const { press, click, listed, linesOf } = await drawSelect(SelectOpensDialog, {
			root: {
				multiple: true,
				onOpenChange: (_, details) => details.reason === "focus-out" && details.cancel(),
			},
		});
		await click("trigger");
		await click("item New list");
		expect(linesOf("dialog")).not.toBeNull();
		expect(listed()).not.toBeNull();
		await press("Escape");
		expect(linesOf("dialog")).toBeNull();
		expect(listed()).not.toBeNull();
		await press("Escape");
		expect(listed()).toBeNull();
	});

	describe("closed by an effect of the app", () => {
		it("as it mounts, finishes closing", async () => {
			const { log, act, listed } = await drawSelect(SelectClosesInEffect, { open: true });
			await expect.poll(async () => (await act(), log.at(-1))).toBe("complete:false");
			expect(listed()).toBeNull();
		});

		it("right after a press opened it, finishes closing", async () => {
			const { log, act, click, listed, focused } = await drawSelect(SelectClosesInEffect, {});
			await click("trigger");
			await expect.poll(async () => (await act(), log.at(-1))).toBe("complete:false");
			expect(listed()).toBeNull();
			expect(focused()).not.toBe("popup");
		});
	});
});
