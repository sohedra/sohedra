/** What a row has for each attribute its list gives Lynx, when the app doesn't set it. */
export const UNSET_ROW_ATTRIBUTES = {
	"full-span": false,
	"sticky-top": false,
	"sticky-bottom": false,
	"estimated-main-axis-size-px": -1,
	recyclable: true,
} as const;

/** Whether Lynx reads the `<list-item>` attribute from its list, before the row is made. */
export function isRowAttribute(name: string): boolean {
	return name === "item-key" || name in UNSET_ROW_ATTRIBUTES;
}

/** The row's key for the `item-key` an app wrote, which Lynx takes only as text; `null` for none. */
export function rowKey(value: unknown): string | null {
	if (typeof value === "number") return String(value);
	return typeof value === "string" && value !== "" ? value : null;
}

/** The key of the row that `element` is in a list; `null` when the list can't show it. */
export function rowKeyOf(element: {
	readonly tag: string;
	readonly attributes?: ReadonlyMap<string, unknown>;
}): string | null {
	return element.tag === "list-item" ? rowKey(element.attributes?.get("item-key")) : null;
}
