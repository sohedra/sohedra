import { textIn } from "../../shared/elements/attributes.ts";
import type { CallQueue } from "../after-flush.ts";
import { STOP_IMMEDIATE_PROPAGATION } from "../functions/main-thread-function.ts";
import type { ElementFunctions, EngineElement } from "../lynx/element-functions.ts";

/** The page's inputs, by their elements. */
export type InputFields = WeakMap<EngineElement, InputField>;

export type InputFieldLynx = Pick<
	ElementFunctions,
	"__FlushElementTree" | "__GetAttributeByName" | "__InvokeUIMethod" | "__SetAttribute"
>;

/** What an `input` event says of the field (`LynxUIBaseInput.kt`, `LynxUIBaseInput.m`). */
interface Typed {
	readonly value: string;
	/** Both are -1 when the field has no focus. */
	readonly selectionStart: number;
	readonly selectionEnd: number;
}

type Answer = (answer: unknown) => void;

/**
 * An `<input>` or `<textarea>`. Lynx has no `value` for one: `default-value` is its text until it is
 * first on screen, and the method `setValue` sets it from then.
 */
export class InputField {
	private readonly lynx: InputFieldLynx;
	/** A write waits for the flush of the patch being applied, which makes a new field's UI. */
	private readonly calls: CallQueue;
	private readonly element: EngineElement;
	/** The text a field had that this one is made again for, unless the background has it. */
	private readonly kept: string | undefined;
	private shown: string;
	/** The user's last change, until code writes. */
	private typed: Typed | null = null;
	/** The text the background wrote last, until it is sent one the user typed. */
	private written: string | null = "";
	/** The last text the background was sent. */
	private sent: string | null = null;
	/** How many of the background's listeners Lynx sends the field's `input` to. */
	private listening = 0;
	/** The `setValue` calls Lynx has neither answered nor sent an event for. */
	private readonly writing: Write[] = [];

	constructor(
		lynx: InputFieldLynx,
		calls: CallQueue,
		element: EngineElement,
		kept: string | undefined,
	) {
		this.lynx = lynx;
		this.calls = calls;
		this.element = element;
		this.kept = kept;
		this.shown = kept ?? "";
		if (kept !== undefined) {
			this.setFirst(kept);
		}
	}

	/** The field's text when the background doesn't have it: without a listener, what the user typed. */
	get unsent(): string | undefined {
		return this.shown === (this.written ?? this.sent) ? undefined : this.shown;
	}

	/** The background makes the field with `text`. */
	start(text: string): void {
		this.written = text;
		this.shown = this.kept ?? text;
		this.setFirst(this.shown);
	}

	/** The background listens to `input`, or stops. */
	listens(isListening: boolean): void {
		this.listening += isListening ? 1 : -1;
	}

	/**
	 * The app's `value` is `text`, which it gave when the background had the text `known`. If the
	 * background was sent what the user typed since, this is late and left out: it answers that text's
	 * event too.
	 */
	write(text: string, known: string): void {
		if (this.written === null && known !== this.sent) return;
		this.written = text;
		if (text === this.shown) return;
		const caret = this.typed === null ? null : caretIn(text, this.typed);
		this.show(text);
		this.calls.afterFlush(() => {
			// In a row made as the user scrolls, the next flush may come after they typed.
			if (this.shown === text) {
				this.send({ value: text }, caret);
			}
		});
	}

	/** The background called `setValue` with `params`. */
	setFromBackground(params: object, answer: Answer): void {
		this.written = textIn(params);
		this.show(this.written);
		this.calls.afterFlush(() => this.send(params, null, answer));
	}

	/** As `setFromBackground`, once the flush that made the field's UI is over. */
	setLate(params: object, answer: Answer): void {
		this.written = textIn(params);
		this.set(params, answer);
	}

	/** A main-thread function called `setValue` with `params`. */
	set(params: object, answer: Answer): void {
		this.show(textIn(params));
		this.send(params, null, answer);
	}

	/**
	 * Runs the app's main-thread function for the event. Lynx also sends one for a `setValue`, before
	 * it answers: that one ends here, as on the web, where only the user's changes send events.
	 */
	hear(event: unknown, run: () => number): number {
		// Boundary: Lynx's `input` event.
		const { detail } = event as { readonly detail: Typed };
		const write = this.writing.find(({ text }) => text === detail.value);
		if (write !== undefined) {
			this.ended(write);
			return STOP_IMMEDIATE_PROPAGATION;
		}
		this.typed = detail;
		this.shown = detail.value;
		const stops = run();
		if (this.listening > 0 && (stops & STOP_IMMEDIATE_PROPAGATION) === 0) {
			this.sent = detail.value;
			this.written = null;
		}
		return stops;
	}

	private show(text: string): void {
		this.shown = text;
		this.typed = null;
		// For a field that isn't on screen yet.
		this.setFirst(text);
	}

	private setFirst(text: string): void {
		this.lynx.__SetAttribute(this.element, "default-value", text);
	}

	private send(params: object, caret: Caret | null, answer?: Answer): void {
		const write = { text: textIn(params) };
		this.writing.push(write);
		this.whileEditable(() => {
			this.lynx.__InvokeUIMethod(this.element, "setValue", params, (methodResult) => {
				this.ended(write);
				answer?.(methodResult);
				this.keepTyped(write.text);
			});
		});
		if (caret !== null && caret.selectionEnd >= 0) {
			// Not as `setValue`'s `cursor`, which fails past the text that `maxlength` leaves.
			const { selectionStart, selectionEnd } = caret;
			const range = { selectionStart, selectionEnd };
			this.lynx.__InvokeUIMethod(this.element, "setSelectionRange", range, () => {});
		}
	}

	/**
	 * Runs `run` with `readonly` off: Android refuses a `setValue` too with it on.
	 *
	 * @workaround readonly-set-value kind=lynx-bug delete-when="`setValue` works on a `readonly` field on Android"
	 */
	private whileEditable(run: () => void): void {
		const { element, lynx } = this;
		const readonly = lynx.__GetAttributeByName(element, "readonly") ?? false;
		if (readonly === false) {
			run();
			return;
		}
		lynx.__SetAttribute(element, "readonly", false);
		lynx.__FlushElementTree();
		run();
		lynx.__SetAttribute(element, "readonly", readonly);
		lynx.__FlushElementTree();
	}

	/** Puts back what the user typed while `text` was on its way to the field, which replaced it. */
	private keepTyped(text: string): void {
		const { typed } = this;
		if (typed === null || typed.value === text || this.writing.length > 0) return;
		this.send({ value: typed.value }, typed);
	}

	private ended(write: Write): void {
		const index = this.writing.indexOf(write);
		if (index !== -1) {
			this.writing.splice(index, 1);
		}
	}
}

/** A `setValue` call, of which two may have the same text. */
interface Write {
	readonly text: string;
}

type Caret = Pick<Typed, "selectionStart" | "selectionEnd">;

/** Where the caret goes: as Svelte's `bind:value`, at the end of a longer text if it was at the end. */
function caretIn(text: string, { value, selectionStart, selectionEnd }: Typed): Caret {
	const { length } = text;
	if (selectionStart === value.length && length > value.length) {
		return { selectionStart: length, selectionEnd: length };
	}
	return {
		selectionStart: Math.min(selectionStart, length),
		selectionEnd: Math.min(selectionEnd, length),
	};
}
