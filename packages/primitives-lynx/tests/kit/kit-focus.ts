import {
	fireEvent,
	hostApp,
	screen,
	userEvent,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";

const nameOf = (element: ScreenElement | null) =>
	element && ((element.attribute("data-testid") as string | undefined) ?? element.tag);

function* upward(element: ScreenElement): Generator<ScreenElement> {
	for (let at: ScreenElement | null = element; at; at = at.parent) {
		yield at;
	}
}

/** Whether `element` is on the page still, and has a box. */
function isShown(element: ScreenElement): boolean {
	const path = [...upward(element)];
	return path.at(-1)?.tag === "page" && path.every((each) => each.style("display") !== "none");
}

/** Whether a press on `element` leaves a text field its focus: what it doesn't say, those around it do. */
const leavesFocus = (element: ScreenElement) =>
	[...upward(element)]
		.map((each) => each.attribute("ignore-focus"))
		.find((value) => value !== undefined) === true;

/** The focus the page asked for last, on its way. */
let moving: Promise<void> = Promise.resolve();

/** Waits until the focus is where the page asked for it. */
export async function focusMoved(): Promise<void> {
	for (let last; last !== moving;) {
		last = moving;
		await last;
	}
}

/** One element with the focus, which hears of it as Lynx tells it. */
function focusHolder(canFocus: (element: ScreenElement) => boolean) {
	let holder: ScreenElement | null = null;
	const current = () => (holder && isShown(holder) ? holder : null);
	return {
		get current() {
			return current();
		},
		async move(next: ScreenElement | null) {
			const before = current();
			if (next === before || (next && !canFocus(next))) return;
			holder = next;
			if (before) {
				await fireEvent(before, "blur", { value: before.text });
			}
			if (next) {
				await fireEvent(next, "focus", { value: next.text });
			}
		},
	};
}

/** Adds `text` to a field, a letter at a time, and leaves the user in it. */
export async function typeIn(field: ScreenElement, text: string): Promise<void> {
	await userEvent.type(field, text);
	// `type` ends with a user who leaves the field.
	await fireEvent(field, "focus", { value: field.text });
}

export interface Phone {
	/** Where the page sent the focus: the screen reader's as `reader:save`, a field's as `keyboard:search`. */
	readonly moves: string[];
	/** The text field with the focus, whose keyboard is open. */
	readonly keyboard: string | null;
	tap(element: ScreenElement): Promise<void>;
}

/** A phone: it focuses a text field, never a view, which only its screen reader can go to. */
export function startPhone(): Phone {
	const moves: string[] = [];
	const holder = focusHolder((element) => element.tag === "input");
	moving = Promise.resolve();
	hostApp.answer("focus", (_params, element) => {
		if (element.tag !== "input") {
			throw new Error("A phone focuses no view.");
		}
		moves.push(`keyboard:${nameOf(element)}`);
		moving = holder.move(element);
	});
	hostApp.answer("requestAccessibilityFocus", (_params, element) => {
		moves.push(`reader:${nameOf(element)}`);
	});

	return {
		moves,
		get keyboard() {
			return nameOf(holder.current);
		},
		async tap(element) {
			if (!leavesFocus(element)) {
				await holder.move(element.tag === "input" ? element : null);
			}
			await userEvent.tap(element);
			await focusMoved();
		},
	};
}

/** A place on the page. */
export interface Place {
	readonly x: number;
	readonly y: number;
}
/** What a mouse event says of a place: it calls the one on the element `x` and `y`. */
const placed = (at?: Place) =>
	at ? { pageX: at.x, pageY: at.y, clientX: at.x, clientY: at.y } : {};

/** An Escape asks the layer on top to close before the page hears the key. */
async function askTopLayer(element: ScreenElement): Promise<void> {
	const layer = [...upward(element)]
		.at(-1)!
		.children.findLast((each) => each.tag === "overlay" && each.attribute("visible") !== false);
	if (layer) {
		await fireEvent(layer, "onRequestClose");
	}
}

export interface Desktop {
	/** What has the focus, and so hears the keys. */
	readonly focused: string | null;
	focus(element: ScreenElement | null): Promise<void>;
	/** Presses a key on what has the focus, else on the page. */
	press(
		key: string,
		modifiers?: {
			readonly shiftKey?: boolean;
			readonly ctrlKey?: boolean;
			readonly repeat?: boolean;
		},
	): Promise<void>;
	/** Types on what has the focus, a key at a time. */
	type(text: string): Promise<void>;
	click(element: ScreenElement): Promise<void>;
	/** Lynx sends no `tap` for another button than the main one. */
	rightClick(element: ScreenElement): Promise<void>;
	/** Moves the mouse onto `element`, or out of the window. */
	hover(element: ScreenElement | null): Promise<void>;
	/** Presses the main button on `element`, in its middle or at a place on the page, and keeps it down. */
	hold(element: ScreenElement, at?: Place): Promise<void>;
	/** Moves the mouse with the button down to a place on the page, where `element` is. */
	drag(element: ScreenElement, at: Place): Promise<void>;
	/** Lets the button go on `element`. A press that ends where it began is a `click`. */
	release(element: ScreenElement, at?: Place): Promise<void>;
}

/**
 * A Lynx desktop: only what is `focusable` takes the focus, a click gives it to a text field alone, and
 * Tab moves it nowhere.
 */
export function startDesktop(): Desktop {
	const holder = focusHolder(
		(element) => element.tag === "input" || element.attribute("focusable") === true,
	);
	moving = Promise.resolve();
	hostApp.answer("setFocus", (params, element) => {
		const { focus } = params as { focus: boolean };
		moving = moving.then(() => holder.move(focus ? element : null));
	});
	let hovered: ScreenElement | null = null;

	async function hover(element: ScreenElement | null) {
		const before = hovered && isShown(hovered) ? [...upward(hovered)] : [];
		const now = element ? [...upward(element)] : [];
		hovered = element;
		for (const left of before.filter((each) => !now.includes(each))) {
			await fireEvent(left, "mouseleave");
		}
		for (const entered of now.filter((each) => !before.includes(each)).reverse()) {
			await fireEvent(entered, "mouseenter");
		}
		if (element) {
			await fireEvent(element, "mouseover");
		}
		await focusMoved();
	}
	async function hold(element: ScreenElement, at?: Place) {
		await hover(element);
		// A text field takes it whatever it says itself.
		if (element.tag === "input") {
			await holder.move(element);
		} else if (!leavesFocus(element) && ![...upward(element)].includes(holder.current!)) {
			await holder.move(null);
		}
		await fireEvent(element, "mousedown", placed(at));
		await focusMoved();
	}

	async function press(key: string, modifiers = {}) {
		const element = holder.current ?? [...upward(screen.getByTestId("page"))].at(-1)!;
		if (key === "Escape") {
			await askTopLayer(element);
		}
		await fireEvent(element, "keydown", { key, ...modifiers });
		await focusMoved();
		if (key === "Enter" && element.tag === "input" && element === holder.current) {
			await fireEvent(element, "confirm", { value: element.text });
		}
	}

	return {
		get focused() {
			return nameOf(holder.current);
		},
		async focus(element) {
			await holder.move(element);
			await focusMoved();
		},
		press,
		async type(text) {
			for (const key of text) {
				const before = holder.current;
				await press(key);
				if (holder.current === before && before?.tag === "input") {
					await typeIn(before, key);
				}
			}
		},
		async click(element) {
			await hold(element);
			await fireEvent(element, "mouseup");
			await fireEvent(element, "tap");
			await focusMoved();
		},
		async rightClick(element) {
			await fireEvent(element, "mousedown", { button: 2, buttons: 2 });
			await fireEvent(element, "mouseup", { button: 2 });
		},
		hover,
		hold,
		async drag(element, at) {
			await hover(element);
			await fireEvent(element, "mousemove", { buttons: 1, ...placed(at) });
			await focusMoved();
		},
		async release(element, at) {
			await hover(element);
			await fireEvent(element, "mouseup", placed(at));
			await focusMoved();
		},
	};
}
