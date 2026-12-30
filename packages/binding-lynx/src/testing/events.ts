import { GestureType } from "../shared/elements/gestures.ts";
import type { GestureCallbackName } from "../shared/elements/gestures.ts";
import type { TestElement } from "./lynx/engine.ts";
import type { Box } from "./page.ts";
import { currentPage, rectOf } from "./page.ts";
import type { ScreenElement } from "./screen-element.ts";
import { elementOf, hasNoBox, pathToPage } from "./screen-element.ts";

/** Those that go down from the page to the element and back up; any other reaches the element only. */
const TOUCHES = /^(?:tap|longtap|longpress|click|touch(?:start|move|end|cancel))$/;

/** They go the same way, and have their fields themselves, without a `detail`. */
const KEYS = /^key(?:down|up)$/;
const NO_KEY = {
	key: "",
	repeat: false,
	altKey: false,
	shiftKey: false,
	ctrlKey: false,
	metaKey: false,
};

/** So do a mouse's, but that it came or left goes to the element only. */
const MOUSE = /^(?:mouse|wheel)/;
const COMES_OR_LEAVES = /^mouse(?:enter|leave)$/;

/** Android names a finger anew with every event. */
let touchId = 0;

/** Sends one event from Lynx, and waits until the page has settled. */
async function fire(element: ScreenElement, name: string, detail: object = {}): Promise<void> {
	const page = currentPage();
	const target = elementOf(element);
	const fields = { timestamp: Date.now() };
	if (TOUCHES.test(name)) {
		page.send(target, name, detail, {
			isTouch: true,
			fields: { ...fields, ...touchesAt(element, name, detail) },
		});
	} else if (KEYS.test(name)) {
		const own = { ...fields, ...NO_KEY, ...detail };
		page.send(target, name, {}, { isTouch: true, fields: own });
	} else if (MOUSE.test(name)) {
		const own = { ...fields, ...mouseAt(element, name), ...detail };
		page.send(target, name, {}, { isTouch: !COMES_OR_LEAVES.test(name), fields: own });
	} else {
		if (name === "input" && target.field !== undefined && "value" in detail) {
			// The field has the text that its event tells of.
			target.field = { ...target.field, text: String(detail.value) };
		}
		page.send(target, name, detail, { isTouch: false, fields });
	}
	await page.settled();
}

/** Lynx puts the element at `box`: it measures so, and hears `layoutchange`. */
async function layout(element: ScreenElement, box: Box): Promise<void> {
	const target = elementOf(element);
	currentPage().layOut(target, box);
	const { id = "", dataset } = target;
	await fire(element, "layoutchange", { id, dataset, ...rectOf(box) });
}

/** A gesture, by its class's name. */
export type GestureKind = "defaultScroll" | "fling" | "longPress" | "native" | "pan" | "tap";

const GESTURES: Readonly<Record<GestureKind, GestureType>> = {
	defaultScroll: GestureType.Default,
	fling: GestureType.Fling,
	longPress: GestureType.LongPress,
	native: GestureType.Native,
	pan: GestureType.Pan,
	tap: GestureType.Tap,
};

/**
 * Lynx calls one function of the element's gesture, such as `"onUpdate"` of its `"pan"`. The touch is
 * in the element's middle, but for what `params` say. Which of several gestures wins is up to Lynx,
 * so a test calls the functions of the one it means.
 */
async function gesture(
	element: ScreenElement,
	kind: GestureKind,
	callback: GestureCallbackName,
	params: Readonly<Record<string, unknown>> = {},
): Promise<void> {
	const page = currentPage();
	const target = elementOf(element);
	const { x, y } = centerOf(element);
	const { left, top } = page.boxOf(target);
	const touch = { x: x - left, y: y - top, pageX: x, pageY: y, clientX: x, clientY: y };
	const scroll = { scrollX: 0, scrollY: 0, isAtStart: true, isAtEnd: false };
	const all = { ...touch, ...scroll, ...params };
	if (!page.engine.gesture(target, GESTURES[kind], callback, all)) {
		throw new Error(`The <${element.tag}> has no ${kind} gesture with ${callback}.`);
	}
	await page.settled();
}

/**
 * One event as Lynx sends it, for what `userEvent` has no name for: `fireEvent(field, "focus")`. For a
 * key, `detail` says which: `fireEvent(tab, "keydown", { key: "Enter" })`. For a mouse it has what
 * differs from the main button on the element's middle: `fireEvent(row, "mousedown", { buttons: 2 })`.
 * For a touch, `{ x, y }` says where on the page the finger is, if not there, and `clientX` and `clientY`
 * where on the screen, if the page doesn't start at its top left.
 */
export const fireEvent: {
	(element: ScreenElement, name: string, detail?: object): Promise<void>;
	/** A test's Lynx lays nothing out: this says where an element is. */
	layout(element: ScreenElement, box: Box): Promise<void>;
	/** Runs a function of the element's `main-thread:gesture`. */
	gesture(
		element: ScreenElement,
		kind: GestureKind,
		callback: GestureCallbackName,
		params?: Readonly<Record<string, unknown>>,
	): Promise<void>;
} = Object.assign(fire, { gesture, layout });

