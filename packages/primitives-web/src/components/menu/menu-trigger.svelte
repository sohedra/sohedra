<!--
  @component
  A button that opens the menu. Renders a `<button>` element.
-->
<script lang="ts" generics="Payload = unknown">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import {
		MENU_OPEN_DELAY,
		type MenuRootView,
		type MenuTriggerData,
		MenuTriggerStore,
	} from "@sohedra/primitives-core/menu";

	import { useButton } from "../../foundation/button/index.js";
	import { useTypeahead } from "../../foundation/collection/index.js";
	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import { useFocusOpen } from "../../foundation/focus/index.js";
	import { mergePropsN, Part, type Props, type WebTypes } from "../../foundation/kernel/index.js";
	import {
		type ListView,
		useListNavigationTrigger,
		useListTriggerPress,
	} from "../../foundation/list/index.js";
	import { PopupNodeContext, PopupTreeContext } from "../../foundation/popup-base/index.js";
	import {
		pressedPopupTriggerStateMapping,
		usePopupTrigger,
	} from "../../foundation/popup/index.js";
	import { MenubarContext, MenubarKeyRelayContext } from "../menubar/menubar-context.js";
	import { MenuRootContext } from "./menu-context.js";
	import { useMenuFilterTrigger } from "./menu-filter.svelte.js";
	import type { MenuTriggerProps } from "./menu-types.js";

	// 1. Props
	let {
		handle,
		payload,
		openOnHover,
		delay = MENU_OPEN_DELAY,
		closeDelay = 0,
		disabled = false,
		nativeButton = true,
		id: idProp,
		ref = $bindable(null),
		...rest
	}: MenuTriggerProps<Payload> = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const root = MenuRootContext.getOr(null);
	// The menubar the trigger sits in decides for it, not its menu's parent.
	const menubar = MenubarContext.getOr(null);
	const menubarKeyRelay = MenubarKeyRelayContext.getOr(null) ?? undefined;
	// Where the trigger renders in the popup tree: an open menu's node follows it there.
	const treeLocation = {
		tree: PopupTreeContext.getOr(null),
		parentNodeId: PopupNodeContext.getOr(null),
	};

	// 3. Shared behaviours
	// The trigger's menu is read from its handle before the menu's facts can be.
	const store = new MenuTriggerStore<WebTypes>(() => ({ id, disabled, openOnHover, delay }), {
		menu: () => menu,
		menubar,
	});
	const isDisabled = $derived(store.disabled);
	const hoverOpens = $derived(store.hoverOpens);
	const trigger = usePopupTrigger<MenuRootView<WebTypes>, MenuTriggerData<unknown, WebTypes>>(
		root,
		() => ({
			handle,
			id,
			get disabled(): boolean {
				return isDisabled;
			},
			get data(): MenuTriggerData<unknown, WebTypes> {
				return {
					payload,
					disabled: isDisabled,
					openOnHover: hoverOpens,
					delay,
					closeDelay,
					treeLocation,
					menubar,
					keyRelay: menubarKeyRelay,
				};
			},
			get hover() {
				return { openOnHover: hoverOpens, delay: store.restMs, closeDelay };
			},
		}),
		{ part: "Menu.Trigger" },
	);
	const menu: MenuRootView<WebTypes> = $derived(trigger.store);
	const mountedByThis = $derived(store.mountedByThis);
	// The trigger element, for the press and the menubar's hover.
	let element: HTMLElement | null = $state.raw(null);
	// A mouse press opens or closes on `mousedown` (a menubar's open trigger closes on `click`), a
	// keyboard or screen reader press on `click`; a press-and-release that ends outside the menu
	// tree cancels the opening.
	const press = useListTriggerPress({
		get popup() {
			return menu.popup;
		},
		get triggerElement() {
			return element;
		},
		pressOpen: () => store.pressOpen(element),
		gesture: {
			pressEvent: () => store.pressEvent(),
			ignoresClick: () => store.ignoresClick(),
			pressBegan: store.pressBegan,
			get awaitsRelease() {
				return store.awaitsRelease;
			},
			released: (event, release) => store.released(release, event),
		},
	});
	// Moving between a menubar's triggers while one of its menus is open.
	const focus = useFocusOpen(() => ({
		popup: menu.popup,
		enabled: store.focusOpens,
		delay: 0,
	}));
	// In a menubar, the trigger is an item of the menubar's roving tab stop.
	const rovingEntry = store.rovingEntry;
	const rovingItem =
		menubar && rovingEntry
			? useRovingFocusItem({ roving: menubar.roving, entry: rovingEntry })
			: null;
	const button = useButton(() => ({
		disabled: isDisabled,
		native: nativeButton,
		// In a menubar it is one of its items; elsewhere a composite around it decides.
		composite: menubar !== null ? true : undefined,
	}));
	// The list's keys and typing on the trigger. The trigger reads its menu now, so a handle's
	// Root attaching later is followed.
	const listView: ListView = {
		get listNavigation() {
			return menu.listNavigation;
		},
		get collection() {
			return menu.collection;
		},
		get popup() {
			return menu.popup;
		},
	};
	const navigation = useListNavigationTrigger(listView);
	const typeahead = useTypeahead({
		get triggerElement() {
			return menu.triggerElement;
		},
		get popup() {
			return menu.popup;
		},
		typeaheadKeyDown: (input, event) => menu.typeaheadKeyDown(input, event),
		typeaheadFocusOut: (staysInside) => menu.typeaheadFocusOut(staysInside),
	});

	// 4. Own wiring
	// While the trigger's menu is mounted, only it and its popup take pointer input as the
	// pointer travels to a hover-opened menu, unless the trigger is in a menubar.
	$effect(() => {
		if (mountedByThis) {
			menu.popup.hover?.setBlockPointerEvents(store.rules.blockPointerEvents);
		}
	});
	// The pointer over the owning trigger lets hover into its menu; in a menubar with a menu open,
	// over another trigger it focuses it, which opens its menu.
	function onmousemove(event: MouseEvent): void {
		if (mountedByThis) {
			menu.pointerMoved(false);
		}
		if (store.hoverFocuses()) {
			(event.currentTarget as HTMLElement).focus();
		}
	}
	const attachElement = (node: HTMLElement) => {
		element = node;
		return () => {
			if (element === node) {
				element = null;
			}
		};
	};
	// The owning trigger types to jump to an item; every trigger's keys open the list.
	// A filterable menu's triggers note a screen reader's press, and its open trigger hands the
	// list's keys and typing to its input before the list's own handling sees them.
	const filterTrigger = $derived(menu.filter && useMenuFilterTrigger(menu, menu.filter));
	const interactions = $derived.by((): (Props | undefined)[] => {
		if (!mountedByThis) {
			return [filterTrigger?.pressProps, navigation.props];
		}
		return filterTrigger
			? [filterTrigger.pressProps, navigation.props, filterTrigger.props]
			: [typeahead.props, navigation.props];
	});
	// Several sources handle the same events, so they are merged here, in order; `Part` merges
	// the user's props over them.
	const own = $derived(
		mergePropsN([
			rovingItem?.props,
			focus.props,
			isDisabled ? undefined : press.press,
			trigger.props,
			...interactions,
			press.release,
			{ onmousemove },
			menubar ? { role: "menuitem" } : undefined,
		]),
	);
</script>

<!-- No whitespace between the elements: it would render text beside the trigger. -->
{#if trigger.guarded}<span {...trigger.guardBefore}></span>{/if}<Part
	tag="button"
	bind:ref
	state={store.state}
	attrs={pressedPopupTriggerStateMapping}
	{...own}
	{id}
	aria-haspopup={menu.filter ? "dialog" : "menu"}
	aria-expanded={mountedByThis ? menu.popup.open : false}
	aria-controls={menu.triggerPopupId(id)}
	{@attach attachElement}
	user={rest}
	after={button.after}
/>{#if trigger.guarded}<span {...trigger.guardAfter}></span>{/if}
