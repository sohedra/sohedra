// A MenuStore as Menu.Root builds it, on the fake platform, under the parent its Root finds: for
// the tests of Menu's, ContextMenu's and Menubar's stores.
import { flushSync } from "svelte";
import { onTestFinished } from "vitest";

import {
	type MenuFilterProviderView,
	type MenuParent,
	MenuStore,
	type MenuStoreProps,
} from "../../src/components/menu/index.js";
import type { CollectionItem } from "../../src/foundation/collection/index.js";
import { bound, type PlatformTypes } from "../../src/foundation/kernel/index.js";
import { PopupTree } from "../../src/foundation/popup-base/index.js";
import { root } from "./kit-effects.svelte.js";
import { createFakePlatform, type FakePlatform } from "./kit-fake-platform.js";
import { intlLocale } from "./kit-intl-locale.js";
import { itemFacts } from "./kit-list.js";
import { element, event } from "./kit-stand-ins.js";

type Props = MenuStoreProps<unknown, PlatformTypes> & {
	open: boolean | undefined;
};

/** Menu.Root's props as `$state`, the way the component exposes them, with the `open` binding. */
export type MenuProps = { -readonly [K in keyof Props]: Props[K] };

const DEFAULTS: MenuProps = {
	open: undefined,
	defaultOpen: undefined,
	onOpenChange: undefined,
	onOpenChangeComplete: undefined,
	triggerId: undefined,
	defaultTriggerId: undefined,
	disabled: undefined,
	modal: undefined,
	highlightItemOnHover: undefined,
	onItemHighlighted: undefined,
	orientation: undefined,
	loopFocus: undefined,
	closeParentOnEsc: undefined,
};

export interface MenuOptions {
	/** What encloses the Root: nothing (a top-level menu) unless given. */
	parent?: MenuParent<PlatformTypes>;
	/** The tree the Root renders in; a tree of its own unless given. */
	tree?: PopupTree<PlatformTypes>;
	/** The node the Root renders in, in `tree` (a popover's Positioner around it). */
	parentNodeId?: string | null;
	/** The platform; a fresh fake one unless given, so several stores can share its scheduler. */
	platform?: FakePlatform;
	/** Whether the text runs right to left. */
	rtl?: boolean;
	/** The Menu.FilterProvider around the Root, which makes the menu filterable. */
	filter?: MenuFilterProviderView<PlatformTypes>;
	/** False leaves the store unconnected; by default it connects in an effect root, as the Root does. */
	connect?: boolean;
	/** False makes the bound `open` an app that hears every change but applies none. */
	appliesOpen?: boolean;
}

/**
 * A MenuStore over `$state` props with `open` bound to them. `disconnect` tears down what
 * `connect()` set up; it also runs when the test finishes.
 */
export function createMenu(initial: Partial<MenuProps> = {}, options: MenuOptions = {}) {
	const props = $state<MenuProps>({ ...DEFAULTS, ...initial });
	// A filterable menu matches its items with the runtime's collator.
	const platform =
		options.platform ??
		createFakePlatform({
			locale: { collator: intlLocale.collator },
			events: { none: () => event("none") },
		});
	const tree = options.tree ?? new PopupTree();
	const store = new MenuStore<unknown, PlatformTypes>(() => props, {
		open: bound(
			() => props.open,
			(next) => {
				if (options.appliesOpen ?? true) {
					props.open = next;
				}
			},
		),
		defaultPopupId: "menu-popup",
		rootId: "menu",
		parent: options.parent ?? { type: undefined },
		tree,
		parentNodeId: options.parentNodeId ?? null,
		rtl: () => options.rtl ?? false,
		filter: options.filter ?? null,
		// The platform's focus moves nothing here.
		listFocus: { focusItem: () => () => {}, scrollItem: () => {} },
		platform,
	});
	const disconnect = options.connect === false ? () => {} : root(() => store.connect());
	flushSync();
	return {
		props,
		store,
		tree,
		platform,
		scheduler: platform.scheduler,
		disconnect,
	};
}

/**
 * An open-able menu whose items' document order is the order they register in: `register` adds
 * an item's entry with a stand-in element named `name`, as its part does on mount.
 */
export function createOrderedMenu(initial: Partial<MenuProps> = {}, options: MenuOptions = {}) {
	const order: object[] = [];
	const platform = createFakePlatform({
		locale: { collator: intlLocale.collator },
		order: { compare: (a, b) => order.indexOf(a) - order.indexOf(b) },
	});
	const menu = createMenu(initial, { ...options, platform });
	function register(entry: CollectionItem<PlatformTypes, unknown>, name: string): Element {
		const el = element(name);
		order.push(el);
		onTestFinished(entry.register(el, () => itemFacts({ label: name })));
		flushSync();
		return el;
	}
	return { ...menu, order, register };
}
