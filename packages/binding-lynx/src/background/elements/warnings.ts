import type { LynxEvent } from "../../shared/elements/events.ts";
import { isInput } from "../../shared/elements/tags.ts";
import type { ElementNode } from "./element-node.ts";
import type { TreeNode } from "./tree-node.ts";

/**
 * A scroll view draws every element in it in the first frame: on a mid-range Android phone, about
 * 4.5 ms and 0.4 MB a row of a picture and four texts, a second at 200 rows.
 */
const SCROLL_VIEW_ELEMENTS = 200;

/** `Warnings`, or `null` in production, whose build then leaves its code out. */
export type WarningsClass = typeof Warnings | null;

/** Tells of what an app writes that Lynx takes without a word and doesn't show or run. */
export class Warnings {
	private readonly warn: (text: string) => void;
	private readonly report: (error: Error) => void;
	private readonly crowded = new WeakSet<TreeNode>();
	private readonly keyless = new WeakSet<TreeNode>();
	private toldOfReuse = false;

	constructor(warn: (text: string) => void, report: (error: Error) => void) {
		this.warn = warn;
		this.report = report;
	}

	/** `text` is outside a text element: blank text is Svelte's, the rest a mistake. */
	misplacedText({ text }: TreeNode, parent: TreeNode): void {
		if (text.trim() === "") return;
		const advice = isInput(parent.tag) ? "give it as the value" : "put it in a <text>";
		this.warn(`The text ${JSON.stringify(text)} in <${parent.tag}> doesn't show: ${advice}.`);
	}

	/** A list shows only its rows. */
	notARow({ tag }: ElementNode): void {
		this.warn(`<${tag}> in a <list> doesn't show: put it in a <list-item>.`);
	}

	/** Reports once for a list that it has a row without a key, which Lynx leaves out without a word. */
	rowWithoutKey(row: ElementNode, list: TreeNode): void {
		if (this.keyless.has(list)) return;
		this.keyless.add(list);
		let position = 1;
		for (let before = row.previousSibling; before !== null; before = before.previousSibling) {
			if (before.kind === "element") {
				position++;
			}
		}
		this.report(
			new Error(
				`<list-item> ${position} of a <list> doesn't show: it has no item-key. Give each one of its own, such as item-key={item.id}.`,
			),
		);
	}

	/** Warns once that rows don't share elements, which Lynx's `reuse-identifier` sorts them for. */
	reuseIdentifier(): void {
		if (this.toldOfReuse) return;
		this.toldOfReuse = true;
		this.warn("reuse-identifier does nothing: a row's elements never go to another row.");
	}

	/** `bindtap={f}`: a function on Lynx's name for an event reaches nothing. */
	lynxSpelling({ tag }: ElementNode, attribute: string): void {
		const event = eventAttribute(attribute);
		if (event !== null) {
			this.warn(`<${tag} ${attribute}> hears nothing: write ${event}.`);
		}
	}

	/** `main-thread:bindtap={f}`: Lynx's own spelling, or no event at all. */
	unknownMainThreadName({ tag }: ElementNode, attribute: string): void {
		const event = eventAttribute(attribute.replace(/^main-thread:(?:on)?/, "")) ?? "ontap";
		this.report(
			new Error(`<${tag} ${attribute}> does nothing: write an event, as main-thread:${event}.`),
		);
	}

	/** `main-thread:ref={f}`: only `mainThreadRef` makes one. */
	notARef({ tag }: ElementNode, attribute: string): void {
		this.report(new Error(`<${tag} ${attribute}> takes only a ref that mainThreadRef() made.`));
	}

	/** `main-thread:gesture={f}`: takes a gesture, or a composition of some. */
	notAGesture({ tag }: ElementNode, attribute: string): void {
		this.report(
			new Error(`<${tag} ${attribute}> takes only a gesture, as new PanGesture({ onUpdate }).`),
		);
	}

	/** A function of the background's on a `main-thread:` attribute never runs. */
	notForMainThread({ tag }: ElementNode, attribute: string): void {
		this.report(
			new Error(
				`<${tag} ${attribute}>: the function runs on the background. Start its body with "main thread".`,
			),
		);
	}

	/** `onbindtap={f}`: no event of Lynx's starts with `bind`. */
	bindPrefix({ tag }: ElementNode, event: LynxEvent): void {
		const name = /^bind(.+)$/.exec(event.name)?.[1];
		if (name === undefined) return;
		const meant = attributeOf({ ...event, name });
		this.warn(`<${tag} ${attributeOf(event)}> hears nothing: write ${meant}.`);
	}

	/** Warns once for a scroll view that holds too many elements directly; `<list>` makes them on demand. */
	crowdedScrollView(scrollView: TreeNode): void {
		if (scrollView.tag !== "scroll-view" || this.crowded.has(scrollView)) return;
		let elements = 0;
		for (let child = scrollView.firstChild; child !== null; child = child.nextSibling) {
			if (child.kind === "element") {
				elements++;
			}
			if (elements > SCROLL_VIEW_ELEMENTS) {
				this.crowded.add(scrollView);
				this.warn(
					`A <scroll-view> draws all its elements at once and has over ${SCROLL_VIEW_ELEMENTS}: use a <list>.`,
				);
				return;
			}
		}
	}
}

/** The attribute an app writes to listen to `event`: `ontap`. */
function attributeOf({ bindType, name }: LynxEvent): string {
	switch (bindType) {
		case "bindEvent":
			return `on${name}`;
		case "catchEvent":
			return `oncatch${name}`;
		case "capture-bind":
			return `on${name}capture`;
		case "capture-catch":
			return `oncatch${name}capture`;
		case "global-bindEvent":
			return `onglobal${name}`;
	}
}

/** The attribute to write for one in Lynx's own spelling (`bindtap`), or `null` for any other. */
function eventAttribute(attribute: string): string | null {
	const match = /^(capture-|global-)?(bind|catch):?(.+)$/.exec(attribute);
	if (match === null) return null;
	const [, phase, kind, name = ""] = match;
	const event = `${kind === "catch" ? "catch" : ""}${name.toLowerCase()}`;
	if (phase === "global-") return `onglobal${event}`;
	return phase === "capture-" ? `on${event}capture` : `on${event}`;
}
