import { CollectionItem } from "../../foundation/collection/index.js";
import { bound, callUser, type PlatformTypes } from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import { type CollapsibleRootChangeEventDetails, CollapsibleStore } from "../collapsible/index.js";
import type { AccordionRootView } from "./accordion-store.svelte.js";
import type {
	AccordionItemChangeEventDetails,
	AccordionItemState,
	AccordionPanelState,
} from "./accordion-types.js";

/** The Accordion.Item props the store reads. */
export interface AccordionItemStoreProps<T extends PlatformTypes> {
	/** The item's value: the one the accordion's value holds while it is open. */
	readonly value: unknown;
	/** Whether the item ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Called with a proposed open state, before the accordion is asked. */
	readonly onOpenChange:
		| ((open: boolean, details: AccordionItemChangeEventDetails<T>) => void)
		| undefined;
}

/** The ids an item generates for the parts that don't set their own. */
export interface AccordionItemIds {
	/** The item's value when it has none. */
	readonly value: string;
	/** The trigger's id. */
	readonly trigger: string;
	/** The panel's id. */
	readonly panel: string;
}

/** What an item is given once, when it is built. */
export interface AccordionItemStoreDeps<T extends PlatformTypes> {
	/** The accordion the item belongs to. */
	readonly root: AccordionRootView<T>;
	/** The ids the item generated once. */
	readonly ids: AccordionItemIds;
}

/**
 * One accordion item: a collapsible whose open state is whether the accordion's value holds the
 * item's value. Opening or closing it calls the item's `onOpenChange`, then asks the accordion.
 */
export class AccordionItemStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => AccordionItemStoreProps<T>;
	readonly #root: AccordionRootView<T>;
	readonly #fallbackValue: string;

	// 2. Owned objects
	/** The item's collapsible: its open state, presence and panel id. */
	readonly collapsible: CollapsibleStore<T>;
	/** The item's place among the accordion's items, which gives its index. */
	readonly entry: CollectionItem<T>;

	// 3. State
	/**
	 * The trigger's id as registered: `undefined` falls back to the generated id, `null` means the
	 * trigger unmounted or renders no id.
	 */
	#registeredTriggerId: string | null | undefined = $state(undefined);

	/** The trigger's generated id, used until a trigger registers another. */
	readonly defaultTriggerId: string;
	// `$derived.by` because the inputs are assigned in the constructor, after these initialisers.
	/** The given value, else the generated one. */
	readonly value: unknown = $derived.by(() => this.#props().value ?? this.#fallbackValue);
	/** Whether the item ignores user interaction: its own prop or its accordion's. */
	readonly disabled: boolean = $derived.by(
		() => (this.#props().disabled ?? false) || this.#root.disabled,
	);
	/** Whether the item is open. */
	readonly open: boolean = $derived.by(() => this.#root.isOpen(this.value));
	/** The id the panel's `aria-labelledby` names; `undefined` while no trigger is mounted. */
	readonly triggerId: string | undefined = $derived.by(() =>
		this.#registeredTriggerId === null
			? undefined
			: (this.#registeredTriggerId ?? this.defaultTriggerId),
	);
	/** Accordion.Item's, Header's and Trigger's state. */
	readonly state: AccordionItemState = $derived.by(() => ({
		...this.#root.state,
		hidden: !this.open && !this.collapsible.mounted,
		// Guessed from render order until the item's element registers, so the server knows it too.
		index: this.entry.index,
		disabled: this.disabled,
		open: this.open,
	}));

	/** Pure: reads no context. The accordion's scheduler times the collapsible's presence. */
	constructor(props: () => AccordionItemStoreProps<T>, deps: AccordionItemStoreDeps<T>) {
		this.#props = props;
		this.#root = deps.root;
		this.#fallbackValue = deps.ids.value;
		this.defaultTriggerId = deps.ids.trigger;
		this.entry = new CollectionItem<T>(() => ({ metadata: null }), {
			collection: deps.root.collection,
		});
		// Always controlled by the accordion's value: the accordion writes it, never the item.
		this.collapsible = new CollapsibleStore<T>(
			() => ({ defaultOpen: undefined, onOpenChange: this.#onOpenChange, disabled: this.disabled }),
			{
				open: bound(
					() => this.open,
					() => {},
				),
				defaultPanelId: deps.ids.panel,
				scheduler: deps.root.scheduler,
			},
		);
	}

	/** The accordion the item belongs to. */
	get root(): AccordionRootView<T> {
		return this.#root;
	}

	/** Accordion.Panel's state: the item's, with the panel's transition status. */
	panelState(transitionStatus: TransitionStatus): AccordionPanelState {
		return { ...this.state, transitionStatus };
	}

	// 4. Intents
	/**
	 * A trigger mounted with `id` (`undefined`: the generated one; `null`: its element renders no
	 * id, so the panel names none). Returns its release, which marks the trigger unmounted unless
	 * another registered since.
	 */
	registerTrigger = (id: string | null | undefined): (() => void) => {
		if (id !== undefined) {
			this.#registeredTriggerId = id;
		} else if (this.#registeredTriggerId === null) {
			this.#registeredTriggerId = undefined;
		}
		return () => {
			if (this.#registeredTriggerId === id) {
				this.#registeredTriggerId = null;
			}
		};
	};

	/** The item's own `onOpenChange`, then the accordion's value change unless it canceled. */
	#onOpenChange = (open: boolean, details: CollapsibleRootChangeEventDetails<T>): void => {
		callUser(this.#props().onOpenChange, open, details);
		if (details.isCanceled) {
			return;
		}
		this.#root.setItemOpen(this.value, open, details);
	};

	// 5. Lifetime
	/** The collapsible's warnings and presence frames. Called once by Accordion.Item. */
	connect(): void {
		this.collapsible.connect();
	}
}
