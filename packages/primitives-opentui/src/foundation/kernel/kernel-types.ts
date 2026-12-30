import type { KeyEvent, MouseEvent, Renderable } from "@opentui/core";
import type {
	MergedProps,
	PlatformTypes,
	PropsMergeInput,
	TextDirection,
	WithSohedraEvent,
} from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement, OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import type { Snippet } from "svelte";

/**
 * The terminal's types for core: the binding's elements, and OpenTUI's key and mouse events,
 * unnamed by reason (`undefined` when nothing native caused a change).
 */
export interface OpenTUITypes extends PlatformTypes {
	element: OpenTUIElement;
	events: { none: KeyEvent | MouseEvent | undefined };
	reasons: never;
}

/** The text direction `useDirection` reads: `current` follows the nearest DirectionProvider. */
export interface DirectionValue {
	/** The reading direction of the text, `'ltr'` outside any DirectionProvider. */
	readonly current: TextDirection;
}

/** The props a `render` snippet spreads onto its element. */
export type RenderProps = OpenTUIElements["box"];

/** What a part's `render` snippet receives. */
export interface RenderSnippetProps<State, Attributes = RenderProps> {
	/** The props to spread onto the rendered element. */
	props: Omit<Attributes, "children">;
	/** The part's state. */
	state: State;
	/** The part's content, if it has any. */
	children: Snippet | undefined;
}

/**
 * Props shared by every part: its box's options (handlers run before the part's own and get
 * `preventSohedraHandler`), the `render` and `children` snippets, and `bind:ref`. A terminal has no
 * CSS, so there is no `class` or `style`: a box takes its look from the state in `render`.
 */
export type SohedraComponentProps<Attributes, State> = Omit<
	WithSohedraEvent<Attributes>,
	"children"
> & {
	/**
	 * Replaces the part's box. Spread `props` onto exactly one element; `state` is the part's state,
	 * and `children` renders the part's content:
	 * `<box {...props} borderColor={state.open ? "green" : "gray"}>{@render children?.()}</box>`.
	 */
	render?: Snippet<[RenderSnippetProps<State, Attributes>]> | undefined;
	/** The part's content, given the part's state. */
	children?: Snippet<[{ state: State }]> | undefined;
	/** The rendered element (`bind:ref`). */
	ref?: OpenTUIElement | null | undefined;
};

/** What a part's user passed, untouched. A part hands it to `Part` as `user`. */
export type PartUserProps<State> = {
	/** Its props are those of whatever element the part renders. */
	render?: Snippet<[Omit<RenderSnippetProps<State>, "props"> & { props: never }]> | undefined;
	children?: Snippet<[{ state: State }]> | undefined;
	readonly [key: PropertyKey]: unknown;
};

/** Props as Sohedra merges them: string keys, plus symbol keys for attachments. */
export type Props = MergedProps;

/** One source of a merge: props, or a function of the props merged so far. */
export type PropsInput = PropsMergeInput<Props>;

/** An attachment in the terminal: Svelte's own type is for the DOM's elements. */
export type ElementAttachment = (element: OpenTUIElement) => void | (() => void);

/** An open popup as Tab sees it. */
export interface PopupTabView {
	/** The popup's box. */
	readonly container: Renderable;
	/** Whether the popup is open: Tab passes one that still closes. */
	readonly isOpen: () => boolean;
	/** Whether Tab stays inside. */
	readonly traps: () => boolean;
	/** Whether the popup is nested in the one whose box is `container`. */
	readonly isNestedIn: (container: Renderable) => boolean;
	/** The popup's trigger, whose place in the Tab order the popup has. */
	readonly trigger: () => Renderable | null;
}

/** The mouse presses of an app. */
export interface LastPress {
	/** The last mouse press that reached the app's root. */
	last: MouseEvent | null;
	/** Whether that press came after the last key. */
	isLatest: boolean;
	/** The last release of a mouse button that reached it. */
	release: MouseEvent | null;
}
