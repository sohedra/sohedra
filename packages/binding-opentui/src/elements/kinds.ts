import {
	ASCIIFontRenderable,
	BoxRenderable,
	CodeRenderable,
	DiffRenderable,
	EmbeddedTerminalRenderable,
	FrameBufferRenderable,
	getTreeSitterClient,
	ImageRenderable,
	InputRenderable,
	LinearScrollAccel,
	LineNumberRenderable,
	MarkdownRenderable,
	Renderable,
	RenderableEvents,
	ScrollBarRenderable,
	ScrollBoxRenderable,
	SelectRenderable,
	setRenderableProp,
	SliderRenderable,
	TabSelectRenderable,
	TextareaRenderable,
	TextAttributes,
	TextNodeRenderable,
	TextRenderable,
	TextTableRenderable,
	TimeToFirstDrawRenderable,
	VideoRenderable,
} from "@opentui/core";
import type {
	BaseRenderable,
	DiffRenderableOptions,
	InputRenderableOptions,
	MouseEvent,
	RenderContext,
	SliderOptions,
	TextNodeOptions,
} from "@opentui/core";

import { ELEMENTS, isCustomTag, sohedraError } from "../shared/index.ts";
import type { BuiltInTag, Content, ElementInfo } from "../shared/index.ts";
import type { Handler } from "./element-node.ts";

type Options = Record<string, unknown>;

/** Works an option's default out from the element's other options. */
type DefaultOf = (options: ReadonlyMap<string, unknown>) => unknown;

type Default = string | number | boolean | DefaultOf;

/** One kind of element: what `shared/elements.ts` says of it, and how its OpenTUI object works. */
export interface ElementKind extends ElementInfo {
	/** An app added it: the binding does not know its options. */
	readonly isCustom: boolean;
	/** `context` is null for an inline element, which needs none. */
	make(context: RenderContext | null, options: Options): BaseRenderable;
	/** Mends a class of OpenTUI's, or one that extends it, for what options alone can't do. */
	readonly mend: (Class: BlockClass) => BlockClass;
	/** Callbacks the constructor always gets, since OpenTUI takes them nowhere else or wraps them. */
	readonly builtIn: ReadonlySet<string>;
	/** Events OpenTUI emits, in place of calling an option. */
	readonly emitted: ReadonlySet<string>;
	/** Events only the user's input makes here. OpenTUI emits them for a value that is written too. */
	readonly ofUser: ReadonlySet<string>;
	/**
	 * Options the constructor ignores, or reads wrongly. They are written in this order, once the
	 * children are in.
	 */
	readonly late: ReadonlySet<string>;
	/** Options only the constructor reads. */
	readonly fixed: ReadonlySet<string>;
	/** Options the element sets itself, whatever it is given. */
	readonly own: ReadonlySet<string>;
	/** Options that take text, which a component may give a number. */
	readonly text: ReadonlySet<string>;
	/** Options that hold options of a part: OpenTUI keeps those a new value no longer has. */
	readonly parts: ReadonlySet<string>;
	/** Options OpenTUI can't take back: without one the object is made again. */
	readonly remade: ReadonlySet<string>;
	/** Defaults OpenTUI does not restore when the option is given `undefined`. */
	readonly defaults: ReadonlyMap<string, unknown>;
	/** By option, what writes it where OpenTUI has no property for it. */
	readonly writers: ReadonlyMap<string, (object: BaseRenderable, value: unknown) => void>;
	/** By option, those OpenTUI works out from it or resets with it. They are written after it. */
	readonly followers: ReadonlyMap<string, readonly string[]>;
	/** Reads the selected index of an element with choices; null for the others. */
	readonly selection: ((object: BaseRenderable) => number) | null;
}

interface Traits {
	mend?: ElementKind["mend"];
	builtIn?: string[];
	emitted?: string[];
	ofUser?: string[];
	late?: string[];
	fixed?: string[];
	own?: string[];
	text?: string[];
	parts?: string[];
	remade?: string[];
	defaults?: Record<string, Default>;
	followers?: Record<string, string[]>;
	writers?: Record<string, (object: BaseRenderable, value: unknown) => void>;
	selection?: (object: BaseRenderable) => number;
}

type BlockClass = new (context: RenderContext, options: never) => Renderable;

type InlineClass = new (options: never) => TextNodeRenderable;

