import { DEV } from "esm-env";

import { CollectionStore } from "../../foundation/collection/index.js";
import {
	type Bound,
	Controllable,
	type Orientation,
	type OrderService,
	type PlatformTypes,
	type Scheduler,
	warn,
	watch,
} from "../../foundation/kernel/index.js";
import type {
	AccordionRootChangeEventDetails,
	AccordionRootState,
	AccordionValue,
} from "./accordion-types.js";

/** The Accordion.Root props the store reads. */
export interface AccordionStoreProps<T extends PlatformTypes, Value> {
	/** The values of the items open at first. */
	readonly defaultValue: AccordionValue<Value> | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: AccordionValue<Value>, details: AccordionRootChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the accordion ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether several items may be open at once. */
	readonly multiple: boolean | undefined;
	/** The accordion's orientation, a styling hook only. */
	readonly orientation: Orientation | undefined;
	/** Whether closed panels stay in the document for find-in-page. */
	readonly hiddenUntilFound: boolean | undefined;
	/** Whether closed panels stay in the document. */
	readonly keepMounted: boolean | undefined;
}

/** What an accordion is given once, when it is built. */
export interface AccordionStoreDeps<T extends PlatformTypes, Value> {
	/** The `value` binding. */
	readonly value: Bound<AccordionValue<Value> | undefined>;
	/** The platform's document order, which sorts the items. */
	readonly order: OrderService<T>;
	/** The platform's frames, which time each item's presence. */
	readonly scheduler: Scheduler;
}

/**
 * The warning a panel gives when `hiddenUntilFound`, its own or the root's, overrides its own
 * `keepMounted={false}`. Each platform's Accordion.Panel hands it to its panel store.
 */
export const ACCORDION_PANEL_KEEP_MOUNTED_WARNING =
	"The `keepMounted={false}` prop on an `Accordion.Panel` is ignored when `hiddenUntilFound` is enabled on the panel or root, since the panel must remain mounted while closed.";

/** What an accordion's items and panels read of it, whatever its value type. */
export interface AccordionRootView<T extends PlatformTypes = PlatformTypes> {
	/** The items in document order, which gives each its index. */
	readonly collection: CollectionStore<T>;
	/** The platform's frames, which time the items' presence. */
	readonly scheduler: Scheduler;
	/** Whether the accordion ignores user interaction. */
	readonly disabled: boolean;
	/** Whether closed panels stay in the document. */
	readonly keepMounted: boolean;
	/** Whether closed panels stay in the document for find-in-page. */
	readonly hiddenUntilFound: boolean;
	/** Accordion.Root's state. */
	readonly state: AccordionRootState;
	/** Whether the item with `value` is open. */
	isOpen(value: unknown): boolean;
	/** The item with `value` asks to open or close; returns `false` when refused. */
	setItemOpen(value: unknown, open: boolean, details: AccordionRootChangeEventDetails<T>): boolean;
}

/**
 * An accordion: which items are open (the values of the open items), whether several may be open
 * at once, and what its items inherit (disabled, how closed panels stay in the document). Its
 * items register in `collection`, which gives each its index.
 */
export class AccordionStore<
	T extends PlatformTypes = PlatformTypes,
	Value = unknown,
> implements AccordionRootView<T> {
	// 1. Inputs
	readonly #props: () => AccordionStoreProps<T, Value>;

	// 2. Owned objects
	/** The open items' values: the `value` binding when controlled, else the store's own. */
	readonly #value: Controllable<AccordionValue<Value>>;
	/** The items, in document order. */
	readonly collection: CollectionStore<T>;

	// 3. State. `$derived.by` because `#props` is assigned in the constructor.
	/** The platform's frames, which the items' collapsibles take. */
	readonly scheduler: Scheduler;
	/** Whether the accordion ignores user interaction. */
	readonly disabled: boolean = $derived.by(() => this.#props().disabled ?? false);
	/** Whether several items may be open at once. */
	readonly multiple: boolean = $derived.by(() => this.#props().multiple ?? false);
	/** The accordion's orientation. */
	readonly orientation: Orientation = $derived.by(() => this.#props().orientation ?? "vertical");
	/** Whether closed panels stay in the document for find-in-page. */
	readonly hiddenUntilFound: boolean = $derived.by(() => this.#props().hiddenUntilFound ?? false);
	/** Whether closed panels stay in the document. */
	readonly keepMounted: boolean = $derived.by(() => this.#props().keepMounted ?? false);
	/** Accordion.Root's state. */
	readonly state: AccordionRootState<Value> = $derived.by(() => ({
		value: this.value,
		disabled: this.disabled,
		orientation: this.orientation,
	}));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => AccordionStoreProps<T, Value>, deps: AccordionStoreDeps<T, Value>) {
		this.#props = props;
		this.scheduler = deps.scheduler;
		// The store's own empty default: an unset binding is written with it and may mutate it, so
		// it is neither frozen nor shared (one array, so the default reads the same every time).
		const empty: AccordionValue<Value> = [];
		this.#value = new Controllable<AccordionValue<Value>>({
			source: deps.value,
			default: () => props().defaultValue ?? empty,
			name: "Accordion",
			state: "value",
		});
		this.collection = new CollectionStore<T>({ order: deps.order });
	}

	/** The values of the open items. */
	get value(): AccordionValue<Value> {
		return this.#value.current;
	}

	/** Whether the item with `value` is open. */
	isOpen(value: Value): boolean {
		return this.value.includes(value);
	}

	// 4. Intents
	/**
	 * The item with `value` asks to open or close. Single mode opens it alone, or closes it when it
	 * was the open one; multiple mode adds or removes it. Calls `onValueChange` first; returns
	 * `false` when it canceled or a function binding declined.
	 */
	setItemOpen = (
		value: Value,
		open: boolean,
		details: AccordionRootChangeEventDetails<T>,
	): boolean => {
		const current = this.value;
		let next: AccordionValue<Value>;
		if (!this.multiple) {
			next = current[0] === value ? [] : [value];
		} else if (open) {
			// Not `concat`: an item value can itself be an array, which `concat` would flatten.
			next = [...current, value];
		} else {
			next = current.filter((item) => item !== value);
		}
		return this.#value.set(next, details, this.#props().onValueChange);
	};

	// 5. Lifetime
	/** The value's and the root's development warnings. Called once by Accordion.Root. */
	connect(): void {
		this.#value.connect();
		if (DEV) {
			// Warns while `hiddenUntilFound` overrides the root's own `keepMounted={false}`.
			watch([() => this.hiddenUntilFound, () => this.#props().keepMounted], ([hidden, keep]) => {
				if (hidden && keep === false) {
					warn(
						"The `keepMounted={false}` prop on `Accordion.Root` is ignored when `hiddenUntilFound` is enabled, since panels must remain mounted while closed.",
					);
				}
			});
		}
		// The items keep their order when they move without remounting.
		this.collection.connect();
	}
}
