// Where Lynx's published types and the binding part. The generator stops when one of these no longer
// applies, so that a new version of the types says which to take out.

/** Elements an app doesn't write: the binding makes the first three, and a list shows only `<list-item>`. */
export const LEFT_OUT_ELEMENTS: readonly string[] = ["component", "page", "raw-text", "list-row"];

/** Attributes the binding types itself, and what Lynx calls legacy. */
export const LEFT_OUT_ATTRIBUTES: readonly string[] = [
	"class",
	"className",
	"cssAlignWithLegacyW3C",
	"enableLayoutOnly",
	"hidden",
	"style",
];

/** An attribute that takes another type than Lynx's types say, on every element that has it. */
export interface Retyped {
	readonly name: string;
	readonly from: string;
	readonly to: string;
}

export const RETYPED: readonly Retyped[] = [
	// Lynx's docs say `number`, and so do its platforms.
	{ name: "text-maxline", from: "string", to: `number | \`\${number}\`` },
	{ name: "text-maxlength", from: "string", to: `number | \`\${number}\`` },
	// The binding makes text of a number.
	{ name: "item-key", from: "string", to: "string | number" },
	// iOS reads a list, a part's role and then its states; Lynx's types allow one trait.
	{
		name: "accessibility-traits",
		from: `| 'text'
    | 'image'
    | 'button'
    | 'link'
    | 'header'
    | 'search'
    | 'selected'
    | 'playable'
    | 'keyboard'
    | 'summary'
    | 'disabled'
    | 'updating'
    | 'adjustable'
    | 'tabbar'
    | 'none'`,
		to: "AccessibilityTraits",
	},
];

/** An attribute Lynx's types lack. */
export interface Added {
	readonly elements: readonly string[];
	readonly name: string;
	readonly type: string;
	readonly doc: string;
}

export const ADDED: readonly Added[] = [
	{
		elements: ["overlay"],
		name: "events-pass-through",
		type: "boolean",
		doc: "Whether a touch outside the overlay's children reaches the page below it.",
	},
	{
		elements: ["input", "textarea"],
		name: "value",
		type: "string | number",
		doc: "The text in the field. Keep what the user types with `oninput`: `event.detail.value`.",
	},
];
