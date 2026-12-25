import {
	BorderChars,
	getTreeSitterClient,
	MacOSScrollAccel,
	RGBA,
	StyledText,
	SyntaxStyle,
} from "@opentui/core";
import type {
	ASCIIFontOptions,
	BoxOptions,
	CliRenderer,
	CodeOptions,
	DiffRenderableOptions,
	EmbeddedTerminalOptions,
	FrameBufferOptions,
	ImageRenderableOptions,
	InputRenderableOptions,
	LineNumberOptions,
	MarkdownOptions,
	RenderableOptions,
	ScrollBarOptions,
	ScrollBoxOptions,
	SelectRenderableOptions,
	SliderOptions,
	TabSelectRenderableOptions,
	TextareaOptions,
	TextOptions,
	TextTableContent,
	TextTableOptions,
	TimeToFirstDrawOptions,
	VideoRenderableOptions,
} from "@opentui/core";

import type { BuiltInTag } from "../../src/shared/index.ts";

/**
 * A value for every option `Options` has past `Base`, but for its events. An option that an update of
 * OpenTUI adds is then an error of `pnpm check` until it has a value here.
 */
type ValuesOf<Options, Base = RenderableOptions> = {
	[Name in Exclude<keyof Options, keyof Base | `on${string}`>]-?: NonNullable<Options[Name]>;
};

export interface Swept {
	tag: BuiltInTag;
	/** What sets this sweep apart from another of the same element. */
	when?: string;
	/** What the element has beside the option. */
	base: Record<string, unknown>;
	/** A value for each option, other than its default. */
	values: Record<string, unknown>;
	/** Options that OpenTUI's types ask for: an element is never without them. */
	required?: string[];
}

/** The options of every element, but for those only a constructor reads. */
export const LAYOUT: ValuesOf<RenderableOptions, { buffered: 0; enableLayout: 0 }> & {
	translateX: number;
	translateY: number;
} = {
	// OpenTUI's option types leave these two out.
	translateX: 2,
	translateY: 1,
	id: "other",
	width: 21,
	height: 6,
	minWidth: 25,
	maxWidth: 9,
	minHeight: 7,
	maxHeight: 2,
	flexGrow: 1,
	flexShrink: 0.5,
	flexBasis: 3,
	flexDirection: "row-reverse",
	flexWrap: "wrap",
	alignItems: "center",
	alignSelf: "flex-end",
	alignContent: "center",
	justifyContent: "center",
	margin: 2,
	marginX: 2,
	marginY: 1,
	marginTop: 1,
	marginRight: 1,
	marginBottom: 1,
	marginLeft: 1,
	padding: 1,
	paddingX: 2,
	paddingY: 1,
	paddingTop: 1,
	paddingRight: 1,
	paddingBottom: 1,
	paddingLeft: 1,
	position: "absolute",
	top: 1,
	left: 2,
	right: 3,
	bottom: 2,
	aspectRatio: 2,
	boxSizing: "content-box",
	overflow: "hidden",
	layoutMode: "list",
	visible: false,
	opacity: 0.5,
	zIndex: 3,
	live: true,
	animationFps: 10,
	renderBefore: () => {},
	renderAfter: () => {},
};

const BORDER = {
	borderStyle: "double",
	borderColor: "#ff0000",
	focusedBorderColor: "#00ff00",
	customBorderChars: BorderChars.heavy,
} as const;

const BOX: ValuesOf<BoxOptions> = {
	...BORDER,
	border: true,
	backgroundColor: "#0000ff",
	shouldFill: false,
	title: "hello",
	titleColor: "#ff00ff",
	titleAlignment: "right",
	bottomTitle: "bye",
	bottomTitleAlignment: "center",
	focusable: true,
	gap: 1,
	rowGap: 1,
	columnGap: 2,
};

const TEXT_STYLE = {
	fg: "#00ff00",
	bg: "#0000ff",
	attributes: 1,
	selectable: false,
	selectionBg: "#112233",
	selectionFg: "#445566",
	wrapMode: "none",
	textAlign: "right",
	tabIndicator: ">",
	tabIndicatorColor: "#ff00ff",
	truncate: true,
} as const;

