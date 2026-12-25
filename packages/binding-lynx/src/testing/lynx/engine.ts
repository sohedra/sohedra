import type { PageElementsLynx } from "../../main-thread/elements/element-stores.ts";
import type {
	BuiltInElementInfo,
	ComponentAtIndex,
	ComponentAtIndexes,
	EnqueueComponent,
	FlushOptions,
	GestureDescription,
	GestureRelationIds,
	EngineElement,
	WorkletListener,
} from "../../main-thread/lynx/element-functions.ts";
import type { RunWorklet } from "../../main-thread/lynx/lynx.ts";
import type { LynxTiming } from "../../shared/elements/keyframes.ts";
import type { EventBindType } from "../../shared/lynx/lynx.ts";
import { TestList } from "./list.ts";
import { selectAll, selectFirst } from "./selectors.ts";

/** The element functions the test engine has. */
export type TestEngineLynx = PageElementsLynx;

/** An element of the test engine's tree. */
export interface TestElement {
	readonly tag: string;
	readonly uid: number;
	/** The unique id of the component it was made in. */
	readonly madeIn: number;
	parent: TestElement | undefined;
	readonly children: TestElement[];
	/** Set by `__SetClasses`, `__SetID` and `__SetInlineStyles`, which Lynx keeps apart from attributes. */
	classes: string;
	id: string | undefined;
	styles: string | object;
	/** Set by `__AddInlineStyle` on top of `styles`, until `__SetInlineStyles` clears them. */
	readonly addedStyles: Map<string, string>;
	/** The custom properties the inline style gives the element and its children. */
	customProperties: Record<string, string>;
	readonly attributes: Map<string, unknown>;
	dataset: Record<string, unknown>;
	/** What `__AddEvent` bound, in order. */
	readonly listeners: TestListener[];
	/** What `__SetGestureDetector` set, by id. */
	readonly gestures: Map<number, TestGesture>;
	/** What Lynx does with a `<list>`'s rows. */
	list: TestList | undefined;
	/** What an `<input>` or `<textarea>` has on screen, from its first flush. */
	field: TestField | undefined;
	/** The animations that hold it, by name: those running, and those whose last keyframe stays. */
	readonly animations: Map<string, TestAnimation>;
}

export interface TestAnimation {
	state: "running" | "paused" | "ended";
	readonly keyframes: unknown;
	readonly timing: LynxTiming;
}

/** A field as the user sees it. */
export interface TestField {
	text: string;
	/** Where the selection starts and ends; `null` without focus. */
	caret: [start: number, end: number] | null;
}

export interface TestGesture extends GestureDescription {
	readonly type: number;
	readonly relations: GestureRelationIds;
}

/** Tags with an element kind of their own in the engine (`element_property.cc`), and `frame`. */
const OWN_KIND =
	/^(?:view|frame|list|(?:x-)?(?:inline-)?text|(?:inline-)?image|(?:x-)?(?:nested-)?scroll-view(?:-origin)?)$/;

/** A listener of an element: the background's by name, or the main thread's. */
export interface TestListener {
	readonly event: string;
	readonly type: EventBindType;
	readonly handlerName?: string;
	readonly worklet?: unknown;
}

/** An event on its way to the background. */
export interface SentEvent {
	readonly handlerName: string;
	readonly data: unknown;
}

/**
 * Lynx's element functions on a tree of plain objects. Where the engine logs a misuse and goes on
 * (`core/renderer/dom/fiber/fiber_element.cc:1549-1569`), this throws, so a test sees it.
 */
export class TestEngine implements TestEngineLynx {
	readonly page: EngineElement;
	/** The fields that Android refuses a `setValue` on: those `readonly` at the last flush. */
	readonly lockedFields: Set<TestElement> = new Set<TestElement>();
	/** How many elements were made, the page's root not counted. */
	made = 0;
	/** How many rows a list made from now has on screen until it is scrolled. */
	rowsOnScreen: number = Infinity;
	/** Lynx's code for a UI method by name, when it isn't 0: a test makes one fail. */
	readonly codes: Map<string, number> = new Map();
	/** What a UI method gives; without it, the call itself. */
	answer: ((element: TestElement, method: string, params: object) => unknown) | undefined;
	/** The UI methods called, in order. */
	readonly invoked: {
		readonly element: TestElement;
		readonly method: string;
		readonly params: object;
	}[] = [];
	/** The global the main thread's page sets for Lynx to run its functions with. */
	runWorklet: RunWorklet | undefined;
	/** What gestures' functions asked of Lynx: for which element and gesture, then what. */
	readonly asked: [element: string, id: number, what: unknown][] = [];
	/** The events of fields and animations on their way to the background. */
	readonly ownEvents: SentEvent[] = [];
	/** The animations started and controlled, in order. */
	readonly animated: string[] = [];
	private readonly callCounts = new Map<string, number>();
	private nextUid = 1;

