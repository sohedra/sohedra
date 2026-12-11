// A filterable menu driven as a user drives Menu.Input and its items: the input's keys and edits,
// the pointer over items, and items that render while the query keeps them.
import { flushSync, untrack } from "svelte";

import {
	type MenuFilterProviderView,
	MenuItemStore,
	type MenuStore,
} from "../../src/components/menu/index.js";
import type { FilterItemFacts, FilterMatch } from "../../src/foundation/filter/index.js";
import { bound, type PlatformTypes, REASONS } from "../../src/foundation/kernel/index.js";
import { changeDetails } from "./kit-details.js";
import { root } from "./kit-effects.svelte.js";
import { createFakePlatform } from "./kit-fake-platform.js";
import { intlLocale } from "./kit-intl-locale.js";
import { itemFacts, keyInput } from "./kit-list.js";
import { createMenu, type MenuProps } from "./kit-menu.svelte.js";
import { element, event } from "./kit-stand-ins.js";

/** Menu.FilterProvider's props. */
export interface MenuFilterUserProps {
	autoHighlight?: boolean | "always";
	filter?: FilterMatch | null;
	defaultValue?: string;
}

/** An item of the menu: its label, and whether it is disabled. */
export interface MenuFilterUserItem {
	readonly label: string;
	readonly disabled?: boolean;
}

interface RenderedItem {
	readonly store: MenuItemStore<PlatformTypes>;
	readonly element: Element;
	readonly facts: FilterItemFacts;
	readonly leave: () => void;
	unregister: (() => void) | null;
}

/**
 * A menu inside a provider over `$state` props, whose items are `items` in that order: each joins
 * the matching while listed and registers while the query keeps it, before the menu's reactions.
 */
