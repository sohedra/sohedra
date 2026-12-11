import { untrack } from "svelte";

import { OrderedItems } from "../../foundation/collection/index.js";
import {
	DEFAULT_FIELD_ROOT_STATE,
	type FieldControlLink,
	type FieldRootState,
	type FieldRootView,
	type FieldsetView,
	LabelableControlId,
	type LabelableView,
} from "../../foundation/form/index.js";
import {
	type AnyPlatformEvent,
	bound,
	callUser,
	ClaimedValue,
	createChangeEventDetails,
	type KeyFacts,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import {
	type ListHighlightReport,
	type ListNavigation,
	type HighlightModality,
	type ItemEqualityComparer,
	ListValue,
} from "../../foundation/list/index.js";
import type { OpenChangeFacts } from "../../foundation/popup-base/index.js";
import {
	PopupStore,
	useTriggerRegistration,
	type PopupStoreKind,
} from "../../foundation/popup/index.js";
import type { PositionerStore, Side } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import { ComboboxAutocompleteValue } from "./combobox-autocomplete-value.svelte.js";
import { COMBOBOX_BEHAVIOR } from "./combobox-behavior.js";
import { ComboboxElements } from "./combobox-elements.svelte.js";
import { ComboboxForceMount } from "./combobox-force-mount.svelte.js";
import { ComboboxForm } from "./combobox-form.svelte.js";
import type { ComboboxHighlight } from "./combobox-highlight.svelte.js";
import { ComboboxInputEditing } from "./combobox-input-editing.js";
import { ComboboxItemPress } from "./combobox-item-press.js";
import { ComboboxItems } from "./combobox-items.svelte.js";
import { ComboboxNavigation } from "./combobox-navigation.js";
import { ComboboxQuery } from "./combobox-query.svelte.js";
import {
	autocompleteStaticItems,
	comboboxAutoHighlight,
	comboboxInstantType,
	comboboxListQuery,
	comboboxSelectionMode,
} from "./combobox-rules.js";
import { ComboboxSteps } from "./combobox-steps.js";
import { ComboboxTypeahead } from "./combobox-typeahead.svelte.js";
import type {
	AutocompleteMode,
	ComboboxArrowState,
	ComboboxAutoHighlightMode,
	ComboboxFilterFunction,
	ComboboxInputValue,
	ComboboxItemFacts,
	ComboboxListState,
	ComboboxPlatformView,
	ComboboxPopupState,
	ComboboxPositionerState,
	ComboboxRootHighlightEventDetails,
	ComboboxInputGroupState,
	ComboboxInputState,
	ComboboxSelectionMode,
	ComboboxStoreDeps,
	ComboboxStoreProps,
	ComboboxVariant,
	Details,
	OpenDetails,
	ComboboxIndices,
} from "./combobox-types.js";

// What the reference forwards to the popup: it carries no payload.
const NO_PAYLOAD = { payload: undefined };

// The binding an autocomplete's selection reads: it selects nothing.
const UNBOUND = bound<unknown>(
	() => undefined,
	() => {},
);

/**
 * A combobox's state, shared by its parts through the web's `ComboboxRootContext`: the open
 * pipeline, the input value and its query, the items and their filtering, the value and the
 * selected item, the highlighted item with list navigation and typeahead, and the field. Its
 * `autocomplete` variant selects nothing: the input's text is its value.
 */
export class ComboboxStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ComboboxStoreProps<T>;
	/** Which Root the store serves. */
	readonly variant: ComboboxVariant;
	/** The field the combobox is in. */
	readonly field: FieldRootView<T>;
	readonly #fieldset: FieldsetView;
	/** The labelable the combobox is in. */
	readonly labelable: LabelableView;
	/** What the combobox reads from the platform. */
	readonly platformView: ComboboxPlatformView<T>;

	// 2. Owned objects
	/** The popup: its open state and pipeline, its anchor and dismissal. */
	readonly popup: PopupStore<unknown, T, OpenDetails<T>, OpenChangeFacts>;
	/** The rendered items, in document order, with their values. */
	readonly collection: OrderedItems<T, ComboboxItemFacts>;
	/** The `items` prop, the filter and the filtered items. */
	readonly items: ComboboxItems;
	/** The value: which items hold it, how it submits. Autocomplete's holds nothing. */
	readonly selection: ListValue<T, Details<T>>;
	/** An autocomplete's value and inline completion; `null` for Combobox. */
	readonly autocomplete: ComboboxAutocompleteValue<T> | null;
	/** The input value and the query it filters by. */
	readonly inputQuery: ComboboxQuery<T>;
	/** The highlighted item. */
	readonly highlight: ComboboxHighlight<T>;
	/** The elements the parts find each other with. */
	readonly elements: ComboboxElements<T> = new ComboboxElements<T>();
	/** The combobox's id: a Field's control id, the prop, or generated. */
	readonly rootId: LabelableControlId;
	/** Combobox.Label's id, which it claims while in the document. */
	readonly labelId: ClaimedValue<string> = new ClaimedValue<string>();
	/** The value as its field sees it: the selection, or an autocomplete's input text. */
	readonly link: FieldControlLink<T>;
	/** Arrow-key and pointer navigation of the items, with focus kept on the input. */
	readonly listNavigation: ListNavigation<T>;
	/** Tells the app which item is highlighted (`onItemHighlighted`). */
	readonly highlightReport: ListHighlightReport<T>;
	/** The steps of the combobox's own changes: typing, selecting, closing and its cleanup. */
	readonly steps: ComboboxSteps<T>;
	/** How the combobox takes part in a form. */
	readonly form: ComboboxForm<T>;
	/** The list's highlight, selected index and keys. */
	readonly navigation: ComboboxNavigation<T>;
	readonly #typeahead: ComboboxTypeahead<T>;

	/** The presses the items follow together. */
	readonly itemPress: ComboboxItemPress<T> = new ComboboxItemPress<T>(this);
	/** What the input's keys and a press around it do. */
	readonly inputEditing: ComboboxInputEditing<T> = new ComboboxInputEditing<T>(this);
	readonly #forceMount: ComboboxForceMount = new ComboboxForceMount(this);

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** How the combobox selects: one value, several, or none (Autocomplete). */
	readonly mode: ComboboxSelectionMode = $derived.by(() =>
		comboboxSelectionMode(this.variant, this.#props().multiple ?? false),
	);
	/** Whether the combobox ignores user interaction: its own prop, its field's or its fieldset's. */
	readonly disabled: boolean = $derived.by(
		() => this.field.disabled || this.#fieldset.disabled || (this.#props().disabled ?? false),
	);
	readonly readOnly: boolean = $derived.by(() => this.#props().readOnly ?? false);
	/** Whether the combobox takes the user's changes: neither disabled nor read-only. */
	readonly interactive: boolean = $derived(!this.disabled && !this.readOnly);
	readonly required: boolean = $derived.by(() => this.#props().required ?? false);
	readonly grid: boolean = $derived.by(() => this.#props().grid ?? false);
	/** Whether the app virtualizes the items. */
	readonly virtualized: boolean = $derived.by(() => this.#props().virtualized ?? false);
	/** Whether the list is always rendered, without a popup. */
	readonly inline: boolean = $derived.by(() => this.#props().inline ?? false);
	readonly modal: boolean = $derived.by(() => this.#props().modal ?? false);
	readonly openOnInputClick: boolean = $derived.by(() => this.#props().openOnInputClick ?? true);
	readonly autoHighlight: ComboboxAutoHighlightMode = $derived.by(() =>
		comboboxAutoHighlight(this.#props().autoHighlight),
	);
	readonly highlightItemOnHover: boolean = $derived.by(
		() => this.#props().highlightItemOnHover ?? true,
	);
	readonly submitOnItemClick: boolean = $derived.by(() => this.#props().submitOnItemClick ?? false);
	/** Whether the list is exposed: open, or inline (always rendered). */
	readonly expanded: boolean = $derived.by(() => this.popup.open || this.inline);
	/** Whether the input sits inside the popup (a trigger opens it). */
	readonly inputInsidePopup: boolean = $derived.by(() => this.elements.inputInsidePopup);
	/** The values of the registered items by index. */
	readonly #registeredValues: readonly unknown[] = $derived.by(() => {
		const values: unknown[] = [];
		for (const entry of this.collection.entries) {
			values[entry.index] = entry.registration.metadata?.value;
		}
		return values;
	});
	/** Whether the Root derives the list (`items` or `filteredItems`): its values are the filtered ones. */
	readonly derivesList: boolean = $derived.by(
		() => this.items.hasItems || this.items.hasFilteredItemsProp,
	);
	/** The values of the list as rendered. */
	readonly values: readonly unknown[] = $derived.by(() =>
		this.items.hasItems ? this.items.filteredValues : this.#registeredValues,
	);
	/** The list's values for highlighting: the filtered ones when the Root derives the list. */
	readonly candidates: readonly unknown[] = $derived.by(() =>
		this.derivesList ? this.items.filteredValues : this.values,
	);
	/** The single selection's label, which the input shows while closed. */
	readonly selectedLabel: string = $derived.by(() =>
		this.mode === "single" ? this.items.label(this.selection.current) : "",
	);
	/** The filter the variant uses: `null` for an autocomplete's static items. */
	readonly filter: ComboboxFilterFunction | null | undefined = $derived.by(() =>
		this.autocomplete && autocompleteStaticItems(this.autocomplete.mode)
			? null
			: this.#props().filter,
	);
	/** The input value. */
	readonly inputValue: ComboboxInputValue = $derived.by(() => this.inputQuery.current);
	/** The query: an autocomplete's typed text, else the input's (frozen while closing). */
	readonly query: string = $derived.by(() =>
		this.autocomplete ? this.autocomplete.query : this.inputQuery.query,
	);
	/** Whether the query only shows the single selection's label, so nothing is filtered out. */
	readonly bypassFiltering: boolean = $derived.by(() => {
		const query = this.query;
		const label = this.selectedLabel.trim();
		return (
			this.mode === "single" &&
			!this.inputQuery.changedAfterOpen &&
			query !== "" &&
			label.length === query.length &&
			this.items.textFilter.contains(label, query)
		);
	});
	/**
	 * The query a keyboard or pointer highlight follows its item under when the results refresh:
	 * the selected label while an outside input shows it, else the query. `null` without item data
	 * or while the list is hidden.
	 */
	readonly listQuery: string | null = $derived.by(() =>
		comboboxListQuery({
			listed: this.derivesList && (this.popup.open || this.inline),
			showsLabel:
				this.mode === "single" &&
				!this.inputQuery.hasInputValue &&
				!this.inputInsidePopup &&
				!this.inputQuery.changedAfterOpen,
			selectedLabel: this.selectedLabel,
			query: this.query,
		}),
	);
	/** The query the items are filtered by. */
	readonly filterQuery: string = $derived.by(() => (this.bypassFiltering ? "" : this.query));
	/** Whether an autocomplete's owner holds its value. */
	readonly controlled: boolean = $derived.by(() => this.autocomplete?.controlled ?? false);
	/** Whether an outside input shows the single selection's label. */
	readonly inputMatchesSelectedValue: boolean = $derived.by(
		() =>
			this.mode === "single" &&
			!this.inputInsidePopup &&
			this.inputQuery.current === this.selectedLabel,
	);
	/** Whether the list shows no items. */
	readonly listEmpty: boolean = $derived.by(() =>
		this.derivesList ? this.items.filteredValues.length === 0 : this.collection.size === 0,
	);
	/** The side the popup is placed on, while it is mounted and positioned. */
	readonly popupSide: Side | null = $derived.by(() =>
		this.popup.mounted && this.popup.positionerElement
			? (this.popup.positionerClaim.current?.side ?? null)
			: null,
	);
	/** The input's `aria-labelledby`: a Field's label, else Combobox.Label. */
	readonly labelledBy: string | undefined = $derived.by(
		() => this.labelable.labelId ?? this.labelId.current,
	);
	/** Whether typing on a closed trigger selects: a single combobox that may change. */
	readonly typeaheadEnabled: boolean = $derived.by(
		() => !this.popup.open && !this.readOnly && !this.disabled && this.mode === "single",
	);
	/** Whether the items render while closed: force-mounted for typeahead and autofill. */
	readonly forceMounted: boolean = $derived.by(() => this.#forceMount.current);
	/** Whether the popup is open. */
	readonly open: boolean = $derived.by(() => this.popup.open);
	/** The popup's transition status. */
	readonly transitionStatus: TransitionStatus = $derived.by(() => this.popup.transitionStatus);
	/** The selected value. */
	readonly value: unknown = $derived.by(() => this.selection.current);
	/** Whether something is selected. */
	readonly hasSelectedValue: boolean = $derived.by(() => this.selection.hasSelectedValue);
	/** The serialized selected values (multiple mode). */
	readonly serializedSelection: readonly string[] = $derived.by(
		() => this.selection.serializedValues,
	);
	/** Compares an item's value with the selected value. */
	readonly isItemEqualToValue: ItemEqualityComparer = $derived.by(
		() => this.selection.isItemEqualToValue,
	);
	/** Turns a value into the string a form submits. */
	readonly itemToStringValue: ((value: unknown) => string) | undefined = $derived.by(
		() => this.selection.itemToStringValue,
	);
	/** Turns a value into its label. */
	readonly itemToStringLabel: ((value: unknown) => string) | undefined = $derived.by(
		() => this.items.itemToStringLabel,
	);
	/** Whether the Root has `items`. */
	readonly hasItems: boolean = $derived.by(() => this.items.hasItems);
	/** The input value as text. */
	readonly inputText: string = $derived.by(() => this.inputQuery.text);
	/** The query frozen while the popup closes, `null` once released. */
	readonly closeQuery: string | null = $derived.by(() => this.inputQuery.closeQuery);
	/** The field's state, which the input-like parts' styling hooks carry. */
	readonly fieldState: Readonly<FieldRootState> = $derived.by(() => this.field.state);
	/** The value the field validates: the selection, or an autocomplete's input text. */
	readonly fieldValue: unknown = $derived.by(() => this.form.fieldValue);
	/** Whether the input element submits the value (Autocomplete), not the hidden input. */
	readonly inputOwnsFormValue: boolean = $derived.by(() => this.form.inputOwnsFormValue);
	/** The element whose form an item press submits: the hidden input's, else the input's. */
	get formElement(): T["element"] | null {
		const hidden = this.elements.hiddenInput;
		return hidden !== null && this.platformView.inForm(hidden) ? hidden : this.elements.input;
	}
	/** The element a field focuses: the trigger while the input is inside the popup, or gone. */
	readonly focusElement: T["element"] | null = $derived.by(() =>
		this.elements.inputInsidePopup
			? this.elements.trigger
			: (this.elements.input ?? this.elements.trigger),
	);
	/** Combobox.InputGroup's state. */
	readonly inputGroupState: ComboboxInputGroupState = $derived.by(() => ({
		...this.field.state,
		open: this.popup.open,
		disabled: this.disabled,
		readOnly: this.readOnly,
		popupSide: this.popupSide,
		listEmpty: this.listEmpty,
		placeholder: this.mode !== "none" && !this.selection.hasSelectedValue,
	}));
	/** The input's `aria-autocomplete`: an autocomplete's mode, else `list`. */
	readonly ariaAutocomplete: AutocompleteMode = $derived.by(
		() => this.autocomplete?.mode ?? "list",
	);
	/** The List part's state. */
	readonly listState: ComboboxListState = $derived.by(() => ({ empty: this.listEmpty }));
	/** Whether the Portal renders: the popup is mounted, or force-mounted (hidden). */
	readonly portalMounted: boolean = $derived.by(
		() => this.popup.mounted || this.#forceMount.current,
	);
	/** What the Positioner places the popup against: the input (or its group), or the trigger. */
	readonly positionerAnchor: T["element"] | null = $derived.by(() =>
		this.inputInsidePopup
			? this.elements.trigger
			: (this.elements.inputGroup ?? this.elements.input),
	);
	/** Whether a modal popup's internal backdrop renders. */
	readonly internalBackdropMounted: boolean = $derived.by(() => this.popup.mounted && this.modal);
	/** Why the popup skips its transitions (`data-instant`). */
	readonly instant: ComboboxPopupState["instant"] = $derived.by(() =>
		comboboxInstantType(this.popup.instantType),
	);

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => ComboboxStoreProps<T>, deps: ComboboxStoreDeps<T>) {
		const { platform } = deps;
		const scheduler = platform.scheduler;
		this.#props = props;
		this.variant = deps.variant;
		this.field = deps.field;
		this.#fieldset = deps.fieldset;
		this.labelable = deps.labelable;
		this.platformView = deps.platformView;
		const kind: PopupStoreKind = {
			name: deps.variant === "autocomplete" ? "Autocomplete" : "Combobox",
			behavior: COMBOBOX_BEHAVIOR,
		};
		// The popup's one trigger is named by the combobox's id, which it reads from the start.
		this.rootId = new LabelableControlId(() => ({ id: props().id }), {
			labelable: deps.labelable,
			defaultId: deps.defaultId,
		});
		this.popup = new PopupStore(
			() => ({
				defaultOpen: props().defaultOpen,
				onOpenChange: props().onOpenChange,
				onOpenChangeComplete: props().onOpenChangeComplete,
				triggerId: this.id,
				defaultTriggerId: undefined,
			}),
			{
				...deps,
				kind,
				hooks: {
					open: () => !untrack(() => this.popup.open) && this.steps.opening(),
					close: ({ details }) => this.steps.closing(details),
					opened: ({ details }) => this.steps.opened(details),
					closed: ({ details }) => this.steps.closed(details),
					openChanged: (open) => this.steps.openChanged(open),
					unmounted: () => this.steps.unmounted(),
				},
				answers: {
					// An outside input's popup traps focus, which the input keeps meanwhile.
					focusManagerModal: () => !this.inputInsidePopup || this.modal,
					anchoredScrollLockEnabled: () => this.modal && this.popup.open,
				},
			},
		);
		this.collection = new OrderedItems<T, ComboboxItemFacts>({ order: platform.order });
		this.autocomplete =
			deps.variant === "autocomplete"
				? new ComboboxAutocompleteValue<T>(props, { value: deps.value, scheduler })
				: null;
		const autocomplete = this.autocomplete;
		// An autocomplete's own value stands for Combobox's selection.
		this.selection = new ListValue<T, Details<T>>(props, {
			name: kind.name,
			value: autocomplete ? UNBOUND : deps.value,
			list: this,
			field: deps.field,
			scheduler,
			noneDetails: (event) => createChangeEventDetails(REASONS.none, event),
			anyValueSelects: true,
		});
		const selection = this.selection;
		this.items = new ComboboxItems(props, this, { locale: platform.locale });
		const items = this.items;
		// An autocomplete's input shows its value (or its completion), and edits propose it.
		this.inputQuery = new ComboboxQuery<T>(
			autocomplete
				? () => ({ defaultInputValue: undefined, onInputValueChange: autocomplete.valueChange })
				: props,
			{
				name: kind.name,
				value: autocomplete
					? bound(
							() => autocomplete.inputValue,
							() => {},
						)
					: deps.inputValue,
				combobox: this.popup,
				selectedLabel: () =>
					selection.multiple || autocomplete ? "" : items.label(selection.current),
			},
		);
		this.navigation = new ComboboxNavigation<T>(props, {
			combobox: this,
			scheduler,
			focus: platform.focus.record,
			listFocus: deps.listFocus,
			changeEvent: deps.platform.events.none,
		});
		this.highlight = this.navigation.highlight;
		this.highlightReport = this.navigation.highlightReport;
		this.listNavigation = this.navigation.listNavigation;
		this.form = new ComboboxForm<T>(props, {
			combobox: this,
			field: deps.field,
			form: platform.form,
			selectionLink: this.selection.link,
		});
		this.link = this.form.link;
		this.steps = new ComboboxSteps<T>({
			combobox: this,
			changeEvent: deps.platform.events.none,
		});
		this.#typeahead = new ComboboxTypeahead<T>({ combobox: this, scheduler });
	}

	/** The highlighted item's index. */
	get activeIndex(): number | null {
		return this.highlight.current;
	}

	/** The selected item's index, which the list highlights when it opens. */
	get selectedIndex(): number | null {
		return this.navigation.selectedIndex;
	}

	/** The combobox's id. */
	get id(): string {
		return this.rootId.value;
	}

	/**
	 * Combobox.Input's state: `disabled` with its own prop; one inside the popup carries no
	 * field state.
	 */
	inputState(input: {
		readonly disabled: boolean;
		readonly insidePopup: boolean;
	}): ComboboxInputState {
		return {
			...(input.insidePopup ? DEFAULT_FIELD_ROOT_STATE : this.field.state),
			open: this.popup.open,
			disabled: input.disabled,
			readOnly: this.readOnly,
			popupSide: this.popupSide,
			listEmpty: this.listEmpty,
		};
	}

	/** Whether the item at `index` is highlighted. */
	isActive(index: number): boolean {
		return index !== -1 && this.highlight.current === index;
	}

	/** Whether `itemValue` is selected. */
	isSelected(itemValue: unknown): boolean {
		return this.selection.isSelected(itemValue);
	}

	/**
	 * The open state a press on the trigger asks for. A combobox never opens on hover or focus, so
	 * a press always toggles it, even when a key or typing opened it.
	 */
	pressOpen(): boolean {
		return !this.popup.open;
	}

	/** The Positioner part's state, from its measured `positioner`. */
	positionerState(positioner: PositionerStore<T>): ComboboxPositionerState {
		return {
			open: this.popup.open,
			side: positioner.side,
			align: positioner.align,
			anchorHidden: positioner.anchorHidden,
			empty: this.listEmpty,
			instant: this.instant,
		};
	}

	/** The Popup part's state, from its Positioner's measured `positioner`. */
	popupState(positioner: PositionerStore<T>): ComboboxPopupState {
		return { ...this.positionerState(positioner), transitionStatus: this.popup.transitionStatus };
	}

	/** The Arrow part's state, from its Positioner's measured `positioner`. */
	arrowState(positioner: PositionerStore<T>): ComboboxArrowState {
		return {
			open: this.popup.open,
			side: positioner.side,
			align: positioner.align,
			uncentered: positioner.arrowUncentered,
		};
	}

	// 4. Intents
	/**
	 * The list highlighted `itemValue` (`undefined` for none): the app hears of it, and an
	 * autocomplete's input may show it, unless the pointer made the highlight.
	 */
	itemHighlighted = (itemValue: unknown, details: ComboboxRootHighlightEventDetails<T>): void => {
		callUser(this.#props().onItemHighlighted, itemValue, details);
		if (!this.highlight.byPointer) {
			this.autocomplete?.highlighted(itemValue);
		}
	};

	/** The highlight is about to move by `input`: the report carries it as its reason. */
	moved = (input: HighlightModality, event: AnyPlatformEvent<T> | undefined): void => {
		this.highlightReport.moved(input, event);
	};

	/** An autocomplete's input proposes `next` as its value. */
	valueChange = (next: string, details: Details<T>): void => {
		this.autocomplete?.valueChange(next, details);
	};

	/** Writes an autocomplete's value the input already shows, without `onValueChange`. */
	assign = (next: unknown): void => {
		this.autocomplete?.assign(next);
	};

	/** Proposes `next` as the input value. */
	setInputValue = (next: string, details: Details<T>): void => {
		this.steps.setInputValue(next, details);
	};

	/** Proposes `next` as the selected value. */
	setSelectedValue = (next: unknown, details: Details<T>): boolean =>
		this.steps.setSelectedValue(next, details);

	/** An item was pressed: selects it. `href` is a pressed link's. */
	selectItem = (itemValue: unknown, event: AnyPlatformEvent<T>, href: string | null): void => {
		this.steps.selectItem(itemValue, event, href);
	};

	/** Submits the combobox's form (an item press with `submitOnItemClick`). */
	submitForm = (): void => this.form.submit();

	/**
	 * Highlights `activeIndex` (or none) moved by `input`; with `selectedIndex`, also sets the
	 * selected index.
	 */
	setIndices = (indices: ComboboxIndices<T>): void => this.navigation.setIndices(indices);

	/** Mounts the items (hidden) before the popup opens, so closed typeahead and autofill find them. */
	forceMount = (): void => this.#forceMount.forceMount();

	/** Autofill set `text` on the hidden input: the items may mount to match their labels. */
	forceMountItems = (text: string): void => this.#forceMount.forceMountItems(text);

	/**
	 * A key went down on the trigger: on a closed single combobox, typing selects the item it
	 * matches. Returns whether to stop the key.
	 */
	typeaheadKeyDown = (input: KeyFacts, event: PlatformEvent<T, typeof REASONS.none>): boolean =>
		this.#typeahead.keyDown(input, event);

	/** Focus left the trigger or the popup; `staysInside`: it moved to the other one. */
	typeaheadFocusOut = (staysInside: boolean): void => {
		this.#typeahead.focusOut(staysInside);
	};

	/**
	 * A text was set on the hidden input from outside (autofill, a script). Returns `false` when
	 * the input must show the combobox's value again.
	 */
	inputTextSet = (
		text: string,
		labelAt: (index: number) => string | null | undefined,
		event: PlatformEvent<T, typeof REASONS.none>,
	): boolean => this.form.inputText(text, labelAt, event);

	/** A form reset: the value goes back to its default without a change callback. */
	reset = (): void => {
		untrack(() => {
			if (this.autocomplete) {
				this.autocomplete.assign(untrack(() => this.#props().defaultValue) ?? "");
			} else {
				this.selection.reset();
			}
		});
		this.link.reset();
	};

	/**
	 * The press on the trigger that opened the popup was released: released outside while the
	 * input is inside the popup, it cancels the opening. Returns whether the popup closed.
	 */
	triggerReleased = (
		event: PlatformEvent<T, typeof REASONS.cancelOpen>,
		source: { readonly outside: boolean },
	): boolean =>
		source.outside &&
		untrack(() => this.inputInsidePopup) &&
		this.steps.requestOpen(false, createChangeEventDetails(REASONS.cancelOpen, event));

	/** Closes the popup from outside its parts: `close()` on the Root, which may run in an effect. */
	close = (event: PlatformEvent<T, typeof REASONS.imperativeAction>): void => {
		if (untrack(() => this.popup.open)) {
			this.steps.requestOpen(false, createChangeEventDetails(REASONS.imperativeAction, event));
		}
	};

	// 5. Lifetime
	/** Starts the store's effects. Called once by the Root. */
	connect(): void {
		this.popup.connect();
		this.inputQuery.connect();
		// An autocomplete's field sees its input text, through the form's own link.
		if (!this.autocomplete) {
			this.selection.connect();
		}
		this.rootId.connect();
		this.labelId.connect();
		this.collection.connect();
		this.navigation.connect();
		this.steps.connect();
		// After the steps: a highlight that follows its moved item is reported once, where it went.
		this.highlightReport.connect();
		// After the report: an owner's value written in the same update drops what it completed.
		this.autocomplete?.connect();
		this.form.connect();
		this.#typeahead.connect();
		this.itemPress.connect();
		// The popup is anchored to its reference element (the input, or the trigger), its one trigger.
		useTriggerRegistration<T, typeof NO_PAYLOAD>(() => ({
			popup: this.popup,
			id: this.id,
			element: this.elements.reference,
			data: NO_PAYLOAD,
		}));
		this.listNavigation.connect();
	}
}
