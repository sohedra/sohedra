// ContextMenuStore: where the menu opens (at the pointer, a fingertip square on touch), and which
// release over an item belongs to the gesture that opened it.

import { describe, expect, it } from "vitest";

import { ContextMenuStore } from "../../../src/components/context-menu/index.js";

describe("ContextMenuStore", () => {
	it("anchors at the pointer, and to a fingertip-sized square on touch", () => {
		const store = new ContextMenuStore();
		expect(store.anchor).toEqual({ x: 0, y: 0, width: 0, height: 0 });
		store.openAt({ x: 12, y: 34 }, false);
		expect(store.anchor).toEqual({ x: 12, y: 34, width: 0, height: 0 });
		store.openAt({ x: 5, y: 6 }, true);
		expect(store.anchor).toEqual({ x: 5, y: 6, width: 10, height: 10 });
	});

	it("ignores the first release at the opening point, then lets a right release through", () => {
		const store = new ContextMenuStore();
		store.openAt({ x: 20, y: 20 }, false);
		expect(store.itemReleased({ x: 21, y: 19, button: 2, mac: true })).toBe(false);
		expect(store.itemReleased({ x: 21, y: 19, button: 2, mac: true })).toBe(true);
		expect(store.itemReleased({ x: 30, y: 30, button: 0, mac: true })).toBe(false);
	});

	it("never activates on a right release outside macOS", () => {
		const store = new ContextMenuStore();
		store.openAt({ x: 20, y: 20 }, false);
		expect(store.itemReleased({ x: 30, y: 30, button: 2, mac: false })).toBe(false);
	});
});
