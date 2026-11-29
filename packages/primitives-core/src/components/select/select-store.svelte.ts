import { untrack } from "svelte";

import {
	CollectionStore,
	Typeahead,
	type TypeaheadList,
} from "../../foundation/collection/index.js";
import {
	type FieldRootView,
	LabelableControlId,
	type LabelableView,
} from "../../foundation/form/index.js";
import {
	type Bound,
	callUser,
	ClaimedValue,
	CommittedValue,
	createChangeEventDetails,
	type KeyInput,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	Timeout,
	watch,
} from "../../foundation/kernel/index.js";
import { ListNavigation, type ListPopupView } from "../../foundation/list/index.js";
import {
	type InteractionType,
	type OpenChangeSource,
	POPUP_BEHAVIOR,
	type PopupHooks,
	PopupStore,
	type PopupStoreDeps,
	type PopupStoreKind,
	type PopupStoreProps,
} from "../../foundation/popup/index.js";
import type { PositionerStore, Side } from "../../foundation/position/index.js";
import { SelectMouseUpStore } from "./select-mouse-up-store.svelte.js";
import { scrollArrowVisibility, selectPressOpen } from "./select-rules.js";
import type {
	SelectArrowState,
	SelectBackdropState,
	SelectIconState,
	SelectItemMetadata,
	SelectPopupState,
	SelectPositionerState,
	SelectValueState,
	SelectRootOpenChangeEventDetails,
} from "./select-types.js";
import { SelectValueStore, type SelectValueStoreProps } from "./select-value-store.svelte.js";

type Details<T extends PlatformTypes> = SelectRootOpenChangeEventDetails<T>;

/** The Select.Root props the store reads. The `open` and `value` bindings are deps. */
export interface SelectStoreProps<T extends PlatformTypes>
	extends PopupStoreProps<Details<T>>, SelectValueStoreProps<T> {
	/** The `id` prop: the select's id, unless its Field gives one. */
	readonly id: string | undefined;
	/** Whether the select ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the user may not choose another item. */
	readonly readOnly: boolean | undefined;
	/** Whether a value must be chosen before a form submits. */
	readonly required: boolean | undefined;
	/** Whether the open select locks the page scroll and blocks outside presses. */
	readonly modal: boolean | undefined;
	/** Whether moving the pointer over items highlights them. */
	readonly highlightItemOnHover: boolean | undefined;
}

/** What a select is given once, from around its Root. */
export interface SelectStoreDeps<T extends PlatformTypes> extends PopupStoreDeps<T> {
	/** The `value` binding. */
	readonly value: Bound<unknown>;
	/** The field the select is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The labelable the select is in: `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The select's id when neither the `id` prop nor a Field gives one. */
	readonly defaultId: string;
}

/** What the platform saw of a press on the trigger. */
export interface SelectTriggerPress {
	/** `mousedown` for a pointer press, `click` for one without a pointer (a key, a program). */
	readonly press: "mousedown" | "click";
	/** Whether the pressed element is the trigger the popup is anchored to. */
	readonly isAnchor: boolean;
}

const SELECT_KIND: PopupStoreKind = { name: "Select", behavior: POPUP_BEHAVIOR.select };

/**
 * A select's state, shared by its parts through the web's `SelectRootContext`: the open pipeline,
 * its value and selection, the highlighted item of its collection, list navigation and typeahead,
 * the elements its parts measure each other with, the scroll arrows and item-aligned placement,
 * and its field.
 */
export class SelectStore<T extends PlatformTypes = PlatformTypes> extends PopupStore<
	unknown,
	T,
	Details<T>,
	OpenChangeSource
