// The elements a component writes, by tag, as data: what each holds and which events it takes.
// The renderer makes their OpenTUI objects (../renderer/make.ts), and the compile step checks a
// component's markup against them before it runs.

/**
 * What an element holds: `runs`, elements and text, the text in anonymous `<text>`s; `inline`,
 * only text and inline elements; `elements`, elements and no text.
 */
export type Content = "runs" | "inline" | "elements";

/** What an element is. */
export interface ElementInfo {
	/** Whether it goes in a `<text>`, as a text node, instead of being a renderable of its own. */
	readonly inline: boolean;
	readonly content: Content;
	/** The events it takes, by OpenTUI's name (`onMouseDown`); Svelte passes each without `on`. */
	readonly events: ReadonlySet<string>;
}

/** The events of every renderable (`RenderableOptions`). */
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
];

/** The events of an edited text (`EditBufferOptions`, `TextareaOptions`). */
const EDIT_EVENTS = ["onContentChange", "onCursorChange", "onSubmit"];

/** A block element: a renderable, taking every renderable's events and `events` of its own. */
function block(content: Content, events: string[] = []): ElementInfo {
	return { inline: false, content, events: new Set([...RENDERABLE_EVENTS, ...events]) };
}

/** An inline element is a text node, which holds text and has no events. */
const INLINE: ElementInfo = { inline: true, content: "inline", events: new Set() };

/** The element a component mounts into: the renderer's root, or a renderable an app gave. */
export const ROOT: ElementInfo = block("runs");

/** Every element a component can write, by tag. */
export const ELEMENTS: ReadonlyMap<string, ElementInfo> = new Map([
	["box", block("runs")],
	["scrollbox", block("runs")],
	["text", block("inline")],
	// `onChange`, `onInput`, an input's `onSubmit` and `onSelect` are the events `setRenderableProp`
	// gives these elements.
	["input", block("elements", [...EDIT_EVENTS, "onChange", "onInput"])],
	["textarea", block("elements", EDIT_EVENTS)],
	["select", block("elements", ["onChange", "onSelect"])],
	["tab-select", block("elements", ["onChange", "onSelect"])],
	["ascii-font", block("elements")],
	// A code element's callbacks change what it shows: the handler's result is the answer.
	["code", block("elements", ["onHighlight", "onChunks"])],
	["markdown", block("elements")],
	["diff", block("elements")],
	["line-number", block("elements")],
	["span", INLINE],
	["b", INLINE],
	["i", INLINE],
	["u", INLINE],
	["a", INLINE],
	["br", INLINE],
]);