	constructor() {
		this.page = this.make("page", 0);
	}

	/** The page's elements as markup: attributes in the order set, a raw text as its text. */
	markup(): string {
		return testElement(this.page)
			.children.map((child) => markupOf(child))
			.join("");
	}

	/** The first element on the page, in tree order, that `matches`. */
	find(matches: (element: TestElement) => boolean): TestElement | undefined {
		const queue = [...testElement(this.page).children];
		for (const element of queue) {
			if (matches(element)) return element;
			queue.push(...element.children);
		}
		return undefined;
	}

	/** How many times the element function `name` was called. */
	calls(name: keyof TestEngineLynx): number {
		return this.callCounts.get(name) ?? 0;
	}

	/** The test engine's view of `element`. */
	inspect(element: EngineElement): TestElement {
		return testElement(element);
	}

	/** The engine makes a plain element of any tag, without what the tag's own kind does. */
	__CreateElement(tag: string, parentComponentUniqueID: number): EngineElement {
		if (OWN_KIND.test(tag)) throw new Error(`<${tag}> has a create function of its own`);
		return this.create(tag, parentComponentUniqueID);
	}

	__CreateView(parentComponentUniqueID: number): EngineElement {
		return this.create("view", parentComponentUniqueID);
	}

	__CreateText(parentComponentUniqueID: number, elementInfo?: BuiltInElementInfo): EngineElement {
		return this.create(elementInfo?.tag ?? "text", parentComponentUniqueID);
	}

	__CreateImage(parentComponentUniqueID: number, elementInfo?: BuiltInElementInfo): EngineElement {
		return this.create(elementInfo?.tag ?? "image", parentComponentUniqueID);
	}

	__CreateScrollView(
		parentComponentUniqueID: number,
		elementInfo?: BuiltInElementInfo,
	): EngineElement {
		return this.create(elementInfo?.tag ?? "scroll-view", parentComponentUniqueID);
	}

	__CreateFrame(parentComponentUniqueID: number): EngineElement {
		return this.create("frame", parentComponentUniqueID);
	}

	__CreateList(
		parentComponentUniqueID: number,
		one: ComponentAtIndex,
		takeBack: EnqueueComponent,
		_elementInfo?: BuiltInElementInfo,
		several?: ComponentAtIndexes,
	): EngineElement {
		const element = this.create("list", parentComponentUniqueID);
		const list = testElement(element);
		list.list = new TestList(list, { one, takeBack, several }, this.rowsOnScreen);
		return element;
	}

	__UpdateListCallbacks(
		element: EngineElement,
		one: ComponentAtIndex | null,
		takeBack: EnqueueComponent | null,
		several?: ComponentAtIndexes | null,
	): void {
		const { list } = testElement(element);
		if (list !== undefined) {
			list.callbacks = { one, takeBack, several };
		}
	}

	/** Lays out the lists under `root`; the flush of a row's operation ends it first. */
	__FlushElementTree(root: EngineElement = this.page, options: FlushOptions = {}): void {
		const from = testElement(root);
		if (options.asyncFlush === true) return;
		if (options.operationID !== undefined) {
			from.parent?.list?.finish(options);
		}
		if (options.operationIDs !== undefined) {
			from.list?.finish(options);
			return;
		}
		const visit = (element: TestElement): void => {
			element.list?.layOut();
			if (element.tag === "input" || element.tag === "textarea") {
				// Lynx reads the attribute until the field is first on screen.
				const text = element.attributes.get("default-value");
				element.field ??= { text: typeof text === "string" ? text : "", caret: null };
				if (element.attributes.get("readonly") === true) {
					this.lockedFields.add(element);
				} else {
					this.lockedFields.delete(element);
				}
			}
			for (const child of shownChildren(element)) {
				visit(child);
			}
		};
		visit(from);
	}

