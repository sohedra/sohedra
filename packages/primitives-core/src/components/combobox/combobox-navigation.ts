import { untrack } from "svelte";

import type {
	AnyPlatformEvent,
	PlatformEvent,
	PlatformTypes,
	REASONS,
	Scheduler,
} from "../../foundation/kernel/index.js";
import {
	type HighlightInput,
	type ListFocus,
	ListHighlightReport,
	ListNavigation,
	type ListPopupView,
} from "../../foundation/list/index.js";
import { ComboboxHighlight } from "./combobox-highlight.svelte.js";
import { comboboxListNavigation } from "./combobox-rules.js";
import { ComboboxSelectedIndex } from "./combobox-selected-index.svelte.js";
import type { ComboboxStore } from "./combobox-store.svelte.js";

/** The Root props the navigation reads. */
export interface ComboboxNavigationProps {
	/** Whether the arrows wrap around the ends of the list. */
	readonly loopFocus: boolean | undefined;
	/** Whether the highlight stays when the pointer leaves the list. */
	readonly keepHighlight: boolean | undefined;
	/** Whether the text runs right to left. */
	readonly rtl: boolean | undefined;
}

/** A combobox, as its navigation reads it: the state it decides with. */
export type ComboboxNavigationComboboxPort<T extends PlatformTypes> = Pick<
	ComboboxStore<T>,
	| "autoHighlight"
	| "candidates"
	| "closeQuery"
	| "collection"
	| "disabled"
	| "elements"
	| "expanded"
	| "grid"
	| "inputInsidePopup"
	| "hasItems"
	| "highlightItemOnHover"
	| "inline"
	| "inputQuery"
	| "inputText"
	| "isItemEqualToValue"
	| "itemHighlighted"
	| "items"
	| "listQuery"
	| "mode"
	| "moved"
	| "open"
	| "platformView"
	| "popup"
	| "transitionStatus"
	| "value"
	| "values"
	| "derivesList"
>;

/** A move of the highlight (`activeIndex`, by `input`) and of the selected index. */
export interface ComboboxIndices<T extends PlatformTypes> {
	readonly activeIndex?: number | null;
	readonly selectedIndex?: number | null;
	readonly input?: HighlightInput;
	readonly event?: AnyPlatformEvent<T> | undefined;
}

/** What the navigation is given once, by its combobox. */
export interface ComboboxNavigationDeps<T extends PlatformTypes> {
	/** The combobox it belongs to. */
	readonly combobox: ComboboxNavigationComboboxPort<T>;
	/** The platform's frames and timers. */
	readonly scheduler: Scheduler;
	/** How the platform brings an item into view (focus stays on the input). */
	readonly listFocus: ListFocus<T>;
	/** The platform's event for a change no event caused. */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
}

/**
 * A combobox list's navigation: the highlighted item and the selected index it opens on, the
 * arrow keys and the pointer moving the highlight with focus kept on the input, and the report of
 * each highlight to the app.
 */
export class ComboboxNavigation<T extends PlatformTypes = PlatformTypes> {
	// 2. Owned objects
	/** The highlighted item. */
	readonly highlight: ComboboxHighlight<T>;
	/** Tells the app which item is highlighted (`onItemHighlighted`). */
	readonly highlightReport: ListHighlightReport<T>;
	/** Arrow-key and pointer navigation of the items. */
	readonly listNavigation: ListNavigation<T>;
	readonly #selectedIndex: ComboboxSelectedIndex;

	/** Pure: reads no context. */
	constructor(props: () => ComboboxNavigationProps, deps: ComboboxNavigationDeps<T>) {
		const { combobox, scheduler } = deps;
		this.#selectedIndex = new ComboboxSelectedIndex(combobox);
		this.highlight = new ComboboxHighlight<T>({ combobox, scheduler });
		const highlight = this.highlight;
		this.highlightReport = new ListHighlightReport<T>(
			() => ({
				onHighlight: combobox.itemHighlighted,
				isItemEqualToValue: combobox.isItemEqualToValue,
			}),
			{
				list: {
					// A kept-mounted dialog's close hides the list: its last items are no highlight.
					get activeIndex() {
						return highlight.hidden ? null : highlight.current;
					},
					valueAt: (index) => combobox.candidates[index],
				},
				changeEvent: deps.changeEvent,
				extra: (index) => ({ index: index ?? -1 }),
			},
		);
		const popup = combobox.popup;
		const listPopup: ListPopupView<T> = {
			get open() {
				return combobox.expanded;
			},
			get positionerElement() {
				return popup.positionerElement;
			},
			get activeIndex() {
				return highlight.current;
			},
			get anchorElement() {
				return combobox.elements.reference;
			},
			collection: combobox.collection,
			navigate: (index, input, event) => highlight.navigate(index, input, event),
			setOpen: (open, details, source) => popup.setOpen(open, details, source),
		};
		this.listNavigation = new ListNavigation<T>(
			() =>
				comboboxListNavigation({
					disabled: combobox.disabled,
					mode: combobox.mode,
					autoHighlight: combobox.autoHighlight,
					loopFocus: props().loopFocus ?? true,
					highlightItemOnHover: combobox.highlightItemOnHover,
					keepHighlight: props().keepHighlight ?? false,
					grid: combobox.grid,
					gridRowOf: (index) => {
						const element = combobox.collection.elementAt(index);
						return element === null ? undefined : combobox.platformView.gridRow(element);
					},
					highlighted: highlight.current !== null,
					inputInsidePopup: combobox.inputInsidePopup,
					rtl: props().rtl ?? false,
					selectedIndex: this.selectedIndex,
					queryChanged: combobox.inputQuery.changedAfterOpen,
				}),
			{ popup: listPopup, scheduler, focus: deps.listFocus },
		);
	}

	/** The selected item's index, which the list highlights when it opens. */
	get selectedIndex(): number | null {
		return this.#selectedIndex.current;
	}

	// 4. Commands
	/**
	 * Highlights `activeIndex` (or none) moved by `input`; with `selectedIndex`, also sets the
	 * selected index.
	 */
	setIndices = (indices: ComboboxIndices<T>): void => {
		untrack(() => {
			if (indices.selectedIndex !== undefined) {
				this.#selectedIndex.set(indices.selectedIndex);
			}
			if (indices.activeIndex !== undefined) {
				this.highlight.highlight(indices.activeIndex, indices.input, indices.event);
			}
		});
	};

	// 5. Lifetime
	/**
	 * Starts the selected index and the highlight. The store starts the report after its own
	 * reactions, and the keys last.
	 */
	connect(): void {
		this.#selectedIndex.connect();
		this.highlight.connect();
	}
}
