import { RunningAnimation } from "../../shared/elements/animations.ts";
import type { AnimatedElement, ElementAnimation } from "../../shared/elements/animations.ts";
import { eventKey } from "../../shared/elements/events.ts";
import type { LynxEvent } from "../../shared/elements/events.ts";
import type { AnimationOptions, Keyframe } from "../../shared/elements/keyframes.ts";
import { Op } from "../../shared/messages/ops.ts";
import type { StyleProperties } from "../../shared/messages/ops.ts";
import type { LynxMethods } from "../../types/elements.ts";
import type { LynxEventTarget, MethodArguments } from "../../types/markup.ts";
import type { AttributeValue } from "./attributes.ts";
import type { ElementTreeBackground } from "./element-tree.ts";
import { TreeNode, compareOrder, refuseElement } from "./tree-node.ts";

export type Handler = (event: unknown) => unknown;

/** An event an element listens to, with its handlers in the order Svelte gave them. */
export interface Listening {
	readonly event: LynxEvent;
	readonly handlers: Handler[];
}

/** An element as the app has it: what `bind:this` and `{@attach}` give. */
export interface LynxElement {
	/** The name it is written with in markup, as `view` or `input`. */
	readonly tag: string;
	/** Whether `other` is this element or inside it. */
	contains(other: LynxElement | null | undefined): boolean;
	/**
	 * Tree order: below 0 when this element comes first, above 0 when `other` does, so that
	 * `elements.sort((a, b) => a.compareOrder(b))` sorts them. An element comes before those inside it,
	 * and what `mount` mounted after what the page drew. One off the page comes after one on it.
	 */
	compareOrder(other: LynxElement): number;
	/**
	 * Sets an inline style by its CSS name (`--x` too). It wins over `style` for that property, as a
	 * `style:` directive does, until `null` or `""` gives the property back.
	 */
	setStyleProperty(name: string, value: string | number | null): void;
	/** Sets inline styles, as `setStyleProperty` does each. */
	setStyleProperties(properties: StyleProperties): void;
	/** The value Lynx computed for one of the element's styles, after the update it came with. */
	getComputedStyleProperty(name: string): Promise<string>;
	/** The first that `selector` matches of this element and those under it, or `null`. */
	querySelector(selector: string): Promise<LynxElement | null>;
	/** All that `selector` matches of this element and those under it. */
	querySelectorAll(selector: string): Promise<LynxElement[]>;
	/**
	 * Calls Lynx's UI method `method` of the element (`boundingClientRect`, `scrollTo`…) once the
	 * platform has laid out the update it came with. Rejects when the method fails.
	 */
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

/**
 * An element in the background's tree. What the app asks of it goes to Lynx's element on the main
 * thread, in the patch after what was queued before it, so it sees the element as the component left
 * it.
 */
export class ElementNode extends TreeNode implements LynxElement, LynxEventTarget {
	/** Made on first use, as the next three: most elements never get one. */
	private attributeValues: Map<string, AttributeValue> | null = null;
	private listeningByKey: Map<string, Listening> | null = null;
	private inlineStyleValues: Map<string, string | number> | null = null;
	/** Ends the effect that follows a main-thread function's captured values, by attribute. */
	private following: Map<string, () => void> | null = null;
	/** A UI method was called on it: each Lynx element made for it keeps a UI of its own. */
	isHeld = false;
	/** What Lynx said of it with the last event it heard. */
	private lastHeard: LynxEventTarget | null = null;

	constructor(tag: string) {
		super("element", tag, "");
	}

	// An event's targets are elements, and have what Lynx says there too.
	get id(): string {
		return this.lastHeard?.id ?? "";
	}

	get uid(): number {
		return this.lastHeard?.uid ?? 0;
	}

	get dataset(): Readonly<Record<string, unknown>> {
		return this.lastHeard?.dataset ?? {};
	}

	/** An event came that Lynx says this of the element with. */
	heard(target: LynxEventTarget): void {
		this.lastHeard = target;
	}

	/** The attributes Svelte set, by name. */
	get attributes(): ReadonlyMap<string, AttributeValue> {
		return this.attributeValues ?? new Map();
	}

	/** What the element listens to, by `eventKey`. */
	get listening(): ReadonlyMap<string, Listening> {
		return this.listeningByKey ?? new Map();
	}

	setAttribute(name: string, value: AttributeValue): void {
		(this.attributeValues ??= new Map()).set(name, value);
	}

	/** Whether the attribute was there. */
	deleteAttribute(name: string): boolean {
		return this.attributeValues?.delete(name) === true;
	}

	/** Keeps `stop`, which ends what follows the function that `name` has now. */
	followAs(name: string, stop: () => void): void {
		(this.following ??= new Map()).set(name, stop);
	}

	stopFollowing(name: string): void {
		this.following?.get(name)?.();
		this.following?.delete(name);
	}

	stopFollowingAll(): void {
		for (const stop of this.following?.values() ?? []) {
			stop();
		}
		this.following = null;
	}

	/** Whether `handler` is the first to `event`. */
	addHandler(event: LynxEvent, handler: Handler): boolean {
		const listening = this.listening.get(eventKey(event));
		if (listening === undefined) {
			(this.listeningByKey ??= new Map()).set(eventKey(event), { event, handlers: [handler] });
			return true;
		}
		listening.handlers.push(handler);
		return false;
	}