export interface ScrollTarget {
	/** How far down a `<scroll-view>` is, in `px`. */
	readonly y?: number;
	readonly x?: number;
	/** The place, from 0, of the first row of a `<list>` on the screen, with the nine after it. */
	readonly row?: number;
}

/** What a user does, with every event that Lynx sends for it. */
export const userEvent = {
	async tap(element: ScreenElement): Promise<void> {
		checkTouchable(element);
		await fire(element, "touchstart", centerOf(element));
		await fire(element, "touchend", centerOf(element));
		await fire(element, "tap", centerOf(element));
	},

	async longPress(element: ScreenElement): Promise<void> {
		checkTouchable(element);
		await fire(element, "touchstart", centerOf(element));
		await fire(element, "longpress", centerOf(element));
		await fire(element, "touchend", centerOf(element));
	},

	/**
	 * Adds `text` to an `<input>` or `<textarea>`, a character at a time, then leaves it. The field
	 * takes no more than its `maxlength`.
	 */
	async type(element: ScreenElement, text: string): Promise<void> {
		const most = Number(element.attribute("maxlength") ?? Infinity);
		await inField(element, async (write) => {
			for (const character of text) {
				// The app may have changed the text since the last one.
				const typed = element.text + character;
				if (typed.length <= most) {
					await write(typed);
				}
			}
		});
	},

	/** Takes the text out of an `<input>` or `<textarea>`. */
	async clear(element: ScreenElement): Promise<void> {
		await inField(element, (write) => write(""));
	},

	/**
	 * Scrolls a `<scroll-view>` to a place in it, or a `<list>` to a row. A list has all its rows on
	 * the screen until a test scrolls it.
	 */
	async scrollTo(element: ScreenElement, { x = 0, y = 0, row }: ScrollTarget): Promise<void> {
		checkShown(element);
		if (row !== undefined) {
			const { list } = elementOf(element);
			if (list === undefined) throw new TypeError(`A <${element.tag}> has no rows: give a <list>.`);
			currentPage().scrollToRow(list, row);
		}
		const detail = { scrollLeft: x, scrollTop: y };
		await fire(element, "scroll", detail);
		await fire(element, "scrollend", detail);
	},
};

/** Throws for an element that a user can't reach. Returns it with those around it, up to the page. */
function checkShown(element: ScreenElement): readonly TestElement[] {
	const path = pathToPage(elementOf(element));
	if (path.length === 0 || path.some((each) => hasNoBox(each))) {
		throw new Error(`The <${element.tag}> isn't on the screen: a user can't reach it.`);
	}
	return path;
}

function checkTouchable(element: ScreenElement): void {
	const path = checkShown(element);
	if (path.some(({ attributes }) => attributes.get("user-interaction-enabled") === false)) {
		throw new Error(
			`The <${element.tag}> takes no touches: it, or an element around it, has user-interaction-enabled={false}.`,
		);
	}
}

async function inField(
	element: ScreenElement,
	edit: (write: (text: string) => Promise<void>) => Promise<void>,
): Promise<void> {
	const target = elementOf(element);
	if (target.field === undefined) {
		throw new TypeError(`A user can't type in <${element.tag}>: give an <input> or <textarea>.`);
	}
	checkShown(element);
	const page = currentPage();
	if (target.attributes.get("readonly") === true || target.attributes.get("disabled") === true) {
		throw new Error(`The <${element.tag}> takes no text: it is readonly or disabled.`);
	}
	await fire(element, "focus", { value: element.text });
	await edit(async (text) => {
		page.engine.type(target, text);
		await page.settled();
	});
	target.field.caret = null;
	await fire(element, "blur", { value: element.text });
}

function centerOf(element: ScreenElement): { x: number; y: number } {
	const { left, top, width, height } = currentPage().boxOf(elementOf(element));
	return { x: left + width / 2, y: top + height / 2 };
}

/** The mouse in the middle of the element. Its main button goes down or up, if one does. */
function mouseAt(element: ScreenElement, name: string): object {
	const { x, y } = centerOf(element);
	const { left, top } = currentPage().boxOf(elementOf(element));
	const button = name === "mousedown" || name === "mouseup" ? 1 : 0;
	const place = { x: x - left, y: y - top, pageX: x, pageY: y, clientX: x, clientY: y };
	return { button, buttons: name === "mousedown" ? 1 : 0, scale: 1, ...place };
}

/** A finger in the middle of the element, or where `detail` puts it on the page. */
function touchesAt(element: ScreenElement, name: string, detail: object): object {
	const { x, y } = { ...centerOf(element), ...detail };
	const place = { x, y, pageX: x, pageY: y, clientX: x, clientY: y };
	const touch = { identifier: touchId++, ...place, ...detail };
	const hasLeft = name === "touchend" || name === "touchcancel" || name === "tap";
	return { touches: hasLeft ? [] : [touch], changedTouches: [touch] };
}