/** A class of OpenTUI's objects: of a block element, or of an inline one, which has no context. */
export type RenderableClass = BlockClass | InlineClass;

const LATE = ["focusable", "focused", "translateX", "translateY"];
/** By the name of their listener, the events every block element emits. */
const FOCUS_EVENTS: ReadonlyMap<string, RenderableEvents> = new Map([
	["onFocus", RenderableEvents.FOCUSED],
	["onBlur", RenderableEvents.BLURRED],
]);
const FIXED = ["buffered", "enableLayout"];

const isInCells = (size: unknown): boolean => typeof size === "number";

/** OpenTUI lets an element shrink unless it has a size in cells. */
const flexShrink: DefaultOf = (options) =>
	isInCells(options.get("width")) || isInCells(options.get("height")) ? 0 : 1;

function kind(info: ElementInfo, make: ElementKind["make"], traits: Traits): ElementKind {
	return {
		...info,
		isCustom: false,
		make,
		mend: traits.mend ?? ((Class) => Class),
		builtIn: new Set(traits.builtIn),
		emitted: new Set([...FOCUS_EVENTS.keys(), ...(traits.emitted ?? [])]),
		ofUser: new Set(traits.ofUser),
		late: new Set([...LATE, ...(traits.late ?? [])]),
		fixed: new Set([...FIXED, ...(traits.fixed ?? [])]),
		own: new Set(traits.own),
		text: new Set(traits.text),
		parts: new Set(traits.parts),
		remade: new Set(traits.remade),
		defaults: new Map(Object.entries({ flexShrink, ...traits.defaults })),
		writers: new Map(Object.entries({ id: writeId, ...traits.writers })),
		followers: new Map(
			Object.entries({ width: ["flexShrink"], height: ["flexShrink"], ...traits.followers }),
		),
		selection: traits.selection ?? null,
	};
}

function block(info: ElementInfo, Class: BlockClass, traits: Traits = {}): ElementKind {
	return kind(info, makerOf(traits.mend?.(Class) ?? Class), traits);
}

function makerOf(Class: BlockClass): ElementKind["make"] {
	// Boundary: a block element is made only under a renderable, which has a context; its options
	// are the attributes as written, which OpenTUI checks.
	return (context, options) => new Class(context!, options as never);
}

/** An inline element that is bold, italic or underlined whatever its `attributes` add. */
class StyledNode extends TextNodeRenderable {
	readonly #own: number;

	constructor(own: number, options: TextNodeOptions) {
		super(options);
		this.#own = own;
		this.attributes = options.attributes ?? 0;
	}

	override get attributes(): number {
		return super.attributes;
	}

	override set attributes(attributes: number | undefined) {
		super.attributes = (attributes ?? 0) | this.#own;
	}
}

class LinkNode extends TextNodeRenderable {
	constructor({ href, ...options }: TextNodeOptions & { href?: string }) {
		super(options);
		this.href = href;
	}

	set href(url: string | undefined) {
		this.link = url === undefined ? undefined : { url };
	}
}

function styled(info: ElementInfo, attributes: number): ElementKind {
	return kind(info, (_context, options) => new StyledNode(attributes, options), {});
}

/** A slider sets its own mouse handlers over the ones it is given, so those are called here. */
function heardSlider(Slider: BlockClass): BlockClass {
	// Boundary: a slider's kind is given only OpenTUI's class, or one that extends it.
	return class extends (Slider as typeof SliderRenderable) {
		readonly #given: SliderOptions;

		constructor(context: RenderContext, options: SliderOptions) {
			super(context, options);
			this.#given = options;
		}

		protected override onMouseEvent(event: MouseEvent): void {
			super.onMouseEvent(event);
			const { onMouseDown, onMouseDrag, onMouseUp } = this.#given;
			if (event.type === "down") {
				onMouseDown?.call(this, event);
			} else if (event.type === "drag") {
				onMouseDrag?.call(this, event);
			} else if (event.type === "up") {
				onMouseUp?.call(this, event);
			}
		}
	};
}

/** Without a wrap mode, OpenTUI wraps the lines of a diff until its first change. */
function wrappedDiff(Diff: BlockClass): BlockClass {
	// Boundary: as in `heardSlider`, for a diff.
	return class extends (Diff as typeof DiffRenderable) {
		constructor(context: RenderContext, options: DiffRenderableOptions) {
			super(context, { wrapMode: "word", ...options });
		}
	};
}

