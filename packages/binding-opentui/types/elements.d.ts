// `@sohedra/svelte-opentui/elements`: OpenTUI's elements as components see them. What each element takes
// is OpenTUI's own option type for its renderable, with the events the binding adds; this file
// holds the binding's part and the namespace the Svelte language tools read with
//
//   "svelteOptions": { "namespace": "svelteOpenTUI" }
//
// in tsconfig.json. Without it, they read Svelte's HTML elements, where `<text>`, `<input>`,
// `<select>`, `<a>` and `<b>` are something else.

import type {
	ASCIIFontOptions,
	ASCIIFontRenderable,
	BoxOptions,
	BoxRenderable,
	CodeOptions,
	CodeRenderable,
	DiffRenderable,
	DiffRenderableOptions,
	InputRenderable,
	InputRenderableOptions,
	LineNumberOptions,
	LineNumberRenderable,
	MarkdownOptions,
	MarkdownRenderable,
	ScrollBoxOptions,
	ScrollBoxRenderable,
	SelectOption,
	SelectRenderable,
	SelectRenderableOptions,
	TabSelectOption,
	TabSelectRenderable,
	TabSelectRenderableOptions,
	TextareaOptions,
	TextareaRenderable,
	TextNodeOptions,
	TextNodeRenderable,
	TextOptions,
	TextRenderable,
} from "@opentui/core";
import type { Snippet } from "svelte";

/** The OpenTUI object of each element, once it is attached. */
export interface OpenTUIRenderables {
	box: BoxRenderable;
	scrollbox: ScrollBoxRenderable;
	text: TextRenderable;
	input: InputRenderable;
	textarea: TextareaRenderable;
	select: SelectRenderable;
	"tab-select": TabSelectRenderable;
	"ascii-font": ASCIIFontRenderable;
	code: CodeRenderable;
	markdown: MarkdownRenderable;
	diff: DiffRenderable;
	"line-number": LineNumberRenderable;
	span: TextNodeRenderable;
	b: TextNodeRenderable;
	i: TextNodeRenderable;
	u: TextNodeRenderable;
	a: TextNodeRenderable;
	br: TextNodeRenderable;
}

/** The element an attachment gets: `{@attach (node) => node.focus()}`. */
export interface OpenTUIElement<Tag extends string = string> {
	readonly tag: Tag;
	/** The OpenTUI object; null until the element is attached under one that has one. */
	readonly renderable:
		| (Tag extends keyof OpenTUIRenderables ? OpenTUIRenderables[Tag] : unknown)
		| null;
	/** Focuses the renderable; does nothing until there is one, or if it takes no focus. */
	focus(): void;
	blur(): void;
	/**
	 * Tree order: below 0 when this element comes first (an element comes before what is inside
	 * it), above 0 when `other` does. In separate trees, one in an app comes before one that is not
	 * (removed, or not inserted yet); otherwise 0.
	 */
	compareOrder(other: OpenTUIElement): number;
	/** Whether `other` is this element or inside it; false for null. */
	contains(other: OpenTUIElement | null | undefined): boolean;
}

/** What every element takes from the binding, past OpenTUI's own options. */
export interface OpenTUIElementAttributes<Tag extends string = string> {
	/** An attachment, `{@attach (node) => …}`: it gets the element. */
	[attachment: symbol]:
		| ((node: OpenTUIElement<Tag>) => void | (() => void))
		| false
		| null
		| undefined;
}

/** An element that takes focus: `focused` focuses it, and `false` blurs it. */
interface Focusable {
	focused?: boolean;
}

/** The events of an input, a select and a tab select, as `setRenderableProp` gives them. */
interface InputEvents {
	/** The value, as it changes on each key. */
	onInput?: (value: string) => void;
	/** The value, once the input loses focus or submits with a changed value. */
	onChange?: (value: string) => void;
	/** The value, on Enter. */
	onSubmit?: (value: string) => void;
}

interface ChoiceEvents<Option> {
	/** The highlighted index and its option. */
	onChange?: (index: number, option: Option | null) => void;
	/** The chosen index and its option, on Enter. */
	onSelect?: (index: number, option: Option | null) => void;
}

/** What an inline element takes: the style of its text. */
type InlineAttributes<Tag extends string> = Omit<TextNodeOptions, "link"> &
	OpenTUIElementAttributes<Tag>;