	/** Counts as `__CreateElement`, whichever function made it. */
	private create(tag: string, parentComponentUniqueID: number): EngineElement {
		this.called("__CreateElement");
		this.made++;
		return this.make(tag, parentComponentUniqueID);
	}

	__CreateRawText(content: string): EngineElement {
		this.called("__CreateRawText");
		this.made++;
		const element = this.make("raw-text", 0);
		testElement(element).attributes.set("text", content);
		return element;
	}

	__GetElementUniqueID(element: EngineElement): number {
		return testElement(element).uid;
	}

	__AppendElement(parent: EngineElement, child: EngineElement): EngineElement {
		return this.__InsertElementBefore(parent, child, null);
	}

	__InsertElementBefore(
		parent: EngineElement,
		child: EngineElement,
		referenceNode: EngineElement | null | undefined,
	): EngineElement {
		this.called("__InsertElementBefore");
		const into = testElement(parent);
		const node = testElement(child);
		if (node.parent !== undefined) {
			throw new Error(`<${node.tag}> is inserted while it has a parent`);
		}
		const index =
			referenceNode == null
				? into.children.length
				: into.children.indexOf(testElement(referenceNode));
		if (index === -1) throw new Error(`<${into.tag}> doesn't hold the reference node`);
		into.children.splice(index, 0, node);
		node.parent = into;
		return child;
	}

	__RemoveElement(parent: EngineElement, child: EngineElement): EngineElement {
		this.called("__RemoveElement");
		const from = testElement(parent);
		const node = testElement(child);
		const index = from.children.indexOf(node);
		if (index === -1) throw new Error(`<${from.tag}> doesn't hold <${node.tag}>`);
		from.children.splice(index, 1);
		node.parent = undefined;
		return child;
	}

	__SetAttribute(element: EngineElement, key: string | number, value: unknown): void {
		this.called("__SetAttribute");
		const { list } = testElement(element);
		if (key === "update-list-info" && list !== undefined) {
			list.tell(value);
			return;
		}
		if (value === null) {
			testElement(element).attributes.delete(String(key));
		} else {
			testElement(element).attributes.set(String(key), value);
		}
	}

	__GetAttributeByName(element: EngineElement, key: string): unknown {
		return testElement(element).attributes.get(key);
	}

	__GetAttributeNames(element: EngineElement): string[] {
		return [...testElement(element).attributes.keys()];
	}

	__SetClasses(element: EngineElement, classNames: string): void {
		this.called("__SetClasses");
		testElement(element).classes = classNames;
	}

	__SetID(element: EngineElement, id: string | undefined): void {
		this.called("__SetID");
		testElement(element).id = id;
	}

	/**
	 * Replaces the inline style. Lynx reads text at the flush and never an empty one, so `""` keeps
	 * the custom properties (`fiber_element.cc:1300-1308`); an object replaces them at once.
	 */
	__SetInlineStyles(element: EngineElement, value: string | object): void {
		this.called("__SetInlineStyles");
		const target = testElement(element);
		target.styles = value;
		target.addedStyles.clear();
		if (value === "") return;
		const declarations = typeof value === "string" ? parseStyle(value) : Object.entries(value);
		target.customProperties = Object.fromEntries(
			declarations
				.filter(([name]) => name.startsWith("--"))
				.map(([name, each]) => [name, String(each)]),
		);
	}

	/** Lynx finds the property by name, which a custom property has none of (`renderer_functions.cc:4524`). */
	__AddInlineStyle(
		element: EngineElement,
		name: number | string,
		value: string | null | undefined,
	): void {
		this.called("__AddInlineStyle");
		const { addedStyles } = testElement(element);
		if (typeof name !== "string" || name.startsWith("--")) return;
		if (value == null) {
			addedStyles.delete(name);
		} else {
			addedStyles.set(name, value);
		}
	}

	/**
	 * Lynx keeps one listener for each event, bind type and thread when the bundle turns
	 * `enableEventHandleRefactor` on. Nothing takes away those of both threads (`Element::FiberAddEvent`).
	 */
	__AddEvent(element: EngineElement, type: EventBindType, name: string, bound: unknown): void {
		this.called("__AddEvent");
		const { listeners } = testElement(element);
		const isMainThreads = typeof bound === "object" && bound !== null;
		const taken = listeners.filter((each) => {
			const isOfThread = bound === null || (each.handlerName === undefined) === isMainThreads;
			return each.event === name && each.type === type && isOfThread;
		});
		for (const each of taken) {
			listeners.splice(listeners.indexOf(each), 1);
		}
		if (typeof bound === "string" && bound !== "") {
			listeners.push({ event: name, type, handlerName: bound });
		} else if (isMainThreads) {
			// Boundary: the page binds only strings and `WorkletListener`s.
			const { value } = bound as WorkletListener;
			if (value !== null) {
				listeners.push({ event: name, type, worklet: value });
			}
		}
	}

