// The `items` shapes a list's label rules read: labels by value, labelled items, or groups of them.

/** An item of `items` given as an array: its value and the label the trigger shows for it. */
export interface LabeledItem {
	readonly value: unknown;
	readonly label: unknown;
}

/** A group of `items`: any fields, with the group's own `items`. */
export interface ItemGroup<Item = unknown> {
	readonly [key: string]: unknown;
	readonly items: readonly Item[];
}

/**
 * The `items` prop: labels by value (a record), labelled items, or groups of labelled items. A
 * label is text, or anything the Value part can render.
 */
export type LabeledItems =
	| Readonly<Record<string, unknown>>
	| readonly LabeledItem[]
	| readonly ItemGroup<LabeledItem>[];
