// SelectItemStore: an item's index, state and tab stop, a key on it, which clicks select it (a
// mouse press that began on it, a virtual click, a touch), and when a release that began on the
// trigger selects it.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { SELECTED_DELAY } from "../../../src/components/select/index.js";
import { type PlatformTypes, REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { keyInput } from "../../kit/kit-list.js";
import { createSelect, type SelectProps } from "../../kit/kit-select.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

const click = event("click") as PlatformTypes["events"]["item-press"];
const MOUSE = { virtual: false, pointer: true };
const VIRTUAL = { virtual: true, pointer: false };

/** An open select with the items `a`, `b` and `c`, as Select.Item builds them. */
function setup(initial: Partial<SelectProps> = {}) {
	const onValueChange = vi.fn();
	const select = createSelect({ onValueChange, defaultOpen: true, ...initial });
	const [a, b, c] = select.addItems(["a", "b", "c"]);
	return { ...select, a: a!, b: b!, c: c!, onValueChange };
}

describe("SelectItemStore", () => {
	it("takes its index from document order and its value's selection", () => {
		const { b, c } = setup({ defaultValue: "b" });
		expect(b.store.index).toBe(1);
		expect(b.store.selected).toBe(true);
		expect(b.store.selectedByIndex).toBe(true);
		expect(c.store.selected).toBe(false);
		expect(b.store.state).toEqual({ disabled: false, selected: true, highlighted: false });
	});

	it("is disabled by its own prop or its select", () => {
		const { a, b, props } = setup();
		a.props.disabled = true;
		expect(a.store.disabled).toBe(true);
		expect(b.store.disabled).toBe(false);
		props.disabled = true;
		expect(b.store.disabled).toBe(true);
	});

	it("is a tab stop only while highlighted in an open select", () => {
		const { b, store } = setup();
		expect(b.store.tabIndex).toBe(-1);
		store.setActiveIndex(1);
		expect(b.store.highlighted).toBe(true);
		expect(b.store.tabIndex).toBe(0);
		store.popup.setOpen(false, changeDetails());
		flushSync();
		expect(b.store.tabIndex).toBe(-1);
	});

	it("holds its text element", () => {
		const { a } = setup();
		const text = element("text");
		a.store.setTextElement(text);
		expect(a.store.textElement).toBe(text);
	});

	describe("keyDown", () => {
		it("becomes the highlight", () => {
			const { c, store } = setup();
			expect(c.store.keyDown("ArrowDown")).toBe(false);
			expect(store.activeIndex).toBe(2);
		});

		it("takes a Space as typing while a typeahead session is in progress", () => {
			const { a, store } = setup();
			expect(a.store.keyDown(" ")).toBe(false);
			store.typeaheadKeyDown(keyInput("b"), event("keydown"));
			expect(a.store.keyDown(" ")).toBe(true);
		});
	});

	describe("press", () => {
		it("selects on a mouse click whose press began on it", () => {
			const { b, store, onValueChange } = setup();
			b.store.pressStarted("mouse");
			expect(b.store.press(MOUSE, click)).toBe(true);
			expect(onValueChange).toHaveBeenCalledWith(
				"b",
				expect.objectContaining({ reason: REASONS.itemPress }),
			);
			expect(store.popup.open).toBe(false);
		});

		it("ignores a mouse click whose press began elsewhere, as the opening put it under the pointer", () => {
			const { b, onValueChange } = setup();
			expect(b.store.press(MOUSE, click)).toBe(false);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("takes one click per press", () => {
			const { b, onValueChange } = setup({ multiple: true });
			b.store.pressStarted("mouse");
			b.store.press(MOUSE, click);
			expect(b.store.press(MOUSE, click)).toBe(false);
			expect(onValueChange).toHaveBeenCalledTimes(1);
		});

		it("selects on a virtual click that names a pointer, or on the highlighted item", () => {
			const { a, b, store } = setup({ multiple: true });
			expect(a.store.press({ virtual: true, pointer: true }, click)).toBe(true);
			expect(b.store.press(VIRTUAL, click)).toBe(false);
			store.setActiveIndex(1);
			expect(b.store.press(VIRTUAL, click)).toBe(true);
			expect(store.selection.current).toEqual(["a", "b"]);
		});

		it("selects on a tap without a press on it", () => {
			const { b, store } = setup();
			b.store.pointerEntered("touch");
			expect(b.store.press(MOUSE, click)).toBe(true);
			expect(store.selection.current).toBe("b");
		});

		it("refuses a press while disabled", () => {
			const { b, onValueChange } = setup();
			b.props.disabled = true;
			b.store.pressStarted("mouse");
			expect(b.store.press(MOUSE, click)).toBe(false);
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});

	describe("released", () => {
		it("selects nothing on a release right after the opening press", () => {
			const { b } = setup();
			expect(b.store.released()).toBe(false);
		});

		it("is clicked by the platform once the delay after opening passed, a click per release", () => {
			const { b, scheduler, onValueChange } = setup();
			scheduler.advance(SELECTED_DELAY);
			expect(b.store.released()).toBe(true);
			// The platform's click for the release selects, as a press on the item would.
			expect(b.store.press(MOUSE, click)).toBe(true);
			b.store.releaseHandled();
			expect(onValueChange).toHaveBeenCalledTimes(1);
		});

		it("selects an unselected item after a drag over the items, but not the selected one", () => {
			const { a, b } = setup({ defaultValue: "a" });
			b.store.dragged(8);
			expect(a.store.released()).toBe(false);
			expect(b.store.released()).toBe(true);
		});

		it("measures the drag again from a press on an item", () => {
			const { b, c } = setup();
			b.store.dragged(5);
			b.store.pressStarted("mouse");
			b.store.dragged(3);
			expect(c.store.released()).toBe(false);
		});

		it.each([
			["while disabled", (item: ReturnType<typeof setup>["b"]) => (item.props.disabled = true)],
			["for a touch", (item: ReturnType<typeof setup>["b"]) => item.store.pointerEntered("touch")],
			[
				"when the press began on it",
				(item: ReturnType<typeof setup>["b"]) => item.store.pressStarted("mouse"),
			],
		])("isn't clicked %s", (_name, arrange) => {
			const { b, scheduler } = setup();
			scheduler.advance(SELECTED_DELAY);
			arrange(b);
			expect(b.store.released()).toBe(false);
		});
	});
});
