import type { EventEmitter } from "node:events";

import type {
	ASCIIFontRenderable,
	BaseRenderable,
	BoxRenderable,
	CodeRenderable,
	DiffRenderable,
	EditBufferRenderable,
	EditorTraits,
	EmbeddedTerminalRenderable,
	FrameBufferRenderable,
	ImageRenderable,
	InputRenderable,
	LineNumberRenderable,
	MarkdownRenderable,
	Renderable,
	RenderContext,
	ScrollBarRenderable,
	ScrollBoxRenderable,
	SelectOption,
	SelectRenderable,
	SliderRenderable,
	TabSelectOption,
	TabSelectRenderable,
	TextareaRenderable,
	TextBufferRenderable,
	TextNodeOptions,
	TextNodeRenderable,
	TextRenderable,
	TextTableRenderable,
	TimeToFirstDrawRenderable,
	VideoRenderable,
} from "@opentui/core";
import type { Snippet } from "svelte";

/**
 * The OpenTUI object of each element, once it is attached. An app that adds an element with
 * `extend` adds its class here, and what it takes to `OpenTUIElements`.
 */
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
	image: ImageRenderable;
	video: VideoRenderable;
	slider: SliderRenderable;
	scrollbar: ScrollBarRenderable;
	"text-table": TextTableRenderable;
	"frame-buffer": FrameBufferRenderable;
	"embedded-terminal": EmbeddedTerminalRenderable;
	"time-to-first-draw": TimeToFirstDrawRenderable;
	span: TextNodeRenderable;
	b: TextNodeRenderable;
	strong: TextNodeRenderable;
	i: TextNodeRenderable;
	em: TextNodeRenderable;
	u: TextNodeRenderable;
	a: TextNodeRenderable;
	br: TextNodeRenderable;
}

