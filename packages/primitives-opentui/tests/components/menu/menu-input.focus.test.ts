import { describe, expect, it } from "vitest";

import { drawSearch } from "../../kit/kit-menu.js";

describe("Menu.Input", () => {
	describe("Tab", () => {
		it("goes on past the popup, which closes", async () => {
			const { openByMouse, type, press, listed, focused, others } = await drawSearch();
			await openByMouse();
			await type("c");
			await press("Tab");
			expect(focused()).toBe("after");
			expect(listed()).toBeNull();
			expect(others()).toEqual(["false:focus-out"]);
		});

		it("with Shift closes the popup, back to the trigger", async () => {
			const { openByMouse, press, listed, focused, others } = await drawSearch();
			await openByMouse();
			await press("Tab", { shift: true });
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
			expect(others()).toEqual(["false:focus-out"]);
		});

		it("with Shift goes back also from a popup with `finalFocus={false}`, a submenu to the field", async () => {
			const { openByKey, press, focused } = await drawSearch({
				popup: { finalFocus: false },
				items: [
					{ label: "Color", filter: {}, popup: { finalFocus: false }, items: [{ label: "Blue" }] },
				],
			});
			await openByKey();
			await press("Right");
			expect(focused()).toBe("input Color");
			await press("Tab", { shift: true });
			expect(focused()).toBe("input");
			await press("Tab", { shift: true });
			expect(focused()).toBe("trigger");
		});

		it("keeps focus when the app cancels that close", async () => {
			const { openByMouse, press, listed, focused } = await drawSearch({
				root: { onOpenChange: (open, details) => !open && details.cancel() },
			});
			await openByMouse();
			await press("Tab", { shift: true });
			expect(listed()).not.toBeNull();
			expect(focused()).toBe("input");
		});
	});

	it("closes on Escape also with a text, and gives focus back", async () => {
		const { openByMouse, type, press, listed, focused, others } = await drawSearch();
		await openByMouse();
		await type("cu");
		await press("Escape");
		expect(listed()).toBeNull();
		expect(focused()).toBe("trigger");
		expect(others()).toEqual(["false:escape-key"]);
	});

	describe("keeps focus", () => {
		it("when an item is pressed that leaves the menu open, without a moment elsewhere", async () => {
			const left: string[] = [];
			const { openByMouse, click, ticked, focused } = await drawSearch({
				input: { onBlur: () => void left.push("blur") },
				items: [{ label: "Wrap", kind: "checkbox" }],
			});
			await openByMouse();
			await click("item Wrap");
			expect(ticked()).toEqual(["Wrap"]);
			expect(focused()).toBe("input");
			expect(left).toEqual([]);
		});

		it("when the list or the popup is pressed beside the items", async () => {
			const { openByMouse, click, listed, focused } = await drawSearch({
				items: [{ label: "Copy" }, { label: "line", kind: "line" }, { label: "Cut" }],
			});
			await openByMouse();
			await click("list");
			expect(focused()).toBe("input");
			await click("popup", 0);
			expect(focused()).toBe("input");
			expect(listed()).not.toBeNull();
		});

		it("while the mouse moves over the items, and once it pressed one from the trigger", async () => {
			const { hold, hover, wait, letGo, ticked, highlighted, focused } = await drawSearch({
				items: [{ label: "Wrap", kind: "checkbox" }],
			});
			await hold("trigger", 3);
			await hover("item Wrap", 3);
			expect(highlighted()).toEqual(["Wrap"]);
			expect(focused()).toBe("input");
			await wait();
			await letGo("item Wrap", 3);
			expect(ticked()).toEqual(["Wrap"]);
			expect(focused()).toBe("input");
		});
	});

	describe("gets focus back", () => {
		it("when the popup is given it, or the mouse moves over that", async () => {
			const { openByMouse, focus, hover, focused } = await drawSearch({ root: { modal: false } });
			await openByMouse();
			await focus("popup");
			expect(focused()).toBe("input");
			await focus("trigger");
			await hover("item Cut");
			expect(focused()).toBe("input");
		});

		it("but not from another control in the popup, or from a select's popup", async () => {
			const { openByMouse, focus, press, hover, focused } = await drawSearch({
				popupButton: true,
				select: true,
			});
			await openByMouse();
			await focus("undo");
			await hover("item Cut");
			expect(focused()).toBe("undo");
			await focus("scope");
			await press("Enter");
			const inScopes = focused();
			expect(inScopes).not.toBe("scope");
			await hover("item Copy");
			expect(focused()).toBe(inScopes);
		});

		it("but not once the popup is closed and only kept mounted", async () => {
			const { openByMouse, press, hover, focused } = await drawSearch({
				root: { onOpenChange: (open, details) => !open && details.preventUnmountOnClose() },
			});
			await openByMouse();
			await press("Escape");
			await hover("item Cut");
			expect(focused()).toBe("trigger");
		});

		it("nor by a key then, wherever focus is, and no key opens the menu from its field", async () => {
			const { others, openByMouse, focus, press, type, textIn, focused } = await drawSearch({
				popupButton: true,
				root: { onOpenChange: (open, details) => !open && details.preventUnmountOnClose() },
			});
			await openByMouse();
			await press("Escape");
			await type("c");
			expect(focused()).toBe("trigger");
			await focus("undo");
			await type("c");
			expect(focused()).toBe("undo");
			expect(textIn("input")).toBe("");
			await focus("input");
			await press("Down");
			expect(others()).toEqual(["false:escape-key"]);
		});
	});

	it("takes no focus from the trigger as a hover opens the menu, and a letter goes on in it", async () => {
		const { focus, hover, type, focused, textIn, found } = await drawSearch({
			trigger: { openOnHover: true, delay: 0 },
		});
		await focus("trigger");
		await hover("trigger");
		expect(focused()).toBe("trigger");
		await type("cu");
		expect(focused()).toBe("input");
		expect(textIn("input")).toBe("cu");
		expect(found()).toEqual(["Cut"]);
	});

	it("says that it is highlighted while no item is, and again once the mouse moves", async () => {
		const { openByMouse, openByKey, press, hover, click, linesOf } = await drawSearch();
		await openByMouse();
		expect(linesOf("ring")).toEqual(["?"]);
		await press("Down");
		expect(linesOf("ring")).toEqual([":"]);
		await press("Up");
		expect(linesOf("ring")).toEqual(["?"]);
		await press("Down");
		await hover("item Cut");
		expect(linesOf("ring")).toEqual(["?"]);
		await press("Down");
		expect(linesOf("ring")).toEqual([":"]);
		await click("input");
		expect(linesOf("ring")).toEqual(["?"]);
		await press("Escape");
		await openByKey();
		expect(linesOf("ring")).toEqual([":"]);
	});

	it("takes no focus and no text while it or its menu is disabled", async () => {
		const own = await drawSearch({ input: { disabled: true } });
		await own.openByMouse();
		await own.focus("input");
		expect(own.focused()).not.toBe("input");
		await own.type("c");
		expect(own.textIn("input")).toBe("");
		await own.click("item Cut");
		expect(own.others()).toEqual(["Cut", "false:item-press"]);
		const all = await drawSearch({ root: { disabled: true, defaultOpen: true } });
		await all.focus("input");
		await all.type("c");
		expect(all.textIn("input")).toBe("");
	});

	it("runs the app's own handlers beside its own", async () => {
		const heard: string[] = [];
		const { openByMouse, type, press, found } = await drawSearch({
			input: {
				onFocus: () => void heard.push("focus"),
				onBlur: () => void heard.push("blur"),
				onInput: (text: string) => void heard.push(`input:${text}`),
			},
		});
		await openByMouse();
		await type("p");
		expect(found()).toEqual(["Copy", "Paste"]);
		await press("Escape");
		expect(heard).toEqual(expect.arrayContaining(["focus", "input:p", "blur"]));
	});
});