	/** Whether `handler` was the last to `event`. */
	removeHandler(event: LynxEvent, handler: Handler): boolean {
		const handlers = this.listening.get(eventKey(event))?.handlers ?? [];
		const index = handlers.indexOf(handler);
		if (index === -1) return false;
		handlers.splice(index, 1);
		return handlers.length === 0 && this.listeningByKey?.delete(eventKey(event)) === true;
	}

	/** The style properties code set, which go with the element when it goes on the page; none: `null`. */
	inlineStyles(): StyleProperties | null {
		const values = this.inlineStyleValues;
		return values === null || values.size === 0 ? null : Object.fromEntries(values);
	}

	contains(other: LynxElement | null | undefined): boolean {
		// Boundary: the elements an app has are the tree's own nodes, by a smaller type.
		let node: TreeNode | null = (other as ElementNode | null | undefined) ?? null;
		while (node !== null && node !== this) {
			node = node.parent;
		}
		return node === this;
	}

	compareOrder(other: LynxElement): number {
		// Boundary: as in `contains`.
		return compareOrder(this, other as ElementNode);
	}

	setStyleProperty(name: string, value: string | number | null): void {
		this.setStyleProperties({ [name]: value });
	}

	setStyleProperties(properties: StyleProperties): void {
		for (const [name, value] of Object.entries(properties)) {
			if (value === null || value === "") {
				this.inlineStyleValues?.delete(name);
			} else {
				(this.inlineStyleValues ??= new Map()).set(name, value);
			}
		}
		this.tree?.stylesSet(this, { ...properties });
	}

	invoke<Name extends keyof LynxMethods>(
		method: Name,
		...params: MethodArguments<Name>
	): Promise<LynxMethods[Name]["result"]>;
	invoke(method: string, params: object = {}): Promise<unknown> {
		const tree = treeOf(this);
		if (tree === undefined) return notOnPage(this, method);
		let text: string;
		try {
			// Now: params that can't cross reject here, and not in the patch they'd go in.
			text = JSON.stringify(params, refuseElement);
		} catch (error) {
			return Promise.reject(error);
		}
		let putBack: (() => void) | null = null;
		const write = (id: number, call: number): void => {
			putBack = tree.inputTexts.invoked(this, method, params);
			this.isHeld = true;
			tree.writeFor(this, Op.Hold);
			if (putBack === null) {
				tree.write(null, Op.Invoke, id, call, method, text);
			} else {
				tree.write(null, Op.InvokeSetValue, id, call, text);
			}
		};
		return tree.ask(this, write, () => putBack?.());
	}

	animate(
		keyframes: readonly Keyframe[],
		options: AnimationOptions | number = {},
	): ElementAnimation {
		const tree = treeOf(this);
		if (tree === undefined) {
			throw new Error(`animate: <${this.tag}> isn't on the page.`);
		}
		const reached: AnimatedElement = {
			start: (start) => {
				return tree.ask(this, (id, call) => tree.write(null, Op.Animate, id, call, start));
			},
			control: (control) => {
				tree.hydration.whenReady(() => {
					if (this.tree === tree) {
						tree.write(null, Op.ControlAnimation, this.elementId, control);
					}
				});
			},
		};
		return new RunningAnimation(reached, tree.nextAnimation(), keyframes, options);
	}

	async getComputedStyleProperty(name: string): Promise<string> {
		const tree = treeOf(this);
		if (tree === undefined) return notOnPage(this, "getComputedStyleProperty");
		const value = await tree.ask(this, (id, call) => {
			tree.write(null, Op.ComputedStyle, id, call, name);
		});
		return typeof value === "string" ? value : "";
	}

	async querySelector(selector: string): Promise<ElementNode | null> {
		const tree = treeOf(this);
		if (tree === undefined) return notOnPage(this, "querySelector");
		const id = await tree.ask(this, (id, call) => {
			tree.write(null, Op.QuerySelector, id, call, selector);
		});
		return (typeof id === "number" && tree.element(id)) || null;
	}

	async querySelectorAll(selector: string): Promise<ElementNode[]> {
		const tree = treeOf(this);
		if (tree === undefined) return notOnPage(this, "querySelectorAll");
		const ids = await tree.ask(this, (id, call) => {
			tree.write(null, Op.QuerySelectorAll, id, call, selector);
		});
		const found: ElementNode[] = [];
		if (!Array.isArray(ids)) return found;
		for (const id of ids) {
			const match = typeof id === "number" ? tree.element(id) : undefined;
			if (match !== undefined) {
				found.push(match);
			}
		}
		return found;
	}
}

/** The tree `element` is in, also without an id yet, as the tree waits for the first frame. */
function treeOf(element: ElementNode): ElementTreeBackground | undefined {
	if (element.tree !== undefined) return element.tree;
	let top = element.parent;
	while (top !== null && top.parent !== null) {
		top = top.parent;
	}
	return top?.tree?.hydration.waits === true ? top.tree : undefined;
}

function notOnPage(element: ElementNode, method: string): Promise<never> {
	return Promise.reject(new Error(`${method}: <${element.tag}> isn't on the page.`));
}