/** An input's own keys are lost when others are set: only the constructor adds them to those. */
function keyedInput(Input: BlockClass): BlockClass {
	// Boundary: as in `heardSlider`, for an input.
	return class extends (Input as typeof InputRenderable) {
		override set keyBindings(bindings: InputRenderableOptions["keyBindings"] | null) {
			super.keyBindings = [
				{ name: "return", action: "submit" },
				{ name: "kpenter", action: "submit" },
				{ name: "linefeed", action: "submit" },
				...(bindings ?? []),
			];
		}
	};
}

/** Without an id of the app's, OpenTUI gives each object one by its number. */
function writeId(object: BaseRenderable, value: unknown): void {
	object.id = (value as string | undefined) ?? `renderable-${object.num}`;
}

/** Sets a tab as `selectedIndex` of a select does: within the tabs there are, and without onChange. */
function selectTab(object: BaseRenderable, value: unknown): void {
	// Boundary: only `<tab-select>` has this writer. `setSelectedIndex` would call onChange.
	const tabs = object as TabSelectRenderable;
	const index = (value ?? 0) as number;
	tabs["selectedIndex"] = Math.max(0, Math.min(index, tabs.options.length - 1));
	tabs["updateScrollOffset"]();
	tabs.requestRender();
}

/** Which choice is highlighted. */
function selectionOf(object: BaseRenderable): number {
	// Boundary: only the elements with choices have it.
	return (object as SelectRenderable | TabSelectRenderable).getSelectedIndex();
}

const BORDER_OPTIONS = ["borderStyle", "borderColor", "focusedBorderColor", "customBorderChars"];

const BORDER: Traits = {
	// With a border option, the constructor draws a border even for `border={false}`.
	late: ["border"],
	defaults: { border: (options) => BORDER_OPTIONS.some((name) => options.has(name)) },
	followers: {
		borderColor: ["border"],
		focusedBorderColor: ["border"],
		customBorderChars: ["border"],
		// OpenTUI drops the border's characters when its style changes.
		borderStyle: ["customBorderChars", "border"],
	},
};

const BOTH_BARS = ["verticalScrollbarOptions", "horizontalScrollbarOptions"];

const PADDINGS = [
	"padding",
	"paddingX",
	"paddingY",
	"paddingTop",
	"paddingRight",
	"paddingBottom",
	"paddingLeft",
];

/** The options of what a person types in. */
const EDITOR: Traits = {
	late: ["traits"],
	defaults: {
		traits: () => ({}),
		scrollSpeed: 16,
		selectable: true,
		// OpenTUI's setter ignores `undefined`; an empty text draws no indicator.
		tabIndicator: "",
		focusedTextColor: (options) => options.get("textColor"),
		focusedBackgroundColor: (options) => options.get("backgroundColor"),
	},
	followers: {
		textColor: ["focusedTextColor"],
		backgroundColor: ["focusedBackgroundColor"],
	},
};