/** Every element a component may write, with what it takes. */
export interface OpenTUIElements {
	box: BoxOptions & Focusable & OpenTUIElementAttributes<"box">;
	scrollbox: ScrollBoxOptions & Focusable & OpenTUIElementAttributes<"scrollbox">;
	text: TextOptions & OpenTUIElementAttributes<"text">;
	input: InputRenderableOptions & InputEvents & Focusable & OpenTUIElementAttributes<"input">;
	textarea: TextareaOptions & Focusable & OpenTUIElementAttributes<"textarea">;
	select: SelectRenderableOptions &
		ChoiceEvents<SelectOption> &
		Focusable &
		OpenTUIElementAttributes<"select">;
	"tab-select": TabSelectRenderableOptions &
		ChoiceEvents<TabSelectOption> &
		Focusable &
		OpenTUIElementAttributes<"tab-select">;
	"ascii-font": ASCIIFontOptions & OpenTUIElementAttributes<"ascii-font">;
	code: CodeOptions & OpenTUIElementAttributes<"code">;
	markdown: MarkdownOptions & OpenTUIElementAttributes<"markdown">;
	diff: DiffRenderableOptions & OpenTUIElementAttributes<"diff">;
	"line-number": LineNumberOptions & OpenTUIElementAttributes<"line-number">;
	span: InlineAttributes<"span">;
	b: InlineAttributes<"b">;
	i: InlineAttributes<"i">;
	u: InlineAttributes<"u">;
	/** A link; `href` is its url. */
	a: InlineAttributes<"a"> & { href?: string };
	br: Pick<TextNodeOptions, "id"> & OpenTUIElementAttributes<"br">;
}

/** What `<svelte:options>` takes on OpenTUI. */
interface SvelteOptions {
	runes?: boolean;
	/** Set by the binding's compile step: the module of the renderer. */
	customRenderer?: string;
	preserveWhitespace?: boolean;
}

declare global {
	/**
	 * OpenTUI's elements for the Svelte language tools, which read this namespace with
	 * `"svelteOptions": { "namespace": "svelteOpenTUI" }`. It does not exist at runtime.
	 */
	namespace svelteOpenTUI {
		/** Every element a component may write, and Svelte's own that work on OpenTUI. */
		interface IntrinsicElements extends OpenTUIElements {
			"svelte:options": SvelteOptions;
			"svelte:boundary": {
				onerror?: ((error: unknown, reset: () => void) => void) | null;
				failed?: Snippet<[error: unknown, reset: () => void]> | null;
				pending?: Snippet | null;
			};
		}

		/** The element an attachment gets. */
		function mapElementTag<Tag extends keyof OpenTUIElements>(tag: Tag): OpenTUIElement<Tag>;
		// oxlint-disable-next-line typescript/no-explicit-any -- `<svelte:element>`'s tag and node are whatever it is given
		function mapElementTag(tag: any): any;

		// An element the tag names takes its attributes. A tag only known at run time, a `string` (as in
		// `<svelte:element this={tag}>`), takes the binding's attributes; a misspelled literal tag
		// matches neither.
		function createElement<Elements extends IntrinsicElements, Key extends keyof Elements>(
			// `undefined` and `null` for `<svelte:element>`
			element: Key | undefined | null,
			attrs: Elements[Key],
			// oxlint-disable-next-line typescript/no-explicit-any -- the language tools read no element out of it
		): any;
		function createElement<Tag extends string>(
			element: Tag & (string extends Tag ? unknown : never),
			attrs: OpenTUIElementAttributes & Record<string, unknown>,
			// oxlint-disable-next-line typescript/no-explicit-any -- the language tools read no element out of it
		): any;
		function createElement<Elements extends IntrinsicElements, Key extends keyof Elements, T>(
			element: Key | undefined | null,
			attrsEnhancers: T,
			attrs: Elements[Key] & T,
			// oxlint-disable-next-line typescript/no-explicit-any -- the language tools read no element out of it
		): any;
		function createElement<Tag extends string, T>(
			element: Tag & (string extends Tag ? unknown : never),
			attrsEnhancers: T,
			attrs: OpenTUIElementAttributes & Record<string, unknown> & T,
			// oxlint-disable-next-line typescript/no-explicit-any -- the language tools read no element out of it
		): any;
	}
}

export {};
