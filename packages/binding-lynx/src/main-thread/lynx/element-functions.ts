import type { EventBindType } from "../../shared/lynx/lynx.ts";

declare const engineElement: unique symbol;

/** An element of Lynx's element tree: an engine object the element functions take and return. */
export interface EngineElement {
	readonly [engineElement]: true;
}

declare const lynxStyleSheet: unique symbol;

/** A style sheet `__LoadStyleSheet` loaded from a bundle. */
export interface LynxStyleSheet {
	readonly [lynxStyleSheet]: true;
}

/**
 * The element functions, the main thread's globals. Those Lynx's docs leave out are typed from
 * their implementations (`core/runtime/lepus/bindings/renderer_functions.cc`). An optional one is
 * missing on Lynx for Web. `parentComponentUniqueID` is the unique id of the component or root
 * that creates the element. An argument only a second overload takes fails when it is `undefined`
 * rather than left out.
 */
export interface ElementFunctions {
	/** Creates the root; its styles come from the CSS fragment `cssID`. */
	__CreatePage(componentID: string, cssID: number): EngineElement;
	/**
	 * Creates a plain element of the tag `tagName`, such as `input`; the other create functions make
	 * elements of their own kinds.
	 */
	__CreateElement(
		tagName: string,
		parentComponentUniqueID: number,
		elementInfo?: ElementInfo,
	): EngineElement;
	/** Creates a `<view>` of the component `parentComponentUniqueID`. */
	__CreateView(parentComponentUniqueID: number, elementInfo?: ElementInfo): EngineElement;
	/** Creates a `<text>`, or the tag `elementInfo.tag` built as one. */
	__CreateText(parentComponentUniqueID: number, elementInfo?: BuiltInElementInfo): EngineElement;
	/** Creates the text node of a `<text>`, holding `content`. */
	__CreateRawText(content: string): EngineElement;
	/** Creates an `<image>`, or the tag `elementInfo.tag` built as one. */
	__CreateImage(parentComponentUniqueID: number, elementInfo?: BuiltInElementInfo): EngineElement;
	/** Creates a `<frame>`, which shows another Lynx page; `__CreateElement("frame")` can't. */
	__CreateFrame(parentComponentUniqueID: number, elementInfo?: ElementInfo): EngineElement;
	/** Creates a `<scroll-view>`, or the tag `elementInfo.tag` built as one. */
	__CreateScrollView(
		parentComponentUniqueID: number,
		elementInfo?: BuiltInElementInfo,
	): EngineElement;
	/** Creates a `<list>` that asks for its cells through the callbacks. */
	__CreateList(
		parentComponentUniqueID: number,
		componentAtIndex: ComponentAtIndex,
		enqueueComponent: EnqueueComponent,
		elementInfo?: BuiltInElementInfo,
		componentAtIndexes?: ComponentAtIndexes,
	): EngineElement;
	/** Creates an element with no layout box of its own; `type` 1 is common, 2 touchable. */
	__CreateWrapperElement(parentComponentUniqueID: number): EngineElement;
	__CreateWrapperElement(
		parentComponentUniqueID: number,
		elementInfo: { readonly type?: 1 | 2 },
	): EngineElement;
	/** Creates the elements of the template `templateID` in the bundle, or in `entryName`'s. */
	__ElementFromBinary?(
		templateID: string,
		parentComponentUniqueID: number,
		entryName?: string,
	): EngineElement[];
	/**
	 * Creates an instance of the template `templateKey` compiled into the bundle, or into
	 * `bundleUrl`'s, with its attribute slots and the children of its element slots.
	 */
	__CreateElementTemplate?(
		templateKey: string,
		bundleUrl?: string | null,
		attributeSlots?: readonly unknown[] | null,
		elementSlots?: readonly (readonly EngineElement[])[] | null,
		uid?: unknown,
		options?: object | null,
	): EngineElement | null;
	/** Creates an instance with the root `tag`, whose props are `attributes` and one element slot. */
	__CreateTypedElementTemplate?(
		tag: string,
		attributes: object | null | undefined,
		elementSlots: readonly (readonly EngineElement[])[] | null | undefined,
		uid: unknown,
		options?: object | null,
	): EngineElement | null;
	/** Sets the attribute slot `attrSlotIndex` of a template instance. */
	__SetAttributeOfElementTemplate?(
		templateInstance: EngineElement,
		attrSlotIndex: number,
		value: unknown,
	): void;
	/** Inserts `node` into an element slot before `referenceNode`, or last without one. */
	__InsertNodeToElementTemplate?(
		templateInstance: EngineElement,
		elementSlotIndex: number,
		node: EngineElement,
		referenceNode?: EngineElement | null,
	): void;
	/** Removes `node` from an element slot of a template instance. */
	__RemoveNodeFromElementTemplate?(
		templateInstance: EngineElement,
		elementSlotIndex: number,
		node: EngineElement,
	): void;
	/** Returns a template instance as its key, slots, options and `uid`, instances in it too. */
	__SerializeElementTemplate?(templateInstance: EngineElement): object | null;
	/** Marks `element` as a template, whose parts `__GetTemplateParts` collects. */
	__MarkTemplateElement(element: EngineElement): void;
	/** Marks `element` as the part `id` of the template around it. */
	__MarkPartElement(element: EngineElement, id: string): void;
	/** Returns the parts of the template `element` by id, not those of templates inside it. */
	__GetTemplateParts(element: EngineElement): Record<string, EngineElement> | null;
	/** Returns whether `element` is marked as a template. */
	__IsTemplateElement?(element: EngineElement): boolean;
	/** Returns whether `element` is marked as a part. */
	__IsPartElement?(element: EngineElement): boolean;
	/** Returns the root, or `null` before `__CreatePage`. */
	__GetPageElement(): EngineElement | null;
	/** Inserts `child` after the last child of `parent`; returns `child`. */
	__AppendElement(parent: EngineElement, child: EngineElement): EngineElement;
	/** Inserts `child` into `parent` before `referenceNode`, or last without one; returns `child`. */
	__InsertElementBefore(
		parent: EngineElement,
		child: EngineElement,
		referenceNode: EngineElement | null | undefined,
	): EngineElement;
	/** Removes `child` from `parent`; returns `child`. */
	__RemoveElement(parent: EngineElement, child: EngineElement): EngineElement;
	/** Puts `newChild` in the place of `oldChild`. */
	__ReplaceElement(newChild: EngineElement, oldChild: EngineElement): void;
	/** Puts `newChildren` in the place of `oldChildren` under `parent`; each may be one element. */
	__ReplaceElements(
		parent: EngineElement,
		newChildren: EngineElement | readonly EngineElement[] | null,
		oldChildren: EngineElement | readonly EngineElement[] | null,
	): void;
	/** Swaps the places of two elements, under the same parent or not. */
	__SwapElement(childA: EngineElement, childB: EngineElement): void;
	/** Returns the parent of `element`, or `null` for the root. */
	__GetParent(element: EngineElement): EngineElement | null;
	/** Returns the children of `element`, in order. */
	__GetChildren(element: EngineElement): EngineElement[];
	/** Returns the first child of `element`, or `null` without one. */
	__FirstElement(element: EngineElement): EngineElement | null;
	/** Returns the last child of `element`, or `null` without one. */
	__LastElement(element: EngineElement): EngineElement | null;
	/** Returns the sibling after `element`, or `null` after the last. */
	__NextElement(element: EngineElement): EngineElement | null;
	/** Returns whether `left` and `right` are the same element, not equal ones. */
	__ElementIsEqual(left: EngineElement, right: EngineElement): boolean;
	/** Returns the unique id Lynx gave `element`. */
	__GetElementUniqueID(element: EngineElement): number;
	/** Returns the tag of `element`, such as `"view"`. */
	__GetTag(element: EngineElement): string;
	/** Returns the first that `selector` matches of `element` and those under it, or `null`. */
	__QuerySelector(
		element: EngineElement,
		selector: string,
		options: QuerySelectorOptions,
	): EngineElement | null;
	/** Returns all that `selector` matches of `element` and those under it. */
	__QuerySelectorAll(
		element: EngineElement,
		selector: string,
		options: QuerySelectorOptions,
	): EngineElement[];
	/** Sets the `id` of `element`; `undefined` removes it. */
	__SetID(element: EngineElement, id: string | undefined): void;
	/** Returns the `id` of `element`. */
	__GetID(element: EngineElement): string;
	/** Replaces the classes of `element` with `classNames`, separated by spaces. */
	__SetClasses(element: EngineElement, classNames: string): void;
	/** Adds a class to `element`, keeping the others. */
	__AddClass(element: EngineElement, className: string): void;
	/** Returns the classes of `element`, in order. */
	__GetClasses(element: EngineElement): string[];
	/** Sets the CSS fragment `element`, or each of a list, takes its styles from. */
	__SetCSSId(element: EngineElement | readonly EngineElement[], cssID: number): void;
	__SetCSSId(
		element: EngineElement | readonly EngineElement[],
		cssID: number,
		entryName: string,
	): void;
	/** Replaces the inline styles of `element`, from CSS text or an object. */
	__SetInlineStyles(element: EngineElement, value: string | object): void;
	/**
	 * Sets one inline style, by property id (1 is `top`) or name; `null` or `undefined` removes it.
	 */
	__AddInlineStyle(
		element: EngineElement,
		id: number | string,
		value: string | null | undefined,
	): void;
	/** Returns the CSS text `__SetInlineStyles` was given for `element`, or `""` without it. */
	__GetInlineStyles?(element: EngineElement): string;
	/** Returns the resolved value of the CSS property `key` on `element`. */
	__GetComputedStyleByKey(element: EngineElement, key: string): string;
	/**
	 * Parses the CSS section `key` of the bundle `bundleName`; `null` when the bundle is missing
	 * or compiled with other CSS options than the page.
	 */
	__LoadStyleSheet?(key: string, bundleName: string): LynxStyleSheet | null;
	/** Applies `sheet` to the whole page, above every other style sheet. */
	__AdoptStyleSheet?(sheet: LynxStyleSheet): void;
	/** Sets the attribute `key` of `element`: a name, or a built-in attribute's number. */
	__SetAttribute(element: EngineElement, key: string | number, value: unknown): void;
	/** Returns the attributes of `element` by name, built-in ones by their number. */
	__GetAttributes(element: EngineElement): object;
	/** Returns the attribute `key` of `element`, or `null` without one. */
	__GetAttributeByName(element: EngineElement, key: string): unknown;
	/** Returns the names of the attributes set on `element`. */
	__GetAttributeNames(element: EngineElement): string[];
	/** Sets `data-` attributes of `element`, keeping those that `dataset` doesn't have. */
	__SetDataset(element: EngineElement, dataset: Record<string, unknown>): void;
	/** Sets one `data-` attribute of `element`, keeping the others; `undefined` removes it. */
	__AddDataset(element: EngineElement, key: string, value: unknown): void;
	/** Returns the `data-` attributes of `element`. */
	__GetDataset(element: EngineElement): Record<string, unknown>;
	/** Returns the `data-` attribute `key` of `element`, or `null` without one. */
	__GetDataByKey(element: EngineElement, key: string): unknown;
	/** Replaces the config of `element`; anything but an object is ignored. */
	__SetConfig(element: EngineElement, config: Record<string, unknown>): void;
	/** Sets the config key `type` of `element`. */
	__AddConfig(element: EngineElement, type: string, value: unknown): void;
	/** Returns the config of `element`. */
	__GetConfig(element: EngineElement): Record<string, unknown>;
	/**
	 * Binds the event `name` to `listener` as `type`: a background name, or a main-thread value to
	 * call `runWorklet` with. `""` unbinds the background's, a `null` value the main thread's, and
	 * `null` or `undefined` both.
	 */
	__AddEvent(
		element: EngineElement,
		type: EventBindType,
		name: string,
		listener: string | WorkletListener | null | undefined,
	): void;
	/** Replaces the event bindings of `element`. */
	__SetEvents(
		element: EngineElement,
		bindings: readonly {
			readonly name: string;
			readonly type: EventBindType;
			readonly function: string | ((event: unknown) => void);
		}[],
	): void;
	/** Returns the binding of the event `name` as `type`, or `null` without one. */
	__GetEvent(element: EngineElement, name: string, type: EventBindType): EventBinding | null;
	/** Returns the event bindings of `element` by event name, or `null` without any. */
	__GetEvents(element: EngineElement): Record<string, EventBinding[]> | null;
	/** Adds a main-thread `callback` for the event `name`, apart from the bindings. */
	__AddEventListener(
		target: EngineElement,
		name: string,
		callback: (event: unknown) => void,
		options: EventListenerOptions,
	): void;
	/** Removes a `callback` `__AddEventListener` added. */
	__RemoveEventListener(
		target: EngineElement,
		name: string,
		callback: (event: unknown) => void,
		options: EventListenerOptions,
	): void;
	/**
	 * Sets the gesture `id` of `element`, in place of the one it has by that id. For each of its
	 * callbacks Lynx calls `runWorklet`.
	 */
	__SetGestureDetector(
		element: EngineElement,
		id: number,
		type: number,
		gesture: GestureDescription,
		relations: GestureRelationIds,
	): void;
	/** Removes the gesture `id` of `element`. */
	__RemoveGestureDetector(element: EngineElement, id: number): void;
	/** Moves the gesture `id` of `element` to `state`. */
	__SetGestureState?(element: EngineElement, id: number, state: GestureState): void;
	/** Says whether the gesture `id` is consumed inside the view or left to what is outside it. */
	__ConsumeGesture?(
		element: EngineElement,
		id: number,
		params: { readonly inner: boolean; readonly consume: boolean },
	): void;
	/** Replaces the callbacks `list` asks for its cells through, held weakly; `null` takes one away. */
	__UpdateListCallbacks(
		list: EngineElement,
		componentAtIndex: ComponentAtIndex | null,
		enqueueComponent: EnqueueComponent | null,
		componentAtIndexes?: ComponentAtIndexes | null,
	): void;
	/** Starts or controls an animation of `element`; `args` says which. */
	__ElementAnimate(element: EngineElement, args: readonly unknown[]): void;
	/** Calls the platform UI's `method` on `target`, an element or a path of element ids. */
	__InvokeUIMethod(
		target: EngineElement | readonly number[],
		method: string,
		params: object,
		callback: (methodResult: unknown) => void,
	): void;
	/** Flushes the tree, or the subtree under `element`. */
	__FlushElementTree(element?: EngineElement, options?: FlushOptions): void;
	/** Reports an error, or an object with `message` and `stack`, into Lynx. */
	_ReportError(error: unknown): void;
	_ReportError(error: unknown, options: ReportErrorOptions): void;
}