const CHOICE = {
	backgroundColor: "#0000ff",
	textColor: "#00ff00",
	focusedBackgroundColor: "#222222",
	focusedTextColor: "#ff00ff",
	selectedBackgroundColor: "#333300",
	selectedTextColor: "#00ffff",
	selectedDescriptionColor: "#123456",
	showDescription: false,
	wrapSelection: true,
	keyAliasMap: { a: "b" },
};

/** OpenTUI's option types leave them out. */
const TRAITS = { status: "Composing" };

const CHOICES = ["one", "two", "three"].map((name) => ({ name, description: `the ${name}` }));

const LONG = "const alpha = 1\nconst beta = 'some long text that wraps past the edge'\n\tlet c";

const PATCH = `--- a/x.js
+++ b/x.js
@@ -1,3 +1,3 @@
 one
-const a = 1
+const a = 2 and a much longer line that will wrap at the edge of the screen
 three
`;

const MARKDOWN = `# Title

some **bold** \`code\` text

- [ ] a
- [x] b

| A | B |
|---|---|
| 1 | 2 |

\`\`\`text
const a = 1
\`\`\`
`;

const TABLE: TextTableContent = [
	[[chunk("Name")], [chunk("State")]],
	[[chunk("a worker with a long text to wrap")], [chunk("ready")]],
];

function chunk(text: string): { __isChunk: true; text: string } {
	return { __isChunk: true, text };
}

export const PNG: Uint8Array = Uint8Array.from(
	Buffer.from(
		"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4AWP4z8DwHwAFAAH/e+m+7wAAAABJRU5ErkJggg==",
		"base64",
	),
);

