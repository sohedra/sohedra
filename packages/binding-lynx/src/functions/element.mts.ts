import type { ElementFunctions, LynxElement } from "../common/lynx/mts/element-functions.mts.ts";
import type { ElementAnimation } from "../elements/animation.ts";
import type { Animations } from "../elements/animations.mts.ts";
import type { CodeStyles } from "../elements/code-styles.mts.ts";
import type { Flattening } from "../elements/flattening.mts.ts";
import type { InputFields } from "../elements/inputs.mts.ts";
import type { AnimationOptions, Keyframe } from "../elements/keyframes.ts";
import type { StyleProperties } from "../elements/ops.ts";
import type { CallAnswer } from "../page/messages.ts";
import type { MainThreadElement } from "./main-thread-function.ts";

export type MainThreadElementLynx = Pick<
	ElementFunctions,
	| "__AddDataset"
	| "__GetAttributeByName"
	| "__GetAttributeNames"
	| "__GetComputedStyleByKey"
	| "__InvokeUIMethod"
	| "__QuerySelector"
	| "__QuerySelectorAll"
>;

export interface MainThreadElementDeps {
	readonly lynx: MainThreadElementLynx;
	readonly flattening: Flattening;
	readonly codeStyles: CodeStyles;
	readonly inputs: InputFields;
	readonly animations: Animations;
	/** Sets an attribute as Svelte's are set. */
	setAttribute(element: LynxElement, name: string, value: unknown): void;
	/** An element changed: the tree is flushed once the function is done. */
	changed(): void;
	nextFrame(run: () => void): void;
}

/** The element that a main-thread function has, over Lynx's element functions. */
export class ElementHandle implements MainThreadElement {
	private readonly deps: MainThreadElementDeps;
	private readonly element: LynxElement;

	constructor(deps: MainThreadElementDeps, element: LynxElement) {
		this.deps = deps;
		this.element = element;
	}

	toJSON(): never {
		throw new Error("An element can't go to the background: send what you need of it.");
	}

	getAttribute(name: string): unknown {
		return this.deps.lynx.__GetAttributeByName(this.element, name) ?? null;
	}

	getAttributeNames(): string[] {
		return this.deps.lynx.__GetAttributeNames(this.element);
	}

	setAttribute(name: string, value: unknown): void {
		if (name.startsWith("data-")) {
			this.deps.lynx.__AddDataset(this.element, name.slice("data-".length), value);
		} else {
			this.deps.setAttribute(this.element, name, value ?? null);
		}
		this.deps.changed();
	}

	setStyleProperty(name: string, value: string | number | null): void {
		this.setStyleProperties({ [name]: value });
	}

	setStyleProperties(properties: StyleProperties): void {
		this.deps.codeStyles.set(this.element, properties);
		this.deps.changed();
	}

	getComputedStyleProperty(name: string): string {
		return this.deps.lynx.__GetComputedStyleByKey(this.element, name);
	}

	querySelector(selector: string): ElementHandle | null {
		const found = this.deps.lynx.__QuerySelector(this.element, selector, {});
		return found === null ? null : new ElementHandle(this.deps, found);
	}

	querySelectorAll(selector: string): ElementHandle[] {
		const found = this.deps.lynx.__QuerySelectorAll(this.element, selector, {});
		return found.map((element) => new ElementHandle(this.deps, element));
	}

	async invoke(method: string, params: object = {}): Promise<unknown> {
		const isNewlyHeld = this.deps.flattening.hold(this.element);
		let answer = await this.call(method, params);
		if (answer.code === NO_UI && isNewlyHeld) {
			// Lynx gives it a UI at the flush, and Android lays that out in the frame after.
			this.deps.changed();
			await this.frame();
			await this.frame();
			answer = await this.call(method, params);
		}
		const read = uiMethodAnswer(method, answer);
		if (!read.ok) throw read.error;
		return read.value;
	}

	animate(
		keyframes: readonly Keyframe[],
		options: AnimationOptions | number = {},
	): ElementAnimation {
		return this.deps.animations.animate(this.element, keyframes, options);
	}

	private call(method: string, params: object): Promise<UIMethodResult> {
		return new Promise((resolve) => {
			const answered = (answer: unknown): void => {
				// Boundary: `__InvokeUIMethod` calls back with `{ code, data }` (`template_assembler.cc:1971-1975`).
				resolve(answer as UIMethodResult);
			};
			const field = this.deps.inputs.get(this.element);
			if (method === "setValue" && field !== undefined) {
				field.set(params, answered);
			} else {
				this.deps.lynx.__InvokeUIMethod(this.element, method, params, answered);
			}
		});
	}

	private frame(): Promise<void> {
		return new Promise((resolve) => this.deps.nextFrame(resolve));
	}
}

/** Lynx's answer to a UI method. */
export interface UIMethodResult {
	readonly code: number;
	readonly data?: unknown;
}

/** Lynx's answer to a UI method as a call's answer: code 0 is success. */
export function uiMethodAnswer(method: string, { code, data }: UIMethodResult): CallAnswer {
	if (code === 0) return { ok: true, value: data ?? null };
	const reason = code === NO_UI ? "the element has no UI" : `Lynx answered code ${code}`;
	return { ok: false, error: new Error(`${method}: ${reason}.`) };
}

/** Lynx's code for a UI method on an element with no UI (`LynxGetUIResult`). */
const NO_UI = 6;