/** A listener whose `value` Lynx calls the main thread's `runWorklet` with. */
export interface WorkletListener {
	readonly type: "worklet";
	readonly value: unknown;
}

/** What a create function reads of its `elementInfo`. */
export interface ElementInfo {
	/** An index the platform UI receives with the element. */
	readonly nodeIndex?: number;
}

/** What `__CreateText`, `__CreateImage`, `__CreateScrollView` and `__CreateList` read. */
export interface BuiltInElementInfo extends ElementInfo {
	/** A tag to create in place of the built-in one, built the same way. */
	readonly tag?: string;
}

/** An event binding, as `__GetEvent` and `__GetEvents` return it. */
export interface EventBinding {
	/** The event's name. */
	readonly name: string;
	/** How the binding hears the event. */
	readonly type: EventBindType;
	/** The background function's name, for a background binding. */
	readonly jsFunction?: string;
	/** The main-thread function, for a main-thread binding. */
	readonly lepusFunction?: unknown;
}

/** The options `__QuerySelector` and `__QuerySelectorAll` read. */
export interface QuerySelectorOptions {
	/** Matches only inside the component of `element`; `true` by default. */
	readonly onlyCurrentComponent?: boolean;
}

/** The options `__AddEventListener` and `__RemoveEventListener` read. */
export interface EventListenerOptions {
	/** Hears the event as it goes down instead of up. */
	readonly capture?: boolean;
	/** Removes the listener after its first call. */
	readonly once?: boolean;
	/** Promises the listener never cancels the event. */
	readonly passive?: boolean;
}