> {
	// 1. Inputs
	readonly #props: () => SelectStoreProps<T>;
	/** The field the select is in. */
	readonly field: FieldRootView<T>;
	/** The labelable the select is in: a Field's label and description ids. */
	readonly labelable: LabelableView;

	/**
	 * What Select adds to the open pipeline: closing a closed select only reports the request, an
	 * item press closes past the popup's interactions, and a close by focus out or an outside press
	 * blurs the field.
	 */
	protected readonly hooks: PopupHooks<Details<T>, OpenChangeSource, this> = {
		close: ({ details }) => {
			// A press released outside after an outside press closed it: reported, nothing committed.
			if (!this.open) {
				details.preventUnmountOnClose = () => {};
				callUser(this.#props().onOpenChange, false, details);
				return false;
			}
		},
		closed: (_select, { details }) => {
			if (details.reason === REASONS.focusOut || details.reason === REASONS.outsidePress) {
				this.triggerBlurred();
			}
		},
		// An item press closes the select past the popup's interactions: the focus manager records
		// no close type for it.
		announces: ({ details }) => details.reason !== REASONS.itemPress,
		unmounted: () => {
			this.#activeIndex = null;
			this.#scrollUpVisible = false;
			this.#scrollDownVisible = false;
			this.#alignFallback = false;
		},
	};

	// 2. Owned objects
	/** The items of the popup, in document order, with their values. */
	readonly collection: CollectionStore<T, SelectItemMetadata<T>>;
	/** The value and the selection. */
	readonly selection: SelectValueStore<T>;
	/** The select's id: a Field's control id, the prop, or generated. */
	readonly rootId: LabelableControlId;
	/** Select.Label's id, which it claims while in the document. */
	readonly labelId: ClaimedValue<string> = new ClaimedValue<string>();
	/** The Positioner's `alignItemWithTrigger`, claimed while it is mounted. */
	readonly alignItemWithTriggerClaim: ClaimedValue<boolean> = new ClaimedValue<boolean>();
	/** Whether a mouse release over an item selects it. */
	readonly mouseUp: SelectMouseUpStore;
	/** Arrow-key and pointer navigation of the items. */
	readonly listNavigation: ListNavigation<T>;
	readonly #typeahead: Typeahead;
	readonly #typeaheadList: TypeaheadList;
	readonly #focusTimeout: Timeout;
	// How the popup was last opened, kept while it closes.
	readonly #lastOpenMethod = new CommittedValue<InteractionType | null>({ initial: null });

	#activeIndex: number | null = $state(null);
	#forceMount = $state(false);
	#alignFallback = $state(false);
	#triggerElement: T["element"] | null = $state.raw(null);
	#valueElement: T["element"] | null = $state.raw(null);
	#listElement: T["element"] | null = $state.raw(null);
	#scrollUpVisible = $state(false);
	#scrollDownVisible = $state(false);
	#scrollArrows = $state(0);
	// Bookkeeping nothing renders: whether a typeahead session is in progress.
	#typing = false;

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the select ignores user interaction: its own prop or its field's. */
	readonly disabled: boolean = $derived.by(
		() => this.field.disabled || (this.#props().disabled ?? false),
	);
	/** Whether the user may not choose another item. */
	readonly readOnly: boolean = $derived.by(() => this.#props().readOnly ?? false);
	/** Whether a value must be chosen before a form submits. */
	readonly required: boolean = $derived.by(() => this.#props().required ?? false);
	/** Whether the open select locks the page scroll and blocks outside presses. */
	readonly modal: boolean = $derived.by(() => this.#props().modal ?? true);
	/** Whether moving the pointer over items highlights them. */
	readonly highlightItemOnHover: boolean = $derived.by(
		() => this.#props().highlightItemOnHover ?? true,
	);
	/** The submitted name: the Field's, else the select's own. */
	readonly formName: string | undefined = $derived.by(() => this.field.name ?? this.#props().name);
	/** The select's id. */
	readonly id: string = $derived.by(() => this.rootId.value);
	/** How the popup was opened, kept while it closes. */
	readonly renderedOpenMethod: InteractionType | null = $derived.by(
		() => super.openMethod ?? this.#lastOpenMethod.current,
	);
	/**
	 * Whether the selected item is lined up over the trigger: asked by the Positioner, not opened
	 * by touch, and not fallen back to normal positioning in this opening.
	 */
	readonly alignItemWithTriggerActive: boolean = $derived.by(
		() =>
			this.mounted &&
			(this.alignItemWithTriggerClaim.current ?? false) &&
			!this.#alignFallback &&
			this.renderedOpenMethod !== "touch",
	);
	/** The side the popup is placed on, while it is mounted and positioned. */
	readonly popupSide: Side | null = $derived.by(() =>
		this.mounted && this.positionerElement ? (this.positionerClaim.current?.side ?? null) : null,
	);
	/** The trigger's `aria-labelledby`: a Field's label, else Select.Label. */
	readonly labelledBy: string | undefined = $derived.by(
		() => this.labelable.labelId ?? this.labelId.current,
	);
	/** Whether the Portal renders: mounted, or force-mounted so closed typeahead finds the items. */
	readonly portalMounted: boolean = $derived.by(() => this.mounted || this.#forceMount);
	/** Whether the Positioner renders the internal backdrop: a mounted modal select. */
	readonly internalBackdropMounted: boolean = $derived.by(() => this.mounted && this.modal);
	/** Whether the page scroll is locked: an open select that is modal or aligned. */
	readonly anchoredScrollLockEnabled: boolean = $derived.by(
		() => (this.alignItemWithTriggerActive || this.modal) && this.open,
	);
	/** Whether typing jumps to an item: highlighting it while open, selecting it while closed. */
	readonly typeaheadEnabled: boolean = $derived.by(
		() => !this.disabled && (this.open || (!this.readOnly && !this.selection.multiple)),
	);
	/** Whether scroll arrows are rendered (the list then hides its own scrollbar). */
	readonly hasScrollArrows: boolean = $derived(this.#scrollArrows > 0);
	/** Whether the Popup's focus management is off: while unmounted. */
	readonly focusManagerDisabled: boolean = $derived.by(() => !this.mounted);
	/** Whether the Positioner lets pointer input through: while closed. */
	readonly positionerIgnoresPointer: boolean = $derived.by(() => !this.open);
	/** Whether the Positioner is `inert`: while closed, so a closing select takes no focus. */
	readonly positionerInert: boolean = $derived.by(() => !this.open);
	/** A select's popup never traps focus. */
	readonly focusManagerModal = false;
	/** Hovering never opens a select. */
	readonly hoverPopupEnabled = false;
	/** Hovering never closes a select. */
	readonly closeDelay = 0;
	/** The Backdrop part's state. */
	readonly backdropState: SelectBackdropState = $derived.by(() => ({
		open: this.open,
		transitionStatus: this.transitionStatus,
	}));
	/** The Value part's state. */
	readonly valueState: SelectValueState = $derived.by(() => ({
		value: this.selection.current,
		placeholder: !this.selection.hasSelectedValue,
	}));
	/** The Icon part's state. */
	readonly iconState: SelectIconState = $derived.by(() => ({ open: this.open }));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => SelectStoreProps<T>, deps: SelectStoreDeps<T>) {
		super(props, { ...deps, kind: SELECT_KIND });
		const scheduler = deps.platform.scheduler;
		this.#props = props;
		this.field = deps.field;
		this.labelable = deps.labelable;
		this.#focusTimeout = new Timeout(scheduler);
		this.mouseUp = new SelectMouseUpStore(() => ({ open: this.open }), { scheduler });
		const collection = new CollectionStore<T, SelectItemMetadata<T>>({
			order: deps.platform.order,
		});
		this.collection = collection;
		this.selection = new SelectValueStore<T>(props, {
			value: deps.value,
			select: this,
			field: deps.field,
			scheduler,
		});
		this.rootId = new LabelableControlId(() => ({ id: props().id }), {
			labelable: deps.labelable,
			defaultId: deps.defaultId,
		});
		this.listNavigation = new ListNavigation<T>(
			() => ({
				enabled: !this.disabled,
				focusItemOnHover: this.highlightItemOnHover,
				selectedIndex: this.selection.selectedIndex,
			}),
			// Boundary: `Omit` over the open details' reason union loses that list navigation's two
			// reasons are among the select's, so `setOpen` doesn't match `ListPopupView`'s.
			{ popup: this as unknown as ListPopupView<T>, scheduler },
		);
		// Typeahead skips the items disabled by attribute.
		this.#typeahead = new Typeahead(
			() => ({
				disabledIndices: (index) => collection.facts(index)?.disabled === true,
				onTyping: (typing) => {
					this.#typing = typing;
				},
			}),
			{ scheduler },
		);
		// It matches the hidden, force-mounted items of a closed select too, so it ignores
		// visibility and native state. The getters live in an object literal, with its own `this`.
		const select = () => this;
		this.#typeaheadList = {
			get size() {
				return collection.size;
			},
			facts(index) {
				const info = collection.facts(index);
				return info && { ...info, hidden: false, nativelyDisabled: false };
			},
			get activeIndex() {
				return select().activeIndex;
			},
			get selectedIndex() {
				return select().selection.selectedIndex;
			},
			get open() {
				return untrack(() => select().open);
			},
		};
	}

	/** How the popup was opened, kept while it closes: the focus manager and scroll lock read it. */
	override get openMethod(): InteractionType | null {
		return this.renderedOpenMethod;
	}

	/** The highlighted item's index. */
	get activeIndex(): number | null {
		return this.#activeIndex;
	}

	/** Whether the items render although the popup is closed. */
	get forceMount(): boolean {
		return this.#forceMount;
	}

	/** Whether a typeahead session is in progress (Space then types instead of pressing). */
	get typing(): boolean {
		return this.#typing;
	}

	/** The trigger element, while attached (the popup's anchor even before the first opening). */
	get triggerElement(): T["element"] | null {
		return this.#triggerElement;
	}

	/** Select.Value's element, which item-aligned placement lines the selected text up with. */
	get valueElement(): T["element"] | null {
		return this.#valueElement;
	}

	/** Select.List's element, when rendered (it then scrolls instead of the popup). */
	get listElement(): T["element"] | null {
		return this.#listElement;
	}

	/** Whether the up scroll arrow shows. */
	get scrollUpArrowVisible(): boolean {
		return this.#scrollUpVisible;
	}

	/** Whether the down scroll arrow shows. */
	get scrollDownArrowVisible(): boolean {
		return this.#scrollDownVisible;
	}

	/** The hidden input's id: only an unnamed single select's, so a native label can find it. */
	get hiddenInputId(): string | undefined {
		const name = this.selection.multiple ? undefined : this.formName;
		return name == null ? `${this.id}-hidden-input` : undefined;
	}

	/** The id of the element that holds the items: the List's, or the Popup's without one. */
	get listId(): string {
		return `${this.id}-list`;
	}

	/** Whether the item at `index` is highlighted. */
	isActive(index: number): boolean {
		return index !== -1 && this.#activeIndex === index;
	}

	/** The text element of the item at `index` (Select.ItemText), if rendered. */
	textElementAt(index: number | null): T["element"] | null {
		return index == null ? null : (this.collection.metadata(index)?.textElement ?? null);
	}

	/** The side a part inside the Positioner renders: `none` while the selected item is aligned. */
	renderedSide(side: Side): Side | "none" {
		return this.alignItemWithTriggerActive ? "none" : side;
	}

	/** The Positioner part's state, from its measured `positioner`. */
	positionerState(positioner: PositionerStore<T>): SelectPositionerState {
		return {
			open: this.open,
			side: this.renderedSide(positioner.side),
			align: positioner.align,
			anchorHidden: positioner.anchorHidden,
		};
	}

	/** The Popup part's state, from its Positioner's measured `positioner`. */
	popupState(positioner: PositionerStore<T>): SelectPopupState {
		return {
			open: this.open,
			transitionStatus: this.transitionStatus,
			side: this.renderedSide(positioner.side),
			align: positioner.align,
		};
	}

	/** The Arrow part's state, from its Positioner's measured `positioner`. */
	arrowState(positioner: PositionerStore<T>): SelectArrowState {
		return {
			open: this.open,
			side: this.renderedSide(positioner.side),
			align: positioner.align,
			uncentered: positioner.arrowUncentered,
		};
	}

	/**
	 * The open state a press on the trigger asks for: opens the popup, or closes it when a press
	 * opened it (see {@link selectPressOpen}). Read when the press starts.
	 */
	pressOpen(press: SelectTriggerPress): boolean {
		return untrack(() =>
			selectPressOpen(this.open, press.isAnchor, this.openEventType, press.press),
		);
	}

	/** Hovering never opens a select. */
	triggerHoverEnabled(): boolean {
		return false;
	}

	/** A select's trigger renders no focus guards. */
	hasTriggerFocusGuards(): boolean {
		return false;
	}

	/** The Popup's initial focus: the popup's first tabbable element, or the popup itself. */
	resolveInitialFocus<Target>(initialFocus: Target | undefined): Target | true {
		return initialFocus === undefined ? true : initialFocus;
	}

	// 4. Intents
	/** The trigger's element, or `null` once it is gone. */
	setTriggerElement = (element: T["element"] | null): void => {
		this.#triggerElement = element;
	};

	/** Select.Value's element, or `null` once it is gone. */
	setValueElement = (element: T["element"] | null): void => {
		this.#valueElement = element;
	};

	/** Select.List's element, or `null` once it is gone. */
	setListElement = (element: T["element"] | null): void => {
		this.#listElement = element;
	};

	/** The scroller measured these sizes at `scrollTop`: the scroll arrows its position calls for. */
	measureScrollArrows = (scrollHeight: number, clientHeight: number, scrollTop: number): void => {
		const { up, down } = scrollArrowVisibility(scrollHeight, clientHeight, scrollTop);
		this.#scrollUpVisible = up;
		this.#scrollDownVisible = down;
	};

	/** The registered items changed while aligned: the scroll arrows hide until measured again. */
	hideScrollArrows = (): void => {
		this.#scrollUpVisible = false;
		this.#scrollDownVisible = false;
	};

	/** A scroll arrow mounted. Returns its unregistration. */
	registerScrollArrow = (): (() => void) => {
		untrack(() => (this.#scrollArrows += 1));
		return () => {
			this.#scrollArrows = Math.max(0, untrack(() => this.#scrollArrows) - 1);
		};
	};

	/** Highlights the item at `index` (or none). */
	setActiveIndex = (index: number | null): void => {
		this.#activeIndex = index;
	};

	/** List navigation moved the highlight; a closing popup keeps its highlight while it animates. */
	navigate = (index: number | null): void => {
		if (index === null && !untrack(() => this.open)) {
			return;
		}
		this.#activeIndex = index;
	};

	/**
	 * A key went down on the trigger or the popup: typing jumps to an item, highlighting it while
	 * open and selecting it while closed. Returns whether to stop the key.
	 */
	typeaheadKeyDown = (input: KeyInput, event: PlatformEvent<T, typeof REASONS.none>): boolean => {
		if (!untrack(() => this.typeaheadEnabled)) {
			return false;
		}
		const result = this.#typeahead.keyDown(input, this.#typeaheadList);
		if (result.match === null) {
			return result.stop;
		}
		if (untrack(() => this.open)) {
			this.#activeIndex = result.match;
		} else {
			const value = this.selection.valueAt(result.match);
			this.selection.setValue(value, createChangeEventDetails(REASONS.none, event));
		}
		return result.stop;
	};

	/** Focus left the trigger or the popup; `staysInside`: it moved to the other one. */
	typeaheadFocusOut = (staysInside: boolean): void => {
		if (untrack(() => this.typeaheadEnabled)) {
			this.#typeahead.focusOut(staysInside);
		}
	};

	/** Mounts the items (hidden) before the popup opens, so closed typeahead and autofill find them. */
	forceMountItems = (): void => {
		this.#forceMount = true;
	};

	/** Item-aligned placement didn't fit: this opening uses normal positioning. */
	fallBackToAnchoredPosition = (): void => {
		this.#alignFallback = true;
	};

	/**
	 * The popup was placed aligned with the trigger: with nothing selected or highlighted, the first
	 * item is highlighted (when hovering highlights), as the pointer may already rest on it.
	 */
	alignedOpened = (): void => {
		untrack(() => {
			if (
				this.highlightItemOnHover &&
				this.selection.selectedIndex === null &&
				this.#activeIndex === null &&
				this.collection.elementAt(0) != null
			) {
				this.#activeIndex = 0;
			}
		});
	};

	/**
	 * The trigger took focus: an item-aligned popup, which covers it, closes; the items mount (a
	 * task later, so the focus doesn't render them).
	 */
	triggerFocused = (event: PlatformEvent<T, typeof REASONS.none>): void => {
		if (untrack(() => this.open && this.alignItemWithTriggerActive)) {
			this.setOpen(false, createChangeEventDetails(REASONS.none, event));
		}
		this.#focusTimeout.start(0, this.forceMountItems);
	};

	/**
	 * An item was pressed: toggles it in a multiple select, else selects it and closes. Refused
	 * while disabled or read-only (a forced-open popup still receives presses).
	 */
	pressItem = (itemValue: unknown, event: PlatformEvent<T, typeof REASONS.itemPress>): boolean => {
		if (untrack(() => this.disabled || this.readOnly)) {
			return false;
		}
		const next = this.selection.pressedValue(itemValue);
		const changed = this.selection.setValue(
			next,
			createChangeEventDetails(REASONS.itemPress, event),
		);
		if (!untrack(() => this.selection.multiple)) {
			this.setOpen(false, createChangeEventDetails(REASONS.itemPress, event));
		}
		return changed;
	};

	/**
	 * A text was set on the hidden input from outside (autofill, a script): selects the item it
	 * names. Refused while disabled or read-only, for a text that names no item, and in multiple
	 * mode. Returns `false` when the input must show the select's value again.
	 */
	inputText = (
		text: string,
		labelAt: (index: number) => string | null | undefined,
		event: PlatformEvent<T, typeof REASONS.none>,
	): boolean => {
		const selection = this.selection;
		if (text === untrack(() => selection.serializedValue)) {
			return true;
		}
		if (untrack(() => this.disabled || this.readOnly)) {
			return false;
		}
		return selection.autofill(text, labelAt, event);
	};

	/**
	 * Focus left the select (not into its popup): the field is touched and no longer focused, and
	 * validates in `onBlur` mode.
	 */
	triggerBlurred = (): void => {
		untrack(() => this.selection.link.blur(this.selection.current));
	};

	/** Closes the popup from outside its parts: `close()` on the Root. */
	close = (event: PlatformEvent<T, typeof REASONS.imperativeAction>): void => {
		if (untrack(() => this.open)) {
			this.setOpen(false, createChangeEventDetails(REASONS.imperativeAction, event));
		}
	};

	// 5. Lifetime
	/** Starts the store's effects. Called once by Select.Root. */
	override connect(): void {
		super.connect();
		this.selection.connect();
		this.rootId.connect();
		this.mouseUp.connect();
		this.listNavigation.connect();
		this.#lastOpenMethod.follow(() => this.renderedOpenMethod);
		// A typing session ends when the popup opens or closes, or the selection changes; a closed
		// select with a selection keeps typing from it.
		watch([() => this.open, () => this.selection.selectedIndex], ([open, selectedIndex]) =>
			this.#typeahead.openChanged(open, selectedIndex),
		);
		// Pending timers never outlive the select.
		$effect(() => () => {
			this.#focusTimeout.clear();
			this.#typeahead.stop();
		});
	}
}
