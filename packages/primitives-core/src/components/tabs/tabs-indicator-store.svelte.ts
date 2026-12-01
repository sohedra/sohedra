import type { PlatformTypes } from "../../foundation/kernel/index.js";
import type { TabsListStore } from "./tabs-list-store.svelte.js";
import type { TabsIndicatorState, TabsTabPosition, TabsTabSize } from "./tabs-types.js";

/**
 * What the platform measured of the active tab, relative to its list: its offset (left, top),
 * its size, and the list's scrollable extent.
 */
export interface TabsIndicatorMeasurement {
	/** The tab's offset from the list's left edge. */
	readonly left: number;
	/** The tab's offset from the list's top edge. */
	readonly top: number;
	/** The tab's width. */
	readonly width: number;
	/** The tab's height. */
	readonly height: number;
	/** The list's scrollable width. */
	readonly scrollWidth: number;
	/** The list's scrollable height. */
	readonly scrollHeight: number;
}

/** What an indicator is given once, when it is built. */
export interface TabsIndicatorStoreDeps<T extends PlatformTypes> {
	/** The list the indicator is in. */
	readonly list: TabsListStore<T>;
}

function sameMeasurement(
	a: TabsIndicatorMeasurement | null,
	b: TabsIndicatorMeasurement | null,
): boolean {
	if (a === b) {
		return true;
	}
	return (
		a !== null &&
		b !== null &&
		a.left === b.left &&
		a.top === b.top &&
		a.width === b.width &&
		a.height === b.height &&
		a.scrollWidth === b.scrollWidth &&
		a.scrollHeight === b.scrollHeight
	);
}

/**
 * The indicator's state: where the active tab is (from the platform's measurement) and whether
 * the indicator shows. It renders only while a tab value is selected, and shows once the
 * measured tab has a size.
 */
export class TabsIndicatorStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #list: TabsListStore<T>;

	// 3. Public state
	/** The last measurement of the active tab; `null` while no tab is active or measured. */
	#measurement: TabsIndicatorMeasurement | null = $state.raw(null);

	// `$derived.by` because `#list` is assigned in the constructor, after these initialisers.
	/** Whether the indicator renders: a value is selected. */
	readonly rendered: boolean = $derived.by(() => this.#list.root.value != null);
	/** The active tab's distances from the edges of its list. */
	readonly activeTabPosition: TabsTabPosition | null = $derived.by(() => {
		const m = this.#measurement;
		return m
			? {
					left: m.left,
					right: m.scrollWidth - m.left - m.width,
					top: m.top,
					bottom: m.scrollHeight - m.top - m.height,
				}
			: null;
	});
	/** The active tab's size. */
	readonly activeTabSize: TabsTabSize | null = $derived.by(() => {
		const m = this.#measurement;
		return m ? { width: m.width, height: m.height } : null;
	});
	/** Whether the indicator shows: the active tab has a size (the layout has settled). */
	readonly displayed: boolean = $derived.by(
		() =>
			this.activeTabSize !== null && this.activeTabSize.width > 0 && this.activeTabSize.height > 0,
	);
	/** Tabs.Indicator's state. */
	readonly state: TabsIndicatorState = $derived.by(() => ({
		orientation: this.#list.root.orientation,
		activeTabPosition: this.activeTabPosition,
		activeTabSize: this.activeTabSize,
		tabActivationDirection: this.#list.root.tabActivationDirection,
	}));

	/** Pure: reads no context. */
	constructor(deps: TabsIndicatorStoreDeps<T>) {
		this.#list = deps.list;
	}

	/** The list the indicator is in. */
	get list(): TabsListStore<T> {
		return this.#list;
	}

	// 4. Intents
	/** The platform measured the active tab (`null`: no tab is active, or the list is gone). */
	measured = (measurement: TabsIndicatorMeasurement | null): void => {
		if (!sameMeasurement(this.#measurement, measurement)) {
			this.#measurement = measurement;
		}
	};
}
