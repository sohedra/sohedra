/** What the terminal can't read off an item's box, so its part says. */
export interface ItemOwnFacts {
	/** Whether the item is disabled. */
	readonly disabled: boolean;
	/** Whether focus passes it over: a disabled item that takes none. */
	readonly unfocusable?: boolean | undefined;
	/** The text typeahead matches. */
	readonly label: string | undefined;
	/** Whether the item is its component's active one (the selected tab). */
	readonly active?: boolean | undefined;
}
