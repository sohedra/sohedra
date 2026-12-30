import { elementOf } from "@sohedra/svelte-opentui";
import { describe, expect, it, vi } from "vitest";

import { type DialogAppProps, drawDialog } from "../../kit/kit-dialog.js";

const BESIDE: DialogAppProps = { backdrop: false, viewport: false, popup: { top: 5 } };

describe("Dialog.Popup", () => {
	it("gives focus to its first control as it opens, by the mouse, a key or the app", async () => {
		const { app, act, openByMouse, openByKey, press, focused } = await drawDialog();
		await openByMouse();
		expect(focused()).toBe("name");
		await press("Escape");
		await openByKey();
		expect(focused()).toBe("name");
		await press("Escape");
		await act(() => app.setOpen(true));
		expect(focused()).toBe("name");
	});

	it("takes focus itself when nothing in it can, and keeps it on Tab", async () => {
		const { openByMouse, press, focused, isOpen } = await drawDialog({ controls: false });
		await openByMouse();
		expect(focused()).toBe("popup");
		await press("Tab");
		await press("Tab", { shift: true });
		expect(focused()).toBe("popup");
		await press("Escape");
		expect(isOpen()).toBe(false);
		expect(focused()).toBe("trigger");
	});

	describe("initialFocus", () => {
		it("takes the element that gets focus", async () => {
			const { find, props, openByMouse, press, focused } = await drawDialog({
				portal: { keepMounted: true },
			});
			props.popup = { initialFocus: elementOf(find("cancel")!) };
			await openByMouse();
			expect(focused()).toBe("cancel");
			await press("Escape");
			expect(focused()).toBe("trigger");
		});

		it("as `false` leaves focus where it is", async () => {
			const { openByMouse, focused } = await drawDialog({ popup: { initialFocus: false } });
			await openByMouse();
			expect(focused()).toBe("trigger");
		});

		it.each([
			{ name: "true", gives: true, to: "name" },
			{ name: "nothing", gives: undefined, to: "trigger" },
			{ name: "an element", gives: "save", to: "save" },
		])("as a function that returns $name is told what opened it", async ({ gives, to }) => {
			const initialFocus = vi.fn((_: string) =>
				typeof gives === "string" ? elementOf(dialog.find(gives)!) : gives,
			);
			const dialog = await drawDialog({ popup: { initialFocus } });
			await dialog.openByMouse();
			expect(dialog.focused()).toBe(to);
			await dialog.press("Escape");
			await dialog.openByKey();
			expect(dialog.focused()).toBe(to);
			expect(initialFocus.mock.calls).toEqual([["mouse"], ["keyboard"]]);
		});
	});

	describe("finalFocus", () => {
		it("is the trigger, however the dialog closed", async () => {
			const { app, act, openByMouse, click, press, clickAt, focused } = await drawDialog();
			for (const close of [
				() => click("cancel"),
				() => press("Escape"),
				() => clickAt(49, 15),
				() => act(app.close),
				() => act(() => app.setOpen(false)),
			]) {
				await openByMouse();
				await close();
				expect(focused()).toBe("trigger");
			}
		});

		it("is what had focus before, when the app opened the dialog", async () => {
			const { app, act, focus, press, focused } = await drawDialog();
			await focus("after");
			await act(() => app.setOpen(true));
			expect(focused()).toBe("name");
			await press("Escape");
			expect(focused()).toBe("after");
		});

		it("takes the element that gets focus instead", async () => {
			const { find, props, openByMouse, click, focused } = await drawDialog();
			props.popup = { finalFocus: elementOf(find("after")!) };
			await openByMouse();
			await click("cancel");
			expect(focused()).toBe("after");
		});

		it("as `false` leaves it to no one, and not to the hidden field", async () => {
			const { log, openByMouse, press, type, textIn, focused } = await drawDialog({
				popup: { finalFocus: false },
				portal: { keepMounted: true },
			});
			await openByMouse();
			await press("Escape");
			expect(focused()).toBeNull();
			await type("x");
			expect(textIn("name")).toBe("");
			expect(log).toEqual(["false:escape-key"]);
		});

		it.each([
			{ name: "true", gives: true, to: "trigger" },
			{ name: "nothing", gives: undefined, to: null },
			{ name: "an element", gives: "after", to: "after" },
		])("as a function that returns $name is told what closed it", async ({ gives, to }) => {
			const finalFocus = vi.fn((_: string) =>
				typeof gives === "string" ? elementOf(dialog.find(gives)!) : gives,
			);
			const dialog = await drawDialog({ popup: { finalFocus } });
			await dialog.openByMouse();
			await dialog.click("cancel");
			expect(dialog.focused()).toBe(to);
			await dialog.openByMouse();
			await dialog.press("Escape");
			await dialog.openByMouse();
			await dialog.act(dialog.app.close);
			expect(finalFocus.mock.calls).toEqual([["mouse"], ["keyboard"], [""]]);
		});
	});

	it.each([true, "trap-focus"] as const)(
		"with modal=%s keeps Tab and Shift+Tab in it, also from the page",
		async (modal) => {
			const { openByKey, press, focus, focused } = await drawDialog({ ...BESIDE, root: { modal } });
			await openByKey();
			const seen: (string | null)[] = [];
			for (let i = 0; i < 3; i++) {
				await press("Tab");
				seen.push(focused());
			}
			await press("Tab", { shift: true });
			seen.push(focused());
			expect(seen).toEqual(["save", "cancel", "name", "cancel"]);
			await focus("after");
			await press("Tab");
			expect(focused()).toBe("name");
		},
	);

	describe("that isn't modal", () => {
		const MODELESS = { ...BESIDE, root: { modal: false } } as const;

		it("has Tab go through it after its trigger, on to the page, and closes once focus left", async () => {
			const { log, openByKey, press, focused, isOpen } = await drawDialog(MODELESS);
			await openByKey();
			await press("Tab");
			await press("Tab");
			expect(focused()).toBe("cancel");
			expect(isOpen()).toBe(true);
			await press("Tab");
			expect(focused()).toBe("after");
			expect(isOpen()).toBe(false);
			expect(log).toEqual(["false:focus-out"]);
		});

		it("has Shift+Tab go from its first control to its trigger, and stays open", async () => {
			const { log, openByKey, press, focused, isOpen } = await drawDialog(MODELESS);
			await openByKey();
			await press("Tab", { shift: true });
			expect(focused()).toBe("trigger");
			await press("Tab");
			expect(focused()).toBe("name");
			expect(isOpen()).toBe(true);
			expect(log).toEqual([]);
		});

		it("stays open with `disablePointerDismissal` as focus leaves it", async () => {
			const { openByKey, focus, press, focused, isOpen } = await drawDialog({
				...BESIDE,
				root: { modal: false, disablePointerDismissal: true },
			});
			await openByKey();
			await focus("after");
			expect(isOpen()).toBe(true);
			await press("Escape");
			expect(isOpen()).toBe(false);
			expect(focused()).toBe("after");
		});
	});

	it("takes focus when the control that had it goes", async () => {
		const { props, act, openByMouse, press, focused, isOpen } = await drawDialog();
		await openByMouse();
		props.field = false;
		await act();
		expect(focused()).toBe("popup");
		await press("Tab");
		expect(focused()).toBe("save");
		expect(isOpen()).toBe(true);
	});

	it("leaves focus where the app moved it as the dialog closed", async () => {
		const onOpenChange = (open: boolean) => {
			if (!open) {
				dialog.find("after")!.focus();
			}
		};
		const dialog = await drawDialog({ root: { onOpenChange } });
		await dialog.openByMouse();
		await dialog.press("Escape");
		expect(dialog.focused()).toBe("after");
	});

	it("gives focus to a trigger that comes after it in the app", async () => {
		const { press, focused } = await drawDialog({ triggerLast: true, root: { defaultOpen: true } });
		expect(focused()).toBe("name");
		await press("Escape");
		expect(focused()).toBe("trigger");
	});
});