const BUILT_IN: Readonly<Record<BuiltInTag, ElementKind>> = {
	box: block(ELEMENTS.box, BoxRenderable, BORDER),
	scrollbox: block(ELEMENTS.scrollbox, ScrollBoxRenderable, {
		late: BORDER.late,
		own: ["overflow"],
		parts: [
			"rootOptions",
			"wrapperOptions",
			"viewportOptions",
			"contentOptions",
			"scrollbarOptions",
			"verticalScrollbarOptions",
			"horizontalScrollbarOptions",
			"arrowOptions",
			"trackOptions",
		],
		defaults: {
			...BORDER.defaults,
			scrollAcceleration: () => new LinearScrollAccel(),
		},
		followers: {
			...BORDER.followers,
			// The box gives its padding to the content, whose own options win over it.
			...Object.fromEntries(PADDINGS.map((name) => [name, ["contentOptions"]])),
			contentOptions: [...PADDINGS, "contentOptions"],
			// The options of one bar win over those of both.
			scrollbarOptions: BOTH_BARS,
			verticalScrollbarOptions: ["scrollbarOptions", ...BOTH_BARS],
			horizontalScrollbarOptions: ["scrollbarOptions", ...BOTH_BARS],
		},
	}),
	text: block(ELEMENTS.text, TextRenderable, {
		text: ["content"],
		remade: ["content"],
		defaults: { selectable: true },
	}),
	input: block(ELEMENTS.input, InputRenderable, {
		mend: keyedInput,
		late: EDITOR.late,
		emitted: ["onChange", "onInput", "onSubmit"],
		ofUser: ["onInput"],
		own: ["height", "wrapMode"],
		text: ["value", "placeholder"],
		defaults: {
			...EDITOR.defaults,
			flexShrink: 0,
			value: "",
			maxLength: 1000,
			minLength: 0,
		},
		followers: EDITOR.followers,
	}),
	textarea: block(ELEMENTS.textarea, TextareaRenderable, {
		late: EDITOR.late,
		text: ["initialValue", "placeholder"],
		defaults: { ...EDITOR.defaults, wrapMode: "word" },
		followers: EDITOR.followers,
	}),
	select: block(ELEMENTS.select, SelectRenderable, {
		emitted: ["onChange", "onSelect"],
		late: ["selectedIndex"],
		selection: selectionOf,
		remade: ["font"],
		defaults: { showDescription: true, itemSpacing: 0, fastScrollStep: 5 },
	}),
	"tab-select": block(ELEMENTS["tab-select"], TabSelectRenderable, {
		emitted: ["onChange", "onSelect"],
		late: ["height", "selectedIndex"],
		writers: { selectedIndex: selectTab },
		selection: selectionOf,
		defaults: {
			flexShrink: 0,
			showDescription: true,
			showUnderline: true,
			showScrollArrows: true,
			tabWidth: 20,
		},
		followers: {
			textColor: ["focusedTextColor"],
			backgroundColor: ["focusedBackgroundColor"],
			showDescription: ["height"],
			showUnderline: ["height"],
		},
	}),
	"ascii-font": block(ELEMENTS["ascii-font"], ASCIIFontRenderable, {
		own: ["width", "height"],
		text: ["text"],
		defaults: { flexShrink: 0, text: "", font: "tiny", selectable: true },
	}),
	code: block(ELEMENTS.code, CodeRenderable, {
		text: ["content"],
		defaults: {
			content: "",
			conceal: true,
			drawUnstyledText: true,
			selectable: true,
			treeSitterClient: () => getTreeSitterClient(),
		},
	}),
	markdown: block(ELEMENTS.markdown, MarkdownRenderable, {
		own: ["flexDirection"],
		text: ["content"],
		defaults: { flexShrink: 0, content: "", conceal: true },
	}),
	diff: block(ELEMENTS.diff, DiffRenderable, {
		mend: wrappedDiff,
		own: ["flexDirection"],
		text: ["diff"],
		// Without a diff, OpenTUI goes on showing the last.
		remade: ["diff"],
		defaults: {
			view: "unified",
			wrapMode: "word",
			showLineNumbers: true,
			// OpenTUI keeps the last file type when it is given `undefined`.
			filetype: "",
		},
	}),
	"line-number": block(ELEMENTS["line-number"], LineNumberRenderable, {
		late: ["height"],
		fixed: ["minWidth", "paddingRight"],
		own: ["flexDirection"],
		defaults: { lineNumberOffset: 0 },
	}),
	image: block(ELEMENTS.image, ImageRenderable),
	video: block(ELEMENTS.video, VideoRenderable),
	slider: block(ELEMENTS.slider, SliderRenderable, {
		mend: heardSlider,
		builtIn: ["onChange", "onMouseDown", "onMouseDrag", "onMouseUp"],
		ofUser: ["onChange"],
		defaults: { flexShrink: 0 },
		followers: { min: ["viewPortSize"], max: ["viewPortSize"] },
	}),
	scrollbar: block(ELEMENTS.scrollbar, ScrollBarRenderable, {
		builtIn: ["onChange"],
		ofUser: ["onChange"],
		// The position is kept within the sizes, so it comes after them.
		late: ["visible", "scrollSize", "viewportSize", "scrollPosition", "scrollStep"],
		fixed: ["orientation"],
		parts: ["arrowOptions", "trackOptions"],
		defaults: {
			alignSelf: "stretch",
			flexDirection: (options) => (options.get("orientation") === "vertical" ? "column" : "row"),
		},
	}),
	"text-table": block(ELEMENTS["text-table"], TextTableRenderable, {
		fixed: [
			"attributes",
			"backgroundColor",
			"bg",
			"borderBackgroundColor",
			"selectionBg",
			"selectionFg",
		],
		defaults: {
			flexShrink: 0,
			wrapMode: "word",
			columnWidthMode: "full",
			cellPaddingX: (options) => options.get("cellPadding"),
			cellPaddingY: (options) => options.get("cellPadding"),
			showBorders: true,
			border: true,
			selectable: true,
		},
		followers: { cellPadding: ["cellPaddingX", "cellPaddingY"] },
	}),
	"frame-buffer": block(ELEMENTS["frame-buffer"], FrameBufferRenderable, {
		fixed: ["respectAlpha"],
	}),
	"embedded-terminal": block(ELEMENTS["embedded-terminal"], EmbeddedTerminalRenderable, {
		builtIn: ["onMouseDown", "onMouseUp", "onMouseMove", "onMouseDrag", "onMouseScroll"],
		fixed: ["cols", "rows", "maxScrollback"],
		defaults: {
			// Without a width or a height, it has one in cells from its columns and rows.
			flexShrink: (options) => {
				const sizes = [options.get("width"), options.get("height")];
				return sizes.some((size) => size === undefined || isInCells(size)) ? 0 : 1;
			},
			focusable: true,
			selectable: true,
		},
	}),
	"time-to-first-draw": block(ELEMENTS["time-to-first-draw"], TimeToFirstDrawRenderable, {
		fixed: ["label", "precision"],
		defaults: { flexShrink: 0, alignSelf: "center", fg: "#AAAAAA" },
	}),
	span: styled(ELEMENTS.span, 0),
	b: styled(ELEMENTS.b, TextAttributes.BOLD),
	strong: styled(ELEMENTS.strong, TextAttributes.BOLD),
	i: styled(ELEMENTS.i, TextAttributes.ITALIC),
	em: styled(ELEMENTS.em, TextAttributes.ITALIC),
	u: styled(ELEMENTS.u, TextAttributes.UNDERLINE),
	a: kind(ELEMENTS.a, (_context, options) => new LinkNode(options), {}),
	br: kind(ELEMENTS.br, (_context, options) => TextNodeRenderable.fromString("\n", options), {}),
};