/** Every block element, some in several states, with a value for each of its options. */
export function sweptElements(renderer: CliRenderer): Swept[] {
	const styleOf = (color: string): SyntaxStyle =>
		SyntaxStyle.fromStyles({ default: { fg: RGBA.fromHex(color) } }, renderer.nativeScene);
	const syntaxStyle = styleOf("#aaaaaa");
	const otherStyle = styleOf("#00aaaa");
	// Its own instance, so that it is not the default one.
	const treeSitterClient = Object.create(getTreeSitterClient()) as CodeOptions["treeSitterClient"];

	const textarea: ValuesOf<TextareaOptions> = {
		textColor: "#00ff00",
		backgroundColor: "#0000ff",
		focusedTextColor: "#ff00ff",
		focusedBackgroundColor: "#222222",
		selectable: false,
		selectionBg: "#112233",
		selectionFg: "#445566",
		wrapMode: "char",
		tabIndicator: ">",
		tabIndicatorColor: "#ff00ff",
		attributes: 1,
		cursorColor: "#ff0000",
		cursorStyle: { style: "line", blinking: false },
		showCursor: false,
		scrollMargin: 0.4,
		scrollSpeed: 3,
		selectionOccupancy: "boundary",
		placeholder: "hint",
		placeholderColor: "#ff0000",
		keyBindings: [{ name: "x", action: "submit" }],
		keyAliasMap: { a: "b" },
		syntaxStyle: otherStyle,
		initialValue: "xyz",
	};
	const { initialValue: _initialValue, wrapMode: _wrapMode, ...inputStyle } = textarea;
	const input: Omit<ValuesOf<InputRenderableOptions>, "wrapMode"> = {
		...inputStyle,
		placeholder: "hint",
		value: "xyz",
		minLength: 2,
		maxLength: 2,
	};
	const code: ValuesOf<CodeOptions> = {
		...TEXT_STYLE,
		content: "let z",
		filetype: "typescript",
		syntaxStyle: otherStyle,
		conceal: false,
		drawUnstyledText: false,
		streaming: true,
		baseHighlight: "default",
		initialStyledText: new StyledText([chunk("first")]),
		treeSitterClient: treeSitterClient!,
	};
	const text: ValuesOf<TextOptions> = { ...TEXT_STYLE, content: "changed" };
	const tabs = "a\tb and more words, enough of them to wrap around the edge";
	const colors = { textColor: "#00ff00", backgroundColor: "#0000ff" };
	const textTable: ValuesOf<TextTableOptions> = {
		content: TABLE.slice(1),
		wrapMode: "none",
		columnWidthMode: "content",
		columnFitter: "balanced",
		columnAlignments: ["right", "right"],
		cellPadding: 1,
		cellPaddingX: 2,
		cellPaddingY: 1,
		columnGap: 2,
		showBorders: false,
		border: false,
		outerBorder: false,
		borderStyle: "double",
		borderColor: "#ff0000",
		borderBackgroundColor: "#00ff00",
		backgroundColor: "#0000ff",
		fg: "#ff00ff",
		bg: "#112233",
		attributes: 1,
		selectable: false,
		selectionBg: "#112233",
		selectionFg: "#445566",
	};

	return [
		{ tag: "box", base: { width: 14, height: 5 }, values: { ...BOX, ...LAYOUT } },
		{
			tag: "box",
			when: "with a border",
			base: { width: 14, height: 5, title: "a title", border: true },
			values: { ...BORDER, titleColor: "#ff00ff", titleAlignment: "right", focusable: true },
		},
		{
			tag: "box",
			when: "with border characters",
			base: { width: 14, height: 5, customBorderChars: BorderChars.heavy },
			values: { border: true, borderStyle: "double", borderColor: "#ff0000" },
		},
		{ tag: "box", when: "without a size", base: {}, values: { width: 21, height: 6 } },
		{
			tag: "box",
			when: "that shrinks by half",
			base: { flexShrink: 0.5 },
			values: { width: 21, height: 6 },
		},
		{
			tag: "box",
			when: "with a border style",
			base: { width: 14, height: 5, borderStyle: "double" },
			values: { border: false },
		},
		{
			tag: "box",
			when: "with rows that wrap",
			base: { height: 8, flexDirection: "row", flexWrap: "wrap", border: true, padding: 1 },
			values: { ...LAYOUT, columnGap: 2 },
		},
		{
			tag: "box",
			when: "that takes focus",
			base: { width: 14, height: 5, focusable: true, border: true, focusedBorderColor: "#00ff00" },
			values: { focused: true },
		},
		{
			tag: "scrollbox",
			base: { width: 14, height: 5 },
			values: {
				...BOX,
				...LAYOUT,
				focusable: false,
				...({
					scrollX: true,
					scrollY: false,
					stickyScroll: true,
					stickyStart: "bottom",
					viewportCulling: false,
					scrollAcceleration: new MacOSScrollAccel(),
					rootOptions: { backgroundColor: "#110000" },
					wrapperOptions: { backgroundColor: "#001100" },
					viewportOptions: { backgroundColor: "#000011", paddingTop: 1 },
					contentOptions: { backgroundColor: "#111100", paddingLeft: 1 },
					scrollbarOptions: { showArrows: true, trackOptions: { backgroundColor: "#111111" } },
					verticalScrollbarOptions: {
						arrowOptions: { foregroundColor: "#ff0000" },
						showArrows: true,
					},
					horizontalScrollbarOptions: { visible: true },
				} satisfies ValuesOf<ScrollBoxOptions, BoxOptions>),
			},
		},
		{
			tag: "scrollbox",
			when: "with a padding",
			base: { width: 14, height: 5, padding: 1, paddingLeft: 2 },
			values: { contentOptions: { paddingLeft: 3 }, paddingLeft: 4 },
		},
		{
			tag: "scrollbox",
			when: "with a padding of its content",
			base: { width: 14, height: 5, contentOptions: { padding: 3 } },
			values: { padding: 1 },
		},
		{
			tag: "scrollbox",
			when: "with paddings of its content",
			base: { width: 14, height: 5, contentOptions: { paddingX: 3, paddingY: 2 } },
			values: { paddingX: 1, paddingY: 1 },
		},
		{
			tag: "scrollbox",
			when: "with a padding on each side of its content",
			base: {
				width: 14,
				height: 12,
				contentOptions: { paddingTop: 2, paddingRight: 2, paddingBottom: 2, paddingLeft: 3 },
			},
			values: { paddingTop: 1, paddingRight: 1, paddingBottom: 1, paddingLeft: 2 },
		},
		{
			tag: "scrollbox",
			when: "with a border style",
			base: { width: 14, height: 5, borderStyle: "double" },
			values: { border: false },
		},
		{
			tag: "scrollbox",
			when: "with options for one bar",
			base: { width: 14, height: 5, verticalScrollbarOptions: { showArrows: false } },
			values: { scrollbarOptions: { showArrows: true } },
		},
		{
			tag: "scrollbox",
			when: "with arrows",
			base: { width: 14, height: 5, verticalScrollbarOptions: { showArrows: true } },
			values: { scrollbarOptions: { arrowOptions: { foregroundColor: "#ff0000" } } },
		},
		{
			tag: "scrollbox",
			when: "that scrolls both ways",
			base: {
				width: 14,
				height: 5,
				scrollX: true,
				contentOptions: { width: 30 },
				scrollbarOptions: { showArrows: true },
			},
			values: { horizontalScrollbarOptions: { showArrows: false } },
		},
		{
			tag: "scrollbox",
			when: "with options for both bars",
			base: { width: 14, height: 5, scrollbarOptions: { showArrows: true } },
			values: { verticalScrollbarOptions: { showArrows: false } },
		},
		{
			tag: "text",
			base: { content: tabs },
			values: { ...text, ...LAYOUT, focusable: true },
		},
		{
			tag: "text",
			when: "with tabs shown",
			base: { content: tabs, tabIndicator: ">" },
			values: { tabIndicatorColor: "#ff00ff" },
		},
		{
			tag: "input",
			base: { value: "a\tb" },
			values: { ...input, traits: TRAITS, focused: true, ...LAYOUT, focusable: false },
		},
		{
			tag: "input",
			when: "with focus",
			base: { value: "a\tb", focused: true },
			values: { ...colors, focusedTextColor: "#ff00ff", focusedBackgroundColor: "#222222" },
		},
		{ tag: "input", when: "below its limit", base: { value: "ab" }, values: { maxLength: 5 } },
		{
			tag: "textarea",
			base: { initialValue: tabs },
			values: { ...textarea, traits: TRAITS, focused: true, ...LAYOUT, focusable: false },
		},
		{
			tag: "textarea",
			when: "with tabs shown",
			base: { initialValue: tabs, tabIndicator: ">" },
			values: { tabIndicatorColor: "#ff00ff" },
		},
		{
			tag: "select",
			base: { options: CHOICES, height: 6 },
			values: {
				...LAYOUT,
				focusable: false,
				...({
					...CHOICE,
					options: CHOICES.slice(1),
					keyBindings: [{ name: "x", action: "move-down" }],
					selectedIndex: 1,
					descriptionColor: "#654321",
					showScrollIndicator: true,
					showSelectionIndicator: false,
					itemSpacing: 1,
					fastScrollStep: 2,
					font: "tiny",
				} satisfies ValuesOf<SelectRenderableOptions>),
			},
		},
		...(["select", "tab-select"] as const).flatMap((tag): Swept[] => [
			{
				tag,
				when: "with colors",
				base: { options: CHOICES, height: 6, ...colors },
				values: { focusedTextColor: "#ff00ff", focusedBackgroundColor: "#222222" },
			},
			{
				tag,
				when: "with colors for focus",
				base: {
					options: CHOICES,
					height: 6,
					focusedTextColor: "#ff00ff",
					focusedBackgroundColor: "#222222",
				},
				values: colors,
			},
		]),
		{
			tag: "tab-select",
			when: "with a height",
			base: { options: CHOICES, height: 6 },
			values: { showDescription: false, showUnderline: false },
		},
		{
			tag: "tab-select",
			base: { options: CHOICES },
			values: {
				...LAYOUT,
				focusable: false,
				...({
					...CHOICE,
					options: CHOICES.slice(1),
					keyBindings: [{ name: "x", action: "move-left" }],
					tabWidth: 8,
					showScrollArrows: false,
					showUnderline: false,
				} satisfies ValuesOf<TabSelectRenderableOptions>),
				// OpenTUI has it only as a method.
				selectedIndex: 1,
			},
		},
		{
			tag: "ascii-font",
			base: { text: "ab" },
			values: {
				...LAYOUT,
				focusable: true,
				...({
					text: "xyz",
					font: "block",
					color: "#ff0000",
					backgroundColor: "#0000ff",
					selectable: false,
					selectionBg: "#112233",
					selectionFg: "#445566",
				} satisfies ValuesOf<ASCIIFontOptions>),
			},
		},
		{
			tag: "code",
			base: { content: LONG, syntaxStyle },
			required: ["syntaxStyle"],
			values: { ...code, ...LAYOUT, focusable: true },
		},
		{
			tag: "code",
			when: "with tabs shown",
			base: { content: LONG, syntaxStyle, tabIndicator: ">" },
			values: { tabIndicatorColor: "#ff00ff" },
		},
		{
			tag: "code",
			when: "with highlights",
			base: { content: "let a", syntaxStyle, filetype: "javascript" },
			required: ["syntaxStyle"],
			values: { syntaxStyle: otherStyle },
		},
		{
			tag: "markdown",
			base: { content: MARKDOWN, syntaxStyle },
			required: ["syntaxStyle"],
			values: {
				...LAYOUT,
				focusable: true,
				...({
					content: "# Other",
					syntaxStyle: otherStyle,
					fg: "#00ff00",
					bg: "#0000ff",
					conceal: false,
					concealCode: true,
					taskMarkers: { unchecked: "[ ]", checked: "[x]" },
					streaming: true,
					tableOptions: { style: "columns" },
					renderBlock: () => undefined,
					inlineHook: (spans) => spans.map((span) => ({ ...span, text: span.text.toUpperCase() })),
					inlineHookFilter: ["bold"],
					extensions: ["math"],
					treeSitterClient: treeSitterClient!,
				} satisfies ValuesOf<MarkdownOptions>),
			},
		},
		{
			tag: "diff",
			base: { diff: PATCH, syntaxStyle, height: 10 },
			values: {
				...LAYOUT,
				focusable: true,
				...({
					diff: PATCH.replace("three", "four"),
					view: "split",
					syncScroll: true,
					fg: "#00ff00",
					filetype: "typescript",
					syntaxStyle: otherStyle,
					wrapMode: "none",
					conceal: true,
					selectionBg: "#112233",
					selectionFg: "#445566",
					showLineNumbers: false,
					lineNumberFg: "#ff0000",
					lineNumberBg: "#00ff00",
					gutter: { paddingLeft: 3, minDigits: 4 },
					addedBg: "#111111",
					removedBg: "#222222",
					contextBg: "#333333",
					addedContentBg: "#444444",
					removedContentBg: "#555555",
					contextContentBg: "#666666",
					addedSignColor: "#777777",
					removedSignColor: "#888888",
					addedLineNumberBg: "#999999",
					removedLineNumberBg: "#aaaaaa",
					treeSitterClient: treeSitterClient!,
				} satisfies ValuesOf<DiffRenderableOptions>),
			},
		},
		{
			tag: "diff",
			when: "in two columns",
			base: { diff: PATCH, syntaxStyle, height: 10, view: "split" },
			values: { wrapMode: "none", showLineNumbers: false, filetype: "typescript" },
		},
		{
			tag: "line-number",
			base: {},
			values: {
				...LAYOUT,
				focusable: true,
				...({
					fg: "#ff0000",
					bg: "#0000ff",
					minWidth: 8,
					paddingRight: 4,
					lineColors: new Map([[0, "#00ff00"]]),
					lineSigns: new Map([[1, { before: ">" }]]),
					lineNumberOffset: 10,
					hideLineNumbers: new Set([1]),
					lineNumbers: new Map([[0, 77]]),
					showLineNumbers: false,
				} satisfies Omit<
					ValuesOf<LineNumberOptions, Omit<RenderableOptions, "minWidth" | "paddingRight">>,
					// The element between its tags is the target.
					"target"
				>),
			},
		},
		{
			tag: "image",
			base: { width: 6, height: 3 },
			values: {
				...LAYOUT,
				focusable: true,
				...({
					source: PNG,
					fit: "fill",
					protocol: "kitty",
					crop: { left: 0, top: 0, width: 1, height: 1 },
				} satisfies ValuesOf<ImageRenderableOptions>),
			},
		},
		{
			tag: "video",
			base: { width: 6, height: 3 },
			values: {
				...LAYOUT,
				focusable: true,
				...({
					source: "no-such-file.mp4",
					fit: "fill",
					crop: { left: 0, top: 0, width: 1, height: 1 },
					autoplay: true,
					loop: true,
					audio: false,
					muted: true,
					volume: 0.5,
					avSyncOffsetMs: 20,
					maxFps: 12,
				} satisfies ValuesOf<VideoRenderableOptions>),
			},
		},
		{
			tag: "slider",
			base: { orientation: "horizontal", width: 20, height: 1, value: 25 },
			required: ["orientation"],
			values: {
				...LAYOUT,
				focusable: true,
				...({
					orientation: "vertical",
					value: 60,
					min: 10,
					max: 50,
					viewPortSize: 40,
					backgroundColor: "#0000ff",
					foregroundColor: "#ff0000",
				} satisfies ValuesOf<SliderOptions>),
			},
		},
		{
			tag: "slider",
			when: "with a thumb of its own",
			base: { orientation: "horizontal", width: 20, height: 1, viewPortSize: 30 },
			values: { min: 10, max: 50 },
		},
		{
			tag: "scrollbar",
			base: { orientation: "vertical", height: 8, scrollSize: 50, viewportSize: 20 },
			required: ["orientation"],
			values: {
				...LAYOUT,
				focusable: false,
				...({
					orientation: "horizontal",
					showArrows: true,
					arrowOptions: { foregroundColor: "#ff0000", attributes: 1 },
					trackOptions: { backgroundColor: "#ff0000" },
				} satisfies ValuesOf<ScrollBarOptions>),
				scrollSize: 80,
				viewportSize: 10,
				scrollPosition: 15,
				scrollStep: 7,
			},
		},
		{
			tag: "scrollbar",
			when: "with arrows",
			base: {
				orientation: "vertical",
				height: 8,
				scrollSize: 50,
				viewportSize: 20,
				showArrows: true,
			},
			values: {
				arrowOptions: { foregroundColor: "#ff0000", attributes: 1 },
				flexDirection: "column-reverse",
			},
		},
		{
			tag: "scrollbar",
			when: "that is horizontal, with arrows",
			base: {
				orientation: "horizontal",
				width: 20,
				scrollSize: 50,
				viewportSize: 20,
				showArrows: true,
			},
			values: { flexDirection: "row-reverse" },
		},
		{
			tag: "text-table",
			base: { content: TABLE },
			values: { ...textTable, ...LAYOUT, focusable: true },
		},
		{
			tag: "text-table",
			when: "with a padding",
			base: { content: TABLE, cellPadding: 1 },
			values: { cellPaddingX: 2, cellPaddingY: 0 },
		},
		{
			tag: "text-table",
			when: "with paddings of its own",
			base: { content: TABLE, cellPaddingX: 2, cellPaddingY: 0 },
			values: { cellPadding: 1 },
		},
		{
			tag: "frame-buffer",
			base: { width: 8, height: 3 },
			required: ["width", "height"],
			values: {
				...LAYOUT,
				focusable: true,
				...({ respectAlpha: true } satisfies ValuesOf<FrameBufferOptions>),
			},
		},
		{
			tag: "embedded-terminal",
			base: { width: 12, height: 4 },
			values: {
				...LAYOUT,
				focusable: false,
				...({
					cols: 20,
					rows: 6,
					maxScrollback: 5,
					transparentBackground: true,
					selectable: false,
				} satisfies ValuesOf<EmbeddedTerminalOptions>),
			},
		},
		{
			tag: "time-to-first-draw",
			base: {},
			values: {
				...LAYOUT,
				focusable: true,
				...({
					fg: "#ff0000",
					label: "Label",
					precision: 0,
				} satisfies ValuesOf<TimeToFirstDrawOptions>),
			},
		},
		{
			tag: "time-to-first-draw",
			when: "with a width",
			base: { width: 20 },
			values: { alignSelf: "flex-end" },
		},
	];
}