/** The options `_ReportError` reads. */
export interface ReportErrorOptions {
	/** The error's code; a main-thread runtime error by default. */
	readonly errorCode?: number;
	/** `"warning"` reports a warning; anything else an error. */
	readonly level?: "error" | "warning";
}

/** Makes the cell at `cellIndex` and returns its unique id. */
export type ComponentAtIndex = (
	list: EngineElement,
	listID: number,
	cellIndex: number,
	operationID: number,
	enableReuseNotification: boolean,
) => number;

/** `ComponentAtIndex` for several cells at once. */
export type ComponentAtIndexes = (
	list: EngineElement,
	listID: number,
	cellIndexes: readonly number[],
	operationIDs: readonly number[],
	enableReuseNotification: boolean,
	asyncResolve: boolean,
) => void;

/** Lets go of the cell whose unique id is `sign`. */
export type EnqueueComponent = (list: EngineElement, listID: number, sign: number) => void;

/** What `__SetGestureDetector` reads of a gesture (`core/renderer/events/gesture.cc`). */
export interface GestureDescription {
	readonly config: object;
	readonly callbacks: readonly { readonly name: string; readonly callback: unknown }[];
}

/** The gestures that another one relates to, by id. */
export interface GestureRelationIds {
	readonly waitFor: readonly number[];
	readonly simultaneous: readonly number[];
	readonly continueWith: readonly number[];
}

