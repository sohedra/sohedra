import type { ElementAnimation } from "./animation.ts";
import type { AttributeValue } from "./attribute-values.ts";
import { eventKey } from "./event-names.ts";
import type { LynxEvent } from "./event-names.ts";
import type { AnimationOptions, Keyframe } from "./keyframes.ts";
import type { StyleProperties } from "./ops.ts";
import { TreeNode } from "./tree-node.bts.ts";

export type Handler = (event: unknown) => unknown;

/** An event an element listens to, with its handlers in the order Svelte gave them. */
export interface Listening {
	readonly event: LynxEvent;
	readonly handlers: Handler[];
}

/**
 * An element as the app holds it (`bind:this`, `{@attach}`): answers from the background's tree, and
 * asks Lynx's element on the main thread. An ask rides in the patch after what was queued before it,
 * so it sees the element as the component left it.
 */
export class ElementNode extends TreeNode {
	/** Made on first use, as the next three: most elements never get one. */
	private attributeValues: Map<string, AttributeValue> | null = null;
	private listeningByKey: Map<string, Listening> | null = null;
	private codeStyleValues: Map<string, string | number> | null = null;
	/** Ends the effect that follows a main-thread function's captured values, by attribute. */
	private following: Map<string, () => void> | null = null;
	/** A UI method was called on it: each Lynx element made for it keeps a UI of its own. */
	isHeld = false;

	constructor(tag: string) {
		super("element", tag, "");
	}

	toJSON(): never {
		throw new Error(
			"An element from bind:this can't go to the main thread: use main-thread:ref for one there.",
		);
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
	codeStyles(): StyleProperties | null {
		const values = this.codeStyleValues;
		return values === null || values.size === 0 ? null : Object.fromEntries(values);
	}

	/**
	 * Sets an inline style by its CSS name (`--x` too). It wins over `style` for that property, as a
	 * `style:` directive does, until `null` or `""` gives the property back.
	 */
	setStyleProperty(name: string, value: string | number | null): void {
		this.setStyleProperties({ [name]: value });
	}

	/** Sets inline styles, as `setStyleProperty` does each. */
	setStyleProperties(properties: StyleProperties): void {
		for (const [name, value] of Object.entries(properties)) {
			if (value === null || value === "") {
				this.codeStyleValues?.delete(name);
			} else {
				(this.codeStyleValues ??= new Map()).set(name, value);
			}
		}
		this.tree?.stylesSet(this, { ...properties });
	}

	/**
	 * Calls Lynx's UI method `method` of the element (`boundingClientRect`, `scrollTo`…) once the
	 * platform has laid out the update it came with. Rejects when the method fails.
	 */
	invoke(method: string, params: object = {}): Promise<unknown> {
		return this.ask(method, (tree) => tree.invoke(this, method, params));
	}

	/**
	 * Animates the element between `keyframes`, beside the animations it has. `options` may be the
	 * duration in milliseconds alone.
	 */
	animate(
		keyframes: readonly Keyframe[],
		options: AnimationOptions | number = {},
	): ElementAnimation {
		const tree = this.tree ?? this.waitingTree();
		if (tree === undefined) {
			throw new Error(`animate: <${this.tag}> isn't on the page.`);
		}
		return tree.animate(this, keyframes, options);
	}

	/** The value Lynx computed for one of the element's styles, after the update it came with. */
	async getComputedStyleProperty(name: string): Promise<string> {
		const value = await this.ask("getComputedStyleProperty", (tree) => {
			return tree.computedStyle(this, name);
		});
		return typeof value === "string" ? value : "";
	}

	/** The first element under this one that `selector` matches, or `null`. */
	querySelector(selector: string): Promise<ElementNode | null> {
		return this.ask("querySelector", (tree) => tree.querySelector(this, selector));
	}

	/** Every element under this one that `selector` matches. */
	querySelectorAll(selector: string): Promise<ElementNode[]> {
		return this.ask("querySelectorAll", (tree) => tree.querySelectorAll(this, selector));
	}

	private ask<Answer>(
		method: string,
		send: (tree: NonNullable<TreeNode["tree"]>) => Promise<Answer>,
	): Promise<Answer> {
		const tree = this.tree ?? this.waitingTree();
		if (tree === undefined) {
			return Promise.reject(new Error(`${method}: <${this.tag}> isn't on the page.`));
		}
		return send(tree);
	}

	/** The tree the element is in without an id yet, as the tree waits for the first frame. */
	private waitingTree(): TreeNode["tree"] {
		let top = this.parent;
		while (top !== null && top.parent !== null) {
			top = top.parent;
		}
		return top?.tree?.waits === true ? top.tree : undefined;
	}
}
