// How the web reads its native events for core: their interaction type, their pointer type, which
// kind of event they are (an iframe's too), and whether a pointerdown comes from a screen reader.
import { describe, expect, it, onTestFinished, vi } from "vitest";

import {
	getInteractionEventType,
	getPointerType,
	isMouseEvent,
	isPointerEvent,
	isVirtualPointerEvent,
	userAgent,
} from "#lib/foundation/kernel/index.js";
import type * as UserAgentModule from "#lib/foundation/kernel/kernel-user-agent.js";

// The platform flags with Android off; the Android case turns it on for itself.
vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgentModule>();
	return {
		...actual,
		userAgent: { ...actual.userAgent, os: { ...actual.userAgent.os, android: false } },
	};
});

/** The pointerdown of a screen reader's press: no size, no pressure, no click count. */
function pointerEvent(overrides: Partial<PointerEvent>): PointerEvent {
	return {
		type: "pointerdown",
		width: 1,
		height: 1,
		pressure: 0,
		detail: 0,
		buttons: 0,
		pointerType: "mouse",
		...overrides,
	} as PointerEvent;
}

describe("getInteractionEventType", () => {
	it.each(["click", "mousedown", "keydown", "keyup", "mouseenter", "mousemove"])(
		"passes on the native %s event under its own name",
		(type) => {
			expect(getInteractionEventType(new Event(type))).toBe(type);
		},
	);

	it.each(["pointerdown", "touchstart", "touchend", "mouseleave", "focus", "tap"])(
		"maps the native %s event to undefined",
		(type) => {
			expect(getInteractionEventType(new Event(type))).toBeUndefined();
		},
	);

	it("never yields core's imperative-action, which no native event is", () => {
		expect(getInteractionEventType(new Event("imperative-action"))).toBeUndefined();
	});
});

describe("getPointerType", () => {
	it.each([
		{ name: "mouse", pointerType: "mouse" },
		{ name: "pen", pointerType: "pen" },
		{ name: "touch", pointerType: "touch" },
		{ name: "empty", pointerType: "" },
	])("passes on the $name pointer type under its own name", ({ pointerType }) => {
		expect(getPointerType(new PointerEvent("pointerdown", { pointerType }))).toBe(pointerType);
	});

	it("maps a pointer type core doesn't know to the unknown type", () => {
		expect(getPointerType(new PointerEvent("pointerdown", { pointerType: "finger" }))).toBe("");
	});

	it("maps an event without a pointer type (a MouseEvent click) to the unknown type", () => {
		expect(getPointerType(new MouseEvent("click"))).toBe("");
	});
});

describe("isPointerEvent and isMouseEvent", () => {
	/** A window of its own: an iframe's events fail `instanceof` against this window's classes. */
	function otherWindow() {
		const frame = document.createElement("iframe");
		document.body.append(frame);
		onTestFinished(() => frame.remove());
		return frame.contentWindow as Window & typeof globalThis;
	}

	it("tells pointer, mouse and other events apart by their fields, an iframe's too", () => {
		const other = otherWindow();
		for (const view of [window, other]) {
			const pointer = new view.PointerEvent("pointerdown", { pointerType: "pen" });
			const mouse = new view.MouseEvent("mousedown");
			const plain = new view.Event("click");
			expect([isPointerEvent(pointer), isMouseEvent(pointer)]).toEqual([true, true]);
			expect([isPointerEvent(mouse), isMouseEvent(mouse)]).toEqual([false, true]);
			expect([isPointerEvent(plain), isMouseEvent(plain)]).toEqual([false, false]);
		}
		expect(new other.PointerEvent("pointerdown") instanceof PointerEvent).toBe(false);
	});

	it("reads an iframe's pointer type, and a plain event's as unknown", () => {
		const other = otherWindow();
		expect(getPointerType(new other.PointerEvent("pointerdown", { pointerType: "pen" }))).toBe(
			"pen",
		);
		expect(getPointerType(new Event("pointerdown"))).toBe("");
	});
});

describe("isVirtualPointerEvent", () => {
	it("recognizes a TalkBack press with a pressed button on Android", () => {
		Object.defineProperty(userAgent.os, "android", { value: true, configurable: true });
		try {
			expect(isVirtualPointerEvent(pointerEvent({ buttons: 1 }))).toBe(true);
			expect(isVirtualPointerEvent(pointerEvent({ buttons: 1, pressure: 0.5 }))).toBe(false);
		} finally {
			Object.defineProperty(userAgent.os, "android", { value: false, configurable: true });
		}
	});

	it("ignores the same shape on other pointer types", () => {
		expect(isVirtualPointerEvent(pointerEvent({ pointerType: "touch" }))).toBe(false);
		expect(isVirtualPointerEvent(pointerEvent({ pointerType: "pen" }))).toBe(false);
	});

	it("ignores the same shape on events other than pointerdown", () => {
		expect(isVirtualPointerEvent(pointerEvent({ type: "pointerup" }))).toBe(false);
		expect(isVirtualPointerEvent(pointerEvent({ type: "pointermove" }))).toBe(false);
	});
});