	/**
	 * Sends a touch event on `target` to the listeners it reaches, as Lynx does
	 * (`EventDispatcher::Dispatch`): global ones, then capture ones from the page down, the target's,
	 * and the rest up to the page. Those of the main thread run; those of the background are returned.
	 * An event that isn't a touch reaches only the target's, and has no capture.
	 */
	deliver(
		target: TestElement,
		name: string,
		detail: object,
		{ isTouch = true, fields = {} }: { isTouch?: boolean; fields?: object } = {},
	): SentEvent[] {
		const sent: SentEvent[] = [];
		let stops = 0;
		/** Runs the element's listeners of `types`; whether the event ends there. */
		const dispatch = (element: TestElement, types: readonly EventBindType[]): boolean => {
			const reached = element.listeners.filter((each) => {
				return each.event === name && types.includes(each.type);
			});
			const inOrder = [
				...reached.filter(({ type }) => type.startsWith("capture")),
				...reached.filter(({ type }) => !type.startsWith("capture")),
			];
			let isCaught = false;
			for (const { type, handlerName, worklet } of inOrder) {
				isCaught ||= type === "catchEvent" || type === "capture-catch";
				const isForMainThread = handlerName === undefined;
				const data = {
					...fields,
					type: name,
					target: targetOf(target, isForMainThread),
					currentTarget: targetOf(element, isForMainThread),
					detail,
					// Lynx gives an animation's event both.
					params: detail,
				};
				if (handlerName === undefined) {
					const answer = this.runWorklet?.(worklet, [data], { source: 1 });
					stops |= answer?.eventReturnResult ?? 0;
				} else {
					sent.push({ handlerName, data });
				}
				if ((stops & 2) !== 0) break;
			}
			return isCaught || stops !== 0;
		};
		const visit = (element: TestElement): void => {
			dispatch(element, ["global-bindEvent"]);
			for (const child of element.children) {
				visit(child);
			}
		};
		visit(testElement(this.page));
		if (!isTouch) {
			dispatch(target, ["bindEvent", "catchEvent"]);
			return sent;
		}
		const around: TestElement[] = [];
		for (let each = target.parent; each; each = each.parent) {
			around.push(each);
		}
		const capture = ["capture-bind", "capture-catch"] as const;
		const bubble = ["bindEvent", "catchEvent"] as const;
		const isEnded =
			[...around].reverse().some((each) => dispatch(each, capture)) ||
			dispatch(target, [...capture, ...bubble]);
		if (!isEnded) {
			around.some((each) => dispatch(each, bubble));
		}
		return sent;
	}

	__SetGestureDetector(
		element: EngineElement,
		id: number,
		type: number,
		gesture: GestureDescription,
		relations: GestureRelationIds,
	): void {
		this.called("__SetGestureDetector");
		testElement(element).gestures.set(id, { ...gesture, type, relations });
	}

	__RemoveGestureDetector(element: EngineElement, id: number): void {
		this.called("__RemoveGestureDetector");
		testElement(element).gestures.delete(id);
	}

	/**
	 * Runs the function `name` of the element's gesture of the kind `type`, as Lynx does
	 * (`TouchEventHandler::HandleGestureEvent`). Whether it has one.
	 */
	gesture(element: TestElement, type: number, name: string, params: object = {}): boolean {
		const found = [...element.gestures.values()].find((each) => each.type === type);
		const heard = found?.callbacks.find((each) => each.name === name);
		if (heard === undefined) return false;
		const target = targetOf(element, true);
		const event = { type: name, timestamp: 1, target, currentTarget: target, params };
		const manager = {
			__SetGestureState: (of: EngineElement, id: number, state: number): void => {
				this.asked.push([testElement(of).id ?? "", id, state]);
			},
			__ConsumeGesture: (of: EngineElement, id: number, what: object): void => {
				this.asked.push([testElement(of).id ?? "", id, what]);
			},
		};
		this.runWorklet?.(heard.callback, [event, manager], { source: 2 });
		return true;
	}