export function createMenuFilterUser(
	initial: Partial<MenuProps> = {},
	providerInitial: MenuFilterUserProps = {},
	initialItems: readonly MenuFilterUserItem[] = [],
) {
	const position = new Map<object, number>();
	const platform = createFakePlatform({
		locale: { collator: intlLocale.collator },
		events: { none: () => event("none") },
		order: { compare: (a, b) => (position.get(a) ?? 0) - (position.get(b) ?? 0) },
	});
	const query = $state({ value: providerInitial.defaultValue });
	const providerProps = $state({
		defaultValue: providerInitial.defaultValue,
		onValueChange: () => {},
		filter: providerInitial.filter,
		autoHighlight: providerInitial.autoHighlight,
		locale: "en-US",
	});
	const provider: MenuFilterProviderView<PlatformTypes> = {
		props: () => providerProps,
		value: bound(
			() => query.value,
			(next) => (query.value = next),
		),
	};
	const built = createMenu(initial, { platform, filter: provider, connect: false });
	const store: MenuStore<unknown, PlatformTypes> = built.store;
	const filter = store.filter;
	if (!filter) {
		throw new Error("The menu has no filter.");
	}
	const items = $state<MenuFilterUserItem[]>([...initialItems]);
	const rendered = new Map<string, RenderedItem>();

	function itemOf(entry: MenuFilterUserItem): RenderedItem {
		const existing = rendered.get(entry.label);
		if (existing) {
			return existing;
		}
		const item = new MenuItemStore<PlatformTypes>(
			() => ({ disabled: entry.disabled ?? false, closeOnClick: true }),
			{ menu: store, contextMenu: null },
		);
		const facts: FilterItemFacts = { text: () => entry.label, group: null };
		const made: RenderedItem = {
			store: item,
			element: element(entry.label),
			facts,
			leave: filter!.matches.join(facts),
			unregister: null,
		};
		rendered.set(entry.label, made);
		return made;
	}

	// Lists `listed` in order: an item the query keeps registers, one it drops or no longer listed
	// unregisters, as Menu.Item renders only while it matches.
	function render(listed: readonly MenuFilterUserItem[]) {
		const made = untrack(() => listed.map(itemOf));
		for (const [label, item] of untrack(() => [...rendered])) {
			if (!listed.some((entry) => entry.label === label)) {
				item.unregister?.();
				item.leave();
				rendered.delete(label);
			}
		}
		listed.forEach((entry, index) => {
			const item = made[index]!;
			position.set(item.element, index);
			const visible = filter!.matches.isVisible(item.facts);
			untrack(() => {
				if (visible && item.unregister === null) {
					const facts = () => itemFacts({ label: entry.label, disabled: entry.disabled });
					item.unregister = item.store.entry.register(item.element, facts);
				} else if (!visible && item.unregister !== null) {
					item.unregister();
					item.unregister = null;
				}
			});
		});
		untrack(() => store.collection.invalidate());
	}

	const trigger = element("trigger");
	const input = element("input");
	const positioner = element("positioner");
	root(() => {
		$effect.pre(() => render(items));
		store.connect();
		// The Root's place in the popup tree, where an item press closes the menu.
		$effect(() => store.joinPopupTree("menu"));
	});
	filter.setInputElement(input);
	settle();

	/** Flushes, then runs the queued microtasks and frames until none are left. */
	function settle() {
		for (let round = 0; round < 5; round++) {
			flushSync();
			// The popup mounts its positioner while open, and keeps it through its exit.
			if (store.popup.open && store.popup.positionerElement === null) {
				store.popup.setPositionerElement(positioner);
			} else if (!store.popup.mounted && store.popup.positionerElement !== null) {
				store.popup.setPositionerElement(null);
			}
			flushSync();
			platform.scheduler.runMicrotasks();
			platform.scheduler.runFrames();
			flushSync();
			const { frames, microtasks } = platform.scheduler.pending;
			if (frames + microtasks === 0) {
				break;
			}
		}
	}

	const keyEvent = (key: string) => event("keydown", { key });
	const visibleLabels = () =>
		items.filter((entry) => rendered.get(entry.label)?.unregister).map((entry) => entry.label);
	const indexOf = (label: string) => store.collection.elements.indexOf(itemElement(label)!);

	/** The element of the item labelled `label`. */
	function itemElement(label: string): Element | undefined {
		return rendered.get(label)?.element;
	}

	/** The label of the highlighted item, or `null`. */
	function highlighted(): string | null {
		const index = store.activeIndex;
		const target = index === null ? undefined : store.collection.elements[index];
		return [...rendered].find(([, item]) => item.element === target)?.[0] ?? null;
	}

	/** A key on the input, routed by the filter as Menu.Input routes it. Returns the route. */
	function key(name: string) {
		const action = filter!.keyAction(keyInput(name), {
			hasText: filter!.query.shown !== "",
			highlightOpensSubmenu: false,
			caretAtStart: filter!.query.shown === "",
			caretAtEnd: true,
		});
		if (action === "edit" ? name.length === 1 : action === "navigate") {
			store.listNavigation.triggerKeyDown(keyInput(name), { trigger: input }, keyEvent(name));
		} else if (action === "enter-list") {
			// The first enabled item from the arrow's end of the list, as Menu.Input picks it.
			const labels = visibleLabels();
			const enabled = (label: string) => !items.find((entry) => entry.label === label)?.disabled;
			const target = (name === "ArrowDown" ? labels : [...labels].reverse()).find(enabled);
			if (target !== undefined) {
				store.highlight(indexOf(target), "keyboard", keyEvent(name));
			}
		} else if (action === "activate") {
			const label = highlighted();
			if (label !== null) {
				rendered.get(label)!.store.pressed(keyEvent(name));
			}
		}
		settle();
		return action;
	}

	/** The user edits the input to `text`. */
	function edit(text: string) {
		filter!.edit(text, event("input"));
		settle();
	}

	return {
		...built,
		filter,
		providerProps,
		query,
		items,
		trigger,
		input,
		settle,
		edit,
		key,
		itemElement,
		highlighted,
		visibleLabels,
		/** The user types `text` at the end of the input, one character at a time. */
		type(text: string) {
			for (const character of text) {
				key(character);
				edit(filter!.query.shown + character);
			}
		},
		/** The input takes focus from outside the menu's items. */
		focusInput() {
			filter!.inputFocused(false, false);
			settle();
		},
		/** The pointer moves over the item labelled `label`. */
		hover(label: string) {
			store.listNavigation.popupPointerMove();
			store.listNavigation.itemPointerMove(indexOf(label), event("mousemove"));
			settle();
		},
		/** The pointer leaves an item for the popup's empty space. */
		leave() {
			store.listNavigation.itemPointerLeave(
				{ touch: false, intoItem: false },
				event("pointerleave"),
			);
			settle();
		},
		/** A press on the trigger opens the menu. */
		pressOpen() {
			store.popup.setOpen(true, changeDetails(REASONS.triggerPress, "mousedown", trigger));
			settle();
		},
		/** An arrow key on the trigger opens the menu, as Menu.Trigger asks for it. */
		openByKey() {
			store.listNavigation.triggerKeyDown(
				keyInput("ArrowDown"),
				{ trigger },
				keyEvent("ArrowDown"),
			);
			settle();
		},
	};
}
