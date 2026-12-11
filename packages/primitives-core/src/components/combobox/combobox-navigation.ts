import { untrack } from "svelte";

import type { PlatformTypes } from "../../foundation/kernel/index.js";
import {
	ListHighlightReport,
	ListNavigation,
	type ListPopupView,
} from "../../foundation/list/index.js";
import { ComboboxHighlight } from "./combobox-highlight.svelte.js";
import { comboboxListNavigation } from "./combobox-rules.js";
import { ComboboxSelectedIndex } from "./combobox-selected-index.svelte.js";
import type {
	ComboboxNavigationProps,
	ComboboxIndices,
	ComboboxNavigationDeps,
} from "./combobox-types.js";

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
		const { combobox, scheduler, focus } = deps;
		this.#selectedIndex = new ComboboxSelectedIndex(combobox);
		this.highlight = new ComboboxHighlight<T>({ combobox, scheduler, focus });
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
			{ popup: listPopup, scheduler, focus: deps.listFocus, focusRecord: focus },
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
