import type { ElementAnimation } from "../../shared/elements/animations.ts";
import type { AnimationOptions, Keyframe } from "../../shared/elements/keyframes.ts";
import type { MainThreadElement } from "../../shared/main-thread-function.ts";
import type { StyleProperties } from "../../shared/messages/ops.ts";
import type { LynxMethods } from "../../types/elements.ts";
import type { MethodArguments } from "../../types/markup.ts";
import { NO_UI, uiMethodAnswer } from "../after-flush.ts";
import type { UIMethodResult } from "../after-flush.ts";
import type { Animations } from "../elements/animations.ts";
import { setAttribute } from "../elements/attributes.ts";
import type { Flattening } from "../elements/flattening.ts";
import type { InlineStyles } from "../elements/inline-styles.ts";
import type { InputFields } from "../elements/inputs.ts";
import type { ElementFunctions, EngineElement } from "../lynx/element-functions.ts";
import type { AnimationFrames } from "../lynx/lynx.ts";

export type MainThreadElementLynx = AnimationFrames &
	Pick<
		ElementFunctions,
		| "__AddDataset"
		| "__GetAttributeByName"
		| "__GetAttributeNames"
		| "__GetComputedStyleByKey"
		| "__InvokeUIMethod"
		| "__QuerySelector"
		| "__QuerySelectorAll"
		| "__SetAttribute"
		| "__SetClasses"
		| "__SetID"
	>;

export interface MainThreadElementDeps {
	readonly lynx: MainThreadElementLynx;
	readonly flattening: Flattening;
	readonly inlineStyles: InlineStyles;
	readonly inputs: InputFields;
	readonly animations: Animations;
	/** An element changed: the tree is flushed once the function is done. */
	changed(): void;
}

/** The element that a main-thread function has, over Lynx's element functions. */
export class ElementHandle implements MainThreadElement {
	private readonly deps: MainThreadElementDeps;
	private readonly element: EngineElement;

	constructor(deps: MainThreadElementDeps, element: EngineElement) {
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
		setAttribute(this.deps.lynx, this.deps, this.element, name, value ?? null);
		this.deps.changed();
	}

	setStyleProperty(name: string, value: string | number | null): void {
		this.setStyleProperties({ [name]: value });
	}

	setStyleProperties(properties: StyleProperties): void {
		this.deps.inlineStyles.set(this.element, properties);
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

	invoke<Name extends keyof LynxMethods>(
		method: Name,
		...params: MethodArguments<Name>
	): Promise<LynxMethods[Name]["result"]>;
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
		return new Promise((resolve) => this.deps.lynx.requestAnimationFrame(resolve));
	}
}
