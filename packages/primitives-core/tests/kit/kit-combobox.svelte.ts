// A ComboboxStore as Combobox.Root or Autocomplete.Root (the `autocomplete` variant) builds it, on
// the fake platform, with its props as `$state` and its bindings. `script` answers what the
// platform view reports and scripts the platform's form and list focus services.
import { flushSync, untrack } from "svelte";

import {
	type ComboboxPlatformView,
	ComboboxStore,
	type ComboboxStoreProps,
	type ComboboxVariant,
} from "../../src/components/combobox/index.js";
import { NULL_FIELD, NULL_FIELDSET, NULL_LABELABLE } from "../../src/foundation/form/index.js";
import {
	bound,
	type FormService,
	type PlatformTypes,
	REASONS,
} from "../../src/foundation/kernel/index.js";
import type { ListFocus } from "../../src/foundation/list/index.js";
import { PopupTree } from "../../src/foundation/popup-base/index.js";
import { changeDetails } from "./kit-details.js";
import { root } from "./kit-effects.svelte.js";
import { createFakePlatform } from "./kit-fake-platform.js";
import { intlLocale } from "./kit-intl-locale.js";
import { itemFacts, keyInput } from "./kit-list.js";
import { element, event } from "./kit-stand-ins.js";

type Props = ComboboxStoreProps<PlatformTypes> & { open: boolean | undefined; value: unknown };

/** The Root's props as the test writes them (the component's getters read them). */
export type AutocompleteProps = Record<keyof Props, unknown>;

/** What a test scripts: the platform view's answers, the form service and the list's focus. */
export interface ComboboxScript {
	readonly platformView?: Partial<ComboboxPlatformView<PlatformTypes>>;
	readonly form?: Partial<FormService<PlatformTypes>>;
	readonly listFocus?: Partial<ListFocus<PlatformTypes>>;
	/** The props the owner passes without binding them: the store's writes don't reach them. */
	readonly unbound?: readonly ("open" | "value" | "inputValue")[];
}

interface RenderedItem {
	readonly element: Element;
	readonly release: () => void;
}

function createStore(
	variant: ComboboxVariant,
	initial: Record<string, unknown>,
	script: ComboboxScript,
	listed?: (store: ComboboxStore<PlatformTypes>) => readonly unknown[],
) {
	const props = $state<Record<string, unknown>>({
		open: undefined,
		value: undefined,
		inputValue: undefined,
		rtl: false,
		...initial,
	});
	// Document order: the order `renderItems` last rendered the items in.
	const position = new Map<object, number>();
	const platform = createFakePlatform({
		order: { compare: (a, b) => (position.get(a) ?? -1) - (position.get(b) ?? -1) },
		locale: { collator: intlLocale.collator },
		form: script.form,
		events: { none: () => event("none") },
	});
	const write = (name: "open" | "value" | "inputValue", next: unknown) => {
		if (!script.unbound?.includes(name)) {
			props[name] = next;
		}
	};
	// Boundary: the test writes any prop; the store reads the ones it knows.
	const store = new ComboboxStore<PlatformTypes>(() => props as unknown as Props, {
		variant,
		open: bound(
			() => props.open as boolean | undefined,
			(next) => write("open", next),
		),
		value: bound(
			() => props.value,
			(next) => write("value", next),
		),
		inputValue: bound(
			() => props.inputValue as string | undefined,
			(next) => write("inputValue", next),
		),
		field: NULL_FIELD,
		fieldset: NULL_FIELDSET,
		labelable: NULL_LABELABLE,
		defaultId: "combobox",
		// The platform's focus moves nothing here.
		listFocus: { focusItem: () => () => {}, scrollItem: () => {}, ...script.listFocus },
		platformView: {
			inputText: () => null,
			positionerVisible: () => false,
			inlineInDialog: () => false,
			gridRow: () => null,
			inForm: () => false,
			keyboardClick: () => false,
			...script.platformView,
		},
		defaultPopupId: "popup",
		tree: new PopupTree(),
		nested: false,
		platform,
	});
	const rendered = new Map<unknown, RenderedItem>();
	/**
	 * Renders an item part per value, in this order, as the List renders them: a value already
	 * rendered keeps its element, one no longer given unmounts. Labels are the values as text.
	 */
	function renderItems(values: readonly unknown[]) {
		untrack(() => {
			for (const [value, item] of rendered) {
				if (!values.includes(value)) {
					item.release();
					rendered.delete(value);
					position.delete(item.element);
				}
			}
			values.forEach((value, index) => {
				const existing = rendered.get(value);
				if (existing) {
					position.set(existing.element, index);
					return;
				}
				const itemElement = element(String(value));
				position.set(itemElement, index);
				const release = store.collection.register(
					itemElement,
					{
						metadata: { value },
						facts: () => itemFacts({ label: String(value) }),
						// A virtualized list's item registers at its place among the values.
						index: store.virtualized ? index : undefined,
					},
					store.collection.createOwner(),
				);
				rendered.set(value, { element: itemElement, release });
			});
			store.collection.invalidate();
		});
	}

	root(() => {
		// The items render in the update that changes them, before the store's reactions run.
		if (listed) {
			$effect.pre(() => renderItems(listed(store)));
		}
		store.connect();
	});
	flushSync();

	/** The element `renderItems` rendered for `value`. */
	function itemElement(value: unknown): Element | undefined {
		return rendered.get(value)?.element;
	}

	return { props, store, platform, renderItems, itemElement };
}

/** A connected autocomplete store and its props; `initial` overrides the props' defaults. */
export function createAutocomplete(
	initial: Partial<AutocompleteProps> = {},
	script: ComboboxScript = {},
) {
	return createStore("autocomplete", initial, script);
}

