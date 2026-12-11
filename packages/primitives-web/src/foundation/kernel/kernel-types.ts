import type {
	WithSohedraEvent,
	REASONS,
	PlatformTypes,
	ChangeEventDetails,
	GenericEventDetails,
	TextDirection,
} from "@sohedra/primitives-core/foundation/kernel";
import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";

/** The props a `render` snippet spreads onto its element. */
export type RenderProps = HTMLAttributes<HTMLElement>;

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
 * Props shared by every part: the element's attributes (handlers get `preventSohedraHandler`),
 * `class`/`style` as values or functions of state, the `render` and `children` snippets, and
 * `bind:ref`, typed as the part's element (`RefElement`).
 */
export type SohedraComponentProps<
	Attributes,
	State,
	RefElement extends HTMLElement = HTMLElement,
> = Omit<WithSohedraEvent<Attributes>, "class" | "style" | "children"> & {
	/** CSS class applied to the element, or a function of the part's state returning one. */
	class?: ClassProp<State>;
	/** Style applied to the element, or a function of the part's state returning one. */
	style?: StyleProp<State>;
	/**
	 * Replaces the part's element. Spread `props` onto exactly one element; `state` is the part's
	 * state, and `children` renders the part's content (the `children` snippet, or the part's own
	 * content such as Field.Error's message): `<p {...props}>{@render children?.()}</p>`. An
	 * id the render snippet sets is named once it renders in the browser.
	 */
	render?: Snippet<[RenderSnippetProps<State>]> | undefined;
	/** The part's content, given the part's state. */
	children?: Snippet<[{ state: State }]> | undefined;
	/** The rendered element (`bind:ref`). */
	ref?: RefElement | null | undefined;
};