	__AddDataset(element: EngineElement, key: string, value: unknown): void {
		this.called("__AddDataset");
		const { dataset } = testElement(element);
		if (value === undefined) {
			Reflect.deleteProperty(dataset, key);
		} else {
			dataset[key] = value;
		}
	}

	/**
	 * Answers later, as the UI thread does: `{ method, params }` as the data, or code 6 for a `<view>`
	 * with no attribute and no style, which Lynx lays out without a UI.
	 */
	__InvokeUIMethod(
		target: EngineElement | readonly number[],
		method: string,
		params: object,
		callback: (methodResult: unknown) => void,
	): void {
		this.called("__InvokeUIMethod");
		// Boundary: the element tree calls with an element, never a path of ids.
		const element = testElement(target as EngineElement);
		this.invoked.push({ element, method, params });
		const data = this.answer?.(element, method, params);
		if (element.tag === "input" || element.tag === "textarea") {
			const isLocked = this.lockedFields.has(element);
			queueMicrotask(() => {
				callback({ code: this.onField(element, method, params, isLocked), data });
			});
			return;
		}
		const layoutOnly =
			element.tag === "view" && element.attributes.size === 0 && styleText(element) === "";
		const code = layoutOnly ? 6 : (this.codes.get(method) ?? 0);
		const given = this.answer === undefined ? { method, params } : data;
		queueMicrotask(() => callback(code === 0 ? { code, data: given } : { code }));
	}

	/** The user leaves `text` in the field, with the caret at `caret` or after it. */
	type(element: TestElement, text: string, caret: number = text.length): void {
		element.field = { text, caret: [caret, caret] };
		this.sendInput(element);
	}

	/** Android's `setValue` and `setSelectionRange` on the UI thread (`LynxUIBaseInput.kt`). */
	private onField(element: TestElement, method: string, params: object, isLocked: boolean): number {
		const { field } = element;
		if (field === undefined) return 6;
		if (method === "setValue" && "value" in params) {
			const limit = Number(element.attributes.get("maxlength") ?? Infinity);
			if (!isLocked) {
				field.text = String(params.value).slice(0, limit);
				field.caret &&= [field.text.length, field.text.length];
			}
			this.sendInput(element);
		}
		if (method === "setSelectionRange") {
			const { selectionStart, selectionEnd } = params as Record<string, number>;
			if (selectionStart! > field.text.length || selectionEnd! > field.text.length) return 4;
			field.caret = [selectionStart!, selectionEnd!];
		}
		return 0;
	}

	private sendInput(element: TestElement): void {
		const { text = "", caret = null } = element.field ?? {};
		const [selectionStart, selectionEnd] = caret ?? [-1, -1];
		const detail = { value: text, selectionStart, selectionEnd };
		this.ownEvents.push(...this.deliver(element, "input", detail));
	}

	/** The frame never comes here: a test that needs frames runs a page, which has its own. */
	requestAnimationFrame(): number {
		this.called("requestAnimationFrame");
		return 0;
	}

	/**
	 * Lynx's animations, as seen on an Android phone: the start of a name that runs changes its timing,
	 * so with a duration of 1 it ends at once, and is ignored when nothing differs. The end of a paused
	 * one sends no event.
	 */
	__ElementAnimate(element: EngineElement, args: readonly unknown[]): void {
		this.called("__ElementAnimate");
		const target = testElement(element);
		// Boundary: the binding writes the arguments for Lynx.
		const [operation, name, keyframes, timing] = args as [number, string, unknown, LynxTiming];
		const animation = target.animations.get(name);
		this.animated.push(`${["start", "play", "pause"][operation] ?? operation} ${name}`);
		if (operation === 0) {
			const isSame = JSON.stringify(animation?.timing) === JSON.stringify(timing);
			if (animation?.state === "running" && isSame) return;
			target.animations.set(name, { state: "running", keyframes, timing });
			if (timing.duration <= 1) {
				const isSilent = animation?.state === "paused";
				queueMicrotask(() => this.endAnimation(target, name, "animationend", isSilent));
			}
		} else if (animation !== undefined) {
			animation.state = operation === 2 ? "paused" : "running";
		}
	}

