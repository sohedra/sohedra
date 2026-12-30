import type {
	NumberFormatOptions,
	NumberFormatter,
	PlatformTypes,
	PropsMergeInput,
	TextDirection,
	WithSohedraEvent,
} from "@sohedra/primitives-core/foundation/kernel";
import type {
	LynxElement,
	LynxElements,
	LynxEvent,
	LynxKeyEvent,
	LynxTouchEvent,
} from "@sohedra/svelte-lynx";
import type { Snippet } from "svelte";
import type { ClassValue } from "svelte/elements";

/** Lynx's types for core: the binding's background nodes, and its events unnamed by reason. */
export interface LynxTypes extends PlatformTypes {
	element: LynxElement;
	events: { none: unknown };
	reasons: never;
}

/** The text direction `useDirection` reads: `current` follows the nearest DirectionProvider. */
export interface DirectionValue {
	/** The reading direction of the text, `'ltr'` outside any DirectionProvider. */
	readonly current: TextDirection;
}

/** A piece of a formatted number, as `Intl.NumberFormat`'s `formatToParts` gives them. */
export type NumberPart = ReturnType<NumberFormatter["formatToParts"]>[number];

/** The options Lynx's own formatter reads, one of which core forwards without naming it. */
export type EnglishNumberOptions = NumberFormatOptions & {
	/** Whether digits are grouped by thousands, unless it is `false`. */
	readonly useGrouping?: unknown;
};

/** What `setLocale` takes. */
export interface LocaleSettings {
	/** The language of numbers, as a BCP 47 tag; a component's own `locale` wins over it. */
	readonly locale?: string | readonly string[] | undefined;
	/** Makes a number formatter, as `new Intl.NumberFormat(locales, options)` does on the web. */
	readonly numberFormat?:
		| ((
				locales: string | string[] | undefined,
				options?: Intl.NumberFormatOptions,
		  ) => NumberFormatter)
		| undefined;
}

/** A box in page coordinates. */
export interface PageRect {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/** An event as the binding hands it to one listener: a copy of its own. */
export interface SentEvent {
	readonly type: string;
	readonly timestamp: number;
	readonly target: { readonly uid?: unknown } | null;
}

/**
 * The props a `render` snippet spreads onto its element, or onto another part: a pressable part's
 * `ontap` and `oncatchtap` also take the key that pressed it.
 */
export type RenderProps = Omit<LynxElements["view"], "ontap" | "oncatchtap"> & {
	/** The part's press, the user's handler first. */
	ontap?: ((event: LynxTouchEvent | LynxKeyEvent) => unknown) | null | undefined;
	/** The user's handler for a press that ends at the part. */
	oncatchtap?: ((event: LynxTouchEvent | LynxKeyEvent) => unknown) | null | undefined;
};

/** What a part's `render` snippet receives. */
export interface RenderSnippetProps<State> {
	/** The props to spread onto the rendered element. */
	props: RenderProps;
	/** The part's state. */
	state: State;
	/** The part's content, if it has any. */
	children: Snippet | undefined;
}

/** A `class` value, or a function of the part's state returning one. */
export type ClassProp<State> =
	| ClassValue
	| ((state: State) => ClassValue | undefined)
	| null
	| undefined;

/** A `style` string, or a function of the part's state returning one. */
export type StyleProp<State> = string | ((state: State) => string | undefined) | null | undefined;

/**
 * Props shared by every part on an element: its attributes (handlers run before the part's own and
 * get `preventSohedraHandler`), `class`/`style` as values or functions of state, the `render` and
 * `children` snippets, and `bind:ref`.
 */
export type SohedraComponentProps<Attributes, State> = Omit<
	WithSohedraEvent<Attributes>,
	"class" | "style" | "children"
> & {
	/** Classes applied to the element, or a function of the part's state returning them. */
	class?: ClassProp<State>;
	/** Style applied to the element after the part's own, or a function of the part's state. */
	style?: StyleProp<State>;
	/**
	 * Replaces the part's element. Spread `props` onto exactly one element; `state` is the part's
	 * state, and `children` renders the part's content:
	 * `<image {...props} src={icon} />`, `<view {...props}>{@render children?.()}</view>`.
	 */
	render?: Snippet<[RenderSnippetProps<State>]> | undefined;
	/** The part's content, given the part's state. */
	children?: Snippet<[{ state: State }]> | undefined;
	/** The rendered element (`bind:ref`). */
	ref?: LynxElement | null | undefined;
};

/**
 * What a part's user passed, untouched: attributes, handlers, `class`, `style` and the snippets. A
 * part hands it to `Part` as `user`.
 */
export type PartUserProps<State> = {
	class?: ClassProp<State>;
	style?: StyleProp<State>;
	render?: Snippet<[RenderSnippetProps<State>]> | undefined;
	children?: Snippet<[{ state: State }]> | undefined;
	readonly [key: PropertyKey]: unknown;
};

/** An attachment on Lynx: Svelte's own type is for the DOM's elements. */
export type ElementAttachment = (element: LynxElement) => void | (() => void);

/** How a part's state maps to classes: for a key the default rule doesn't fit, its class or none. */
export type StateAttributesMapping<State> = {
	[Property in keyof State]?: (value: State[Property]) => string | null;
};

/** Props as Sohedra merges them: string keys, plus symbol keys for attachments. */
export type Props = Record<PropertyKey, unknown> & {
	class?: ClassValue | undefined;
	style?: string | undefined;
};

/** One source of a merge: props, or a function of the props merged so far. */
export type PropsInput = PropsMergeInput<Props>;

/** The props `useFocusRecord` puts on a focusable part's element. */
export interface FocusRecordProps {
	/** Records that focus moved to the element. */
	readonly onfocus: (event: LynxEvent) => void;
	/** Records that focus left the element, for a place Lynx doesn't say. */
	readonly onblur: () => void;
}

/** What Lynx reported of the page. */
export interface PageFacts {
	/** The page's scrolling root, once Lynx reported it. */
	element: LynxElement | null;
	width: number;
	height: number;
	/** How many times it has scrolled. */
	scrolls: number;
}
