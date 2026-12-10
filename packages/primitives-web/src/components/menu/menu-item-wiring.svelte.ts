// The wiring every menu item shares on the web (Item, LinkItem, CheckboxItem, RadioItem and
// SubmenuTrigger): its place in the menu's list and filter, the `menuitem` role and tab index,
// button semantics, closing the menu tree on click, and the press-and-release gesture.
import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
import type { MenuItemStore, MenuRootView } from "@sohedra/primitives-core/menu";

import { useButton } from "../../foundation/button/index.js";
import {
	dispatchSyntheticClick,
	mergePropsN,
	type Props,
	userAgent,
	type WebTypes,
} from "../../foundation/kernel/index.js";
import { useListItem } from "../../foundation/list/index.js";
import { MenuFilterGroupContext } from "./menu-context.js";

/** What an item tells `useMenuItemWiring`, from its options function. */
export interface MenuItemWiringOptions {
	/** The `label` prop: the text typeahead and the filter match, else the rendered text. */
	readonly label: string | undefined;
	/** Whether the item renders a native button (never for a link). */
	readonly nativeButton: boolean;
	/** The item's rendered element, whose text is its label when it has none. */
	readonly element: HTMLElement | null;
	/** The `id` prop: the item's id, generated when unset, which the input points at. */
	readonly id: string | null | undefined;
}

/** What `useMenuItemWiring` returns. */
export interface MenuItemWiring {
	/** Whether the query keeps the item. */
	readonly matched: boolean;
	/** Whether the item renders: the query keeps it, or it is retained. */
	readonly visible: boolean;
	/** The item's handlers and attributes, merged in order: the part's own and the user's follow. */
	readonly props: Props;
	/** Button semantics, which wrap the handlers merged before them: last in the merge chain. */
	readonly after: (external: Props) => Props;
}

/**
 * A menu item's shared wiring. `item` is the item's store; `fixed.retained` keeps a submenu
 * trigger rendered while its submenu is; `fixed.link` marks a link, which has no button semantics.
 * Call once while the item initialises.
 */
export function useMenuItemWiring(
	menu: MenuRootView<WebTypes>,
	item: MenuItemStore<WebTypes>,
	options: () => MenuItemWiringOptions,
	fixed: {
		readonly uid: string;
		readonly retained?: (() => boolean) | undefined;
		readonly link?: boolean | undefined;
	},
): MenuItemWiring {
	const entry = item.entry;
	const group = MenuFilterGroupContext.getOr(null);
	const filter = menu.filter;

	const label = () => options().label ?? options().element?.textContent ?? undefined;
	const listItem = useListItem(menu, () => ({ label: options().label }), {
		entry,
	});
	// In a filterable menu the item renders while the query keeps it, matched by its label or
	// the text it last rendered. A submenu trigger's own filter doesn't decide for it.
	const retained = fixed.retained;
	const facts = { text: label, group, retained };
	if (filter) {
		// Joins the filter's matching while the item is mounted.
		$effect(() => filter.matches.join(facts));
	}
	const matched = $derived(filter === null || filter.matches.isVisible(facts));
	const visible = $derived(matched || (retained?.() ?? false));
	const button = useButton(() => ({
		disabled: item.disabled,
		native: fixed.link ? false : options().nativeButton,
		focusableWhenDisabled: true,
		composite: true,
	}));
	// `aria-selected` is invalid on `menuitem`, but Safari VoiceOver needs it for arrow-key
	// navigation: only in WebKit, while the filter's input has focus.
	const ariaSelected = $derived(
		userAgent.engine.webkit && filter?.inputHasFocus && item.highlighted ? true : undefined,
	);

	const handlers: Props = {
		// Real focus stays on the input that owns the highlight.
		onmousedown(event: MouseEvent) {
			if (filter) {
				event.preventDefault();
			}
		},
		onkeydown(event: KeyboardEvent) {
			// A Space typed into a typeahead session doesn't press the item.
			if (item.keyDown(event.key)) {
				event.preventDefault();
			}
		},
		onmousemove(event: MouseEvent) {
			// Hovering another item closes the menu's other submenus.
			item.hovered(event.currentTarget as HTMLElement);
		},
		onclick(event: MouseEvent) {
			item.pressed(event);
		},
		onmouseup(event: MouseEvent) {
			// A press that started on the trigger and is released here activates the item.
			const release = { x: event.clientX, y: event.clientY, button: event.button };
			if (!item.released({ ...release, mac: userAgent.os.mac })) {
				return;
			}
			const element = event.currentTarget as HTMLElement;
			// The release has no press on the item to focus it: it takes focus before it is
			// clicked, so the arrow keys move on from it while the menu stays open.
			if (!filter) {
				element.focus({ preventScroll: true });
			}
			dispatchSyntheticClick(element, event, {
				detail: 1,
				pointerType: "mouse",
			});
		},
	};

	const props = $derived(
		mergePropsN([
			listItem.props,
			{
				id: partId(options().id, sohedraId(fixed.uid)),
				role: "menuitem",
				tabindex: item.tabIndex,
				"aria-selected": ariaSelected,
			},
			handlers,
		]),
	);

	return {
		get matched() {
			return matched;
		},
		get visible() {
			return visible;
		},
		get props() {
			return props;
		},
		after: button.after,
	};
}