/** The `nativeButton` prop of a part that renders a `<button>`. */
export interface NativeButtonProps {
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the
	 * `render` snippet. Set to `false` if the rendered element is not a button (e.g. `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
}

/** The `nativeButton` prop of a part that renders another element, such as a `<span>`. */
export interface NonNativeButtonProps {
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the
	 * `render` snippet. Set to `true` if the rendered element is a native button.
	 * @default false
	 */
	nativeButton?: boolean | undefined;
}

/**
 * What a part's user passed, untouched: attributes, handlers, `class`, `style` and the snippets.
 * A part hands it to `Part` as `user`; a part shared by several components takes it the same way
 * from each component's own part file.
 */
export type PartUserProps<State> = {
	class?: ClassProp<State>;
	style?: StyleProp<State>;
	render?: Snippet<[RenderSnippetProps<State>]> | undefined;
	children?: Snippet<[{ state: State }]> | undefined;
	readonly [key: PropertyKey]: unknown;
};

/**
 * The options of a class-style component constructor: svelte-check infers a generic Root's or
 * Trigger's type parameters from a construct signature taking these (Svelte's own
 * `ComponentConstructorOptions` is deprecated).
 */
export interface ConstructorOptions<Props> {
	/** Where the component mounts. */
	target: Element | Document | ShadowRoot;
	/** The node the component mounts before. */
	anchor?: Element;
	/** The component's props. */
	props?: Props;
	/** The contexts the component sees. */
	context?: Map<unknown, unknown>;
	/** Whether to hydrate server HTML. */
	hydrate?: boolean;
	/** Whether transitions play on the first render. */
	intro?: boolean;
}

/** The native event per change reason on the web: the type of `eventDetails.event`. */
export type WebEvents = {
	[REASONS.none]: Event;

	[REASONS.triggerPress]: MouseEvent | PointerEvent | TouchEvent | KeyboardEvent;
	[REASONS.triggerHover]: MouseEvent;
	[REASONS.triggerFocus]: FocusEvent;

	[REASONS.outsidePress]: MouseEvent | PointerEvent | TouchEvent;
	[REASONS.itemPress]: MouseEvent | KeyboardEvent | PointerEvent;
	[REASONS.closePress]: MouseEvent | KeyboardEvent | PointerEvent;
	[REASONS.linkPress]: MouseEvent | PointerEvent;
	[REASONS.clearPress]: PointerEvent | MouseEvent | KeyboardEvent;
	[REASONS.chipRemovePress]: PointerEvent | MouseEvent | KeyboardEvent;
	[REASONS.trackPress]: PointerEvent | MouseEvent | TouchEvent;
	[REASONS.incrementPress]: PointerEvent | MouseEvent | TouchEvent;
	[REASONS.decrementPress]: PointerEvent | MouseEvent | TouchEvent;

	[REASONS.inputChange]: InputEvent | Event;
	[REASONS.inputClear]: InputEvent | FocusEvent | Event;
	[REASONS.inputBlur]: FocusEvent;
	[REASONS.inputPaste]: ClipboardEvent;
	[REASONS.inputPress]: MouseEvent | PointerEvent | TouchEvent | KeyboardEvent;

	[REASONS.focusOut]: FocusEvent | KeyboardEvent;
	[REASONS.escapeKey]: KeyboardEvent;
	[REASONS.closeWatcher]: Event;
	[REASONS.listNavigation]: KeyboardEvent;
	[REASONS.keyboard]: KeyboardEvent;

	[REASONS.pointer]: PointerEvent;
	[REASONS.drag]: PointerEvent | TouchEvent;
	[REASONS.swipe]: PointerEvent | TouchEvent;
	[REASONS.wheel]: WheelEvent;
	[REASONS.scrub]: PointerEvent;

	[REASONS.cancelOpen]: MouseEvent;
	[REASONS.siblingOpen]: Event;
	[REASONS.disabled]: Event;
	[REASONS.missing]: Event;
	[REASONS.initial]: Event;
	[REASONS.imperativeAction]: Event;

	[REASONS.formSubmit]: SubmitEvent;
	[REASONS.formReset]: Event;

	[REASONS.windowResize]: UIEvent;
};

/** The web's platform types: elements are DOM elements, events are DOM events, no extra reasons. */
export interface WebTypes extends PlatformTypes {
	element: Element;
	events: WebEvents;
	reasons: never;
}

/** Details of custom change events emitted by Sohedra components. */
export type SohedraChangeEventDetails<
	Reason extends string,
	CustomProperties extends object = {},
> = ChangeEventDetails<Reason, CustomProperties, WebTypes>;

/** Details of generic (non-cancelable) events emitted by Sohedra components. */
export type SohedraGenericEventDetails<
	Reason extends string,
	CustomProperties extends object = {},
> = GenericEventDetails<Reason, CustomProperties, WebTypes>;

export interface Traits {
	readonly webkit: boolean;
	readonly gecko: boolean;
	readonly ios: boolean;
	readonly android: boolean;
	readonly mac: boolean;
}

/**
 * Props as Sohedra merges them: string keys, plus symbol keys for attachments. `class` and
 * `style` are the two keys the merge treats on their own, so they carry their types.
 */
export type Props = Record<PropertyKey, unknown> & {
	class?: ClassValue | undefined;
	style?: string | undefined;
};

/** A props object, or a function of the props merged so far (left to right) returning new ones. */
export type PropsInput = Props | ((merged: Props) => Props) | undefined;

export type Handler = (...args: unknown[]) => unknown;

/** What `useClaimedId` reads, from the part's options function. */
export interface ClaimedIdOptions {
	/** The `id` prop. */
	readonly id: string | null | undefined;
	/**
	 * Whether the id is claimed now: an error names its control only while it shows.
	 * @default true
	 */
	readonly claimed?: boolean | undefined;
}

/** What a CSPProvider passes to `CSPSettings`. */
export interface CSPSettingsProps {
	/** The nonce for inline `<style>` and `<script>` elements. */
	readonly nonce?: string | undefined;
	/** Whether parts leave their inline `<style>` elements out. */
	readonly disableStyleElements?: boolean | undefined;
}

/** The text direction `useDirection` reads: `current` follows the nearest DirectionProvider. */
export interface DirectionValue {
	/** The reading direction of the text, `'ltr'` outside any DirectionProvider. */
	readonly current: TextDirection;
}

export type FocusableElement = HTMLElement | SVGElement;

export interface EnqueueFocusOptions {
	/** Whether focusing doesn't scroll the element into view. */
	preventScroll?: boolean | undefined;
	/** Whether to focus at once instead of on the next frame. */
	sync?: boolean | undefined;
	/** Decides, when the frame runs, whether focus should still move. */
	shouldFocus?: (() => boolean) | undefined;
	/**
	 * Whether this is a popup's initial focus: a later one replaces it, but it doesn't count as a
	 * newer request that another opening's initial focus stands down for.
	 */
	initial?: boolean | undefined;
}

/** A style placed once per document or shadow root, marked by its attribute. */
export interface PlacedStyle {
	/** The marker attribute that tells this style element apart, also on a server-rendered copy. */
	readonly attribute: string;
	/** The style's rules, which a server render also writes into the document's head. */
	readonly css: string;
}

export type StateAttributesMapping<State> = {
	[Property in keyof State]?: (value: State[Property]) => Record<string, string> | null;
};

export interface Declaration {
	readonly value: string;
	readonly priority: "" | "important";
}

export interface ClickModifiers {
	shiftKey: boolean;
	ctrlKey: boolean;
	altKey: boolean;
	metaKey: boolean;
}