const KINDS: Map<string, ElementKind> = new Map(Object.entries(BUILT_IN));

/** OpenTUI's classes an app's own may extend, with the kind it is then of. */
const KIND_OF_CLASS: ReadonlyMap<unknown, ElementKind> = new Map<unknown, ElementKind>([
	[BoxRenderable, BUILT_IN.box],
	[ScrollBoxRenderable, BUILT_IN.scrollbox],
	[TextRenderable, BUILT_IN.text],
	[InputRenderable, BUILT_IN.input],
	[TextareaRenderable, BUILT_IN.textarea],
	[SelectRenderable, BUILT_IN.select],
	[TabSelectRenderable, BUILT_IN["tab-select"]],
	[ASCIIFontRenderable, BUILT_IN["ascii-font"]],
	[CodeRenderable, BUILT_IN.code],
	[MarkdownRenderable, BUILT_IN.markdown],
	[DiffRenderable, BUILT_IN.diff],
	[LineNumberRenderable, BUILT_IN["line-number"]],
	[ImageRenderable, BUILT_IN.image],
	[VideoRenderable, BUILT_IN.video],
	[SliderRenderable, BUILT_IN.slider],
	[ScrollBarRenderable, BUILT_IN.scrollbar],
	[TextTableRenderable, BUILT_IN["text-table"]],
	[FrameBufferRenderable, BUILT_IN["frame-buffer"]],
	[EmbeddedTerminalRenderable, BUILT_IN["embedded-terminal"]],
	[TimeToFirstDrawRenderable, BUILT_IN["time-to-first-draw"]],
	[TextNodeRenderable, BUILT_IN.span],
	[Renderable, kind(ELEMENTS.box, BUILT_IN.box.make, {})],
]);

/** What an app says of an element it adds. */
export interface CustomElement {
	class: RenderableClass;
	/** What goes between its tags (default: as in the element of OpenTUI its class extends). */
	content?: Content;
	/** Options its constructor ignores, to be written after it. */
	late?: string[];
	/** Options only its constructor reads: a change is an error. One with only a getter is known. */
	fixed?: string[];
	/**
	 * What an option goes back to, where the class does not restore it for `undefined`; a function is
	 * called for it. A class with a `flexShrink` of its own names it here: OpenTUI changes that one
	 * with the size.
	 */
	defaults?: Record<string, unknown>;
}

