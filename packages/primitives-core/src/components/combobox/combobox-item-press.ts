import type { AnyPlatformEvent, PlatformTypes } from "../../foundation/kernel/index.js";
import { watch } from "../../foundation/kernel/index.js";

/** What the press bookkeeping reads of its combobox. */
export interface ComboboxItemPressView {
	readonly open: boolean;
}

/**
 * The presses a combobox's items follow together, which nothing renders: the key that clicked the
 * highlighted item, which its selection reports, and the item a primary pointer last went down
 * on, which tells a click from a drag released on another item.
 */
export class ComboboxItemPress<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #combobox: ComboboxItemPressView;

	// 2. Owned objects
	#selectionEvent: AnyPlatformEvent<T> | null = null;
	#pressedItem: T["element"] | null = null;

	/** Pure: reads no context. */
	constructor(combobox: ComboboxItemPressView) {
		this.#combobox = combobox;
	}

	// 4. Commands
	/** The highlighted item is clicked for the key `event`, which its selection reports. */
	keySelecting = (event: AnyPlatformEvent<T> | null): void => {
		this.#selectionEvent = event;
	};

	/** The event of the key that clicked the highlighted item, once. */
	takeSelectionEvent = (): AnyPlatformEvent<T> | null => {
		const event = this.#selectionEvent;
		this.#selectionEvent = null;
		return event;
	};

	/** A primary pointer went down on the item `element`. */
	pressStarted = (element: T["element"] | null): void => {
		this.#pressedItem = element;
	};

	/** The item a primary pointer last went down on, which a release forgets. */
	takePressedItem = (): T["element"] | null => {
		const element = this.#pressedItem;
		this.#pressedItem = null;
		return element;
	};

	// 5. Lifetime
	/** Forgets a press when the popup closes. */
	connect(): void {
		// A close forgets an item press that never got its release, so a later drag onto that item
		// still selects it.
		watch(
			() => this.#combobox.open,
			(open) => {
				if (!open) {
					this.#pressedItem = null;
				}
			},
		);
	}
}
