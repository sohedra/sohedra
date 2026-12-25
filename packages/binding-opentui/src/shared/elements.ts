/**
 * What an element takes between its tags. `runs`: elements and text, each run of text in an
 * anonymous `<text>`. `inline`: text and inline elements. `lines`: one element with lines of text,
 * such as `<code>`. `none`: nothing.
 */
export type Content = "runs" | "inline" | "lines" | "none";

/** What the build and the renderer both know of an element. */
export interface ElementInfo {
	/** It goes in a `<text>` and has no box of its own. */
	readonly inline: boolean;
	readonly content: Content;
	/** Its events by OpenTUI's names (`onMouseDown`); null takes any, as nothing is known of them. */
	readonly events: ReadonlySet<string> | null;
	/** Callbacks whose result OpenTUI uses. Svelte would drop the result of an event's handler. */
	readonly answers: ReadonlySet<string>;
}

/** The build gives an answering callback this prefix, so that Svelte takes it for an attribute. */
export const ANSWER_PREFIX = "answer-";

const RENDERABLE_EVENTS = [
	"onMouse",
	"onMouseDown",
	"onMouseUp",
	"onMouseMove",
	"onMouseDrag",
	"onMouseDragEnd",
	"onMouseDrop",
	"onMouseScroll",
	"onMouseOver",
	"onMouseOut",
	"onKeyDown",
	"onPaste",
	"onSizeChange",
	"onFocus",
	"onBlur",
];

const EDIT_EVENTS = ["onContentChange", "onCursorChange", "onSubmit"];

function block(content: Content, events: string[] = [], answers: string[] = []): ElementInfo {
	return {
		inline: false,
		content,
		events: new Set([...RENDERABLE_EVENTS, ...events]),
		answers: new Set(answers),
	};
}

const INLINE: ElementInfo = {
	inline: true,
	content: "inline",
	events: new Set(),
	answers: new Set(),
};

export type BuiltInTag =
	| "box"
	| "scrollbox"
	| "text"
	| "input"
	| "textarea"
	| "select"
	| "tab-select"
	| "ascii-font"
	| "code"
	| "markdown"
	| "diff"
	| "line-number"
	| "image"
	| "video"
	| "slider"
	| "scrollbar"
	| "text-table"
	| "frame-buffer"
	| "embedded-terminal"
	| "time-to-first-draw"
	| "span"
	| "b"
	| "strong"
	| "i"
	| "em"
	| "u"
	| "a"
	| "br";

/** OpenTUI's elements by tag. An app adds its own with `extend`, which the build can't know. */
export const ELEMENTS: Readonly<Record<BuiltInTag, ElementInfo>> = {
	box: block("runs"),
	scrollbox: block("runs"),
	text: block("inline"),
	input: block("none", [...EDIT_EVENTS, "onChange", "onInput"]),
	textarea: block("none", EDIT_EVENTS),
	select: block("none", ["onChange", "onSelect"]),
	"tab-select": block("none", ["onChange", "onSelect"]),
	"ascii-font": block("none"),
	code: block("none", [], ["onHighlight", "onChunks"]),
	markdown: block("none"),
	diff: block("none"),
	"line-number": block("lines"),
	image: block("none", ["onLoad", "onError"]),
	video: block("none", [
		"onReady",
		"onError",
		"onEnd",
		"onPlay",
		"onPause",
		"onSeek",
		"onTimeUpdate",
	]),
	slider: block("none", ["onChange"]),
	scrollbar: block("none", ["onChange"]),
	"text-table": block("none"),
	"frame-buffer": block("none"),
	"embedded-terminal": block("none", ["onData", "onTerminalResize", "onScreenChange"]),
	"time-to-first-draw": block("none"),
	span: INLINE,
	b: INLINE,
	strong: INLINE,
	i: INLINE,
	em: INLINE,
	u: INLINE,
	a: INLINE,
	br: INLINE,
};

/** What is known of `tag`; undefined for one OpenTUI has not. */
export function elementInfo(tag: string): ElementInfo | undefined {
	return Object.hasOwn(ELEMENTS, tag) ? ELEMENTS[tag as BuiltInTag] : undefined;
}

/** Whether `tag` can be an element an app added: such a tag has a hyphen, as on the web. */
export function isCustomTag(tag: string): boolean {
	return tag.includes("-") && elementInfo(tag) === undefined;
}

/** Whether a text shows nothing in a run of its own. A no-break space does, as on the web. */
export function isBlank(text: string): boolean {
	return !/[^ \t\n\r\f]/.test(text);
}