/** Active, failed, ended. */
export type GestureState = 1 | 2 | 3;

/** The options `__FlushElementTree` reads, less its timing keys. */
export interface FlushOptions {
	/** `false` skips layout; it runs by default. */
	readonly triggerLayout?: boolean;
	/** The list operation this flush ends, from `ComponentAtIndex`. */
	readonly operationID?: number;
	/** The unique id of the cell that operation made. */
	readonly elementID?: number;
	/** `operationID` for several cells. */
	readonly operationIDs?: readonly number[];
	/** `elementID` for several cells. */
	readonly elementIDs?: readonly number[];
	/** The list the cells belong to. */
	readonly listID?: number;
	/** Resolves a cell's styles off the thread, when `ComponentAtIndexes` was asked to. */
	readonly asyncFlush?: boolean;
	/** Marks the flush of a reload. */
	readonly reloadTemplate?: boolean;
	/** Marks the flush that shows the page's new data. */
	readonly triggerDataUpdated?: boolean;
	/** Skips the flush when the page config `enableSkipEmptyPatch` is set. */
	readonly emptyPatch?: boolean;
	/** Tells `listElement` the flushed element was reused for the item `itemKey`. */
	readonly listReuseNotification?: {
		readonly listElement: EngineElement;
		readonly itemKey: string;
	};
}
