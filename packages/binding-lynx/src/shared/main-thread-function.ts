import type { LynxMethods } from "../types/elements.ts";
import type { MethodArguments } from "../types/markup.ts";
import type { ElementAnimation } from "./elements/animations.ts";
import type { AnimationOptions, Keyframe } from "./elements/keyframes.ts";
import type { StyleProperties } from "./messages/ops.ts";

/** A main-thread function as either thread holds it: a value to pass on, which can't be called. */
export interface MainThreadFunction {
	(...args: unknown[]): never;
	/** What it gives to `runOnBackground`. */
	readonly background: readonly BackgroundFunction[];
	/** The function as it crosses to the main thread, with its captured values as they are now. */
	toJSON(): FunctionJson;
}

// The character keeps an app's own objects from being taken for functions.
const ID = "\uE000function";
const PLAIN = "\uE000plain";

export interface FunctionJson {
	readonly [ID]: string;
	readonly captured: object;
	/** What it gives to `runOnBackground`: in JSON each one's id, or `null` in the first frame's. */
	readonly background?: readonly unknown[];
}

/** A captured function that isn't a main-thread function, by the name it is called by. */
export interface PlainFunctionJson {
	readonly [PLAIN]: string;
}

/**
 * The value the build puts where a main-thread function was written. `captured` gives the values the
 * function reads, so that they are read when they are sent. `background` gives a reader for each
 * function it gives to `runOnBackground`.
 */
export function mainThreadFunction(
	id: string,
	captured: () => object,
	name: string,
	background: () => readonly (() => unknown)[] = () => [],
): MainThreadFunction {
	const value = (): never => {
		throw new Error(
			`${name} runs only on the main thread: give it to a main-thread: attribute or runOnMainThread.`,
		);
	};
	const functions = background().map((read) => new BackgroundFunction(read));
	const given = functions.length === 0 ? {} : { background: functions };
	return Object.assign(value, {
		background: functions,
		toJSON: () => ({ [ID]: id, captured: withPlainFunctionsNamed(captured()), ...given }),
	});
}

export function isMainThreadFunction(value: unknown): value is MainThreadFunction {
	return typeof value === "function" && "toJSON" in value;
}

/** JSON leaves a function out; its name lets the main thread say why it can't be called there. */
function withPlainFunctionsNamed(captured: object): object {
	const named: Record<string, unknown> = {};
	for (const [name, value] of Object.entries(captured)) {
		const isPlain = typeof value === "function" && !isMainThreadFunction(value);
		named[name] = isPlain ? { [PLAIN]: name } : value;
	}
	return named;
}

export function isFunctionJson(value: object): value is FunctionJson {
	return ID in value;
}

export function isPlainFunctionJson(value: object): value is PlainFunctionJson {
	return PLAIN in value;
}

export function functionId(json: FunctionJson): string {
	return json[ID];
}

export function plainFunctionName(json: PlainFunctionJson): string {
	return json[PLAIN];
}

// The character keeps an app's own objects from being taken for refs.
const REF = "\uE000ref";

export interface RefJson {
	/** Below zero for one the first frame made. */
	readonly [REF]: number;
	readonly initial?: unknown;
}

/**
 * Holds a value for main-thread functions, which share it and keep it between their calls, or an
 * element, as `main-thread:ref`. Only they can read or change `current`.
 */
export interface MainThreadRef<Value> {
	get current(): Value;
	set current(value: Value);
}

/** Stands for a ref where no main-thread function runs, and as which one crosses. */
export class RefHandle implements MainThreadRef<unknown> {
	readonly id: number;
	private readonly initial: unknown;
	/** Tells of the ref's end, as it goes with it. */
	observer: unknown = null;

	constructor(id: number, initial: unknown) {
		this.id = id;
		this.initial = initial;
	}

	get current(): unknown {
		throw outsideOfFunctions();
	}

	set current(_: unknown) {
		throw outsideOfFunctions();
	}

	toJSON(): RefJson {
		return { [REF]: this.id, initial: this.initial };
	}
}

function outsideOfFunctions(): Error {
	return new Error("Only a main-thread function can use a main-thread ref's current.");
}

/** The build's code asks it of a value whose `current` a main-thread function reads. */
export function isMainThreadRef(value: unknown): value is RefHandle {
	return value instanceof RefHandle;
}

export function isRefJson(value: object): value is RefJson {
	return REF in value;
}

export function refId(json: RefJson): number {
	return json[REF];
}

/** What a main-thread function gives to `runOnBackground`, read when it is called. */
export class BackgroundFunction {
	/** Set when it first crosses. The main thread's copy of the app never sets it. */
	id: number | null = null;
	readonly read: () => unknown;

	constructor(read: () => unknown) {
		this.read = read;
	}

	toJSON(): number | null {
		return this.id;
	}
}

/** An element as a main-thread function has it: what it changes shows in the same frame. */
export interface MainThreadElement {
	getAttribute(name: string): unknown;
	getAttributeNames(): string[];
	setAttribute(name: string, value: unknown): void;
	/**
	 * Sets an inline style by its CSS name (`--x` too). It wins over `style` for that property until
	 * `null` or `""` gives the property back.
	 */
	setStyleProperty(name: string, value: string | number | null): void;
	/** Sets inline styles, as `setStyleProperty` does each. */
	setStyleProperties(properties: StyleProperties): void;
	getComputedStyleProperty(name: string): string;
	/** The first that `selector` matches of this element and those under it, or `null`. */
	querySelector(selector: string): MainThreadElement | null;
	/** All that `selector` matches of this element and those under it. */
	querySelectorAll(selector: string): MainThreadElement[];
	/** Calls Lynx's UI method `method` of the element. Rejects when the method fails. */
	invoke<Name extends keyof LynxMethods>(
		method: Name,
		...params: MethodArguments<Name>
	): Promise<LynxMethods[Name]["result"]>;
	/**
	 * Animates the element between `keyframes`, beside the animations it has. `options` may be the
	 * duration in milliseconds alone.
	 */
	animate(keyframes: readonly Keyframe[], options?: AnimationOptions | number): ElementAnimation;
}