	/** An animation of `element` comes to its end, or Lynx cancels it. */
	endAnimation(
		element: TestElement,
		name: string,
		type: string = "animationend",
		isSilent: boolean = false,
	): void {
		const animation = element.animations.get(name);
		if (animation?.state !== "running") return;
		if (type === "animationend" && /forwards|both/.test(animation.timing.fill)) {
			animation.state = "ended";
		} else {
			element.animations.delete(name);
		}
		if (isSilent) return;
		const detail = {
			new_animator: true,
			animation_type: "keyframe-animation",
			animation_name: name,
		};
		this.ownEvents.push(...this.deliver(element, type, detail));
	}

	/** Reads the inline style, where the last of a property wins: the test engine has no style sheet. */
	__GetComputedStyleByKey(element: EngineElement, key: string): string {
		this.called("__GetComputedStyleByKey");
		const found = parseStyle(styleText(testElement(element))).findLast(([name]) => name === key);
		return found?.[1] ?? "";
	}

	__QuerySelector(element: EngineElement, selector: string): EngineElement | null {
		this.called("__QuerySelector");
		const found = selectFirst(testElement(element), selector);
		return found === undefined ? null : engineElement(found);
	}

	__QuerySelectorAll(element: EngineElement, selector: string): EngineElement[] {
		this.called("__QuerySelectorAll");
		return selectAll(testElement(element), selector).map((found) => engineElement(found));
	}

	private called(name: keyof TestEngineLynx): void {
		this.callCounts.set(name, this.calls(name) + 1);
	}

	private make(tag: string, madeIn: number): EngineElement {
		const element: TestElement = {
			tag,
			uid: this.nextUid++,
			madeIn,
			parent: undefined,
			children: [],
			classes: "",
			id: undefined,
			styles: "",
			addedStyles: new Map(),
			customProperties: {},
			attributes: new Map(),
			dataset: {},
			listeners: [],
			gestures: new Map(),
			list: undefined,
			field: undefined,
			animations: new Map(),
		};
		return engineElement(element);
	}
}

/** An event's element; the main thread also gets the element itself. */
function targetOf(element: TestElement, isForMainThread: boolean): object {
	const { id = "", uid, dataset } = element;
	return isForMainThread
		? { id, uid, dataset, elementRefptr: engineElement(element) }
		: { id, uid, dataset };
}

function testElement(element: EngineElement): TestElement {
	// Boundary: every element a tree gets was made by the test engine.
	return element as unknown as TestElement;
}

function engineElement(element: TestElement): EngineElement {
	// Boundary: the test engine's elements stand in for Lynx's.
	return element as unknown as EngineElement;
}

/** An element's children; a list's are its rows on screen. */
export function shownChildren(element: TestElement): readonly TestElement[] {
	return element.list?.shown ?? element.children;
}

function markupOf(element: TestElement): string {
	if (element.tag === "raw-text") return String(element.attributes.get("text"));
	const own: [string, unknown][] = [
		["class", element.classes === "" ? undefined : element.classes],
		["id", element.id],
		["style", styleText(element) === "" ? undefined : styleText(element)],
	];
	const attributes = [
		...own.filter(([, value]) => value !== undefined),
		...element.attributes,
		...Object.entries(element.dataset).map(([key, value]) => [`data-${key}`, value]),
	].map(([name, value]) => ` ${String(name)}=${valueText(value)}`);
	const children = shownChildren(element)
		.map((child) => markupOf(child))
		.join("");
	return `<${element.tag}${attributes.join("")}>${children}</${element.tag}>`;
}

/** The inline style as text: `styles`, then what `__AddInlineStyle` set on top. */
function styleText(element: TestElement): string {
	const { styles, addedStyles } = element;
	const base =
		typeof styles === "string"
			? styles
			: Object.entries(styles)
					.map(([name, value]) => `${name}: ${String(value)};`)
					.join(" ");
	const added = [...addedStyles].map(([name, value]) => `${name}: ${value};`);
	return [base, ...added].filter((part) => part !== "").join(" ");
}

/** CSS declarations as name and value, in order. */
function parseStyle(text: string): [string, string][] {
	return text
		.split(";")
		.map((declaration) => declaration.split(":").map((part) => part.trim()))
		.filter(([name]) => name !== undefined && name !== "")
		.map(([name = "", ...value]) => [name, value.join(":")]);
}

/** A string in quotes; any other value as JSON, as the engine keeps it. */
function valueText(value: unknown): string {
	return typeof value === "string" ? `"${value}"` : JSON.stringify(value);
}
