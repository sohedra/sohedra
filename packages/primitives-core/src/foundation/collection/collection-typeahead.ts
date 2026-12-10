import { type KeyInput, type Scheduler, Timeout } from "../kernel/index.js";
import { type DisabledIndices, isCharacterKey, isIndexDisabled } from "./collection-rules.js";
import type { NavigableList } from "./collection-types.js";

/** How long a typed string lasts without another key, in milliseconds. */
const RESET_MS = 750;

/** What a typeahead reads of its component, when a key is typed. */
export interface TypeaheadProps {
	/** Items typeahead skips, besides hidden and natively disabled ones. */
	readonly disabledIndices?: DisabledIndices | undefined;
	/** Called with whether a typing session is in progress (a Space then continues it). */
	readonly onTyping?: ((typing: boolean) => void) | undefined;
}

/** What a typeahead is given once. */
export interface TypeaheadDeps {
	/** The platform's scheduler, which ends a session after a pause. */
	readonly scheduler: Scheduler;
}

/** What a typeahead keypress reads of its list. */
export interface TypeaheadList extends NavigableList {
	/** The highlighted index. */
	readonly activeIndex: number | null;
	/** The selected index, where the list has one. */
	readonly selectedIndex: number | null;
	/** Whether the list's popup is open. */
	readonly open: boolean;
}

/** What a keypress did: whether the platform stops the event, and the index it matched. */
export interface TypeaheadResult {
	readonly stop: boolean;
	readonly match: number | null;
}

const NO_MATCH: TypeaheadResult = { stop: false, match: null };
// The explicit `disabledIndices` only: visibility and native state are checked on the list.
const EMPTY_LIST: NavigableList = { size: 0, facts: () => undefined };

/**
 * Typing to jump to an item: characters typed within a pause build a string matched against the
 * items' labels, case-insensitively, from the item after the current one; typing the same first
 * letter again cycles through the items that start with it. The store that owns it feeds it keys
 * with its own list view.
 */
export class Typeahead {
	readonly #props: () => TypeaheadProps;
	readonly #timeout: Timeout;
	// Bookkeeping nothing renders: the typed string, where the session started, the last match.
	#string = "";
	#prevIndex: number | null = -1;
	#matchIndex: number | null = null;

	constructor(props: () => TypeaheadProps, deps: TypeaheadDeps) {
		this.#props = props;
		this.#timeout = new Timeout(deps.scheduler);
	}

	/** Whether a typed string is pending. */
	get typing(): boolean {
		return this.#string !== "";
	}

	#onTyping(typing: boolean): void {
		this.#props().onTyping?.(typing);
	}

	#isAvailable(list: NavigableList, index: number): boolean {
		const info = list.facts(index);
		if (info && (info.hidden || info.nativelyDisabled)) {
			return false;
		}
		const disabledIndices = this.#props().disabledIndices;
		return disabledIndices == null || !isIndexDisabled(EMPTY_LIST, index, disabledIndices);
	}

	#matchingIndex(list: NavigableList, string: string, startIndex: number): number {
		if (list.size === 0) {
			return -1;
		}
		const start = ((startIndex % list.size) + list.size) % list.size;
		const lower = string.toLowerCase();
		for (let offset = 0; offset < list.size; offset += 1) {
			const index = (start + offset) % list.size;
			const text = list.facts(index)?.label;
			if (text?.toLowerCase().indexOf(lower) === 0 && this.#isAvailable(list, index)) {
				return index;
			}
		}
		return -1;
	}

	// Cycling through items with the same first letter, unless an available label starts with a
	// double letter ("llama").
	#allowsRapidSuccession(list: NavigableList): boolean {
		for (let index = 0; index < list.size; index += 1) {
			const text = list.facts(index)?.label;
			if (
				text &&
				this.#isAvailable(list, index) &&
				text[0]?.toLowerCase() === text[1]?.toLowerCase()
			) {
				return false;
			}
		}
		return true;
	}

	/** A key went down while the list or its trigger has focus. */
	keyDown = (input: KeyInput, list: TypeaheadList): TypeaheadResult => {
		let stop = false;
		if (this.#string.length > 0 && input.key === " ") {
			// Space continues the session in progress.
			stop = true;
			this.#onTyping(true);
		}
		if (this.#string.length > 0 && this.#string[0] !== " ") {
			if (this.#matchingIndex(list, this.#string, 0) === -1 && input.key !== " ") {
				this.#onTyping(false);
			}
		}
		if (!isCharacterKey(input)) {
			return stop ? { stop, match: null } : NO_MATCH;
		}
		if (list.open && input.key !== " ") {
			stop = true;
			this.#onTyping(true);
		}
		const isNewSession = this.#string === "";
		if (isNewSession) {
			this.#prevIndex = list.selectedIndex ?? list.activeIndex ?? -1;
		}
		if (this.#allowsRapidSuccession(list) && this.#string === input.key) {
			this.#string = "";
			this.#prevIndex = this.#matchIndex;
		}
		this.#string += input.key;
		this.#timeout.start(RESET_MS, () => {
			this.#string = "";
			this.#prevIndex = this.#matchIndex;
			this.#onTyping(false);
		});
		const prevIndex = isNewSession
			? (list.selectedIndex ?? list.activeIndex ?? -1)
			: this.#prevIndex;
		const index = this.#matchingIndex(list, this.#string, (prevIndex ?? 0) + 1);
		if (index !== -1) {
			this.#matchIndex = index;
			return { stop, match: index };
		}
		if (input.key !== " ") {
			this.#string = "";
			this.#onTyping(false);
		}
		return { stop, match: null };
	};

	/**
	 * Focus left the list or its trigger. `staysInside`: it moved between the trigger and the popup,
	 * which keeps the session going; anywhere else ends it.
	 */
	focusOut = (staysInside: boolean): void => {
		if (staysInside) {
			return;
		}
		this.#timeout.clear();
		this.#string = "";
		this.#prevIndex = this.#matchIndex;
		this.#onTyping(false);
	};

	/**
	 * The list opened or closed, or its selection changed: the session and the last match are
	 * forgotten, unless the list closed with a selected item, which a closed list keeps typing from.
	 */
	openChanged = (open: boolean, selectedIndex: number | null): void => {
		if (!open && selectedIndex !== null) {
			return;
		}
		this.#timeout.clear();
		this.#matchIndex = null;
		if (this.#string !== "") {
			this.#string = "";
			this.#onTyping(false);
		}
	};

	/** Clears the pending reset: the list's owner unmounted. */
	stop = (): void => {
		this.#timeout.clear();
	};
}