/**
 * Adds elements to those a component may write, each a class of OpenTUI's or one that extends them,
 * under a tag with a hyphen. Call it before the app starts.
 *
 * ```ts
 * import { QRCodeRenderable } from "@opentui/qrcode";
 * extend({ "qr-code": QRCodeRenderable });
 * ```
 *
 * For the types of its attributes, add the tag to `OpenTUIRenderables` and `OpenTUIElements` of
 * `@sohedra/svelte-opentui/elements`.
 */
export function extend(elements: Record<string, RenderableClass | CustomElement>): void {
	for (const [tag, given] of Object.entries(elements)) {
		if (!isCustomTag(tag)) throw sohedraError("custom_tag_name", { tag });
		const custom = typeof given === "function" ? { class: given } : given;
		KINDS.set(tag, customKind(custom));
	}
}

function customKind(custom: CustomElement): ElementKind {
	const { class: Class, content, late = [], fixed = [], defaults = {} } = custom;
	const properties = new Map<string, PropertyDescriptor>();
	let known: object | null = Class;
	while (known !== null && !KIND_OF_CLASS.has(known)) {
		// Boundary: what a class extends is a class, or `Function.prototype`, which has no prototype.
		const { prototype } = known as { prototype?: object };
		for (const [name, own] of Object.entries(Object.getOwnPropertyDescriptors(prototype ?? {}))) {
			// The class that extends the others has the say.
			properties.set(name, properties.get(name) ?? own);
		}
		known = Object.getPrototypeOf(known);
	}
	const readOnly = [...properties]
		.filter(([, { get, set }]) => get !== undefined && set === undefined)
		.map(([name]) => name);
	const base = KIND_OF_CLASS.get(known ?? Renderable)!;
	return {
		...base,
		isCustom: true,
		// Boundary: the class it extends says which of the two it is.
		make: base.inline
			? (_context, options) => new (Class as InlineClass)(options as never)
			: makerOf(base.mend(Class as BlockClass)),
		content: content ?? base.content,
		// Nothing says which events a class of the app's has.
		events: null,
		late: new Set([...base.late, ...late]),
		fixed: new Set([...base.fixed, ...fixed, ...readOnly]),
		defaults: new Map([...base.defaults, ...Object.entries(defaults)]),
	};
}

/** The kind of `tag`; undefined for one that neither OpenTUI nor `extend` has. */
export function kindOf(tag: string): ElementKind | undefined {
	return KINDS.get(tag);
}

/** The kind of a root: a renderable that is already there, whose children only an app adds. */
export const ROOT: ElementKind = BUILT_IN.box;

/** What the option `name` holds when the component gives `options`; without it, its default. */
export function writtenValue(
	{ text, defaults }: ElementKind,
	name: string,
	options: ReadonlyMap<string, unknown>,
): unknown {
	const value = options.get(name) ?? undefined;
	if (value === undefined) {
		const standard = defaults.get(name);
		return typeof standard === "function" ? standard(options) : standard;
	}
	return text.has(name) && typeof value === "number" ? String(value) : value;
}

/** The options of a part, with `undefined` for each that `previous` had and `next` has not. */
export function partOptions(parts: ReadonlySet<string>, next: unknown, previous: unknown): Options {
	const options: Options = { ...(next as Options | undefined) };
	for (const [name, value] of Object.entries(options)) {
		if (parts.has(name) && value !== undefined) {
			options[name] = partOptions(parts, value, undefined);
		}
	}
	for (const [name, value] of Object.entries(previous ?? {})) {
		if (parts.has(name)) {
			options[name] = partOptions(parts, options[name], value);
		} else if (!(name in options)) {
			options[name] = undefined;
		}
	}
	return options;
}

/** Writes an option or a listener to an object that is already made. */
export function writeOption(
	object: BaseRenderable,
	name: string,
	value: unknown,
	previous: unknown,
): void {
	const event = FOCUS_EVENTS.get(name);
	if (event === undefined) {
		setRenderableProp(object, name, value, previous);
		return;
	}
	// Boundary: a listener here is the one function of `ElementNode.listen`.
	if (previous !== undefined) {
		object.off(event, previous as Handler);
	}
	if (value !== undefined) {
		object.on(event, value as Handler);
	}
}
