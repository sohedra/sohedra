// What the binding gives every element in markup. Lynx's own attributes are in elements.ts.

import type { Snippet } from "svelte";
import type { ClassValue } from "svelte/elements";

import type { LynxElement } from "../background/elements/element-node.ts";
import type { Gesture } from "../shared/elements/gestures.ts";
import type { MainThreadElement, MainThreadRef } from "../shared/main-thread-function.ts";
import type { LynxMethods } from "./elements.ts";

/** What Lynx says of an element in an event on the background. */
export interface LynxEventTarget {
	/** The element's `id` attribute, `""` without one. */
	readonly id: string;
	/** Lynx's own number for the element. */
	readonly uid: number;
	/** The element's `data-*` attributes. */
	readonly dataset: Readonly<Record<string, unknown>>;
}

type AccessibilityTrait =
	| "text"
	| "image"
	| "button"
	| "link"
	| "header"
	| "search"
	| "selected"
	| "playable"
	| "keyboard"
	| "summary"
	| "disabled"
	| "updating"
	| "adjustable"
	| "tabbar"
	| "none";

/**
 * One trait, or a list without spaces: `button,selected`, `button,selected,disabled`. Only iOS reads
 * a list: Android and Harmony then give the element no role (Lynx 4.3).
 */
export type AccessibilityTraits =
	| AccessibilityTrait
	| `${AccessibilityTrait},${AccessibilityTrait}`
	| `${AccessibilityTrait},selected,disabled`;

/** What every event has; the kinds of events add their own fields. */
export interface LynxEvent<Detail = unknown> {
	/** The event's name: `tap`, `touchstart`… */
	readonly type: string;
	readonly timestamp: number;
	/** What the element sends with the event. */
	readonly detail: Detail;
	/** The innermost element the event is about. */
	readonly target: LynxElement & LynxEventTarget;
	/** The element that listens. */
	readonly currentTarget: LynxElement & LynxEventTarget;
}

/** An event as a main-thread function gets it, with the elements themselves. */
export type MainThreadEvent<Event> = Omit<Event, "currentTarget" | "target"> & {
	readonly target: MainThreadElement;
	readonly currentTarget: MainThreadElement;
	/** Keeps the event from the elements that would hear it next. */
	stopPropagation(): void;
	/** Does so, and keeps it from the element's other listeners too. */
	stopImmediatePropagation(): void;
};

/** What `invoke` takes after the method's name: its params, when it needs some. */
export type MethodArguments<Name extends keyof LynxMethods> = LynxMethods[Name] extends {
	params: object;
}
	? [params: LynxMethods[Name]["params"]]
	: [params?: LynxMethods[Name]["params"]];

export type EventHandler<Event> = ((event: Event) => unknown) | null;

/** An event's attributes besides `ontap`, which elements.ts writes out with Lynx's comment. */
type OtherSpelling<Name extends string> =
	| `on${Name}capture`
	| `oncatch${Name}`
	| `oncatch${Name}capture`
	| `onglobal${Name}`;

/** The attributes, besides `on…` itself, that listen to `Events`: an interface of names and events. */
export type OtherEventAttributes<Events> = {
	[Name in keyof Events & string as OtherSpelling<Name>]?: EventHandler<Events[Name]>;
} & {
	[
		Name in keyof Events & string as `main-thread:${OtherSpelling<Name> | `on${Name}`}`
	]?: EventHandler<MainThreadEvent<Events[Name]>>;
};

export interface BindingAttributes {
	/** The element's classes, as text, an array or an object: `class={["card", { selected }]}`. */
	class?: ClassValue;
	/** Inline styles, as text: `style="padding: 8px"`. */
	style?: string | null;
	/** Gives a ref that `mainThreadRef()` made the element, for main-thread functions. */
	"main-thread:ref"?: MainThreadRef<MainThreadElement | null> | null;
	/** The gestures the element follows, on the main thread. */
	"main-thread:gesture"?: Gesture | false | null;
	children?: Snippet;
	[data: `data-${string}`]: unknown;
	[attachment: symbol]: ((element: LynxElement) => void | (() => void)) | false | null | undefined;
}