/** The element an attachment gets: `{@attach (node) => node.focus()}`. */
export interface OpenTUIElement<Tag extends string = string> {
	readonly tag: Tag;
	/**
	 * The OpenTUI object; null until the element is attached under one that has one. An option that
	 * OpenTUI can't take back makes it anew: `content` of `<text>`, `font` of `<select>` and `diff`
	 * of `<diff>`, when they become `undefined`. So does a `<Portal>` that waited for its target.
	 */
	readonly renderable:
		| (Tag extends keyof OpenTUIRenderables ? OpenTUIRenderables[Tag] : BaseRenderable)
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

/** What an element with text between its tags takes from the build. */
interface TextHolder {
	/** `"pre"` keeps the line breaks and spaces between the tags. It can't change. */
	whiteSpace?: "pre" | undefined;
}

/** What every block element takes, though OpenTUI's option types leave some of it out. */
interface BlockOptions {
	/** Focuses the element; `false` blurs it. */
	focused?: boolean | undefined;
	/** Whether a click or `focus()` focuses the element. */
	focusable?: boolean | undefined;
	/** Columns to draw the element to the right of its place in the layout. */
	translateX?: number | undefined;
	/** Rows to draw the element below its place in the layout. */
	translateY?: number | undefined;
}

interface FocusEvents<Self> {
	/** Once the element has focus. */
	onFocus?: ((this: Self) => void) | undefined;
	/** Once it has lost it. */
	onBlur?: ((this: Self) => void) | undefined;
}

interface InputEvents<Self> {
	/** The value, as the user changes it: not when state sets it. */
	onInput?: ((this: Self, value: string) => void) | undefined;
	/** The value, once the input loses focus or submits with a changed value. */
	onChange?: ((this: Self, value: string) => void) | undefined;
	/** The value, on Enter. */
	onSubmit?: ((this: Self, value: string) => void) | undefined;
}

interface ChoiceEvents<Self, Option> {
	/** The highlighted index and its option. */
	onChange?: ((this: Self, index: number, option: Option | null) => void) | undefined;
	/** The chosen index and its option, on Enter. */
	onSelect?: ((this: Self, index: number, option: Option | null) => void) | undefined;
}

/** What a scrollbar shows, which OpenTUI has as properties and not as options. */
interface ScrollBarPosition {
	/** Cells of the whole content. */
	scrollSize?: number | undefined;
	/** Cells of the content that are seen at once. */
	viewportSize?: number | undefined;
	/** The first cell that is seen. */
	scrollPosition?: number | undefined;
	/** Cells of one step of the object's `scrollBy` (default 1). */
	scrollStep?: number | null | undefined;
}

/** What an element takes that the options of its class don't have. */
type Additions<Self> = (Self extends Renderable ? FocusEvents<Self> : unknown) &
	(Self extends InputRenderable ? InputEvents<Self> : unknown) &
	(Self extends SelectRenderable ? ChoiceEvents<Self, SelectOption> : unknown) &
	(Self extends TabSelectRenderable
		? ChoiceEvents<Self, TabSelectOption> & { selectedIndex?: number | undefined }
		: unknown) &
	(Self extends EditBufferRenderable ? { traits?: EditorTraits | undefined } : unknown) &
	(Self extends ScrollBarRenderable ? ScrollBarPosition : unknown) &
	(Self extends BoxRenderable | TextRenderable ? TextHolder : unknown);

/** Options that throw, do nothing or that the element sets itself (`own` in src/elements/kinds.ts). */
type LeftOut<Self> =
	| "enableLayout"
	| (Self extends TextBufferRenderable | EditBufferRenderable
			? "renderBefore" | "renderAfter"
			: never)
	| (Self extends InputRenderable ? "wrapMode" : never)
	| (Self extends ScrollBoxRenderable ? "overflow" : never)
	| (Self extends LineNumberRenderable ? "target" : never)
	| (Self extends LineNumberRenderable | MarkdownRenderable | DiffRenderable
			? "flexDirection"
			: never);

/** Options that take text, where a number is shown as text (`text` in src/elements/kinds.ts). */
type TextOption<Self> =
	| (Self extends TextRenderable | CodeRenderable | MarkdownRenderable ? "content" : never)
	| (Self extends InputRenderable ? "value" | "placeholder" : never)
	| (Self extends TextareaRenderable ? "initialValue" | "placeholder" : never)
	| (Self extends ASCIIFontRenderable ? "text" : never)
	| (Self extends DiffRenderable ? "diff" : never);

/** A callback has the element's object as its `this`, where OpenTUI's types say less. */
type OptionValue<Name, Value, Self> = Name extends `on${string}` | "renderBefore" | "renderAfter"
	? Value extends (...args: infer Args) => infer Result
		? (this: Self, ...args: Args) => Result
		: Value
	: Value | (Name extends TextOption<Self> ? number : never);

type IsOptional<Options, Name extends keyof Options> =
	Partial<Pick<Options, Name>> extends Pick<Options, Name> ? true : false;

/** An optional one takes `undefined`, also under `exactOptionalPropertyTypes`: it takes it back. */
type OptionValues<Options, Self> = {
	[Name in keyof Options]:
		| OptionValue<Name, Options[Name], Self>
		| (IsOptional<Options, Name> extends true ? undefined : never);
};

/** A block element's class gets a context and its options, an inline one's only its options. */
type RenderableClass =
	| (abstract new (context: RenderContext, options: never) => Renderable)
	| (abstract new (options: never) => TextNodeRenderable);

/** What the constructor of `Class` takes. */
type OptionsOf<Class extends RenderableClass> = NonNullable<
	InstanceType<Class> extends TextNodeRenderable
		? ConstructorParameters<Class>[0]
		: ConstructorParameters<Class>[1]
>;

/** What the element `Tag` of the class `Class` takes: the options of its constructor, its events. */
export type AttributesOf<Class extends RenderableClass, Tag extends string = string> = OptionValues<
	Omit<OptionsOf<Class>, LeftOut<InstanceType<Class>>>,
	InstanceType<Class>
> &
	Additions<InstanceType<Class>> &
	BlockOptions &
	OpenTUIElementAttributes<Tag>;

/** What an inline element takes: the style of its text. */
type InlineAttributes<Tag extends string> = OptionValues<
	Omit<TextNodeOptions, "link">,
	TextNodeRenderable
> &
	TextHolder &
	OpenTUIElementAttributes<Tag>;

/**
 * Every element a component may write, with what it takes. Add the ones your app adds with
 * `extend`, whose attributes `AttributesOf` reads from the class:
 *
 * ```ts
 * import type { QRCodeRenderable } from "@opentui/qrcode";
 * import type { AttributesOf } from "@sohedra/svelte-opentui/elements";
 *
 * declare module "@sohedra/svelte-opentui/elements" {
 * 	interface OpenTUIRenderables {
 * 		"qr-code": QRCodeRenderable;
 * 	}
 * 	interface OpenTUIElements {
 * 		"qr-code": AttributesOf<typeof QRCodeRenderable, "qr-code">;
 * 	}
 * }
 * ```
 */
export interface OpenTUIElements {
	box: AttributesOf<typeof BoxRenderable, "box">;
	scrollbox: AttributesOf<typeof ScrollBoxRenderable, "scrollbox">;
	text: AttributesOf<typeof TextRenderable, "text">;
	input: AttributesOf<typeof InputRenderable, "input">;
	textarea: AttributesOf<typeof TextareaRenderable, "textarea">;
	select: AttributesOf<typeof SelectRenderable, "select">;
	"tab-select": AttributesOf<typeof TabSelectRenderable, "tab-select">;
	"ascii-font": AttributesOf<typeof ASCIIFontRenderable, "ascii-font">;
	code: AttributesOf<typeof CodeRenderable, "code">;
	markdown: AttributesOf<typeof MarkdownRenderable, "markdown">;
	diff: AttributesOf<typeof DiffRenderable, "diff">;
	"line-number": AttributesOf<typeof LineNumberRenderable, "line-number">;
	image: AttributesOf<typeof ImageRenderable, "image">;
	video: AttributesOf<typeof VideoRenderable, "video">;
	slider: AttributesOf<typeof SliderRenderable, "slider">;
	scrollbar: AttributesOf<typeof ScrollBarRenderable, "scrollbar">;
	"text-table": AttributesOf<typeof TextTableRenderable, "text-table">;
	"frame-buffer": AttributesOf<typeof FrameBufferRenderable, "frame-buffer">;
	"embedded-terminal": AttributesOf<typeof EmbeddedTerminalRenderable, "embedded-terminal">;
	"time-to-first-draw": AttributesOf<typeof TimeToFirstDrawRenderable, "time-to-first-draw">;
	span: InlineAttributes<"span">;
	b: InlineAttributes<"b">;
	strong: InlineAttributes<"strong">;
	i: InlineAttributes<"i">;
	em: InlineAttributes<"em">;
	u: InlineAttributes<"u">;
	/** A link; `href` is its url. */
	a: InlineAttributes<"a"> & { href?: string | undefined };
	br: { id?: string | undefined } & OpenTUIElementAttributes<"br">;
}

/** What `<svelte:options>` takes on OpenTUI. */
interface SvelteOptions {
	runes?: true;
	/** Set by the binding's compile step: the module of the renderer. */
	customRenderer?: string;
	/** `whiteSpace="pre"` on an element keeps the white space of its text. */
	preserveWhitespace?: false;
}

/** Names the language tools leave as they are: events, and those without a capital letter. */
type KeptName<Name> = Lowercase<Name & string> | `on${string}` | symbol;

/** The attributes the language tools rename, under the name they give them. */
type Lowercased<Attributes> = {
	[
		Name in keyof Attributes as Name extends KeptName<Name> ? never : Lowercase<Name & string>
	]: Attributes[Name];
};

/** The names with a capital letter that an element can't do without. */
type RequiredCapital<Attributes> = {
	[Name in keyof Attributes]-?: Name extends KeptName<Name>
		? never
		: IsOptional<Attributes, Name> extends true
			? never
			: Name;
}[keyof Attributes];

/** It can be called, so no attributes match it, and an editor completes no name it has. */
interface NotCompleted {
	(): never;
}

/**
 * The attributes as the language tools check them: on a tag without a hyphen they have made
 * `flexDirection` into `flexdirection`. Both pass, and an editor offers only the first.
 */
type AsChecked<Attributes> =
	| Attributes
	| (Lowercased<Attributes> & NotCompleted)
	| ([RequiredCapital<Attributes>] extends [never]
			? never
			: Omit<Attributes, RequiredCapital<Attributes>> &
					Lowercased<Pick<Attributes, RequiredCapital<Attributes>>>);

type InMarkup<Elements> = {
	[Tag in keyof Elements]: Tag extends `${string}-${string}`
		? Elements[Tag]
		: AsChecked<Elements[Tag]>;
};

declare module "svelte/events" {
	/**
	 * Calls `handler` on each `type` event of an object of OpenTUI's, such as the renderer or an
	 * element's `renderable`, until the function it returns is called: `$effect(() => on(…))`.
	 */
	export function on(
		emitter: EventEmitter,
		type: string,
		// oxlint-disable-next-line typescript/no-explicit-any -- OpenTUI does not type its events
		handler: (...args: any[]) => void,
	): () => void;
}

declare global {
	/**
	 * OpenTUI's elements for the Svelte language tools, which read this namespace with
	 * `"svelteOptions": { "namespace": "svelteOpenTUI" }` in tsconfig.json. Without it they check
	 * against HTML, whose `<text>`, `<input>` and `<a>` are something else. No code can use it.
	 */
	namespace svelteOpenTUI {
		/** Every element a component may write, and Svelte's own that work on OpenTUI. */
		interface IntrinsicElements extends InMarkup<OpenTUIElements> {
			"svelte:options": SvelteOptions;
			"svelte:boundary": {
				onerror?: ((error: unknown, reset: () => void) => void) | null;
				failed?: Snippet<[error: unknown, reset: () => void]> | null;
				pending?: Snippet | null;
			};
		}

		/** What `Tag` takes. A tag only known at run time, a `string`, takes anything. */
		type AttributesFor<Tag extends string> = string extends Tag
			? OpenTUIElementAttributes & Record<string, unknown>
			: Tag extends keyof IntrinsicElements
				? IntrinsicElements[Tag]
				: `<${Tag}> is not an OpenTUI element`;

		/** The element an action gets. */
		function mapElementTag<Tag extends string>(tag: Tag): OpenTUIElement<Tag>;

		// `undefined` and `null` are for `<svelte:element>`. An overload more for the same number of
		// arguments would put the errors on the tag, inside a list of overloads.
		function createElement<Tag extends string>(
			element: Tag | undefined | null,
			attrs: AttributesFor<Tag>,
		): OpenTUIElement<Tag>;
		function createElement<Tag extends string, Enhancers>(
			element: Tag | undefined | null,
			attrsEnhancers: Enhancers,
			attrs: AttributesFor<Tag> & Enhancers,
		): OpenTUIElement<Tag>;
	}
}

export {};