/** A connected combobox store (Combobox.Root's variant) and its props. */
export function createCombobox(initial: Record<string, unknown> = {}, script: ComboboxScript = {}) {
	return createStore("combobox", initial, script);
}

/** How a test's combobox is laid out, beside the Root's props. */
export interface ComboboxLayout {
	/** The input sits inside the popup, which a trigger opens. */
	readonly insidePopup?: boolean;
	/** The values of the individually rendered items, without `items`, which may follow the store. */
	readonly rendered?: (store: ComboboxStore<PlatformTypes>) => readonly unknown[];
	/** The items render while closed (a kept-mounted portal). */
	readonly keepMounted?: boolean;
	/** Autocomplete.Root builds the store. */
	readonly autocomplete?: boolean;
}

/**
 * A combobox driven as its parts drive it on the web: the input reports its text, the List mounts
 * the items (the filtered ones with `items`), and the user types, presses keys and moves the
 * pointer. Each action settles the updates, microtasks and frames it causes.
 */
export function createComboboxUser(
	initial: Record<string, unknown> = {},
	layout: ComboboxLayout = {},
	script: ComboboxScript = {},
) {
	let shown: () => string | null = () => null;
	// What the List renders: the filtered items with `items`, else the app's own items.
	const listed = (combobox: ComboboxStore<PlatformTypes>) =>
		!(combobox.popup.mounted || combobox.inline || (layout.keepMounted ?? false))
			? []
			: combobox.derivesList
				? combobox.candidates
				: (layout.rendered?.(combobox) ?? []);
	const built = createStore(
		layout.autocomplete ? "autocomplete" : "combobox",
		initial,
		{ ...script, platformView: { inputText: () => shown(), ...script.platformView } },
		listed,
	);
	// Whether a popup's exit animation runs: the popup stays mounted meanwhile.
	let exiting = false;
	const { store, platform, renderItems } = built;
	const input = element("input");
	const trigger = element("trigger");
	const positioner = element("positioner");
	shown = () => (store.elements.input === null ? null : store.inputText);
	// An input inside the popup starts blank, as the Input part attaches it.
	if (layout.insidePopup && !store.inputQuery.hasInputValue) {
		store.steps.setInputValue("", changeDetails(REASONS.none));
	}
	store.elements.setInput(input, layout.insidePopup ?? false);
	if (layout.insidePopup) {
		store.elements.setTrigger(trigger);
	}
	const keyEvent = (key: string) => event("keydown", { key });

	/** The updates, microtasks and frames run until nothing is pending, rendering as they go. */
	function settle() {
		for (let round = 0; round < 5; round += 1) {
			flushSync();
			// Without animations the exit ends at once.
			if (!store.popup.open && store.popup.mounted && !exiting) {
				store.popup.unmount();
				flushSync();
			}
			const shows = store.popup.mounted || store.inline;
			if (shows !== (store.popup.positionerElement !== null)) {
				store.popup.setPositionerElement(shows ? positioner : null);
			}
			// The app's own items may come from plain variables, which no update follows.
			renderItems(listed(store));
			flushSync();
			platform.scheduler.runMicrotasks();
			flushSync();
			platform.scheduler.runFrames();
			flushSync();
			const { frames, microtasks } = platform.scheduler.pending;
			if (frames + microtasks === 0) {
				break;
			}
		}
	}

	// Every key on the input (or the trigger) reaches the list navigation first.
	function navigationKey(key: string) {
		store.listNavigation.triggerKeyDown(
			keyInput(key),
			{ trigger: layout.insidePopup && !store.popup.open ? trigger : input },
			keyEvent(key),
		);
	}

	/** The user edits the input to `text` (typed, unless autofill), as the Input reports it. */
	function edit(text: string, typed = true) {
		store.inputEditing.edit(text, { typed, disabled: false }, event("input"));
		settle();
	}

	return {
		...built,
		input,
		trigger,
		settle,
		edit,
		/** Holds the popup's exit (an animation runs), or ends it. */
		animateExit(running: boolean) {
			exiting = running;
			settle();
		},
		/** The user composes `text` (an IME), which the input commits when the composition ends. */
		compose(text: string) {
			store.inputEditing.compose(text, { typed: true, disabled: false }, event("input"));
			settle();
			store.steps.setInputValue(text, changeDetails(REASONS.inputChange, "compositionend"), {
				typed: true,
			});
			settle();
		},
		/** The user types `text` at the end of the input, one character at a time. */
		type(text: string) {
			for (const character of text) {
				navigationKey(character);
				edit(store.inputText + character);
			}
		},
		/** The user empties the input. */
		clear() {
			edit("");
		},
		/** A press on the input (outside the popup) or the trigger opens the popup. */
		pressOpen() {
			if (layout.insidePopup) {
				store.popup.setOpen(true, changeDetails(REASONS.triggerPress), {});
			} else {
				store.steps.requestOpen(true, changeDetails(REASONS.inputPress, "mousedown"));
			}
			settle();
		},
		/** A key on the input (or the trigger) that the list navigation reads. */
		key(key: string) {
			navigationKey(key);
			settle();
		},
		/** The pointer moves over the item holding `value`. */
		hover(value: unknown) {
			store.listNavigation.itemPointerMove(store.candidates.indexOf(value), event("mousemove"));
			settle();
		},
		/** The item holding `value` is pressed (a click, or a key's click). */
		press(value: unknown, by: Event = event("click")) {
			store.selectItem(value, by, null);
			settle();
		},
		/** Enter on the input: the highlighted item is clicked. */
		enter() {
			const index = store.activeIndex;
			if (index !== null) {
				store.selectItem(store.candidates[index], keyEvent("Enter"), null);
			}
			settle();
		},
		/** Escape closes the popup. */
		escape() {
			store.steps.requestOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
			settle();
		},
	};
}
